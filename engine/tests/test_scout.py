from orkeflow_engine.agents.scout import MAX_CHARS, MAX_PAGES, Scout
from orkeflow_engine.models import Page, RunContext
from tests.fakes import make_lead


class StubCrawler:
    def __init__(self, pages=None, raises=None):
        self.pages, self.raises, self.calls = pages or [], raises, []

    def crawl(self, url, max_pages):
        self.calls.append((url, max_pages))
        if self.raises:
            raise self.raises
        return self.pages


def run(crawler, **lead):
    return Scout(crawler).run(RunContext("run-1", make_lead(**lead)))


def test_skips_to_the_description_without_a_site():
    crawler = StubCrawler()
    result = run(crawler, site="")
    assert (result.status, result.output) == ("skipped", {"source": "description"})
    assert crawler.calls == []


def test_crawls_the_site_with_the_page_limit():
    crawler = StubCrawler([Page("https://ornek.com/", "Ana sayfa", "# Merhaba")])
    result = run(crawler)
    assert crawler.calls == [("https://ornek.com/", MAX_PAGES)]
    assert result.status == "succeeded"
    assert result.output == {"source": "site", "pages": 1}
    assert result.pages == [Page("https://ornek.com/", "Ana sayfa", "# Merhaba")]


def test_falls_back_to_the_description_when_the_crawl_fails():
    result = run(StubCrawler(raises=TimeoutError()))
    assert result.status == "failed"
    assert result.error == "crawl_TimeoutError"
    assert result.output == {"source": "description"}


def test_treats_an_empty_or_url_less_crawl_as_failed():
    result = run(StubCrawler([Page("", "Başlıksız", "metin")]))
    assert (result.status, result.error) == ("failed", "crawl_empty")


def test_caps_page_count_and_page_size():
    pages = [Page(f"https://ornek.com/{i}", "t" * 400, "x" * (MAX_CHARS + 5)) for i in range(MAX_PAGES + 10)]
    result = run(StubCrawler(pages))
    assert len(result.pages) == MAX_PAGES
    assert all(len(p.markdown) == MAX_CHARS and len(p.title) == 300 for p in result.pages)


def test_is_not_critical():
    assert Scout.critical is False
