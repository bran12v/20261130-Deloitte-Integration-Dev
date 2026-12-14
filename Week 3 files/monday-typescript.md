# Week 03 Monday — Learn TypeScript on the Timesheet Data

## Objective

This week you rebuild last week's dashboard in Angular, and Angular is written in TypeScript. Today you learn the language, on your own, in about two hours.

The handout teaches one idea at a time. Each lesson says what the idea is, gives you a few lines to type and run, and asks you to predict what the type checker will say before you ask it. Then a **Your turn** has you use the idea to write part of a real file. The handout gives you the requirements and a way to check your work. It does not give you the answer.

By the end you have written two files yourself. `models.ts` is a typed description of everything the timesheet API returns. `summary.ts` prints the dashboard's three figures through those types. Tomorrow's lecture copies your `models.ts` into the Angular app, so the last exercise checks it.

## Why Types First

| Day | What you build |
|-----|----------------|
| Monday | TypeScript: `models.ts` and `summary.ts`, run with Node |
| Tuesday | An Angular app that shows the 64 engagements through components |
| Wednesday | The app calls the API, and gets pages with their own addresses |
| Thursday | The log-time form, and tests |
| Friday | Angular Material, and one place that handles every failed request |

The timesheet code from the last two weeks has lines whose only job is to defend against a value that is not the kind of thing it looks like. These four are in the class repository now:

| A line in the code | File | What it defends against |
|--------------------|------|-------------------------|
| `hours: Number(data.get('hours')),` | `timesheet-portal/js/log-time.js` | A form hands back text, and the API wants a number |
| `if (typeof raw !== 'string') return 'unknown';` | `timesheet-service/lib/normalize.js` | A status that is not text at all |
| `hours: billing?.hours ?? 0` | `timesheet-portal/js/dashboard.js` | An engagement with no billing row |
| `(Number(a[key]) \|\| 0)` | `timesheet-portal/js/dashboard.js` | A budget stored as the text `"3230"`, or not stored at all |

Each line is correct. JavaScript asked for none of them. Leave one out and nothing objects, until a page shows a wrong value or stops. Somebody has to know that the defence is needed, at every place the value is used.

A type checker makes that knowledge part of the code. You say once what kind of value something is, and the checker reports every place that forgets, while you type and before anything runs. Today you will see it report all four:

| Leave out | The checker says | Where you see it |
|-----------|------------------|------------------|
| The `Number(...)` around text | `Type 'string' is not assignable to type 'number'` | Exercise 1 |
| The `typeof` check | `'raw' is of type 'unknown'` | Exercise 4 |
| The `?? 0` | `Type 'number \| undefined' is not assignable to type 'number'` | Exercise 5 |
| The `Number(...)` on a budget | `Operator '+' cannot be applied to types 'number' and 'string \| number'` | Exercise 7 |

**TypeScript** is JavaScript plus types. Every JavaScript program you have written is already valid TypeScript. You add **annotations** that say what kind of value something is (`hours: number`), and a program called the **type checker** compares every use of the value against them. Java developers get the compiler errors they are used to. Python developers know the idea from type hints checked by mypy.

## How to Use This Handout

- **Type the examples.** They are short, and typing them is how the syntax becomes familiar. VS Code underlines a mistake in red as you type, which is the checker at work.
- **Predict before you run.** When a step says **Predict**, decide what will happen and only then run the command. A wrong prediction teaches more than a right one.
- **Three files.** `scratch.ts` is for lessons and experiments, and you replace its contents many times. `models.ts` and `summary.ts` are the files you keep.
- **Two commands.** `npx tsc --noEmit` checks every `.ts` file in the folder, and prints nothing when there are no errors. `node scratch.ts` runs one file.
- **`NOTES.md`.** Each exercise ends with one question. Write your answers there.

## Prerequisites

- Node.js 24.15 or later, or 26.x. Exercise 1 checks it and says what to do if yours is older.
- VS Code.
- Two files that came with this handout: `engagements-snapshot.json` and `check-models.ts`. Leave `check-models.ts` closed until Exercise 8. It is the test for your work.
- From earlier weeks: `import` and `export`, `filter`, `map`, and `reduce`, `Map` and `Set`, `typeof`, `?.` and `??`, classes (Week 01), and importing a JSON file (Week 02). No TypeScript is assumed.

> **Where to do this work.** Make a new folder named `ts-primer`, outside `timesheet-service/` and `timesheet-portal/`. Keep it when you are done: tomorrow's lecture copies `models.ts` and the snapshot out of it.

## Common Gotchas

| Symptom | Fix |
|---------|-----|
| `This is not the tsc command you are looking for` | You ran `npx tsc` in a folder where TypeScript is not installed. Change to `ts-primer/` and run it again. |
| `npx tsc -v` prints `Version 7.` and some number | You installed TypeScript without the version. Run `npm install typescript@6.0.3 --save-exact --save-dev` again. |
| `tsc` reports errors in `scratch.ts` that belong to an earlier lesson | `tsc` checks every `.ts` file in the folder. Replace the contents of `scratch.ts` as the current step says. |
| `node file.ts` works but `npx tsc --noEmit` reports errors | Expected. Node never checks types. A step is done only when `tsc` prints nothing. |
| `error TS7006: Parameter 'x' implicitly has an 'any' type` | A function parameter has no type. Write one after its name: `(x: number)`. |
| `error TS1005: '}' expected`, and Node says `ERR_INVALID_TYPESCRIPT_SYNTAX` | A closing `}` is missing, usually at the end of the interface above the line named. |
| `error TS1484: 'Engagement' is a type and must be imported using a type-only import` | Write `type` in front of the name inside the braces: `import { type Engagement } from './models.ts'`. |
| `SyntaxError: The requested module './models.ts' does not provide an export named 'Engagement'` | Either the same missing `type`, or `models.ts` does not `export` that name. |
| `error TS2835: Relative import paths need explicit file extensions`, or Node says `ERR_MODULE_NOT_FOUND` | Write the extension: `'./models.ts'`, not `'./models'`. Ignore the hint that suggests `.js`. |
| `error TS1543`, or Node says `ERR_IMPORT_ATTRIBUTE_MISSING` | A JSON import needs `with { type: 'json' }` after the path. |
| `error TS18046: 'raw' is of type 'unknown'` | You used a value before proving what it is. Check `typeof raw` first. |
| `error TS2564: Property 'label' has no initializer and is not definitely assigned in the constructor` | A class field is declared, and the constructor never gives it a value. Assign it: `this.label = label;`. |
| `SyntaxError [ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX]` | You used an `enum`, or `readonly` or `private` inside a constructor's parameter list. Node cannot run either. Use a union of strings, and declare class fields above the constructor. |
| `ng : File ...\ng.ps1 cannot be loaded because running scripts is disabled on this system` (Windows) | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, then open a new terminal. |
| `'ng' is not recognized`, right after the install | Close the terminal and open a new one. |
| `npm error code EACCES` during `npm install -g` (macOS, Linux) | Run the same command with `sudo` in front. |

---

## Exercise 1: Two Tools: Node Runs, `tsc` Checks

**Goal:** Set up a TypeScript project, and see that running a file and checking it are two different jobs done by two different programs.

**Estimated time:** 12 minutes.

### Set up the project

1. **Check Node.** Tomorrow's Angular CLI refuses to start on Node older than 24.15.

   ```bash
   node -v
   ```

   You should see `v24.15.0` or later, or any `v26`. If yours is older, run the Node 26 LTS installer from nodejs.org now (the same installer as Week 01; it upgrades in place), then close the terminal and open a new one.

