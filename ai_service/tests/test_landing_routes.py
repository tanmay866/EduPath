"""The landing page shows the real plan for each career at each pace, copied
into a JSON file.

A copy drifts. This fails when the generator changes and the copy does not,
so the page cannot promise a plan the product no longer builds.
"""
import json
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
