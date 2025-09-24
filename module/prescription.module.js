const uuid = require('uuid')

class Prescription {
    constructor(medical_record_id, medicine_id, dosage, frequency, duration) {
        this.id = 'pres_' + uuid.v4();
        this.medical_record_id = medical_record_id;
        this.medicine_id = medicine_id;
        this.dosage = dosage;
        this.frequency = frequency;
        this.duration = duration;
    }
}

module.exports = { Prescription }