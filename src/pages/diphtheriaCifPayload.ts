/** Diphtheria-specific NDSS payload; this is NOT the full React context state.
 * Legacy/common-NDSS fields remain internal for compatibility but do not
 * belong to the disease-specific submission or JSON preview.
 */
import type { DiphtheriaFormData } from "../pages/DiphtheriaDemoPageBackend";

export type DiphtheriaCifPayload = {
  identification: Pick<
    DiphtheriaFormData["identification"],
    "occupation" | "ethnicity" | "schoolName"
  >;
  vitals: Omit<DiphtheriaFormData["vitals"], "temperatureUnit">;
  background: Omit<DiphtheriaFormData["background"], "contactDetails">;
  clinical: DiphtheriaFormData["clinical"];
  treatment: DiphtheriaFormData["treatment"];
};

/** Explicit allow-list: never mutate the form's React Context data. */
export function toDiphtheriaCifPayload(
  form: DiphtheriaFormData,
): DiphtheriaCifPayload {
  return {
    identification: {
      occupation: form.identification.occupation,
      ethnicity: form.identification.ethnicity,
      schoolName: form.identification.schoolName,
    },
    vitals: {
      heartRate: form.vitals.heartRate,
      respiratoryRate: form.vitals.respiratoryRate,
      temperature: form.vitals.temperature,
      temperatureNotMeasured: form.vitals.temperatureNotMeasured,
      bloodPressure: form.vitals.bloodPressure,
      bloodPressureNotMeasured: form.vitals.bloodPressureNotMeasured,
      oxygenSaturation: form.vitals.oxygenSaturation,
      oxygenSaturationNotMeasured: form.vitals.oxygenSaturationNotMeasured,
      avpu: form.vitals.avpu,
    },
    background: {
      contactKnownCase: form.background.contactKnownCase,
      contacts: form.background.contacts,
      householdSize: form.background.householdSize,
      caregiversTreated: form.background.caregiversTreated,
      similarIllnessInFamily: form.background.similarIllnessInFamily,
      similarIllnessDetails: form.background.similarIllnessDetails,
      healthcareVisit: form.background.healthcareVisit,
      healthcareVisitDate: form.background.healthcareVisitDate,
      healthcareFacility: form.background.healthcareFacility,
      // Keep the NDSS shared Travel History integration slot when available.
      travelHistory: form.background.travelHistory,
    },
    clinical: form.clinical,
    treatment: form.treatment,
  };
}
