from copy import deepcopy
from datetime import date
from uuid import uuid4
import pytest
from pydantic import ValidationError
from app.schemas.diphtheria import DiphtheriaSubmitRequest
from app.validation.diphtheria import SubmissionContext, SubmissionValidationError, validate_submission
from tests.fixtures_diphtheria import complete_form, new_form

TODAY=date(2026,11,29)

def check(payload):
    model=DiphtheriaSubmitRequest.model_validate(payload)
    validate_submission(model,context=SubmissionContext(today=TODAY))
    return model

def invalid(payload):
    with pytest.raises(SubmissionValidationError) as info:
        check(payload)
    return info.value.errors

def test_full_frontend_default_wire_schema():
    assert DiphtheriaSubmitRequest.model_validate(new_form()).vitals.avpu==[]

def test_valid_final_local_submission_without_shared_ndss_modules():
    assert check(complete_form()).treatment.dat.informationAvailable is True

def test_clean_contract_does_not_have_legacy_or_shared_module_keys():
    form = check(complete_form()).model_dump()
    assert set(form) == {"identification", "vitals", "background", "clinical", "treatment"}
    assert "motherName" not in form["identification"]
    assert "examinationDate" not in form["identification"]
    assert "temperatureUnit" not in form["vitals"]
    assert "contactDetails" not in form["background"]

@pytest.mark.parametrize("ethnicity", ["bengali", "tribal-national", "non-national"])
def test_ethnicity_accepts_exact_three_values(ethnicity):
    data = complete_form()
    data["identification"]["ethnicity"] = ethnicity
    assert check(data).identification.ethnicity == ethnicity

@pytest.mark.parametrize("ethnicity", ["other", "Bengali", "custom", "tribal national"])
def test_ethnicity_rejects_other_values(ethnicity):
    data = complete_form()
    data["identification"]["ethnicity"] = ethnicity
    with pytest.raises(ValidationError):
        DiphtheriaSubmitRequest.model_validate(data)

def test_school_required_only_for_teacher_or_student():
    d=complete_form();d['identification']['occupation']='Teacher'
    assert 'identification-schoolName' in invalid(d)
    d['identification']['schoolName']='Model School'
    check(d)

def test_vital_not_measured_and_zero_are_valid():
    d=complete_form()
    d['vitals'].update({'temperatureNotMeasured':True,'temperature':'',
                       'bloodPressureNotMeasured':True,'bloodPressure':'',
                       'oxygenSaturationNotMeasured':True,'oxygenSaturation':'',
                       'heartRate':'0','respiratoryRate':'0'})
    check(d)

def test_avpu_unresponsive_exclusivity():
    d=complete_form();d['vitals']['avpu']=['alert','unresponsive']
    assert 'vitals-avpu' in invalid(d)

def test_invalid_optional_numeric_input_rejected():
    d=complete_form();d['vitals']['oxygenSaturation']='101'
    assert 'vitals-oxygenSaturation' in invalid(d)

def test_contacts_optional_but_entered_age_numeric():
    d=complete_form();d['background'].update({'contactKnownCase':'yes','householdSize':'0',
                                                'contacts':[{'id':str(uuid4()),'name':'',
                                                             'age':'','address':'','contactNumber':''}]})
    check(d)
    d['background']['contacts'][0]['age']='five'
    assert any(k.endswith('-age') for k in invalid(d))

def test_contact_ids_unique():
    d=complete_form();d['background'].update({'contactKnownCase':'yes','householdSize':'1'})
    d['background']['contacts'].append(deepcopy(d['background']['contacts'][0]))
    assert 'background-contacts' in invalid(d)

def test_background_household_and_toggle_conditions():
    d=complete_form();d['background'].update({'contactKnownCase':'yes','householdSize':''})
    assert 'background-householdSize' in invalid(d)
    d['background'].update({'householdSize':'1','similarIllnessInFamily':'yes'})
    assert 'background-similarIllnessDetails' in invalid(d)

def test_hospital_availability_and_optional_admission_date():
    d=complete_form();d['clinical']['hospitalVisitAvailable']=True
    keys=invalid(d)
    assert 'clinical-hospital' in keys and 'clinical-visitDate' in keys
    d['clinical'].update({'hospital':{'id':'test','name':'Test Facility'}, 'visitDate':'26-11-2026'})
    check(d)

