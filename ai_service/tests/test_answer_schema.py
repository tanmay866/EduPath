"""A question left blank reaches this service as option -1."""
import pytest
from pydantic import ValidationError

from models.schemas import Answer

BASE = {"questionId": "0", "correctOption": 1, "isCorrect": False, "weight": 1, "difficulty": "Beginner"}


def test_blank_answer_is_accepted():
    assert Answer(selectedOption=-1, **BASE).selectedOption == -1


@pytest.mark.parametrize("option", [-2, 4])
def test_options_that_do_not_exist_are_refused(option):
    with pytest.raises(ValidationError):
        Answer(selectedOption=option, **BASE)
