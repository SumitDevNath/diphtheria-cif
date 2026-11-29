# Diphtheria Case Investigation Form (CIF)
## Revised Section-Wise Field Characteristics and Conditional Requirements

**Document date:** 26 November 2026  
**Purpose:** Updated functional requirements for the NDSS Diphtheria-specific frontend and shared-component handoff.  
**Source of requirements:** The three newly supplied changes for More Case Information, Vitals, and Background Information, followed by the last agreed specifications for the remaining sections.  
**Status:** Requirements specification, **not** a confirmation that the running TSX implementation has already been updated.

### General interaction and validation standards

- Preserve the established React/TypeScript/MUI design, responsive spacing, field components, Context state shape where compatible, and Submit-only error handling.
- Show a red asterisk only for a field that is mandatory under the currently active condition. Fields hidden by a conditional rule must not block submission.
- Yes/No or Yes/No/Unknown choices begin unanswered unless a requirement explicitly sets a default. Clicking the selected choice again leaves it selected; another choice may replace it. Unselected choices may look muted, but must remain selectable.
- Ordinary toggle switches begin OFF, with OFF treated as valid, unless expressly overridden. **DAT information availability begins ON.**
- The main section headings retain their contextual MUI icons. Numbered questions use compact classic numbering (`1.`, `2.`, and so forth). Labels and numbers must not shift when validation messages appear.
- Numeric controls must reject invalid/non-numeric input, while retaining the established data validations and ranges. A blank optional field is allowed, but an invalid entered value is not.
- **Priority rule:** The newly stated field types and visibility take precedence over older specifications. Previously agreed rules not addressed by these changes are carried forward and explicitly identified where clarification is needed.

---

## 1. More Case Information

**Section title:** More Case Information.

The revised requirement explicitly identifies **three fields, each rendered as a text field** (not a selection dropdown):

| Field | Control | Content and behavior | Required-field status |
|---|---|---|---|
| Occupation | Single-line free-text input | User enters the occupation, e.g., Teacher, Student, or another occupation. | Retain the previously configured required-field rule unless business owners revise it. |
| School/Madrasha Name | Single-line free-text input | Display between Occupation and Ethnicity when visible. Previously required for Teacher/Student; retain that condition provisionally. | Conditional under the earlier Teacher/Student rule; confirm if now always visible or optional. |
| Ethnicity | Single-line free-text input | User types ethnicity; no predefined dropdown is required by the new specification. | Retain the previously configured required-field rule unless revised. |

**Layout:** Occupation → School/Madrasha Name → Ethnicity on desktop, using the existing responsive arrangement. The School/Madrasha Name field follows Occupation immediately whenever visible.

**Date of Examination:** Not part of the More Case Information UI, as previously agreed. Other demographic information such as Date of Birth and Sex continues to originate from the common NDSS form. Earlier Pregnancy Status and Mother's Name rules are **not listed among these three revised fields**; do not allow any non-rendered field to remain an invisible submission blocker.

**Implementation handoff:** Existing backend property names may remain unchanged even when labels and input types change. A switch from an ethnicity dropdown to free text must be supported by the receiving API/schema.

---

## 2. Vitals

**Total top-level fields: six.** The first **five are numeric measurements**. The sixth, **AVPU**, is a four-choice multi-select checkbox group, not a numeric input.

| No. | Field | Input and presentation | Conditions / validation |
|---|---|---|---|
| 1 | Heart Rate | Number input; beats per minute | Valid non-negative/clinically permitted whole number using the existing validation constraints; required as previously configured. |
| 2 | Respiratory Rate | Number input; breaths per minute | Valid whole number using the existing validation constraints; required as previously configured. |
| 3 | Temperature | Number input; **Fahrenheit (°F) only** | Include **Not measured**. When checked, numeric entry is hidden or disabled and is not required. |
| 4 | Blood Pressure | Numeric **Systolic** and **Diastolic** boxes under the single label **Blood Pressure** | Include **Not measured**. Preserve the existing combined blood-pressure payload format if the backend contract requires it. Do not display `(120/80)` in the field label. |
| 5 | Oxygen Saturation | Number input; percentage (%) | Include **Not measured**; when measured, the value must be between 0 and 100. |
| 6 | AVPU | Four checkboxes, shown in one horizontal row on wider screens | At least one response as previously configured; allow multiple selections except for Unresponsive. |

