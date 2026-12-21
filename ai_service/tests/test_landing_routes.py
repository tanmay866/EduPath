"""The landing page shows each career's real stops, copied into a JSON file.

A copy drifts. This fails when the generator changes and the copy does not,
so the page cannot promise a route the product no longer builds.
"""
import json
from pathlib import Path

import pytest

from agents.roadmap_generator import RoadmapGeneratorAgent

ROUTES = Path(__file__).resolve().parents[2] / "frontend/src/Pages/Home/routes.json"


@pytest.mark.skipif(not ROUTES.exists(), reason="frontend is not checked out beside this service")
def test_landing_page_routes_match_the_generator():
    generator = RoadmapGeneratorAgent()
    for role, stops in json.loads(ROUTES.read_text()).items():
        plan = generator.generate({
            "user_id": "x", "target_role": role, "experience_level": "beginner",
            "hours_per_week": 10, "skill_gaps": [], "skill_scores": {}, "current_skills": [],
        })
        assert stops == [{"skill": s["skill"], "week": s["start_week"]} for s in plan["skills"]], role