2. **Create the project.** Make the folder, turn it into an ES module package, and install TypeScript at the program's version. Then copy `engagements-snapshot.json` into `ts-primer/`.

   ```bash
   mkdir ts-primer
   cd ts-primer
   npm init -y
   npm pkg set type=module
   npm install typescript@6.0.3 --save-exact --save-dev
   npx tsc -v
   ```

   `npm init -y` prints the `package.json` it wrote, which says `"type": "commonjs"`; the next command changes that. The last command prints:

   ```
   Version 6.0.3
   ```

   - `--save-exact` writes `"6.0.3"` with no `^`, so a later install cannot drift. The version matters: npm's newest TypeScript is 7, and Angular 22 rejects it.
   - `--save-dev` lists TypeScript under `devDependencies`. It is a tool that checks your code, like a linter. Nothing imports it when the program runs.
   - `tsc` is the TypeScript compiler, which contains the type checker. `npx tsc` runs the copy installed in this project.

3. **Configure the checker.** Open `ts-primer/` in VS Code and create `tsconfig.json`. This is configuration, not something to learn by heart; the table says what each line is for.

   ```json
   {
     "compilerOptions": {
       "strict": true,
       "target": "es2024",
       "module": "nodenext",
       "noEmit": true,
       "allowImportingTsExtensions": true,
       "erasableSyntaxOnly": true,
       "verbatimModuleSyntax": true,
       "resolveJsonModule": true
     },
     "include": ["*.ts"]
   }
   ```

   | Option | What it does |
   |--------|--------------|
   | `strict` | Turns on the checks that matter most. Exercise 7 switches it off once to show what it buys. |
   | `target` | The JavaScript version the checker assumes. ES2024 covers everything Node runs. |
   | `module: nodenext` | Checks imports the way Node resolves them: a relative import needs its file extension. |
   | `noEmit` | `tsc` only checks. It writes no `.js` files, because Node runs the `.ts` files itself. |
   | `allowImportingTsExtensions` | Permits `from './models.ts'`, the path Node needs. |
   | `erasableSyntaxOnly` | Rejects the few TypeScript features that Node cannot run (an Aside in Exercise 6). |
   | `verbatimModuleSyntax` | Makes you mark an import that is only a type with `type` (Exercise 3). |
   | `resolveJsonModule` | Lets a `.ts` file import a `.json` file and work out the types of its contents. |
   | `include` | The files to check: every `.ts` file in this folder. |

### Lesson: an annotation is checked by `tsc`, and ignored by Node

Create `scratch.ts` with two lines:

```ts
const hours: number = '7.5';
console.log(hours + 1);
```

`: number` is an **annotation**. It is a promise that `hours` holds a number. The value on the right is text, so the promise is false, and VS Code already shows a red underline under `hours`.

**Predict.** What does each of these two commands do with a file whose promise is false?

```bash
node scratch.ts
npx tsc --noEmit
```

Node prints:

```
7.51
```

`tsc` prints:

```
scratch.ts(1,7): error TS2322: Type 'string' is not assignable to type 'number'.
```

Node ran the file. Node runs TypeScript by deleting the annotations and executing what is left, which is plain JavaScript: `const hours = '7.5'`. It checks nothing, and `7.51` is text joined to a number. That is what `readForm` in `log-time.js` prevents when it wraps the hours field in `Number(...)`. Only `tsc` checks, and `tsc` runs nothing.

```
              scratch.ts  (TypeScript)
              │                    │
     npx tsc --noEmit         node scratch.ts
     checks every type        deletes the types,
     runs nothing             runs what is left,
                              checks nothing
```

Read the error from left to right. `scratch.ts(1,7)` is the file, line 1, column 7. `TS2322` is a code you can search for. The message follows. You will read many of these today, and they all have this form.

### Your turn 1

1. Change line 1 so that both commands agree: `tsc` prints nothing, and Node prints `8.5`.
2. Add these two lines at the end. **Predict** what each command will do, and write your prediction in a new file, `NOTES.md`. Then run both.

   ```ts
   const consultantId: string = 1042;
   console.log(consultantId.toLowerCase());
   ```

> **Aside — types are erased.** Types exist only for the checker. When the code runs they are gone, as Python's type hints are, and as Java's generic type parameters are. So nothing at run time stops a JSON response from holding text where your annotation says number: the checker reads your source code, and the response arrives later. Data from outside still needs a real check in code that runs. You write one in Exercise 4.

**Checkpoint:** `npx tsc -v` prints `Version 6.0.3`. In Your turn 1, `tsc` reports `scratch.ts(3,7): error TS2322: Type 'number' is not assignable to type 'string'.` Node prints `8.5`, then stops at line 4 with `TypeError: consultantId.toLowerCase is not a function`.

**Why it works:** the checker and the runtime are separate programs. `tsc` proved line 3 wrong without running anything. Node found the same mistake one line later, as a crash, and only because that line ran. Tomorrow the Angular CLI runs the checker for you on every save.

**In `NOTES.md`:** your prediction for Your turn 1, and whether it was right.

---

## Exercise 2: Annotations, Inference, and Functions

**Goal:** Learn where types are written, when you can leave them out, and how a function declares what it takes and what it returns.

**Estimated time:** 12 minutes.

### Lesson: the three basic types

Replace the contents of `scratch.ts` with:

```ts
let hours: number = 7.5;
hours = '8';
```

```
scratch.ts(2,1): error TS2322: Type 'string' is not assignable to type 'number'.
```

The annotation applies for the whole life of the variable, not only to its first value. The three types you will write most are `number`, `string`, and `boolean`. `number` covers whole numbers and decimals alike; there is no separate `int`.

The type goes **after** the name, with a colon. Java writes `double hours`; TypeScript writes `hours: number`, the same position as a Python type hint.

### Lesson: inference

Replace the contents of `scratch.ts` with:

```ts
let rate = 225;
rate = '225';
```

**Predict.** There is no annotation this time. Does the checker object? Run `npx tsc --noEmit`.

```
scratch.ts(2,1): error TS2322: Type 'string' is not assignable to type 'number'.
```

The same error. The checker worked out the type from the first value: `225` is a number, so `rate` is a `number` from then on. This is **inference**. Hover over `rate` in VS Code and it shows `let rate: number`. Hover is the fastest way to ask the checker what it knows, and you will use it all day.

So most variables need no annotation. Write one where the checker cannot work the type out by itself: on function parameters, and on data that comes from outside the program.

### Lesson: a function declares what goes in and what comes out

Replace the contents of `scratch.ts` with:

```ts
function billableAmount(hours: number, rate: number): number {
  return hours * rate;
}

console.log(billableAmount(7.5, 225));
console.log(billableAmount('7.5', 225));
console.log(billableAmount(7.5));
```

Each parameter has its type after its name. The `: number` after the closing bracket is the **return type**.

**Predict.** Which of the three calls does the checker reject? And what does Node print for all three? Run both commands.

```
scratch.ts(6,28): error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.
scratch.ts(7,13): error TS2554: Expected 2 arguments, but got 1.
```

```
1687.5
1687.5
NaN
```

JavaScript ran all three. In the second call it quietly converted `'7.5'` to a number, which happened to work. In the third, the missing argument was `undefined`, and a number times `undefined` is `NaN`. Neither is an error in JavaScript. Both are errors to the checker, at the call, before anything runs.

The return type is checked too, against the body. Change `return hours * rate;` to `` return `${hours * rate}`; `` and the checker reports that a `string` is not assignable to `number`. Change it back.

### Lesson: arrays, and what the checker works out inside a callback

Replace the contents of `scratch.ts` with:

```ts
const logged: number[] = [7.5, 8, 6];
const total = logged.reduce((sum, h) => sum + h, 0);
const labels = logged.map((h) => `${h} h`);
console.log(total, labels);
```

`number[]` is an array of numbers. Square brackets after any type mean "array of". Run both commands: `tsc` prints nothing, and Node prints `21.5 [ '7.5 h', '8 h', '6 h' ]`.