### AVPU choices and exclusivity

- **Alert**
- **Voice response**
- **Pain response**
- **Unresponsive**

Alert, Voice response, and Pain response may be selected in any combination. If the user selects **Unresponsive**, all three other responses must immediately be cleared. While Unresponsive is selected, the other checkboxes must be disabled/unavailable. Deselecting Unresponsive makes them available again.

**Presentation:** Use checkboxes rather than a dropdown. Keep the four options side by side on desktop, with larger readable labels; make the group responsive on narrow screens without hiding any choice.

**Not measured:** This explicit option applies to Temperature, Blood Pressure, and Oxygen Saturation only. It must take precedence over a required numeric entry. Heart Rate, Respiratory Rate, and AVPU do not receive a Not measured choice under the present requirements.

**Validation:** Numeric values must follow the previously established valid ranges, and the form must not treat `0` or a numeric string as blank merely because it is falsy. Errors should still appear at Submit.

---

## 3. Background Information

### 1. Contact with known case of Diphtheria / similar illness within 10 days prior to illness

- **Input:** Yes / No / Unknown choice buttons.
- **Required:** Yes, under the existing requirement.
- **Layout:** Question and choice buttons side by side, with a compact gap and without spreading the buttons to the far right.
- **When No or Unknown:** Do not reveal the dependent background questions or require their values.
- **When Yes:** Reveal the following **six follow-up areas**:

| Follow-up area | Field type | Required status and conditions |
|---|---|---|
| A. Contact Details | Repeatable contact records | Optional; individual field values are not mandatory. |
| B. Travel History | External shared-module integration | No local fields or missing-module validation during standalone frontend development. |
| C. Number of persons living in the residence | Numeric count | Required when contact history is Yes; use a valid non-negative whole number. |
| D. Number of accompanying care givers treated with antibiotics? | Single-select 0, 1, 2, 3, 3+ | Optional; `0`, `3+`, and unanswered are valid. |
| E. Other people with similar illness in the family? | Toggle and conditional details | Light-blue toggle card. Earlier corrected rule: additionally reveal only after residence count has an answer; clarification pending. |
| F. Attended health care facility in last 10 days? | Toggle and conditional visit details | Light-blue toggle card, shown when contact history is Yes. |

### A. Contact Details

Replace any old single “Enter contact details” textarea with repeatable records. Each record has four inputs:

| Field | Type | Required | Desktop sizing |
|---|---|---|---|
| Name | Text field | No | Medium width |
| Age | Number input (whole number, ≥ 0) | No | Narrow |
| Address | Text field | No | Widest |
| Contact Number | Text field | No | Narrow |

Support **Add Contact** and **Remove Contact**. The contact records are independent. The row layout must remain responsive; no contact field is mandatory just because Contact History was answered Yes.

### B. Travel History — external module

Keep the existing developer integration slot instead of duplicating the reusable Travel History form. The user-facing Submit action must not fail merely because the shared module is not yet connected.

**Instruction for the integrating team:** The shared Travel History data must be considered and recorded **within 14 days of symptom onset for all cases**, as stated in the agreed business requirement. Define ownership, validation, and payload mapping when the NDSS reusable module is connected.

### C. Number of persons living in the residence

A non-negative whole-number field. Use **residence**, not **household**, in the label. Required while Question 1 is Yes. An answer here is the previously agreed additional condition for displaying the similar-illness toggle.

### D. Number of accompanying care givers treated with antibiotics?

Optional single-choice dropdown with **0, 1, 2, 3, 3+**. Default is unanswered. A Clear selection control may remain. Present alongside the residence count on desktop when space permits.

### E. Other people with similar illness in the family?

Light-blue toggle card, OFF initially. If ON, show the **Details of similar illness** multiline text field with the same **white input background** as other text inputs. The detail is required only while ON. If OFF, the detail is hidden and not required.

