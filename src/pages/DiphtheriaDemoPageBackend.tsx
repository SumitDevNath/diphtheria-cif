/**
 * Diphtheria Case Investigation Form — single-file NDSS handover
 *
 * Source: user's final src.rar (2026-11-26).
 * This file combines the original frontend's internal types, constants,
 * utilities, validation, contexts, UI components, and demo page.
 * The existing MUI styling, conditional logic, submission behavior and
 * JSON preview are preserved. No backend/API request is added here.
 *
 * Dependencies: React 19, @mui/material (MUI v9), @mui/icons-material,
 * and the project's usual Emotion peer dependencies.
 */

import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Autocomplete,
  Box,
  Button,
  Checkbox,
  Chip,
  Collapse,
  Divider,
  FormControl,
  FormControlLabel,
  FormGroup,
  FormHelperText,
  FormLabel,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import MonitorHeartOutlinedIcon from "@mui/icons-material/MonitorHeartOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import VaccinesOutlinedIcon from "@mui/icons-material/VaccinesOutlined";
import MedicalServicesOutlinedIcon from "@mui/icons-material/MedicalServicesOutlined";
import MedicationOutlinedIcon from "@mui/icons-material/MedicationOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import SickOutlinedIcon from "@mui/icons-material/SickOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import HealthAndSafetyOutlinedIcon from "@mui/icons-material/HealthAndSafetyOutlined";
import {
  createDiphtheriaInvestigation,
  DiphtheriaApiError,
  updateDiphtheriaInvestigation,
} from "./diphtheriaApi";

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/constants/typography.constants.ts
// ----------------------------------------------------------------------------

const CIF_FONT_SIZES = {
  sectionHeading: "1.3rem",
  subsectionHeading: "0.9375rem",
  clinicalGroupHeading: "1rem", // Symptoms, Signs, etc.
  fieldLabel: "0.875rem",
  input: "0.875rem",
  dropdown: "0.875rem",
  optionLabel: "0.9rem",
  button: "0.8125rem",
  helperText: "0.75rem",
  backgroundQuestion: "0.9375rem", // 15px
  vaccinationQuestion: "0.9375rem", // 15px
} as const;

const CIF_FONT_WEIGHTS = {
  sectionHeading: 700,
  subsectionHeading: 700,
  clinicalGroupHeading: 700,
  fieldLabel: 600,
  input: 400,
  optionLabel: 600,
  backgroundQuestion: 600,
  vaccinationQuestion: 600,
} as const;

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/components/FieldParts.tsx
// ----------------------------------------------------------------------------

function FieldLabel({
  id,
  children,
  required = false,
}: {
  id: string;
  children: string;
  required?: boolean;
}) {
  return (
    <FormLabel
      htmlFor={id}
      required={required}
      sx={{
        display: "block",
        mb: 0.6,
        color: "#16355F",
        fontWeight: CIF_FONT_WEIGHTS.fieldLabel,
        fontSize: CIF_FONT_SIZES.fieldLabel,
        lineHeight: 1.45,
        "&.Mui-focused": {
          color: "#16355F",
        },
        "& .MuiFormLabel-asterisk": {
          color: "#D32F2F",
          fontWeight: 700,
          ml: 0.25,
        },
      }}
    >
      {children}
    </FormLabel>
  );
}

function FieldError({ id, message }: { id: string; message?: string | null }) {
  if (!message) return null;

  return (
    <FormHelperText
      id={`${id}-helper`}
      error
      role="alert"
      sx={{
        mx: 0,
        mt: 0.5,
        fontSize: "0.75rem",
        lineHeight: 1.35,
        whiteSpace: "normal",
        overflowWrap: "anywhere",
      }}
    >
      {message}
    </FormHelperText>
  );
}

/** Red required indicator for table headings and custom Typography labels. */
function RequiredMark() {
  return (
    <Box
      component="span"
      aria-hidden="true"
      sx={{ color: "#D32F2F", fontWeight: 700, ml: 0.25 }}
    >
      *
    </Box>
  );
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/types/diphtheria.types.ts
// ----------------------------------------------------------------------------

type YesNo = "yes" | "no" | null;
type YesNoUnknown = "yes" | "no" | "unknown" | null;
type TemperatureUnit = "C" | "F";
type AVPU = "alert" | "voice" | "pain" | "unresponsive";
type VaccinationSource = "card" | "history";
type AdministrationRoute = "oral" | "iv" | "im";

type Ethnicity = "bengali" | "tribal-national" | "non-national";

type PregnancyStatus = "pregnant" | "non-pregnant";

interface Option<T extends string | number = string> {
  value: T;
  label: string;
}

/** The DGHS provider should supply stable IDs and display names. */
interface FacilityOption {
  id: string;
  name: string;
}

interface CaseIdentification {
  motherName: string;
  occupation: string | null;
  ethnicity: Ethnicity | null;
  pregnancyStatus: PregnancyStatus | null;
  examinationDate: string;
  schoolName: string;
}

interface Vitals {
  heartRate: string;
  respiratoryRate: string;
  temperature: string;
  temperatureUnit: TemperatureUnit; // Retained for old NDSS payloads; UI uses Fahrenheit.
  temperatureNotMeasured: boolean;
  bloodPressure: string;
  bloodPressureNotMeasured: boolean;
  oxygenSaturation: string;
  oxygenSaturationNotMeasured: boolean;
  avpu: AVPU[];
}

interface DiphtheriaContact {
  id: string;
  name: string;
  age: string;
  address: string;
  contactNumber: string;
}

interface BackgroundInformation<TTravel = unknown> {
  contactKnownCase: YesNoUnknown;
  contactDetails: string; // Legacy data retained; replaced by contacts in the UI.
  contacts: DiphtheriaContact[];
  householdSize: string;
  caregiversTreated: string | null;
  similarIllnessInFamily: YesNo;
  similarIllnessDetails: string;
  healthcareVisit: YesNo;
  healthcareVisitDate: string;
  healthcareFacility: FacilityOption | null;
  /** Opaque until the external Travel History contract is available. */
  travelHistory: TTravel | null;
}

interface VaccinationHistory {
  available: boolean;
  source: VaccinationSource | null;
  doses: number | null;
  lastVaccinationDate: string;
}

interface ClinicalSelection {
  selected: string[];
  customOptions: string[];
  otherSelected: boolean;
  otherDraft: string;
}

type ClinicalGroupKey =
  | "symptoms"
  | "signs"
  | "complications"
  | "comorbidConditions";

interface ClinicalDetails {
  onsetDate: string;
  symptoms: ClinicalSelection;
  signs: ClinicalSelection;
  complications: ClinicalSelection;
  comorbidConditions: ClinicalSelection;
  hospitalVisitAvailable: boolean;
  hospital: FacilityOption | null;
  visitDate: string;
  admissionDate: string;
  hospitalRecordNumber: string;
}

interface AntibioticRow {
  id: string;
  medication: string;
  medicationOrigin: "predefined" | "custom" | null;
  administrationRoute: AdministrationRoute | null;
  startDate: string;
  endDate: string;
}

type DATNotGivenReason = "not_available" | "referred";
type DATTestResult = "hypersensitive" | "no_reaction";
type DATPreTreatment = "antihistamine" | "steroid" | "adrenaline" | "other";
type DATSideEffect = "anaphylaxis" | "febrile_reaction" | "other";
type DATAdministrationMode = "iv" | "im";

interface DATInformation {
  informationAvailable: boolean; // DAT subsection toggle, initially ON
  given: YesNo;
  notGivenReason: DATNotGivenReason | null;
  sensitivityTestDone: boolean;
  testResult: DATTestResult | null;
  preTreatmentGiven: boolean;
  preTreatments: DATPreTreatment[];
  otherPreTreatment: string;
  manufacturer: string;
  batchLot: string;
  administrationDate: string; // DD/MM/YY, as requested for DAT only
  administrationMode: DATAdministrationMode | null;
  doseUnits: string;
  sideEffectsOccurred: boolean;
  sideEffects: DATSideEffect[];
  otherSideEffect: string;
  infusionContinued: YesNo;
}

interface TreatmentInformation {
  antibioticsAdministered: YesNo;
  antibioticRows: AntibioticRow[];
  dat: DATInformation;
}

/** Date strings use DD-MM-YYYY; incomplete entries are permitted in state. */
export interface DiphtheriaFormData<TTravel = unknown> {
  identification: CaseIdentification;
  vitals: Vitals;
  background: BackgroundInformation<TTravel>;
  vaccination: VaccinationHistory;
  clinical: ClinicalDetails;
  treatment: TreatmentInformation;
}

type FormSectionKey = keyof DiphtheriaFormData;
type FormFieldErrors = Record<string, string>;

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/constants/required.constants.ts
// ----------------------------------------------------------------------------

/**
 * Single source of truth for mandatory fields.
 * A true value means required ONLY while the field is applicable/visible.
 * A false value permits empty input but does not allow malformed entered data.
 * Toggle switches are optional, and their dependent fields use conditional rules.
 * External NDSS Travel History fields have their own validation contract.
 */
type RequiredFieldsShape = {
  identification: Record<keyof CaseIdentification, boolean>;
  vitals: Record<Exclude<keyof Vitals, "temperatureUnit">, boolean>;
  background: Record<
    Exclude<keyof BackgroundInformation, "travelHistory">,
    boolean
  >;
  vaccination: Record<keyof VaccinationHistory, boolean>;
  clinical: Record<keyof ClinicalDetails, boolean>;
  treatment: Record<
    | "antibioticsAdministered"
    | "medication"
    | "administrationRoute"
    | "startDate"
    | "endDate",
    boolean
  > & { dat: Record<keyof DATInformation, boolean> };
};

const REQUIRED_FIELDS = {
  identification: {
    motherName: true,
    occupation: true,
    ethnicity: true,
    pregnancyStatus: true,
    examinationDate: false, // Relocated to the common NDSS form; not displayed here.
    schoolName: true,
  },
  vitals: {
    heartRate: true,
    respiratoryRate: true,
    temperature: true,
    temperatureNotMeasured: false,
    bloodPressure: true,
    bloodPressureNotMeasured: false,
    oxygenSaturation: true,
    oxygenSaturationNotMeasured: false,
    avpu: true,
  },
  background: {
    contactKnownCase: true, // Yes/No/Unknown question, not an OFF-by-default toggle
    contactDetails: false, // legacy field, no longer rendered
    contacts: false, // contacts may be left blank; entered age still checked
    householdSize: true,
    caregiversTreated: false,
    similarIllnessInFamily: false, // toggle
    similarIllnessDetails: true,
    healthcareVisit: false, // toggle
    healthcareVisitDate: true,
    healthcareFacility: true,
  },
  vaccination: {
    available: false, // toggle
    source: true,
    doses: true,
    lastVaccinationDate: true,
  },
  clinical: {
    onsetDate: true,
    symptoms: true,
    signs: true,
    complications: true,
    comorbidConditions: true,
    hospitalVisitAvailable: false, // toggle
    hospital: true,
    visitDate: true,
    admissionDate: false,
    hospitalRecordNumber: false,
  },
  treatment: {
    antibioticsAdministered: false, // toggle
    medication: true,
    administrationRoute: true,
    startDate: false,
    endDate: false,
    dat: {
      informationAvailable: false, // optional section toggle
      given: true, // required only when DAT information is available
      notGivenReason: false,
      sensitivityTestDone: false, // toggle
      testResult: true,
      preTreatmentGiven: false, // toggle
      preTreatments: true,
      otherPreTreatment: true,
      manufacturer: false,
      batchLot: false,
      administrationDate: false,
      administrationMode: false,
      doseUnits: false,
      sideEffectsOccurred: false, // toggle
      sideEffects: true,
      otherSideEffect: true,
      infusionContinued: false, // Yes/No question
    },
  },
} as const satisfies RequiredFieldsShape;

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/constants/form.constants.ts
// ----------------------------------------------------------------------------

const SECTION_DEFINITIONS: ReadonlyArray<{
  id: FormSectionKey;
  title: string;
  number: string | null;
  phase: number;
}> = [
  {
    id: "identification",
    title: "More Case Identification/ Demographic Details",
    number: null,
    phase: 3,
  },
  { id: "vitals", title: "Vitals", number: "02", phase: 4 },
  { id: "background", title: "Background Information", number: "03", phase: 5 },
  { id: "vaccination", title: "Vaccination History", number: null, phase: 6 },
  { id: "clinical", title: "Clinical Details", number: "04", phase: 7 },
  { id: "treatment", title: "Treatment Information", number: "05", phase: 8 },
];

/** Temporary suggestions pending NDSS confirmation. */
const OCCUPATION_SUGGESTIONS: readonly string[] = [
  "Student",
  "Homemaker",
  "Farmer",
  "Business",
  "Service",
  "Unemployed",
];

const ETHNICITY_OPTIONS: readonly Option<Ethnicity>[] = [
  { value: "bengali", label: "Bengali" },
  { value: "tribal-national", label: "Tribal & national" },
  { value: "non-national", label: "Non-National" },
];

const PREGNANCY_STATUS_OPTIONS: readonly Option<PregnancyStatus>[] = [
  { value: "pregnant", label: "Pregnant" },
  { value: "non-pregnant", label: "Non-Pregnant" },
];

/** Existing section alias; edit required flags only in required.constants.ts. */
const IDENTIFICATION_REQUIRED = REQUIRED_FIELDS.identification;

const IDENTIFICATION_FIELD_IDS = {
  motherName: "identification-motherName",
  occupation: "identification-occupation",
  ethnicity: "identification-ethnicity",
  pregnancyStatus: "identification-pregnancyStatus",
  examinationDate: "identification-examinationDate",
  schoolName: "identification-schoolName",
} as const satisfies Record<keyof CaseIdentification, string>;

const YES_NO_OPTIONS: readonly Option<"yes" | "no">[] = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
];

const YES_NO_UNKNOWN_OPTIONS: readonly Option<"yes" | "no" | "unknown">[] = [
  ...YES_NO_OPTIONS,
  { value: "unknown", label: "Unknown" },
];

const MEDICATION_OPTIONS = [
  "Penicillin",
  "Erythromycin",
  "Azithromycin",
  "Steroids",
  "Other — specify",
] as const;

const ADMINISTRATION_ROUTE_OPTIONS: readonly Option<AdministrationRoute>[] = [
  { value: "oral", label: "Oral" },
  { value: "iv", label: "IV (Intravenous)" },
  { value: "im", label: "IM (Intramuscular)" },
];

function createEmptyDiphtheriaContact(): DiphtheriaContact {
  return {
    id: crypto.randomUUID(),
    name: "",
    age: "",
    address: "",
    contactNumber: "",
  };
}

function createEmptyAntibioticRow(): AntibioticRow {
  return {
    id: crypto.randomUUID(),
    medication: "",
    medicationOrigin: null,
    administrationRoute: null,
    startDate: "",
    endDate: "",
  };
}

function createEmptyClinicalSelection(): ClinicalSelection {
  return {
    selected: [],
    customOptions: [],
    otherSelected: false,
    otherDraft: "",
  };
}

function createInitialDATInformation(): DATInformation {
  return {
    informationAvailable: true,
    given: null,
    notGivenReason: null,
    sensitivityTestDone: false,
    testResult: null,
    preTreatmentGiven: false,
    preTreatments: [],
    otherPreTreatment: "",
    manufacturer: "",
    batchLot: "",
    administrationDate: "",
    administrationMode: null,
    doseUnits: "",
    sideEffectsOccurred: false,
    sideEffects: [],
    otherSideEffect: "",
    infusionContinued: null,
  };
}

function createInitialDiphtheriaData(): DiphtheriaFormData {
  return {
    identification: {
      motherName: "",
      occupation: null,
      ethnicity: null,
      pregnancyStatus: null,
      examinationDate: "",
      schoolName: "",
    },
    vitals: {
      heartRate: "",
      respiratoryRate: "",
      temperature: "",
      temperatureUnit: "F",
      temperatureNotMeasured: false,
      bloodPressure: "",
      bloodPressureNotMeasured: false,
      oxygenSaturation: "",
      oxygenSaturationNotMeasured: false,
      avpu: [],
    },
    background: {
      contactKnownCase: null,
      contactDetails: "",
      contacts: [createEmptyDiphtheriaContact()],
      householdSize: "",
      caregiversTreated: null,
      similarIllnessInFamily: "no",
      similarIllnessDetails: "",
      healthcareVisit: "no",
      healthcareVisitDate: "",
      healthcareFacility: null,
      travelHistory: null,
    },
    vaccination: {
      available: false,
      source: null,
      doses: null,
      lastVaccinationDate: "",
    },
    clinical: {
      onsetDate: "",
      symptoms: createEmptyClinicalSelection(),
      signs: createEmptyClinicalSelection(),
      complications: createEmptyClinicalSelection(),
      comorbidConditions: createEmptyClinicalSelection(),
      hospitalVisitAvailable: false,
      hospital: null,
      visitDate: "",
      admissionDate: "",
      hospitalRecordNumber: "",
    },
    treatment: {
      antibioticsAdministered: "no",
      antibioticRows: [createEmptyAntibioticRow()],
      dat: createInitialDATInformation(),
    },
  };
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/utils/form.utils.ts
// ----------------------------------------------------------------------------

function normalizeMedicationName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

const FOCUSABLE_SELECTOR = [
  'input:not(:disabled):not([aria-hidden="true"])',
  "textarea:not(:disabled)",
  "select:not(:disabled)",
  '[role="combobox"]:not([aria-disabled="true"])',
  "button:not(:disabled)",
].join(", ");

/**
 * Scroll to the first visible invalid field in DOM order.
 *
 * Compatible with:
 * - MUI TextField
 * - MUI Select / Autocomplete
 * - ToggleButtonGroup
 * - Clinical checkbox groups
 * - Dynamic antibiotic rows
 */
function focusFirstInvalidField(errors: Record<string, string>): void {
  if (typeof document === "undefined" || Object.keys(errors).length === 0) {
    return;
  }

  requestAnimationFrame(() => {
    const invalidFields = Object.keys(errors)
      .map((id) => document.getElementById(id))
      .filter(
        (element): element is HTMLElement =>
          element instanceof HTMLElement &&
          element.getClientRects().length > 0 &&
          getComputedStyle(element).visibility !== "hidden",
      );

    if (invalidFields.length === 0) {
      return;
    }

    invalidFields.sort((first, second) => {
      if (first === second) return 0;

      const position = first.compareDocumentPosition(second);

      if (position & Node.DOCUMENT_POSITION_FOLLOWING) {
        return -1;
      }

      if (position & Node.DOCUMENT_POSITION_PRECEDING) {
        return 1;
      }

      return 0;
    });

    const firstInvalid = invalidFields[0];

    if (!firstInvalid) return;

    firstInvalid.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });

    const focusTarget = firstInvalid.matches(FOCUSABLE_SELECTOR)
      ? firstInvalid
      : (firstInvalid.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ??
        firstInvalid);

    focusTarget.focus({
      preventScroll: true,
    });
  });
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/utils/date.utils.ts
// ----------------------------------------------------------------------------

const DMY_PATTERN = /^(\d{2})-(\d{2})-(\d{4})$/;
const ISO_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Validate an actual calendar date; do not accept rollover (e.g. 31 February). */
function dmyToIso(value: string): string | null {
  const match = DMY_PATTERN.exec(value);
  if (!match) return null;
  const [, dd, mm, yyyy] = match;
  const day = Number(dd);
  const month = Number(mm);
  const year = Number(yyyy);
  if (year < 1 || month < 1 || month > 12 || day < 1) return null;
  const candidate = new Date(0);
  candidate.setFullYear(year, month - 1, day);
  candidate.setHours(12, 0, 0, 0);
  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  )
    return null;
  return `${yyyy}-${mm}-${dd}`;
}

function isoToDmy(value: string): string {
  const match = ISO_PATTERN.exec(value);
  if (!match) return "";
  const [, yyyy, mm, dd] = match;
  const candidate = `${dd}-${mm}-${yyyy}`;
  return dmyToIso(candidate) === value ? candidate : "";
}

function todayIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

interface DateConstraints {
  noFuture?: boolean;
  minDate?: string; // DD-MM-YYYY
  maxDate?: string; // DD-MM-YYYY
}

function validateDateText(
  value: string,
  { noFuture = false, minDate, maxDate }: DateConstraints = {},
): string | null {
  if (!value.trim()) return null; // requiredness is a separate rule
  const iso = dmyToIso(value);
  if (!iso) return "Enter a valid date (DD-MM-YYYY).";
  const minimum = minDate ? dmyToIso(minDate) : null;
  const maximum = maxDate ? dmyToIso(maxDate) : null;
  if (minimum && iso < minimum) return `Date must be on or after ${minDate}.`;
  if (maximum && iso > maximum) return `Date must be on or before ${maxDate}.`;
  if (noFuture && iso > todayIsoLocal()) return "Future dates are not allowed.";
  return null;
}

/** DAT-only date representation DD/MM/YY (years 2000–2099). */
function datDateToIso(value: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{2})$/.exec(value);
  if (!match) return null;
  const [, day, month, twoDigitYear] = match;
  return dmyToIso(`${day}-${month}-20${twoDigitYear}`);
}

function isoToDatDate(value: string): string {
  const match = /^20(\d{2})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return "";
  const [, year, month, day] = match;
  const candidate = `${day}/${month}/${year}`;
  return datDateToIso(candidate) === value ? candidate : "";
}

