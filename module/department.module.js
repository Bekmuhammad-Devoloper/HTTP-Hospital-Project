const uuid = require('uuid')

class Departments {
    constructor(name, description, head_doctor_id, phone, floor, created_at) {
        this.id = 'dept_' + uuid.v4();
        this.name = name;
        this.description = description;
        this.head_doctor_id = head_doctor_id;
        this.phone = phone;
        this.floor = floor;
        this.created_at = created_at;
    }
}

module.exports = { Departments }