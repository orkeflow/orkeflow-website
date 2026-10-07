"""Runs the agents over one lead, in order, recording every step. Knows nothing about Modal."""

import json
from collections.abc import Sequence

from orkeflow_engine.agents.base import Agent
from orkeflow_engine.models import RunContext, StepResult


def log(event: str, **fields) -> None:
    """One JSON line per event. Fields are ids and outcome codes only, never lead contents."""
    print(json.dumps({"event": event, **fields}), flush=True)


def _best_effort(action) -> None:
    try:
        action()
    except Exception:  # the store is what failed; the caller re-raises the original error
        pass


def run(run_id: str, store, agents: Sequence[Agent]) -> str:
    """Returns the run's final status. Steps that already succeeded (a Modal retry) are skipped."""
    try:
        lead = store.load_lead(run_id)
        if lead is None:
            store.finish_run(run_id, "failed", "lead_missing")
            log("run_finished", run_id=run_id, status="failed", error="lead_missing")
            return "failed"
        store.mark_running(run_id)
        ctx = RunContext(run_id, lead)
        done = store.succeeded_agents(run_id)
        failed_critical = None
        for agent in agents:
            if agent.name in done:
                continue
            store.start_step(run_id, agent.name)
            try:
                result = agent.run(ctx)
            except Exception as error:  # an agent bug: retrying would only repeat it
                result = StepResult("failed", error=f"unexpected_{type(error).__name__}")
            if result.pages:
                store.save_pages(run_id, result.pages)
            store.finish_step(run_id, agent.name, result)
            log("step_finished", run_id=run_id, agent=agent.name, status=result.status, error=result.error)
            if result.status == "failed" and agent.critical:
                failed_critical = agent.name
                break
    except Exception as error:
        # The store failed (Supabase unreachable). Leave a trace, then let Modal retry the whole run.
        _best_effort(lambda: store.finish_run(run_id, "failed", f"store_{type(error).__name__}"))
        log("run_error", run_id=run_id, error=type(error).__name__)
        raise
    status, error = ("failed", f"{failed_critical}_failed") if failed_critical else ("succeeded", None)
    store.finish_run(run_id, status, error)
    log("run_finished", run_id=run_id, status=status, error=error)
    return status