Hover over `h`, `total`, and `labels`. They are `number`, `number`, and `string[]`. You wrote one annotation, and the checker worked out every other type on the page, including the parameters of both arrow functions: `logged` holds numbers, so the `h` that `map` hands to your function is a number. That is why the `filter`, `map`, and `reduce` calls you write later today need no annotations inside them.

Now add a line directly under line 1, and **predict** what each command does:

```ts
logged.push('4');
```

```
scratch.ts(2,13): error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.
```

Node prints `21.54` as the total: the number `21.5` with the text `'4'` joined on. One bad value in an array quietly changed a sum into text. `renderSession` in `log-time.js` adds up `entry.hours` with the same `reduce`, and its total is a number only because `readForm` converted the text first.

### Your turn 2

1. Replace the contents of `scratch.ts` with a function of your own, written first **without annotations**, as you would in JavaScript:
   - It is named `overBudget`.
   - It takes the hours logged on an engagement, and the engagement's budget in hours.
   - It returns whether the hours logged are more than the budget.

   Run `npx tsc --noEmit` and read the errors. Strict mode refuses a parameter with no type, because it has nothing to infer the type from.

2. Add the annotations: one for each parameter, and the return type. Under the function, print the result of `overBudget(97.5, 80)` and of `overBudget(97.5, 3770)`. `tsc` prints nothing, and Node prints `true`, then `false`.

3. Add these five lines at the end. **Predict** which of them the checker rejects, and write the letters in `NOTES.md`. Then run `npx tsc --noEmit`.

   ```ts
   const a = overBudget(97.5, 3770);
   const b: string = overBudget(97.5, 3770);
   const c = overBudget(97.5, '3770');
   const d = overBudget(97.5);
   let note = 'on track';
   note = a;
   ```

> **Aside — annotate the edges, infer the middle.** A common first mistake is to annotate everything: `const total: number = logged.reduce(...)`. It is not wrong, but it is noise, and it can hide a mistake by forcing a type the code does not produce. The habit that works is the opposite. Annotate what comes in from outside (parameters, data from files and from the network) and what a function promises to return. Between those edges, let the checker infer, and hover when you want to know what it decided.

**Checkpoint:** step 1 gives two errors, `Parameter 'hoursLogged' implicitly has an 'any' type` and the same for the second parameter (with whatever names you chose). Step 3 gives four errors: `b` (a boolean is not a string), `c` (text passed where a number is expected), `d` (one argument where two are expected), and `note = a` (`note` was inferred as a string). Line `a` is accepted, and `a` is a `boolean` by inference.

**Why it works:** a function's annotations are a contract in two directions. Inside the function, the checker holds the body to them. Outside, it holds every caller to them. The mistake is reported at the place it is made, not three function calls later where a `NaN` finally shows up on a page.

**In `NOTES.md`:** your predictions for step 3. For `note = a`, say where `note` got its type, since you never wrote one.

---

## Exercise 3: Describe an Object: Interfaces, `null`, and Optional Properties

**Goal:** Describe the shape of an object, say truthfully which of its values can be missing, and write the types for an engagement and a time entry.

**Estimated time:** 20 minutes.

### Lesson: an interface names a shape

Replace the contents of `scratch.ts` with a cut-down consultant record and a description of it:

```ts
interface Consultant {
  id: string;
  firstName: string;
  lastName: string;
  level: string;
  billRate: number;
  active: boolean;
}

const vivienne: Consultant = {
  id: 'C-1001',
  firstName: 'Vivienne',
  lastName: 'Yundt',
  level: 'Associate',
  billRate: 125,
  active: true,
};

console.log(vivienne.firstName, vivienne.billRate * 8);
```

An **interface** describes the shape of an object: these property names, with these types. `const vivienne: Consultant` asks the checker to compare the object against the description, property by property. Run both commands: `tsc` prints nothing, and Node prints `Vivienne 1000`.

**Predict.** Make each of these changes to the object, one at a time, run `npx tsc --noEmit`, and undo it before the next. Which ones does the checker reject?

1. Delete the line `active: true,`.
2. Change `billRate: 125` to `billRate: '125'`.
3. Change `lastName` to `lastname`.
4. Add a line: `email: 'vivienne.yundt@meridian-consulting.example',`.

All four are rejected:

| Change | The checker says |
|--------|------------------|
| 1 | `Property 'active' is missing in type '{ id: string; ... }' but required in type 'Consultant'.` |
| 2 | `Type 'string' is not assignable to type 'number'.` |
| 3 | `Object literal may only specify known properties, but 'lastname' does not exist in type 'Consultant'. Did you mean to write 'lastName'?` |
| 4 | `Object literal may only specify known properties, and 'email' does not exist in type 'Consultant'.` |

Reading is checked as well as writing. Change the last line to print `vivienne.lastname` and the checker answers `Property 'lastname' does not exist on type 'Consultant'. Did you mean 'lastName'?`. In JavaScript that line prints `undefined` and carries on. Change it back.

An interface is a description only. Nothing called `Consultant` exists when the code runs: Node deletes the whole interface along with the annotations.

### Lesson: a value that can be missing

Real data has gaps, and there are two different kinds. `timesheet-service/data/consultants.json` has one of each: C-1012's `practice` is `null`, and C-1034 has no `practice` property at all. Replace the contents of `scratch.ts` with:

```ts
interface Consultant {
  id: string;
  firstName: string;
  practice: string;
}

// Two records from timesheet-service/data/consultants.json, cut down to three properties.
const bob: Consultant = { id: 'C-1012', firstName: 'Bob', practice: null };
const fabiola: Consultant = { id: 'C-1034', firstName: 'Fabiola' };

console.log(bob.firstName, bob.practice.toUpperCase());
console.log(fabiola.firstName, fabiola.practice.toUpperCase());
```

Run `npx tsc --noEmit`:

```
scratch.ts(8,59): error TS2322: Type 'null' is not assignable to type 'string'.
scratch.ts(9,7): error TS2741: Property 'practice' is missing in type '{ id: string; firstName: string; }' but required in type 'Consultant'.
```

Both records are real, so the interface is what is wrong. It claims that every consultant has a practice, and that the practice is text. There are two tools for saying otherwise:

- **`|` makes a union**: the value is one of the types listed. `practice: string | null` is text or `null`.
- **`?` after a property name makes it optional**: the object may have no such property at all. Reading a property that is not there gives `undefined`, so the type of an optional `practice?: string` is `string | undefined`.

**Predict, then try each one.** Change line 4 and run `npx tsc --noEmit` after each change. Look only at the errors on lines 8 and 9 for now.

| Line 4 | Line 8, Bob (`null`) | Line 9, Fabiola (no property) |
|--------|----------------------|-------------------------------|
| `practice: string \| null;` | Accepted | `Property 'practice' is missing` |
| `practice?: string;` | `Type 'null' is not assignable to type 'string \| undefined'` | Accepted |
| `practice?: string \| null;` | Accepted | Accepted |

The two tools are not interchangeable. `null` is a value that somebody stored. A missing property is the absence of one. This data has both, so the type needs both.

With the third version in place, two errors are left, on the lines that read the value:

```
scratch.ts(11,28): error TS18049: 'bob.practice' is possibly 'null' or 'undefined'.
scratch.ts(12,32): error TS18049: 'fabiola.practice' is possibly 'null' or 'undefined'.
```

Run `node scratch.ts`. It stops at line 11 with `TypeError: Cannot read properties of null (reading 'toUpperCase')`. The checker's first error is that crash, reported before it happened. Now that the type tells the truth, every line that reads `practice` has to deal with the gaps.

**Fix both lines** with two operators you know from Week 01, `?.` and `??`, so that `tsc` prints nothing and Node prints `Bob unassigned`, then `Fabiola unassigned`.

| You write | Is the property there? | Its value can be |
|-----------|------------------------|------------------|
| `practice: string` | Always | Text |
| `practice: string \| null` | Always | Text, or `null` |
| `practice?: string` | Maybe | Text, or `undefined` when it is left out |