function validateDatDate(value: string, noFuture = true): string | null {
  if (!value.trim()) return null;
  const iso = datDateToIso(value);
  if (!iso) return "Enter a valid date (DD/MM/YY).";
  if (noFuture && iso > todayIsoLocal()) return "Future dates are not allowed.";
  return null;
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/validation/form.validation.ts
// ----------------------------------------------------------------------------

interface ConditionalRule {
  when?: (data: DiphtheriaFormData) => boolean;
}

interface SingleFieldValidationRule extends ConditionalRule {
  id: string;
  validate: (data: DiphtheriaFormData) => string | null;
}

interface MultiFieldValidationRule extends ConditionalRule {
  validateFields: (data: DiphtheriaFormData) => FormFieldErrors;
}

type ValidationRule = SingleFieldValidationRule | MultiFieldValidationRule;

interface ValidationResult {
  valid: boolean;
  errors: FormFieldErrors;
  incompleteSections: FormSectionKey[];
}

/**
 * Works with both fixed fields and dynamic collections.
 * First error for a field wins.
 */
function runValidation(
  data: DiphtheriaFormData,
  rules: readonly ValidationRule[],
): FormFieldErrors {
  const errors: FormFieldErrors = {};

  for (const rule of rules) {
    if (rule.when && !rule.when(data)) {
      continue;
    }

    if ("validateFields" in rule) {
      const fieldErrors = rule.validateFields(data);

      for (const [id, message] of Object.entries(fieldErrors)) {
        if (message && !errors[id]) {
          errors[id] = message;
        }
      }

      continue;
    }

    const message = rule.validate(data);

    if (message && !errors[rule.id]) {
      errors[rule.id] = message;
    }
  }

  return errors;
}

function evaluateForm(
  data: DiphtheriaFormData,
  rules: readonly ValidationRule[],
  implementedSections: readonly FormSectionKey[],
): ValidationResult {
  const errors = runValidation(data, rules);

  const incompleteSections = SECTION_DEFINITIONS.map(
    (section) => section.id,
  ).filter((section) => !implementedSections.includes(section));

  return {
    errors,
    incompleteSections,
    valid: Object.keys(errors).length === 0 && incompleteSections.length === 0,
  };
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/utils/demographics.utils.ts
// ----------------------------------------------------------------------------

function getPatientAge(dateOfBirth?: string | null): number | null {
  if (!dateOfBirth) return null;

  const value = dateOfBirth.trim();

  // Accept DD-MM-YYYY or YYYY-MM-DD from NDSS.
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : dmyToIso(value);

  if (!iso) return null;

  const [year, month, day] = iso.split("-").map(Number);

  // Verify that an ISO date is a real calendar date.
  if (
    !year ||
    !month ||
    !day ||
    dmyToIso(
      `${String(day).padStart(2, "0")}-${String(month).padStart(2, "0")}-${year}`,
    ) !== iso ||
    iso > todayIsoLocal()
  ) {
    return null;
  }

  const now = new Date();

  let age = now.getFullYear() - year;

  if (
    now.getMonth() + 1 < month ||
    (now.getMonth() + 1 === month && now.getDate() < day)
  ) {
    age--;
  }

  return age;
}

function isSchoolOccupation(occupation: string | null): boolean {
  return /\b(teacher|student)\b/i.test(occupation?.trim() ?? "");
}

/**
 * The female-eligibility value is optional because
 * it belongs to the common NDSS form.
 *
 * When sex is supplied, pregnancy status is only
 * displayed for an eligible female patient.
 */
function showAdultPregnancyFields(
  dateOfBirth?: string | null,
  sex?: string | null,
): boolean {
  const age = getPatientAge(dateOfBirth);

  if (age === null || age < 18) return false;

  const normalizedSex = sex?.trim().toLowerCase();

  return !normalizedSex || normalizedSex === "female" || normalizedSex === "f";
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/utils/dat.utils.ts
// ----------------------------------------------------------------------------

/** Older saved DAT records may not contain the new availability flag. */
function isDATInformationAvailable(value: DATInformation | undefined): boolean {
  if (!value) return false;
  if (typeof value.informationAvailable === "boolean")
    return value.informationAvailable;
  return value.given === "yes" || value.given === "no";
}

/** Clears hidden DAT answers without touching the antibiotic records. */
function normalizeDATInformation(value: DATInformation): DATInformation {
  const available = isDATInformationAvailable(value);
  const dat = {
    ...createInitialDATInformation(),
    ...value,
    informationAvailable: available,
  };

  if (!available) {
    return { ...createInitialDATInformation(), informationAvailable: false };
  }

  if (dat.given !== "yes") {
    return {
      ...createInitialDATInformation(),
      informationAvailable: true,
      given: dat.given,
      notGivenReason: dat.given === "no" ? dat.notGivenReason : null,
    };
  }

  dat.notGivenReason = null;

  if (!dat.sensitivityTestDone) dat.testResult = null;
  if (!dat.sensitivityTestDone || dat.testResult !== "hypersensitive") {
    dat.preTreatmentGiven = false;
  }
  if (!dat.preTreatmentGiven) dat.preTreatments = [];
  if (!dat.preTreatments.includes("other")) dat.otherPreTreatment = "";

  if (!dat.manufacturer.trim()) dat.batchLot = "";
  if (!dat.sideEffectsOccurred) dat.sideEffects = [];
  if (!dat.sideEffects.includes("other")) dat.otherSideEffect = "";

  return dat;
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/context/DiphtheriaFormContext.tsx
// ----------------------------------------------------------------------------

type FormAction =
  | {
      section: "identification";
      patch: Partial<CaseIdentification>;
    }
  | { section: "vitals"; patch: Partial<Vitals> }
  | {
      section: "background";
      patch: Partial<BackgroundInformation>;
    }
  | {
      section: "vaccination";
      patch: Partial<VaccinationHistory>;
    }
  | {
      section: "clinical";
      patch: Partial<ClinicalDetails>;
    }
  | {
      section: "treatment";
      patch: Partial<TreatmentInformation>;
    };

interface FormValueContextType {
  data: DiphtheriaFormData;
  readOnly: boolean;
  errors: FormFieldErrors;
  touched: Readonly<Record<string, boolean>>;
  submitAttempted: boolean;
  implementedSections: readonly FormSectionKey[];
  fieldError: (id: string) => string | undefined;
}

interface FormActionsContextType {
  update: (action: FormAction) => void;
  updateClinicalGroup: (
    group: ClinicalGroupKey,
    patch: Partial<ClinicalSelection>,
  ) => void;
  updateAntibioticRow: (
    id: string,
    patch: Partial<Omit<AntibioticRow, "id">>,
  ) => void;
  addAntibioticRow: () => void;
  removeAntibioticRow: (id: string) => void;
  setTravelHistory: (value: unknown) => void;
  markTouched: (id: string) => void;
  validateNow: () => ValidationResult;
}

interface DiphtheriaFormProviderProps {
  children: ReactNode;
  value?: DiphtheriaFormData;
  defaultValue?: DiphtheriaFormData;
  onChange?: (data: DiphtheriaFormData) => void;
  readOnly?: boolean;
  validationRules?: readonly ValidationRule[];
  implementedSections?: readonly FormSectionKey[];
}

const ValueContext = createContext<FormValueContextType | null>(null);

const ActionsContext = createContext<FormActionsContextType | null>(null);

function applyFormAction(
  data: DiphtheriaFormData,
  action: FormAction,
): DiphtheriaFormData {
  switch (action.section) {
    case "identification": {
      const next = {
        ...data.identification,
        ...action.patch,
      };

      if (
        "occupation" in action.patch &&
        !isSchoolOccupation(next.occupation)
      ) {
        next.schoolName = "";
      }

      return { ...data, identification: next };
    }

    case "vitals":
      return {
        ...data,
        vitals: {
          ...data.vitals,
          ...action.patch,
        },
      };

    case "background": {
      const next = {
        ...data.background,
        ...action.patch,
      };

      if (next.contactKnownCase !== "yes") {
        next.contactDetails = "";
        next.contacts = [createEmptyDiphtheriaContact()];
        next.householdSize = "";
        next.caregiversTreated = null;
        next.travelHistory = null;

        next.similarIllnessInFamily = "no";
        next.similarIllnessDetails = "";

        next.healthcareVisit = "no";
        next.healthcareVisitDate = "";
        next.healthcareFacility = null;

        return { ...data, background: next };
      }

      // Question 4 depends on Question 2 (residence count) having an answer.
      if (next.householdSize.trim() === "") {
        next.similarIllnessInFamily = "no";
        next.similarIllnessDetails = "";
      }

      // A visible switch begins in the OFF position.
      next.similarIllnessInFamily ??= "no";
      next.healthcareVisit ??= "no";

      if (next.similarIllnessInFamily !== "yes") {
        next.similarIllnessDetails = "";
      }

      if (next.healthcareVisit !== "yes") {
        next.healthcareVisitDate = "";
        next.healthcareFacility = null;
      }

      return { ...data, background: next };
    }

    case "vaccination": {
      const next = {
        ...data.vaccination,
        ...action.patch,
      };

      if (!next.available) {
        next.source = null;
        next.doses = null;
        next.lastVaccinationDate = "";
      }

      if (next.doses === 0) {
        next.lastVaccinationDate = "";
      }

      return { ...data, vaccination: next };
    }

    case "clinical": {
      const next = { ...data.clinical, ...action.patch };
      if (!next.hospitalVisitAvailable) {
        next.hospital = null;
        next.visitDate = "";
        next.admissionDate = "";
        next.hospitalRecordNumber = "";
      }
      return { ...data, clinical: next };
    }

    case "treatment": {
      const next = {
        ...data.treatment,
        ...action.patch,
      };

      if (action.patch.dat) {
        next.dat = normalizeDATInformation({
          ...(data.treatment.dat ?? createInitialDATInformation()),
          ...action.patch.dat,
        });
      }

      if (next.antibioticsAdministered !== "yes") {
        next.antibioticRows = [createEmptyAntibioticRow()];
      } else if (next.antibioticRows.length === 0) {
        next.antibioticRows = [createEmptyAntibioticRow()];
      }

      return { ...data, treatment: next };
    }
  }
}

function DiphtheriaFormProvider({
  children,
  value,
  defaultValue,
  onChange,
  readOnly = false,
  validationRules = [],
  implementedSections = [],
}: DiphtheriaFormProviderProps) {
  const [internalData, setInternalData] = useState<DiphtheriaFormData>(
    () => defaultValue ?? createInitialDiphtheriaData(),
  );

  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const [submitAttempted, setSubmitAttempted] = useState(false);

  const data = value ?? internalData;

  const errors = useMemo(
    () => runValidation(data, validationRules),
    [data, validationRules],
  );

  const latest = useRef({
    data,
    onChange,
    readOnly,
    controlled: value !== undefined,
    rules: validationRules,
    implementedSections,
  });

  latest.current = {
    data,
    onChange,
    readOnly,
    controlled: value !== undefined,
    rules: validationRules,
    implementedSections,
  };

  const mutate = useCallback(
    (apply: (previous: DiphtheriaFormData) => DiphtheriaFormData) => {
      const current = latest.current;

      if (current.readOnly) return;

      const next = apply(current.data);

      if (next === current.data) return;

      latest.current = {
        ...current,
        data: next,
      };

      if (!current.controlled) {
        setInternalData(next);
      }

      current.onChange?.(next);
    },
    [],
  );

  const update = useCallback(
    (action: FormAction) => {
      mutate((previous) => applyFormAction(previous, action));
    },
    [mutate],
  );

  const updateClinicalGroup = useCallback(
    (group: ClinicalGroupKey, patch: Partial<ClinicalSelection>) => {
      mutate((previous) => ({
        ...previous,
        clinical: {
          ...previous.clinical,
          [group]: {
            ...previous.clinical[group],
            ...patch,
          },
        },
      }));
    },
    [mutate],
  );

  const updateAntibioticRow = useCallback(
    (id: string, patch: Partial<Omit<AntibioticRow, "id">>) => {
      mutate((previous) => ({
        ...previous,
        treatment: {
          ...previous.treatment,
          antibioticRows: previous.treatment.antibioticRows.map((row) =>
            row.id === id ? { ...row, ...patch } : row,
          ),
        },
      }));
    },
    [mutate],
  );

  // NEW: Explicit Add Row action.
  const addAntibioticRow = useCallback(() => {
    mutate((previous) => {
      if (previous.treatment.antibioticsAdministered !== "yes") {
        return previous;
      }

      return {
        ...previous,
        treatment: {
          ...previous.treatment,
          antibioticRows: [
            ...previous.treatment.antibioticRows,
            createEmptyAntibioticRow(),
          ],
        },
      };
    });
  }, [mutate]);

  const removeAntibioticRow = useCallback(
    (id: string) => {
      mutate((previous) => {
        const rows = previous.treatment.antibioticRows.filter(
          (row) => row.id !== id,
        );

        return {
          ...previous,
          treatment: {
            ...previous.treatment,
            antibioticRows:
              rows.length > 0 ? rows : [createEmptyAntibioticRow()],
          },
        };
      });
    },
    [mutate],
  );

  const setTravelHistory = useCallback(
    (payload: unknown) => {
      mutate((previous) => {
        if (previous.background.contactKnownCase !== "yes") {
          return previous;
        }

        return {
          ...previous,
          background: {
            ...previous.background,
            travelHistory: payload,
          },
        };
      });
    },
    [mutate],
  );

  // Retained for compatibility. Touching does not
  // show error messages before Submit.
  const markTouched = useCallback((id: string) => {
    setTouched((previous) =>
      previous[id] ? previous : { ...previous, [id]: true },
    );
  }, []);

  const validateNow = useCallback((): ValidationResult => {
    const current = latest.current;

    const result = evaluateForm(
      current.data,
      current.rules,
      current.implementedSections,
    );

    setSubmitAttempted(true);

    if (!result.valid) {
      focusFirstInvalidField(result.errors);
    }

    return result;
  }, []);

  const fieldError = useCallback(
    (id: string): string | undefined =>
      submitAttempted ? errors[id] : undefined,
    [errors, submitAttempted],
  );

  const values = useMemo<FormValueContextType>(
    () => ({
      data,
      readOnly,
      errors,
      touched,
      submitAttempted,
      implementedSections,
      fieldError,
    }),
    [
      data,
      readOnly,
      errors,
      touched,
      submitAttempted,
      implementedSections,
      fieldError,
    ],
  );

  const actions = useMemo<FormActionsContextType>(
    () => ({
      update,
      updateClinicalGroup,
      updateAntibioticRow,
      addAntibioticRow,
      removeAntibioticRow,
      setTravelHistory,
      markTouched,
      validateNow,
    }),
    [
      update,
      updateClinicalGroup,
      updateAntibioticRow,
      addAntibioticRow,
      removeAntibioticRow,
      setTravelHistory,
      markTouched,
      validateNow,
    ],
  );

  return (
    <ActionsContext.Provider value={actions}>
      <ValueContext.Provider value={values}>{children}</ValueContext.Provider>
    </ActionsContext.Provider>
  );
}

function useDiphtheriaFormValues(): FormValueContextType {
  const context = useContext(ValueContext);

  if (!context) {
    throw new Error("useDiphtheriaFormValues requires DiphtheriaFormProvider.");
  }

  return context;
}

function useDiphtheriaFormActions(): FormActionsContextType {
  const context = useContext(ActionsContext);

  if (!context) {
    throw new Error(
      "useDiphtheriaFormActions requires DiphtheriaFormProvider.",
    );
  }

  return context;
}

function useDiphtheriaForm() {
  return {
    ...useDiphtheriaFormValues(),
    ...useDiphtheriaFormActions(),
  };
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/components/FormJsonPreview.tsx
// ----------------------------------------------------------------------------

function FormJsonPreview() {
  const { data } = useDiphtheriaFormValues();

  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">(
    "idle",
  );

  const json = useMemo(() => {
    try {
      return JSON.stringify(data, null, 2) ?? "{}";
    } catch {
      return '{"error": "Form state could not be serialized."}';
    }
  }, [data]);

  const copyJson = async () => {
    try {
      await navigator.clipboard.writeText(json);
      setCopyStatus("copied");
    } catch {
      setCopyStatus("failed");
    }
  };

  return (
    <Accordion
      defaultExpanded
      disableGutters
      variant="outlined"
      sx={{
        mt: 2,
        border: "1px solid #DCE6F3",
        borderRadius: "9px !important",
        boxShadow: "none",
        overflow: "hidden",
        "&::before": { display: "none" },
      }}
    >
      <AccordionSummary
        expandIcon={<ExpandMoreIcon />}
        sx={{
          bgcolor: "#F6F9FE",
          px: 2,
          minHeight: 52,
        }}
      >
        <Stack
          direction="row"
          spacing={1}
          sx={{
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <Typography
            component="h2"
            sx={{
              fontSize: "0.9rem",
              fontWeight: 700,
              color: "#0A2850",
            }}
          >
            Form JSON Preview
          </Typography>

          <Chip
            label="Frontend only"
            size="small"
            color="primary"
            variant="outlined"
          />
        </Stack>
      </AccordionSummary>

      <AccordionDetails sx={{ p: { xs: 1.5, sm: 2 } }}>
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 1,
            mb: 1.5,
          }}
        >
          <Typography
            variant="body2"
            sx={{
              color: "#64748B",
              fontSize: "0.76rem",
            }}
          >
            Live form values from React Context
          </Typography>

          <Button
            variant="outlined"
            size="small"
            startIcon={<ContentCopyOutlinedIcon />}
            onClick={() => void copyJson()}
            sx={{ textTransform: "none" }}
          >
            Copy JSON
          </Button>
        </Stack>

        {copyStatus !== "idle" && (
          <Typography
            role="status"
            sx={{
              mb: 1,
              fontSize: "0.75rem",
              color: copyStatus === "copied" ? "success.main" : "error.main",
            }}
          >
            {copyStatus === "copied"
              ? "JSON copied to clipboard."
              : "Clipboard unavailable. Select and copy the JSON manually."}
          </Typography>
        )}

        <Box
          component="pre"
          aria-label="Current Diphtheria form JSON"
          sx={{
            m: 0,
            p: { xs: 1.5, sm: 2 },
            bgcolor: "#F7F9FC",
            border: "1px solid #E2EAF5",
            borderRadius: "7px",
            color: "#1E3A5F",
            fontFamily: "monospace",
            fontSize: "0.76rem",
            lineHeight: 1.65,
            whiteSpace: "pre-wrap",
            overflowWrap: "anywhere",
            overflowX: "auto",
            maxHeight: 560,
            overflowY: "auto",
          }}
        >
          {json}
        </Box>

        <Typography
          variant="caption"
          sx={{
            display: "block",
            mt: 1.5,
            color: "#718096",
          }}
        >
          Development preview only. Data is not submitted, uploaded, or saved to
          a backend. Disable this preview in the production NDSS application.
        </Typography>
      </AccordionDetails>
    </Accordion>
  );
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/validation/travel.integration.validation.ts
// ----------------------------------------------------------------------------

const TRAVEL_HISTORY_FIELD_ID = "background-travelHistory";

type TravelHistoryValidator = (value: unknown) => string | null;

interface TravelIntegrationOptions {
  hasRenderer: boolean;
  validator?: TravelHistoryValidator;
}

function createTravelHistoryValidationRule({
  hasRenderer,
  validator,
}: TravelIntegrationOptions): ValidationRule {
  return {
    id: TRAVEL_HISTORY_FIELD_ID,

    when: ({ background }) => background.contactKnownCase === "yes",

    validate: ({ background }) => {
      if (!hasRenderer || !validator) {
        return null;
      }

      try {
        return validator(background.travelHistory);
      } catch {
        return "Travel History could not be validated.";
      }
    },
  };
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/components/FormSubmit.tsx
// ----------------------------------------------------------------------------

type DiphtheriaSubmitHandler = (
  data: DiphtheriaFormData,
) => string | void | Promise<string | void>;

interface FormSubmitProps {
  validationRules: readonly ValidationRule[];
  onSubmit?: DiphtheriaSubmitHandler;
}

interface SubmissionFailure {
  data: DiphtheriaFormData;
  message: string;
}

function FormSubmit({ validationRules, onSubmit }: FormSubmitProps) {
  const { data, readOnly, implementedSections, submitAttempted, validateNow } =
    useDiphtheriaForm();

  const [submitting, setSubmitting] = useState(false);
  const [backendSuccessMessage, setBackendSuccessMessage] = useState<
    string | null
  >(null);
  const [validatedSnapshot, setValidatedSnapshot] =
    useState<DiphtheriaFormData | null>(null);
  const [callbackFailure, setCallbackFailure] =
    useState<SubmissionFailure | null>(null);

  const busyRef = useRef(false);

  const result = useMemo(
    () => evaluateForm(data, validationRules, implementedSections),
    [data, validationRules, implementedSections],
  );

  const errorCount = Object.keys(result.errors).length;
  const isFormValid = result.valid;

  const showErrors = submitAttempted && !isFormValid;

  const activeFailure =
    callbackFailure?.data === data ? callbackFailure.message : null;

  const showSuccess =
    validatedSnapshot === data && isFormValid && !activeFailure;

  const travelError = result.errors[TRAVEL_HISTORY_FIELD_ID];

  const incompleteSectionNames = result.incompleteSections.map(
    (id) =>
      SECTION_DEFINITIONS.find((section) => section.id === id)?.title ?? id,
  );

  const handleSubmit = async (): Promise<void> => {
    if (readOnly || busyRef.current) return;

    setValidatedSnapshot(null);
    setCallbackFailure(null);
    setBackendSuccessMessage(null);

    const validation = validateNow();

    if (!validation.valid) {
      return;
    }

    const submittedData = data;

    busyRef.current = true;
    setSubmitting(true);

    try {
      const message = onSubmit ? await onSubmit(submittedData) : undefined;

      setBackendSuccessMessage(typeof message === "string" ? message : null);

      setValidatedSnapshot(submittedData);

      setValidatedSnapshot(submittedData);
    } catch (error) {
      setCallbackFailure({
        data: submittedData,
        message:
          error instanceof DiphtheriaApiError
            ? error.message
            : "The submission callback could not complete.",
      });
    } finally {
      busyRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <Box
      component="section"
      aria-label="Form validation and submission"
      sx={{
        width: "100%",
        minWidth: 0,
        pt: 1,
      }}
    >
      <Stack spacing={1.5}>
        {showErrors && (
          <Alert
            severity="error"
            variant="outlined"
            sx={{
              borderRadius: "8px",
              alignItems: "flex-start",
              "& .MuiAlert-message": {
                minWidth: 0,
                overflowWrap: "anywhere",
              },
            }}
          >
            <Typography
              sx={{
                fontSize: "0.8rem",
                fontWeight: 600,
              }}
            >
              Please correct the form before submitting.
            </Typography>

            {errorCount > 0 && (
              <Typography variant="body2" sx={{ mt: 0.35 }}>
                {errorCount}{" "}
                {errorCount === 1 ? "field requires" : "fields require"}{" "}
                attention.
              </Typography>
            )}

            {travelError && (
              <Typography variant="body2" sx={{ mt: 0.5 }}>
                Travel History: {travelError}
              </Typography>
            )}

            {incompleteSectionNames.length > 0 && (
              <Typography variant="body2" sx={{ mt: 0.5 }}>
                Incomplete sections: {incompleteSectionNames.join(", ")}.
              </Typography>
            )}
          </Alert>
        )}

        {activeFailure && (
          <Alert
            severity="error"
            variant="outlined"
            sx={{ borderRadius: "8px" }}
          >
            {activeFailure}
          </Alert>
        )}

        {showSuccess && (
          <Alert
            severity="success"
            variant="outlined"
            sx={{ borderRadius: "8px" }}
          >
            {onSubmit
              ? (backendSuccessMessage ??
                "Validation passed. Form data was handed to the configured callback.")
              : "Validation passed. Form data is ready for NDSS integration. No backend request was made."}
          </Alert>
        )}

        <Box
          sx={{
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 1.5,
          }}
        >
          {readOnly && (
            <Typography variant="caption" sx={{ color: "text.secondary" }}>
              Form is read-only.
            </Typography>
          )}

          <Button
            type="button"
            variant="contained"
            size="medium"
            loading={submitting}
            disabled={readOnly || submitting}
            onClick={() => {
              void handleSubmit();
            }}
            sx={{
              minWidth: 155,
              minHeight: 42,
              marginTop: 0.5,
              marginBottom: 2.5,
              px: 3,
              py: 1.1,
              borderRadius: "7px",
              textTransform: "none",
              fontSize: "0.84rem",
              fontWeight: 600,
              boxShadow: "none",
              bgcolor: isFormValid ? "#16803D" : "#0B63C7",
              color: "#FFFFFF",
              "&:hover": {
                bgcolor: isFormValid ? "#116B32" : "#0953A8",
                boxShadow: "none",
              },
            }}
          >
            Submit Form
          </Button>
        </Box>
      </Stack>
    </Box>
  );
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/components/SectionHeader.tsx
// ----------------------------------------------------------------------------

interface SectionHeaderProps {
  id: string;
  title: string;
  number?: string | null;
  rightContent?: ReactNode;
  children?: ReactNode;
}

// Centralized icons for each section.
const SECTION_ICONS = {
  identification: BadgeOutlinedIcon,
  vitals: MonitorHeartOutlinedIcon,
  background: InfoOutlinedIcon,
  vaccination: VaccinesOutlinedIcon,
  clinical: MedicalServicesOutlinedIcon,
  treatment: MedicationOutlinedIcon,
} as const;

function SectionHeader({
  id,
  title,
  rightContent,
  children,
}: SectionHeaderProps) {
  const SectionIcon =
    SECTION_ICONS[id as keyof typeof SECTION_ICONS] ?? InfoOutlinedIcon;

  return (
    <Paper
      component="section"
      aria-labelledby={`${id}-heading`}
      variant="outlined"
      sx={{
        minWidth: 0,
        overflow: "hidden",
        borderColor: "#DCE6F3",
        borderRadius: "9px",
        boxShadow: "none",
      }}
    >
      <Box
        sx={{
          display: "flex",
          flexDirection: {
            xs: "column",
            md: "row",
          },
          alignItems: {
            xs: "stretch",
            md: id === "clinical" ? "flex-start" : "center",
          },
          justifyContent: id === "clinical" ? "flex-start" : "space-between",
          columnGap: id === "clinical" ? 5 : 2.5,
          minHeight: 48,
          px: { xs: 1.5, sm: 2 },
          pt: id === "clinical" ? 0.75 : 1.25,
          pb: id === "clinical" ? 1 : 1.25,
          bgcolor: "#F6F9FE",
        }}
      >
        {/* SECTION ICON + HEADING */}
        <Box
          sx={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            gap: 1.25,
            minWidth: 0,
            minHeight: {
              md: id === "clinical" ? 42 : undefined,
            },
          }}
        >
          {/* MUI ICON */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 32,
              height: 32,
              flexShrink: 0,
              borderRadius: "50%",
            }}
          >
            <SectionIcon sx={{ fontSize: 30, display: "block" }} />
          </Box>

          {/* SECTION HEADING */}
          <Typography
            id={`${id}-heading`}
            component="h2"
            sx={{
              m: 0,
              display: "flex",
              alignItems: "center",
              color: "#0A2850",
              fontSize: "1.2rem",
              fontWeight: 700,
              lineHeight: 1.5,
            }}
          >
            {title}
          </Typography>
        </Box>

        {/* RIGHT HEADER CONTENT */}
        {rightContent && (
          <Box
            sx={{
              minWidth: 0,
              display: "flex",
              alignItems: {
                xs: "center",
                md: id === "clinical" ? "flex-start" : "center",
              },
              justifyContent: "flex-start",
              flexShrink: { md: 0 },
            }}
          >
            {rightContent}
          </Box>
        )}
      </Box>

      {children}
    </Paper>
  );
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/constants/clinical.constants.ts
// ----------------------------------------------------------------------------

interface ClinicalGroupDefinition {
  key: ClinicalGroupKey;
  number: string;
  title: string;
  options: readonly string[];
}

const CLINICAL_GROUPS = [
  {
    key: "symptoms",
    number: "01",
    title: "Symptoms",
    options: [
      "Fever",
      "Sore throat",
      "Difficulty swallowing",
      "Difficulty breathing",
      "Nasal regurgitation",
      "Bloody nasal discharge",
      "Ear discharge",
      "Drooling of saliva",
      "Change in voice",
      "Swollen neck",
      "Skin ulcers",
    ],
  },
  {
    key: "signs",
    number: "02",
    title: "Signs",
    options: [
      "Pseudomembrane",
      "Gross cervical lymphadenopathy",
      "Chest indrawing",
      "Fast breathing rate",
      "Stridor",
      "Central cyanosis",
      "Fast heart rate",
      "Decreased capillary refill (>3 s)",
      "Weakness",
      "Lethargy",
      "Restlessness",
    ],
  },
  {
    key: "complications",
    number: "03",
    title: "Complications",
    options: [
      "Respiratory distress",
      "Shock",
      "Irregular heart rate",
      "Peripheral neuritis/neuropathy",
      "Kidney failure",
      "Cutaneous necrotic lesions",
    ],
  },
  {
    key: "comorbidConditions",
    number: "04",
    title: "Comorbid conditions",
    options: [
      "Malnutrition",
      "Measles",
      "Acute watery diarrhoea",
      "HIV suspected",
      "Tuberculosis suspected",
      "Jaundice",
      "Pregnancy",
    ],
  },
] as const satisfies readonly ClinicalGroupDefinition[];

const CLINICAL_FIELD_IDS = {
  onsetDate: "clinical-onsetDate",
  symptoms: "clinical-symptoms",
  signs: "clinical-signs",
  complications: "clinical-complications",
  comorbidConditions: "clinical-comorbidConditions",
  hospitalVisitAvailable: "clinical-hospitalVisitAvailable",
  hospital: "clinical-hospital",
  visitDate: "clinical-visitDate",
  admissionDate: "clinical-admissionDate",
  hospitalRecordNumber: "clinical-hospitalRecordNumber",
} as const satisfies Record<keyof ClinicalDetails, string>;

const CLINICAL_REQUIRED = REQUIRED_FIELDS.clinical;

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/fields/DateField.tsx
// ----------------------------------------------------------------------------

interface DateFieldProps extends DateConstraints {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  required?: boolean;
  readOnly?: boolean;
  hideLabel?: boolean;
  displayFormat?: "DD-MM-YYYY" | "DD/MM/YY";
}

function DateField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  required = false,
  readOnly = false,
  hideLabel = false,
  displayFormat = "DD-MM-YYYY",
  noFuture = false,
  minDate,
  maxDate,
}: DateFieldProps) {
  const pickerRef = useRef<HTMLInputElement>(null);

  // Validation errors are supplied by Context
  // only after Submit Form has been clicked.
  const message = error;

  const parseDate = displayFormat === "DD/MM/YY" ? datDateToIso : dmyToIso;
  const nativeValue = parseDate(value) ?? "";

  const min = minDate ? (parseDate(minDate) ?? undefined) : undefined;

  const explicitMax = maxDate ? (parseDate(maxDate) ?? undefined) : undefined;

  const today = todayIsoLocal();

  const max =
    noFuture && (!explicitMax || today < explicitMax) ? today : explicitMax;

  const openPicker = () => {
    const input = pickerRef.current;

    if (!input || readOnly) return;

    try {
      if (typeof input.showPicker === "function") {
        input.showPicker();
      } else {
        input.focus();
        input.click();
      }
    } catch {
      input.focus();
    }
  };

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      {!hideLabel && (
        <FieldLabel id={id} required={required}>
          {label}
        </FieldLabel>
      )}

      <Box sx={{ position: "relative" }}>
        <TextField
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          error={Boolean(message)}
          placeholder={displayFormat}
          size="small"
          fullWidth
          slotProps={{
            htmlInput: {
              inputMode: "numeric",
              maxLength: displayFormat === "DD/MM/YY" ? 8 : 10,
              readOnly,
              "aria-label": hideLabel ? label : undefined,
              "aria-describedby": `${id}-helper`,
            },
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    type="button"
                    size="small"
                    aria-label={`Open ${label} calendar`}
                    onClick={openPicker}
                    disabled={readOnly}
                    edge="end"
                  >
                    <CalendarMonthOutlinedIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
          sx={{
            "& .MuiOutlinedInput-root": {
              bgcolor: "#FFFFFF",
              borderRadius: "6px",
            },
          }}
        />

        <Box
          component="input"
          ref={pickerRef}
          type="date"
          aria-label={`${label} native calendar`}
          tabIndex={-1}
          value={nativeValue}
          min={displayFormat === "DD/MM/YY" ? (min ?? "2000-01-01") : min}
          max={max}
          disabled={readOnly}
          onChange={(event) => {
            onChange(
              displayFormat === "DD/MM/YY"
                ? isoToDatDate(event.target.value)
                : isoToDmy(event.target.value),
            );
            onBlur?.();
          }}
          sx={{
            position: "absolute",
            width: "1px",
            height: "1px",
            opacity: 0,
            pointerEvents: "none",
            right: 0,
            bottom: 0,
          }}
        />
      </Box>

      <FieldError id={id} message={message} />
    </Box>
  );
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/components/ClinicalOnsetHeaderField.tsx
// ----------------------------------------------------------------------------

function ClinicalOnsetHeaderField() {
  const { data, update, fieldError, markTouched, readOnly } =
    useDiphtheriaForm();

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: { xs: "column", md: "row" },
        alignItems: "flex-start",
        justifyContent: "flex-start",
        columnGap: 1.5,
        rowGap: 1,
        minWidth: 0,
      }}
    >
      {/* QUESTION TEXT */}
      <Typography
        component="label"
        htmlFor={CLINICAL_FIELD_IDS.onsetDate}
        sx={{
          display: "flex",
          alignItems: "center",
          height: { xs: "auto", md: 42 },
          minHeight: 42,
          m: 0,
          color: "#17365F",
          fontSize: "0.875rem",
          fontWeight: 600,
          lineHeight: 1.4,
          whiteSpace: { xs: "normal", md: "nowrap" },
          flexShrink: 0,
        }}
      >
        Date of onset of fever and sore throat
        {CLINICAL_REQUIRED.onsetDate && <RequiredMark />}
      </Typography>

      {/* DATE INPUT */}
      <Box
        sx={{
          width: { xs: "100%", md: 185 },
          minWidth: 0,
          flexShrink: 0,

          "& .MuiFormControl-root": {
            m: 0,
          },

          "& .MuiOutlinedInput-root": {
            minHeight: 42,
          },
        }}
      >
        <DateField
          id={CLINICAL_FIELD_IDS.onsetDate}
          label="Date of onset of fever and sore throat"
          hideLabel
          value={data.clinical.onsetDate}
          onChange={(onsetDate) =>
            update({
              section: "clinical",
              patch: { onsetDate },
            })
          }
          onBlur={() => markTouched(CLINICAL_FIELD_IDS.onsetDate)}
          error={fieldError(CLINICAL_FIELD_IDS.onsetDate)}
          readOnly={readOnly}
          required={CLINICAL_REQUIRED.onsetDate}
          noFuture
        />
      </Box>
    </Box>
  );
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/constants/background.constants.ts
// ----------------------------------------------------------------------------

type BackgroundFieldKey = Exclude<keyof BackgroundInformation, "travelHistory">;

const BACKGROUND_FIELD_IDS = {
  contactKnownCase: "background-contactKnownCase",
  contactDetails: "background-contactDetails",
  contacts: "background-contacts",
  householdSize: "background-householdSize",
  caregiversTreated: "background-caregiversTreated",
  similarIllnessInFamily: "background-similarIllnessInFamily",
  similarIllnessDetails: "background-similarIllnessDetails",
  healthcareVisit: "background-healthcareVisit",
  healthcareVisitDate: "background-healthcareVisitDate",
  healthcareFacility: "background-healthcareFacility",
} as const satisfies Record<BackgroundFieldKey, string>;

const BACKGROUND_REQUIRED = REQUIRED_FIELDS.background;

/** Development suggestions only; not an upper limit. */

const CAREGIVER_COUNT_OPTIONS: readonly string[] = ["0", "1", "2", "3", "3+"];

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/fields/ChoiceField.tsx
// ----------------------------------------------------------------------------

interface ChoiceProps<T extends string> {
  id: string;
  label: string;
  value: T | null;
  onChange: (value: T | null) => void;
  options: readonly Option<T>[];
  onBlur?: () => void;
  error?: string;
  readOnly?: boolean;
  required?: boolean;
  /** Place the question label and choices side by side when space allows. */
  inline?: boolean;
}

function ChoiceField<T extends string>({
  id,
  label,
  value,
  onChange,
  options,
  error,
  onBlur,
  readOnly = false,
  required = false,
  inline = false,
}: ChoiceProps<T>) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Box
        sx={
          inline
            ? {
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-start",
                flexWrap: "wrap",
                columnGap: 1.5,
                rowGap: 1,
              }
            : undefined
        }
      >
        <Box
          sx={
            inline
              ? {
                  flex: "0 1 auto",
                  minWidth: 0,
                  "& .MuiFormLabel-root": { mb: 0 },
                }
              : undefined
          }
        >
          <FieldLabel id={id} required={required}>
            {label}
          </FieldLabel>
        </Box>

        <ToggleButtonGroup
          id={id}
          size="small"
          exclusive
          value={value}
          onChange={(_, nextValue: string | null) => {
            // MUI returns null when the active button is clicked again.
            // Keep the selection until the user chooses another option.
            if (nextValue === null) return;

            const selected = options.find(
              (option) => option.value === nextValue,
            );
            if (selected) onChange(selected.value);
          }}
          onBlur={onBlur}
          disabled={readOnly}
          aria-label={label}
          sx={{
            flexWrap: "wrap",
            ...(inline ? { flexShrink: 0 } : {}),
            gap: 0.5,
            "& .MuiToggleButton-root": {
              border: "1px solid #D4E0EE !important",
              borderRadius: "5px !important",
              px: 1.4,
              py: 0.65,
              color: "#476181",
              fontSize: "0.8rem",
              fontWeight: 500,
              textTransform: "none",
              "&.Mui-selected": {
                bgcolor: "#EAF3FF",
                color: "#164CA4",
              },
              // Other options look subdued after a selection, but stay clickable.
              ...(value !== null && {
                "&:not(.Mui-selected)": {
                  bgcolor: "#F2F4F7",
                  color: "#8493A6",
                  "&:hover": {
                    bgcolor: "#E8EEF6",
                    color: "#476181",
                  },
                },
              }),
            },
          }}
        >
          {options.map((option) => (
            <ToggleButton key={option.value} value={option.value}>
              {option.label}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Box>

      <FieldError id={id} message={error} />
    </Box>
  );
}

function YesNoField(props: Omit<ChoiceProps<Exclude<YesNo, null>>, "options">) {
  return <ChoiceField {...props} options={YES_NO_OPTIONS} />;
}

function YesNoUnknownField(
  props: Omit<ChoiceProps<Exclude<YesNoUnknown, null>>, "options">,
) {
  return <ChoiceField {...props} options={YES_NO_UNKNOWN_OPTIONS} />;
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/fields/ToggleSwitch.tsx
// ----------------------------------------------------------------------------

interface ToggleSwitchProps {
  id?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel: string;
}

function ToggleSwitch({
  id,
  checked,
  onChange,
  disabled = false,
  ariaLabel,
}: ToggleSwitchProps) {
  return (
    <Switch
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
      disabled={disabled}
      slotProps={{
        input: {
          id,
          "aria-label": ariaLabel,
        },
      }}
      size="small"
      sx={{
        width: 46,
        height: 26,
        p: 0,
        "& .MuiSwitch-switchBase": {
          p: "3px",
          transitionDuration: "180ms",
          "&.Mui-checked": {
            transform: "translateX(20px)",
            color: "#ffffff",
            "& + .MuiSwitch-track": {
              backgroundColor: "#2563eb",
              opacity: 1,
            },
          },
        },
        "& .MuiSwitch-thumb": {
          width: 20,
          height: 20,
          boxShadow: "0 1px 2px rgba(15, 23, 42, 0.2)",
        },
        "& .MuiSwitch-track": {
          borderRadius: 13,
          backgroundColor: "#b6c3d3",
          opacity: 1,
        },
      }}
    />
  );
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/fields/FacilityAutocomplete.tsx
// ----------------------------------------------------------------------------

interface FacilityAutocompleteProps {
  id: string;
  label: string;
  value: FacilityOption | null;
  onChange: (value: FacilityOption | null) => void;
  options: readonly FacilityOption[];
  loading?: boolean;
  loadError?: string | null;
  onBlur?: () => void;
  error?: string;
  required?: boolean;
  readOnly?: boolean;
}

function FacilityAutocomplete({
  id,
  label,
  value,
  onChange,
  options,
  loading = false,
  loadError,
  onBlur,
  error,
  required = false,
  readOnly = false,
}: FacilityAutocompleteProps) {
  // Only show form-validation errors supplied by Context.
  const message = error;

  return (
    <Box sx={{ minWidth: 0, width: "100%" }}>
      <FieldLabel id={id} required={required}>
        {label}
      </FieldLabel>

      <Autocomplete<FacilityOption, false, false, false>
        options={options}
        value={value}
        loading={loading}
        readOnly={readOnly}
        onChange={(_, nextValue) => onChange(nextValue)}
        onBlur={onBlur}
        getOptionLabel={(option) => option.name}
        isOptionEqualToValue={(option, chosen) => option.id === chosen.id}
        loadingText="Loading facilities..."
        noOptionsText={
          loadError
            ? "Facilities are temporarily unavailable"
            : "No facilities found"
        }
        renderInput={(params) => (
          <TextField
            {...params}
            id={id}
            size="small"
            placeholder="Select healthcare facility"
            error={Boolean(message)}
            slotProps={{
              ...params.slotProps,
              htmlInput: {
                ...params.slotProps.htmlInput,
                "aria-describedby": `${id}-helper`,
              },
            }}
          />
        )}
        sx={{
          "& .MuiOutlinedInput-root": {
            bgcolor: "#FFFFFF",
            borderRadius: "6px",
          },
        }}
      />

      <FieldError id={id} message={message} />
    </Box>
  );
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/fields/SelectField.tsx
// ----------------------------------------------------------------------------

interface SelectFieldProps<T extends string | number> {
  id: string;
  label: string;
  value: T | null;
  onChange: (value: T | null) => void;
  options: readonly Option<T>[];
  onBlur?: () => void;
  placeholder?: string;
  error?: string;
  readOnly?: boolean;
  required?: boolean;
}

function SelectField<T extends string | number>({
  id,
  label,
  value,
  onChange,
  onBlur,
  options,
  error,
  readOnly = false,
  required = false,
  placeholder = "Select",
}: SelectFieldProps<T>) {
  return (
    <Box sx={{ minWidth: 0, width: "100%" }}>
      <FieldLabel id={id} required={required}>
        {label}
      </FieldLabel>

      <FormControl fullWidth size="small" error={Boolean(error)}>
        <Select<string>
          id={id}
          value={value === null ? "" : String(value)}
          displayEmpty
          disabled={readOnly}
          onBlur={onBlur}
          aria-describedby={`${id}-helper`}
          onChange={(event) => {
            const selected = options.find(
              (item) => String(item.value) === event.target.value,
            );

            onChange(selected?.value ?? null);
          }}
          renderValue={(current) => {
            if (current === "") {
              return (
                <Box component="span" sx={{ color: "#8C9DB1" }}>
                  {placeholder}
                </Box>
              );
            }

            return (
              options.find((item) => String(item.value) === current)?.label ??
              current
            );
          }}
          sx={{
            bgcolor: "#FFF",
            borderRadius: "6px",
          }}
        >
          {options.map((option) => (
            <MenuItem key={String(option.value)} value={String(option.value)}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <FieldError id={id} message={error} />
    </Box>
  );
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/fields/ValidatedField.tsx
// ----------------------------------------------------------------------------

interface ValidatedFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  error?: string;
  required?: boolean;
  readOnly?: boolean;
  multiline?: boolean;
  rows?: number;
  unit?: string;
  inputMode?: "text" | "numeric" | "decimal";
  inputType?: "text" | "number";
  min?: number;
  step?: number | "any";
}

function ValidatedField({
  id,
  label,
  value,
  onChange,
  onBlur,
  placeholder,
  error,
  required = false,
  readOnly = false,
  multiline = false,
  rows,
  unit,
  inputMode = "text",
  inputType = "text",
  min,
  step,
}: ValidatedFieldProps) {
  return (
    <Box sx={{ minWidth: 0, width: "100%" }}>
      <FieldLabel id={id} required={required}>
        {label}
      </FieldLabel>

      <TextField
        id={id}
        fullWidth
        size="small"
        type={inputType}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        error={Boolean(error)}
        multiline={multiline}
        rows={rows}
        slotProps={{
          htmlInput: {
            readOnly,
            inputMode,
            min,
            step,
            "aria-describedby": `${id}-helper`,
          },
          input: unit
            ? {
                endAdornment: (
                  <InputAdornment position="end">{unit}</InputAdornment>
                ),
              }
            : undefined,
        }}
        sx={{
          "& .MuiOutlinedInput-root": {
            bgcolor: "#FFF",
            borderRadius: "6px",
          },
          "& .MuiInputBase-input": {
            fontSize: CIF_FONT_SIZES.input,
          },
          "& .MuiInputBase-input::placeholder": {
            fontSize: CIF_FONT_SIZES.input,
            opacity: 0.7,
          },
        }}
      />

      <FieldError id={id} message={error} />
    </Box>
  );
}

function NumberField(
  props: Omit<
    ValidatedFieldProps,
    "inputMode" | "inputType" | "multiline" | "rows" | "min" | "step"
  > & {
    decimal?: boolean;
  },
) {
  const { decimal = false, ...rest } = props;

  return (
    <ValidatedField
      {...rest}
      inputType="number"
      inputMode={decimal ? "decimal" : "numeric"}
      min={0}
      step={decimal ? "any" : 1}
    />
  );
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/fields/ContactDetailsRows.tsx
// ----------------------------------------------------------------------------

/** Contact details are optional. Only filled-in age values are checked for validity. */
function ContactDetailsRows() {
  const { data, update, readOnly, markTouched, fieldError } =
    useDiphtheriaForm();
  const contacts = data.background.contacts ?? [];

  const setContacts = (next: DiphtheriaContact[]) =>
    update({ section: "background", patch: { contacts: next } });

  const updateContact = (
    id: string,
    patch: Partial<Omit<DiphtheriaContact, "id">>,
  ) =>
    setContacts(
      contacts.map((row) => (row.id === id ? { ...row, ...patch } : row)),
    );

  const fields = [
    { key: "name", label: "Name", placeholder: "Contact name" },
    { key: "age", label: "Age", placeholder: "Age in years" },
    { key: "address", label: "Address", placeholder: "Contact address" },
    {
      key: "contactNumber",
      label: "Contact number",
      placeholder: "Contact number",
    },
  ] as const;

  return (
    <Box sx={{ mb: 2, minWidth: 0 }}>
      <FieldLabel id="background-contacts">Contact details</FieldLabel>
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
        {contacts.map((row, index) => (
          <Box
            key={row.id}
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "minmax(0, 1fr)",
                sm: "repeat(2, minmax(0, 1fr))",
                lg: "minmax(0, 1.2fr) minmax(90px, 0.55fr) minmax(0, 2fr) minmax(125px, 0.9fr)",
              },
              gap: 1.5,
              alignItems: "start",
              p: { xs: 1.25, sm: 1.5 },
              border: "1px solid #D6E4F5",
              borderRadius: "8px",
              bgcolor: "#FBFDFF",
              minWidth: 0,
            }}
          >
            {fields.map(({ key, label, placeholder }) => {
              const id = `background-contact-${row.id}-${key}`;
              return (
                <Box key={key} sx={{ minWidth: 0 }}>
                  <ValidatedField
                    id={id}
                    label={label}
                    placeholder={placeholder}
                    value={row[key]}
                    inputMode={
                      key === "age"
                        ? "numeric"
                        : key === "contactNumber"
                          ? "text"
                          : "text"
                    }
                    onChange={(value) =>
                      updateContact(row.id, { [key]: value })
                    }
                    onBlur={() => markTouched(id)}
                    error={fieldError(id)}
                    readOnly={readOnly}
                  />
                </Box>
              );
            })}
            {contacts.length > 1 && (
              <Box
                sx={{
                  gridColumn: "1 / -1",
                  display: "flex",
                  justifyContent: "flex-end",
                }}
              >
                <Tooltip title={`Remove contact ${index + 1}`}>
                  <span>
                    <IconButton
                      size="small"
                      color="error"
                      disabled={readOnly}
                      aria-label={`Remove contact ${index + 1}`}
                      onClick={() =>
                        setContacts(
                          contacts.filter((item) => item.id !== row.id),
                        )
                      }
                    >
                      <DeleteOutlinedIcon fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
              </Box>
            )}
          </Box>
        ))}
      </Box>
      <Box sx={{ display: "flex", justifyContent: "flex-start", mt: 1.25 }}>
        <Button
          type="button"
          size="small"
          variant="outlined"
          disabled={readOnly}
          onClick={() =>
            setContacts([...contacts, createEmptyDiphtheriaContact()])
          }
          sx={{
            textTransform: "none",
            fontSize: "0.8125rem",
            fontWeight: 600,
            borderRadius: "6px",
            color: "#1755C9",
            borderColor: "#2563EB",
          }}
        >
          + Add Contact
        </Button>
      </Box>
    </Box>
  );
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/sections/BackgroundInformationSection.tsx
// ----------------------------------------------------------------------------

interface TravelHistoryBridge {
  value: unknown;
  onChange: (value: unknown) => void;
  readOnly: boolean;
}

type TravelHistoryRenderer = (bridge: TravelHistoryBridge) => ReactNode;

interface BackgroundInformationSection_Props {
  facilityOptions?: readonly FacilityOption[];
  facilityLoading?: boolean;
  facilityLoadError?: string | null;
  renderTravelHistory?: TravelHistoryRenderer;
}

const countOptions = CAREGIVER_COUNT_OPTIONS.map((value) => ({
  value,
  label: value,
}));

const questionSx = {
  color: "#17365F",
  fontSize: "0.9375rem",
  fontWeight: 600,
  lineHeight: 1.5,
} as const;

const cardSx = {
  p: { xs: 1.5, sm: 2 },
  borderColor: "#D4E2EF",
  borderRadius: "9px",
  bgcolor: "#F5F9FE",
  boxShadow: "none",
  minWidth: 0,
} as const;

/** Match the numbered question layout used by DATAntitoxinSection. */
const design = {
  ink: "#17365F",
  border: "#D4E2EF",
  divider: "#E3ECF6",
  surface: "#FFFFFF",
} as const;

const BackgroundInformationSection_rowPaddingSx = {
  px: { xs: 2, sm: 2.5 },
  py: 2.25,
} as const;

interface BackgroundInformationSection_QuestionProps {
  number: number;
  variant?: "choice" | "stacked";
  compact?: boolean;
  children: ReactNode;
}

function BackgroundInformationSection_Question({
  number,
  variant = "stacked",
  compact = false,
  children,
}: BackgroundInformationSection_QuestionProps) {
  return (
    <Box
      sx={{
        ...(compact ? {} : BackgroundInformationSection_rowPaddingSx),
        display: "flex",
        alignItems: "flex-start",
        gap: 0.5,
        minWidth: 0,
      }}
    >
      <Typography
        component="span"
        aria-hidden
        sx={{
          flexShrink: 0,
          width: "auto",
          mt: variant === "choice" ? "6px" : 0,
          color: design.ink,
          fontSize: "0.875rem",
          fontWeight: 600,
          lineHeight: 1.45,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {number}.
      </Typography>
      <Box sx={{ flex: 1, minWidth: 0 }}>{children}</Box>
    </Box>
  );
}

interface ToggleCardProps {
  id: string;
  title: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled: boolean;
  children?: ReactNode;
}

function ToggleCard({
  id,
  title,
  checked,
  onChange,
  disabled,
  children,
}: ToggleCardProps) {
  return (
    <Paper variant="outlined" sx={cardSx}>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1.5,
          minHeight: 36,
          pb: checked ? 1.25 : 0,
          borderBottom: checked ? "1px solid #D6E3F0" : "none",
        }}
      >
        <Typography sx={questionSx}>{title}</Typography>

        <Box sx={{ flexShrink: 0 }}>
          <ToggleSwitch
            id={id}
            checked={checked}
            onChange={onChange}
            disabled={disabled}
            ariaLabel={title}
          />
        </Box>
      </Box>

      <Collapse in={checked} unmountOnExit>
        <Box sx={{ mt: 2, minWidth: 0 }}>{children}</Box>
      </Collapse>
    </Paper>
  );
}

function BackgroundInformationSection({
  facilityOptions = [],
  facilityLoading = false,
  facilityLoadError = null,
  renderTravelHistory,
}: BackgroundInformationSection_Props) {
  const { data, update, fieldError, markTouched, setTravelHistory, readOnly } =
    useDiphtheriaForm();

  const background = data.background;

  const contactIsYes = background.contactKnownCase === "yes";

  const similarIllnessOn = background.similarIllnessInFamily === "yes";

  const healthcareVisitOn = background.healthcareVisit === "yes";

  const hasResidenceAnswer = background.householdSize.trim() !== "";

  return (
    <Box sx={{ p: { xs: 1.5, sm: 2 }, minWidth: 0 }}>
      <Paper
        component="section"
        aria-label="Background Information questions"
        variant="outlined"
        sx={{
          minWidth: 0,
          overflow: "hidden",
          borderColor: design.border,
          borderRadius: "10px",
          bgcolor: design.surface,
          boxShadow: "none",
        }}
      >
        {/* Q1 uses the same classic number-and-choice alignment as DAT. */}
        <BackgroundInformationSection_Question number={1} variant="choice">
          <YesNoUnknownField
            id={BACKGROUND_FIELD_IDS.contactKnownCase}
            label="Contact with known case of Diphtheria / similar illness within 10 days prior to illness"
            value={background.contactKnownCase}
            onChange={(contactKnownCase) =>
              update({
                section: "background",
                patch: { contactKnownCase },
              })
            }
            onBlur={() => markTouched(BACKGROUND_FIELD_IDS.contactKnownCase)}
            error={fieldError(BACKGROUND_FIELD_IDS.contactKnownCase)}
            required={BACKGROUND_REQUIRED.contactKnownCase}
            inline
            readOnly={readOnly}
          />
        </BackgroundInformationSection_Question>

        {/* Keep existing dependent questions gated by Q1 = Yes. */}
        <Collapse in={contactIsYes} unmountOnExit>
          <Box sx={{ borderTop: `1px solid ${design.divider}` }}>
            <Stack divider={<Divider sx={{ borderColor: design.divider }} />}>
              {/* Contact rows and external Travel History are Q1 follow-ups. */}
              <Box sx={BackgroundInformationSection_rowPaddingSx}>
                <Box
                  sx={{
                    pl: 2,
                    minWidth: 0,
                    borderLeft: `2px solid ${design.border}`,
                  }}
                >
                  <ContactDetailsRows />
                </Box>
              </Box>
              {/* EXTERNAL TRAVEL HISTORY */}
              <Box
                component="section"
                aria-label="Travel History"
                sx={{
                  mt: 1.5,
                  mb: 1.5,
                  ml: 1.5,
                  maxWidth: { xs: "100%", lg: "72%" },
                  border: "1px solid #D6E4F5",
                  borderRadius: "8px",
                  overflow: "hidden",
                  minWidth: 0,
                }}
              >
                <Box
                  sx={{
                    px: 2,
                    py: 1.3,
                    borderBottom: "1px solid #D6E4F5",
                    bgcolor: "#FBFDFF",
                  }}
                >
                  <Typography
                    component="h3"
                    sx={{
                      fontWeight: 700,
                      fontSize: "0.9rem",
                      color: "#13345E",
                    }}
                  >
                    Travel History
                  </Typography>
                </Box>

                <Box
                  sx={{
                    p: { xs: 1.5, sm: 2 },
                    minWidth: 0,
                  }}
                >
                  {renderTravelHistory ? (
                    renderTravelHistory({
                      value: background.travelHistory,
                      onChange: setTravelHistory,
                      readOnly,
                    })
                  ) : (
                    <Typography
                      variant="body2"
                      sx={{
                        color: "#718096",
                        fontSize: "0.78rem",
                      }}
                    >
                      External Travel History module will be integrated here. No
                      travel-history fields are implemented in this form.
                    </Typography>
                  )}
                </Box>
              </Box>

              {/* Q2 and Q3 retain the existing responsive two-column arrangement. */}
              <Box sx={BackgroundInformationSection_rowPaddingSx}>
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "minmax(0, 1fr)",
                      sm: "repeat(2, minmax(0, 1fr))",
                    },
                    gap: 2,
                  }}
                >
                  <BackgroundInformationSection_Question number={2} compact>
                    <FieldLabel
                      id={BACKGROUND_FIELD_IDS.householdSize}
                      required={BACKGROUND_REQUIRED.householdSize}
                    >
                      Number of persons living in the residence
                    </FieldLabel>

                    <TextField
                      id={BACKGROUND_FIELD_IDS.householdSize}
                      size="small"
                      fullWidth
                      type="number"
                      value={background.householdSize}
                      onChange={(event) =>
                        update({
                          section: "background",
                          patch: {
                            householdSize: event.target.value,
                          },
                        })
                      }
                      onBlur={() =>
                        markTouched(BACKGROUND_FIELD_IDS.householdSize)
                      }
                      error={Boolean(
                        fieldError(BACKGROUND_FIELD_IDS.householdSize),
                      )}
                      slotProps={{
                        htmlInput: {
                          min: 0,
                          step: 1,
                          readOnly,
                          "aria-describedby": `${BACKGROUND_FIELD_IDS.householdSize}-helper`,
                        },
                      }}
                    />

                    <FieldError
                      id={BACKGROUND_FIELD_IDS.householdSize}
                      message={fieldError(BACKGROUND_FIELD_IDS.householdSize)}
                    />
                  </BackgroundInformationSection_Question>

                  <BackgroundInformationSection_Question number={3} compact>
                    <SelectField
                      id={BACKGROUND_FIELD_IDS.caregiversTreated}
                      label="Number of accompanying care givers treated with antibiotics?"
                      value={background.caregiversTreated}
                      options={countOptions}
                      onChange={(caregiversTreated) =>
                        update({
                          section: "background",
                          patch: { caregiversTreated },
                        })
                      }
                      onBlur={() =>
                        markTouched(BACKGROUND_FIELD_IDS.caregiversTreated)
                      }
                      error={fieldError(BACKGROUND_FIELD_IDS.caregiversTreated)}
                      readOnly={readOnly}
                      required={BACKGROUND_REQUIRED.caregiversTreated}
                    />
                  </BackgroundInformationSection_Question>
                </Box>
              </Box>

              {/* Q4 and Q5 retain their blue toggle cards and dependent fields. */}
              <Box sx={BackgroundInformationSection_rowPaddingSx}>
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: {
                      xs: "minmax(0, 1fr)",
                      md: "repeat(2, minmax(0, 1fr))",
                    },
                    alignItems: "start",
                    gap: 2,
                  }}
                >
                  {hasResidenceAnswer && (
                    <ToggleCard
                      id={BACKGROUND_FIELD_IDS.similarIllnessInFamily}
                      title="4. Other people with similar illness in the family?"
                      checked={similarIllnessOn}
                      disabled={readOnly}
                      onChange={(checked) =>
                        update({
                          section: "background",
                          patch: {
                            similarIllnessInFamily: checked ? "yes" : "no",
                          },
                        })
                      }
                    >
                      <FieldLabel
                        id={BACKGROUND_FIELD_IDS.similarIllnessDetails}
                        required={BACKGROUND_REQUIRED.similarIllnessDetails}
                      >
                        Details of similar illness
                      </FieldLabel>

                      <TextField
                        id={BACKGROUND_FIELD_IDS.similarIllnessDetails}
                        value={background.similarIllnessDetails}
                        onChange={(event) =>
                          update({
                            section: "background",
                            patch: {
                              similarIllnessDetails: event.target.value,
                            },
                          })
                        }
                        onBlur={() =>
                          markTouched(
                            BACKGROUND_FIELD_IDS.similarIllnessDetails,
                          )
                        }
                        fullWidth
                        multiline
                        minRows={2}
                        size="small"
                        placeholder="Specify details"
                        error={Boolean(
                          fieldError(
                            BACKGROUND_FIELD_IDS.similarIllnessDetails,
                          ),
                        )}
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            bgcolor: "#FFFFFF",
                          },
                        }}
                        slotProps={{
                          htmlInput: {
                            readOnly,
                            "aria-describedby": `${BACKGROUND_FIELD_IDS.similarIllnessDetails}-helper`,
                          },
                        }}
                      />

                      <FieldError
                        id={BACKGROUND_FIELD_IDS.similarIllnessDetails}
                        message={fieldError(
                          BACKGROUND_FIELD_IDS.similarIllnessDetails,
                        )}
                      />
                    </ToggleCard>
                  )}

                  <ToggleCard
                    id={BACKGROUND_FIELD_IDS.healthcareVisit}
                    title="5. Attended health care facility in last 10 days?"
                    checked={healthcareVisitOn}
                    disabled={readOnly}
                    onChange={(checked) =>
                      update({
                        section: "background",
                        patch: {
                          healthcareVisit: checked ? "yes" : "no",
                        },
                      })
                    }
                  >
                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns: "minmax(0, 1fr)",
                        gap: 1.5,
                      }}
                    >
                      <DateField
                        id={BACKGROUND_FIELD_IDS.healthcareVisitDate}
                        label="Date of visit"
                        value={background.healthcareVisitDate}
                        onChange={(healthcareVisitDate) =>
                          update({
                            section: "background",
                            patch: { healthcareVisitDate },
                          })
                        }
                        onBlur={() =>
                          markTouched(BACKGROUND_FIELD_IDS.healthcareVisitDate)
                        }
                        error={fieldError(
                          BACKGROUND_FIELD_IDS.healthcareVisitDate,
                        )}
                        readOnly={readOnly}
                        required={BACKGROUND_REQUIRED.healthcareVisitDate}
                        noFuture
                      />

                      <FacilityAutocomplete
                        id={BACKGROUND_FIELD_IDS.healthcareFacility}
                        label="Healthcare facility"
                        value={background.healthcareFacility}
                        onChange={(healthcareFacility) =>
                          update({
                            section: "background",
                            patch: { healthcareFacility },
                          })
                        }
                        options={facilityOptions}
                        loading={facilityLoading}
                        loadError={facilityLoadError}
                        onBlur={() =>
                          markTouched(BACKGROUND_FIELD_IDS.healthcareFacility)
                        }
                        error={fieldError(
                          BACKGROUND_FIELD_IDS.healthcareFacility,
                        )}
                        readOnly={readOnly}
                        required={BACKGROUND_REQUIRED.healthcareFacility}
                      />
                    </Box>
                  </ToggleCard>
                </Box>
              </Box>
            </Stack>
          </Box>
        </Collapse>
      </Paper>
    </Box>
  );
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/sections/CaseIdentificationSection.tsx
// ----------------------------------------------------------------------------

interface CaseIdentificationSection_Props {
  dateOfBirth?: string | null;
  sex?: string | null;
}

const CaseIdentificationSection_fieldSx = {
  minWidth: 0,
  width: "100%",
  "& .MuiOutlinedInput-root": {
    minHeight: 42,
    bgcolor: "#FFFFFF",
    borderRadius: "6px",
  },
  "& .MuiInputBase-input": {
    fontSize: "0.875rem",
  },
} as const;

const occupations = [
  ...new Set([...OCCUPATION_SUGGESTIONS, "Teacher", "Student"]),
];

function CaseIdentificationSection({
  dateOfBirth,
  sex,
}: CaseIdentificationSection_Props) {
  const { data, update, fieldError, markTouched, readOnly } =
    useDiphtheriaForm();

  const identification = data.identification;

  const showSchool = isSchoolOccupation(identification.occupation);

  const showAdultFields = showAdultPregnancyFields(dateOfBirth, sex);

  // Clear fields that stop being applicable when
  // the common-form demographic information changes.
  // Do not erase prefilled values while DOB is unavailable.
  useEffect(() => {
    if (
      dateOfBirth &&
      !showAdultFields &&
      (identification.pregnancyStatus || identification.motherName)
    ) {
      update({
        section: "identification",
        patch: {
          pregnancyStatus: null,
          motherName: "",
        },
      });
    }
  }, [
    dateOfBirth,
    showAdultFields,
    identification.pregnancyStatus,
    identification.motherName,
    update,
  ]);

  const updateText = (key: "motherName" | "schoolName", value: string) => {
    update({
      section: "identification",
      patch: { [key]: value },
    });
  };

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "minmax(0, 1fr)",
          sm: "repeat(2, minmax(0, 1fr))",
          lg: "repeat(3, minmax(0, 1fr))",
        },
        alignItems: "start",
        gap: 2,
        px: { xs: 1.5, sm: 2 },
        py: 2,
        minWidth: 0,
      }}
    >
      {/* OCCUPATION */}
      <Box sx={CaseIdentificationSection_fieldSx}>
        <FieldLabel
          id={IDENTIFICATION_FIELD_IDS.occupation}
          required={IDENTIFICATION_REQUIRED.occupation}
        >
          Occupation
        </FieldLabel>

        <Autocomplete<string, false, false, true>
          freeSolo
          size="small"
          fullWidth
          readOnly={readOnly}
          options={occupations}
          value={identification.occupation ?? ""}
          onInputChange={(_, input, reason) => {
            if (reason === "input" || reason === "clear") {
              update({
                section: "identification",
                patch: {
                  occupation: input || null,
                  ...(isSchoolOccupation(input) ? {} : { schoolName: "" }),
                },
              });
            }
          }}
          onChange={(_, option) => {
            const occupation = typeof option === "string" ? option : null;

            update({
              section: "identification",
              patch: {
                occupation,
                ...(isSchoolOccupation(occupation) ? {} : { schoolName: "" }),
              },
            });
          }}
          renderInput={(params) => (
            <TextField
              {...params}
              id={IDENTIFICATION_FIELD_IDS.occupation}
              placeholder="Select or enter occupation"
              error={Boolean(fieldError(IDENTIFICATION_FIELD_IDS.occupation))}
              onBlur={() => markTouched(IDENTIFICATION_FIELD_IDS.occupation)}
              slotProps={{
                ...params.slotProps,
                htmlInput: {
                  ...params.slotProps.htmlInput,
                  "aria-describedby": `${IDENTIFICATION_FIELD_IDS.occupation}-helper`,
                },
              }}
              sx={CaseIdentificationSection_fieldSx}
            />
          )}
        />

        <FieldError
          id={IDENTIFICATION_FIELD_IDS.occupation}
          message={fieldError(IDENTIFICATION_FIELD_IDS.occupation)}
        />
      </Box>

      {/* CONDITIONAL SCHOOL NAME */}
      {showSchool && (
        <Box sx={CaseIdentificationSection_fieldSx}>
          <FieldLabel
            id={IDENTIFICATION_FIELD_IDS.schoolName}
            required={IDENTIFICATION_REQUIRED.schoolName}
          >
            School/Madrasha Name
          </FieldLabel>

          <TextField
            id={IDENTIFICATION_FIELD_IDS.schoolName}
            value={identification.schoolName}
            onChange={(event) => updateText("schoolName", event.target.value)}
            onBlur={() => markTouched(IDENTIFICATION_FIELD_IDS.schoolName)}
            placeholder="Enter school/madrasha name"
            size="small"
            fullWidth
            error={Boolean(fieldError(IDENTIFICATION_FIELD_IDS.schoolName))}
            slotProps={{
              htmlInput: {
                readOnly,
                "aria-describedby": `${IDENTIFICATION_FIELD_IDS.schoolName}-helper`,
              },
            }}
            sx={CaseIdentificationSection_fieldSx}
          />

          <FieldError
            id={IDENTIFICATION_FIELD_IDS.schoolName}
            message={fieldError(IDENTIFICATION_FIELD_IDS.schoolName)}
          />
        </Box>
      )}

      {/* ETHNICITY */}
      <Box sx={CaseIdentificationSection_fieldSx}>
        <SelectField
          id={IDENTIFICATION_FIELD_IDS.ethnicity}
          label="Ethnicity"
          value={identification.ethnicity}
          options={ETHNICITY_OPTIONS}
          onChange={(ethnicity) =>
            update({
              section: "identification",
              patch: { ethnicity },
            })
          }
          onBlur={() => markTouched(IDENTIFICATION_FIELD_IDS.ethnicity)}
          error={fieldError(IDENTIFICATION_FIELD_IDS.ethnicity)}
          required={IDENTIFICATION_REQUIRED.ethnicity}
          readOnly={readOnly}
        />
      </Box>

      {/* COMMON-FORM DOB DEPENDENT FIELDS */}
      {showAdultFields && (
        <>
          <Box sx={CaseIdentificationSection_fieldSx}>
            <SelectField
              id={IDENTIFICATION_FIELD_IDS.pregnancyStatus}
              label="Pregnancy Status (Female ≥18 years)"
              value={identification.pregnancyStatus}
              options={PREGNANCY_STATUS_OPTIONS}
              onChange={(pregnancyStatus) =>
                update({
                  section: "identification",
                  patch: { pregnancyStatus },
                })
              }
              onBlur={() =>
                markTouched(IDENTIFICATION_FIELD_IDS.pregnancyStatus)
              }
              error={fieldError(IDENTIFICATION_FIELD_IDS.pregnancyStatus)}
              required={IDENTIFICATION_REQUIRED.pregnancyStatus}
              readOnly={readOnly}
            />
          </Box>
        </>
      )}
    </Box>
  );
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/fields/CheckboxGroup.tsx
// ----------------------------------------------------------------------------

