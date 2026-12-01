"""Regression tests for revised 2026-11-30 Diphtheria-only payload contract.

All examples are synthetic. A hidden field is optional to answer, but its old
value must not be silently persisted after its controlling answer changes.
"""
from copy import deepcopy
from datetime import date
from uuid import uuid4

import pytest
from pydantic import ValidationError

from app.schemas.diphtheria import DiphtheriaSubmitRequest
from app.validation.diphtheria import (
    SubmissionContext,
    SubmissionValidationError,
    validate_submission,
)
from tests.fixtures_diphtheria import complete_form

TODAY = date(2026, 11, 30)


def check(data):
    form = DiphtheriaSubmitRequest.model_validate(data)
    validate_submission(form, context=SubmissionContext(today=TODAY))
    return form


def issues(data):
    with pytest.raises(SubmissionValidationError) as exc:
        check(data)
    return exc.value.errors


def test_current_wire_contract_has_exactly_three_more_case_fields():
    data = complete_form()
    assert set(check(data).identification.model_dump()) == {
        "occupation", "ethnicity", "schoolName"
    }


def test_retired_pregnancy_is_forbidden_on_new_submissions():
    data = complete_form()
    data["identification"]["pregnancyStatus"] = "pregnant"
    with pytest.raises(ValidationError):
        DiphtheriaSubmitRequest.model_validate(data)


def test_occupation_allows_custom_text_but_ethnicity_has_exact_three_choices():
    data = complete_form()
    data["identification"].update({
        "occupation": "Public health coordinator",
        "ethnicity": "tribal-national",
    })
    check(data)
    data["identification"]["ethnicity"] = "User-entered free text"
    with pytest.raises(ValidationError):
        DiphtheriaSubmitRequest.model_validate(data)


def test_school_only_required_for_teacher_or_student():
    data = complete_form()
    data["identification"]["occupation"] = "Teacher"
    assert "identification-schoolName" in issues(data)
    data["identification"]["schoolName"] = "Synthetic Madrasha"
    check(data)


def test_school_data_rejected_if_hidden():
    data = complete_form()
    data["identification"]["schoolName"] = "Stale previous school"
    assert "identification-schoolName" in issues(data)


@pytest.mark.parametrize("field,flag", [
    ("temperature", "temperatureNotMeasured"),
    ("bloodPressure", "bloodPressureNotMeasured"),
    ("oxygenSaturation", "oxygenSaturationNotMeasured"),
])
def test_not_measured_rejects_stale_measurement(field, flag):
    data = complete_form()
    data["vitals"][flag] = True
    assert f"vitals-{field}" in issues(data)
    data["vitals"][field] = ""
    check(data)


def test_known_contact_no_rejects_hidden_residence_data():
    data = complete_form()
    data["background"]["householdSize"] = "4"
    assert "background-householdSize" in issues(data)


def test_known_contact_unknown_rejects_populated_contact():
    data = complete_form()
    data["background"]["contactKnownCase"] = "unknown"
    data["background"]["contacts"][0]["name"] = "Synthetic Name"
    assert "background-contacts" in issues(data)


def test_blank_contact_placeholder_is_allowed_when_hidden():
    check(complete_form())


def test_know_contact_no_rejects_hidden_travel_history():
    data = complete_form()
    data["background"]["travelHistory"] = {"synthetic": "value"}
    assert "background-travelHistory" in issues(data)


def test_similar_illness_hidden_details_rejected():
    data = complete_form()
    data["background"]["similarIllnessDetails"] = "Stale response"
    assert "background-similarIllnessDetails" in issues(data)


def test_healthcare_visit_no_rejects_date_and_facility():
    data = complete_form()
    data["background"]["healthcareVisitDate"] = "26-11-2026"
    data["background"]["healthcareFacility"] = {
        "id": "synthetic-hospital", "name": "Synthetic Hospital"
    }
    error = issues(data)
    assert "background-healthcareVisitDate" in error
    assert "background-healthcareFacility" in error


