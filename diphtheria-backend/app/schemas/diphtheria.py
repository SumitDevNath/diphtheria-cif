"""Exact wire contract of the 2026-11-26 single-file React Diphtheria CIF."""
from typing import Literal
from uuid import UUID
from pydantic import BaseModel, ConfigDict, JsonValue, field_validator

class WireModel(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

class FacilityOption(WireModel):
    id: str
    name: str

# Stable wire values. Existing GET records can still return historical
# free-text ethnicity values, but new submissions are restricted to this set.
EthnicityValue = Literal["bengali", "tribal-national", "non-national"]

class CaseIdentification(WireModel):
    occupation: str | None
    ethnicity: str | None
    schoolName: str

class CaseIdentificationSubmission(CaseIdentification):
    ethnicity: EthnicityValue | None

class Vitals(WireModel):
    heartRate: str
    respiratoryRate: str
    temperature: str
    temperatureNotMeasured: bool
    bloodPressure: str             # "systolic/diastolic" string
    bloodPressureNotMeasured: bool
    oxygenSaturation: str
    oxygenSaturationNotMeasured: bool
    avpu: list[Literal["alert", "voice", "pain", "unresponsive"]]

class DiphtheriaContact(WireModel):
    id: str
    name: str
    age: str
    address: str
    contactNumber: str

    @field_validator("id")
    @classmethod
    def valid_uuid(cls, value: str) -> str:
        try:
            UUID(value)
        except ValueError as exc:
            raise ValueError("Contact ID must be a UUID.") from exc
        return value

class BackgroundInformation(WireModel):
    contactKnownCase: Literal["yes", "no", "unknown"] | None
    contacts: list[DiphtheriaContact]
    householdSize: str
    caregiversTreated: str | None
    similarIllnessInFamily: Literal["yes", "no"] | None
    similarIllnessDetails: str
    healthcareVisit: Literal["yes", "no"] | None
    healthcareVisitDate: str
    healthcareFacility: FacilityOption | None
    travelHistory: JsonValue | None  # External NDSS module; optional in local demo.

class ClinicalSelection(WireModel):
    selected: list[str]
    customOptions: list[str]
    otherSelected: bool
    otherDraft: str

class ClinicalDetails(WireModel):
    onsetDate: str
    symptoms: ClinicalSelection
    signs: ClinicalSelection
    complications: ClinicalSelection
    comorbidConditions: ClinicalSelection
    hospitalVisitAvailable: bool
    hospital: FacilityOption | None
    visitDate: str
    admissionDate: str
    hospitalRecordNumber: str

class AntibioticRow(WireModel):
    id: str
    medication: str
    medicationOrigin: Literal["predefined", "custom"] | None
    administrationRoute: Literal["oral", "iv", "im"] | None
    startDate: str
    endDate: str

    @field_validator("id")
    @classmethod
    def valid_uuid(cls, value: str) -> str:
        try:
            UUID(value)
        except ValueError as exc:
            raise ValueError("Antibiotic row ID must be a UUID.") from exc
        return value

class DATInformation(WireModel):
    informationAvailable: bool
    given: Literal["yes", "no"] | None
    notGivenReason: Literal["not_available", "referred"] | None
    sensitivityTestDone: bool
    testResult: Literal["hypersensitive", "no_reaction"] | None
    preTreatmentGiven: bool
    preTreatments: list[Literal["antihistamine", "steroid", "adrenaline", "other"]]
    otherPreTreatment: str
    manufacturer: str
    batchLot: str
    administrationDate: str  # DD/MM/YY
    administrationMode: Literal["iv", "im"] | None
    doseUnits: str
    sideEffectsOccurred: bool
    sideEffects: list[Literal["anaphylaxis", "febrile_reaction", "other"]]
    otherSideEffect: str
    infusionContinued: Literal["yes", "no"] | None

class TreatmentInformation(WireModel):
    antibioticsAdministered: Literal["yes", "no"] | None
    antibioticRows: list[AntibioticRow]
    dat: DATInformation

    @field_validator("antibioticRows")
    @classmethod
    def unique_ids(cls, rows: list[AntibioticRow]) -> list[AntibioticRow]:
        ids = [UUID(r.id) for r in rows]
        if len(ids) != len(set(ids)):
            raise ValueError("Antibiotic row IDs must be unique.")
        return rows

class DiphtheriaFormData(WireModel):
    identification: CaseIdentification
    vitals: Vitals
    background: BackgroundInformation
    clinical: ClinicalDetails
    treatment: TreatmentInformation

class DiphtheriaDraftRequest(DiphtheriaFormData):
    """For future drafts; no draft endpoints are currently exposed."""
    identification: CaseIdentificationSubmission

class DiphtheriaSubmitRequest(DiphtheriaFormData):
    """Final submission: use validate_submission before DB writes."""
    identification: CaseIdentificationSubmission

class DiphtheriaFormResponse(DiphtheriaFormData):
    """Complete lossless JSON round-trip for React."""