const CLINICAL_GROUP_ICONS = {
  [CLINICAL_FIELD_IDS.symptoms]: SickOutlinedIcon,
  [CLINICAL_FIELD_IDS.signs]: VisibilityOutlinedIcon,
  [CLINICAL_FIELD_IDS.complications]: WarningAmberOutlinedIcon,
  [CLINICAL_FIELD_IDS.comorbidConditions]: HealthAndSafetyOutlinedIcon,
} as const;

interface CheckboxGroupProps {
  id: string;
  title: string;
  number?: string;
  options: readonly string[];
  value: ClinicalSelection;
  onChange: (value: ClinicalSelection) => void;
  onBlur?: () => void;
  error?: string;
  required?: boolean;
  readOnly?: boolean;
}

const CheckboxGroup_normalize = (text: string): string =>
  text.trim().replace(/\s+/g, " ").toLowerCase();

const checkboxSx = {
  p: 0.4,
  mr: 0.35,
  color: "#BDD0E8",
  "&.Mui-checked": {
    color: "#2563EB",
  },
} as const;

const optionSx = {
  m: 0,
  minHeight: 25,
  alignItems: "flex-start",
  "& .MuiFormControlLabel-label": {
    pt: 0.35,
    color: "#29486C",
    fontSize: CIF_FONT_SIZES.optionLabel,
    lineHeight: 1.45,
    overflowWrap: "anywhere",
  },
} as const;

