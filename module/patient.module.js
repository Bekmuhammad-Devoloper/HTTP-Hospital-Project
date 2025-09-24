const uuid = require('uuid')

class Patient {
    constructor(first_name, last_name, birth_date, gender, phone, address, blood_type) {
        this.id = 'pat_' + uuid.v4()
        this.first_name = first_name;
        this.last_name = last_name;
        this.birth_date = birth_date;
        this.gender = gender;
        this.phone = phone;
        this.address = address;
        this.blood_type = blood_type;
    }
}

module.exports = { Patient }
