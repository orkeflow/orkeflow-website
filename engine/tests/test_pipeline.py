import pytest

from orkeflow_engine.models import Page, StepResult
from orkeflow_engine.pipeline import run
from tests.fakes import FakeStore, StubAgent, make_lead

RUN = "5582f9b4-6b82-442f-82b9-cb11425e9458"


def steps(store):
    return [c for c in store.calls if c[0] in ("start_step", "finish_step")]


def test_runs_agents_in_order_and_succeeds():
    store = FakeStore(lead=make_lead())
    assert run(RUN, store, [StubAgent("intake", critical=True), StubAgent("scout")]) == "succeeded"
    assert steps(store) == [
        ("start_step", RUN, "intake"), ("finish_step", RUN, "intake", "succeeded", None),
        ("start_step", RUN, "scout"), ("finish_step", RUN, "scout", "succeeded", None),
    ]
    assert store.run_status == ("succeeded", None)


def test_a_failed_critical_step_stops_the_run():
    store = FakeStore(lead=make_lead())
    scout = StubAgent("scout")
    status = run(RUN, store, [StubAgent("intake", StepResult("failed", error="invalid_lead"), critical=True), scout])
    assert status == "failed"
    assert not scout.ran
    assert store.run_status == ("failed", "intake_failed")


def test_a_failed_optional_step_does_not_fail_the_run():
    store = FakeStore(lead=make_lead())
    status = run(RUN, store, [StubAgent("intake", critical=True), StubAgent("scout", StepResult("failed", error="crawl_empty"))])
    assert status == "succeeded"
    assert ("finish_step", RUN, "scout", "failed", "crawl_empty") in store.calls


def test_a_retry_skips_steps_that_already_succeeded():
    store = FakeStore(lead=make_lead(), done={"intake"})
    intake = StubAgent("intake", critical=True)
    run(RUN, store, [intake, StubAgent("scout")])
    assert not intake.ran
    assert [c[2] for c in store.calls if c[0] == "start_step"] == ["scout"]
    assert ("mark_running", RUN) in store.calls


def test_an_agent_exception_is_recorded_as_a_failed_step():
    store = FakeStore(lead=make_lead())
    run(RUN, store, [StubAgent("intake", critical=True), StubAgent("scout", raises=ValueError("boom"))])
    assert ("finish_step", RUN, "scout", "failed", "unexpected_ValueError") in store.calls


def test_saves_pages_before_finishing_the_step():
    store = FakeStore(lead=make_lead())
    pages = [Page("https://ornek.com/", "Ana", "# x")]
    run(RUN, store, [StubAgent("scout", StepResult("succeeded", {"pages": 1}, pages=pages))])
    names = [c[0] for c in store.calls]
    assert names.index("save_pages") < names.index("finish_step")


def test_a_store_failure_marks_the_run_failed_and_reraises_for_a_modal_retry():
    store = FakeStore(lead=make_lead(), fail_on="start_step")
    with pytest.raises(ConnectionError):
        run(RUN, store, [StubAgent("intake", critical=True)])
    assert store.run_status == ("failed", "store_ConnectionError")


def test_a_missing_lead_fails_the_run():
    store = FakeStore(lead=None)
    assert run(RUN, store, [StubAgent("intake", critical=True)]) == "failed"
    assert store.run_status == ("failed", "lead_missing")


def test_logs_never_contain_lead_contents(capsys):
    lead = make_lead()
    run(RUN, FakeStore(lead=lead), [StubAgent("intake", critical=True), StubAgent("scout")])
    out = capsys.readouterr().out
    assert RUN in out
    for secret in (lead.email, lead.name, lead.site, lead.need):
        assert secret not in out