Say which one the data really has.

### Your turn 3: `Engagement` and `TimeEntry`

This is one engagement from `timesheet-service/data/engagements.json`, the Week 01 data file. `GET /engagements/ENG-2204` returns the same ten properties:

```json
{
  "id": "ENG-2204",
  "client": "Blue Yonder Airlines",
  "name": "Blue Experience Cloud Portal",
  "practice": "Salesforce",
  "status": "active",
  "startDate": "2026-08-13",
  "endDate": null,
  "budgetHours": 3760,
  "blendedRate": 225,
  "ownerId": "C-1014"
}
```

One record does not show everything. This is what the 64 records in that file hold. The comments in the class code already say so: `normalize.js` has `// Statuses arrive as 'Active', ' active', 'On Hold'`, and `dashboard.js` has `// Number('3230') is 3230; missing values become 0`.

| Field | What the 64 records hold |
|-------|--------------------------|
| `id`, `client`, `name`, `practice`, `startDate`, `ownerId` | Text, in every record |
| `status` | Text in every record, in nine spellings of four statuses: `active`, `ACTIVE`, `On Hold`, and so on |
| `endDate` | Text in 37 records; `null` in the 27 open-ended engagements |
| `budgetHours` | A number in 61 records. The text `"3230"` in ENG-2237. `null` in ENG-2252. Not there at all in ENG-2224 |
| `blendedRate` | A number, in every record |

Since Friday the API reads from Postgres, where the `CHECK` constraints in `001-initial-schema.sql` hold `status` to four spellings and `budget_hours` to a whole number or `NULL`. The snapshot you check against below is the data from before that clean-up, and tomorrow's lecture starts from the snapshot, so your type has to cover the mess.

1. Create `models.ts`. Write `export interface Engagement` with one property for each field. Each type must say exactly what the data holds: no narrower, or the checker will reject real records, and no wider, or it will stop protecting you. Put a one-line comment above any property whose type you had to think about.

2. Check it against all 64 records. Replace the contents of `scratch.ts` with:

   ```ts
   import snapshot from './engagements-snapshot.json' with { type: 'json' };
   import { type Engagement } from './models.ts';

   // The checker compares every record in the file against your interface.
   const engagements: Engagement[] = snapshot.engagements.items;
   const first = engagements[0];

   console.log(engagements.length, first.id, first.endDate, first.budgetHours);
   ```

   Three things in the two import lines are new:
   - `engagements-snapshot.json` holds two saved API responses, `GET /engagements` and `GET /reports/billing`, from before Friday moved the data into Postgres. Its 64 engagements are the 64 records of `data/engagements.json`. `with { type: 'json' }` is the import attribute `dashboard.js` used when it read its data from a file. The checker reads the file and works out the type of everything in it.
   - `type` in front of `Engagement` says the name is only a type. Node deletes such names when it runs the file. Without `type`, Node would look in `models.ts` for a real thing called `Engagement`, and there is none.
   - The path ends in `.ts`, because Node needs the real file name.

   Run both commands. When your interface is right, `tsc` prints nothing, and Node prints:

   ```
   64 ENG-2201 2027-10-15 3410
   ```

3. Expect an error or two first. They are long, and this is how to read one. Suppose `endDate` were typed `string`. The error fills the screen, and it ends:

   ```
         Types of property 'endDate' are incompatible.
           Type 'null' is not assignable to type 'string'.
   ```

   **Read a long error from the bottom.** The top lines print two whole types. The last two lines name the property, and the value that did not fit.

   | The last lines say | What it means |
   |--------------------|---------------|
   | `'endDate'` ... `Type 'null' is not assignable to type 'string'` | Some records hold `null` there, and your type does not allow it |
   | `'budgetHours'` ... `Type 'string' is not assignable to type 'number'` | One record holds text there |
   | `'budgetHours'` ... `Type 'undefined' is not assignable to ...` | One record has no `budgetHours`, and your type says it is always there |
   | `Property 'budgetHours' does not exist on type 'Engagement'` | Your interface has no such property; check the spelling |

4. This is one time entry, with the seven properties that `toTimeEntry` in `pg-time-entry-store.js` builds for `GET /time-entries/TE-50010`. Add `export interface TimeEntry` to `models.ts`. There is no mess in this one: the API validates an entry before it stores it.

   ```json
   {
     "id": "TE-50010",
     "consultantId": "C-1025",
     "engagementId": "ENG-2225",
     "date": "2026-09-02",
     "hours": 7,
     "billable": true,
     "description": "UAT support"
   }
   ```

5. Check it the way the first lesson checked `Consultant`. In `scratch.ts`, add `TimeEntry` to the import (it needs `type` too). At the end, declare a constant of type `TimeEntry` that holds the record above, and print its `id` and `hours`. A JSON record is already a valid JavaScript object, so you can copy the record itself. Node's second line of output is `TE-50010 7`.

> **Aside — shape, not name.** Nothing in the snapshot says "I am an `Engagement`", and no code ran to convert it. The checker accepted `snapshot.engagements.items` because every object in it has the right properties with the right types. TypeScript is **structurally typed**: an object with the right shape is an `Engagement`, wherever it came from. Java checks names (a class must declare `implements`); TypeScript checks shape. That is what lets one interface describe JSON from a file today and JSON from the API on Wednesday.

**Checkpoint:** `npx tsc --noEmit` prints nothing, and `node scratch.ts` prints `64 ENG-2201 2027-10-15 3410`, then `TE-50010 7`.

**Why it works:** an interface is a claim about data, and step 2 made the checker test your claim against all 64 engagements. The mess is in the type on purpose. Because `endDate` admits it can be `null`, every piece of code that reads an end date from now on has to deal with `null`, and the checker will not let one forget.

**In `NOTES.md`:** the type you gave `budgetHours`, and one sentence on why `?` alone, or `| null` alone, would not have been enough.

---

## Exercise 4: Unions, Narrowing, and `unknown`

**Goal:** Limit a value to a fixed set of strings, learn how a check in your code changes what the checker knows, and write the function that cleans up a status.

**Estimated time:** 22 minutes.

### Lesson: a type with exactly one value

Replace the contents of `scratch.ts` with:

```ts
type Level = 'Associate' | 'Consultant' | 'Senior Consultant' | 'Manager' | 'Principal';

const a: Level = 'Manager';
const b: Level = 'manager';
const c: Level = 'Director';

const fromData: string = 'senior consultant';
const d: Level = fromData;
```

`'Manager'`, written where a type goes, is a **literal type**: a type with exactly one value. `Level` is a union of five of them, so a `Level` is one of those five strings and nothing else. The keyword `type` gives the union a name.

**Predict.** Which of `a`, `b`, `c`, and `d` does the checker reject? Run `npx tsc --noEmit`.

```
scratch.ts(4,7): error TS2820: Type '"manager"' is not assignable to type 'Level'. Did you mean '"Manager"'?
scratch.ts(5,7): error TS2322: Type '"Director"' is not assignable to type 'Level'.
scratch.ts(8,7): error TS2322: Type 'string' is not assignable to type 'Level'.
```

- `b` and `c` are values outside the set. Capital letters count.
- `d` is the interesting one. `fromData` is a `string`, and a string could be any text, so the checker will not accept it as a `Level` on trust. The value is real: `data/consultants.json` spells C-1026's level `senior consultant`. Getting from "some text" to "one of these five" takes a check in code that runs. That is the rest of this exercise.

You have written this rule once already, for the database. The `CHECK (level IN (...))` on the `consultants` table in `001-initial-schema.sql` lists the same five values. A constraint refuses a bad value when a row is stored. A union of literals refuses it while you type.

A union of literals does the job of a Java `enum`, and it stays a plain string when the code runs, which is what JSON carries. In VS Code, delete `'Manager'` on line 3 and type a quote: the editor offers the five values.