**Visibility detail to confirm:** An earlier explicit correction required this toggle to remain hidden until the residence count is entered, whereas the new instruction lists it as one of six areas after Contact History = Yes. This draft preserves the earlier residence-count dependency until explicitly withdrawn.

### F. Attended health care facility in last 10 days?

Light-blue toggle card, OFF initially. If ON, reveal:

- **Date of visit:** Required date field, ordinary form date format, no future date.
- **Healthcare facility:** Required existing facility selector/autocomplete.

If OFF, neither dependent field is required. Position this card beside the similar-illness card on desktop when both are visible.

### Background layout and validation

Use the latest DAT-inspired bordered white container, compact numbered questions, subtle dividers, and nested follow-up indentation. Keep all conditions synchronized between rendering and Submit-only validation. Preserve previous Yes/No/Unknown choice behavior and the Context API data mapping.

---

## 4. Vaccination History — Shared-Module Integration Only

**Do not recreate Vaccination History inputs in the Diphtheria frontend.** The shared NDSS Vaccination History module has already been developed. Leave an integration note or placeholder, and do not register disease-specific duplicate required-field validation while the shared module is not connected.

**Information required by the reusable module/integration contract:**

| Information | Expected control / behavior |
|---|---|
| Vaccination history available | Availability toggle/choice; when unavailable, dependent fields need not be completed. |
| Source of history | Card or History. |
| Number of diphtheria-containing vaccine doses | Numeric dose count covering relevant DPT/Pentavalent/Td history. A value of zero is valid. |
| Date of last vaccination | Date value required under the earlier shared-module rule when recorded doses are greater than zero; no future date. |

These are **handoff requirements** for the shared module, not controls to display or validate twice in the Diphtheria-specific form. Ownership, payload mapping, and exact reuse of the shared module must be settled during NDSS integration.

---

## 5. Clinical Details

### Clinical onset

- **Date of onset of fever and sore throat:** Required date input placed in the **Clinical Details header** beside the heading, retaining the established aligned desktop layout. Ordinary date format DD-MM-YYYY; future date prohibited.

### Four clinical multi-select groups

Each group is a responsive checkbox card with a meaningful MUI icon, compact heading, predefined options, and the existing **Other/custom option** mechanism. At least **one selected item in each group** is required under the inspected current validator.

| Group | Available predefined options |
|---|---|
| **Symptoms** | Fever; Sore throat; Difficulty swallowing; Difficulty breathing; Nasal regurgitation; Bloody nasal discharge; Ear discharge; Drooling of saliva; Change in voice; Swollen neck; Skin ulcers. |
| **Signs** | Pseudomembrane; Gross cervical lymphadenopathy; Chest indrawing; Fast breathing rate; Stridor; Central cyanosis; Fast heart rate; Decreased capillary refill (>3 s); Weakness; Lethargy; Restlessness. |
| **Complications** | Respiratory distress; Shock; Irregular heart rate; Peripheral neuritis/neuropathy; Kidney failure; Cutaneous necrotic lesions. |
| **Comorbid conditions** | Malnutrition; Measles; Acute watery diarrhoea; HIV suspected; Tuberculosis suspected; Jaundice; Pregnancy. |

**Other/custom rule:** Allow specifying and adding a custom value, then selecting it. Reject blank or duplicate custom values and unfinished “Other” selections under the existing validation logic.

### Hospital / Facility Visit Details

- The left side of the header displays **Hospital / Facility Visit Details**.
- On the right, in the **same row on desktop**, display a compact **“Is hospital visit details available?”** question with its toggle. Keep the question and toggle close together, using the same visual approach as the Antibiotic Therapy Record header.
- Availability toggle is **OFF initially**, is optional, and collapses its fields when OFF.

| Field when enabled | Control | Required |
|---|---|---|
| Name of hospital/facility | Facility selector/autocomplete | Yes |
| Date of Visit | DD-MM-YYYY date field; no future dates | Yes |
| Date of Admission | DD-MM-YYYY date field; no future dates when entered | **No** |
| Hospital Record No. | Text field | **No** |