def test_antibiotic_dates_optional_and_future_allowed():
    d=complete_form();d['treatment'].update({'antibioticsAdministered':'yes',
        'antibioticRows':[{'id':str(uuid4()),'medication':'Penicillin',
                           'medicationOrigin':'predefined','administrationRoute':'oral',
                           'startDate':'31-12-2027','endDate':'01-01-2028'}]})
    check(d)
    d['treatment']['antibioticRows'][0]['endDate']='30-12-2027'
    assert any(k.endswith('endDate') for k in invalid(d))

def test_antibiotic_duplicate_names_rejected():
    d=complete_form();row={'id':str(uuid4()),'medication':'Penicillin',
                             'medicationOrigin':'predefined','administrationRoute':'oral',
                             'startDate':'','endDate':''}
    d['treatment'].update({'antibioticsAdministered':'yes','antibioticRows':[row,
      {**row,'id':str(uuid4()),'medication':' PENICILLIN '}]})
    assert any('medication' in x for x in invalid(d))

def test_dat_optional_when_availability_off():
    d=complete_form();d['treatment']['dat'].update({'informationAvailable':False,'given':None})
    check(d)

def test_dat_given_mandatory_when_available():
    d=complete_form();d['treatment']['dat']['given']=None
    assert 'treatment-dat-given' in invalid(d)

def test_dat_nested_other_and_sensitivity_rules():
    d=complete_form();dat=d['treatment']['dat'];dat.update({'given':'yes',
      'sensitivityTestDone':True, 'testResult':'hypersensitive',
      'preTreatmentGiven':True,'preTreatments':['other']})
    assert 'treatment-dat-otherPreTreatment' in invalid(d)
    dat['otherPreTreatment']='Test synthetic answer'
    check(d)

def test_dat_date_format_and_positive_dose():
    d=complete_form();dat=d['treatment']['dat'];dat.update({'given':'yes',
      'administrationDate':'31/02/26','doseUnits':'-2'})
    keys=invalid(d)
    assert 'treatment-dat-administrationDate' in keys
    assert 'treatment-dat-doseUnits' in keys
    dat.update({'administrationDate':'26/11/26','doseUnits':'1500'})
    check(d)

def test_clinical_custom_option_exact_shape():
    d=complete_form();d['clinical']['symptoms'].update({'selected':['Fever','Example'],
      'customOptions':['Example'], 'otherSelected':True})
    check(d)

def test_invalid_dmy_onset_rejected():
    d=complete_form();d['clinical']['onsetDate']='31-02-2026'
    assert 'clinical-onsetDate' in invalid(d)

def test_strict_schema_rejects_unknown_fields():
    d=complete_form();d['unknown']='field'
    with pytest.raises(ValidationError):DiphtheriaSubmitRequest.model_validate(d)


def test_dat_dose_is_ascii_positive_whole_number_only():
    d = complete_form()
    d['treatment']['dat']['given'] = 'yes'
    for invalid_value in ('abc', '-25', '+25', '25.5', '1e4', '25 units', '১২৩'):
        d['treatment']['dat']['doseUnits'] = invalid_value
        assert 'treatment-dat-doseUnits' in invalid(d), invalid_value
    d['treatment']['dat']['doseUnits'] = '10000'
    check(d)


def test_contact_age_accepts_ascii_digits_only():
    d = complete_form()
    d['background'].update({'contactKnownCase': 'yes', 'householdSize': '1'})
    contact = d['background']['contacts'][0]
    for invalid_value in ('2.5', '+2', '-2', '2e1', '2 years', '১২'):
        contact['age'] = invalid_value
        assert any(k.endswith('-age') for k in invalid(d)), invalid_value
    contact['age'] = '20'
    check(d)


def test_dates_reject_nondigits_except_required_format_separators():
    d = complete_form()
    d['clinical']['onsetDate'] = '17abc11-2026'
    assert 'clinical-onsetDate' in invalid(d)
    d['clinical']['onsetDate'] = '17-11-2026'
    check(d)
    d['treatment']['dat']['given'] = 'yes'
    d['treatment']['dat']['administrationDate'] = '17/11/2A'
    assert 'treatment-dat-administrationDate' in invalid(d)
    d['treatment']['dat']['administrationDate'] = '17/11/26'
    check(d)
