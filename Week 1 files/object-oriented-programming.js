class Shipment {

    // Member fields by declaring variables in the class
    // the # symbol is used to declare private fields in JavaScript classes
    #status = 'created';
    #weightKg;
    #scans = [];

    static MAX_WEIGHT_KG = 1000;

    constructor(trackingId, origin, destination, weightKg) {
        this.trackingId = trackingId;
        this.origin = origin;
        this.destination = destination;
        // this assignment runs the setter method for weightKg, which validates the value before assigning it to the private field #weightKg
        this.weightKg = weightKg; 
    }

    get status() {
        return this.#status;
    }

    get weightKg() {
        return this.#weightKg;
    }

    set weightKg(value) {
        if (!Number.isFinite(value) || value <= 0 || value > Shipment.MAX_WEIGHT_KG) {
            throw new Error(`Weight must be a positive number less than ${Shipment.MAX_WEIGHT_KG}, got ${value}`);
        }
        this.#weightKg = value;
    }

    // static factory method to create a Shipment instance from a record object
    static fromRecord(record) {
        return new Shipment(
            record.trackingId.trim().toUpperCase(), 
            record.origin.trim(), 
            record.destination.trim(), 
            Number(record.weightKg)
        );
    }

    recordScan(location) {
        if (this.#status === 'delivered') {
            throw new Error(`Cannot record scan for delivered shipment ${this.trackingId}`);
        }
        this.#scans.push(location);
        this.#status = 'in-transit';
    }

    deliver() {
        if (this.#status !== 'in-transit') {
            throw new Error(`${this.trackingId} cannot be delivered from ${this.#status}`);
        }
        this.#status = 'delivered';
    }

    describe() {
        const route = `${this.origin} -> ${this.destination}`;
        return `${this.trackingId} ${route}, ${this.#weightKg} kg, ${this.#status}, scans: ${this.#scans.length}`;
    }

    // JSON.stringify calls toJSON(), so private state leaves as JSON only on the class's terms.
    toJSON() {
        return { trackingId: this.trackingId, weightKg: this.#weightKg, status: this.#status, scans: [...this.#scans] };
    }
}

const toDenver = new Shipment("SHP-12345", "Memphis", "Denver", 18.5);
toDenver.recordScan("Memphis");
toDenver.recordScan("Kansas City");
toDenver.deliver();
console.log(toDenver.describe());


const fromExport = Shipment.fromRecord({
    trackingId: "SHP-54321",
    origin: "Los Angeles",
    destination: "Chicago",
    weightKg: "25.0"
})
console.log(fromExport.describe());


/**
 * Inheritance - a class can extend another class, inheriting its properties and methods, and adding new ones or overriding existing ones.
 */
class InternationalShipment extends Shipment {

    constructor(trackingId, origin, destination, weightKg, customsCode) {
        super(trackingId, origin, destination, weightKg);
        this.customsCode = customsCode;
    }

    // override methods by redeclaring them in the subclass
    describe() {
        return `${super.describe()}, customs: ${this.customsCode}`;
    }

    toJSON() {
        return { ...super.toJSON(), customsCode: this.customsCode };
    }
}

const toToronto = new InternationalShipment("SHP-67890", "New York", "Toronto", 12.0, "C123");
toToronto.recordScan("New York Hub");
console.log(toToronto.describe());
console.log(JSON.stringify(toToronto));
// instanceof checks
console.log(toToronto instanceof InternationalShipment); // true
console.log(toToronto instanceof Shipment); // true
console.log(toToronto instanceof Object); // true

// polymorphism - the ability of different classes to be treated as instances of the same class through a common interface, allowing for code that can work with objects of different types in a uniform way.
const manifest = [toDenver, fromExport, toToronto];
for (const shipment of manifest) console.log(shipment.describe()); // calls the appropriate describe() method for each shipment, demonstrating polymorphism