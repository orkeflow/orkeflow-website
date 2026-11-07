from dataclasses import dataclass, field
from typing import Any, Literal

StepStatus = Literal["succeeded", "failed", "skipped"]


@dataclass(frozen=True)
class Lead:
    id: str
    name: str
    email: str
    site: str  # "" when the visitor left it empty
    need: str


@dataclass(frozen=True)
class Page:
    url: str
    title: str
    markdown: str


@dataclass
class StepResult:
    status: StepStatus
    output: dict[str, Any] = field(default_factory=dict)
    error: str | None = None  # an outcome code such as "crawl_TimeoutError", never free text with lead data
    pages: list[Page] = field(default_factory=list)


@dataclass(frozen=True)
class RunContext:
    run_id: str
    lead: Lead