Use `interface` for the shape of an object, and `type` to name anything else, such as a union.

### Your turn 4a: `EngagementStatus`

Add to the top of `models.ts` an exported type named `EngagementStatus`: the four statuses an engagement can be in, in their clean spelling, which is `active`, `on-hold`, `closed`, and `proposed`.

Leave `status` in your `Engagement` interface as `string`. The raw data is not clean, and the interface describes the raw data.

### Lesson: narrowing

Replace the contents of `scratch.ts` with a function that receives a budget in any of the forms the data has:

```ts
function budgetLabel(budget: number | string | null): string {
  return budget.toFixed(0);
}
```

```
scratch.ts(2,10): error TS18047: 'budget' is possibly 'null'.
scratch.ts(2,17): error TS2339: Property 'toFixed' does not exist on type 'string | number'.
  Property 'toFixed' does not exist on type 'string'.
```

With a union, the checker lets you do only what is safe for **every** member. `toFixed` exists on a number. It does not exist on text, and nothing exists on `null`.

The way forward is to check, in ordinary JavaScript, which member you have. Each check you write tells the checker something. After `if (budget === null) return ...`, the checker knows that `budget` is not `null` on the lines below. Inside `if (typeof budget === 'string') { ... }`, it knows `budget` is text. This is **narrowing**: a check in your code changes what the checker knows on the lines that follow. Java 16 has the same idea in `if (o instanceof String s)`.

### Your turn 4b: narrow a union

Rewrite the body of `budgetLabel` so that it handles all three members, and add three calls under it. As you write, hover over `budget` on each line and watch its type get smaller.

| Call | Prints |
|------|--------|
| `console.log(budgetLabel(3760));` | `3760 h` |
| `console.log(budgetLabel(' 3230 '));` | `3230 h (text)` |
| `console.log(budgetLabel(null));` | `no budget` |

### Lesson: `unknown`, the type of data nobody has checked

Replace the contents of `scratch.ts` with:

```ts
const text: unknown = ' ACTIVE';
console.log(text.trim());
```

```
scratch.ts(2,13): error TS18046: 'text' is of type 'unknown'.
```

`unknown` is the honest type for data from outside the program: it could be anything. The checker will not let you call a method on an `unknown` value, or read a property from it, until you prove what it is. Narrowing is that proof. Wrap line 2 in a check, `if (typeof text === 'string') console.log(text.trim());`, and `tsc` prints nothing, and Node prints `ACTIVE`.

### Your turn 4c: `normalizeStatus`

`normalizeStatus` in `timesheet-service/lib/normalize.js` turns nine spellings into four statuses. This is that function, as it stands in the class repository:

```js
export function normalizeStatus(raw) {
  if (typeof raw !== 'string') return 'unknown';
  const status = raw.trim().toLowerCase();
  if (status === 'on hold') return 'on-hold';
  return status;
}
```

Turn it into TypeScript, one step at a time, and let the checker tell you what is missing.

1. Add it to the end of `models.ts` as it stands. Run `npx tsc --noEmit`. It reports that `raw` implicitly has an `any` type.

2. Give `raw` a type. The function's job is to accept a value that nobody has checked. Which type says that? `tsc` now prints nothing.

   Find out what the first line of the body is for: comment it out, run `npx tsc --noEmit`, and read the error. Then put it back.

3. Add the return type. The function should promise one of the four statuses, or the text `'unknown'`: write that as a union of your `EngagementStatus` and one more literal. Run `npx tsc --noEmit`:

   ```
   Type 'string' is not assignable to type '"unknown" | EngagementStatus'.
   ```

   The checker is right. On the last line `status` is any text at all. Given `'Paused'`, the JavaScript function returns `'paused'`, which is not one of the four.

4. Rewrite the end of the function so that it keeps its promise. It returns `status` only where your code has proved that `status` is one of the four. It returns `'on-hold'` for `'on hold'`. For anything else it returns `'unknown'`.

   > **Tip:** comparing with `===` narrows, just as `typeof` does. Inside `if (status === 'active') { ... }`, the checker knows `status` is exactly `'active'`, and `return status` is accepted there. A `switch (status)` with `case` labels narrows the same way, and reads better for five cases.

5. Try it on real spellings. Replace the contents of `scratch.ts` with:

   ```ts
   import { normalizeStatus } from './models.ts';

   // Six values a status field could hold: four strings, then two that are not strings.
   const samples: unknown[] = ['Active', ' ACTIVE', 'On Hold', 'Paused', null, 42];

   for (const raw of samples) {
     console.log(JSON.stringify(raw), '->', normalizeStatus(raw));
   }
   ```

   `normalizeStatus` is a function, which exists when the code runs, so this import has no `type`.

> **Aside — `any` switches the checker off.** There is a type that makes every error in this exercise disappear: `any`. A value of type `any` can be used in any way at all, and the checker says nothing. With `raw: any`, the function compiles without its `typeof` line, and crashes on `null`. `any` is what strict mode complained about in step 1, and it is what `JSON.parse` returns, which is why data from outside needs your attention. This program's code never writes `any`. It writes `unknown` and then narrows, which costs one `if` and keeps the checker working.

**Checkpoint:** in step 2, with the first line commented out, `tsc` reports `error TS18046: 'raw' is of type 'unknown'.` At the end, `npx tsc --noEmit` prints nothing, and `node scratch.ts` prints:

```
"Active" -> active
" ACTIVE" -> active
"On Hold" -> on-hold
"Paused" -> unknown
null -> unknown
42 -> unknown
```

**Why it works:** types are erased before any data arrives, so cleaning up a status has to happen in code that runs. You wrote that code so the checker can follow it: the `typeof` line proves `raw` is text, and each comparison proves which text. The return type has five values, not four, so everyone who calls the function has to decide what to do with a status it did not recognize.

**In `NOTES.md`:** every status in the snapshot is a string. Why is the parameter `unknown` and not `string`?

---

## Exercise 5: Generics, and Extending an Interface

**Goal:** Write one type that works for many row types, build one interface on top of another, and add types to `joinBilling` from `dashboard.js`.

**Estimated time:** 18 minutes.

### Lesson: you have already used generic types

`joinBilling` in `dashboard.js` builds a `Map` from engagement id to billing row, and the time-entries router builds one from id to engagement. Replace the contents of `scratch.ts` with a smaller one:

```ts
const hoursById = new Map<string, number>();
hoursById.set('ENG-2225', 97.5);
hoursById.set('ENG-2210', '74.5');

const found = hoursById.get('ENG-2225');
console.log(found * 2);
```

A `Map` can hold anything, so its type has two blanks: the type of its keys and the type of its values. `Map<string, number>` fills them in. The names in angle brackets are **type arguments**, and a type with blanks is a **generic** type. Java writes the same thing as `Map<String, Double>`, and Python as `dict[str, float]`. `number[]` is a generic too: it is short for `Array<number>`.

**Predict.** Two lines are rejected. Which, and why? Run `npx tsc --noEmit`.

```
scratch.ts(3,27): error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.
scratch.ts(6,13): error TS18048: 'found' is possibly 'undefined'.
```

The first is the type arguments at work: this map's values are numbers. The second surprises people. `get` returns `number | undefined`, because a lookup can miss, and the checker makes you say what happens then. Hover over `found` to see it.

### Lesson: writing a generic type

Replace the contents of `scratch.ts` with a type for one entry in an audit trail, which records a value before and after a change:

```ts
// One audited change to a field: the value before, and the value after.
interface Change<T> {
  before: T;
  after: T;
}

const hoursFix: Change<number> = { before: 7.5, after: 8 };
const statusFix: Change<string> = { before: 'on hold', after: 'on-hold' };
const bad: Change<number> = { before: 7.5, after: '8' };

console.log(hoursFix.after - hoursFix.before, statusFix.after.toUpperCase());
```

