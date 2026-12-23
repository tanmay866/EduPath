"""The landing page shows the real plan for each career at each pace, copied
into a JSON file.

A copy drifts. This fails when the generator changes and the copy does not,
so the page cannot promise a plan the product no longer builds.
"""
import json
import math
import re
from pathlib import Path

import pytest

from agents.roadmap_generator import RoadmapGeneratorAgent

FRONTEND = Path(__file__).resolve().parents[2] / "frontend"
PLANS = FRONTEND / "src/Pages/Home/plans.json"


# Skips only without the frontend. If the file alone is missing it should fail.
@pytest.mark.skipif(not FRONTEND.exists(), reason="frontend is not checked out beside this service")
def test_landing_page_plans_match_the_generator():
    generator = RoadmapGeneratorAgent()
    for role, paces in json.loads(PLANS.read_text()).items():
        for hours, shown in paces.items():
            plan = generator.generate({
                "user_id": "x", "target_role": role, "experience_level": "beginner",
                "hours_per_week": int(hours), "skill_gaps": [], "skill_scores": {}, "current_skills": [],
            })
            built = [[s["skill"], s["start_week"], s["end_week"]] for s in plan["skills"]]
            assert shown == {"weeks": plan["total_duration_weeks"], "skills": built}, (role, hours)


SKILLS = FRONTEND / "src/Pages/HowItWorks/skills.json"


@pytest.mark.skipif(not FRONTEND.exists(), reason="frontend is not checked out beside this service")
def test_how_it_works_shows_the_skills_and_totals_the_generator_builds():
    """That page adds up hours itself when a visitor ticks what they know."""
    generator = RoadmapGeneratorAgent()

    def build(role, known):
        return generator.generate({
            "user_id": "x", "target_role": role, "experience_level": "beginner",
            "hours_per_week": 10, "skill_gaps": [], "current_skills": [],
            "skill_scores": {name: 100 for name in known},
        })

    for role, shown in json.loads(SKILLS.read_text()).items():
        assert shown == [
            {"name": s["skill"], "hours": s["hours_allocated"], "needs": s["dependencies"], "build": s["mini_project"]["title"]}
            for s in build(role, [])["skills"]
        ], role
        for skipped in range(1, len(shown)):
            known = [s["name"] for s in shown[:skipped]]
            weeks = math.ceil(sum(s["hours"] for s in shown[skipped:]) / 10)
            assert build(role, known)["total_duration_weeks"] == weeks, (role, known)


SETTINGS = FRONTEND.parent / "backend/models/Settings.js"


@pytest.mark.skipif(not SETTINGS.exists(), reason="backend is not checked out beside this service")
def test_the_default_plan_limit_does_not_cut_a_track_the_site_shows_whole():
    limit = int(re.search(r"maxModules: \{ type: Number, default: (\d+)", SETTINGS.read_text()).group(1))
    longest = max(len(skills) for skills in json.loads(SKILLS.read_text()).values())
    assert limit >= longest
