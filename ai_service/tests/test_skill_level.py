"""
What level advice is pitched at.

An accuracy already out of 100 was multiplied by 100 again, so one right answer
read as a perfect score and beginners were told to mentor others. A quiz is
a spread around one level, and any level it never asked about counted as zero.
"""

import importlib
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

module = importlib.import_module("agents.skill_assessment_service")
service = module.SkillAssessmentService.__new__(module.SkillAssessmentService)
service.settings = module.settings
service.llm = None


def quiz(**accuracy):
    """A breakdown where only the named levels were asked about."""
    return {
        level: {"attempted": 10 if level in accuracy else 0, "correct": accuracy.get(level, 0) // 10, "accuracy": accuracy.get(level, 0)}
        for level in ("beginner", "intermediate", "advanced")
    }


def analyse(breakdown, score):
    result = service._analyze_performance("React Hooks", score, score, breakdown, [], "MERN", "Intermediate")
    return result, service._build_analysis_response(result, breakdown, score)


@pytest.mark.parametrize("breakdown, category", [
    (quiz(beginner=20), "weak_beginner"),
    (quiz(beginner=100), "strong_beginner"),
    (quiz(intermediate=50), "weak_intermediate"),
    (quiz(intermediate=90), "strong_intermediate"),
    (quiz(advanced=40), "weak_advanced"),
    (quiz(advanced=90), "strong_advanced"),
    (quiz(beginner=30, advanced=90), "weak_beginner"),
    (quiz(), "weak_beginner"),
])
def test_level_comes_from_what_was_asked(breakdown, category):
    assert service._categorize_performance(breakdown) == category


@pytest.mark.parametrize("breakdown, score", [
    (quiz(beginner=20), 20), (quiz(intermediate=55), 55), (quiz(advanced=100), 100), (quiz(), 0),
])
def test_strength_follows_the_score(breakdown, score):
    assert service._calculate_skill_strength(score, breakdown) == pytest.approx(score)


def test_an_average_learner_is_not_called_an_expert():
    result, response = analyse(quiz(intermediate=55), 55)
    assert "Expert" not in response.estimated_time_to_next_level
    assert not any("Mentor" in step for step in result["nextSteps"])


def test_levels_that_were_not_asked_are_not_weak_areas():
    result, _ = analyse(quiz(intermediate=90), 90)
    assert result["weakAreas"] == []


def test_the_model_is_told_which_questions_were_missed(monkeypatch):
    prompts = []
    monkeypatch.setattr(service, "llm", object())
    monkeypatch.setattr(service, "_ask", lambda prompt: prompts.append(prompt) or "1. Practise closures.")
    service._analyze_performance("React Hooks", 50, 50, quiz(intermediate=50), [], "MERN", "Intermediate", ["Why does this effect loop?"])
    assert "Why does this effect loop?" in prompts[0]


def spread(**counts):
    """A breakdown from (attempted, correct) per level."""
    return {
        level: {"attempted": a, "correct": c, "accuracy": c / a * 100 if a else 0}
        for level in ("beginner", "intermediate", "advanced")
        for a, c in [counts.get(level, (0, 0))]
    }


@pytest.mark.parametrize("breakdown, category", [
    # One slip on an easy question is not a gap in the basics.
    (spread(beginner=(2, 1), intermediate=(3, 3), advanced=(5, 5)), "strong_advanced"),
    (spread(beginner=(4, 2), intermediate=(4, 4), advanced=(2, 2)), "weak_beginner"),
    # A single hard question missed does not make someone strong at that level.
    (spread(intermediate=(9, 9), advanced=(1, 0)), "strong_intermediate"),
    (spread(beginner=(1, 0)), "weak_beginner"),
])
def test_mixed_quizzes(breakdown, category):
    assert service._categorize_performance(breakdown) == category


def test_failing_a_harder_level_is_not_closer_to_moving_up():
    assert module.READINESS["weak_advanced"] <= module.READINESS["weak_intermediate"]