`<T>` after the interface's name declares a blank, called a **type parameter**. Wherever `T` appears inside, it stands for whatever type fills the blank when the interface is used. `Change<number>` has two number properties. `Change<string>` has two string properties. The interface is written once.

**Predict** which line is rejected, then run `npx tsc --noEmit`. It is `bad`: `after` must be a number, because `T` is `number` there.

### Your turn 5a: `ListResponse<T>`, `BillingRow`, `BillingReport`

Two routes in `timesheet-service/routes/engagements.js` send a list, and both end with the same line:

```js
res.json({ count: items.length, items });
```

For `GET /engagements`, each item is an engagement. For `GET /engagements/ENG-2225/time-entries`, each item is a time entry. The wrapper is the same, and only the type of a row differs.

The snapshot's `billingReport` is a saved response from `GET /reports/billing`. This is it, cut to two of its 25 rows:

```json
{
  "acceptedCount": 302,
  "rejectedCount": 18,
  "rows": [
    {
      "engagementId": "ENG-2225",
      "client": "Coho Vineyards",
      "name": "Coho SOC 2 Readiness",
      "hours": 97.5,
      "billableHours": 90,
      "billableAmount": 26100
    },
    {
      "engagementId": "ENG-2210",
      "client": "Alpine Ski House",
      "name": "Alpine Vulnerability Management",
      "hours": 74.5,
      "billableHours": 71.5,
      "billableAmount": 20735
    }
  ]
}
```

1. Add three exported interfaces to `models.ts`:
   - `ListResponse<T>`, **one** interface that describes both list responses. `T` is the type of a row.
   - `BillingRow`, for one element of `rows`.
   - `BillingReport`, for the whole billing response.

2. Check them against the snapshot. Replace the contents of `scratch.ts` with code of your own that:
   - imports the snapshot, and the types it needs from `models.ts`;
   - declares a constant of type `ListResponse<Engagement>` whose value is `snapshot.engagements`;
   - declares a constant of type `BillingReport` whose value is `snapshot.billingReport`;
   - prints the list's `count`, the number of billing rows, and the `client` of the first item in the list.

   `tsc` prints nothing, and Node prints `64 25 Tailspin Freight`.

### Lesson: one interface built on another

`interface B extends A { ... }` gives `B` every property of `A`, plus the ones listed inside the braces, as a Java subclass adds fields to its parent. A `B` can be used anywhere an `A` is expected. The reverse is an error, because an `A` lacks the extra properties.

The dashboard needs exactly that. Each of its rows is an engagement plus two numbers from the billing report, `hours` and `billableAmount`.

### Your turn 5b: `EngagementRow`, and types for `joinBilling`

1. Add to `models.ts` an exported interface `EngagementRow` that extends `Engagement` with two numbers, `hours` and `billableAmount`.

2. This is `joinBilling` from `timesheet-portal/js/dashboard.js`, with `export` in front and the returned object spread over four lines. Only 25 of the 64 engagements have a billing row, which is what `?.` and `??` are there for. Add it to the end of `models.ts` as it stands, and run `npx tsc --noEmit`.

   ```js
   export function joinBilling(engagements, report) {
     const billingById = new Map(report.rows.map((row) => [row.engagementId, row]));
     return engagements.items.map((engagement) => {
       const billing = billingById.get(engagement.id);
       return {
         ...engagement,
         hours: billing?.hours ?? 0,
         billableAmount: billing?.billableAmount ?? 0,
       };
     });
   }
   ```

   Six errors. Do not fix six things. Four of them say the same thing about four parameters, and the other two follow from those.

3. Annotate the function's edges, and nothing else:
   - `engagements` is an array of engagements. It is the array itself, not the list wrapper.
   - `report` is a billing report.
   - The function returns an array of engagement rows.

   Run `npx tsc --noEmit` again. Two errors are left, and they have one cause: something in the body no longer agrees with the type you gave `engagements`. The first error names it. Fix that, and the second goes with it.

4. When `tsc` prints nothing, look at what you did not have to write. Hover over `row`, `engagement`, `billingById`, and `billing`. The checker worked out all four from your three annotations. `billingById` is a `Map<string, BillingRow>`, and `billing` is `BillingRow | undefined`, because a lookup can miss.

5. **Predict**, then try: delete `?? 0` from the `hours` line, leaving `hours: billing?.hours,`. Run `npx tsc --noEmit` and read the error from the bottom. Put `?? 0` back.

6. Try the function on the data. Replace the contents of `scratch.ts` with code of your own that joins `snapshot.engagements.items` with `snapshot.billingReport`, and then prints:
   - the `id`, `client`, `hours`, and `billableAmount` of ENG-2201 and of ENG-2225;
   - how many of the rows have zero hours.

> **Aside — the other way to silence the checker.** A `!` after a value means "trust me, this is not `null` or `undefined`". `hours: billing!.hours` compiles. It then stops with `TypeError: Cannot read properties of undefined (reading 'hours')` at ENG-2201, the first of the engagements with no billing row. Like `any`, it trades a message while you type for a crash while the program runs. This program's code uses `?.` with `??` in its place, which says what should happen when the value is missing.

**Checkpoint:** the error in step 5 ends with `Type 'number | undefined' is not assignable to type 'number'.` and `Type 'undefined' is not assignable to type 'number'.` At the end `npx tsc --noEmit` prints nothing. Your output for step 6 shows `ENG-2201 Tailspin Freight 0 0` and `ENG-2225 Coho Vineyards 97.5 26100`, in whatever layout you chose, and a count of `39`.

**Why it works:** you described the wrapper once and reused it for two row types, and you annotated a function at its edges and let inference fill in the rest. The logic of `joinBilling` is the logic in `dashboard.js`. What changed is that the checker now knows a lookup can miss, and will not let a possible `undefined` into a property you declared as a number.

**In `NOTES.md`:** the one change you made to the body of `joinBilling` in step 3, and the error message that told you to make it.

---

## Exercise 6: A Class, and the Dashboard Figures

**Goal:** Learn what TypeScript adds to a class, then write the script that prints the dashboard's three figures.

**Estimated time:** 17 minutes.

Delete `scratch.ts`. The rest of today is in a new file, `summary.ts`.

### Lesson: a TypeScript class declares its fields

Angular components and services are classes, so this is syntax you will read and write every day from tomorrow. Create `summary.ts` with a class in plain JavaScript, written the way `TimeEntry` is written in `timesheet-service/lib/time-entry.js`: the constructor creates each field by assigning to `this`. It holds a label and a number formatter, and renders one line of a report:

```js
// One labelled dashboard figure: a label plus the formatter for its unit.
class Figure {
  constructor(label, format) {
    this.label = label;
    this.format = format;
  }

  render(value) {
    return `${this.label.padEnd(20)}${this.format.format(value)}`;
  }
}
```

Run `npx tsc --noEmit`. There are seven errors, of two kinds:

```
summary.ts(3,15): error TS7006: Parameter 'label' implicitly has an 'any' type.
summary.ts(4,10): error TS2339: Property 'label' does not exist on type 'Figure'.
```

The first kind you know. The second is new. In JavaScript, assigning `this.label` in the constructor creates the field. In TypeScript, a class has to **declare** each field, with its type, above the constructor, as a Java class does. The constructor then assigns it.

```ts
class Figure {
  label: string;
  // ...the constructor assigns this.label
}
```

Two keywords can go in front of a field:

| Keyword | Meaning | Java |
|---------|---------|------|
| `readonly` | Set in the constructor, and never assigned again | `final` |
| `private` | Usable only by code inside the class | `private` |
| (none) | Usable from anywhere; the same as writing `public` | `public` |

### Your turn 6a: make `Figure` TypeScript

1. Fix the seven errors:
   - Declare the two fields above the constructor. `label` is text. `format` is an `Intl.NumberFormat`, the type of the objects `dashboard.js` builds with `new Intl.NumberFormat(...)`.
   - Annotate the constructor's two parameters.
   - Annotate `render`: it takes a number, and it returns text.

