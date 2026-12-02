// How you comment code in JavaScript. commas can be used to separate multiple values in a single console.log statement.
// or you can use the plus sign to concatenate strings and variables together.
console.log("Hello World." + "this is a monday.", 12)

// 3 main variable delaration keywords in JavaScript: var, let, const
var legacyTrackingCode = "UA-12345678-1"; // var is function scoped and can be redeclared and updated
let statusString = "packed"; // let is block scoped and can be updated but not redeclared
const pi = 3.14; // const is block scoped and cannot be updated or redeclared

console.log(legacyTrackingCode, statusString, pi)

// Seven primitives in JavaScript: string, number, boolean, null, undefined, symbol, bigint
const weightKg = 18.4; // number - 2 ** 53
const name = "Alice"; // string
const isStudent = true; // boolean


const favoriteColor = null; // null
console.log(typeof favoriteColor) // object - this is a known bug in JavaScript, null is not an object but typeof returns object
let emailAddress; // undefined - a placeholder for a variable that has not been assigned a value yet
console.log(typeof emailAddress)

// you will see these extremely sparingly
const id = Symbol("id"); // symbol
const largeNumber = 12345678901234567890n; // bigint 

/**
 * conditions, 
 * conditional statements, 
 * ternary operator, 
 * if else statements, 
 * switch statements
 */
const orderValue = 900;

// In a ternary/ifelse statement, there are multiple operators to choose from to evalute a condition.
// <, >, <=, >=, ==, ===, !=, !==
// conditional operators: ||, &&, !
/**
 * && - AND operator - returns true if both conditions are true, otherwise returns false
 * || - OR operator - returns true if either condition is true, otherwise returns false
 * ! - NOT operator - returns true if the condition is false, otherwise returns false
 */
//                 boolean expression ? true         : false
const orderStatus = orderValue > 1000 && isStudent ? "high value" : "low value"; // ternary operator

/** 
 * Ternary operator are most readable when used for simple conditions,
 * if else statements are more readable when used for complex conditions
 */

if (orderValue > 1000) {
    console.log("high value");
} else {
    console.log("low value");
}

// ?? (nullish coalescing operator)
let termPeriod = null; 
let defaultTermPeriod = 12;
let finalTermPeriod = termPeriod ?? defaultTermPeriod; // default value

let paymentTermDays;
paymentTermDays ??= 30; // if paymentTermDays is null or undefined, assign 30 to it

// ||= assigns only when the left hand side false; &&= assigns only when the left hand side is true

// Strings
const exId = 1115; // '' or "" can be used to declare a string, but '' is more common
// type coercion - JavaScript will automatically convert the number to a stringwhen using the + operator with a number
console.log('+ 1:', exId + 1) // typecasting the string to a number using Number() function
// JavaScript will automatically convert the string to a number when using the - operator with a number
console.log('- 1:', exId - 1)


/**
 * Truthy and Falsy values in JavaScript
 * different values, objects and declarations can be evaluated as true or false in a boolean context
 */
console.log('falsy: ', Boolean(0), Boolean(''), Boolean(null), Boolean(undefined), Boolean(NaN)) // false  
console.log('truthy: ', Boolean(1), Boolean('hello'), Boolean([]), Boolean({}), Boolean(function(){})) // true

let balance = 0;
if (balance) {
    console.log("balance is truthy");
} else {
    console.log("balance is falsy");
}

let string1 = "Brandon Vanek"

const employee = {
    // properties - key value pairs that describe the object
    id: "EMP-12345",
    name: string1, 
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
}

const employee2 = {
    // properties - key value pairs that describe the object
    id: "EMP-12345",
    name: string1,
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
}
// . operator is used to access properties of an object, [] operator is used to access properties of an object using a variable
console.log(employee.name, employee.title, employee.address.city, employee.skills[0])

// == loose equality (does type coercion), === strict equality (does not do type coercion)
const sameRecord = employee; // same reference to the same object in memory
console.log("Same object:", sameRecord == employee) 
console.log("Different object same values:", employee2.name === employee.name) 

//template literals - use backticks `` to create a string that can span multiple lines and can include variables using ${variable}
const result = `Employee ${employee.name} is a ${employee.title} in the ${employee.department} department.`
let ex = "lorem ipsum dolor sit amet consectetur adipiscing elit eos ut et nulla dolore minus sunt ut imperdiet cupiditate ut qui expedita magna et distinctio assumenda ex anim assumenda odio do nisi anim deserunt consequatur ducimus distinctio dolorem est quos proident elit proident amet labore nostrud facere atque ullamco do quibusdam" // crtl-shift-p toggle text wrap
console.log(result)

// alternate way of doing conditional statements is using a switch statement, which is more readable when there are multiple conditions to evaluate
const dayOfWeek = "Wednesday";
switch (dayOfWeek) { // switch statements continue evaluating cases until a break statement is encountered, or the end of the switch statement is reached
    case "Monday":
        console.log("It's Monday!");
        break;
    case "Tuesday":
        console.log("It's Tuesday!");
        break;
    // ... more cases
    default:
        console.log("It's some other day.");
}

/**
 * loops - for, while, do while, for in, for of
 * for - loops through a block of code a number of times
 * while - loops through a block of code while a specified condition is true
 */
let totalMs = 0;
// three elements of a for loop: initialization, condition, increment/decrement
for (let i = 0; i < 10; i++) {
    totalMs += 1000; // add 1000 milliseconds to totalMs
    console.log("Total milliseconds:", totalMs)
}

const responseTimesMs = [100, 200, 300, 400, 500];

for (const ms of responseTimesMs) { // for of loop - loops through the values of an iterable object (array, string, etc.
    console.log("Response time:", ms)
}

for (const property in employee) { // for in loop - loops through the properties of an object
    console.log("Property:", property, "Value:", employee[property])
}

let randomNum = Math.floor(Math.random() * 10); // generate a random number between 0 and 9
while (randomNum !== 5) { // non-deterministic loo
    randomNum = Math.floor(Math.random() * 10); // generate a random number between 0 and 9
    console.log("Random number:", randomNum)
}

console.log("----------------------------------")

// do while loop - loops through a block of code at least once, and then continues looping while a specified condition is true
let randomNum2 = Math.floor(Math.random() * 10); // generate a random number between 0 and 9
do {
    randomNum2 = Math.floor(Math.random() * 10); // generate a random number between 0 and 9
    console.log("Random number:", randomNum2)
} while (randomNum2 !== 5); // continue looping while the random number is not 5