function CheckboxGroup({
  id,
  title,
  number,
  options,
  value,
  onChange,
  onBlur,
  error,
  required = false,
  readOnly = false,
}: CheckboxGroupProps) {
  const commit = (next: ClinicalSelection) => {
    onChange(next);
    onBlur?.();
  };

  const toggle = (option: string, checked: boolean) => {
    commit({
      ...value,
      selected: checked
        ? [...new Set([...value.selected, option])]
        : value.selected.filter((item) => item !== option),
    });
  };

  const addCustom = () => {
    const name = value.otherDraft.trim().replace(/\s+/g, " ");

    if (!name) return;

    const exists = [...options, ...value.customOptions].some(
      (item) => CheckboxGroup_normalize(item) === CheckboxGroup_normalize(name),
    );

    // Duplicate or unfinished entries are reported
    // by Context validation after Submit.
    if (exists) return;

    commit({
      ...value,
      customOptions: [...value.customOptions, name],
      selected: [...new Set([...value.selected, name])],
      otherDraft: "",
    });
  };

  const removeCustom = (option: string) => {
    commit({
      ...value,
      customOptions: value.customOptions.filter((item) => item !== option),
      selected: value.selected.filter((item) => item !== option),
    });
  };

  // The parent provides errors only after Submit Form.
  const message = error;

  const GroupIcon =
    CLINICAL_GROUP_ICONS[id as keyof typeof CLINICAL_GROUP_ICONS];

  return (
    <Box
      id={id}
      role="group"
      tabIndex={-1}
      aria-labelledby={`${id}-heading`}
      aria-invalid={Boolean(message)}
      aria-describedby={message ? `${id}-helper` : undefined}
      sx={{
        display: "flex",
        flexDirection: "column",
        boxSizing: "border-box",
        width: "100%",
        height: "100%",
        minWidth: 0,
        p: 1.3,
        border: `1px solid ${message ? "#D32F2F" : "#E2EAF5"}`,
        borderRadius: "8px",
        bgcolor: "#F6F9FE",
      }}
    >
      {/* GROUP HEADER */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 0.75,
          pb: 0.9,
          mb: 0.6,
          borderBottom: "1px solid #DEE8F5",
          minWidth: 0,
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            width: 28,
            height: 28,
            borderRadius: "50%",
          }}
        >
          {GroupIcon ? (
            <GroupIcon sx={{ fontSize: 20, display: "block" }} />
          ) : (
            number
          )}
        </Box>

        <Typography
          id={`${id}-heading`}
          component="h3"
          sx={{
            color: "#15365F",
            fontSize: CIF_FONT_SIZES.optionLabel,
            fontWeight: CIF_FONT_WEIGHTS.optionLabel,
            lineHeight: 1.4,
            overflowWrap: "anywhere",
          }}
        >
          {title}
          {required && <RequiredMark />}
        </Typography>
      </Box>

      {/* PREDEFINED OPTIONS */}
      <FormGroup sx={{ minWidth: 0, gap: 0.2 }}>
        {options.map((option) => (
          <FormControlLabel
            key={option}
            disabled={readOnly}
            control={
              <Checkbox
                size="small"
                checked={value.selected.includes(option)}
                onChange={(event) => toggle(option, event.target.checked)}
                sx={checkboxSx}
              />
            }
            label={option}
            sx={optionSx}
          />
        ))}

        {/* OTHER OPTION */}
        <FormControlLabel
          disabled={readOnly}
          control={
            <Checkbox
              size="small"
              checked={value.otherSelected}
              onChange={(event) => {
                const checked = event.target.checked;

                commit({
                  ...value,
                  otherSelected: checked,
                  otherDraft: checked ? value.otherDraft : "",
                });
              }}
              sx={checkboxSx}
            />
          }
          label="Other, specify"
          sx={optionSx}
        />
      </FormGroup>

      {/* CUSTOM OPTION INPUT */}
      {value.otherSelected && (!readOnly || Boolean(value.otherDraft)) && (
        <Stack
          direction={{ xs: "column", sm: "row" }}
          sx={{
            mt: 1,
            gap: 0.75,
            minWidth: 0,
          }}
        >
          <TextField
            id={`${id}-other`}
            size="small"
            fullWidth
            value={value.otherDraft}
            onChange={(event) =>
              onChange({
                ...value,
                otherDraft: event.target.value,
              })
            }
            onBlur={onBlur}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !readOnly) {
                event.preventDefault();
                addCustom();
              }
            }}
            placeholder="Specify other (if any)"
            error={Boolean(message)}
            slotProps={{
              htmlInput: {
                readOnly,
                "aria-label": `Specify other ${title.toLowerCase()}`,
                "aria-describedby": message ? `${id}-helper` : undefined,
              },
            }}
            sx={{
              minWidth: 0,
              "& .MuiOutlinedInput-root": {
                bgcolor: "#FFFFFF",
                borderRadius: "6px",
              },
              "& .MuiInputBase-input": {
                fontSize: "0.72rem",
              },
            }}
          />

          {!readOnly && (
            <Button
              variant="outlined"
              size="small"
              onClick={addCustom}
              disabled={!value.otherDraft.trim()}
              sx={{
                px: 1,
                minWidth: 45,
                flexShrink: 0,
                textTransform: "none",
                fontSize: "0.72rem",
              }}
            >
              Add
            </Button>
          )}
        </Stack>
      )}

      {/* SAVED CUSTOM OPTIONS */}
      {value.customOptions.length > 0 && (
        <Stack
          direction="row"
          sx={{
            mt: 1,
            flexWrap: "wrap",
            gap: 0.65,
            minWidth: 0,
          }}
        >
          {value.customOptions.map((option) => {
            const selected = value.selected.includes(option);

            return (
              <Chip
                key={option}
                size="small"
                label={option}
                color={selected ? "primary" : "default"}
                variant={selected ? "filled" : "outlined"}
                onClick={readOnly ? undefined : () => toggle(option, !selected)}
                onDelete={readOnly ? undefined : () => removeCustom(option)}
                sx={{
                  maxWidth: "100%",
                  height: "auto",
                  minHeight: 25,
                  "& .MuiChip-label": {
                    whiteSpace: "normal",
                    overflowWrap: "anywhere",
                    py: 0.4,
                    fontSize: "0.69rem",
                  },
                }}
              />
            );
          })}
        </Stack>
      )}

      <FieldError id={id} message={message} />
    </Box>
  );
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/sections/ClinicalDetailsSection.tsx
// ----------------------------------------------------------------------------