2. Neither field should ever change after the constructor runs, and nothing outside the class needs `format`. Add the keywords that say so.

3. Test it. Add these lines at the end of `summary.ts`, and **predict** which of them the checker rejects:

   ```ts
   const test = new Figure('Hours logged', new Intl.NumberFormat('en-US'));
   console.log(test.render(1508));
   test.label = 'Hours';
   console.log(test.format);
   ```

   Run `npx tsc --noEmit`. Then delete the two rejected lines and run `node summary.ts`. Then delete the other two.

### Your turn 6b: the script

Under the class, write a script that prints exactly this:

```
64 engagements, 9 raw status spellings, 0 unrecognized
Active engagements  29
Hours logged        1,508
Billable amount     $252,980.00
```

Requirements:

1. At the top of the file, import the snapshot. From `models.ts`, import `joinBilling`, `normalizeStatus`, and the type `EngagementRow`. Two of those three names exist when the code runs, and one does not.
2. `rows` is the result of joining `snapshot.engagements.items` with `snapshot.billingReport`. Annotate it as an array of `EngagementRow`: it is the script's central value, and the annotation tells a reader what it holds.
3. Two formatters, built the way `dashboard.js` builds `numberFormat` and `moneyFormat`:

   ```ts
   const plain = new Intl.NumberFormat('en-US');
   const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
   ```

4. Five constants, each worked out from `rows`:
   - `active`: how many rows have a status that normalizes to `'active'`.
   - `hours`: the total of `hours` over all rows.
   - `amount`: the total of `billableAmount` over all rows.
   - `spellings`: how many different raw `status` values there are.
   - `unrecognized`: how many rows have a status that normalizes to `'unknown'`.
5. The first line of output is one `console.log` of a template string. Each of the other three is a `Figure`, rendered: for example `console.log(new Figure('Hours logged', plain).render(hours));`.

`renderSummary` in `dashboard.js` computes the first three with `filter` and `reduce`.

When the output matches, try one experiment: delete the word `type` from the import. Run `npx tsc --noEmit`, then `node summary.ts`. Both object, in different words. Put `type` back.

> **Aside — TypeScript that Node cannot run.** Node only deletes annotations. A few TypeScript features are more than annotations, because they produce code: an `enum`, and a constructor written `constructor(readonly label: string) {}`, a shortcut that declares a field and assigns it in one step. Node stops on both with `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`, and `erasableSyntaxOnly` in your `tsconfig.json` makes `tsc` report them first, as `error TS1294`. That is why `Figure` declares its fields above the constructor and assigns them inside it, and why `EngagementStatus` is a union of strings.

> **Aside — `private` is a promise to the checker.** Java's `private` is enforced by the JVM while the program runs. TypeScript's is checked by `tsc` and then erased with every other annotation, so when the code runs the field is an ordinary property. It stops your colleagues, not a debugger. The `#status` and `#weightKg` fields of Week 01's `Shipment` class are the other kind: `#` is JavaScript, and JavaScript enforces it while the code runs.

**Checkpoint:** in Your turn 6a, the checker rejects the last two test lines: `Cannot assign to 'label' because it is a read-only property.` and `Property 'format' is private and only accessible within class 'Figure'.` Node prints `Hours logged        1,508`. In Your turn 6b, `npx tsc --noEmit` prints nothing, and `node summary.ts` prints the four lines above. Without `type`, `tsc` reports `error TS1484` and Node reports `does not provide an export named 'EngagementRow'`.

**Why it works:** the script contains one annotation of its own, on `rows`. Everything else the checker knew about a row came from `models.ts`, through the return type of `joinBilling`. That is the arrangement Angular uses from tomorrow: one file describes the data, and every component that touches the data is checked against it. The three figures are the ones `renderSummary` writes to the dashboard's three cards.

**In `NOTES.md`:** your line for `active`. A version that compares `row.status === 'active'` passes the checker and prints `26`. Why 26, and why did the checker not object?

---

## Exercise 7: Strict Mode Catches Three Bugs That JavaScript Lets Through

**Goal:** Put three bugs into `summary.ts` that JavaScript accepts without a word, and see each one stopped before the code runs.

**Estimated time:** 8 minutes.

For each bug: make the change, **predict** what `tsc` will say, run it, and put the code back. Line and column numbers depend on how you laid out your file.

1. **Bug 1: a misspelled property.** In your `amount` line, misspell `billableAmount` as `billableAmmount`. Run `npx tsc --noEmit`, then `node summary.ts`.

   ```
   error TS2551: Property 'billableAmmount' does not exist on type 'EngagementRow'. Did you mean 'billableAmount'?
   ```

   Node's last line is `Billable amount     $NaN`. In JavaScript a missing property is `undefined`, a number plus `undefined` is `NaN`, and the report says `$NaN`. The checker knows every property an `EngagementRow` has. Fix the spelling.

2. **Bug 2: adding a messy budget.** Add this line under your `amount` line, and run `npx tsc --noEmit`:

   ```ts
   const budget = rows.reduce((sum, row) => sum + row.budgetHours, 0);
   ```

   ```
   error TS2365: Operator '+' cannot be applied to types 'number' and 'string | number'.
   error TS18049: 'row.budgetHours' is possibly 'null' or 'undefined'.
   ```

   One line, two errors, both real, and both come from the type you wrote in Exercise 3. ENG-2237's budget is text, so `+` would join it on as text. ENG-2252's is `null`, and ENG-2224 has none. Because your interface told the truth, the checker will not let you add the value until you convert it. Make the line compile by converting inside the sum: `sum + (Number(row.budgetHours) || 0)`. It is the conversion `compareBy` in `dashboard.js` does before it sorts by budget; there, nothing but a comment said it was needed. Then delete the line.

3. **Bug 3: a value that might be `null`.** Add this line at the end of the file. It prints the year in which each of the first four engagements ends. Run `npx tsc --noEmit`:

   ```ts
   for (const row of rows.slice(0, 4)) console.log(row.id, row.endDate.slice(0, 4));
   ```

   ```
   error TS18047: 'row.endDate' is possibly 'null'.
   ```

   Now see what strict mode is worth. In `tsconfig.json`, change `"strict": true` to `"strict": false`. Run `npx tsc --noEmit`, then `node summary.ts`. `tsc` prints nothing, and after the four figure lines Node prints this (your path and line number differ):

   ```
   ENG-2201 2027
   ENG-2202 2026
   ENG-2203 2027
   file:///C:/.../ts-primer/summary.ts:36
   for (const row of rows.slice(0, 4)) console.log(row.id, row.endDate.slice(0, 4));
                                                                       ^

   TypeError: Cannot read properties of null (reading 'slice')
   ```

   Without strict mode, `null` fits every type. The checker passed the line, and the code worked for three rows, then crashed on ENG-2204, the first open-ended engagement. Read a stack trace from the top: the first line names the file and the line, the caret points at the expression, and the `TypeError` says what was `null` and which property was read. The lines under it that start `at node:internal` are Node's own machinery, and you can skip them.

   **Set `"strict": true` again now.**

4. **Your turn 7.** Change the `for` line so that it passes `tsc` and prints the year, or `open-ended` when there is no end date. When the output matches, delete the line, so that the script ends with the three figures again.

   ```
   ENG-2201 2027
   ENG-2202 2026
   ENG-2203 2027
   ENG-2204 open-ended
   ```

> **Aside — what a type checker cannot know.** Change your `amount` line to add up `row.blendedRate` in place of `row.billableAmount`. `tsc` prints nothing, and the script reports `Billable amount     $13,750.00`. The checker proved that you added numbers. It cannot know you meant a different number. Types remove whole kinds of bug (typos, `null`, text where a number belongs), and tests catch the rest, which is wrong logic with the right types. Thursday writes those tests, and `29`, `1,508`, and `$252,980.00` are the kind of expected values they compare against. Put `billableAmount` back.

