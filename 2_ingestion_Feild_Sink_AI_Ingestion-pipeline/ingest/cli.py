"""Command line: run, run --doc <id>, run --dry-run, validate.

Exit codes: 0 all good, 1 some documents failed, 2 wrong settings or not possible (nothing written).
"""

import argparse
import sys
from collections.abc import Mapping

import psycopg

from ingest import pipeline
from ingest.chunking import chunk_document, estimate_tokens
from ingest.config import Settings, SettingsError, environment, load_settings
from ingest.embedding import create_embedder
from ingest.loaders.metadata import ManifestError, load_documents
from ingest.models import DocumentEntry
from ingest.parsers.pdf import ParseError, parse
from ingest.providers.pgvector import PgVectorStore
from ingest.tagging import TaggingError, tag

OK, SOME_FAILED, BAD_SETTINGS = 0, 1, 2


def _parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="fieldserve-ingest")
    sub = parser.add_subparsers(dest="command", required=True)

    run = sub.add_parser("run", help="load the documents")
    run.add_argument("--doc", help="only this document id")
    run.add_argument("--dry-run", action="store_true", help="write nothing, call nothing paid")
    run.add_argument("--corpus", help="folder with the documents (default: CORPUS_DIR)")
    run.add_argument("--force", action="store_true", help="load even if the file did not change")

    check = sub.add_parser("validate", help="check the settings; writes nothing")
    check.add_argument("--corpus", help="folder with the documents (default: CORPUS_DIR)")
    return parser


def _documents(settings: Settings, only: str | None = None) -> list[DocumentEntry]:
    if settings.corpus_dir is None:
        raise SettingsError("give --corpus <folder> or set CORPUS_DIR")
    documents = load_documents(settings.corpus_dir)
    if only:
        documents = [d for d in documents if d.doc_id == only]
        if not documents:
            raise SettingsError(f"no document with id {only}")
    return documents


def _check_database(settings: Settings) -> None:
    try:
        store = PgVectorStore(settings.database_url, embedder_is_fake=settings.embedder == "fake")
        problems = store.check()
    except ValueError as exc:  # Fake embedder with a hosted database
        raise SettingsError(str(exc)) from exc
    except psycopg.Error as exc:  # the driver's message is not shown: it can hold the address
        raise SettingsError("cannot connect to the database (DATABASE_URL_INGEST)") from exc
    if problems:
        raise SettingsError("the database does not fit contract C2: " + "; ".join(problems))
    print("database: tables fit contract C2")


def _dry_run(documents: list[DocumentEntry]) -> int:
    """Read and cut every document; a bad file is reported and the others go on."""
    failed, count, tokens = 0, 0, 0
    for d in documents:
        try:
            sections = parse(d)
            chunks, empty = chunk_document(d, sections)
            chunks = tag(chunks)
        except (ParseError, TaggingError) as exc:
            print(f"error: {exc}", file=sys.stderr)
            failed += 1
            continue
        count += len(chunks)
        tokens += sum(estimate_tokens(c.text) for c in chunks)
        print(f"  {d.doc_id:<22} {d.doc_type:<9} {d.acl_role:<11} {d.product_id}: "
              f"{len(sections)} sections, {len(chunks)} chunks")
        if empty:
            print(f"    sections with no text: {', '.join(empty)}")
    print(f"total: {count} chunks, about {tokens} tokens; {failed} documents failed")
    return SOME_FAILED if failed else OK


def _load(settings: Settings, env: Mapping[str, str], documents: list[DocumentEntry],
          force: bool) -> int:
    """The real run: embeds (costs money with EMBEDDER=azure) and writes to the database."""
    if not settings.database_url:
        raise SettingsError("set DATABASE_URL_INGEST to load documents")
    _check_database(settings)  # also refuses the Fake embedder on a hosted database
    store = PgVectorStore(settings.database_url, embedder_is_fake=settings.embedder == "fake")
    embedder = create_embedder(settings, env)
    print(f"loading {len(documents)} documents; embedder {settings.embedder}")
    try:
        report = pipeline.run(documents, embedder, store, force=force)
    except psycopg.Error as exc:  # the driver's message is not shown: it can hold the address
        raise SettingsError("the database stopped answering during the run") from exc
    for line in report.failures:
        print(f"error: {line}", file=sys.stderr)
    print(f"loaded {report.loaded}, skipped {report.skipped}, failed {report.failed}; "
          f"chunks written {report.chunks_written}, removed {report.chunks_deleted}; "
          f"about {report.estimated_tokens} tokens; run {report.run_id}")
    return SOME_FAILED if report.failed else OK


def main(argv: list[str] | None = None, env: Mapping[str, str] | None = None) -> int:
    args = _parser().parse_args(argv)
    try:
        env = environment() if env is None else env
        settings = load_settings(env, args.corpus)
        if args.command == "validate":
            print(f"settings ok; embedder: {settings.embedder}")
            if settings.corpus_dir:
                print(f"corpus: {len(_documents(settings))} documents")
            if settings.database_url:
                _check_database(settings)
            return OK
        documents = _documents(settings, args.doc)
        if not args.dry_run:
            return _load(settings, env, documents, args.force)
        print(f"dry run: {len(documents)} documents; embedder {settings.embedder}; nothing written")
        return _dry_run(documents)
    except (SettingsError, ManifestError) as exc:
        print(f"error: {exc}", file=sys.stderr)
        return BAD_SETTINGS


if __name__ == "__main__":
    sys.exit(main())