interface ClinicalDetailsSectionProps {
  facilityOptions: readonly FacilityOption[];
  facilityLoading?: boolean;
  facilityLoadError?: string | null;
}

const inputCellSx = {
  minWidth: 0,
  width: "100%",
  "& .MuiOutlinedInput-root": {
    minHeight: 40,
    bgcolor: "#FFFFFF",
    borderRadius: "6px",
  },
  "& .MuiOutlinedInput-notchedOutline": {
    borderColor: "#C9D9EF",
  },
  "& .MuiInputBase-input": {
    fontSize: "0.78rem",
  },
} as const;

function ClinicalDetailsSection({
  facilityOptions,
  facilityLoading = false,
  facilityLoadError = null,
}: ClinicalDetailsSectionProps) {
  const {
    data,
    update,
    updateClinicalGroup,
    fieldError,
    markTouched,
    readOnly,
  } = useDiphtheriaForm();

  const clinical = data.clinical;

  return (
    <Box
      sx={{
        px: { xs: 1.5, sm: 2 },
        py: 2,
        minWidth: 0,
        width: "100%",
        boxSizing: "border-box",
      }}
    >
      {/* FOUR CLINICAL CHECKBOX GROUPS */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "minmax(0, 1fr)",
            sm: "repeat(2, minmax(0, 1fr))",
            lg: "repeat(4, minmax(0, 1fr))",
          },
          gap: { xs: 1, sm: 1.25 },
          alignItems: "stretch",
          minWidth: 0,
        }}
      >
        {CLINICAL_GROUPS.map(({ key, number, title, options }) => (
          <Box
            key={key}
            sx={{
              minWidth: 0,
              height: "100%",
            }}
          >
            <CheckboxGroup
              id={CLINICAL_FIELD_IDS[key]}
              number={number}
              title={title}
              required={CLINICAL_REQUIRED[key]}
              options={options}
              value={clinical[key]}
              onChange={(nextValue) => updateClinicalGroup(key, nextValue)}
              onBlur={() => markTouched(CLINICAL_FIELD_IDS[key])}
              error={fieldError(CLINICAL_FIELD_IDS[key])}
              readOnly={readOnly}
            />
          </Box>
        ))}
      </Box>

      {/* HOSPITAL / FACILITY VISIT DETAILS */}
      <Box
        component="section"
        aria-labelledby="clinical-facility-heading"
        sx={{
          mt: 2,
          p: { xs: 1.25, sm: 1.5 },
          border: "1px solid #E2EAF5",
          borderRadius: "7px",
          bgcolor: "#F6F9FE",
          minWidth: 0,
        }}
      >
        {/* Heading on the left, compact toggle question and switch on the right. */}
        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", md: "row" },
            alignItems: { xs: "flex-start", md: "center" },
            justifyContent: "space-between",
            columnGap: 2,
            rowGap: 1,
            mb: clinical.hospitalVisitAvailable ? 1.5 : 0,
            minWidth: 0,
          }}
        >
          <Typography
            id="clinical-facility-heading"
            component="h3"
            sx={{
              m: 0,
              fontSize: "1rem",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.015em",
            }}
          >
            Hospital / Facility Visit Details
          </Typography>

          <Box
            sx={{
              display: "inline-flex",
              flexShrink: { xs: 1, md: 0 },
              minWidth: 0,
              alignItems: "center",
              justifyContent: "flex-start",
              gap: 1,
              px: 1.25,
              py: 0.5,
              bgcolor: "#DEEBFB",
              borderRadius: "12px",
              maxWidth: "100%",
            }}
          >
            <Typography
              sx={{
                color: "#173B69",
                fontSize: "0.875rem",
                fontWeight: 600,
                lineHeight: 1.4,
              }}
            >
              Is hospital visit details available?
            </Typography>
            <ToggleSwitch
              id={CLINICAL_FIELD_IDS.hospitalVisitAvailable}
              checked={clinical.hospitalVisitAvailable}
              disabled={readOnly}
              ariaLabel="Is hospital visit details available?"
              onChange={(hospitalVisitAvailable) =>
                update({
                  section: "clinical",
                  patch: { hospitalVisitAvailable },
                })
              }
            />
          </Box>
        </Box>

        {clinical.hospitalVisitAvailable && (
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "minmax(0, 1fr)",
                sm: "repeat(2, minmax(0, 1fr))",
                md: [
                  "minmax(0, 2.2fr)",
                  "minmax(0, 1.1fr)",
                  "minmax(0, 1.1fr)",
                  "minmax(0, 1fr)",
                ].join(" "),
              },
              columnGap: { xs: 1.5, sm: 2 },
              rowGap: 1.25,
              alignItems: "start",
              minWidth: 0,
            }}
          >
            {/* HOSPITAL / FACILITY */}
            <Box sx={inputCellSx}>
              <FacilityAutocomplete
                id={CLINICAL_FIELD_IDS.hospital}
                label="Name of hospital/facility"
                value={clinical.hospital}
                onChange={(hospital) =>
                  update({
                    section: "clinical",
                    patch: { hospital },
                  })
                }
                options={facilityOptions}
                loading={facilityLoading}
                loadError={facilityLoadError}
                onBlur={() => markTouched(CLINICAL_FIELD_IDS.hospital)}
                error={fieldError(CLINICAL_FIELD_IDS.hospital)}
                required={CLINICAL_REQUIRED.hospital}
                readOnly={readOnly}
              />
            </Box>

            {/* DATE OF VISIT */}
            <Box sx={inputCellSx}>
              <DateField
                id={CLINICAL_FIELD_IDS.visitDate}
                label="Date of Visit"
                value={clinical.visitDate}
                onChange={(visitDate) =>
                  update({
                    section: "clinical",
                    patch: { visitDate },
                  })
                }
                onBlur={() => markTouched(CLINICAL_FIELD_IDS.visitDate)}
                error={fieldError(CLINICAL_FIELD_IDS.visitDate)}
                required={CLINICAL_REQUIRED.visitDate}
                readOnly={readOnly}
                noFuture
              />
            </Box>

            {/* DATE OF ADMISSION */}
            <Box sx={inputCellSx}>
              <DateField
                id={CLINICAL_FIELD_IDS.admissionDate}
                label="Date of Admission"
                value={clinical.admissionDate}
                onChange={(admissionDate) =>
                  update({
                    section: "clinical",
                    patch: { admissionDate },
                  })
                }
                onBlur={() => markTouched(CLINICAL_FIELD_IDS.admissionDate)}
                error={fieldError(CLINICAL_FIELD_IDS.admissionDate)}
                required={CLINICAL_REQUIRED.admissionDate}
                readOnly={readOnly}
                noFuture
              />
            </Box>

            {/* HOSPITAL RECORD NUMBER */}
            <Box sx={inputCellSx}>
              <ValidatedField
                id={CLINICAL_FIELD_IDS.hospitalRecordNumber}
                label="Hospital Record No."
                placeholder="Record number"
                value={clinical.hospitalRecordNumber}
                onChange={(hospitalRecordNumber) =>
                  update({
                    section: "clinical",
                    patch: { hospitalRecordNumber },
                  })
                }
                onBlur={() =>
                  markTouched(CLINICAL_FIELD_IDS.hospitalRecordNumber)
                }
                error={fieldError(CLINICAL_FIELD_IDS.hospitalRecordNumber)}
                required={CLINICAL_REQUIRED.hospitalRecordNumber}
                readOnly={readOnly}
              />
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/constants/treatment.constants.ts
// ----------------------------------------------------------------------------

const OTHER_MEDICATION = "Other — specify";

const PREDEFINED_MEDICATIONS: readonly string[] = MEDICATION_OPTIONS.filter(
  (medication) => medication !== OTHER_MEDICATION,
);

const ANTIBIOTIC_MEDICATION_OPTIONS: readonly string[] = MEDICATION_OPTIONS;

const ANTIBIOTIC_ROUTE_OPTIONS: readonly Option<AdministrationRoute>[] =
  ADMINISTRATION_ROUTE_OPTIONS;

const TREATMENT_FIELD_IDS = {
  antibioticsAdministered: "treatment-antibioticsAdministered",
  antibioticRows: "treatment-antibioticRows",
} as const;

type AntibioticFieldKey =
  | "medication"
  | "administrationRoute"
  | "startDate"
  | "endDate";

function antibioticFieldId(rowId: string, field: AntibioticFieldKey): string {
  return `treatment-${rowId}-${field}`;
}

const TREATMENT_REQUIRED = REQUIRED_FIELDS.treatment;

const DAT_FIELD_IDS = {
  informationAvailable: "treatment-dat-informationAvailable",
  given: "treatment-dat-given",
  notGivenReason: "treatment-dat-notGivenReason",
  sensitivityTestDone: "treatment-dat-sensitivityTestDone",
  testResult: "treatment-dat-testResult",
  preTreatmentGiven: "treatment-dat-preTreatmentGiven",
  preTreatments: "treatment-dat-preTreatments",
  otherPreTreatment: "treatment-dat-otherPreTreatment",
  manufacturer: "treatment-dat-manufacturer",
  batchLot: "treatment-dat-batchLot",
  administrationDate: "treatment-dat-administrationDate",
  administrationMode: "treatment-dat-administrationMode",
  doseUnits: "treatment-dat-doseUnits",
  sideEffectsOccurred: "treatment-dat-sideEffectsOccurred",
  sideEffects: "treatment-dat-sideEffects",
  otherSideEffect: "treatment-dat-otherSideEffect",
  infusionContinued: "treatment-dat-infusionContinued",
} as const;

const DAT_REQUIRED = TREATMENT_REQUIRED.dat;

const DAT_NOT_GIVEN_REASONS: readonly Option<DATNotGivenReason>[] = [
  { value: "not_available", label: "DAT not available" },
  { value: "referred", label: "Referred" },
];

const DAT_TEST_RESULTS: readonly Option<DATTestResult>[] = [
  { value: "hypersensitive", label: "Hypersensitive" },
  { value: "no_reaction", label: "No reaction" },
];

const DAT_PRETREATMENT_OPTIONS: readonly Option<DATPreTreatment>[] = [
  { value: "antihistamine", label: "Antihistamine" },
  { value: "steroid", label: "Steroid" },
  { value: "adrenaline", label: "Adrenaline" },
  { value: "other", label: "Other" },
];

const DAT_ADMINISTRATION_MODES: readonly Option<DATAdministrationMode>[] = [
  { value: "iv", label: "IV" },
  { value: "im", label: "IM" },
];

const DAT_SIDE_EFFECT_OPTIONS: readonly Option<DATSideEffect>[] = [
  { value: "anaphylaxis", label: "Anaphylaxis" },
  { value: "febrile_reaction", label: "Febrile reaction" },
  { value: "other", label: "Other" },
];

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/fields/MedicationRow.tsx
// ----------------------------------------------------------------------------

interface MedicationRowProps {
  row: AntibioticRow;
  index: number;
  rows: readonly AntibioticRow[];
  showRemove: boolean;
}

const inputSx = {
  width: "100%",
  minWidth: 0,
  "& .MuiOutlinedInput-root": {
    bgcolor: "#FFFFFF",
    borderRadius: "6px",
    minHeight: 39,
  },
  "& .MuiOutlinedInput-notchedOutline": {
    borderColor: "#C9D9EF",
  },
  "& .MuiInputBase-input": {
    minWidth: 0,
    fontSize: "0.8125rem",
  },
} as const;

function MobileCellLabel({
  children,
  required = false,
}: {
  children: string;
  required?: boolean;
}) {
  return (
    <Typography
      sx={{
        display: "block",
        mb: 0.5,
        color: "#17365F",
        fontSize: "0.75rem",
        fontWeight: 600,
        "@container (min-width: 900px)": {
          display: "none",
        },
      }}
    >
      {children}
      {required && <RequiredMark />}
    </Typography>
  );
}

function MedicationRow({ row, index, rows, showRemove }: MedicationRowProps) {
  const {
    readOnly,
    updateAntibioticRow,
    removeAntibioticRow,
    markTouched,
    fieldError,
  } = useDiphtheriaForm();

  const medicationId = antibioticFieldId(row.id, "medication");
  const routeId = antibioticFieldId(row.id, "administrationRoute");
  const startId = antibioticFieldId(row.id, "startDate");
  const endId = antibioticFieldId(row.id, "endDate");

  const customMode = row.medicationOrigin === "custom";

  const selectionId = customMode ? `${medicationId}-choice` : medicationId;

  const medicationError = fieldError(medicationId);
  const routeError = fieldError(routeId);

  const updateRow = (patch: Partial<Omit<AntibioticRow, "id">>) =>
    updateAntibioticRow(row.id, patch);

  const usedMedications = new Set(
    rows
      .filter((other) => other.id !== row.id && other.medication.trim())
      .map((other) => normalizeMedicationName(other.medication)),
  );

  const options = ANTIBIOTIC_MEDICATION_OPTIONS.filter(
    (medication) =>
      medication === OTHER_MEDICATION ||
      (row.medicationOrigin === "predefined" &&
        row.medication === medication) ||
      !usedMedications.has(normalizeMedicationName(medication)),
  );

  const selectedMedication = customMode
    ? OTHER_MEDICATION
    : row.medicationOrigin === "predefined"
      ? row.medication || null
      : null;

  return (
    <TableRow>
      {/* MEDICATION */}
      <TableCell>
        <Box sx={{ minWidth: 0 }}>
          <MobileCellLabel required={TREATMENT_REQUIRED.medication}>
            {`Medication — Record ${index + 1}`}
          </MobileCellLabel>

          <Autocomplete<string, false, false, false>
            id={selectionId}
            size="small"
            fullWidth
            readOnly={readOnly}
            options={options}
            value={selectedMedication}
            onChange={(_, selected) => {
              if (selected === OTHER_MEDICATION) {
                updateRow({
                  medication: "",
                  medicationOrigin: "custom",
                });
              } else if (selected) {
                updateRow({
                  medication: selected,
                  medicationOrigin: "predefined",
                });
              } else {
                updateRow({
                  medication: "",
                  medicationOrigin: null,
                });
              }

              markTouched(medicationId);
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                id={selectionId}
                placeholder="Select medication"
                error={Boolean(medicationError)}
                onBlur={() => markTouched(medicationId)}
                slotProps={{
                  ...params.slotProps,
                  htmlInput: {
                    ...params.slotProps.htmlInput,
                    "aria-describedby": `${medicationId}-helper`,
                  },
                }}
                sx={inputSx}
              />
            )}
          />

          {customMode && (
            <TextField
              id={medicationId}
              size="small"
              fullWidth
              value={row.medication}
              onChange={(event) =>
                updateRow({
                  medication: event.target.value,
                  medicationOrigin: "custom",
                })
              }
              onBlur={() => markTouched(medicationId)}
              placeholder="Enter medication name"
              error={Boolean(medicationError)}
              slotProps={{
                htmlInput: {
                  readOnly,
                  "aria-describedby": `${medicationId}-helper`,
                },
              }}
              sx={{
                ...inputSx,
                mt: 0.75,
              }}
            />
          )}

          <FieldError id={medicationId} message={medicationError} />
        </Box>
      </TableCell>

      {/* ADMINISTRATION ROUTE */}
      <TableCell>
        <Box sx={{ minWidth: 0 }}>
          <MobileCellLabel required={TREATMENT_REQUIRED.administrationRoute}>
            Administration route
          </MobileCellLabel>

          <FormControl size="small" fullWidth error={Boolean(routeError)}>
            <Select<AdministrationRoute | "">
              id={routeId}
              value={row.administrationRoute ?? ""}
              displayEmpty
              disabled={readOnly}
              onChange={(event) =>
                updateRow({
                  administrationRoute: event.target.value || null,
                })
              }
              onBlur={() => markTouched(routeId)}
              aria-label={`Administration route ${index + 1}`}
              aria-describedby={`${routeId}-helper`}
              renderValue={(value) =>
                value
                  ? (ANTIBIOTIC_ROUTE_OPTIONS.find(
                      (option) => option.value === value,
                    )?.label ?? value)
                  : "Select route"
              }
              sx={{
                bgcolor: "#FFFFFF",
                borderRadius: "6px",
                minHeight: 39,
                fontSize: "0.8125rem",
              }}
            >
              <MenuItem value="">Select route</MenuItem>

              {ANTIBIOTIC_ROUTE_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FieldError id={routeId} message={routeError} />
        </Box>
      </TableCell>

      {/* START DATE */}
      <TableCell>
        <Box sx={inputSx}>
          <MobileCellLabel required={TREATMENT_REQUIRED.startDate}>
            Start date
          </MobileCellLabel>

          <DateField
            id={startId}
            label={`Start date for record ${index + 1}`}
            hideLabel
            required={TREATMENT_REQUIRED.startDate}
            value={row.startDate}
            onChange={(startDate) => updateRow({ startDate })}
            onBlur={() => markTouched(startId)}
            error={fieldError(startId)}
            readOnly={readOnly}
            noFuture
          />
        </Box>
      </TableCell>

      {/* END DATE */}
      <TableCell>
        <Box sx={inputSx}>
          <MobileCellLabel required={TREATMENT_REQUIRED.endDate}>
            End date
          </MobileCellLabel>

          <DateField
            id={endId}
            label={`End date for record ${index + 1}`}
            hideLabel
            required={TREATMENT_REQUIRED.endDate}
            value={row.endDate}
            onChange={(endDate) => updateRow({ endDate })}
            onBlur={() => markTouched(endId)}
            error={fieldError(endId)}
            readOnly={readOnly}
            minDate={row.startDate || undefined}
            // noFuture
          />
        </Box>
      </TableCell>

      {/* REMOVE BUTTON: MULTIPLE ROWS ONLY */}
      {showRemove && (
        <TableCell
          sx={{
            position: "absolute",
            top: 4,
            right: 4,
            width: "auto",
            textAlign: "center",
            "@container (min-width: 900px)": {
              position: "static",
              width: "7%",
            },
          }}
        >
          <Tooltip title="Remove medication record">
            <span>
              <IconButton
                type="button"
                size="small"
                color="error"
                disabled={readOnly}
                onClick={() => removeAntibioticRow(row.id)}
                aria-label={`Remove medication record ${index + 1}`}
              >
                <DeleteOutlinedIcon fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        </TableCell>
      )}
    </TableRow>
  );
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/sections/DATAntitoxinSection.tsx
// ----------------------------------------------------------------------------

/* -------------------------------------------------------------------------- */
/* Design tokens                                                              */
/* -------------------------------------------------------------------------- */

const DATAntitoxinSection_t = {
  ink: "#17365F",
  muted: "#5B7391",
  accent: "#1755C9",
  accentSoft: "#E8F0FD",
  surface: "#FFFFFF",
  tint: "#F5F9FE",
  border: "#D4E2EF",
  divider: "#E3ECF6",
} as const;

const DATAntitoxinSection_rowPaddingSx = {
  px: { xs: 2, sm: 2.5 },
  py: 2.25,
} as const;

const labelSx = {
  color: DATAntitoxinSection_t.ink,
  fontSize: "0.875rem",
  fontWeight: 600,
  lineHeight: 1.45,
} as const;

const DATAntitoxinSection_fieldSx = {
  width: "100%",
  minWidth: 0,
  "& .MuiOutlinedInput-root": {
    bgcolor: DATAntitoxinSection_t.surface,
    borderRadius: "6px",
    minHeight: 42,
  },
  "& .MuiInputBase-input": { fontSize: "0.875rem" },
} as const;

const twoColumnsSx = {
  display: "grid",
  gridTemplateColumns: {
    xs: "minmax(0, 1fr)",
    md: "repeat(2, minmax(0, 1fr))",
  },
  columnGap: 3,
  rowGap: 2,
  alignItems: "start",
} as const;

/* -------------------------------------------------------------------------- */
/* Layout primitives                                                          */
/* -------------------------------------------------------------------------- */

interface DATAntitoxinSection_QuestionProps {
  number: number;
  /**
   * "inline"  – taller 40px switch row (questions 2 and 6).
   * "choice"  – compact Yes/No selection row (questions 1 and 7).
   * "stacked" – label above an input (questions 3, 4, and 5).
   */
  variant?: "inline" | "choice" | "stacked";
  children: ReactNode;
}

/** Classic 1., 2., 3. numbering without badges; preserves existing field layout. */
function DATAntitoxinSection_Question({
  number,
  variant = "stacked",
  children,
}: DATAntitoxinSection_QuestionProps) {
  return (
    <Box
      sx={{
        ...DATAntitoxinSection_rowPaddingSx,
        display: "flex",
        alignItems: "flex-start",
        gap: 0.75,
        minWidth: 0,
      }}
    >
      <Typography
        component="span"
        aria-hidden
        sx={{
          flexShrink: 0,
          width: 20,
          mt: variant === "inline" ? "10px" : variant === "choice" ? "6px" : 0,
          color: DATAntitoxinSection_t.ink,
          fontSize: "0.875rem",
          fontWeight: 600,
          lineHeight: 1.45,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {number}.
      </Typography>
      <Box sx={{ flex: 1, minWidth: 0 }}>{children}</Box>
    </Box>
  );
}

interface ToggleRowProps {
  id: string;
  title: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled: boolean;
  children?: ReactNode;
}

/** Title + switch + live "Yes / No" state, with details that expand below. */
function ToggleRow({
  id,
  title,
  checked,
  onChange,
  disabled,
  children,
}: ToggleRowProps) {
  return (
    <>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          columnGap: 1.75,
          minHeight: 40,
        }}
      >
        <Typography sx={labelSx}>{title}</Typography>
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
          <ToggleSwitch
            id={id}
            checked={checked}
            onChange={onChange}
            disabled={disabled}
            ariaLabel={title}
          />
          <Typography
            aria-hidden
            sx={{
              minWidth: 24,
              color: checked
                ? DATAntitoxinSection_t.accent
                : DATAntitoxinSection_t.muted,
              fontSize: "0.8125rem",
              fontWeight: 600,
            }}
          >
            {checked ? "Yes" : "No"}
          </Typography>
        </Box>
      </Box>
      <Collapse in={checked} unmountOnExit>
        <Box sx={{ pt: 1.5, minWidth: 0 }}>{children}</Box>
      </Collapse>
    </>
  );
}

/** Original light-blue toggle-card design for Questions 2 and 6 only. */
interface SwitchCardProps {
  id: string;
  title: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled: boolean;
  children?: ReactNode;
}

function SwitchCard({
  id,
  title,
  checked,
  onChange,
  disabled,
  children,
}: SwitchCardProps) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: { xs: 1.5, sm: 2 },
        borderColor: DATAntitoxinSection_t.border,
        borderRadius: "9px",
        bgcolor: DATAntitoxinSection_t.tint,
        boxShadow: "none",
        minWidth: 0,
        width: { xs: "100%", md: "50%" },
      }}
    >
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1.5,
          minHeight: 36,
          pb: checked ? 1.25 : 0,
          borderBottom: checked ? "1px solid #D6E3F0" : "none",
        }}
      >
        <Typography
          sx={{
            color: DATAntitoxinSection_t.ink,
            fontSize: "0.9375rem",
            fontWeight: 600,
            lineHeight: 1.5,
          }}
        >
          {title}
        </Typography>
        <Box sx={{ flexShrink: 0 }}>
          <ToggleSwitch
            id={id}
            checked={checked}
            onChange={onChange}
            disabled={disabled}
            ariaLabel={title}
          />
        </Box>
      </Box>
      <Collapse in={checked} unmountOnExit>
        <Box sx={{ mt: 2, minWidth: 0 }}>{children}</Box>
      </Collapse>
    </Paper>
  );
}