**Checkpoint:** `"strict"` is `true`, `npx tsc --noEmit` prints nothing, and `node summary.ts` prints the four lines from Exercise 6.

**Why it works:** none of these three errors needed a new feature. They came from the types you wrote in Exercises 3 to 5: the list of properties on a row, the union on `budgetHours`, and the `| null` on `endDate`. Describing the data truthfully was the work, and the checker did the rest on every line that touched it.

**In `NOTES.md`:** which of the three bugs Node ran without stopping, and what it printed.

---

## Exercise 8: Ready for Angular

**Goal:** Confirm that your `models.ts` is the one tomorrow's lecture expects, and install the Angular CLI.

**Estimated time:** 7 minutes.

1. **Check `models.ts`.** Copy `check-models.ts` into `ts-primer/`, then run:

   ```bash
   npx tsc --noEmit
   node check-models.ts
   ```

   `tsc` prints nothing, and Node prints:

   ```
   models.ts check
     shapes            checked by npx tsc --noEmit
     normalizeStatus   14 cases
     joinBilling       64 rows, 39 with no billing row
     dashboard         29 active, 1508 hours, 252980 billable
   0 problems. models.ts is ready for Tuesday.
   ```

   Do not edit `check-models.ts`. If `tsc` reports an error in it, the mistake is in `models.ts`, and the message names the interface and the property. Open the check file at the line named to see what it expected. For example, `Type 'string | number' is not assignable to type 'number'` on the line `const entryHours: number = entry.hours;` means your `TimeEntry` gives `hours` a type that is wider than the data. If Node prints a line that starts `FAIL`, it names the function, the input, and the value it expected.

   The check expects these nine exported names: `EngagementStatus`, `Engagement`, `TimeEntry`, `ListResponse`, `BillingRow`, `BillingReport`, `EngagementRow`, `normalizeStatus`, and `joinBilling`.

2. **Install the Angular CLI.** The CLI is the `ng` command, which creates and builds Angular projects. It is installed once for the whole machine, which is what `-g` means. Run this from any folder:

   ```bash
   npm install -g @angular/cli@22.2.7
   ng version
   ```

   The install takes a minute and ends with a line such as `added 100 packages in 12s`. If `ng` asks whether to share usage data or to set up autocompletion, answer `N`. Under a banner that spells ANGULAR CLI, `ng version` prints (your Node, npm, and operating system lines differ):

   ```
   Angular CLI       : 22.2.7
   Node.js           : 26.15.0
   Package Manager   : npm 11.21.3
   Operating System  : win32 x64
   ```

   If this step fails and the Common Gotchas table does not fix it, tell the instructor today. Tomorrow's lecture runs `ng` in its first minutes.

3. Stop here. Do not run `ng new`: tomorrow's lecture creates the project with particular options and versions.

> **Aside — how the check file works.** `check-models.ts` uses only what you learned today. It writes one complete sample of each interface, so a property you left out or misspelled is an error on the sample's line. It then reads each property back into a variable with an exact type, so a property you typed too widely is an error too. Together those pin every property from both sides. The second half of the file runs your two functions on the snapshot and compares the results with known values. That half is a test, and it is the pattern Thursday teaches properly.

**Checkpoint:** `node check-models.ts` ends with `0 problems. models.ts is ready for Tuesday.`, and `ng version` prints `Angular CLI       : 22.2.7`.

**Why it works:** `models.ts` imports nothing, so it works in a Node project today and in an Angular project tomorrow. The check proves the contract with the same two tools you used all morning: `tsc` for the shapes, and Node for the behavior.

---

## TypeScript at a Glance

| You write | It means | Closest in Java |
|-----------|----------|-----------------|
| `hours: number` | This value is a number | `double hours` |
| `let rate = 225;` | Inferred as a number; no annotation needed | `var rate = 225;` |
| `(hours: number): string` | A parameter type, then the return type | `String f(double hours)` |
| `number[]` | An array of numbers | `List<Double>` |
| `interface Engagement { id: string }` | The shape of an object | An interface or record, matched by shape, not by name |
| `endDate: string \| null` | Always there; text or `null` | A nullable field |
| `budgetHours?: number` | May be left out; reads as `undefined` | No direct equivalent |
| `'active' \| 'closed'` | Exactly one of these strings | `enum` |
| `type Status = ...` | A name for a type | No direct equivalent |
| `unknown` | Anything; prove what it is before using it | `Object` |
| `typeof raw === 'string'` | A check that narrows the type on the lines after it | `instanceof` with a pattern |
| `ListResponse<T>` | A type with a blank, filled in at each use | `Page<T>` |
| `interface B extends A` | Every property of `A`, plus more | `interface B extends A` |
| `readonly`, `private` | Never reassigned; visible only inside the class | `final`, `private` |
| `import { type X }` | `X` is only a type, and is deleted before the code runs | No equivalent |

## What to Turn In

**Deliverables:**

1. The `ts-primer/` folder with `package.json`, `package-lock.json`, `tsconfig.json`, `models.ts`, `summary.ts`, and `check-models.ts`. Do not include `node_modules/`.
2. `NOTES.md` with your answer to the question at the end of each of Exercises 1 to 7.

**Submission:** hand in the files the way your instructor asks.

**Done when:**

- [ ] `node -v` prints `v24.15.0` or later, and `npx tsc -v` prints `Version 6.0.3`.
- [ ] `npx tsc --noEmit` prints nothing, with `"strict": true` in `tsconfig.json`.
- [ ] `node summary.ts` prints `29`, `1,508`, and `$252,980.00`.
- [ ] `node check-models.ts` ends with `0 problems. models.ts is ready for Tuesday.`
- [ ] `ng version` prints `Angular CLI       : 22.2.7`.
- [ ] No file uses `any`, or `!` after a value.

## Quick Command Reference

| Command | What it does |
|---------|--------------|
| `node -v` | Prints the Node version; Angular needs 24.15 or later |
| `npm install typescript@6.0.3 --save-exact --save-dev` | Installs the pinned TypeScript in the current project |
| `npx tsc -v` | Prints the project's TypeScript version |
| `npx tsc --noEmit` | Checks every `.ts` file in the folder; no output means no errors |
| `node summary.ts` | Runs a TypeScript file by deleting its types; checks nothing |
| `node check-models.ts` | Runs the check of `models.ts` |
| `npm install -g @angular/cli@22.2.7` | Installs the Angular CLI for the whole machine |
| `ng version` | Prints the Angular CLI version |

## Troubleshooting Tips

- **An error message is ten lines long.** Read it from the bottom. The first line names two whole types; the last line names the one property that does not fit.
- **`tsc` passes but a figure is wrong.** The types are right and the logic is not. Check the starting value of each `reduce` (it is `0`), and that `active` compares the result of `normalizeStatus(row.status)`, not `row.status` itself.
- **`Type 'string' is not assignable to type '"unknown" | EngagementStatus'` will not go away.** Somewhere the function still returns `status` on a line where the checker does not know which text it is. Return it only inside a comparison or a `case` that names one of the four values.
- **`Property 'items' does not exist on type 'Engagement[]'`.** The `joinBilling` in `dashboard.js` receives the list wrapper. Yours receives the array inside it, so there is no `.items` to read.
- **VS Code shows no red underlines.** Open the `ts-primer` folder itself in VS Code (File, Open Folder), so that it finds `tsconfig.json`.
- **You changed `tsconfig.json` in Exercise 7 and errors disappeared.** `"strict"` is still `false`. Set it to `true`.
- **`check-models.ts` reports an error and you cannot see why.** Compare one property at a time: the sample object in the check file against your interface. The usual causes are a `?` or a `| null` that the data does not need, and a property name with different capitals.
