"""
Skill Assessment Service - AI-powered skill analysis
Unified async service for analyzing quiz results and providing intelligent recommendations
"""
import asyncio
import re
import numpy as np
from datetime import datetime
from typing import Dict, List, Optional
from huggingface_hub import InferenceClient

from config import settings, RECOMMENDATION_TEMPLATES, CAREER_SKILL_MAPPING
from models.agent_models import AgentAssessment
from models.schemas import AIAnalysis


GROQ_URL = "https://api.groq.com/openai/v1"
ADVICE_MAX_TOKENS = 1000
# Two tries have to fit inside the 30 seconds the backend waits.
ADVICE_TIMEOUT_SECONDS = 10

# Easiest first; the harder a level, the more it says about the skill.
LEVEL_WEIGHTS = {"beginner": 0.2, "intermediate": 0.3, "advanced": 0.5}
SECURE_ACCURACY = 60
# A quiz may ask only one or two questions at a level, so one slip proves little.
MISSES_THAT_SHOW_A_GAP = 2
READINESS = {
    "weak_beginner": 20.0,
    "weak_intermediate": 40.0,
    "strong_beginner": 60.0,
    "weak_advanced": 40.0,
    "strong_intermediate": 80.0,
    "strong_advanced": 100.0,
}


class SkillAssessmentService:
    """
    AI Service for comprehensive skill assessment analysis
    Combines LLM-powered recommendations with rule-based analysis
    """

    def __init__(self):
        """Initialize the Skill Assessment Service with LLM"""
        self.settings = settings
        self.llm = None
        self._initialize_llm()

    def _initialize_llm(self):
        """
        Connect to Groq, which the backend already uses for interviews and quizzes.

        This went through HuggingFace before and had stopped working in four
        ways at once: the model was no longer served by anyone, a placeholder
        key hid the real one, the pinned client did not know the providers that
        were left, and the account had no credit. Every learner got templates
        and only the startup log said so. Sharing the backend's provider and
        model names means there is one account and one list to keep current.
        """
        if not self.settings.GROQ_API_KEY:
            print("⚠️  No GROQ_API_KEY configured. Study advice will be templated.")
            return

        # The HuggingFace client speaks the same protocol Groq does.
        self.llm = InferenceClient(
            base_url=GROQ_URL,
            api_key=self.settings.GROQ_API_KEY,
            timeout=ADVICE_TIMEOUT_SECONDS,
        )
        try:
            # A real round trip, not just construction. Reachability, the key
            # and the model are only provable by calling.
            self._ask("Reply with the word ready.")
            print("✅ LLM ready: Groq")
        except Exception as e:
            print(f"⚠️  LLM unavailable ({type(e).__name__}: {e}). Study advice will be templated.")
            self.llm = None

    def _ask(self, prompt: str) -> str:
        """One answer from the first model that gives one; raises if none does."""
        last_error = None
        for model in (self.settings.GROQ_MODEL, self.settings.GROQ_FALLBACK_MODEL):
            # The gpt-oss models think first, and that is spent from max_tokens.
            options = {"reasoning_effort": "low"} if model.startswith("openai/gpt-oss") else None
            try:
                response = self.llm.chat_completion(
                    messages=[{"role": "user", "content": prompt}],
                    model=model,
                    max_tokens=ADVICE_MAX_TOKENS,
                    temperature=self.settings.LLM_TEMPERATURE,
                    extra_body=options,
                )
                text = (response.choices[0].message.content or "").strip()
                if text:
                    return text
                last_error = RuntimeError(f"{model} returned an empty answer")
            except Exception as e:
                last_error = e
        raise last_error

    async def assess_skill(
        self,
        skill_name: str,
        normalized_score: float,
        accuracy: float,
        difficulty_breakdown: Dict,
        answers: List[Dict],
        career_path: str,
        user_level: str = "Intermediate",
        user_id: Optional[str] = None,
        missed_questions: Optional[List[str]] = None
    ) -> AIAnalysis:
        """
        Perform comprehensive skill assessment analysis

        Args:
            skill_name: Name of the skill being assessed
            normalized_score: Score normalized to 0-100 scale
            accuracy: Overall accuracy percentage
            difficulty_breakdown: Performance breakdown by difficulty level
            answers: List of quiz answers with details
            career_path: Target career path (MERN, AI, Cyber, etc.)
            user_level: User's current experience level
            user_id: Optional user ID for database storage
            missed_questions: Text of the questions answered wrongly

        Returns:
            AIAnalysis object with comprehensive assessment results
        """
        # Run analysis in executor to avoid blocking
        loop = asyncio.get_event_loop()
        analysis_result = await loop.run_in_executor(
            None,
            self._analyze_performance,
            skill_name,
            normalized_score,
            accuracy,
            difficulty_breakdown,
            answers,
            career_path,
            user_level,
            missed_questions
        )

        # Build response
        ai_analysis = self._build_analysis_response(
            analysis_result,
            difficulty_breakdown,
            accuracy
        )

        # Save to database if user_id provided
        if user_id:
            try:
                await self._save_assessment(
                    user_id=user_id,
                    skill_name=skill_name,
                    career_path=career_path,
                    user_level=user_level,
                    normalized_score=normalized_score,
                    accuracy=accuracy,
                    difficulty_breakdown=difficulty_breakdown,
                    ai_analysis=ai_analysis
                )
            except Exception as e:
                print(f"⚠️  Failed to save assessment to database: {e}")

        return ai_analysis

    def _analyze_performance(
        self,
        skill_name: str,
        normalized_score: float,
        accuracy: float,
        difficulty_breakdown: Dict,
        answers: List[Dict],
        career_path: str,
        user_level: str,
        missed_questions: Optional[List[str]] = None
    ) -> Dict:
        """Core analysis logic (runs synchronously in executor)"""

        # Calculate skill strength score
        skill_strength = self._calculate_skill_strength(
            normalized_score,
            difficulty_breakdown
        )

        # Identify weak areas
        weak_areas = self._identify_weak_areas(
            difficulty_breakdown,
            answers,
            skill_name
        )

        # Determine performance category
        performance_category = self._categorize_performance(difficulty_breakdown)

        # Generate recommendations
        if self.llm:
            recommendations = self._generate_llm_recommendations(
                skill_name,
                performance_category,
                weak_areas,
                career_path,
                missed_questions
            )
        else:
            recommendations = self._generate_rule_based_recommendations(
                performance_category,
                weak_areas,
                skill_name
            )

        # Suggest next steps
        next_steps = self._suggest_next_steps(
            performance_category,
            weak_areas,
            career_path,
            skill_name
        )

        # Calculate performance insights
        performance_insights = self._calculate_performance_insights(
            difficulty_breakdown,
            answers
        )

        return {
            "skillStrength": round(skill_strength, 2),
            "weakAreas": weak_areas,
            "recommendations": recommendations,
            "nextSteps": next_steps,
            "performanceInsights": performance_insights
        }

    @staticmethod
    def _levels_asked(difficulty_breakdown: Dict) -> List[str]:
        """
        The levels a quiz covered, easiest first.

        A level with no questions arrives with an accuracy of 0, which means
        "not asked" and must never be read as "all wrong".
        """
        return [level for level in LEVEL_WEIGHTS if difficulty_breakdown[level]['attempted'] > 0]

    def _calculate_skill_strength(self, score: float, difficulty_breakdown: Dict) -> float:
        """The score out of 100, leaning towards how the harder questions went."""
        asked = self._levels_asked(difficulty_breakdown)
        if not asked:
            return min(100, max(0, score))

        weight = sum(LEVEL_WEIGHTS[level] for level in asked)
        by_level = sum(
            difficulty_breakdown[level]['accuracy'] * LEVEL_WEIGHTS[level] for level in asked
        ) / weight
        strength = score * self.settings.ACCURACY_WEIGHT + by_level * self.settings.DIFFICULTY_WEIGHT
        return min(100, max(0, strength))

    def _identify_weak_areas(
        self,
        difficulty_breakdown: Dict,
        answers: List[Dict],
        skill_name: str
    ) -> List[str]:
        """Identify areas where the user needs improvement"""
        weak_areas = []

        # Check difficulty-based weak areas
        for difficulty, stats in difficulty_breakdown.items():
            if stats['attempted'] > 0 and stats['accuracy'] < 50:
                weak_areas.append(f"{difficulty.capitalize()} level {skill_name} concepts")

        # Analyze incorrect answers
        incorrect_answers = [a for a in answers if not a['isCorrect']]

        if len(incorrect_answers) > 0:
            difficulty_errors = {}
            for ans in incorrect_answers:
                diff = ans['difficulty']
                difficulty_errors[diff] = difficulty_errors.get(diff, 0) + 1

            # Find predominant error pattern
            if difficulty_errors:
                max_errors = max(difficulty_errors.values())
                for diff, count in difficulty_errors.items():
                    if count == max_errors and count >= 3:
                        weak_areas.append(f"Conceptual understanding in {diff.lower()} topics")

        # Add specific weak areas based on skill
        asked = self._levels_asked(difficulty_breakdown)
        if 'beginner' in asked and difficulty_breakdown['beginner']['accuracy'] < SECURE_ACCURACY:
            weak_areas.append(f"Fundamental {skill_name} principles")

        if 'advanced' in asked and difficulty_breakdown['advanced']['accuracy'] < 40:
            weak_areas.append(f"Advanced {skill_name} applications and patterns")

        return list(dict.fromkeys(weak_areas))[:5]

    def _categorize_performance(self, difficulty_breakdown: Dict) -> str:
        """The easiest level that still needs work, else the hardest one passed."""
        asked = self._levels_asked(difficulty_breakdown)
        if not asked:
            return "weak_beginner"

        def missed(level):
            return difficulty_breakdown[level]['attempted'] - difficulty_breakdown[level]['correct']

        passed = [level for level in asked if difficulty_breakdown[level]['accuracy'] >= SECURE_ACCURACY]
        for level in asked:
            if level not in passed and missed(level) >= MISSES_THAT_SHOW_A_GAP:
                return f"weak_{level}"
        return f"strong_{passed[-1]}" if passed else f"weak_{asked[0]}"

    def _generate_llm_recommendations(
        self,
        skill_name: str,
        performance_category: str,
        weak_areas: List[str],
        career_path: str,
        missed_questions: Optional[List[str]] = None
    ) -> List[str]:
        """Generate recommendations using the LLM, falling back if it will not."""
        missed = "\n".join(f"- {question}" for question in missed_questions or [])
        missed_section = f"\nQuestions they answered wrongly:\n{missed}\n" if missed else ""
        prompt = f"""You are an expert learning advisor for {career_path} developers.

Skill: {skill_name}
Performance Level: {performance_category.replace("_", " ")}
Weak Areas: {", ".join(weak_areas) if weak_areas else "None identified"}
{missed_section}
Provide 4 specific, actionable learning recommendations to improve this skill, speaking to the learner as "you". Where questions are listed, address the ideas behind them.
Keep each recommendation to one or two sentences. Reply with a plain numbered list and nothing else: no headings, no Markdown."""

        try:
            text = self._ask(prompt)

            # Chat models answer with a numbered or bulleted list. The old
            # parser split on newlines and kept the markers, so a stored
            # recommendation began "1. " or "- ".
            recommendations = []
            for line in text.splitlines():
                line = re.sub(r"^\s*(?:\d+[.)]|[-*•])\s+", "", line)
                line = re.sub(r"\*\*|`", "", line).strip()
                if not line or line.lower().startswith("recommendation"):
                    continue
                recommendations.append(line)

            return recommendations[:4] if recommendations else self._generate_rule_based_recommendations(
                performance_category, weak_areas, skill_name
            )

        except Exception as e:
            print(f"LLM recommendation generation failed: {e}")
            return self._generate_rule_based_recommendations(
                performance_category, weak_areas, skill_name
            )

    def _generate_rule_based_recommendations(
        self,
        performance_category: str,
        weak_areas: List[str],
        skill_name: str
    ) -> List[str]:
        """Generate recommendations using rule-based templates"""
        base_recommendations = RECOMMENDATION_TEMPLATES.get(
            performance_category,
            RECOMMENDATION_TEMPLATES["weak_intermediate"]
        )

        recommendations = base_recommendations.copy()

        if weak_areas:
            recommendations.append(
                f"Focus specifically on: {', '.join(weak_areas[:2])}"
            )

        recommendations.append(
            f"Complete hands-on projects using {skill_name} to reinforce learning"
        )

        return recommendations[:4]

    def _suggest_next_steps(
        self,
        performance_category: str,
        weak_areas: List[str],
        career_path: str,
        skill_name: str
    ) -> List[str]:
        """Suggest concrete next steps based on analysis"""
        next_steps = []

        # Based on the level reached
        if performance_category == "weak_beginner":
            next_steps.append(f"Complete beginner-level {skill_name} tutorials")
            next_steps.append("Practice 30 minutes daily with simple exercises")
        elif performance_category != "strong_advanced":
            next_steps.append(f"Build 2-3 intermediate {skill_name} projects")
            next_steps.append("Study best practices and design patterns")
        else:
            next_steps.append(f"Contribute to open-source {skill_name} projects")
            next_steps.append("Mentor others and solidify your knowledge")

        # Based on weak areas
        if weak_areas:
            next_steps.append(f"Review and strengthen: {weak_areas[0]}")

        # Career-specific suggestions
        if career_path in CAREER_SKILL_MAPPING:
            related_skills = CAREER_SKILL_MAPPING[career_path]
            if skill_name in related_skills:
                next_steps.append(
                    f"Prepare for {career_path} role by mastering complementary skills"
                )

        return next_steps[:4]

    def _calculate_performance_insights(
        self,
        difficulty_breakdown: Dict,
        answers: List[Dict]
    ) -> Dict[str, float]:
        """Calculate detailed performance metrics"""
        total_questions = sum(d['attempted'] for d in difficulty_breakdown.values())

        insights = {
            "totalQuestions": float(total_questions),
            "beginnerAccuracy": difficulty_breakdown['beginner']['accuracy'],
            "intermediateAccuracy": difficulty_breakdown['intermediate']['accuracy'],
            "advancedAccuracy": difficulty_breakdown['advanced']['accuracy'],
            "consistencyScore": self._calculate_consistency(difficulty_breakdown),
            "progressionReadiness": self._calculate_progression_readiness(difficulty_breakdown)
        }

        return insights

    def _calculate_consistency(self, difficulty_breakdown: Dict) -> float:
        """Calculate consistency across difficulty levels"""
        accuracies = [
            difficulty_breakdown['beginner']['accuracy'],
            difficulty_breakdown['intermediate']['accuracy'],
            difficulty_breakdown['advanced']['accuracy']
        ]

        # Filter out zero values
        accuracies = [a for a in accuracies if a > 0]

        if len(accuracies) < 2:
            return 0.0

        # Lower standard deviation = higher consistency
        std_dev = np.std(accuracies)
        consistency = max(0, 100 - std_dev)

        return round(consistency, 2)

    def _calculate_progression_readiness(self, difficulty_breakdown: Dict) -> float:
        """Calculate readiness to progress to next level"""
        return READINESS[self._categorize_performance(difficulty_breakdown)]

    def _build_analysis_response(
        self,
        analysis_result: Dict,
        difficulty_breakdown: Dict,
        accuracy: float
    ) -> AIAnalysis:
        """Build AIAnalysis response object"""
        performance_insights = analysis_result.get("performanceInsights", {})

        # Build weak areas with severity
        weak_areas_list = []
        for weak_area in analysis_result.get("weakAreas", []):
            weak_areas_list.append({
                "area": weak_area,
                "severity": self._determine_severity(weak_area, difficulty_breakdown),
                "recommendation": f"Focus on improving {weak_area.lower()}"
            })

        # Create AI Analysis response
        return AIAnalysis(
            skill_strength=analysis_result.get("skillStrength", 0.0),
            weak_areas=weak_areas_list,
            strengths=self._identify_strengths(difficulty_breakdown, accuracy),
            recommendations=analysis_result.get("recommendations", []),
            next_steps=analysis_result.get("nextSteps", []),
            consistency_score=performance_insights.get("consistencyScore", 0.0),
            progression_readiness=self._format_progression_readiness(
                performance_insights.get("progressionReadiness", 0.0)
            ),
            estimated_time_to_next_level=self._estimate_time_to_next_level(
                performance_insights.get("progressionReadiness", 0.0)
            )
        )

    def _determine_severity(self, weak_area: str, difficulty_breakdown: Dict) -> str:
        """Determine severity level of a weak area"""
        if "beginner" in weak_area.lower() or "fundamental" in weak_area.lower():
            return "High"
        elif "intermediate" in weak_area.lower():
            return "Medium"
        else:
            return "Low"

    def _identify_strengths(self, difficulty_breakdown: Dict, accuracy: float) -> List[str]:
        """Identify user's strengths based on performance"""
        strengths = []

        if difficulty_breakdown['beginner']['accuracy'] >= 80:
            strengths.append("Strong foundation in fundamentals")

        if difficulty_breakdown['intermediate']['accuracy'] >= 70:
            strengths.append("Good grasp of intermediate concepts")

        if difficulty_breakdown['advanced']['accuracy'] >= 60:
            strengths.append("Capable of handling advanced challenges")

        if accuracy >= 85:
            strengths.append("Excellent overall accuracy")

        # Ensure at least one strength
        if not strengths and accuracy >= 50:
            strengths.append("Making steady progress")
        elif not strengths:
            strengths.append("Ready to improve with focused practice")

        return strengths

    def _format_progression_readiness(self, readiness_score: float) -> str:
        """Format progression readiness as descriptive text"""
        if readiness_score >= 80:
            return "Ready for advanced topics"
        elif readiness_score >= 60:
            return "Ready to progress to next level"
        elif readiness_score >= 40:
            return "Continue building fundamentals"
        else:
            return "Focus on current level mastery"

    def _estimate_time_to_next_level(self, progression_readiness: float) -> str:
        """Estimate time needed to reach next level"""
        if progression_readiness >= 100:
            return "Expert level - focus on mastery"
        elif progression_readiness >= 60:
            return "2-4 weeks with consistent practice"
        elif progression_readiness >= 40:
            return "1-2 months with regular practice"
        else:
            return "2-3 months of dedicated learning"

    async def _save_assessment(
        self,
        user_id: str,
        skill_name: str,
        career_path: str,
        user_level: str,
        normalized_score: float,
        accuracy: float,
        difficulty_breakdown: Dict,
        ai_analysis: AIAnalysis
    ):
        """Save assessment results to MongoDB"""
        assessment = AgentAssessment(
            user_id=user_id,
            skill_name=skill_name,
            career_path=career_path,
            user_level=user_level,
            normalized_score=normalized_score,
            accuracy=accuracy,
            skill_strength=ai_analysis.skill_strength,
            performance_category=ai_analysis.progression_readiness or "Unknown",
            difficulty_breakdown=difficulty_breakdown,
            weak_areas=ai_analysis.weak_areas,
            strengths=ai_analysis.strengths,
            recommendations=ai_analysis.recommendations,
            next_steps=ai_analysis.next_steps,
            consistency_score=ai_analysis.consistency_score,
            progression_readiness=ai_analysis.progression_readiness,
            estimated_time_to_next_level=ai_analysis.estimated_time_to_next_level,
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow()
        )

        await assessment.insert()
        print(f"✅ Assessment saved to database for user: {user_id}")


# Singleton instance
skill_assessment_service = SkillAssessmentService()