All four inputs remain hidden/exempt from required-field validation when the hospital-visit toggle is OFF.

---

## 6. Treatment Information

The Treatment Information section contains **two independent, visually separated bordered subsections**:

1. **Antibiotic Therapy Record**
2. **Diphtheria Antitoxin (DAT)**

Neither subsection’s visibility/availability switch may control or hide the other subsection.

### 6A. Antibiotic Therapy Record

- **Subsection heading:** Antibiotic Therapy Record.
- **Header control:** “Administered antibiotic therapy?” and its toggle positioned together on the **right**, opposite the subsection title on the left, within a single desktop header row.
- **Availability:** Toggle initially **OFF**. OFF is valid; no antibiotic rows need to be completed.
- **Card design:** Own outlined rounded container, matching the DAT subsection boundary.
- **When ON:** Display the existing repeatable medication records; begin with one row and add further rows only through **+ Add Row**. Remove Row is available when multiple rows exist.

| Antibiotic record field | Control | Required while record is active |
|---|---|---|
| Medication | Predefined medication selector with Other/custom name option | **Yes** |
| Administration Route | Dropdown: Oral, IV, IM | **Yes** |
| Start Date | DD-MM-YYYY date | **No** |
| End Date | DD-MM-YYYY date | **No** |

**Rules:**

- Do not allow a duplicate medication within active rows; custom medication names must be explicitly specified.
- Antibiotic **Start and End Dates can be blank**. Both allow **future dates** (the sole specified exception to ordinary no-future-date restrictions).
- If both dates are provided, **End Date must be on or after Start Date**.
- All active records follow the existing Submit-only validation and dynamic row behavior.

### 6B. Diphtheria Antitoxin (DAT)

- **Subsection heading:** Diphtheria Antitoxin (DAT).
- **Header control:** “Diphtheria Antitoxin (DAT) information available?” and a toggle in the header, visually comparable to the antibiotic section.
- **Default:** DAT information-availability toggle is **ON initially** (explicit exception to the normal OFF default).
- **When OFF:** All DAT questions are hidden and **no DAT question is required**.
- **When ON:** Display the questions below. **Question 1 is mandatory**. Other fields are optional unless a dependent field is revealed by the ON state of Question 2 or Question 6, as detailed below.
- **Design:** DAT-style outlined container, classic compact numbering, dividers, and the restored light-blue toggle-card design for Questions 2 and 6. These two cards are **50% width on desktop**, full width on mobile.

#### 1. DAT treatment given?

- **Control:** Yes/No choice buttons, initially unanswered.
- **Required:** **Yes, only when DAT information-availability is ON.**
- Keep the question and answer buttons close together on the same row where space permits.
- **If No:** Show **Why DAT was not given**, with a dropdown containing **DAT not available** and **Referred**. Preserve the restored side-by-side label and dropdown design and stable label alignment when a validation message appears. Under the latest instruction that only Question 1 is always mandatory, the reason dropdown is **optional**.
- **If Yes:** Show Questions 2 through 7.

#### 2. Sensitivity test done?

- **Control:** Light-blue toggle card, initially OFF; card occupies 50% of available desktop width.
- **When ON:** Show **Test results**, a **mandatory** dropdown: **Hypersensitive** or **No reaction**.
- **If Hypersensitive:** Show **Pre-treatment given?** toggle, initially OFF.
- **If pre-treatment ON:** Require **at least one** of: **Antihistamine; Steroid; Adrenaline; Other**.
- **If Other selected:** Require an **Other pre-treatment (specify)** text field.
- **If pre-treatment OFF:** No pre-treatment details are mandatory.
- **If Sensitivity test OFF:** No test-result or pre-treatment response is mandatory.

#### 3. Manufacturer of DAT

- **Control:** Text field; **optional**.
- **If a manufacturer is entered:** Reveal **Batch/Lot No. of DAT** text field; this remains **optional**.
- The pair can appear in two responsive columns.

#### 4. DAT administration

