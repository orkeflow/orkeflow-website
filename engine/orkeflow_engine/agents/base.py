from typing import Protocol

from orkeflow_engine.models import RunContext, StepResult


class Agent(Protocol):
    name: str  # a value of the pipeline_agent enum
    critical: bool  # a failed critical step ends the run as failed

    def run(self, ctx: RunContext) -> StepResult: ...
