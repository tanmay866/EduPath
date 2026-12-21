"""The deployed service leaves out the resume parser's multi-gigabyte models.

Nothing calls that endpoint, and they made the built service over ten times
larger. It has to start without them and say so honestly.
"""
import asyncio
import subprocess
import sys
from pathlib import Path

import pytest
from fastapi import HTTPException

import main

SERVICE = Path(__file__).resolve().parents[1]


def test_health_reports_the_parser_as_off_when_it_is_not_installed(monkeypatch):
    monkeypatch.setattr(main, "RESUME_PARSING_ENABLED", False)

    health = asyncio.run(main.health_check())
    root = asyncio.run(main.root())

    assert health["status"] == "healthy"
    assert health["features"]["resume_parsing"] is False
    assert root["modules"]["resume_parsing"] is False


def test_parse_resume_answers_503_when_it_is_not_installed(monkeypatch):
    monkeypatch.setattr(main, "RESUME_PARSING_ENABLED", False)

    with pytest.raises(HTTPException) as refused:
        asyncio.run(main.parse_resume(file=None))
    assert refused.value.status_code == 503


def test_service_starts_without_loading_the_parser_packages():
    heavy = ["torch", "transformers", "spacy", "surya", "pandas", "fitz"]
    code = f"import sys, main; print([m for m in {heavy!r} if m in sys.modules])"
    result = subprocess.run(
        [sys.executable, "-c", code], cwd=SERVICE, capture_output=True, text=True,
        # No key, so starting up does not call Groq.
        env={"PATH": "", "GROQ_API_KEY": ""},
    )
    assert result.returncode == 0, result.stderr
    assert result.stdout.strip().endswith("[]")
