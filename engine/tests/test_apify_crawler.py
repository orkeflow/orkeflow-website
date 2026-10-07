from datetime import timedelta
from types import SimpleNamespace

import pytest

from orkeflow_engine.apify_crawler import ACTOR, ApifyCrawler
from orkeflow_engine.models import Page

ITEMS = [
    {"url": "https://ornek.com/", "metadata": {"title": "Ana sayfa"}, "markdown": "# Merhaba"},
    {"url": "https://ornek.com/iletisim", "metadata": None, "text": "Bize yazın"},
]


class FakeClient:
    """The slice of apify-client 3.x the crawler uses: actor(...).call(...) and dataset(...).iterate_items()."""

    def __init__(self, run):
        self.run, self.calls = run, []

    def actor(self, name):
        self.calls.append(("actor", name))
        return SimpleNamespace(call=lambda **kwargs: self.calls.append(("call", kwargs)) or self.run)

    def dataset(self, dataset_id):
        self.calls.append(("dataset", dataset_id))
        return SimpleNamespace(iterate_items=lambda: iter(ITEMS))


EXPECTED = [Page("https://ornek.com/", "Ana sayfa", "# Merhaba"), Page("https://ornek.com/iletisim", "", "Bize yazın")]


def test_crawls_with_the_website_content_crawler():
    client = FakeClient(SimpleNamespace(default_dataset_id="ds-1"))
    assert ApifyCrawler("token", client=client).crawl("https://ornek.com/", 25) == EXPECTED
    assert client.calls[0] == ("actor", ACTOR)
    _, kwargs = client.calls[1]
    assert kwargs["run_input"]["startUrls"] == [{"url": "https://ornek.com/"}]
    assert kwargs["run_input"]["maxCrawlPages"] == 25
    assert kwargs["run_timeout"] == timedelta(seconds=600)
    assert client.calls[2] == ("dataset", "ds-1")


def test_raises_when_apify_returns_no_run():
    with pytest.raises(RuntimeError, match="apify_run_missing"):
        ApifyCrawler("token", client=FakeClient(None)).crawl("https://ornek.com/", 25)
