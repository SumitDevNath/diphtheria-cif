"""Synthetic frontend data; never use real patient identifiers in tests."""
from copy import deepcopy
from uuid import uuid4

def new_form():
    blank={"selected":[],"customOptions":[],"otherSelected":False,"otherDraft":""}
    return {
        "identification":{"motherName":"","occupation":None,"ethnicity":None,
                          "pregnancyStatus":None,"examinationDate":"","schoolName":""},
        "vitals":{"heartRate":"","respiratoryRate":"","temperature":"",
                  "temperatureUnit":"F","temperatureNotMeasured":False,
                  "bloodPressure":"","bloodPressureNotMeasured":False,
                  "oxygenSaturation":"","oxygenSaturationNotMeasured":False,
                  "avpu":[]},
        "background":{"contactKnownCase":None,"contactDetails":"",
                      "contacts":[{"id":str(uuid4()),"name":"","age":"","address":"","contactNumber":""}],
                      "householdSize":"","caregiversTreated":None,
                      "similarIllnessInFamily":"no","similarIllnessDetails":"",
                      "healthcareVisit":"no","healthcareVisitDate":"",
                      "healthcareFacility":None,"travelHistory":None},
        "vaccination":{"available":False,"source":None,"doses":None,"lastVaccinationDate":""},
        "clinical":{"onsetDate":"","symptoms":deepcopy(blank),"signs":deepcopy(blank),
                    "complications":deepcopy(blank),"comorbidConditions":deepcopy(blank),
                    "hospitalVisitAvailable":False,"hospital":None,"visitDate":"",
                    "admissionDate":"","hospitalRecordNumber":""},
        "treatment":{"antibioticsAdministered":"no",
                     "antibioticRows":[{"id":str(uuid4()),"medication":"",
                                        "medicationOrigin":None,"administrationRoute":None,
                                        "startDate":"","endDate":""}],
                     "dat":{"informationAvailable":True,"given":None,"notGivenReason":None,
                            "sensitivityTestDone":False,"testResult":None,
                            "preTreatmentGiven":False,"preTreatments":[],"otherPreTreatment":"",
                            "manufacturer":"","batchLot":"","administrationDate":"",
                            "administrationMode":None,"doseUnits":"","sideEffectsOccurred":False,
                            "sideEffects":[],"otherSideEffect":"","infusionContinued":None}}
    }

def complete_form():
    v=new_form()
    v["identification"].update({"occupation":"Healthcare worker", "ethnicity":"Free text ethnicity"})
    v["vitals"].update({"heartRate":"80", "respiratoryRate":"20",
                        "temperature":"98.6", "bloodPressure":"120/80",
                        "oxygenSaturation":"98.5", "avpu":["alert","voice"]})
    v["background"]["contactKnownCase"]="no"
    v["clinical"]["onsetDate"]="26-11-2026"
    for k,label in (("symptoms","Fever"),("signs","Stridor"),
                    ("complications","Shock"),("comorbidConditions","Measles")):
        v["clinical"][k]["selected"]=[label]
    v["treatment"]["dat"]["given"]="no"
    return v
