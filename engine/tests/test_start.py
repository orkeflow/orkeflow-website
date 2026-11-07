import json

from orkeflow_engine.signing import sign
from orkeflow_engine.start import handle_start
from tests.fakes import FakeStore

RUN = "5582f9b4-6b82-442f-82b9-cb11425e9458"
SECRET = "test-secret"


def body(**overrides):
    return json.dumps({"type": "orkeflow.pipeline.start", "runId": RUN, **overrides}).encode()


def call(raw, store, spawned, signature=None):
    return handle_start(raw, signature or sign(raw, SECRET), SECRET, store, spawned.append)


def test_claims_and_spawns_a_queued_run():
    store, spawned = FakeStore(), []
    assert call(body(), store, spawned) == (202, {"ok": True, "started": True})
    assert spawned == [RUN]


def test_a_repeated_request_does_not_spawn_twice():
    store, spawned = FakeStore(), []
    call(body(), store, spawned)
    assert call(body(), store, spawned) == (200, {"ok": True, "started": False})
    assert spawned == [RUN]


def test_rejects_a_bad_signature_without_touching_the_run():
    store, spawned = FakeStore(), []
    status, _ = call(body(), store, spawned, signature="sha256=00")
    assert status == 401
    assert store.calls == [] and spawned == []


def test_rejects_oversized_bodies():
    raw = body(pad="x" * 5000)
    assert call(raw, FakeStore(), [])[0] == 413


def test_rejects_malformed_payloads():
    for raw in [b"not json", b"[]", body(type="other"), body(runId="nope"), body(runId=5)]:
        assert call(raw, FakeStore(), [])[0] == 400, raw


def test_puts_the_run_back_when_spawning_fails():
    store = FakeStore()

    def broken_spawn(run_id):
        raise RuntimeError("modal down")

    raw = body()
    assert handle_start(raw, sign(raw, SECRET), SECRET, store, broken_spawn) == (503, {"ok": False, "code": "spawn_failed"})
    assert ("release_run", RUN) in store.calls
