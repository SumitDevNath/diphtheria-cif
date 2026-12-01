"""Submit-time validation synchronized to 2026-11-26 React CIF and requirements.

Standalone local mode does not require shared NDSS patient demographics,
Travel History or Vaccination History. Those modules retain their own ownership.
"""
from __future__ import annotations
from dataclasses import dataclass
from datetime import date
from decimal import Decimal, InvalidOperation
import re
from typing import Callable, get_args
from uuid import UUID

from pydantic import JsonValue, ValidationError
from app.schemas.diphtheria import DiphtheriaFormData, ClinicalSelection, FacilityOption, EthnicityValue
from app.utils.dates import local_today, parse_dmy
from app.validation.conditional import check_conditional_values

TravelValidator = Callable[[JsonValue | None], str | None]
INTEGER = re.compile(r"\d+", re.ASCII)
DECIMAL = re.compile(r"-?(?:\d+(?:\.\d+)?|\.\d+)", re.ASCII)
UNSIGNED_DECIMAL = re.compile(r"(?:\d+(?:\.\d+)?|\.\d+)", re.ASCII)
BP = re.compile(r"(\d+)\s*/\s*(\d+)", re.ASCII)
SCHOOL = re.compile(r"^(teacher|student)$", re.IGNORECASE)
DAT_DATE = re.compile(r"(\d{2})/(\d{2})/(\d{2})", re.ASCII)
CAREGIVER_OPTIONS = frozenset({"0", "1", "2", "3", "3+"})
ETHNICITY_VALUES = frozenset(get_args(EthnicityValue))
MEDICATIONS = frozenset({"Penicillin", "Erythromycin", "Azithromycin", "Steroids"})
OTHER_MEDICATION = "Other — specify"
CLINICAL_OPTIONS: dict[str, tuple[str, ...]] = {
    "symptoms": ("Fever", "Sore throat", "Difficulty swallowing", "Difficulty breathing",
                 "Nasal regurgitation", "Bloody nasal discharge", "Ear discharge",
                 "Drooling of saliva", "Change in voice", "Swollen neck", "Skin ulcers"),
    "signs": ("Pseudomembrane", "Gross cervical lymphadenopathy", "Chest indrawing",
              "Fast breathing rate", "Stridor", "Central cyanosis", "Fast heart rate",
              "Decreased capillary refill (>3 s)", "Weakness", "Lethargy", "Restlessness"),
    "complications": ("Respiratory distress", "Shock", "Irregular heart rate",
                      "Peripheral neuritis/neuropathy", "Kidney failure",
                      "Cutaneous necrotic lesions"),
    "comorbidConditions": ("Malnutrition", "Measles", "Acute watery diarrhoea",
                           "HIV suspected", "Tuberculosis suspected", "Jaundice", "Pregnancy"),
}

@dataclass(frozen=True)
class SubmissionContext:
    """Optional authenticated NDSS context for future integration."""
    date_of_birth: date | None = None
    sex: str | None = None
    travel_validator: TravelValidator | None = None
    today: date | None = None

class SubmissionValidationError(ValueError):
    def __init__(self, errors: dict[str, str]) -> None:
        self.errors = errors
        super().__init__("Diphtheria submission validation failed.")

def normalize(value: str) -> str:
    return " ".join(value.split()).lower()

def format_request_errors(exc: ValidationError, payload: dict | None = None) -> dict[str,str]:
    """Safe UI IDs, without echoing patient data in the error body."""
    result: dict[str,str] = {}
    for issue in exc.errors(include_input=False, include_url=False):
        loc = [str(item) for item in issue["loc"]]
        if not loc:
            field = "form"
        elif loc[0] == "treatment" and len(loc) >= 3 and loc[1] == "dat":
            field = "treatment-dat-" + loc[2]
        elif loc[0] == "background" and len(loc) >= 4 and loc[1] == "contacts":
            field = f"background-contacts" # No trusted row ID on malformed data.
        else:
            field = "-".join(loc[:2])
        result.setdefault(field, "Invalid or missing field value.")
    return result

def validate_facility(value: FacilityOption | None, field_id: str,
                      fail: Callable[[str,str],None]) -> None:
    if value is None or not value.id.strip() or not value.name.strip():
        fail(field_id, "Select a valid healthcare facility.")

def validate_clinical_group(value: ClinicalSelection, group: str,
                            fail: Callable[[str,str],None]) -> None:
    predefined = {normalize(x) for x in CLINICAL_OPTIONS[group]}
    custom = [normalize(x) for x in value.customOptions]
    selected = [normalize(x) for x in value.selected]
    field_id = f"clinical-{group}"
    if not all(custom) or len(set(custom)) != len(custom) or any(x in predefined for x in custom):
        fail(field_id, "Custom options must be unique and not predefined.")
    if not all(selected) or len(set(selected)) != len(selected):
        fail(field_id, "Remove blank or duplicate selections.")
    if any(x not in predefined and x not in custom for x in selected):
        fail(field_id, "Remove invalid selections.")
    if value.otherSelected and (value.otherDraft.strip() or not set(selected).intersection(custom)):
        fail(field_id, "Save and select the Other value before submitting.")
    if not selected:
        fail(field_id, "Select at least one option.")

