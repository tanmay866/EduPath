"""
EduPath AI Service - FastAPI Server
Provides REST API endpoints for:
- Resume parsing with Surya OCR
- Skill matching and assessment
- AI-powered career analysis
"""

import os
import sys
import tempfile
import time
from importlib.util import find_spec
from pathlib import Path
from difflib import SequenceMatcher
from typing import Optional, List
from datetime import datetime

try:
    from fastapi import FastAPI, File, UploadFile, HTTPException, Request
    from fastapi.middleware.cors import CORSMiddleware
    from fastapi.responses import JSONResponse
    from pydantic import BaseModel, Field
except ImportError as e:
    print(f"Error: FastAPI is not installed. Please run: pip install fastapi uvicorn pydantic")
    sys.exit(1)

# Import new modules for Skill Assessment with CrewAI
try:
    from config.settings import settings
    from config.database import init_db, close_db
    from models.schemas import (
        SkillAssessmentRequest,
        SkillAssessmentResponse,
        HealthCheckResponse,
        ErrorResponse
    )
    from agents.skill_assessment_service import skill_assessment_service
    SKILL_ASSESSMENT_ENABLED = True
except ImportError as e:
    print(f"Warning: Skill Assessment modules not found. Feature disabled. {e}")
    print(f"Error details: {e}")
    SKILL_ASSESSMENT_ENABLED = False

# The parser's packages are in requirements-ocr.txt and are left out of the
# deployed service. See the note at the top of requirements.txt.
RESUME_PARSING_ENABLED = all(find_spec(name) for name in ("surya", "spacy", "fitz"))

app = FastAPI(
    title="EduPath AI Service",
    description="Resume parsing with Surya OCR + CrewAI-powered skill assessment",
    version="2.0.0"
)

# Database lifecycle events
@app.on_event("startup")
async def startup_event():
    """Initialize services on startup"""
    print("\n" + "="*60)
    print("🚀 EduPath AI Service Starting...")
    print("="*60)

    if SKILL_ASSESSMENT_ENABLED:
        try:
            await init_db()
            print("✅ MongoDB connection established")
        except Exception as e:
            print(f"⚠️  MongoDB connection failed: {e}")
            print("⚠️  Continuing without database persistence")

    print("="*60)
    print("✅ AI Service Ready")
    print("="*60 + "\n")


