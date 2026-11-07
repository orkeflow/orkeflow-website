"""Crawler backed by Apify's website-content-crawler actor (apify-client 3.x)."""

from datetime import timedelta

from apify_client import ApifyClient

from orkeflow_engine.models import Page

ACTOR = "apify/website-content-crawler"
RUN_TIMEOUT = timedelta(seconds=600)


def _page(item: dict) -> Page:
    metadata = item.get("metadata") or {}
    return Page(
        url=item.get("url") or "",
        title=metadata.get("title") or "",
        markdown=item.get("markdown") or item.get("text") or "",
    )


class ApifyCrawler:
    def __init__(self, token: str, client=None):
        self.client = client or ApifyClient(token)

    def crawl(self, url: str, max_pages: int) -> list[Page]:
        run = self.client.actor(ACTOR).call(
            run_input={"startUrls": [{"url": url}], "maxCrawlPages": max_pages, "crawlerType": "playwright:adaptive"},
            run_timeout=RUN_TIMEOUT,
        )
        if run is None:
            raise RuntimeError("apify_run_missing")
        return [_page(item) for item in self.client.dataset(run.default_dataset_id).iterate_items()]