/** A follow-up that belongs to the question above it: indented behind a rail. */
function FollowUp({ children }: { children: ReactNode }) {
  return (
    <Box
      sx={{
        mt: 2,
        pl: 2,
        minWidth: 0,
        borderLeft: `2px solid ${DATAntitoxinSection_t.border}`,
      }}
    >
      {children}
    </Box>
  );
}

/* -------------------------------------------------------------------------- */
/* Multi-select                                                               */
/* -------------------------------------------------------------------------- */

interface MultiChoiceProps<T extends string> {
  id: string;
  label: string;
  options: readonly Option<T>[];
  selected: readonly T[];
  onChange: (selected: T[]) => void;
  error?: string;
  required: boolean;
  disabled: boolean;
}

function MultiChoice<T extends string>({
  id,
  label,
  options,
  selected,
  onChange,
  error,
  required,
  disabled,
}: MultiChoiceProps<T>) {
  return (
    <Box id={id} sx={{ minWidth: 0 }} role="group" aria-label={label}>
      <Typography sx={{ ...labelSx, mb: 1 }}>
        {label}
        {required && <RequiredMark />}
      </Typography>
      <FormGroup row sx={{ gap: 1 }}>
        {options.map(({ value, label: optionLabel }) => {
          const isSelected = selected.includes(value);
          return (
            <FormControlLabel
              key={value}
              label={optionLabel}
              control={
                <Checkbox
                  size="small"
                  checked={isSelected}
                  disabled={disabled}
                  onChange={(event) =>
                    onChange(
                      event.target.checked
                        ? [...selected, value]
                        : selected.filter((item) => item !== value),
                    )
                  }
                />
              }
              sx={{
                m: 0,
                pr: 1.5,
                border: `1px solid ${isSelected ? DATAntitoxinSection_t.accent : DATAntitoxinSection_t.border}`,
                borderRadius: "8px",
                bgcolor: isSelected
                  ? DATAntitoxinSection_t.accentSoft
                  : DATAntitoxinSection_t.surface,
                "& .MuiFormControlLabel-label": {
                  color: DATAntitoxinSection_t.ink,
                  fontSize: "0.875rem",
                  fontWeight: isSelected ? 600 : 400,
                },
              }}
            />
          );
        })}
      </FormGroup>
      <FieldError id={id} message={error} />
    </Box>
  );
}

/* -------------------------------------------------------------------------- */
/* Section                                                                    */
/* -------------------------------------------------------------------------- */

function DATAntitoxinSection() {
  const { data, update, fieldError, markTouched, readOnly } =
    useDiphtheriaForm();

  // Existing saved investigations may predate the new DAT section.
  const dat = data.treatment.dat ?? createInitialDATInformation();
  const datInformationAvailable = isDATInformationAvailable(dat);

  const change = (patch: Partial<DATInformation>) => {
    update({
      section: "treatment",
      patch: { dat: { ...dat, ...patch } },
    });
  };

  const textField = (
    id: string,
    label: string,
    value: string,
    onValueChange: (value: string) => void,
    required: boolean,
    props?: {
      placeholder?: string;
      inputMode?: "decimal" | "text";
      adornment?: string;
    },
  ) => (
    <Box sx={{ minWidth: 0 }}>
      <FieldLabel id={id} required={required}>
        {label}
      </FieldLabel>
      <TextField
        id={id}
        size="small"
        fullWidth
        value={value}
        placeholder={props?.placeholder}
        onChange={(event) => onValueChange(event.target.value)}
        onBlur={() => markTouched(id)}
        error={Boolean(fieldError(id))}
        slotProps={{
          htmlInput: {
            readOnly,
            inputMode: props?.inputMode,
            "aria-describedby": `${id}-helper`,
          },
          input: props?.adornment
            ? {
                endAdornment: (
                  <InputAdornment position="end">
                    <Typography
                      sx={{
                        color: DATAntitoxinSection_t.muted,
                        fontSize: "0.8125rem",
                      }}
                    >
                      {props.adornment}
                    </Typography>
                  </InputAdornment>
                ),
              }
            : undefined,
        }}
        sx={DATAntitoxinSection_fieldSx}
      />
      <FieldError id={id} message={fieldError(id)} />
    </Box>
  );

  return (
    <Box
      component="section"
      aria-label="Diphtheria Antitoxin (DAT)"
      sx={{ minWidth: 0 }}
    >
      <Paper
        variant="outlined"
        sx={{
          minWidth: 0,
          overflow: "hidden",
          borderColor: DATAntitoxinSection_t.border,
          borderRadius: "10px",
          bgcolor: DATAntitoxinSection_t.surface,
          boxShadow: "none",
        }}
      >
        {/* Header */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 1.5,
            px: { xs: 2, sm: 2.5 },
            py: 1.5,
            bgcolor: DATAntitoxinSection_t.tint,
            borderBottom: `1px solid ${DATAntitoxinSection_t.border}`,
          }}
        >
          <Typography
            component="h3"
            sx={{
              color: DATAntitoxinSection_t.ink,
              fontSize: "1rem",
              fontWeight: 700,
              lineHeight: 1.4,
            }}
          >
            Diphtheria Antitoxin (DAT)
          </Typography>

          {/* Independent DAT availability toggle, matching the antibiotic switch. */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1.25,
              px: 1.25,
              py: 0.5,
              bgcolor: "#DEEBFB",
              borderRadius: "12px",
              maxWidth: "100%",
            }}
          >
            <Typography
              sx={{
                color: "#173B69",
                fontSize: "0.875rem",
                fontWeight: 600,
                lineHeight: 1.4,
              }}
            >
              Diphtheria Antitoxin (DAT) information available?
            </Typography>
            <ToggleSwitch
              id={DAT_FIELD_IDS.informationAvailable}
              checked={datInformationAvailable}
              disabled={readOnly}
              ariaLabel="Diphtheria Antitoxin (DAT) information available?"
              onChange={(informationAvailable) =>
                change({ informationAvailable })
              }
            />
          </Box>
        </Box>

        <Collapse in={datInformationAvailable} unmountOnExit>
          <Box sx={{ minWidth: 0 }}>
            {/* Q1: DAT treatment given? */}
            <DATAntitoxinSection_Question number={1} variant="choice">
              <Box
                sx={{
                  display: "flex",
                  flexDirection: { xs: "column", md: "row" },
                  alignItems: "flex-start",
                  flexWrap: "wrap",
                  columnGap: 2.5,
                  rowGap: 1.5,
                  minWidth: 0,
                }}
              >
                <YesNoField
                  id={DAT_FIELD_IDS.given}
                  label="DAT treatment given?"
                  value={dat.given}
                  onChange={(given) => change({ given })}
                  onBlur={() => markTouched(DAT_FIELD_IDS.given)}
                  error={fieldError(DAT_FIELD_IDS.given)}
                  readOnly={readOnly}
                  required={DAT_REQUIRED.given}
                  inline
                />

                {/* Restore the previous inline reason + dropdown layout only for No. */}
                {dat.given === "no" && (
                  <Box
                    sx={{
                      display: "flex",
                      flexDirection: { xs: "column", sm: "row" },
                      alignItems: "flex-start",
                      gap: 1.5,
                      flex: { md: "0 1 45%" },
                      minWidth: { xs: 0, md: 330 },
                      width: { xs: "100%", md: "auto" },
                    }}
                  >
                    <Typography
                      component="label"
                      htmlFor={DAT_FIELD_IDS.notGivenReason}
                      sx={{
                        ...labelSx,
                        height: 40,
                        display: "flex",
                        alignItems: "center",
                        gap: 0.25,
                        flexShrink: 0,
                        whiteSpace: "nowrap",
                      }}
                    >
                      Why DAT was not given
                      {DAT_REQUIRED.notGivenReason && <RequiredMark />}
                    </Typography>

                    <Box
                      sx={{
                        flex: 1,
                        minWidth: 150,
                        // Only hide this SelectField's duplicate label, not its error.
                        "& .MuiFormLabel-root": { display: "none" },
                      }}
                    >
                      <SelectField
                        id={DAT_FIELD_IDS.notGivenReason}
                        label="Why DAT was not given"
                        placeholder="Select reason"
                        value={dat.notGivenReason}
                        options={DAT_NOT_GIVEN_REASONS}
                        onChange={(notGivenReason) =>
                          change({ notGivenReason })
                        }
                        onBlur={() => markTouched(DAT_FIELD_IDS.notGivenReason)}
                        error={fieldError(DAT_FIELD_IDS.notGivenReason)}
                        required={DAT_REQUIRED.notGivenReason}
                        readOnly={readOnly}
                      />
                    </Box>
                  </Box>
                )}
              </Box>
            </DATAntitoxinSection_Question>

            {/* Q2 – Q7: only when DAT was given */}
            <Collapse in={dat.given === "yes"} unmountOnExit>
              <Box
                sx={{ borderTop: `1px solid ${DATAntitoxinSection_t.divider}` }}
              >
                <Stack
                  divider={
                    <Divider
                      sx={{ borderColor: DATAntitoxinSection_t.divider }}
                    />
                  }
                >
                  {/* Q2: Sensitivity test */}
                  <Box sx={DATAntitoxinSection_rowPaddingSx}>
                    <SwitchCard
                      id={DAT_FIELD_IDS.sensitivityTestDone}
                      title="2. Sensitivity test done?"
                      checked={dat.sensitivityTestDone}
                      onChange={(sensitivityTestDone) =>
                        change({ sensitivityTestDone })
                      }
                      disabled={readOnly}
                    >
                      <Box sx={{ maxWidth: 420, minWidth: 0 }}>
                        <SelectField
                          id={DAT_FIELD_IDS.testResult}
                          label="Test results"
                          placeholder="Select test result"
                          value={dat.testResult}
                          options={DAT_TEST_RESULTS}
                          onChange={(testResult) => change({ testResult })}
                          onBlur={() => markTouched(DAT_FIELD_IDS.testResult)}
                          error={fieldError(DAT_FIELD_IDS.testResult)}
                          required={DAT_REQUIRED.testResult}
                          readOnly={readOnly}
                        />
                      </Box>

                      <Collapse
                        in={dat.testResult === "hypersensitive"}
                        unmountOnExit
                      >
                        <FollowUp>
                          <ToggleRow
                            id={DAT_FIELD_IDS.preTreatmentGiven}
                            title="Pre-treatment given?"
                            checked={dat.preTreatmentGiven}
                            onChange={(preTreatmentGiven) =>
                              change({ preTreatmentGiven })
                            }
                            disabled={readOnly}
                          >
                            <MultiChoice<DATPreTreatment>
                              id={DAT_FIELD_IDS.preTreatments}
                              label="Select at least one pre-treatment"
                              options={DAT_PRETREATMENT_OPTIONS}
                              selected={dat.preTreatments}
                              onChange={(preTreatments) =>
                                change({ preTreatments })
                              }
                              error={fieldError(DAT_FIELD_IDS.preTreatments)}
                              required={DAT_REQUIRED.preTreatments}
                              disabled={readOnly}
                            />
                            {dat.preTreatments.includes("other") && (
                              <Box sx={{ mt: 1.5, maxWidth: 480 }}>
                                {textField(
                                  DAT_FIELD_IDS.otherPreTreatment,
                                  "Other pre-treatment (specify)",
                                  dat.otherPreTreatment,
                                  (otherPreTreatment) =>
                                    change({ otherPreTreatment }),
                                  DAT_REQUIRED.otherPreTreatment,
                                  { placeholder: "Specify pre-treatment" },
                                )}
                              </Box>
                            )}
                          </ToggleRow>
                        </FollowUp>
                      </Collapse>
                    </SwitchCard>
                  </Box>

                  {/* Q3: Manufacturer and dependent batch */}
                  <DATAntitoxinSection_Question number={3}>
                    <Box sx={twoColumnsSx}>
                      {textField(
                        DAT_FIELD_IDS.manufacturer,
                        "Manufacturer of DAT",
                        dat.manufacturer,
                        (manufacturer) => change({ manufacturer }),
                        DAT_REQUIRED.manufacturer,
                        { placeholder: "Enter manufacturer" },
                      )}
                      {dat.manufacturer.trim() &&
                        textField(
                          DAT_FIELD_IDS.batchLot,
                          "Batch/Lot No. of DAT",
                          dat.batchLot,
                          (batchLot) => change({ batchLot }),
                          DAT_REQUIRED.batchLot,
                          { placeholder: "Enter batch / lot number" },
                        )}
                    </Box>
                  </DATAntitoxinSection_Question>

                  {/* Q4: Date and mode */}
                  <DATAntitoxinSection_Question number={4}>
                    <Box sx={twoColumnsSx}>
                      <DateField
                        id={DAT_FIELD_IDS.administrationDate}
                        label="Date of DAT administration (DD/MM/YY)"
                        displayFormat="DD/MM/YY"
                        value={dat.administrationDate}
                        onChange={(administrationDate) =>
                          change({ administrationDate })
                        }
                        onBlur={() =>
                          markTouched(DAT_FIELD_IDS.administrationDate)
                        }
                        error={fieldError(DAT_FIELD_IDS.administrationDate)}
                        required={DAT_REQUIRED.administrationDate}
                        readOnly={readOnly}
                        noFuture
                      />
                      <SelectField
                        id={DAT_FIELD_IDS.administrationMode}
                        label="Mode of administration"
                        placeholder="Select IV or IM"
                        value={dat.administrationMode}
                        options={DAT_ADMINISTRATION_MODES}
                        onChange={(administrationMode) =>
                          change({ administrationMode })
                        }
                        onBlur={() =>
                          markTouched(DAT_FIELD_IDS.administrationMode)
                        }
                        error={fieldError(DAT_FIELD_IDS.administrationMode)}
                        required={DAT_REQUIRED.administrationMode}
                        readOnly={readOnly}
                      />
                    </Box>
                  </DATAntitoxinSection_Question>

                  {/* Q5: Dose */}
                  <DATAntitoxinSection_Question number={5}>
                    <Box sx={{ maxWidth: 420, minWidth: 0 }}>
                      {textField(
                        DAT_FIELD_IDS.doseUnits,
                        "Dose administered (units)",
                        dat.doseUnits,
                        (doseUnits) => change({ doseUnits }),
                        DAT_REQUIRED.doseUnits,
                        {
                          placeholder: "Enter dose",
                          inputMode: "decimal",
                          adornment: "units",
                        },
                      )}
                    </Box>
                  </DATAntitoxinSection_Question>

                  {/* Q6: Side effects */}
                  <Box sx={DATAntitoxinSection_rowPaddingSx}>
                    <SwitchCard
                      id={DAT_FIELD_IDS.sideEffectsOccurred}
                      title="6. Side effects of DAT?"
                      checked={dat.sideEffectsOccurred}
                      onChange={(sideEffectsOccurred) =>
                        change({ sideEffectsOccurred })
                      }
                      disabled={readOnly}
                    >
                      <MultiChoice<DATSideEffect>
                        id={DAT_FIELD_IDS.sideEffects}
                        label="Select at least one side effect"
                        options={DAT_SIDE_EFFECT_OPTIONS}
                        selected={dat.sideEffects}
                        onChange={(sideEffects) => change({ sideEffects })}
                        error={fieldError(DAT_FIELD_IDS.sideEffects)}
                        required={DAT_REQUIRED.sideEffects}
                        disabled={readOnly}
                      />
                      {dat.sideEffects.includes("other") && (
                        <Box sx={{ maxWidth: 480, mt: 1.5 }}>
                          {textField(
                            DAT_FIELD_IDS.otherSideEffect,
                            "Other side effect (describe)",
                            dat.otherSideEffect,
                            (otherSideEffect) => change({ otherSideEffect }),
                            DAT_REQUIRED.otherSideEffect,
                            { placeholder: "Describe the side effect" },
                          )}
                        </Box>
                      )}
                    </SwitchCard>
                  </Box>

                  {/* Q7: Infusion continued? */}
                  <DATAntitoxinSection_Question number={7} variant="choice">
                    <YesNoField
                      id={DAT_FIELD_IDS.infusionContinued}
                      label="DAT infusion continued?"
                      value={dat.infusionContinued}
                      onChange={(infusionContinued) =>
                        change({ infusionContinued })
                      }
                      onBlur={() =>
                        markTouched(DAT_FIELD_IDS.infusionContinued)
                      }
                      error={fieldError(DAT_FIELD_IDS.infusionContinued)}
                      required={DAT_REQUIRED.infusionContinued}
                      readOnly={readOnly}
                      inline
                    />
                  </DATAntitoxinSection_Question>
                </Stack>
              </Box>
            </Collapse>
          </Box>
        </Collapse>
      </Paper>
    </Box>
  );
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/sections/TreatmentInformationSection.tsx
// ----------------------------------------------------------------------------

function AntibioticTherapySwitch() {
  const { data, update, readOnly, fieldError } = useDiphtheriaForm();

  const checked = data.treatment.antibioticsAdministered === "yes";

  return (
    <Box sx={{ minWidth: 0 }}>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1.25,
          px: 1.25,
          py: 0.5,
          bgcolor: "#DEEBFB",
          borderRadius: "12px",
          maxWidth: "100%",
        }}
      >
        <Typography
          sx={{
            color: "#173B69",
            fontSize: "0.875rem",
            fontWeight: 600,
            lineHeight: 1.4,
          }}
        >
          Administered therapy available?
        </Typography>

        <ToggleSwitch
          id={TREATMENT_FIELD_IDS.antibioticsAdministered}
          checked={checked}
          disabled={readOnly}
          ariaLabel="Administered therapy available?"
          onChange={(enabled) =>
            update({
              section: "treatment",
              patch: {
                antibioticsAdministered: enabled ? "yes" : "no",
              },
            })
          }
        />
      </Box>

      <FieldError
        id={TREATMENT_FIELD_IDS.antibioticsAdministered}
        message={fieldError(TREATMENT_FIELD_IDS.antibioticsAdministered)}
      />
    </Box>
  );
}

const treatmentTableSx = {
  width: "100%",
  minWidth: 0,
  tableLayout: "fixed",
  borderCollapse: "separate",
  borderSpacing: 0,
  display: "block",

  "@container (min-width: 900px)": {
    display: "table",
  },

  "& .MuiTableHead-root": {
    display: "none",
    "@container (min-width: 900px)": {
      display: "table-header-group",
    },
  },

  "& .MuiTableBody-root": {
    display: "block",
    "@container (min-width: 900px)": {
      display: "table-row-group",
    },
  },

  "& .MuiTableBody-root .MuiTableRow-root": {
    display: "grid",
    position: "relative",
    gridTemplateColumns: "minmax(0, 1fr)",
    gap: 1,
    p: 1.25,
    borderBottom: "1px solid #E2EAF5",

    "@container (min-width: 620px)": {
      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    },

    "@container (min-width: 900px)": {
      display: "table-row",
      position: "static",
      p: 0,
      borderBottom: "none",
    },
  },

  "& .MuiTableCell-root": {
    display: "block",
    minWidth: 0,
    p: 0,
    border: "none",
    verticalAlign: "top",

    "@container (min-width: 900px)": {
      display: "table-cell",
      px: 1,
      py: 0.75,
      borderRight: "1px solid #E2EAF5",
      borderBottom: "1px solid #E2EAF5",
    },
  },

  "& .MuiTableHead-root .MuiTableCell-root": {
    bgcolor: "#F3F7FD",
    color: "#22436B",
    fontWeight: 600,
    fontSize: "0.78rem",
    lineHeight: 1.4,
    py: 1.25,
  },

  "& .MuiTableBody-root .MuiTableRow-root:last-child": {
    borderBottom: "none",
  },

  "& .MuiTableCell-root:last-child": {
    borderRight: "none",
  },
} as const;

