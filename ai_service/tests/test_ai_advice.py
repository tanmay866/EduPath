"""
Where study advice after a skill test comes from.

The model behind it had been unreachable for months and nothing failed: every
learner got the templates. So these pin which model is asked, what happens when
the first one is busy, and that a learner still gets advice when none answers.
"""

import importlib
import sys
from pathlib import Path
from types import SimpleNamespace

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

# By path: `agents` exports an instance under the same name as this module.
module = importlib.import_module("agents.skill_assessment_service")

ANSWER = "1. **Write** one middleware by hand.\n2. Add an error handler.\n3) Read the routing guide.\n- Test a 404."


class FakeClient:
    """Answers like the real client, and refuses the models it is told to."""

    refuses = ()
    built_with = None

    def __init__(self, **options):
        type(self).built_with = options
        self.calls = []

    def chat_completion(self, **request):
        self.calls.append(request)
        if request["model"] in self.refuses:
            raise RuntimeError("429 Too Many Requests")
        return SimpleNamespace(choices=[SimpleNamespace(message=SimpleNamespace(content=ANSWER))])


@pytest.fixture
def service(monkeypatch):
    def build(key="test-key", refuses=()):
        monkeypatch.setattr(FakeClient, "refuses", refuses)
        monkeypatch.setattr(module, "InferenceClient", FakeClient)
        monkeypatch.setattr(module.settings, "GROQ_API_KEY", key)
        monkeypatch.setattr(module.settings, "GROQ_MODEL", "first")
        monkeypatch.setattr(module.settings, "GROQ_FALLBACK_MODEL", "second")
        return module.SkillAssessmentService()

    return build


def advice(service):
    return service._generate_llm_recommendations("Express.js", "weak_intermediate", ["middleware"], "MERN Developer")


def test_asks_groq_with_the_configured_key(service):
    assert service().llm is not None
    assert FakeClient.built_with["api_key"] == "test-key"
    assert "api.groq.com" in FakeClient.built_with["base_url"]


def test_both_tries_fit_inside_the_time_the_backend_waits(service):
    service()
    assert FakeClient.built_with["timeout"] * 2 < 30


def test_advice_loses_its_list_markers_and_markdown(service):
    assert advice(service()) == [
        "Write one middleware by hand.",
        "Add an error handler.",
        "Read the routing guide.",
        "Test a 404.",
    ]


def test_a_busy_first_model_hands_over_to_the_second(service):
    busy = service(refuses=("first",))
    assert advice(busy)[0] == "Write one middleware by hand."
    assert [call["model"] for call in busy.llm.calls][-2:] == ["first", "second"]


def test_templates_are_used_when_no_model_answers(service):
    working = service()
    FakeClient.refuses = ("first", "second")
    assert advice(working) == working._generate_rule_based_recommendations("weak_intermediate", ["middleware"], "Express.js")


def test_without_a_key_nothing_is_called(service):
    assert service(key=None).llm is None
