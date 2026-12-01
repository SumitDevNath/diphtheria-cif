"""Regression cases for December 1 Diphtheria requirements."""
from copy import deepcopy
import pytest
from pydantic import ValidationError
from app.schemas.diphtheria import DiphtheriaSubmitRequest
from app.validation.diphtheria import SubmissionValidationError, validate_submission
from tests.fixtures_diphtheria import complete_form


def errors(data):
    with pytest.raises(SubmissionValidationError) as err:
        validate_submission(DiphtheriaSubmitRequest.model_validate(data))
    return err.value.errors


def test_residence_zero_requires_explicit_lives_alone():
    d = complete_form()
    d["background"].update(contactKnownCase="yes", householdSize="0")
    assert "background-householdSize" in errors(d)
    d["background"]["livesAlone"] = True
    validate_submission(DiphtheriaSubmitRequest.model_validate(d))


def test_lives_alone_requires_zero_count():
    d = complete_form()
    d["background"].update(contactKnownCase="yes", householdSize="2", livesAlone=True)
    assert "background-householdSize" in errors(d)


def test_lives_alone_disallows_similar_illness_branch():
    d = complete_form()
    d["background"].update(contactKnownCase="yes", householdSize="0", livesAlone=True, similarIllnessInFamily="yes")
    assert "background-similarIllnessInFamily" in errors(d)


def test_questions_four_and_five_require_valid_answers_when_visible():
    d = complete_form()
    d["background"].update(contactKnownCase="yes", householdSize="2", similarIllnessInFamily=None, healthcareVisit=None)
    result = errors(d)
    assert "background-similarIllnessInFamily" in result
    assert "background-healthcareVisit" in result
    d["background"].update(similarIllnessInFamily="no", healthcareVisit="no")
    validate_submission(DiphtheriaSubmitRequest.model_validate(d))


def test_dat_availability_is_retired():
    d = complete_form()
    d["treatment"]["dat"]["informationAvailable"] = True
    with pytest.raises(ValidationError):
        DiphtheriaSubmitRequest.model_validate(d)


def test_dat_given_is_always_required():
    d = complete_form()
    d["treatment"]["dat"]["given"] = None
    assert "treatment-dat-given" in errors(d)


def test_custom_occupation_allowed_and_school_depends_on_predefined_only():
    d = complete_form()
    d["identification"]["occupation"] = "Artisan"
    validate_submission(DiphtheriaSubmitRequest.model_validate(d))
    d["identification"]["occupation"] = "Student"
    assert "identification-schoolName" in errors(d)


def test_lives_alone_persisted_in_investigation_columns():
    from app.services.diphtheria import database_values
    d = complete_form()
    d["background"].update(contactKnownCase="yes", householdSize="0", livesAlone=True)
    model = DiphtheriaSubmitRequest.model_validate(d)
    values = database_values(model)
    assert values["background_lives_alone"] is True
    assert values["background_household_size"] == "0"
    assert "informationAvailable" not in values["treatment_dat"]
