"""The start request from the site: verify, claim the run once, hand it to the background worker."""

import json
import re
from collections.abc import Callable

from orkeflow_engine.pipeline import log
from orkeflow_engine.signing import verify

MAX_BODY = 4096
START_TYPE = "orkeflow.pipeline.start"
UUID_RE = re.compile(r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$", re.IGNORECASE)


def handle_start(body: bytes, signature: str | None, secret: str, store, spawn: Callable[[str], object]) -> tuple[int, dict]:
    if len(body) > MAX_BODY:
        return 413, {"ok": False, "code": "too_large"}
    if not verify(body, signature, secret):
        return 401, {"ok": False, "code": "bad_signature"}
    try:
        payload = json.loads(body)
    except ValueError:
        return 400, {"ok": False, "code": "bad_json"}
    if not isinstance(payload, dict) or payload.get("type") != START_TYPE:
        return 400, {"ok": False, "code": "bad_request"}
    run_id = payload.get("runId")
    if not isinstance(run_id, str) or not UUID_RE.match(run_id):
        return 400, {"ok": False, "code": "bad_request"}
    if not store.claim_run(run_id):
        log("start_ignored", run_id=run_id)
        return 200, {"ok": True, "started": False}
    try:
        spawn(run_id)
    except Exception as error:
        store.release_run(run_id)
        log("start_spawn_failed", run_id=run_id, error=type(error).__name__)
        return 503, {"ok": False, "code": "spawn_failed"}
    log("run_started", run_id=run_id)
    return 202, {"ok": True, "started": True}
