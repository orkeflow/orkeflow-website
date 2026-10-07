import pytest

from orkeflow_engine.agents.intake import Intake
from orkeflow_engine.models import RunContext
from tests.fakes import make_lead


def run(**overrides):
    return Intake().run(RunContext("run-1", make_lead(**overrides)))


def test_accepts_a_valid_lead_and_notes_the_site():
    result = run()
    assert result.status == "succeeded"
    assert result.output == {"has_site": True}


def test_accepts_a_lead_without_a_site():
    assert run(site="").output == {"has_site": False}


@pytest.mark.parametrize(
    "field, value",
    [
        ("name", "  "),
        ("name", "x" * 121),
        ("email", "not-an-email"),
        ("need", "kısa"),
        ("need", "x" * 2001),
        ("site", "ftp://ornek.com"),
        ("site", "https://localhost"),
    ],
)
def test_rejects_invalid_fields(field, value):
    result = run(**{field: value})
    assert result.status == "failed"
    assert result.error == "invalid_lead"
    assert result.output == {"errors": [field]}


def test_is_critical():
    assert Intake.critical is True