def test_hospital_visit_toggle_off_rejects_stale_details():
    data = complete_form()
    data["clinical"]["hospital"] = {
        "id": "synthetic-hospital", "name": "Synthetic Hospital"
    }
    assert "clinical-hospital" in issues(data)


def test_antibiotic_toggle_off_rejects_populated_row():
    data = complete_form()
    data["treatment"]["antibioticRows"][0].update({
        "medication": "Penicillin", "medicationOrigin": "predefined",
        "administrationRoute": "oral",
    })
    assert "treatment-antibioticRows" in issues(data)


def test_antibiotic_future_dates_still_allowed_when_on():
    data = complete_form()
    data["treatment"].update({
        "antibioticsAdministered": "yes",
        "antibioticRows": [
            {"id": str(uuid4()), "medication": "Penicillin",
             "medicationOrigin": "predefined", "administrationRoute": "oral",
             "startDate": "01-12-2027", "endDate": "05-12-2027"}
        ],
    })
    check(data)


def test_retired_dat_availability_rejected_by_schema():
    data = complete_form()
    data["treatment"]["dat"]["informationAvailable"] = False
    with pytest.raises(ValidationError):
        DiphtheriaSubmitRequest.model_validate(data)


def test_dat_no_rejects_stale_administration_data():
    data = complete_form()
    data["treatment"]["dat"]["manufacturer"] = "Synthetic Manufacturer"
    assert "treatment-dat-given" in issues(data)


def test_dat_sensitivity_off_rejects_result():
    data = complete_form()
    data["treatment"]["dat"].update({
        "given": "yes", "testResult": "no_reaction"
    })
    assert "treatment-dat-testResult" in issues(data)


def test_dat_no_other_side_effect_rejects_other_description():
    data = complete_form()
    data["treatment"]["dat"].update({
        "given": "yes", "otherSideEffect": "Stale value"
    })
    assert "treatment-dat-otherSideEffect" in issues(data)


def test_dat_manufacturer_hidden_batch_rejected():
    data = complete_form()
    data["treatment"]["dat"].update({"given": "yes", "batchLot": "Batch A"})
    assert "treatment-dat-batchLot" in issues(data)


def test_dat_valid_nested_conditional_values_still_accepted():
    data = complete_form()
    dat = data["treatment"]["dat"]
    dat.update({
        "given": "yes", "sensitivityTestDone": True,
        "testResult": "hypersensitive", "preTreatmentGiven": True,
        "preTreatments": ["other"], "otherPreTreatment": "Synthetic response",
        "sideEffectsOccurred": True, "sideEffects": ["other"],
        "otherSideEffect": "Synthetic other side effect",
    })
    check(data)


def test_http_post_returns_field_level_422_before_database_access():
    """Direct HTTP clients cannot save hidden fields even when React is bypassed."""
    import asyncio
    import httpx
    from app.main import app
    from app.db.session import get_db
    from app.api.dependencies import require_ndss_access
    from app.core.dghs_auth import FacilityPrincipal

    data = complete_form()
    data["clinical"]["visitDate"] = "26-11-2026"  # Hospital toggle OFF.
    principal = FacilityPrincipal(
        id=1, role="facility", facility_id="local-demo-facility",
        is_active=True, status="active",
    )
    app.dependency_overrides[require_ndss_access] = lambda: principal
    app.dependency_overrides[get_db] = lambda: object()  # Any DB use would fail.

    async def post():
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app),
            base_url="http://127.0.0.1",
        ) as client:
            return await client.post(
                "/api/v1/diphtheria/investigations", json=data,
            )

    try:
        response = asyncio.run(post())
        assert response.status_code == 422, response.text
        assert "clinical-visitDate" in response.json()["errors"]
    finally:
        app.dependency_overrides.clear()
