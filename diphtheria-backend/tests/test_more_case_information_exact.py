"""Only the three currently approved Diphtheria identification fields."""
from copy import deepcopy

import pytest
from pydantic import ValidationError

from app.schemas.diphtheria import (
    DiphtheriaFormResponse,
    DiphtheriaSubmitRequest,
)
from tests.fixtures_diphtheria import complete_form


@pytest.mark.parametrize("removed", ["motherName", "examinationDate", "pregnancyStatus"])
def test_retired_demographic_fields_rejected(removed):
    payload = complete_form()
    payload["identification"][removed] = "legacy-value"
    with pytest.raises(ValidationError):
        DiphtheriaSubmitRequest.model_validate(payload)


def test_only_exact_identification_keys():
    record = DiphtheriaSubmitRequest.model_validate(complete_form())
    assert set(record.identification.model_dump()) == {
        "occupation", "ethnicity", "schoolName"
    }


def test_old_read_response_still_accepts_historical_ethnicity_text():
    # Existing records need not be silently rewritten or lost on GET.
    payload = deepcopy(complete_form())
    payload["identification"]["ethnicity"] = "Historic custom value"
    response = DiphtheriaFormResponse.model_validate(payload)
    assert response.identification.ethnicity == "Historic custom value"


def test_submission_uses_three_canonical_codes():
    for code in ("bengali", "tribal-national", "non-national"):
        payload = complete_form()
        payload["identification"]["ethnicity"] = code
        assert DiphtheriaSubmitRequest.model_validate(payload).identification.ethnicity == code

    payload["identification"]["ethnicity"] = "Not defined"
    with pytest.raises(ValidationError):
        DiphtheriaSubmitRequest.model_validate(payload)
