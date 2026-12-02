/**
 * A function is a collection of statements that perform a particular task/calculation. 
 * also a value, you can pass a function as an argument to another function, and return a function from another function.
 */
function calculatePay(hoursWorked, hourlyRate) {
    console.log("Calculating pay... hoursWorked:", hoursWorked, "hourlyRate:", hourlyRate);
    var pay = hoursWorked * hourlyRate;
    return pay;
}
let pay = calculatePay; // when you add (), you are CALLING the function, when you don't add (), you are just assigning the function to a variable
// console.log("Pay:", pay(40, 15));
/**
 * arrow function - concise way to write a function that does not need to be stored for reuse.
 * It can also be easily used as something called a "callback function".
 */

// This is an example of a callback function, which is a function that is passed as an argument to another function and is executed after the outer function has completed.
function calculatePayComplex(calculate, hoursWorked = 40, hourlyRate = 15) {
    return calculate(hoursWorked, hourlyRate)
}

// calculatePayComplex(calculate)
let complexPay = calculatePayComplex((hoursWorked, hourlyRate) => {
    // console.log("Calculating pay... hoursWorked:", hoursWorked, "hourlyRate:", hourlyRate);
    let pay;
    if (hoursWorked > 40) {
        pay = (40 * hourlyRate) + ((hoursWorked - 40) * hourlyRate * 1.5); // overtime pay is 1.5 times the hourly rate for hours worked over 40
    }
    else {
        pay = hoursWorked * hourlyRate;
    }
    return pay;
}, 1, 1);
// console.log("Complex Pay:", complexPay);

/**
 * Higher order functions - a function that takes another function as an argument or returns a function as a result.
 * foreach - calls an arrow function once per element, passing the element and its index
 * map - a new array with one result per element in the same order.
 * filter - a new array holding only the elements the arrow returns true for.
 */

// sample input: line items for a single purchase order, each with a quantity and unit price
// JSON - JavaScript Object Notation
const lineItems = [ // a list of objects
  { sku: 'TNR-BLK-HY', description: 'High-yield black toner', quantity: 20, unitPrice: 139, backordered: false },
  { sku: 'PPR-A4-500', description: 'A4 copy paper, 500 sheets', quantity: 40, unitPrice: 6.5, backordered: false },
  { sku: 'LBL-THERM-4X6', description: 'Thermal shipping labels', quantity: 12, unitPrice: 24, backordered: true },
  { sku: 'MON-27-4K', description: '27-inch 4K monitor', quantity: 3, unitPrice: 329, backordered: false },
  { sku: 'CBL-USBC-2M', description: 'USB-C cable, 2 m', quantity: 25, unitPrice: 9.75, backordered: false },
  { sku: 'HDS-WL-PRO', description: 'Wireless headset', quantity: 6, unitPrice: 119, backordered: true },
];

// foreach
lineItems.forEach(
    (item, index) => {
        // console.log(`${index + 1}. ${item.sku.padEnd(14)} x${item.quantity}`)
    }
)

// map
const lineItemTotals = lineItems.map(item => item.quantity * item.unitPrice);
// console.log("Line item totals:", lineItemTotals);

// filter
const backorderedItems = lineItems.filter((item) => item.backordered);
// console.log("Backordered items:", backorderedItems);

// chaining higher order functions
// lineItems
//     .filter((item) => item.backordered)
//     .map(item => item.quantity * item.unitPrice)
//     .forEach((total, index) => console.log(`Backordered item ${index + 1} total: $${total.toFixed(2)}`));



/**
 * Closures - a closure is a function that has access to its own scope, the outer function's scope, and the global scope. A closure can be used to create private variables and functions.
 */
function makeIdGenerator(prefix) {
    let next = 1; // this variable is private to the makeIdGenerator function
    
    // the returned function is a closure that has access to the next variable in the outer function's scope
    // REMEMBER: the returned arrow function keeps next and prefix in memory, alive after the function returns. This is a closure.
    
    return () => {
        const id = `${prefix}-${String(next).padStart(4, '0')}`;
        next++;
        return id;
    }
}

const nextPoId = makeIdGenerator("PO"); // completely separate instances of the makeIdGenerator function
const nextInvoiceId = makeIdGenerator("INV");
// console.log(nextPoId(), nextPoId(), nextInvoiceId(), nextPoId(), nextInvoiceId());

/**
 * Currying - is a technique of evaluating functions with multiple arguments, into a sequence of functions with a single argument.
 */
// (rate, amount, name) => {} normal function
// (rate) => (amount) => (name) => {} curried function

// function add(a, b) {
//     return a + b;
// }

// console.log(add(2)); // 5

const add = a => b => a + b; // curried function
const addTwo = add(2); // b => 2 + b
// console.log(addTwo(3)); // 5

const greet = greeting => name => `${greeting}, ${name}!`; // curried function

const greetHello = greet("Hello");
const greetBye = greet("Goodbye");

// console.log(greetHello("Alice")); // Hello, Alice!
// console.log(greetBye("Bob")); // Goodbye, Bob!

const withTax = (rate) => (amount) => Math.round(amount * (1 + rate) * 100) / 100; // curried function

const withTexasTax = withTax(0.0825); // 8.25% sales tax in Texas function
// console.log(withTexasTax(100)); // 108.25
// console.log(withTax(0.0825)(100)); // 108.25



// sample input
const tickets = [
  { id: 'INC-30101', status: 'open', priority: 'P2' },
  { id: 'INC-30102', status: 'resolved', priority: 'P1' },
  { id: 'INC-30103', status: 'open', priority: 'P1' },
  { id: 'INC-30104', status: 'open', priority: 'P3' },
];

const filterBy = (field) => (value) => (record) => record[field] === value; // curried function

const byStatus = filterBy("status");
const isOpen = byStatus("open");

// console.log("INC-30101 open?", isOpen(tickets[0]), "INC-30102 open?", isOpen(tickets[1]));

// console.log(tickets.filter(isOpen).map(ticket => ticket.id)); // ['INC-30101', 'INC-30103', 'INC-30104']

/**
 * Destructuring - new constants named after the properties of an object.
 * Spread - copies the properties of an object into a new object, or the elements of an array into a new array.
 * Rest - collects the remaining properties of an object into a new object, or the remaining elements of an array into a new array.
 * ?.
 */
const employee = {
    // properties - key value pairs that describe the object
    sku: "EMP-12345",
    employeeName: "Brandon Vanek", 
    title: "principal architect",
    manager: "Valerie Braun",
    annualSalary: 1000000000000000000000000000000000000000000000,
    department: "Engineering",
    phone: "555-555-5555",
    skills: ["JavaScript", "React", "Node.js", "AWS", "Docker"],
    address: {
        street: "123 Main St",
        city: "San Francisco",
    }
};
// destructuring object 
const { sku, employeeName, title, manager, address, skills: [a, b, ...restSkills], ...additionalProps } = employee; // destructuring assignment
console.log("Destructured employee:", sku, employeeName, title, manager, address, a);

console.log(additionalProps, restSkills); 

const newEmploee = { ...employee, status: "active", email:"bvanek@skillstorm.com" }; // spread operator to create a new object with additional properties

// rest operator to collect the remaining properties of an object into a new object
function addMany(a, ...numbers) {
    return numbers.reduce((sum, number) => sum + number, 0);
}
let arr = [1,2,3,4,5]
console.log("addMany:", addMany(...arr)); // 15