- **Date of DAT administration:** Optional **DD/MM/YY** date field; future dates not allowed if entered.
- **Mode of administration:** Optional dropdown, **IV** or **IM**.
- Display side by side on desktop, stacking on mobile.

#### 5. Dose administered (units)

- **Control:** Numeric text input; **optional**.
- If filled, the dose must be a **positive number**.

#### 6. Side effects of DAT?

- **Control:** Light-blue toggle card, initially OFF; card occupies 50% desktop width.
- **When ON:** Require **at least one** side effect: **Anaphylaxis; Febrile reaction; Other**.
- **If Other selected:** Require **Other side effect (describe)** text field.
- **When OFF:** No side-effect selection or description is mandatory.

#### 7. DAT infusion continued?

- **Control:** Yes/No choice buttons; **optional**.
- Display label and buttons close together and vertically aligned, in the same row where possible.

**DAT summary of required rules:** DAT availability OFF → none. DAT availability ON → Question 1 only, unless Question 2 or Question 6 has been switched ON, in which case its displayed follow-up selection becomes mandatory. Nested “Other” specifications become mandatory only when selected. Invalid entered dates or doses remain invalid even though their fields are optional.

---

## 7. Final Layout and Interaction Standards

| Element | Agreed behavior |
|---|---|
| Main section headings | Meaningful MUI icons; consistent text/icon vertical alignment. |
| Numbered question headings | Classic 1., 2., 3. presentation; compact distance between number and question text. |
| Background and DAT grouped questions | Bordered white containers; soft dividers; nested follow-ups when appropriate. |
| Background Q4/Q5 and DAT Q2/Q6 | Light-blue rounded toggle cards; consistent internal spacing and white text fields. |
| DAT Q2/Q6 | Half width at desktop sizes; full width on mobile. |
| Choice-button rows | Question and answers side by side, without excessive horizontal space between them. |
| Choice selections | Selected choice cannot be cleared with a second click; another choice can replace it. Muted unselected options remain interactive. |
| Validation messages | Shown on Submit; label positions remain stable whether the message is visible or not. |
| Repeatable contact and antibiotic rows | Add/Remove controls; preserve individual row data and identity. |
| JSON / backend handoff | Preserve the existing Context state and backend-facing data representation, including blood-pressure formatting and conditional values. |

---

## 8. Integration Notes and Reconciliation Checks

These points should be reviewed during final integration, rather than silently changing the requested behavior:

1. **Demographic scope:** The revised More Case Information section explicitly names three text fields. Earlier Pregnancy Status and Mother’s Name requirements are not included in these three fields. Check that hidden or retired fields cannot cause submit-time errors; agree any shared-form ownership before backend integration.
2. **School visibility:** Earlier requirements displayed School/Madrasha Name only for a Teacher or Student occupation. The new requirement changes the field to text but does not explicitly revoke that visibility rule. This document carries the condition forward pending confirmation.
3. **Background Question 4:** The earlier final correction made Q4 visible only after the residence count (Q2) is answered. The new statement says six follow-up areas appear after contact history is Yes. This document treats Q4 as one of those areas but keeps its extra Q2 visibility condition; confirm if it should instead appear immediately.
4. **External Travel History:** The missing module must not block current submission. The **14-day-from-onset** information requirement is an integration requirement, not a locally implemented questionnaire or validation rule at present.
5. **External Vaccination History:** Do not duplicate UI or validation; the reusable NDSS component is responsible for its own data and conditional requirements.
6. **Facility options:** Development mock facilities are not official DGHS facility identifiers; final integration must supply approved facility data.
7. **Date conventions:** Ordinary dates use DD-MM-YYYY; DAT administration uses DD/MM/YY; antibiotic start/end dates are optional and future dates are permitted.
8. **Backend contract:** Any new or extended state structures (contact records, AVPU selections, Not measured flags, DAT availability) must be mapped to the approved NDSS backend APIs before deployment.

---

**Document use:** A frontend acceptance checklist and shared reference for the Diphtheria CIF UI, validation parity, and NDSS module integration. It is a requirements document, not executable code.
