"""Engineer Copilot: keeps the conversation, checks both directions for safety and runs the graph."""
import json
import logging
from datetime import UTC, datetime

from sqlalchemy import Engine, text

from app.core.ids import sortable_id
from app.core.security import Claims
from app.db.rls import RlsContext, rls_transaction
from app.modules.agents import actions, copilot_support, facts, refusals, registry
from app.modules.agents.graphs.copilot import fix_path
from app.modules.agents.graphs.copilot.graph import NOTHING as NO_SOURCE
from app.modules.agents.graphs.copilot.tools import KnowledgeTools
from app.modules.agents.tracing import PostgresAgentTracer, run_graph
from app.modules.retrieval.service import search
from app.providers import registry as providers

log = logging.getLogger(__name__)
BLOCKED = "I cannot help with that message. Please ask about the repair."
UNSAFE = "I cannot show that answer. Please ask your service lead."


class NotFound(LookupError):
    pass


def _iso(value: datetime) -> str:
    return value.astimezone(UTC).isoformat().replace("+00:00", "Z")


def _message(row) -> dict:
    return {"message_id": row.message_id, "session_id": row.session_id, "role": row.role, "text": row.text,
            "citations": row.citations or [], "safety_verbatim": row.safety_verbatim}


def create_session(engine: Engine, claims: Claims, wo_id: str | None) -> dict:
    if wo_id:
        facts.job_facts(engine, wo_id, claims.engineer_id)  # refuses another engineer's job
    with rls_transaction(engine, RlsContext.from_claims(claims)) as conn:
        row = conn.execute(text("INSERT INTO app.copilot_sessions (session_id, user_id, wo_id) "
                                "VALUES (:s, :u, :w) RETURNING *"),
                           {"s": sortable_id("cs"), "u": claims.sub, "w": wo_id}).first()
    return {"session_id": row.session_id, "wo_id": row.wo_id, "created_at": _iso(row.created_at)}


def _session(conn, session_id: str, user_id: str):
    row = conn.execute(text("SELECT * FROM app.copilot_sessions WHERE session_id = :s AND user_id = :u"),
                       {"s": session_id, "u": user_id}).first()
    if row is None:
        raise NotFound(f"Copilot session not found: {session_id}")
    return row


def _add(conn, session_id: str, role: str, body: str, cites=None, verbatim=False) -> dict:
    return _message(conn.execute(text(
        "INSERT INTO app.copilot_messages (message_id, session_id, role, text, citations, safety_verbatim, created_at) "
        "VALUES (:m, :s, :r, :x, CAST(:c AS jsonb), :v, :at) RETURNING *"),
        {"m": sortable_id("cm"), "s": session_id, "r": role, "x": body, "c": json.dumps(cites or []),
         "v": verbatim, "at": datetime.now(UTC)}).first())


def last_answer(engine: Engine, claims: Claims, session_id: str) -> dict | None:
    with rls_transaction(engine, RlsContext.from_claims(claims)) as conn:
        _session(conn, session_id, claims.sub)
        row = conn.execute(text("SELECT * FROM app.copilot_messages WHERE session_id = :s "
                                "ORDER BY created_at DESC, message_id DESC LIMIT 1"), {"s": session_id}).first()
    if not row or row.role != "assistant":
        return None
    return {**_message(row), "actions": actions.for_message(engine, row.message_id)}


def _sections(engine: Engine, claims: Claims, question: str) -> list[dict]:
    """Passages of the knowledge base this engineer may read; none when it is empty or cannot be searched."""
    try:
        found = search(engine, RlsContext.from_claims(claims), question, providers.get_adapter("embedder"), top_k=3)
    except Exception:  # an answer from the job records is better than no answer
        log.exception("knowledge search failed")
        return []
    return [{"chunk_id": c.chunk_id, "doc_id": c.doc_id, "section_ref": c.section_ref, "doc_type": c.doc_type,
             "title": c.title, "text": c.text} for c in found]


def _cited_path(engine: Engine, claims: Claims, question: str, job: dict) -> dict:
    """The stricter path for a real model (tasks 183, 184): search, enough sources?, cited answer, checks."""
    ctx = RlsContext.from_claims(claims)
    llm = providers.get_adapter("llm")
    graph = fix_path.build_fix_graph(llm, KnowledgeTools(ctx), ctx)
    return graph.invoke({"input": question, "ticket_id": job.get("ticket_id"), "product_id": job.get("model_id")})


def post_message(engine: Engine, claims: Claims, session_id: str, question: str,
                 upload_ids: list[str] | None = None) -> dict:
    """Store the engineer's question and the answer. Returns the question."""
    guard = providers.get_adapter("guard")
    with rls_transaction(engine, RlsContext.from_claims(claims)) as conn:
        session = _session(conn, session_id, claims.sub)
        mine = _add(conn, session_id, "user", question)
        checked = guard.check(question, direction="input")
        if not checked.allowed:
            refusals.tell_lead(claims.sub, "engineer copilot", question, checked.reasons)
            _add(conn, session_id, "assistant", BLOCKED)
            return mine
    real = not providers.is_fake("llm", providers.selected()["llm"])
    codes, note, described = [], "", ""
    if upload_ids:
        codes, note, described = copilot_support.read_photo(engine, providers.get_adapter("llm"), session.wo_id, upload_ids[0])
    asked = f"{question} (from the photo: error code {', '.join(codes)})" if codes else question
    found = facts.job_facts(engine, session.wo_id, claims.engineer_id, asked)
    job = found.get("job") or {}
    sections = _sections(engine, claims, f"{asked} {job.get('model_name') or ''}")
    safety = any(s["doc_type"] == "sop" for s in sections)
    cited = _cited_path(engine, claims, asked, job) if real and job and not safety else {}
    if cited.get("status") == "answered":
        answer, verbatim = cited["output"], False
        cites = [{**c, "title": c.get("title") or c["doc_id"]} for c in cited["citations"]]
    elif job and not copilot_support.on_topic(asked, found):
        answer, verbatim, cites = NO_SOURCE, False, []
    else:
        state = run_graph(registry.get_graph("copilot"), "copilot", {
            "question": asked, "facts": found, "sections": sections, "ticket_id": job.get("ticket_id"),
            "use_model": real}, tracer=PostgresAgentTracer(engine))
        cites = facts.citations(found) + [
            {**{k: s[k] for k in ("chunk_id", "doc_id", "section_ref", "doc_type", "title")}, "quote": s["text"][:400]}
            for s in sections]
        cites = list({x["chunk_id"]: x for x in cites}.values())
        answer, verbatim = state["output"], state.get("safety_verbatim", False)
    tried = {t["case_id"] for t in (found.get("advice") or {}).get("already_tried", [])}
    for case in copilot_support.similar_by_photo(engine, RlsContext.from_claims(claims), described,
                                                 job.get("model_id"), tried):
        answer = f"{answer}\n\nA similar photo was seen before. What was done: {case['fix']}"
        cites.append({"chunk_id": case["chunk_id"], "doc_id": f"img-{case['case_id']}", "section_ref": "photo",
                      "doc_type": "image_case", "title": "Earlier photo case", "quote": case["description"][:400]})
    if note:
        answer = f"{answer}\n\n{note}"
    if not guard.check(answer, direction="output").allowed:
        answer, cites, verbatim = UNSAFE, [], False
    with rls_transaction(engine, RlsContext.from_claims(claims)) as conn:
        reply = _add(conn, session_id, "assistant", answer, cites, verbatim)
    if job and answer not in (BLOCKED, UNSAFE):
        actions.propose(engine, reply["message_id"], claims.sub, job)
    return mine
