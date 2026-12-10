// import snapshot from '../data/engagements.json' with { type: 'json'}
import { getJson } from './api.js';
import { normalizeStatus, STATUS_LABELS } from './status.js';

// console.log(`Loaded ${snapshot.engagements.count} engagements and ${snapshot.billingReport.rows.length} billing rows`)

const rows = document.querySelector('#engagement-rows');
const activeValue = document.querySelector('#summary-active');
const hoursValue = document.querySelector('#summary-hours');
const amountValue = document.querySelector('#summary-amount');
const statusMessage = document.querySelector('#dashboard-status');

let allItems = [];

// Build formatters once and reuse them for every value.
const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const moneyFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

// View code must never throw: a missing or bad number renders as a dash.
function formatNumber(value, format = numberFormat) {
  const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) ? format.format(n) : '—';
}

// Join each engagement to its billing row. No row means no time logged: a real zero.
function joinBilling(engagements, report) {
  const billingById = new Map(report.rows.map((row) => [row.engagementId, row]));
  return engagements.items.map((engagement) => {
    const billing = billingById.get(engagement.id);
    return { ...engagement, hours: billing?.hours ?? 0, billableAmount: billing?.billableAmount ?? 0 };
  });
}

// Rendering the summary information onto the Engagement Dashboard cards
function renderSummary(items) {
    const active = items.filter((e) => normalizeStatus(e.status) === 'active').length
    const hours = items.reduce((sum, e) => sum + e.hours, 0);
    const amount = items.reduce((sum, e) => sum + e.billableAmount, 0);
    // if you want to change HTML elements use DOM
    activeValue.textContent = formatNumber(active);
    hoursValue.textContent = formatNumber(hours);
    amountValue.textContent = formatNumber(amount, moneyFormat);
}

// allItems = joinBilling(snapshot.engagements, snapshot.billingReport);

// cells
function cell(text) {
    const td = document.createElement('td');
    td.textContent = text;
    return td;
}

// Numeric cells get class="num" so they right-align under their headers.
function numCell(text) {
  const td = cell(text);
  td.className = 'num';
  return td;
}

// rows
function engagementRow(engagement) {
    const status = normalizeStatus(engagement.status);
    const statusCell = cell(STATUS_LABELS[status] ?? status);
    // dataset.status becomes the dataset attribute the CSS badge selects on
    statusCell.dataset.status = status;

    const row = document.createElement('tr');
    row.dataset.id = engagement.id;
    row.append(
        cell(engagement.id),
        cell(engagement.client?.trim()|| '-'),
        cell(engagement.name),
        cell(engagement.practice),
        statusCell,
        numCell(formatNumber(engagement.budgetHours)),
        numCell(formatNumber(engagement.hours)),
        numCell(formatNumber(engagement.billableAmount, moneyFormat)),
    )
    return row;
}

function messageRow(text) {
    const td = cell(text);
    td.colSpan = 8;
    const row = document.createElement('tr');
    row.append(td);
    return row;
}

const tableHead = document.querySelector('#engagement-head');

let sort = { key: null, direction: 'ascending' };

const NUMERIC_KEYS = new Set(['budgetHours', 'hours', 'billableAmount']);

function compareBy(key) {
  return (a, b) => {
    // Number('3230') is 3230; missing values become 0 so the row still has a place.
    if (NUMERIC_KEYS.has(key)) return (Number(a[key]) || 0) - (Number(b[key]) || 0);
    const left = String(a[key] ?? '').trim();
    const right = String(b[key] ?? '').trim();
    return left.localeCompare(right);
  };
}

function visibleItems() {
  const wanted = statusFilter.value;
  const filtered = wanted === '' ? allItems : allItems.filter((e) => normalizeStatus(e.status) === wanted);
  if (sort.key === null) return filtered;
  // REMEMBER: sort() reorders the array in place; toSorted() returns a copy and leaves allItems alone.
  const sorted = filtered.toSorted(compareBy(sort.key));
  return sort.direction === 'ascending' ? sorted : sorted.reverse();
}

// a function that populates the table
function renderEngagements() {
    const items = visibleItems();
    if (items.length === 0) {
        rows.replaceChildren(messageRow('No engagements match this filter.'))
    } else {
        rows.replaceChildren(...items.map(engagementRow));
    }
    statusMessage.textContent = `Showing ${items.length} of ${allItems.length} engagements.`
}

const filterForm = document.querySelector('form.filters');
const statusFilter = document.querySelector('#status-filter');

async function loadDashboard() {
    const [engagements, report] = await Promise.all([getJson('/engagements'), getJson('/reports/billing')]);
    allItems = joinBilling(engagements, report);
    renderSummary(allItems);
    renderEngagements();
}
loadDashboard();
// renderEngagements();

filterForm.addEventListener('submit', (event) => {
    event.preventDefault();
    renderEngagements(); // rerender
});

tableHead.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-sort]');
    if (button === null) return;

    const key = button.dataset.sort;
    const flip = sort.key === key && sort.direction === 'ascending';
    sort = { key, direction: flip ? 'descending' : 'ascending' }

    for (const th of tableHead.querySelectorAll('th')) th.removeAttribute('aria-sort');
    button.closest('th').setAttribute('aria-sort', sort.direction);
    renderEngagements();
});