def validate_submission(data: DiphtheriaFormData, *,
                        context: SubmissionContext | None = None) -> None:
    context = context or SubmissionContext()
    today = context.today or local_today()
    errors: dict[str,str] = {}
    def fail(key: str, message: str) -> None:
        errors.setdefault(key,message)
    def req(key: str, value: str | None, message="This field is required.") -> None:
        if value is None or not value.strip():
            fail(key,message)
    def check_date(key: str, value: str, *, mandatory=False, future=False) -> date | None:
        if not value.strip():
            if mandatory: fail(key,"Date is required.")
            return None
        try:
            parsed = parse_dmy(value)
        except ValueError:
            fail(key,"Enter a valid date (DD-MM-YYYY).")
            return None
        if parsed is not None and parsed > today and not future:
            fail(key,"Future dates are not allowed.")
        return parsed
    def check_number(key: str, value: str, *, mandatory=True,
                     pattern=INTEGER, minimum: Decimal | None=None,
                     maximum: Decimal | None=None) -> None:
        cleaned=value.strip()
        if not cleaned:
            if mandatory: fail(key,"This field is required.")
            return
        if not pattern.fullmatch(cleaned):
            fail(key,"Enter a valid numeric value.")
            return
        try:
            number=Decimal(cleaned)
            if not number.is_finite() or (minimum is not None and number < minimum) or (maximum is not None and number > maximum):
                fail(key,"Enter a value within the permitted range.")
        except InvalidOperation:
            fail(key,"Enter a finite numeric value.")

    identification=data.identification
    req("identification-occupation",identification.occupation,"Enter an occupation.")
    req("identification-ethnicity",identification.ethnicity,"Select ethnicity.")
    if identification.ethnicity and identification.ethnicity not in ETHNICITY_VALUES:
        fail("identification-ethnicity","Select Bengali, Tribal & national, or Non-National.")
    if identification.occupation and SCHOOL.search(identification.occupation):
        req("identification-schoolName",identification.schoolName,"School/Madrasha name is required.")
    # Pregnancy Status, Mother Name, and Examination Date belong to common NDSS demographics.

    vitals=data.vitals
    check_number("vitals-heartRate",vitals.heartRate)
    check_number("vitals-respiratoryRate",vitals.respiratoryRate)
    for field, skipped, pattern, max_num in (
        ("temperature",vitals.temperatureNotMeasured,DECIMAL,None),
        ("oxygenSaturation",vitals.oxygenSaturationNotMeasured,UNSIGNED_DECIMAL,Decimal(100)),
    ):
        if not skipped:
            check_number(f"vitals-{field}",getattr(vitals,field),pattern=pattern,
                         minimum=Decimal(0) if field == "oxygenSaturation" else None,
                         maximum=max_num)
    if not vitals.bloodPressureNotMeasured:
        bp=vitals.bloodPressure.strip()
        if not bp: fail("vitals-bloodPressure","Blood pressure is required.")
        elif not BP.fullmatch(bp): fail("vitals-bloodPressure","Enter systolic/diastolic whole numbers.")
    if not vitals.avpu:
        fail("vitals-avpu","Select at least one AVPU response.")
    elif len(set(vitals.avpu)) != len(vitals.avpu) or (
        "unresponsive" in vitals.avpu and len(vitals.avpu) > 1
    ):
        fail("vitals-avpu","Invalid or incompatible AVPU selections.")

    background=data.background
    if background.contactKnownCase is None:
        fail("background-contactKnownCase","Select Yes, No or Unknown.")
    if background.contactKnownCase == "yes":
        seen_contacts:set[str]=set()
        for contact in background.contacts:
            if contact.id in seen_contacts:
                fail("background-contacts","Contact row IDs must be unique.")
            seen_contacts.add(contact.id)
            check_number(f"background-contact-{contact.id}-age",contact.age,mandatory=False)
        if background.livesAlone:
            if background.householdSize != "0":
                fail("background-householdSize", "Lives alone must record zero other residents.")
        elif not re.fullmatch(r"[1-9][0-9]*", background.householdSize):
            fail("background-householdSize", "Enter at least 1 resident, or select Lives alone.")
        if background.caregiversTreated is not None and background.caregiversTreated not in CAREGIVER_OPTIONS:
            fail("background-caregiversTreated","Select 0, 1, 2, 3 or 3+.")
        if not background.livesAlone and re.fullmatch(r"[1-9][0-9]*", background.householdSize) and background.similarIllnessInFamily == "yes":
            req("background-similarIllnessDetails",background.similarIllnessDetails)
        if not background.livesAlone and background.similarIllnessInFamily is None:
            fail("background-similarIllnessInFamily", "Answer Yes or No for similar illness.")
        if background.healthcareVisit is None:
            fail("background-healthcareVisit", "Answer Yes or No for healthcare visit.")
        if background.healthcareVisit == "yes":
            check_date("background-healthcareVisitDate",background.healthcareVisitDate,mandatory=True)
            validate_facility(background.healthcareFacility,"background-healthcareFacility",fail)
    # External Travel History and Vaccination History are not local dependencies.
    # When a trusted travel-module validator is supplied, apply it without guessing its shape.
    if context.travel_validator and background.travelHistory is not None:
        try:
            if context.travel_validator(background.travelHistory):
                fail("background-travelHistory","Travel History validation failed.")
        except Exception:
            fail("background-travelHistory","Travel History validation failed.")

    clinical=data.clinical
    check_date("clinical-onsetDate",clinical.onsetDate,mandatory=True)
    for group in CLINICAL_OPTIONS:
        validate_clinical_group(getattr(clinical,group),group,fail)
    if clinical.hospitalVisitAvailable:
        validate_facility(clinical.hospital,"clinical-hospital",fail)
        check_date("clinical-visitDate",clinical.visitDate,mandatory=True)
        check_date("clinical-admissionDate",clinical.admissionDate)
        if clinical.hospitalRecordNumber and not clinical.hospitalRecordNumber.strip():
            fail("clinical-hospitalRecordNumber","Enter a valid record number.")

    treatment=data.treatment
    if treatment.antibioticsAdministered == "yes":
        if not treatment.antibioticRows:
            fail("treatment-antibioticRows","Add an antibiotic therapy record.")
        seen_medications:dict[str,str]={}
        for row in treatment.antibioticRows:
            med_id=f"treatment-{row.id}-medication"
            med=row.medication.strip()
            if not med:
                fail(med_id,"Select a medication or specify Other.")
            elif med == OTHER_MEDICATION or row.medicationOrigin is None:
                fail(med_id,"Specify the medication.")
            elif row.medicationOrigin == "predefined" and med not in MEDICATIONS:
                fail(med_id,"Select a valid predefined medication.")
            else:
                normalized=normalize(med)
                if normalized in seen_medications:
                    fail(seen_medications[normalized],"This medication is duplicated.")
                    fail(med_id,"This medication is duplicated.")
                seen_medications[normalized]=med_id
            if row.administrationRoute is None:
                fail(f"treatment-{row.id}-administrationRoute","Select an administration route.")
            start=check_date(f"treatment-{row.id}-startDate",row.startDate,future=True)
            end=check_date(f"treatment-{row.id}-endDate",row.endDate,future=True)
            if start and end and end < start:
                fail(f"treatment-{row.id}-endDate","End date cannot precede start date.")

    dat=data.treatment.dat
    if dat.given is None:
        fail("treatment-dat-given","Select Yes or No for DAT treatment given.")
    elif dat.given == "yes":
        if dat.sensitivityTestDone:
            if dat.testResult is None:
                fail("treatment-dat-testResult","Select the test result.")
            elif dat.testResult == "hypersensitive" and dat.preTreatmentGiven:
                if not dat.preTreatments:
                    fail("treatment-dat-preTreatments","Select at least one pre-treatment.")
                if "other" in dat.preTreatments:
                    req("treatment-dat-otherPreTreatment",dat.otherPreTreatment)
        if dat.administrationDate.strip():
            match=DAT_DATE.fullmatch(dat.administrationDate.strip())
            if not match:
                fail("treatment-dat-administrationDate","Use DD/MM/YY.")
            else:
                day,month,year=map(int,match.groups())
                try:
                    dat_date=date(2000+year,month,day)
                    if dat_date>today:
                        fail("treatment-dat-administrationDate","Future dates are not allowed.")
                except ValueError:
                    fail("treatment-dat-administrationDate","Enter a valid date (DD/MM/YY).")
        check_number("treatment-dat-doseUnits",dat.doseUnits,mandatory=False,
                     pattern=UNSIGNED_DECIMAL,minimum=Decimal("0"))
        if dat.doseUnits.strip() and UNSIGNED_DECIMAL.fullmatch(dat.doseUnits.strip()):
            try:
                if Decimal(dat.doseUnits.strip()) == 0:
                    fail("treatment-dat-doseUnits", "Enter a positive number of units.")
            except InvalidOperation:
                pass
        if dat.sideEffectsOccurred:
            if not dat.sideEffects:
                fail("treatment-dat-sideEffects","Select at least one side effect.")
            if "other" in dat.sideEffects:
                req("treatment-dat-otherSideEffect",dat.otherSideEffect)
        if len(set(dat.preTreatments)) != len(dat.preTreatments):
            fail("treatment-dat-preTreatments","Remove duplicate selections.")
        if len(set(dat.sideEffects)) != len(dat.sideEffects):
            fail("treatment-dat-sideEffects","Remove duplicate selections.")
    # Consistency of hidden values is independent of required-field rules:
    # a hidden field must never silently persist contradictory information.
    check_conditional_values(data, fail)
    if errors:
        raise SubmissionValidationError(errors)
