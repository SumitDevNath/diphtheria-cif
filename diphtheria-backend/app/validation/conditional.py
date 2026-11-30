"""Reject contradictory hidden-field values before committing final CIF submissions.

The client clears these values when switches and dependent questions are toggled.
A direct HTTP caller must obey the same contract. We reject rather than silently
normalize so API clients cannot accidentally save clinically misleading data.

The empty contact/antibiotic UI placeholder row is deliberately permitted.
External NDSS Travel History is optional in the standalone local environment.
"""

from __future__ import annotations
from typing import Callable
import re
from app.schemas.diphtheria import DiphtheriaFormData

Fail = Callable[[str, str], None]


def check_conditional_values(data: DiphtheriaFormData, fail: Fail) -> None:
    identification = data.identification
    if not identification.occupation or not re.search(
        r"\b(teacher|student)\b", identification.occupation, flags=re.IGNORECASE
    ):
        if identification.schoolName.strip():
            fail("identification-schoolName", "Clear School/Madrasha Name when occupation is not Teacher or Student.")

    v = data.vitals
    for field in ("temperature", "bloodPressure", "oxygenSaturation"):
        if getattr(v, field + "NotMeasured") and getattr(v, field).strip():
            fail(f"vitals-{field}", "Clear the measurement when Not measured is selected.")

    bg = data.background
    contact_yes = bg.contactKnownCase == "yes"
    if not contact_yes:
        if any((c.name.strip(), c.age.strip(), c.address.strip(), c.contactNumber.strip()) != ("", "", "", "")
               for c in bg.contacts):
            fail("background-contacts", "Clear contact records when known-case contact is not Yes.")
        if bg.householdSize.strip():
            fail("background-householdSize", "Clear residence count when known-case contact is not Yes.")
        if bg.caregiversTreated is not None:
            fail("background-caregiversTreated", "Clear caregiver response when known-case contact is not Yes.")
        if bg.travelHistory is not None:
            fail("background-travelHistory", "Clear hidden travel history when known-case contact is not Yes.")
        if bg.similarIllnessInFamily == "yes":
            fail("background-similarIllnessInFamily", "Clear hidden similar-illness response.")
        if bg.healthcareVisit == "yes":
            fail("background-healthcareVisit", "Clear hidden healthcare-visit response.")

    similar_visible = contact_yes and bool(bg.householdSize.strip())
    if (not similar_visible or bg.similarIllnessInFamily != "yes") and bg.similarIllnessDetails.strip():
        fail("background-similarIllnessDetails", "Clear details when similar illness is not applicable or not Yes.")
    if contact_yes and not bg.householdSize.strip() and bg.similarIllnessInFamily == "yes":
        fail("background-similarIllnessInFamily", "Answer the residence count before selecting similar illness.")

    visit_visible = contact_yes and bg.healthcareVisit == "yes"
    if not visit_visible:
        if bg.healthcareVisitDate.strip():
            fail("background-healthcareVisitDate", "Clear hidden healthcare visit date.")
        if bg.healthcareFacility is not None:
            fail("background-healthcareFacility", "Clear hidden healthcare facility.")

    clinical = data.clinical
    if not clinical.hospitalVisitAvailable:
        if clinical.hospital is not None:
            fail("clinical-hospital", "Clear hospital when visit details are unavailable.")
        for field in ("visitDate", "admissionDate", "hospitalRecordNumber"):
            if getattr(clinical, field).strip():
                fail("clinical-" + field, "Clear hidden hospital visit details.")

    treatment = data.treatment
    if treatment.antibioticsAdministered != "yes":
        if any(
            row.medication.strip()
            or row.medicationOrigin is not None
            or row.administrationRoute is not None
            or row.startDate.strip()
            or row.endDate.strip()
            for row in treatment.antibioticRows
        ):
            fail("treatment-antibioticRows", "Clear hidden antibiotic therapy records.")

    dat = treatment.dat
    if not dat.informationAvailable:
        if dat.given is not None or dat.notGivenReason is not None or dat.sensitivityTestDone or dat.testResult is not None or dat.preTreatmentGiven or dat.preTreatments or dat.otherPreTreatment.strip() or dat.manufacturer.strip() or dat.batchLot.strip() or dat.administrationDate.strip() or dat.administrationMode is not None or dat.doseUnits.strip() or dat.sideEffectsOccurred or dat.sideEffects or dat.otherSideEffect.strip() or dat.infusionContinued is not None:
            fail("treatment-dat-given", "Clear DAT answers when DAT information is unavailable.")
        return

    if dat.given != "yes":
        if dat.sensitivityTestDone or dat.testResult is not None or dat.preTreatmentGiven or dat.preTreatments or dat.otherPreTreatment.strip() or dat.manufacturer.strip() or dat.batchLot.strip() or dat.administrationDate.strip() or dat.administrationMode is not None or dat.doseUnits.strip() or dat.sideEffectsOccurred or dat.sideEffects or dat.otherSideEffect.strip() or dat.infusionContinued is not None:
            fail("treatment-dat-given", "Clear DAT administration details unless DAT was given.")
    if dat.given != "no" and dat.notGivenReason is not None:
        fail("treatment-dat-notGivenReason", "Why DAT was not given applies only when DAT was not given.")
    if not dat.sensitivityTestDone and dat.testResult is not None:
        fail("treatment-dat-testResult", "Clear test result when sensitivity test is off.")
    if not (dat.sensitivityTestDone and dat.testResult == "hypersensitive") and dat.preTreatmentGiven:
        fail("treatment-dat-preTreatmentGiven", "Pre-treatment requires a hypersensitive result.")
    if not dat.preTreatmentGiven and dat.preTreatments:
        fail("treatment-dat-preTreatments", "Clear pre-treatments when the toggle is off.")
    if "other" not in dat.preTreatments and dat.otherPreTreatment.strip():
        fail("treatment-dat-otherPreTreatment", "Clear Other description when Other is not selected.")
    if not dat.manufacturer.strip() and dat.batchLot.strip():
        fail("treatment-dat-batchLot", "Batch/Lot requires a manufacturer.")
    if not dat.sideEffectsOccurred and dat.sideEffects:
        fail("treatment-dat-sideEffects", "Clear side effects when the toggle is off.")
    if "other" not in dat.sideEffects and dat.otherSideEffect.strip():
        fail("treatment-dat-otherSideEffect", "Clear Other description when Other is not selected.")
