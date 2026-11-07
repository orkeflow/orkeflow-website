"""Modal app: `start` (the signed web endpoint the site calls) and `run_pipeline` (the agents, in the background).

Dev:    modal serve -m orkeflow_engine.app
Deploy: modal deploy -m orkeflow_engine.app
"""

import os

import modal
from fastapi import Request
from fastapi.responses import JSONResponse

from orkeflow_engine.agents.intake import Intake
from orkeflow_engine.agents.scout import Scout
from orkeflow_engine.apify_crawler import ApifyCrawler
from orkeflow_engine.db import SupabaseStore
from orkeflow_engine.pipeline import run as run_agents
from orkeflow_engine.start import handle_start

app = modal.App("orkeflow-engine")
image = (
    modal.Image.debian_slim(python_version="3.12")
    .pip_install("fastapi[standard]>=0.115", "supabase>=2.10", "apify-client>=3.2,<4")
    .add_local_python_source("orkeflow_engine")
)
secrets = [modal.Secret.from_name("orkeflow-engine")]


@app.function(image=image, secrets=secrets, retries=2, timeout=1800)
def run_pipeline(run_id: str) -> str:
    agents = [Intake(), Scout(ApifyCrawler(os.environ["APIFY_TOKEN"]))]
    return run_agents(run_id, SupabaseStore.from_env(), agents)


@app.function(image=image, secrets=secrets)
@modal.fastapi_endpoint(method="POST")
async def start(request: Request) -> JSONResponse:
    status, payload = handle_start(
        await request.body(),
        request.headers.get("x-orkeflow-signature"),
        os.environ["PIPELINE_WEBHOOK_SECRET"],
        SupabaseStore.from_env(),
        run_pipeline.spawn,
    )
    return JSONResponse(payload, status_code=status)
