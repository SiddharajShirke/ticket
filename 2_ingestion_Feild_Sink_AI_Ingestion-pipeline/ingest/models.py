"""The data that moves between the steps."""

from dataclasses import dataclass, field


@dataclass(frozen=True)
class DocumentEntry:
    doc_id: str
    path: str
    doc_type: str
    title: str
    product_id: str
    acl_role: str
    version: str
    sha256: str


@dataclass(frozen=True)
class Chunk:
    chunk_id: str  # doc:section:n
    doc_id: str
    section_ref: str
    text: str
    acl_role: str
    product_id: str
    content_hash: str


@dataclass
class RunReport:
    run_id: str
    loaded: int = 0
    skipped: int = 0
    failed: int = 0
    chunks_written: int = 0
    chunks_deleted: int = 0
    orphans: int = 0
    missing_sections: list[str] = field(default_factory=list)
    estimated_tokens: int = 0
    failures: list[str] = field(default_factory=list)  # "doc (stage): reason", never document text


@dataclass(frozen=True)
class Section:
    section_ref: str
    title: str
    page_from: int
    page_to: int
    text: str  # starts with the heading, so the chunk says what it is about
    has_table: bool = False
    has_warning: bool = False
