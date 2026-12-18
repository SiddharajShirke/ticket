"""Pipeline: load > parse > chunk > tag > embed > upsert > register > report.

One document at a time. A document that fails is reported and the others go on. Nothing of a failed
document is written, because the store replaces a document in one step (all or nothing).
"""

import time
from collections.abc import Callable

from ingest.chunking import chunk_document, estimate_tokens
from ingest.config import Config
from ingest.embedding import embed_all
from ingest.models import DocumentEntry, RunReport
from ingest.parsers.pdf import ParseError, parse
from ingest.providers.interface import Embedder, EmbeddingError, KnowledgeStore, stamp
from ingest.tagging import TaggingError, tag

# Errors of ours carry a safe message (names and numbers, never document text).
KNOWN_ERRORS = (ParseError, TaggingError, EmbeddingError, ValueError)


def _load(doc, embedder, store, config, sleep, report):
    """Run the steps for one document. Returns the stage name when it fails, else None."""
    stage = "parse"
    try:
        sections = parse(doc)
        stage = "chunk"
        chunks, _ = chunk_document(doc, sections, config)
        stage = "tag"
        chunks = tag(chunks)
        if not chunks:  # a document without text would silently disappear from search
            raise ValueError(f"{doc.doc_id}: no text found in the file")
        stage = "embed"
        vectors = embed_all(embedder, [c.text for c in chunks], config, sleep)
        stage = "write"
        removed = store.replace_document(doc, chunks, vectors)
    except KNOWN_ERRORS as exc:
        message = str(exc)
    except Exception as exc:  # a driver message can hold row values, so only the type is kept
        message = f"unexpected {type(exc).__name__}"
    else:
        report.loaded += 1
        report.chunks_written += len(chunks)
        report.chunks_deleted += removed
        report.estimated_tokens += sum(estimate_tokens(c.text) for c in chunks)
        return None
    report.failed += 1
    report.failures.append(f"{doc.doc_id} ({stage}): {message}")
    store.log_error(report.run_id, stage, f"{doc.doc_id}: {message}")
    return stage


def run(
    documents: list[DocumentEntry],
    embedder: Embedder,
    store: KnowledgeStore,
    config: Config | None = None,
    *,
    force: bool = False,
    sleep: Callable[[float], None] = time.sleep,
) -> RunReport:
    """Load the documents. A document whose file did not change is skipped unless `force`."""
    report = RunReport(run_id=store.start_run())
    for doc in documents:
        if not force and store.document_stamp(doc.doc_id) == stamp(doc):
            report.skipped += 1  # nothing parsed, nothing embedded, nothing paid
            continue
        _load(doc, embedder, store, config, sleep, report)
    store.finish_run(report)
    return report
