"""Learning module routes: the read-only report. Phase 0: counts come from the fixture cases."""
from collections import Counter
from datetime import UTC, datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import text

from app.core.contract import contract_roles, guard
from app.core.deps import get_engine
from app.core.fixtures import NOW, load
from app.core.security import Claims
from app.core.settings import get_settings
from app.db.rls import RlsContext, rls_transaction
from app.modules.learning import gates, service
from app.providers import registry

router = APIRouter(tags=["lead"])
DECIDE = contract_roles("decideLearnedFix")


class Decision(BaseModel):
    approve: bool


@router.get("/learning/approvals", operation_id="listLearnedFixes", dependencies=guard("listLearnedFixes"))
def list_learned_fixes():
    engine = get_engine()
    return {"items": gates.pending(engine) if engine else []}


@router.post("/learning/approvals/{id}/decide", operation_id="decideLearnedFix")
def decide_learned_fix(id: str, body: Decision, claims: Claims = Depends(DECIDE)):
    engine = get_engine()
    if engine is None:
        raise HTTPException(404, f"Nothing is waiting with id {id}")
    try:
        return gates.decide(engine, id, body.approve, claims.sub, registry.get_adapter("embedder"),
                            get_settings().database_url_ingest)
    except LookupError as exc:
        raise HTTPException(404, str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(409, str(exc)) from exc


@router.get("/learning/cases", operation_id="listLearnedCases", dependencies=guard("listLearnedCases"))
def list_learned_cases():
    if engine := get_engine():
        return {"items": service.recent_cases(engine)}
    return {"items": []}


@router.get("/learning/report", operation_id="getLearningReport", dependencies=guard("getLearningReport"))
def get_learning_report():
    if engine := get_engine():
        with rls_transaction(engine, RlsContext.system()) as conn:
            rows = conn.execute(text("SELECT status, count(*) AS n FROM app.resolved_cases GROUP BY status")).all()
        return {"counts": {r.status: r.n for r in rows}, "generated_at": datetime.now(UTC).isoformat()}
    return {"counts": dict(Counter(c["status"] for c in load("resolved_cases"))), "generated_at": NOW}
