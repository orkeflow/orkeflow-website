from orkeflow_engine.simulate import SampleCrawler, main, simulate

NEED = "Teklif maillerini elle giriyorum"


def lines():
    out = []
    return out, out.append


def test_runs_intake_then_scout_over_a_site():
    out, write = lines()
    assert simulate("Test Kullanıcı", "test@orkeflow.test", "example.com", NEED, SampleCrawler(), write) == "succeeded"
    text = "\n".join(out)
    assert text.startswith("Simülasyon (Supabase/Modal yok)")
    assert text.index("intake") < text.index("scout")
    assert "taranan sayfa: 2" in text


def test_skips_the_crawl_without_a_site():
    out, write = lines()
    simulate("Test Kullanıcı", "test@orkeflow.test", "", NEED, SampleCrawler(), write)
    assert any(line.split()[:2] == ["scout", "skipped"] for line in map(str.strip, out))


def test_a_too_short_description_fails_at_intake():
    out, write = lines()
    assert simulate("Test Kullanıcı", "test@orkeflow.test", "example.com", "kısa", SampleCrawler(), write) == "failed"
    assert "intake_failed" in "\n".join(out)


def test_never_prints_the_email(capsys):
    assert main(["--name", "Test Kullanıcı", "--email", "gizli@orkeflow.test", "--site", "example.com", "--need", NEED]) == 0
    assert "gizli@orkeflow.test" not in capsys.readouterr().out


def test_live_mode_needs_an_apify_token(monkeypatch, capsys):
    monkeypatch.delenv("APIFY_TOKEN", raising=False)
    assert main(["--name", "T", "--site", "example.com", "--need", NEED, "--live"]) == 2
