const uuid = require('uuid')

class MedicalRecord {
    constructor(patient_id, doctor_id, visit_date, diagnosis, treatment, status) {
        this.id = 'rec_' + uuid.v4();
        this.patient_id = patient_id;
        this.doctor_id = doctor_id;
        this.visit_date = visit_date;
        this.diagnosis = diagnosis;
        this.treatment = treatment;
        this.status = status;
    }
}

module.exports = { MedicalRecord }