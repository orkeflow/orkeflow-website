"""Re-checks the stored lead with the form's rules (src/lib/lead/schema.ts) before any agent spends money on it."""

import re
from urllib.parse import urlparse

from orkeflow_engine.models import RunContext, StepResult

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]{2,}$")


def _is_web_url(value: str) -> bool:
    url = urlparse(value)
    return url.scheme in ("http", "https") and "." in (url.hostname or "")


class Intake:
    name = "intake"
    critical = True

    def run(self, ctx: RunContext) -> StepResult:
        lead = ctx.lead
        errors = []
        if not lead.name.strip() or len(lead.name) > 120:
            errors.append("name")
        if len(lead.email) > 254 or not EMAIL_RE.match(lead.email):
            errors.append("email")
        if not 20 <= len(lead.need.strip()) <= 2000:
            errors.append("need")
        if lead.site and not _is_web_url(lead.site):
            errors.append("site")
        if errors:
            return StepResult("failed", {"errors": errors}, error="invalid_lead")
        return StepResult("succeeded", {"has_site": bool(lead.site)})