function TreatmentInformationSection() {
  const { data, readOnly, addAntibioticRow, fieldError } = useDiphtheriaForm();

  const { antibioticsAdministered, antibioticRows } = data.treatment;

  const therapyGiven = antibioticsAdministered === "yes";
  const showRemove = antibioticRows.length > 1;

  return (
    <Box
      sx={{
        px: { xs: 1.5, sm: 2 },
        py: 2,
        width: "100%",
        minWidth: 0,
        boxSizing: "border-box",
      }}
    >
      {/* Antibiotic therapy is a separate subsection, regardless of switch state. */}
      <Paper
        component="section"
        variant="outlined"
        aria-label="Therapy Record"
        sx={{
          p: { xs: 1.5, sm: 2 },
          minWidth: 0,
          borderColor: "#DCE6F3",
          borderRadius: "8px",
          boxShadow: "none",
          bgcolor: "#F6F9FE",
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
            flexWrap: "wrap",
            mb: therapyGiven ? 1.25 : 0,
            minWidth: 0,
          }}
        >
          <Typography
            component="h3"
            sx={{
              ml: 1,
              // color: "#1755C9",
              fontSize: "0.875rem",
              fontWeight: 700,
              textTransform: "uppercase",
            }}
          >
            Therapy Record
          </Typography>
          <AntibioticTherapySwitch />
        </Box>

        {therapyGiven && (
          <Box
            id={TREATMENT_FIELD_IDS.antibioticRows}
            tabIndex={-1}
            sx={{ minWidth: 0, outline: "none" }}
          >
            <Box
              sx={{
                width: "100%",
                minWidth: 0,
                containerType: "inline-size",
              }}
            >
              <Paper
                variant="outlined"
                sx={{
                  borderColor: "#DCE6F3",
                  borderRadius: "8px",
                  overflow: "hidden",
                  boxShadow: "none",
                }}
              >
                <TableContainer
                  sx={{
                    width: "100%",
                    overflowX: "hidden",
                  }}
                >
                  <Table
                    size="small"
                    aria-label="Antibiotic therapy record"
                    sx={treatmentTableSx}
                  >
                    <TableHead>
                      <TableRow>
                        <TableCell
                          sx={{
                            width: showRemove ? "27%" : "30%",
                          }}
                        >
                          Medication
                          {TREATMENT_REQUIRED.medication && <RequiredMark />}
                        </TableCell>

                        <TableCell
                          sx={{
                            width: showRemove ? "26%" : "30%",
                          }}
                        >
                          Administration route
                          {TREATMENT_REQUIRED.administrationRoute && (
                            <RequiredMark />
                          )}
                        </TableCell>

                        <TableCell sx={{ width: "20%" }}>
                          Start date
                          {TREATMENT_REQUIRED.startDate && <RequiredMark />}
                        </TableCell>

                        <TableCell sx={{ width: "20%" }}>
                          End date
                          {TREATMENT_REQUIRED.endDate && <RequiredMark />}
                        </TableCell>

                        {showRemove && (
                          <TableCell
                            sx={{
                              width: "7%",
                              textAlign: "center",
                            }}
                            aria-label="Remove record"
                          />
                        )}
                      </TableRow>
                    </TableHead>

                    <TableBody>
                      {antibioticRows.map((row, index) => (
                        <MedicationRow
                          key={row.id}
                          row={row}
                          index={index}
                          rows={antibioticRows}
                          showRemove={showRemove}
                        />
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            </Box>

            <FieldError
              id={TREATMENT_FIELD_IDS.antibioticRows}
              message={fieldError(TREATMENT_FIELD_IDS.antibioticRows)}
            />

            <Box
              sx={{
                display: "flex",
                justifyContent: "flex-start",
                mt: 1.5,
                ml: 1,
              }}
            >
              <Button
                type="button"
                variant="outlined"
                size="small"
                disabled={readOnly}
                onClick={addAntibioticRow}
                sx={{
                  px: 2,
                  py: 0.75,
                  borderRadius: "6px",
                  fontSize: "0.8125rem",
                  fontWeight: 600,
                  textTransform: "none",
                  borderColor: "#2563EB",
                  color: "#1755C9",
                }}
              >
                + Add Row
              </Button>
            </Box>
          </Box>
        )}
      </Paper>

      {/* DAT remains independent and is always visible below its own heading. */}
      <Box sx={{ mt: 1, minWidth: 0 }}>
        <DATAntitoxinSection />
      </Box>
    </Box>
  );
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/constants/vitals.constants.ts
// ----------------------------------------------------------------------------

type VitalInputKey = Exclude<keyof Vitals, "temperatureUnit">;

const VITALS_FIELD_IDS = {
  heartRate: "vitals-heartRate",
  respiratoryRate: "vitals-respiratoryRate",
  temperature: "vitals-temperature",
  temperatureNotMeasured: "vitals-temperatureNotMeasured",
  bloodPressure: "vitals-bloodPressure",
  bloodPressureNotMeasured: "vitals-bloodPressureNotMeasured",
  oxygenSaturation: "vitals-oxygenSaturation",
  oxygenSaturationNotMeasured: "vitals-oxygenSaturationNotMeasured",
  avpu: "vitals-avpu",
} as const satisfies Record<VitalInputKey, string>;

const VITALS_REQUIRED = REQUIRED_FIELDS.vitals;

const AVPU_OPTIONS: readonly Option<AVPU>[] = [
  { value: "alert", label: "Alert" },
  { value: "voice", label: "Voice response" },
  { value: "pain", label: "Pain response" },
  { value: "unresponsive", label: "Unresponsive" },
];

const NUMERIC_VITAL_FIELDS = {
  heartRate: {
    label: "Heart rate",
    placeholder: "Beats per minute",
    unit: "bpm",
    decimal: false,
  },
  respiratoryRate: {
    label: "Respiratory Rate",
    placeholder: "Breaths per minute",
    unit: "breaths/min",
    decimal: false,
  },
  oxygenSaturation: {
    label: "O₂ saturation",
    placeholder: "Percentage",
    unit: "%",
    decimal: true,
  },
} as const;

type NumericVitalKey = keyof typeof NUMERIC_VITAL_FIELDS;

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/utils/temperature.utils.ts
// ----------------------------------------------------------------------------

const NUMBER_PATTERN = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/;

function isValidTemperatureNumber(value: string): boolean {
  const text = value.trim();

  return NUMBER_PATTERN.test(text) && Number.isFinite(Number(text));
}

function convertTemperature(
  value: string,
  from: TemperatureUnit,
  to: TemperatureUnit,
): string {
  if (from === to || !value.trim()) return value;

  if (!isValidTemperatureNumber(value)) {
    return value;
  }

  const temperature = Number(value);

  const result =
    from === "C" ? (temperature * 9) / 5 + 32 : ((temperature - 32) * 5) / 9;

  // Two decimal places prevent excessive display precision.
  return String(Number(result.toFixed(2)));
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/sections/VitalsSection.tsx
// ----------------------------------------------------------------------------

/* -------------------------------------------------------------------------- */
/* Design tokens (shared with DATAntitoxinSection)                            */
/* -------------------------------------------------------------------------- */

const VitalsSection_t = {
  ink: "#17365F",
  muted: "#5B7391",
  accent: "#1755C9",
  accentSoft: "#E8F0FD",
  surface: "#FFFFFF",
  skipped: "#EEF3F9",
  inputBorder: "#C9D9EF",
} as const;

/**
 * Applied to every grid cell. Inputs share one height (42px) and one font
 * size (0.875rem) with the DAT section. A cell marked data-skipped="true"
 * (a "Not measured" vital) gets a tinted field so it reads as intentionally
 * skipped rather than just empty.
 */
const cellSx = {
  minWidth: 0,
  width: "100%",
  "& .MuiOutlinedInput-root": {
    minHeight: 42,
    borderRadius: "6px",
    bgcolor: VitalsSection_t.surface,
  },
  "& .MuiOutlinedInput-notchedOutline": {
    borderColor: VitalsSection_t.inputBorder,
  },
  "& .MuiInputBase-input": { minWidth: 0, fontSize: "0.875rem" },
  "& .MuiInputAdornment-root .MuiTypography-root": {
    color: VitalsSection_t.muted,
    fontSize: "0.8125rem",
    whiteSpace: "nowrap",
  },
  '&[data-skipped="true"] .MuiOutlinedInput-root': {
    bgcolor: VitalsSection_t.skipped,
  },
} as const;

/* -------------------------------------------------------------------------- */
/* "Not measured" checkbox                                                    */
/* -------------------------------------------------------------------------- */

interface NotMeasuredOptionProps {
  id: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}

function NotMeasuredOption({
  id,
  checked,
  disabled,
  onChange,
}: NotMeasuredOptionProps) {
  return (
    <FormControlLabel
      sx={{
        m: 0,
        mt: 0.5,
        ml: -0.5, // pull the checkbox edge flush with the input's left edge
        "& .MuiFormControlLabel-label": {
          fontSize: "0.8125rem",
          color: VitalsSection_t.muted,
        },
      }}
      control={
        <Checkbox
          id={id}
          size="small"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
          sx={{ p: 0.5 }}
        />
      }
      label="Not measured"
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Section                                                                    */
/* -------------------------------------------------------------------------- */

function VitalsSection() {
  const { data, update, fieldError, markTouched, readOnly } =
    useDiphtheriaForm();

  const vitals = data.vitals;
  const displayTemperature =
    vitals.temperatureUnit === "C"
      ? convertTemperature(vitals.temperature, "C", "F")
      : vitals.temperature;

  // Keep the existing NDSS bloodPressure string (e.g. "120/80") while
  // presenting systolic and diastolic as two independent numeric inputs.
  const [bpSystolic = "", bpDiastolic = ""] = vitals.bloodPressure.split("/");
  const updateBloodPressure = (
    part: "systolic" | "diastolic",
    value: string,
  ) => {
    const systolic = part === "systolic" ? value : bpSystolic.trim();
    const diastolic = part === "diastolic" ? value : bpDiastolic.trim();
    update({
      section: "vitals",
      patch: {
        bloodPressure:
          !systolic && !diastolic ? "" : `${systolic}/${diastolic}`,
      },
    });
  };

  // For existing NDSS data saved in Celsius, convert its value once
  // without silently reinterpreting the original numeric quantity.
  useEffect(() => {
    if (vitals.temperatureUnit === "C") {
      update({
        section: "vitals",
        patch: {
          temperature: convertTemperature(vitals.temperature, "C", "F"),
          temperatureUnit: "F",
        },
      });
    }
  }, [vitals.temperature, vitals.temperatureUnit, update]);

  const avpuValues: AVPU[] = Array.isArray(vitals.avpu)
    ? vitals.avpu
    : typeof vitals.avpu === "string"
      ? [vitals.avpu as AVPU]
      : [];

  const avpuIsUnresponsive = avpuValues.includes("unresponsive");

  const toggleAVPU = (option: AVPU, checked: boolean) => {
    const next: AVPU[] =
      option === "unresponsive"
        ? checked
          ? ["unresponsive"]
          : []
        : checked
          ? [...avpuValues.filter((value) => value !== "unresponsive"), option]
          : avpuValues.filter((value) => value !== option);

    update({ section: "vitals", patch: { avpu: [...new Set(next)] } });
  };

  const renderNumericField = (key: NumericVitalKey) => {
    const config = NUMERIC_VITAL_FIELDS[key];
    const isSaturation = key === "oxygenSaturation";
    const notMeasured = isSaturation && vitals.oxygenSaturationNotMeasured;

    return (
      <Box
        key={key}
        sx={cellSx}
        data-skipped={notMeasured ? "true" : undefined}
      >
        <NumberField
          id={VITALS_FIELD_IDS[key]}
          label={config.label}
          placeholder={config.placeholder}
          unit={config.unit}
          decimal={config.decimal}
          value={vitals[key]}
          onChange={(value) =>
            update({ section: "vitals", patch: { [key]: value } })
          }
          onBlur={() => markTouched(VITALS_FIELD_IDS[key])}
          error={fieldError(VITALS_FIELD_IDS[key])}
          required={VITALS_REQUIRED[key] && !notMeasured}
          readOnly={readOnly || notMeasured}
        />
        {isSaturation && (
          <NotMeasuredOption
            id={VITALS_FIELD_IDS.oxygenSaturationNotMeasured}
            checked={vitals.oxygenSaturationNotMeasured}
            disabled={readOnly}
            onChange={(checked) =>
              update({
                section: "vitals",
                patch: {
                  oxygenSaturationNotMeasured: checked,
                  ...(checked ? { oxygenSaturation: "" } : {}),
                },
              })
            }
          />
        )}
      </Box>
    );
  };

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "minmax(0, 1fr)",
          sm: "repeat(2, minmax(0, 1fr))",
          md: "repeat(4, minmax(0, 1fr))",
        },
        columnGap: { xs: 2, md: 2.5 },
        rowGap: { xs: 2, md: 2.5 },
        alignItems: "start",
        px: { xs: 2, sm: 2.5 },
        py: 2.5,
        width: "100%",
        minWidth: 0,
        boxSizing: "border-box",
      }}
    >
      {renderNumericField("heartRate")}
      {renderNumericField("respiratoryRate")}

      {/* Temperature is Fahrenheit-only. */}
      <Box
        sx={cellSx}
        data-skipped={vitals.temperatureNotMeasured ? "true" : undefined}
      >
        <FieldLabel
          id={VITALS_FIELD_IDS.temperature}
          required={
            VITALS_REQUIRED.temperature && !vitals.temperatureNotMeasured
          }
        >
          Temperature
        </FieldLabel>
        <TextField
          id={VITALS_FIELD_IDS.temperature}
          fullWidth
          size="small"
          type="number"
          value={displayTemperature}
          placeholder="Temperature"
          disabled={vitals.temperatureNotMeasured}
          error={Boolean(fieldError(VITALS_FIELD_IDS.temperature))}
          onChange={(event) =>
            update({
              section: "vitals",
              patch: { temperature: event.target.value, temperatureUnit: "F" },
            })
          }
          onBlur={() => markTouched(VITALS_FIELD_IDS.temperature)}
          slotProps={{
            htmlInput: {
              inputMode: "decimal",
              step: "any",
              readOnly,
              "aria-describedby": `${VITALS_FIELD_IDS.temperature}-helper`,
            },
            input: {
              endAdornment: <InputAdornment position="end">°F</InputAdornment>,
            },
          }}
        />
        <FieldError
          id={VITALS_FIELD_IDS.temperature}
          message={fieldError(VITALS_FIELD_IDS.temperature)}
        />
        <NotMeasuredOption
          id={VITALS_FIELD_IDS.temperatureNotMeasured}
          checked={vitals.temperatureNotMeasured}
          disabled={readOnly}
          onChange={(checked) =>
            update({
              section: "vitals",
              patch: {
                temperatureNotMeasured: checked,
                temperatureUnit: "F",
                ...(checked ? { temperature: "" } : {}),
              },
            })
          }
        />
      </Box>

      {/* BP — label and placeholder do not include an example. */}
      <Box
        sx={cellSx}
        data-skipped={vitals.bloodPressureNotMeasured ? "true" : undefined}
      >
        <FieldLabel
          id={VITALS_FIELD_IDS.bloodPressure}
          required={
            VITALS_REQUIRED.bloodPressure && !vitals.bloodPressureNotMeasured
          }
        >
          Blood Pressure
        </FieldLabel>
        <Box
          role="group"
          aria-label="Blood Pressure"
          sx={{ display: "flex", alignItems: "center", gap: 0.75, minWidth: 0 }}
        >
          <TextField
            id={VITALS_FIELD_IDS.bloodPressure}
            type="number"
            fullWidth
            size="small"
            placeholder="Systolic"
            value={bpSystolic.trim()}
            onChange={(event) =>
              updateBloodPressure("systolic", event.target.value)
            }
            onBlur={() => markTouched(VITALS_FIELD_IDS.bloodPressure)}
            error={Boolean(fieldError(VITALS_FIELD_IDS.bloodPressure))}
            slotProps={{
              htmlInput: {
                min: 0,
                step: 1,
                inputMode: "numeric",
                readOnly: readOnly || vitals.bloodPressureNotMeasured,
                "aria-label": "Systolic blood pressure",
                "aria-describedby": `${VITALS_FIELD_IDS.bloodPressure}-helper`,
              },
            }}
            sx={{
              minWidth: 0,
              flex: "1 1 0",
              "& .MuiInputBase-input": { px: 1 },
            }}
          />
          <Typography
            component="span"
            sx={{ flexShrink: 0, color: VitalsSection_t.muted }}
          >
            /
          </Typography>
          <TextField
            id={`${VITALS_FIELD_IDS.bloodPressure}-diastolic`}
            type="number"
            fullWidth
            size="small"
            placeholder="Diastolic"
            value={bpDiastolic.trim()}
            onChange={(event) =>
              updateBloodPressure("diastolic", event.target.value)
            }
            onBlur={() => markTouched(VITALS_FIELD_IDS.bloodPressure)}
            error={Boolean(fieldError(VITALS_FIELD_IDS.bloodPressure))}
            slotProps={{
              htmlInput: {
                min: 0,
                step: 1,
                inputMode: "numeric",
                readOnly: readOnly || vitals.bloodPressureNotMeasured,
                "aria-label": "Diastolic blood pressure",
                "aria-describedby": `${VITALS_FIELD_IDS.bloodPressure}-helper`,
              },
            }}
            sx={{
              minWidth: 0,
              flex: "1 1 0",
              "& .MuiInputBase-input": { px: 1 },
            }}
          />
          <Typography
            sx={{
              color: VitalsSection_t.muted,
              fontSize: "0.8125rem",
              flexShrink: 0,
            }}
          >
            mmHg
          </Typography>
        </Box>
        <FieldError
          id={VITALS_FIELD_IDS.bloodPressure}
          message={fieldError(VITALS_FIELD_IDS.bloodPressure)}
        />
        <NotMeasuredOption
          id={VITALS_FIELD_IDS.bloodPressureNotMeasured}
          checked={vitals.bloodPressureNotMeasured}
          disabled={readOnly}
          onChange={(checked) =>
            update({
              section: "vitals",
              patch: {
                bloodPressureNotMeasured: checked,
                ...(checked ? { bloodPressure: "" } : {}),
              },
            })
          }
        />
      </Box>

      {renderNumericField("oxygenSaturation")}

      {/* AVPU: multiple responses except Unresponsive, which is exclusive. */}
      <Box
        sx={{
          ...cellSx,
          gridColumn: { xs: "1 / -1", md: "span 3" },
        }}
      >
        <FieldLabel id={VITALS_FIELD_IDS.avpu} required={VITALS_REQUIRED.avpu}>
          AVPU
        </FieldLabel>
        <FormGroup row id={VITALS_FIELD_IDS.avpu} sx={{ gap: 1, minWidth: 0 }}>
          {AVPU_OPTIONS.map((option) => {
            const isSelected = avpuValues.includes(option.value);
            const isLocked =
              avpuIsUnresponsive && option.value !== "unresponsive";

            return (
              <FormControlLabel
                key={option.value}
                label={option.label}
                sx={{
                  m: 0,
                  pl: 0.5,
                  pr: 1.75,
                  minHeight: 42, // same height as the text inputs beside it
                  border: `1px solid ${isSelected ? VitalsSection_t.accent : VitalsSection_t.inputBorder}`,
                  borderRadius: "8px",
                  bgcolor: isSelected
                    ? VitalsSection_t.accentSoft
                    : isLocked
                      ? VitalsSection_t.skipped
                      : VitalsSection_t.surface,
                  opacity: isLocked ? 0.6 : 1,
                  "&:has(.Mui-focusVisible)": {
                    outline: `2px solid ${VitalsSection_t.accent}`,
                    outlineOffset: 2,
                  },
                  "& .MuiFormControlLabel-label": {
                    color: VitalsSection_t.ink,
                    fontSize: "0.875rem",
                    fontWeight: isSelected ? 600 : 400,
                    whiteSpace: "nowrap",
                  },
                }}
                control={
                  <Checkbox
                    size="small"
                    checked={isSelected}
                    disabled={readOnly || isLocked}
                    onBlur={() => markTouched(VITALS_FIELD_IDS.avpu)}
                    onChange={(event) =>
                      toggleAVPU(option.value, event.target.checked)
                    }
                    sx={{ p: 0.5 }}
                  />
                }
              />
            );
          })}
        </FormGroup>
        <Collapse in={avpuIsUnresponsive} unmountOnExit>
          <Typography
            sx={{
              mt: 0.75,
              color: VitalsSection_t.muted,
              fontSize: "0.8125rem",
            }}
          >
            Unresponsive is exclusive. Clear it to choose other levels.
          </Typography>
        </Collapse>
        <FieldError
          id={VITALS_FIELD_IDS.avpu}
          message={fieldError(VITALS_FIELD_IDS.avpu)}
        />
      </Box>
    </Box>
  );
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/sections/VaccinationHistorySection.tsx
// ----------------------------------------------------------------------------

/**
 * The vaccination questionnaire is already implemented in a reusable NDSS
 * module. Do not render or validate a second set of vaccination inputs here.
 *
 * Handoff contract (see types/diphtheria.types.ts and
 * constants/vaccination.constants.ts):
 * - available: whether vaccination history is available
 * - source: "card" (By Card) or "history" (History), if available
 * - doses: count of Diphtheria-containing vaccine doses, including zero
 * - lastVaccinationDate: when history is available and doses > 0
 *
 * The shared vaccination component must own its own validation/persistence.
 * The legacy vaccination object in the CIF payload is retained for compatibility;
 * this placeholder does not populate or validate it.
 */
function VaccinationHistorySection() {
  return (
    <Box sx={{ px: { xs: 1.5, sm: 2 }, py: 2, minWidth: 0 }}>
      <Typography
        variant="body2"
        sx={{ color: "#718096", fontSize: "0.78rem", lineHeight: 1.65 }}
      >
        Vaccination History is already captured by the shared NDSS module and is
        not duplicated in this Case Investigation Form. When integrating the
        reusable component, please record whether vaccination history is
        available; if available, record the information source (By Card or
        History), the number of Diphtheria-containing vaccine doses
        (DPT/Pentavalent/Td), and the date of last vaccination when at least one
        dose was received. Ensure these details are validated and recorded
        through the shared module.
      </Typography>
    </Box>
  );
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/validation/background.validation.ts
// ----------------------------------------------------------------------------

const contactIsYes = (data: DiphtheriaFormData): boolean =>
  data.background.contactKnownCase === "yes";

const validCount = (value: string): boolean => /^\d+$/.test(value.trim());

const BACKGROUND_VALIDATION_RULES: readonly ValidationRule[] = [
  {
    id: BACKGROUND_FIELD_IDS.contactKnownCase,
    validate: ({ background }) =>
      background.contactKnownCase || !BACKGROUND_REQUIRED.contactKnownCase
        ? null
        : "Select Yes, No or Unknown.",
  },
  {
    when: contactIsYes,
    validateFields: ({ background }) => {
      const errors: Record<string, string> = {};
      for (const contact of background.contacts ?? []) {
        if (contact.age.trim() && !/^\d+$/.test(contact.age.trim())) {
          errors[`background-contact-${contact.id}-age`] =
            "Enter a non-negative whole number for age.";
        }
      }
      return errors;
    },
  },
  {
    id: BACKGROUND_FIELD_IDS.householdSize,
    when: contactIsYes,
    validate: ({ background }) => {
      if (!background.householdSize.trim()) {
        return BACKGROUND_REQUIRED.householdSize
          ? "Enter the household count."
          : null;
      }
      return validCount(background.householdSize)
        ? null
        : "Enter a non-negative whole number.";
    },
  },
  {
    id: BACKGROUND_FIELD_IDS.caregiversTreated,
    when: contactIsYes,
    validate: ({ background }) =>
      !background.caregiversTreated && !BACKGROUND_REQUIRED.caregiversTreated
        ? null
        : CAREGIVER_COUNT_OPTIONS.includes(background.caregiversTreated ?? "")
          ? null
          : "Select the number of caregivers treated.",
  },
  {
    id: BACKGROUND_FIELD_IDS.similarIllnessDetails,
    when: ({ background }) =>
      background.contactKnownCase === "yes" &&
      background.similarIllnessInFamily === "yes" &&
      background.householdSize.trim() !== "",
    validate: ({ background }) =>
      background.similarIllnessDetails.trim() ||
      !BACKGROUND_REQUIRED.similarIllnessDetails
        ? null
        : "Provide details of the similar illness.",
  },
  {
    id: BACKGROUND_FIELD_IDS.healthcareVisitDate,
    when: ({ background }) =>
      background.contactKnownCase === "yes" &&
      background.healthcareVisit === "yes",
    validate: ({ background }) => {
      if (!background.healthcareVisitDate.trim()) {
        return BACKGROUND_REQUIRED.healthcareVisitDate
          ? "Date of visit is required."
          : null;
      }
      return validateDateText(background.healthcareVisitDate, {
        noFuture: true,
      });
    },
  },
  {
    id: BACKGROUND_FIELD_IDS.healthcareFacility,
    when: ({ background }) =>
      background.contactKnownCase === "yes" &&
      background.healthcareVisit === "yes",
    validate: ({ background }) => {
      const facility = background.healthcareFacility;

      return (facility?.id && facility.name.trim()) ||
        (!facility && !BACKGROUND_REQUIRED.healthcareFacility)
        ? null
        : "Select a healthcare facility.";
    },
  },
];

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/validation/clinical.validation.ts
// ----------------------------------------------------------------------------

const clinical_validation_normalize = (value: string): string =>
  value.trim().replace(/\s+/g, " ").toLowerCase();

function validateRequiredText(value: string, label: string): string | null {
  if (!value.trim()) {
    return `${label} is required.`;
  }

  return null;
}

function validateClinicalSelection(
  selection: ClinicalSelection,
  predefinedOptions: readonly string[],
  title: string,
  required: boolean,
): string | null {
  const predefined = new Set(
    predefinedOptions.map(clinical_validation_normalize),
  );

  const custom = selection.customOptions.map(clinical_validation_normalize);
  const selected = selection.selected.map(clinical_validation_normalize);
  const draft = clinical_validation_normalize(selection.otherDraft);

  // Validate saved custom choices.
  if (
    custom.some((name) => name.length === 0) ||
    new Set(custom).size !== custom.length ||
    custom.some((name) => predefined.has(name))
  ) {
    return "Custom options must be unique.";
  }

  // Validate selected choices.
  if (
    selected.some((name) => name.length === 0) ||
    new Set(selected).size !== selected.length
  ) {
    return "Remove duplicate selections.";
  }

  const allowed = new Set([...predefined, ...custom]);

  if (selected.some((name) => !allowed.has(name))) {
    return "Remove invalid selections.";
  }

  // Other requires a saved, selected custom value.
  if (selection.otherSelected) {
    if (draft) {
      if (allowed.has(draft)) {
        return "This Other value already exists.";
      }

      return "Add the entered Other value.";
    }

    const selectedCustom = selected.some((name) => custom.includes(name));

    if (!selectedCustom) {
      return "Specify and add the Other value.";
    }
  }

  // Mandatory checkbox-group validation.
  if (required && selection.selected.length === 0) {
    return `Select at least one ${title.toLowerCase()} option.`;
  }

  return null;
}

function clinicalDateRule(
  id: string,
  key: "onsetDate" | "visitDate" | "admissionDate",
  required: boolean,
  label: string,
): SingleFieldValidationRule {
  return {
    id,
    validate: ({ clinical }) => {
      const value = clinical[key];

      if (!value.trim()) {
        return required ? `${label} is required.` : null;
      }

      return validateDateText(value, {
        noFuture: true,
      });
    },
  };
}

const CLINICAL_VALIDATION_RULES: readonly ValidationRule[] = [
  clinicalDateRule(
    CLINICAL_FIELD_IDS.onsetDate,
    "onsetDate",
    CLINICAL_REQUIRED.onsetDate,
    "Date of onset",
  ),

  ...CLINICAL_GROUPS.map(
    ({ key, title, options }): ValidationRule => ({
      id: CLINICAL_FIELD_IDS[key],

      validate: ({ clinical }: DiphtheriaFormData) =>
        validateClinicalSelection(
          clinical[key],
          options,
          title,
          CLINICAL_REQUIRED[key],
        ),
    }),
  ),

  {
    id: CLINICAL_FIELD_IDS.hospital,
    when: ({ clinical }) => clinical.hospitalVisitAvailable === true,
    validate: ({ clinical }) => {
      const facility = clinical.hospital;

      if (facility === null) {
        return CLINICAL_REQUIRED.hospital
          ? "Select a hospital or facility."
          : null;
      }

      if (
        typeof facility.id !== "string" ||
        typeof facility.name !== "string" ||
        !facility.id.trim() ||
        !facility.name.trim()
      ) {
        return "Select a valid healthcare facility.";
      }

      return null;
    },
  },

  {
    ...clinicalDateRule(
      CLINICAL_FIELD_IDS.visitDate,
      "visitDate",
      CLINICAL_REQUIRED.visitDate,
      "Date of visit",
    ),
    when: ({ clinical }) => clinical.hospitalVisitAvailable === true,
  },

  {
    ...clinicalDateRule(
      CLINICAL_FIELD_IDS.admissionDate,
      "admissionDate",
      CLINICAL_REQUIRED.admissionDate,
      "Date of admission",
    ),
    when: ({ clinical }) => clinical.hospitalVisitAvailable === true,
  },

  {
    id: CLINICAL_FIELD_IDS.hospitalRecordNumber,
    when: ({ clinical }) => clinical.hospitalVisitAvailable === true,
    validate: ({ clinical }) =>
      CLINICAL_REQUIRED.hospitalRecordNumber
        ? validateRequiredText(
            clinical.hospitalRecordNumber,
            "Hospital record number",
          )
        : clinical.hospitalRecordNumber.length > 0 &&
            !clinical.hospitalRecordNumber.trim()
          ? "Enter a valid record number."
          : null,
  },
];

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/validation/identification.validation.ts
// ----------------------------------------------------------------------------

interface CommonDemographics {
  dateOfBirth?: string | null;
  sex?: string | null;
}

function createIdentificationValidationRules({
  dateOfBirth,
  sex,
}: CommonDemographics = {}): readonly ValidationRule[] {
  const adultFieldsApplicable = showAdultPregnancyFields(dateOfBirth, sex);

  return [
    {
      id: IDENTIFICATION_FIELD_IDS.occupation,
      validate: ({ identification }) =>
        identification.occupation?.trim() || !IDENTIFICATION_REQUIRED.occupation
          ? null
          : "Select or enter an occupation.",
    },
    {
      id: IDENTIFICATION_FIELD_IDS.ethnicity,
      validate: ({ identification }) =>
        identification.ethnicity || !IDENTIFICATION_REQUIRED.ethnicity
          ? null
          : "Select ethnicity.",
    },
    {
      id: IDENTIFICATION_FIELD_IDS.schoolName,
      when: ({ identification }) =>
        isSchoolOccupation(identification.occupation),
      validate: ({ identification }) =>
        identification.schoolName.trim() || !IDENTIFICATION_REQUIRED.schoolName
          ? null
          : "School name is required for Teacher or Student.",
    },
    {
      id: IDENTIFICATION_FIELD_IDS.pregnancyStatus,
      when: () => adultFieldsApplicable,
      validate: ({ identification }) =>
        identification.pregnancyStatus ||
        !IDENTIFICATION_REQUIRED.pregnancyStatus
          ? null
          : "Select pregnancy status.",
    },
    {
      id: IDENTIFICATION_FIELD_IDS.motherName,
      when: () => adultFieldsApplicable,
      validate: ({ identification }) =>
        identification.motherName.trim() || !IDENTIFICATION_REQUIRED.motherName
          ? null
          : "Mother's name is required.",
    },
  ];
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/validation/treatment.validation.ts
// ----------------------------------------------------------------------------

function validateRows(rows: readonly AntibioticRow[]): FormFieldErrors {
  const errors: FormFieldErrors = {};

  if (rows.length === 0) {
    if (
      TREATMENT_REQUIRED.medication ||
      TREATMENT_REQUIRED.administrationRoute ||
      TREATMENT_REQUIRED.startDate ||
      TREATMENT_REQUIRED.endDate
    ) {
      errors[TREATMENT_FIELD_IDS.antibioticRows] =
        "Add an antibiotic therapy record.";
    }
    return errors;
  }

  const seen = new Map<string, string>();

  for (const row of rows) {
    const medicationId = antibioticFieldId(row.id, "medication");
    const routeId = antibioticFieldId(row.id, "administrationRoute");
    const startId = antibioticFieldId(row.id, "startDate");
    const endId = antibioticFieldId(row.id, "endDate");

    const medication = row.medication.trim();

    if (!medication) {
      if (TREATMENT_REQUIRED.medication || row.medicationOrigin === "custom") {
        errors[medicationId] =
          row.medicationOrigin === "custom"
            ? "Enter the custom medication name."
            : "Select a medication.";
      }
    } else if (medication === OTHER_MEDICATION) {
      errors[medicationId] = "Specify the actual medication.";
    } else if (row.medicationOrigin === null) {
      errors[medicationId] = "Select or specify the medication.";
    } else if (
      row.medicationOrigin === "predefined" &&
      !PREDEFINED_MEDICATIONS.includes(medication)
    ) {
      errors[medicationId] = "Select a valid medication.";
    } else {
      const name = normalizeMedicationName(medication);
      const previousId = seen.get(name);

      if (previousId) {
        errors[previousId] = "This medication is duplicated.";
        errors[medicationId] = "This medication is duplicated.";
      } else {
        seen.set(name, medicationId);
      }
    }

    if (!row.administrationRoute) {
      if (TREATMENT_REQUIRED.administrationRoute) {
        errors[routeId] = "Select an administration route.";
      }
    } else if (!["oral", "iv", "im"].includes(row.administrationRoute)) {
      errors[routeId] = "Select a valid route.";
    }

    if (!row.startDate.trim()) {
      if (TREATMENT_REQUIRED.startDate)
        errors[startId] = "Start date is required.";
    } else {
      const message = validateDateText(row.startDate);

      if (message) errors[startId] = message;
    }

    if (!row.endDate.trim()) {
      if (TREATMENT_REQUIRED.endDate) errors[endId] = "End date is required.";
    } else {
      const message = validateDateText(row.endDate);

      if (message) errors[endId] = message;
    }

    const start = dmyToIso(row.startDate);
    const end = dmyToIso(row.endDate);

    if (start && end && end < start && !errors[endId]) {
      errors[endId] = "End date cannot precede start date.";
    }
  }

  return errors;
}

function validateDAT(datInput: DATInformation | undefined): FormFieldErrors {
  const errors: FormFieldErrors = {};
  const dat = datInput ?? createInitialDATInformation();
  const R = DAT_REQUIRED;

  if (!dat.given) {
    if (R.given)
      errors[DAT_FIELD_IDS.given] = "Select Yes or No for DAT treatment given.";
    return errors;
  }

  if (dat.given === "no") {
    if (!dat.notGivenReason && R.notGivenReason) {
      errors[DAT_FIELD_IDS.notGivenReason] = "Select why DAT was not given.";
    }
    return errors;
  }

  if (dat.sensitivityTestDone) {
    if (!dat.testResult && R.testResult) {
      errors[DAT_FIELD_IDS.testResult] = "Select the sensitivity test result.";
    }
    if (dat.testResult === "hypersensitive" && dat.preTreatmentGiven) {
      if (R.preTreatments && dat.preTreatments.length === 0) {
        errors[DAT_FIELD_IDS.preTreatments] =
          "Select at least one pre-treatment.";
      }
      if (
        dat.preTreatments.includes("other") &&
        R.otherPreTreatment &&
        !dat.otherPreTreatment.trim()
      ) {
        errors[DAT_FIELD_IDS.otherPreTreatment] =
          "Specify the other pre-treatment.";
      }
    }
  }

  if (R.manufacturer && !dat.manufacturer.trim()) {
    errors[DAT_FIELD_IDS.manufacturer] = "Enter the manufacturer of DAT.";
  }
  if (dat.manufacturer.trim() && R.batchLot && !dat.batchLot.trim()) {
    errors[DAT_FIELD_IDS.batchLot] = "Enter the Batch/Lot No. of DAT.";
  }

  if (!dat.administrationDate.trim()) {
    if (R.administrationDate)
      errors[DAT_FIELD_IDS.administrationDate] =
        "Enter the DAT administration date.";
  } else {
    const dateError = validateDatDate(dat.administrationDate, true);
    if (dateError) errors[DAT_FIELD_IDS.administrationDate] = dateError;
  }

  if (!dat.administrationMode) {
    if (R.administrationMode)
      errors[DAT_FIELD_IDS.administrationMode] = "Select IV or IM.";
  } else if (!(["iv", "im"] as string[]).includes(dat.administrationMode)) {
    errors[DAT_FIELD_IDS.administrationMode] =
      "Select a valid mode of administration.";
  }

  if (!dat.doseUnits.trim()) {
    if (R.doseUnits)
      errors[DAT_FIELD_IDS.doseUnits] = "Enter the dose administered (units).";
  } else if (
    !/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(dat.doseUnits.trim()) ||
    !Number.isFinite(Number(dat.doseUnits)) ||
    Number(dat.doseUnits) <= 0
  ) {
    errors[DAT_FIELD_IDS.doseUnits] = "Enter a positive number of units.";
  }

  if (dat.sideEffectsOccurred) {
    if (R.sideEffects && dat.sideEffects.length === 0) {
      errors[DAT_FIELD_IDS.sideEffects] = "Select at least one side effect.";
    }
    if (
      dat.sideEffects.includes("other") &&
      R.otherSideEffect &&
      !dat.otherSideEffect.trim()
    ) {
      errors[DAT_FIELD_IDS.otherSideEffect] = "Describe the other side effect.";
    }
  }

  if (!dat.infusionContinued && R.infusionContinued) {
    errors[DAT_FIELD_IDS.infusionContinued] = "Select Yes or No.";
  }
  return errors;
}

const TREATMENT_VALIDATION_RULES: readonly ValidationRule[] = [
  {
    id: TREATMENT_FIELD_IDS.antibioticsAdministered,
    validate: ({ treatment }) =>
      treatment.antibioticsAdministered === "yes" ||
      treatment.antibioticsAdministered === "no" ||
      treatment.antibioticsAdministered === null
        ? null
        : "Select a valid therapy response.",
  },
  {
    when: ({ treatment }) => treatment.antibioticsAdministered === "yes",
    validateFields: ({ treatment }) => validateRows(treatment.antibioticRows),
  },
  {
    when: ({ treatment }) => isDATInformationAvailable(treatment.dat),
    validateFields: ({ treatment }) => validateDAT(treatment.dat),
  },
];

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/validation/vitals.validation.ts
// ----------------------------------------------------------------------------

type NumericKey = "heartRate" | "respiratoryRate" | "oxygenSaturation";
type NumericFormat = "integer" | "unsignedDecimal" | "signedDecimal";

const NUMBER_PATTERNS: Record<NumericFormat, RegExp> = {
  integer: /^\d+$/,
  unsignedDecimal: /^(?:\d+(?:\.\d+)?|\.\d+)$/,
  signedDecimal: /^-?(?:\d+(?:\.\d+)?|\.\d+)$/,
};

function validateNumericValue(
  value: string,
  label: string,
  format: NumericFormat,
  required: boolean,
): string | null {
  const trimmed = value.trim();
  if (!trimmed) return required ? `${label} is required.` : null;
  if (!NUMBER_PATTERNS[format].test(trimmed)) {
    return format === "integer"
      ? "Enter a non-negative whole number."
      : "Enter a valid numeric value.";
  }
  return Number.isFinite(Number(trimmed))
    ? null
    : "Enter a finite numeric value.";
}

function numericRule(
  key: NumericKey,
  label: string,
  format: NumericFormat,
): ValidationRule {
  return {
    id: VITALS_FIELD_IDS[key],
    validate: ({ vitals }: DiphtheriaFormData) => {
      if (key === "oxygenSaturation" && vitals.oxygenSaturationNotMeasured)
        return null;
      const error = validateNumericValue(
        vitals[key],
        label,
        format,
        VITALS_REQUIRED[key],
      );
      if (error) return error;
      if (key === "oxygenSaturation" && vitals.oxygenSaturation.trim()) {
        const percentage = Number(vitals.oxygenSaturation);
        if (percentage < 0 || percentage > 100)
          return "Enter a percentage from 0 to 100.";
      }
      return null;
    },
  };
}

function validateBloodPressure(vitals: Vitals): string | null {
  if (vitals.bloodPressureNotMeasured) return null;
  const value = vitals.bloodPressure.trim();
  if (!value)
    return VITALS_REQUIRED.bloodPressure ? "Blood pressure is required." : null;
  const match = /^(\d+)\s*\/\s*(\d+)$/.exec(value);
  if (!match) return "Enter systolic/diastolic values (e.g., 120/80).";
  return null;
}

const VITALS_VALIDATION_RULES: readonly ValidationRule[] = [
  numericRule("heartRate", "Heart rate", "integer"),
  numericRule("respiratoryRate", "Respiratory rate", "integer"),
  {
    id: VITALS_FIELD_IDS.temperature,
    validate: ({ vitals }) => {
      if (vitals.temperatureNotMeasured) return null;
      // Preserve support for old C-valued records while the UI converts them.
      if (vitals.temperatureUnit !== "C" && vitals.temperatureUnit !== "F") {
        return "Invalid temperature unit.";
      }
      return validateNumericValue(
        vitals.temperature,
        "Temperature",
        "signedDecimal",
        VITALS_REQUIRED.temperature,
      );
    },
  },
  {
    id: VITALS_FIELD_IDS.bloodPressure,
    validate: ({ vitals }) => validateBloodPressure(vitals),
  },
  numericRule("oxygenSaturation", "O₂ saturation", "unsignedDecimal"),
  {
    id: VITALS_FIELD_IDS.avpu,
    validate: ({ vitals }) => {
      const choices: AVPU[] = Array.isArray(vitals.avpu)
        ? vitals.avpu
        : typeof vitals.avpu === "string"
          ? [vitals.avpu as AVPU]
          : [];
      if (choices.length === 0)
        return VITALS_REQUIRED.avpu
          ? "Select at least one AVPU response."
          : null;
      if (
        new Set(choices).size !== choices.length ||
        choices.some(
          (choice) => !AVPU_OPTIONS.some((option) => option.value === choice),
        )
      ) {
        return "Select valid, non-duplicated AVPU responses.";
      }
      if (choices.includes("unresponsive") && choices.length > 1) {
        return "Unresponsive cannot be selected with another response.";
      }
      return null;
    },
  },
];

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/DiphtheriaInvestigationForm.tsx
// ----------------------------------------------------------------------------

// Vaccination inputs and validation are owned by the existing shared NDSS module.

interface DiphtheriaInvestigationFormProps extends Omit<
  DiphtheriaFormProviderProps,
  "children" | "implementedSections"
> {
  facilityOptions?: readonly FacilityOption[];
  facilityLoading?: boolean;
  facilityLoadError?: string | null;

  renderTravelHistory?: TravelHistoryRenderer;
  validateTravelHistory?: TravelHistoryValidator;

  // Values supplied by the shared NDSS registration form.
  dateOfBirth?: string | null;
  sex?: string | null;

  showJsonPreview?: boolean;
  onSubmit?: DiphtheriaSubmitHandler;
}

const EMPTY_FACILITIES: readonly FacilityOption[] = [];

const IMPLEMENTED_SECTIONS: readonly FormSectionKey[] = SECTION_DEFINITIONS.map(
  (section) => section.id,
);

interface TravelHistorySlotProps {
  bridge: TravelHistoryBridge;
  renderTravelHistory?: TravelHistoryRenderer;
}

function TravelHistorySlot({
  bridge,
  renderTravelHistory,
}: TravelHistorySlotProps) {
  const { fieldError } = useDiphtheriaFormValues();

  const error = fieldError(TRAVEL_HISTORY_FIELD_ID);

  return (
    <Box
      id={TRAVEL_HISTORY_FIELD_ID}
      tabIndex={-1}
      role="group"
      aria-label="Travel History"
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${TRAVEL_HISTORY_FIELD_ID}-helper` : undefined}
      sx={{
        width: "100%",
        minWidth: 0,
        borderRadius: "6px",
        outline: error ? "1px solid" : "none",
        outlineColor: "error.main",
        outlineOffset: "2px",
      }}
    >
      {renderTravelHistory ? (
        renderTravelHistory(bridge)
      ) : (
        <Typography
          variant="body2"
          sx={{
            color: "#718096",
            fontSize: "1rem",
          }}
        >
          The external Travel History module has not yet been integrated.
          However, keep in mind that the Travel History field is required within
          14 days of symptom onset for all cases. Please ensure that this
          information is considered and recorded in the system
        </Typography>
      )}

      <FieldError id={TRAVEL_HISTORY_FIELD_ID} message={error} />
    </Box>
  );
}

function DiphtheriaInvestigationForm({
  value,
  defaultValue,
  onChange,
  onSubmit,
  readOnly = false,
  validationRules,

  facilityOptions = EMPTY_FACILITIES,
  facilityLoading = false,
  facilityLoadError = null,

  renderTravelHistory,
  validateTravelHistory,

  dateOfBirth,
  sex,

  showJsonPreview = false,
}: DiphtheriaInvestigationFormProps): ReactNode {
  const identificationRules = useMemo(
    () =>
      createIdentificationValidationRules({
        dateOfBirth,
        sex,
      }),
    [dateOfBirth, sex],
  );

  const travelRule = useMemo(
    () =>
      createTravelHistoryValidationRule({
        hasRenderer: Boolean(renderTravelHistory),
        validator: validateTravelHistory,
      }),
    [renderTravelHistory, validateTravelHistory],
  );

  const rules = useMemo(
    () => [
      ...identificationRules,
      ...VITALS_VALIDATION_RULES,
      ...BACKGROUND_VALIDATION_RULES,
      travelRule,
      ...CLINICAL_VALIDATION_RULES,
      ...TREATMENT_VALIDATION_RULES,
      ...(validationRules ?? []),
    ],
    [identificationRules, travelRule, validationRules],
  );

  const renderTravelSlot = useCallback(
    (bridge: TravelHistoryBridge): ReactNode => (
      <TravelHistorySlot
        bridge={bridge}
        renderTravelHistory={renderTravelHistory}
      />
    ),
    [renderTravelHistory],
  );

  return (
    <DiphtheriaFormProvider
      value={value}
      defaultValue={defaultValue}
      onChange={onChange}
      readOnly={readOnly}
      validationRules={rules}
      implementedSections={IMPLEMENTED_SECTIONS}
    >
      <Stack
        spacing={2}
        sx={{
          width: "100%",
          minWidth: 0,
        }}
      >
        <Stack
          component="section"
          aria-label="Diphtheria Case Investigation Form"
          spacing={1.5}
          sx={{
            minWidth: 0,
            width: "100%",
          }}
        >
          {SECTION_DEFINITIONS.map(({ id, title, number }) => (
            <SectionHeader
              key={id}
              id={id}
              title={title}
              number={number}
              rightContent={
                id === "clinical" ? <ClinicalOnsetHeaderField /> : undefined
              }
            >
              {id === "identification" ? (
                <CaseIdentificationSection
                  dateOfBirth={dateOfBirth}
                  sex={sex}
                />
              ) : id === "vitals" ? (
                <VitalsSection />
              ) : id === "background" ? (
                <BackgroundInformationSection
                  facilityOptions={facilityOptions}
                  facilityLoading={facilityLoading}
                  facilityLoadError={facilityLoadError}
                  renderTravelHistory={renderTravelSlot}
                />
              ) : id === "vaccination" ? (
                <VaccinationHistorySection />
              ) : id === "clinical" ? (
                <ClinicalDetailsSection
                  facilityOptions={facilityOptions}
                  facilityLoading={facilityLoading}
                  facilityLoadError={facilityLoadError}
                />
              ) : id === "treatment" ? (
                <TreatmentInformationSection />
              ) : null}
            </SectionHeader>
          ))}
        </Stack>

        <FormSubmit validationRules={rules} onSubmit={onSubmit} />

        {showJsonPreview && <FormJsonPreview />}
      </Stack>
    </DiphtheriaFormProvider>
  );
}

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/components/diphtheria/constants/mockFacilities.ts
// ----------------------------------------------------------------------------

/**
 * Development-only fixtures.
 * These are NOT official DGHS facility identifiers.
 *
 * Replace this data at the application boundary when the
 * approved DGHS facility provider becomes available.
 */
const MOCK_FACILITIES: readonly FacilityOption[] = [
  {
    id: "mock-facility-001",
    name: "Demo Healthcare Facility A",
  },
  {
    id: "mock-facility-002",
    name: "Demo Healthcare Facility B",
  },
  {
    id: "mock-facility-003",
    name: "Demo Healthcare Facility C",
  },
];

// ----------------------------------------------------------------------------
// ORIGINAL SOURCE: src/pages/DiphtheriaDemoPage.tsx
// ----------------------------------------------------------------------------

export default function DiphtheriaDemoPageBackend() {
  const savedInvestigation = useRef<{
    id: string;
    etag: string;
  } | null>(null);

  const submitToBackend = useCallback(
    async (data: DiphtheriaFormData): Promise<string> => {
      const previous = savedInvestigation.current;

      const result = previous
        ? await updateDiphtheriaInvestigation(previous.id, data, previous.etag)
        : await createDiphtheriaInvestigation(data);

      savedInvestigation.current = {
        id: result.investigation.id,
        etag: result.etag,
      };

      const action = previous ? "Updated" : "Created";

      return (
        `${action} successfully. ` +
        `Diphtheria investigation saved to local PostgreSQL. ` +
        `Investigation UUID: ${result.investigation.id}. ` +
        `Created: ${new Date(result.investigation.createdAt).toLocaleString()}. ` +
        `Last updated: ${new Date(result.investigation.updatedAt).toLocaleString()}.`
      );

      // Development diagnostics only; never log patient data.
      if (import.meta.env.DEV) {
        console.info(
          "Saved Diphtheria investigation ID:",
          result.investigation.id,
        );
      }
    },
    [],
  );

  return (
    <Box
      component="main"
      sx={{
        boxSizing: "border-box",
        width: "100%",
        minWidth: 0,
        px: { xs: 1, sm: 2, md: 3 },
        py: { xs: 2, md: 3 },
        bgcolor: "#FFFFFF",
      }}
    >
      <Box
        sx={{
          width: "100%",
          maxWidth: 1160,
          minWidth: 0,
          mx: "auto",
        }}
      >
        <Typography
          component="h1"
          variant="h5"
          sx={{
            color: "#0A2850",
            fontWeight: 700,
            fontSize: {
              xs: "1.15rem",
              sm: "1.4rem",
            },
          }}
        >
          Diphtheria Case Investigation Form
        </Typography>

        <Typography
          variant="body2"
          sx={{
            color: "#6E8097",
            mt: 0.5,
          }}
        >
          NDSS frontend development preview
        </Typography>

        <Box sx={{ mt: 2 }}>
          <DiphtheriaInvestigationForm
            facilityOptions={MOCK_FACILITIES}
            onSubmit={submitToBackend}
            showJsonPreview
          />
        </Box>
      </Box>
    </Box>
  );
}
