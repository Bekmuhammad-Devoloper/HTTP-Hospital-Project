const uuid = require('uuid')

class Medicine {
    constructor(name, manufacturer, price, stock_quantity, prescription_required) {
        this.id = 'med_' + uuid.v4();
        this.name=name;
        this.manufacturer=manufacturer;
        this.price=price;
        this.stock_quantity=stock_quantity;
        this.prescription_required=prescription_required;
    }
}

module.exports={Medicine}