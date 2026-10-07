"""Reads the visitor's website so the analyst has more than the form text to work with."""

from typing import Protocol

from orkeflow_engine.models import Page, RunContext, StepResult

MAX_PAGES = 25
MAX_CHARS = 20_000  # mirrors the lead_pages.markdown check in the migration
MAX_TITLE = 300


class Crawler(Protocol):
    def crawl(self, url: str, max_pages: int) -> list[Page]: ...


class Scout:
    name = "scout"
    critical = False  # without the site the analyst still has the project description

    def __init__(self, crawler: Crawler):
        self.crawler = crawler

    def run(self, ctx: RunContext) -> StepResult:
        if not ctx.lead.site:
            return StepResult("skipped", {"source": "description"})
        try:
            pages = self.crawler.crawl(ctx.lead.site, MAX_PAGES)
        except Exception as error:  # Apify down, timeout, blocked site: fall back to the description
            return StepResult("failed", {"source": "description"}, error=f"crawl_{type(error).__name__}")
        kept = [Page(p.url, p.title[:MAX_TITLE], p.markdown[:MAX_CHARS]) for p in pages if p.url][:MAX_PAGES]
        if not kept:
            return StepResult("failed", {"source": "description"}, error="crawl_empty")
        return StepResult("succeeded", {"source": "site", "pages": len(kept)}, pages=kept)
