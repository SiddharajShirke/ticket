"""PostgreSQL + pgvector store (contract C2). Uses the `ingest` login, which may write kb.* only."""

import os
import uuid
from dataclasses import asdict

import psycopg
from psycopg.conninfo import conninfo_to_dict
from psycopg.types.json import Jsonb

from ingest.models import Chunk, DocumentEntry, RunReport
from ingest.providers.interface import DIMENSIONS, check_document

LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1"}


def is_local(url: str) -> bool:
    """True only when every host the connection could go to is this computer."""
    info = conninfo_to_dict(url)
    if info.get("service") or os.environ.get("PGSERVICE"):
        return False  # a service file can point anywhere
    hosts = []
    for key, variable in (("host", "PGHOST"), ("hostaddr", "PGHOSTADDR")):
        value = info.get(key) or os.environ.get(variable)
        if value:
            hosts += str(value).split(",")
    return all(h in LOCAL_HOSTS or h.startswith("/") for h in hosts)  # "/..." is a local socket


def _vector(values: list[float]) -> str:
    return "[" + ",".join(repr(float(v)) for v in values) + "]"


class PgVectorStore:
    def __init__(self, url: str, *, embedder_is_fake: bool):
        # Fake vectors would silently break search, so they may only go to this computer.
        if embedder_is_fake and not is_local(url):
            raise ValueError("the Fake embedder may only write to a database on this computer")
        self._url = url

    def _connect(self) -> psycopg.Connection:
        # `with` makes one transaction: commit at the end, roll back on any error
        return psycopg.connect(self._url, connect_timeout=10)

    def document_hash(self, doc_id: str) -> str | None:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT content_hash FROM kb.documents WHERE doc_id = %s AND status = 'active'",
                (doc_id,),
            ).fetchone()
        return row[0] if row else None

    def document_stamp(self, doc_id: str) -> tuple | None:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT content_hash, doc_type, title, product_id, acl_role, version "
                "FROM kb.documents WHERE doc_id = %s AND status = 'active'",
                (doc_id,),
            ).fetchone()
        return tuple(row) if row else None

    def replace_document(
        self, doc: DocumentEntry, chunks: list[Chunk], vectors: list[list[float]]
    ) -> int:
        check_document(doc, chunks, vectors)
        rows = [
            (c.chunk_id, c.doc_id, c.section_ref, c.text, _vector(v), c.content_hash,
             c.acl_role, c.product_id)
            for c, v in zip(chunks, vectors, strict=True)
        ]
        with self._connect() as conn, conn.cursor() as cur:
            cur.execute(
                "INSERT INTO kb.documents (doc_id, doc_type, title, product_id, version, "
                "content_hash, acl_role, status) VALUES (%s, %s, %s, %s, %s, %s, %s, 'active') "
                "ON CONFLICT (doc_id) DO UPDATE SET doc_type = EXCLUDED.doc_type, "
                "title = EXCLUDED.title, product_id = EXCLUDED.product_id, "
                "version = EXCLUDED.version, content_hash = EXCLUDED.content_hash, "
                "acl_role = EXCLUDED.acl_role, status = 'active'",
                (doc.doc_id, doc.doc_type, doc.title, doc.product_id, doc.version, doc.sha256,
                 doc.acl_role),
            )
            cur.executemany(
                "INSERT INTO kb.chunks (chunk_id, doc_id, section_ref, chunk_text, embedding, "
                "content_hash, acl_role, product_id, index_status) VALUES "
                "(%s, %s, %s, %s, %s::public.vector, %s, %s, %s, 'indexed') "
                "ON CONFLICT (chunk_id) DO UPDATE SET section_ref = EXCLUDED.section_ref, "
                "chunk_text = EXCLUDED.chunk_text, embedding = EXCLUDED.embedding, "
                "content_hash = EXCLUDED.content_hash, acl_role = EXCLUDED.acl_role, "
                "product_id = EXCLUDED.product_id, index_status = EXCLUDED.index_status",
                rows,
            )
            cur.execute(
                "DELETE FROM kb.chunks WHERE doc_id = %s AND NOT chunk_id = ANY(%s)",
                (doc.doc_id, [c.chunk_id for c in chunks]),
            )
            return cur.rowcount

    def deactivate(self, doc_id: str) -> None:
        with self._connect() as conn:
            conn.execute("UPDATE kb.documents SET status = 'inactive' WHERE doc_id = %s", (doc_id,))

    def start_run(self) -> str:
        run_id = uuid.uuid4().hex
        with self._connect() as conn:
            conn.execute("INSERT INTO kb.ingestion_runs (run_id) VALUES (%s)", (run_id,))
        return run_id

    def finish_run(self, report: RunReport) -> None:
        with self._connect() as conn:
            conn.execute(
                "UPDATE kb.ingestion_runs SET finished_at = now(), status = %s, counts = %s, "
                "orphans = %s WHERE run_id = %s",
                ("failed" if report.failed else "ok", Jsonb(asdict(report)), report.orphans,
                 report.run_id),
            )

    def log_error(self, run_id: str, stage: str, message: str) -> None:
        with self._connect() as conn:
            conn.execute(
                "INSERT INTO kb.ingestion_errors (error_id, run_id, stage, message) "
                "VALUES (%s, %s, %s, %s)",
                (uuid.uuid4().hex, run_id, stage, message[:500]),
            )

    def check(self) -> list[str]:
        """What is wrong with the tables, for `validate`. An empty list means they fit C2."""
        needed = {
            "documents": {"doc_id", "doc_type", "title", "product_id", "version", "content_hash",
                          "acl_role", "status"},
            "chunks": {"chunk_id", "doc_id", "section_ref", "chunk_text", "embedding", "tsv",
                       "content_hash", "acl_role", "product_id", "index_status"},
            "ingestion_runs": {"run_id", "started_at", "finished_at", "status", "counts",
                               "orphans"},
            "ingestion_errors": {"error_id", "run_id", "stage", "message", "at"},
        }
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT c.relname, a.attname, format_type(a.atttypid, a.atttypmod) "
                "FROM pg_attribute a JOIN pg_class c ON c.oid = a.attrelid "
                "JOIN pg_namespace n ON n.oid = c.relnamespace "
                "WHERE n.nspname = 'kb' AND a.attnum > 0 AND NOT a.attisdropped"
            ).fetchall()
        found = {(table, column): kind for table, column, kind in rows}
        problems = [
            f"kb.{table}.{column} is missing"
            for table, columns in needed.items()
            for column in sorted(columns)
            if (table, column) not in found
        ]
        kind = found.get(("chunks", "embedding"))
        if kind and not kind.endswith(f"vector({DIMENSIONS})"):
            problems.append(f"kb.chunks.embedding is {kind}, expected vector({DIMENSIONS})")
        return problems
