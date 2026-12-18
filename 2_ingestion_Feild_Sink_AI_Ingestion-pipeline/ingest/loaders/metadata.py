"""The document list: knowledge_base_metadata.json in the corpus folder is the manifest.

Anything unclear stops the run before a single write: a file without an entry, an entry without a
file, a repeated id, a missing field or an access label we do not know.
"""

import hashlib
import json
import re
from pathlib import Path

from ingest.models import DocumentEntry

METADATA_FILE = "knowledge_base_metadata.json"
DOC_TYPES = {"Service Manual": "manual", "SOP": "sop", "Service Bulletin": "bulletin"}
# M1, D-089: customers read no documents, so "public" means engineers and staff here.
# "restricted" is for certified engineers and leads; the backend checks the certificate (BD-5).
ACCESS_ROLES = {"public": "engineer", "restricted": "restricted"}
REQUIRED = ("doc_id", "filename", "document_type", "title", "product_id", "access_level")
DOC_ID = re.compile(r"^[A-Za-z0-9_.-]+$")  # it becomes the first part of every chunk id


class ManifestError(Exception):
    pass


def _entry(corpus: Path, raw: dict) -> DocumentEntry:
    doc_id = raw.get("doc_id") or "?"
    missing = [name for name in REQUIRED if not raw.get(name)]
    version = raw.get("revision") or raw.get("date")  # "version" there is the product's version
    if not version:
        missing.append("revision or date")
    if missing:
        raise ManifestError(f"{doc_id}: missing {', '.join(missing)}")
    if not DOC_ID.match(doc_id):
        raise ManifestError(f"{doc_id}: the id may hold only letters, digits, _ . -")
    if raw["document_type"] not in DOC_TYPES:
        raise ManifestError(f"{doc_id}: unknown document type {raw['document_type']!r}")
    if raw["access_level"] not in ACCESS_ROLES:  # never fall back to a readable default
        raise ManifestError(f"{doc_id}: unknown access level {raw['access_level']!r}")
    name = raw["filename"]
    if Path(name).name != name:
        raise ManifestError(f"{doc_id}: filename must be a plain file name")
    path = corpus / name
    if not path.is_file():
        raise ManifestError(f"{doc_id}: file not found: {name}")
    return DocumentEntry(
        doc_id=doc_id,
        path=str(path),
        doc_type=DOC_TYPES[raw["document_type"]],
        title=raw["title"],
        product_id=raw["product_id"],
        acl_role=ACCESS_ROLES[raw["access_level"]],
        version=str(version),
        sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
    )


def load_documents(corpus: Path) -> list[DocumentEntry]:
    listing = corpus / METADATA_FILE
    if not listing.is_file():
        raise ManifestError(f"{METADATA_FILE} is not in {corpus}")
    try:
        raw = json.loads(listing.read_text(encoding="utf-8-sig"))["documents"]
        documents = [_entry(corpus, item) for item in raw]
    except (json.JSONDecodeError, UnicodeDecodeError, KeyError, TypeError, AttributeError) as exc:
        raise ManifestError(f"{METADATA_FILE} cannot be read: {type(exc).__name__}") from exc
    if not documents:
        raise ManifestError(f"{METADATA_FILE} lists no documents")
    for label, values in (("doc_id", [d.doc_id for d in documents]),
                          ("filename", [Path(d.path).name.lower() for d in documents])):
        twice = sorted({v for v in values if values.count(v) > 1})
        if twice:
            raise ManifestError(f"{label} listed twice: {', '.join(twice)}")
    listed = {Path(d.path).resolve() for d in documents}
    extra = sorted(p.name for p in corpus.rglob("*.pdf") if p.resolve() not in listed)
    if extra:
        raise ManifestError(f"files without an entry: {', '.join(extra)}")
    return sorted(documents, key=lambda d: d.doc_id)
