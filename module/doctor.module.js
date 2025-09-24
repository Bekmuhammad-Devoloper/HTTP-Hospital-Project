const uuid = require('uuid')

class Doctor {
    constructor(first_name, last_name, specialization, phone, email, department_id, license_number, is_head) {
        this.id = 'doc_' + uuid.v4();
        this.first_name = first_name;
        this.last_name = last_name;
        this.specialization = specialization;
        this.phone = phone;
        this.email = email;
        this.department_id = department_id;
        this.license_number = license_number;
        this.is_head = is_head;
    }
}

module.exports = { Doctor }