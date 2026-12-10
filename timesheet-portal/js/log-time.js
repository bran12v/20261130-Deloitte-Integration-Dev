import { ApiError, postJson } from "./api.js";

const form = document.querySelector('#time-entry-form');
const formStatus = document.querySelector('#form-status');
const submitButton = form.querySelector('button[type="submit"]')
const engagementInput = document.querySelector('#engagementId')
const sessionRows = document.querySelector('#session-rows');
const sessionTotal = document.querySelector('#session-total');

function setFormStatus(message, state) {
    formStatus.textContent = message;
    if (state) formStatus.dataset.state = state;
    else delete formStatus.dataset.state;
}

function errorElementFor(control) {
    return document.getElementById(`${control.name}-error`)
}

function showFieldError(control, message) {
    control.setAttribute('aria-invalid', true);
    const errorElement = errorElementFor(control);
    if (errorElement) errorElement.textContent = message;
}

function clearErrors() {
    for (const control of form.elements) {
        control.removeAttribute('aria-invalid');
        const errorElement = errorElementFor(control);
        if (errorElement) errorElement.textContent = '';
    }
}

function validateInBrowser() { // boolean, true if no errors
    const invalid = [...form.elements].filter((control) => control.willValidate && !control.checkValidity());
    for (const control of invalid) showFieldError(control, control.validationMessage);
    invalid[0]?.focus();
    return invalid.length === 0;
}

const sessionEntries = [];
let nextLocalNumber = 1;

const hoursFormat = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function readForm() {
    // FormData collect every named control: and pair them with their resulting value
    const data = new FormData(form);
    return {
        consultantId: data.get('consultantId').trim().toUpperCase(),
        engagementId: data.get('engagementId').trim().toUpperCase(),
        date: data.get('date'),
        hours: Number(data.get('hours')),
        billable: data.has('billable'), // an unchecked checkbox is totally blank, no value
        description: data.get('description'),
    }
}

function cell(text) {
    const td = document.createElement('td');
    td.textContent = text;
    return td;
}

function entryRow(entry) {
    const hours = cell(hoursFormat.format(entry.hours));
    hours.className = 'num';
    const row = document.createElement('tr');
    row.dataset.id = entry.id
    row.append(
        cell(entry.id),
        cell(entry.date),
        cell(entry.consultantId),
        cell(entry.engagementId),
        hours,
        cell(entry.billable ? 'Yes' : 'No'),
        cell(entry.description || '-'),
    );
    return row;
}

function renderSession() {
    sessionRows.replaceChildren(...sessionEntries.map(entryRow));
    const total = sessionEntries.reduce((sum, entry) => sum + entry.hours, 0);
    const count = sessionEntries.length;
    sessionTotal.textContent = count === 0 ? 'No entries logged yet.' : `${count} logged, ${hoursFormat.format(total)} hours this session.`
}

function showApiError(error) {
    // display for 400 errors
    if (error instanceof ApiError && error.status === 400){
        const control = form.elements.namedItem(error.body?.field ?? "");
        if (control) {
            showFieldError(control, error.body.message);
            control.focus();
            setFormStatus('The timesheet service rejected one of the fields. Fix it and save again.', 'error');
            return;
        }
    }

    // display for 409 errors
    if (error instanceof ApiError && error.status === 409){
        showFieldError(engagementInput, error.body.message);
        engagementInput.focus();
        setFormStatus('The timesheet service refused this engagement.', 'error');
        return;
    }

    // display for 500 errors
    setFormStatus(`Could not save the entry: ${error.message}`, 'error')
}

form.addEventListener('submit', async (event) => {
    event.preventDefault();
    // validation logic to validate the form in the browser
    clearErrors();
    if (!validateInBrowser()) {
        setFormStatus('Fix the highlighted fields, then save again.', 'error');
        return;
    }

    submitButton.disabled = true;
    setFormStatus('Saving...');
    try {
        const entry = await postJson('/time-entries', readForm());
        sessionEntries.unshift(entry);
        renderSession();
        form.reset();
        setFormStatus(`Saved ${entry.id}: ${entry.description}`, 'success');
    } catch (error) {
        showApiError(error);
    } finally {
        submitButton.disabled = false;
    }
    
    // const entry = { id: `LOCAL-${nextLocalNumber++}`, ...readForm() };
    // sessionEntries.unshift(entry);
    // renderSession();
    // form.reset();

    // setFormStatus(`Logged ${entry.id}: ${entry.description}`, 'success');
})