"""Supabase access for the engine. Uses the service role: RLS is for panel users, not for the engine."""

import os
from datetime import UTC, datetime

from supabase import Client, create_client

from orkeflow_engine.models import Lead, Page, StepResult


def _now() -> str:
    return datetime.now(UTC).isoformat()


class SupabaseStore:
    def __init__(self, client: Client):
        self.db = client

    @classmethod
    def from_env(cls) -> "SupabaseStore":
        return cls(create_client(os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_ROLE_KEY"]))

    # --- runs ---------------------------------------------------------------------------------

    def claim_run(self, run_id: str) -> bool:
        """queued → running, once: a repeated start request finds nothing left to claim."""
        rows = (
            self.db.table("pipeline_runs")
            .update({"status": "running", "started_at": _now(), "error": None})
            .eq("id", run_id)
            .eq("status", "queued")
            .execute()
            .data
        )
        return bool(rows)

    def release_run(self, run_id: str) -> None:
        """Puts a claimed run back in the queue when it could not be spawned."""
        self.db.table("pipeline_runs").update({"status": "queued", "started_at": None}).eq("id", run_id).execute()

    def mark_running(self, run_id: str) -> None:
        self.db.table("pipeline_runs").update({"status": "running", "error": None, "finished_at": None}).eq("id", run_id).execute()

    def finish_run(self, run_id: str, status: str, error: str | None = None) -> None:
        self.db.table("pipeline_runs").update({"status": status, "error": error, "finished_at": _now()}).eq("id", run_id).execute()

    def load_lead(self, run_id: str) -> Lead | None:
        # maybe_single().execute() answers None when no row matches (supabase-py 2.x).
        run = self.db.table("pipeline_runs").select("lead_id").eq("id", run_id).maybe_single().execute()
        if not run or not run.data:
            return None
        row = self.db.table("leads").select("id, name, email, site, need").eq("id", run.data["lead_id"]).maybe_single().execute()
        return Lead(**row.data) if row and row.data else None

    # --- steps --------------------------------------------------------------------------------

    def succeeded_agents(self, run_id: str) -> set[str]:
        rows = self.db.table("pipeline_steps").select("agent").eq("run_id", run_id).eq("status", "succeeded").execute().data
        return {row["agent"] for row in rows}

    def start_step(self, run_id: str, agent: str) -> None:
        self.db.table("pipeline_steps").upsert(
            {"run_id": run_id, "agent": agent, "status": "running", "output": {}, "error": None, "started_at": _now(), "finished_at": None},
            on_conflict="run_id,agent",
        ).execute()

    def finish_step(self, run_id: str, agent: str, result: StepResult) -> None:
        self.db.table("pipeline_steps").update(
            {"status": result.status, "output": result.output, "error": result.error, "finished_at": _now()}
        ).eq("run_id", run_id).eq("agent", agent).execute()

    def save_pages(self, run_id: str, pages: list[Page]) -> None:
        """Replaces the run's pages, so a retried scout does not duplicate them."""
        self.db.table("lead_pages").delete().eq("run_id", run_id).execute()
        if pages:
            self.db.table("lead_pages").insert(
                [{"run_id": run_id, "url": p.url, "title": p.title, "markdown": p.markdown} for p in pages]
            ).execute()