@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup on shutdown"""
    print("\n🛑 Shutting down AI Service...")

    if SKILL_ASSESSMENT_ENABLED:
        try:
            await close_db()
            print("✅ Database connections closed")
        except Exception as e:
            print(f"⚠️  Error closing database: {e}")

    print("👋 Goodbye!\n")

# CORS configuration
#
# This was allow_origins=["*"] with allow_credentials=True, which reads like
# the usual harmless wildcard and is not one. Starlette sets
# preflight_explicit_allow_origin when credentials are allowed, so instead of
# answering "*" — which browsers refuse to pair with credentials — it echoed
# whatever Origin asked and added Access-Control-Allow-Credentials: true. Every
# origin on the internet was allowed, with credentials, and the browser had no
# reason to stop any of it.
#
# Nothing needed it. The frontend talks only to the Node backend
# (frontend/src/config.js), the backend calls this service server to server,
# and a request with no Origin header never reaches this middleware at all —
# so the default here is no browser origin rather than a guess at one.
# Server-to-server callers and the /docs page are unaffected.
_allowed_origins = [
    origin.strip().rstrip("/")
    for origin in os.environ.get("AI_SERVICE_ALLOWED_ORIGINS", "").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    # No cookie or session auth exists on this service, so nothing here is
    # credentialed. Leaving it off is also what keeps a future "*" in the
    # variable above an actual wildcard rather than the echo-everything
    # behaviour described above.
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

# Request logging middleware
@app.middleware("http")
async def log_requests(request: Request, call_next):
    """Log all incoming requests"""
    start_time = time.time()
    print(f"\n📨 {request.method} {request.url.path}")
    response = await call_next(request)
    process_time = time.time() - start_time
    print(f"Completed in {process_time:.3f}s")
    response.headers["X-Process-Time"] = str(process_time)
    return response


class SkillMatchRequest(BaseModel):
    """Request model for skill matching endpoint"""
    extracted_skills: List[str]
    database_skills: List[str]


class SkillGapItem(BaseModel):
    skill: str
    gap_severity: str = "medium"
    priority_rank: int = 0
    current_score: float = 0.0
    required_score: float = 80.0


class CurrentSkillItem(BaseModel):
    skill: str
    level: str = "basic"


class RoadmapGenerateRequest(BaseModel):
    user_id: str
    target_role: str
    experience_level: str = "beginner"
    # Bounded rather than clamped: hours_per_week=0 used to fall back to 1 and
    # return a 489-week (9+ year) plan instead of rejecting the input.
    hours_per_week: int = Field(default=10, ge=1, le=168)
    learning_style: str = "mixed"
    skill_gaps: List[SkillGapItem] = []
    skill_scores: dict = {}
    current_skills: List[CurrentSkillItem] = []
    # "Modules per roadmap" from the admin settings screen. Optional so a
    # caller that does not send it gets the whole track, as before.
    max_modules: Optional[int] = Field(default=None, ge=1, le=30)


class JobMatchRequest(BaseModel):
    job_description: str = Field(..., min_length=20, max_length=20000)
    known_skills: List[str] = []
    hours_per_week: int = Field(default=10, ge=1, le=168)
    experience_level: str = "beginner"
    # Lets a learner ask what a posting means for the track they are on,
    # rather than only for the track it fits best.
    role_hint: Optional[str] = None


@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "service": "EduPath AI Service",
        "version": "2.0.0",
        "status": "running",
        "modules": {
            "resume_parsing": RESUME_PARSING_ENABLED,
            "skill_assessment": SKILL_ASSESSMENT_ENABLED
        },
        "endpoints": {
            "health": "/health",
            "ai_health": "/ai/health",
            "parse_resume": "/ai/parse-resume",
            "match_skills": "/ai/match-skills",
            "assess_skill": "/api/ai/assess-skill" if SKILL_ASSESSMENT_ENABLED else "disabled"
        }
    }


@app.get("/health")
@app.get("/ai/health")
async def health_check():
    """Health check endpoint with service status"""
    health_data = {
        "status": "healthy",
        "service": "EduPath AI Service",
        "version": "2.0.0",
        "timestamp": datetime.utcnow().isoformat(),
        "features": {
            "resume_parsing": RESUME_PARSING_ENABLED,
            "skill_assessment": SKILL_ASSESSMENT_ENABLED
        }
    }

    if SKILL_ASSESSMENT_ENABLED:
        health_data["llm_loaded"] = skill_assessment_service.llm is not None

    return health_data


@app.post("/ai/parse-resume")
async def parse_resume(file: UploadFile = File(...)):
    """
    Parse uploaded resume using Surya OCR
    Accepts: PDF, DOCX, JPG, PNG, TIFF (max 10MB)
    Returns: Structured resume data with skills, experience, education
    """

    if not RESUME_PARSING_ENABLED:
        raise HTTPException(status_code=503, detail="Resume parsing is not installed on this server")

    # ✅ LAZY IMPORT — loads surya-ocr/torch only when this endpoint is called
    try:
        from resume_parser import get_parser
    except ImportError as e:
        raise HTTPException(status_code=500, detail=f"Resume parser not available: {e}")

    # Validate file type
    allowed_extensions = ['.pdf', '.docx', '.doc', '.jpg', '.jpeg', '.png', '.tiff']
    file_ext = Path(file.filename).suffix.lower()

    if file_ext not in allowed_extensions:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type. Allowed: {', '.join(allowed_extensions)}"
        )

    # Validate file size (max 10MB)
    file_content = await file.read()
    if len(file_content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large. Maximum size is 10MB")

    tmp_file_path = None

    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=file_ext) as tmp_file:
            tmp_file.write(file_content)
            tmp_file_path = tmp_file.name

        print(f"📄 Processing: {file.filename}")

        parser = get_parser()
        parsed_data = parser.parse_resume(tmp_file_path, file_ext[1:])

        return JSONResponse(status_code=200, content=parsed_data)

    except Exception as e:
        print(f"❌ Error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error parsing resume: {str(e)}")

    finally:
        if tmp_file_path and os.path.exists(tmp_file_path):
            os.unlink(tmp_file_path)


@app.post("/ai/match-skills")
async def match_skills(request: SkillMatchRequest):
    """
    Match extracted skills with database skills using fuzzy matching
    Uses 70% similarity threshold for matching.
    """

    try:
        matched = []
        unmatched = []

        for ext_skill in request.extracted_skills:
            best_match = None
            best_score = 0

            for db_skill in request.database_skills:
                score = SequenceMatcher(None, ext_skill.lower(), db_skill.lower()).ratio()
                if score > best_score:
                    best_score = score
                    best_match = db_skill

            if best_score > 0.7:
                matched.append({
                    "extracted": ext_skill,
                    "database_match": best_match,
                    "confidence": round(best_score, 2)
                })
            else:
                unmatched.append(ext_skill)

        return {
            "matched_skills": matched,
            "unmatched_skills": unmatched,
            "total_matched": len(matched),
            "total_unmatched": len(unmatched)
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error matching skills: {str(e)}")


@app.get("/api/roles")
async def list_supported_roles():
    """Returns list of supported career roles."""
    from data.role_templates import ROLE_TEMPLATES

    return {
        "roles": list(ROLE_TEMPLATES.keys()),
        "count": len(ROLE_TEMPLATES),
    }


@app.get("/api/roles/{role_name}/skills")
async def get_role_skills(role_name: str):
    """Returns the full skill map for a given role."""
    from data.role_templates import ROLE_TEMPLATES

    for name, template in ROLE_TEMPLATES.items():
        if name.lower() == role_name.lower():
            return {
                "role": name,
                "skills": list(template["skills"].keys()),
                "skill_count": len(template["skills"]),
            }

    raise HTTPException(status_code=404, detail=f"Role '{role_name}' not found.")


@app.post("/api/roadmap/generate")
async def generate_roadmap(request: RoadmapGenerateRequest):
    """
    Core roadmap generation endpoint.
    Called by Node.js backend after skill gap analysis is available.
    """

    # ✅ LAZY IMPORT — loads transformers only when this endpoint is called
    try:
        from agents.roadmap_generator import RoadmapGeneratorAgent
        roadmap_agent = RoadmapGeneratorAgent()
    except ImportError as e:
        raise HTTPException(status_code=503, detail="Roadmap generation module unavailable")

    try:
        payload = {
            "user_id": request.user_id,
            "target_role": request.target_role,
            "experience_level": request.experience_level,
            "hours_per_week": request.hours_per_week,
            "learning_style": request.learning_style,
            "skill_gaps": [g.dict() for g in request.skill_gaps],
            "skill_scores": request.skill_scores,
            "current_skills": [s.dict() for s in request.current_skills],
            "max_modules": request.max_modules,
        }

        result = roadmap_agent.generate(payload)
        return result

    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Generation failed: {str(e)}")


@app.post("/api/jobs/analyse")
async def analyse_job_posting(request: JobMatchRequest):
    """
    Read a job posting against the curriculum.

    Answers the question a learner actually arrives with — can I do this job,
    and if not, how far off am I — rather than the one the ATS check answers,
    which is whether their CV contains the right words.
    """
    try:
        from utils.job_matcher import analyse_job

        return analyse_job(
            request.job_description,
            known_skills=request.known_skills,
            hours_per_week=request.hours_per_week,
            experience_level=request.experience_level,
            role_hint=request.role_hint,
        )
    except Exception as e:
        logger.error(f"Job analysis failed: {e}")
        raise HTTPException(status_code=500, detail=f"Error analysing posting: {str(e)}")


# There was a POST /api/roadmap/adapt here. It answered
# {"success": true, "message": "Adaptation agent queued."} and then did
# nothing at all — no adaptation, no queue, no agent, nothing written. Any
# caller that believed the response would have reported a rebuilt plan to a
# learner whose plan had not moved.
#
# Adaptation is real, but it lives in the backend: POST /api/roadmap/adapt in
# controllers/roadmapController.js rebuilds the saved document by calling
# /api/roadmap/generate below and merging the learner's progress back onto the
# result. That route is what the frontend calls and always was. This one had
# no caller in any of the three services.
#
# Removed rather than implemented, because a second adaptation path would have
# to re-solve progress carry-over — see utils/mergeRoadmapProgress.js for why
# neither ticks nor skills can be carried by position — to end up where the
# backend already is.


if SKILL_ASSESSMENT_ENABLED:
    @app.post(
        "/api/ai/assess-skill",
        response_model=SkillAssessmentResponse,
        tags=["Skill Assessment"]
    )
    async def assess_skill(request: SkillAssessmentRequest):
        """
        Analyze skill assessment results using AI
        """
        try:
            start_time = time.time()

            difficulty_breakdown = {
                'beginner': request.difficulty_breakdown.beginner.dict(),
                'intermediate': request.difficulty_breakdown.intermediate.dict(),
                'advanced': request.difficulty_breakdown.advanced.dict()
            }

            answers = [answer.dict() for answer in request.answers]

            analysis_result = await skill_assessment_service.assess_skill(
                skill_name=request.skill_name,
                normalized_score=request.normalized_score,
                accuracy=request.accuracy,
                difficulty_breakdown=difficulty_breakdown,
                answers=answers,
                career_path=request.career_path,
                user_level=request.user_level or "Intermediate",
                user_id=getattr(request, 'user_id', None),
                missed_questions=request.missed_questions
            )

            processing_time = time.time() - start_time
            print(f"✅ Assessment completed in {processing_time:.2f}s")

            return SkillAssessmentResponse(
                success=True,
                analysis=analysis_result,
                processing_time=round(processing_time, 3),
                message="Skill assessment completed successfully"
            )

        except ValueError as e:
            raise HTTPException(status_code=400, detail=f"Validation error: {str(e)}")
        except Exception as e:
            print(f"❌ Error in skill assessment: {str(e)}")
            raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")


# Exception handlers
@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    """Handle HTTP exceptions"""
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "error": exc.detail,
            "detail": str(exc)
        }
    )


@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):
    """Handle general exceptions"""
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "error": "Internal server error",
            "detail": str(exc)
        }
    )


if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", 8000))
    print("🚀 Starting EduPath AI Service...")
    print(f"📡 Server will run on http://0.0.0.0:{port}")
    print(f"📖 API docs: http://0.0.0.0:{port}/docs")
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=port,
        log_level="info"
    )