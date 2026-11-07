import json

from orkeflow_engine.signing import sign, verify

RUN = "00000000-0000-4000-8000-000000000001"
# Same vector as tests/pipeline/start.test.ts: the site and the engine must agree byte for byte.
BODY = json.dumps({"type": "orkeflow.pipeline.start", "runId": RUN}, separators=(",", ":")).encode()
EXPECTED = "sha256=fb0b06e2acfdc9fa8346fabb84633eafd8eac1f7b40dfa3b551a5400878c6355"


def test_matches_the_site_signature():
    assert sign(BODY, "test-secret") == EXPECTED


def test_accepts_a_valid_signature():
    assert verify(BODY, EXPECTED, "test-secret")


def test_rejects_a_tampered_body():
    assert not verify(BODY.replace(b"0001", b"0002"), EXPECTED, "test-secret")


def test_rejects_missing_or_malformed_headers_and_an_empty_secret():
    assert not verify(BODY, None, "test-secret")
    assert not verify(BODY, "fb0b06e2", "test-secret")
    assert not verify(BODY, EXPECTED, "")
