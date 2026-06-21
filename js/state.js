// state.js — data model, persistence and seed data
'use strict';

export const STORAGE_KEY = 'smartrota.v2';

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const DAY_LABEL = {
  Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday',
  Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday'
};
export const DAY_SHORT = {
  Mon: 'Mon', Tue: 'Tue', Wed: 'Wed', Thu: 'Thu', Fri: 'Fri', Sat: 'Sat', Sun: 'Sun'
};

let uid = 0;
export const newId = (prefix = 'id') => `${prefix}_${Date.now().toString(36)}_${(uid++).toString(36)}`;

export const slotKey = (day, shiftId) => `${day}__${shiftId}`;

// --- default / seed scenario: a 24/7 customer-support operations centre ---
// A serious round-the-clock operation: morning / day / evening shifts out of the
// box, with an optional night shift the user can add in one click.
function seed() {
  const sMorning = 'sft_morning';
  const sDay = 'sft_day';
  const sEvening = 'sft_evening';

  const shifts = [
    { id: sMorning, name: 'Morning', start: '07:00', end: '13:00', required: 2 },
    { id: sDay, name: 'Day', start: '13:00', end: '18:00', required: 2 },
    { id: sEvening, name: 'Evening', start: '18:00', end: '23:00', required: 1 }
  ];

  const all = [sMorning, sDay, sEvening];
  const week = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const fullAvail = () => Object.fromEntries(week.map(d => [d, all.slice()]));
  const some = (days, shiftsArr) => Object.fromEntries(week.map(d => [d, days.includes(d) ? shiftsArr.slice() : []]));

  // Capacity comfortably exceeds demand so a generated rota is fully covered,
  // while a couple of availability limits still demonstrate constraint handling.
  const employees = [
    { id: newId('emp'), name: 'Aigerim Sultan', role: 'Shift Lead', rate: 2600, maxHours: 40, minHours: 24, availability: fullAvail() },
    { id: newId('emp'), name: 'Daniyar Akhmet', role: 'Senior Operator', rate: 2100, maxHours: 40, minHours: 22, availability: fullAvail() },
    { id: newId('emp'), name: 'Madina Rakhat', role: 'Operator', rate: 1800, maxHours: 36, minHours: 18, availability: fullAvail() },
    { id: newId('emp'), name: 'Aruzhan Beksultan', role: 'Operator', rate: 1750, maxHours: 34, minHours: 16, availability: fullAvail() },
    { id: newId('emp'), name: 'Timur Zhanibek', role: 'Dispatcher', rate: 1950, maxHours: 38, minHours: 18, availability: fullAvail() },
    { id: newId('emp'), name: 'Saltanat Orazaly', role: 'Senior Operator', rate: 2050, maxHours: 36, minHours: 18, availability: fullAvail() },
    { id: newId('emp'), name: 'Bekzat Almas', role: 'Operator', rate: 1700, maxHours: 34, minHours: 16, availability: fullAvail() },
    { id: newId('emp'), name: 'Yerlan Kassym', role: 'Operator', rate: 1700, maxHours: 32, minHours: 14, availability: some(['Wed', 'Thu', 'Fri', 'Sat', 'Sun'], [sDay, sEvening]) },
    { id: newId('emp'), name: 'Nurlan Serik', role: 'Operator', rate: 1850, maxHours: 30, minHours: 12, availability: some(['Thu', 'Fri', 'Sat', 'Sun'], all) }
  ];

  return {
    meta: {
      orgName: 'Meridian Support Center',
      currency: 'KZT',
      overtimeAfter: 40,
      overtimeMultiplier: 1.5,
      weeklyBudget: 0
    },
    openDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    roles: ['Shift Lead', 'Senior Operator', 'Operator', 'Dispatcher'],
    shifts,
    employees,
    assignments: {},
    // per-cell staffing overrides, keyed by slotKey(day, shiftId) -> number.
    // When a cell is absent here, the shift's default `required` applies.
    requirements: {}
  };
}

// --- persistence ---
export function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seed();
    const data = JSON.parse(raw);
    return migrate(data);
  } catch (e) {
    console.warn('State load failed, using seed.', e);
    return seed();
  }
}

function migrate(data) {
  const base = seed();
  const merged = { ...base, ...data };
  merged.meta = { ...base.meta, ...(data.meta || {}) };
  merged.assignments = data.assignments || {};
  merged.requirements = (data.requirements && typeof data.requirements === 'object') ? data.requirements : {};
  if (!Array.isArray(merged.shifts) || !merged.shifts.length) merged.shifts = base.shifts;
  if (!Array.isArray(merged.employees)) merged.employees = base.employees;
  if (!Array.isArray(merged.openDays) || !merged.openDays.length) merged.openDays = base.openDays;
  if (!Array.isArray(merged.roles) || !merged.roles.length) merged.roles = base.roles;
  return merged;
}

let saveTimer = null;
export function save(state) {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn('State save failed.', e);
    }
  }, 120);
}

export function resetState() {
  localStorage.removeItem(STORAGE_KEY);
  return seed();
}

export function freshSeed() {
  return seed();
}
