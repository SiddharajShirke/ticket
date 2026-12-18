"""Gates for a new candidate case (task 700, N2): automatic checks, then the service lead decides.

Evidence gate: the customer confirmed the fix and the log names a cause and a fix.
Safety gate:   the text passes the content guard.
Both pass -> waits for the lead. Approved -> probation and published to search. Rejected or unsafe -> quarantined.
Not enough evidence -> stays a candidate. It becomes `active` after it is followed once more and works
(feedback/outcomes.py).
"""
import json
import logging

from sqlalchemy import Engine, create_engine, text

from app.core.audit import AuditEntry
from app.core.deps import get_audit_writer
from app.core.ids import sortable_id
from app.db.rls import RlsContext, rls_transaction
from app.modules.learning.service import publish_case, set_status
from app.modules.learning.summary import CaseSummary
from app.modules.notifications import service as notifications

log = logging.getLogger(__name__)
SYSTEM = RlsContext.system()


def run(engine: Engine, case_id: str, guard, embedder, ingest_url: str | None) -> dict:
    """Returns what each gate said and the status the case ends in. Safe to run again."""
    with rls_transaction(engine, SYSTEM) as conn:
        case = conn.execute(text("SELECT ticket_id, status, summary FROM app.resolved_cases WHERE case_id = :c"),
                            {"c": case_id}).first()
        if case is None or case.status != "candidate":
            return {"case_id": case_id, "status": case.status if case else "missing"}
        confirmed = conn.execute(text(
            "SELECT 1 FROM svc.ticket_events WHERE ticket_id = :t AND type = 'status.closed' "
            "AND payload->>'fixed' = 'true'"), {"t": case.ticket_id}).first() is not None
    summary = CaseSummary(**case.summary)
    results = {"customer_confirmed": confirmed,
               "cause_and_fix": len(summary.root_cause) >= 10 and len(summary.fix_text()) >= 15,
               "safe": guard.check(summary.as_text(), direction="output").allowed}
    status = "candidate"
    if not results["safe"]:
        set_status(engine, case_id, "quarantined")
        status = "quarantined"
    elif all(results.values()):
        status = "awaiting_approval"
    _event(engine, case.ticket_id, "learning.gates", {"case_id": case_id, "status": status, **results})
    if status == "awaiting_approval":
        notifications.get_service().notify_role("lead", "approval_needed",
                                                f"A fix learned from ticket {case.ticket_id} needs your approval.")
    log.info("gates %s: %s %s", case_id, status, results)
    return {"case_id": case_id, "status": status, **results}


def _event(engine: Engine, ticket_id: str, kind: str, payload: dict) -> None:
    with rls_transaction(engine, SYSTEM) as conn:
        conn.execute(text("INSERT INTO svc.ticket_events (event_id, ticket_id, type, payload, at) VALUES "
                          "(:e, :t, :k, CAST(:p AS jsonb), now())"),
                     {"e": sortable_id("ev"), "t": ticket_id, "k": kind, "p": json.dumps(payload)})


# passed the checks and not yet in search (an approval whose publishing failed can be approved again)
_PENDING = (
    "SELECT c.case_id, c.ticket_id, c.status, c.fingerprint, c.fault_id, c.fix, c.hours FROM app.resolved_cases c "
    "WHERE (c.status = 'candidate' OR (c.status = 'probation' AND c.published_at IS NULL)) "
    "AND EXISTS (SELECT 1 FROM svc.ticket_events e WHERE e.ticket_id = c.ticket_id AND e.type = 'learning.gates' "
    "AND e.payload->>'case_id' = c.case_id AND e.payload->>'status' = 'awaiting_approval')"
)


def pending(engine: Engine) -> list[dict]:
    with rls_transaction(engine, SYSTEM) as conn:
        rows = conn.execute(text(_PENDING + " ORDER BY c.case_id")).all()
    return [{**dict(r._mapping), "fingerprint": r.fingerprint or "", "fault_id": r.fault_id or "",
             "fix": r.fix or "", "hours": float(r.hours or 0)} for r in rows]


def decide(engine: Engine, case_id: str, approve: bool, lead_id: str, embedder, ingest_url: str | None) -> dict:
    """Raises LookupError when the case is not waiting, ValueError when it cannot be published."""
    case = next((c for c in pending(engine) if c["case_id"] == case_id), None)
    if case is None:
        raise LookupError("This fix is not waiting for approval")
    if approve:
        if not ingest_url:
            raise ValueError("Publishing needs the knowledge database login (DATABASE_URL_INGEST)")
        set_status(engine, case_id, "probation")
        ingest = create_engine(ingest_url)
        try:
            publish_case(engine, ingest, case_id, embedder)
        finally:
            ingest.dispose()
    else:
        set_status(engine, case_id, "quarantined")
    status = "probation" if approve else "quarantined"
    _event(engine, case["ticket_id"], "learning.decision", {"case_id": case_id, "approved": approve, "by": lead_id})
    get_audit_writer().write(AuditEntry(actor=lead_id, action="learning.decide", entity=case_id, before=None,
                                        after={"approved": approve}, inverse_op=None))
    return {**case, "status": status}
