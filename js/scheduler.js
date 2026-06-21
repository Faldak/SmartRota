// scheduler.js — the automation engine
// Pure functions: assignment, cost, coverage, validation. No DOM here.
'use strict';

import { DAYS, slotKey } from './state.js';
import { t } from './i18n.js';

function cloneAssign(a) {
  const out = {};
  for (const k of Object.keys(a || {})) out[k] = (a[k] || []).slice();
  return out;
}

// --- time helpers ---
export function shiftHours(shift) {
  const [sh, sm] = shift.start.split(':').map(Number);
  const [eh, em] = shift.end.split(':').map(Number);
  let mins = (eh * 60 + em) - (sh * 60 + sm);
  if (mins < 0) mins += 24 * 60; // overnight safety
  return mins / 60;
}

export function activeDays(state) {
  return DAYS.filter(d => state.openDays.includes(d));
}

export function shiftById(state, id) {
  return state.shifts.find(s => s.id === id);
}

/**
 * How many people a specific day+shift cell needs. A per-cell override in
 * state.requirements wins; otherwise the shift's default `required` applies.
 */
export function requiredFor(state, day, shiftId) {
  const r = state.requirements && state.requirements[slotKey(day, shiftId)];
  if (r != null && r !== '' && !Number.isNaN(+r)) return Math.max(0, Math.round(+r));
  const s = shiftById(state, shiftId);
  return s ? s.required : 0;
}

export function empById(state, id) {
  return state.employees.find(e => e.id === id);
}

function isAvailable(emp, day, shiftId) {
  const a = emp.availability && emp.availability[day];
  return Array.isArray(a) && a.includes(shiftId);
}

// hours already assigned to an employee across the current schedule
export function employeeHours(state) {
  const map = {};
  state.employees.forEach(e => (map[e.id] = 0));
  for (const key of Object.keys(state.assignments)) {
    const shiftId = key.split('__')[1];
    const shift = shiftById(state, shiftId);
    if (!shift) continue;
    const h = shiftHours(shift);
    for (const empId of state.assignments[key]) {
      if (map[empId] != null) map[empId] += h;
    }
  }
  return map;
}

// already assigned this day (to prevent double-booking the same person)
function assignedThisDay(state, day, empId) {
  return state.shifts.some(s => {
    const arr = state.assignments[slotKey(day, s.id)];
    return arr && arr.includes(empId);
  });
}

/**
 * Auto-generate a full schedule from scratch.
 * Greedy + fairness: for each open slot, pick available employees with the
 * fewest assigned hours so far (and respecting max-hours and no double-booking).
 */
export function autoGenerate(state, { preserveExisting = false } = {}) {
  const next = { ...state, assignments: preserveExisting ? { ...state.assignments } : {} };
  const hours = employeeHours(next);
  const days = activeDays(next);

  // sort days/shifts deterministically for stable output
  for (const day of days) {
    for (const shift of next.shifts) {
      const key = slotKey(day, shift.id);
      const current = preserveExisting ? (next.assignments[key] || []).slice() : [];
      const need = requiredFor(next, day, shift.id) - current.length;
      if (need <= 0) { next.assignments[key] = current; continue; }

      const h = shiftHours(shift);
      const candidates = next.employees
        .filter(e => !current.includes(e.id))
        .filter(e => isAvailable(e, day, shift.id))
        .filter(e => hours[e.id] + h <= e.maxHours + 1e-6)
        .filter(e => !dayHas(next, day, e.id, current))
        .sort((a, b) => {
          // fairness: distance below their target (minHours) first, then fewest hours
          const da = (a.minHours || 0) - hours[a.id];
          const db = (b.minHours || 0) - hours[b.id];
          if (Math.abs(db - da) > 1e-6) return db - da;
          return hours[a.id] - hours[b.id];
        });

      const picked = candidates.slice(0, need).map(e => e.id);
      picked.forEach(id => (hours[id] += h));
      next.assignments[key] = current.concat(picked);
    }
  }
  return next;
}

function dayHas(state, day, empId, currentSlot) {
  if (currentSlot && currentSlot.includes(empId)) return true;
  return assignedThisDay(state, day, empId);
}

/** Fill only the empty seats in the existing schedule. */
export function autoFill(state) {
  return autoGenerate(state, { preserveExisting: true });
}

/**
 * Balance hours: even out the workload by swapping people between slots so that
 * utilisation (hours / max) is distributed more evenly. Coverage is preserved
 * (every swap is 1-for-1) and all constraints are respected.
 */
export function balanceHours(state) {
  const next = { ...state, assignments: cloneAssign(state.assignments) };
  const hours = employeeHours(next);
  const days = activeDays(next);
  let guard = 0;
  while (guard++ < 400) {
    let best = null, bestDelta = -1e-9;
    for (const day of days) {
      for (const shift of next.shifts) {
        const key = slotKey(day, shift.id);
        const arr = next.assignments[key] || [];
        const h = shiftHours(shift);
        for (const aId of arr) {
          const a = empById(next, aId); if (!a) continue;
          const ua = a.maxHours ? hours[a.id] / a.maxHours : 0;
          const newUa = a.maxHours ? (hours[a.id] - h) / a.maxHours : 0;
          for (const b of next.employees) {
            if (b.id === aId || arr.includes(b.id)) continue;
            if (!isAvailable(b, day, shift.id)) continue;
            if (assignedThisDay(next, day, b.id)) continue;
            if (hours[b.id] + h > b.maxHours + 1e-6) continue;
            const ub = b.maxHours ? hours[b.id] / b.maxHours : 0;
            const newUb = b.maxHours ? (hours[b.id] + h) / b.maxHours : 0;
            const delta = (newUa * newUa - ua * ua) + (newUb * newUb - ub * ub);
            if (delta < bestDelta) { bestDelta = delta; best = { key, aId, bId: b.id, h }; }
          }
        }
      }
    }
    if (!best) break;
    const arr = next.assignments[best.key];
    next.assignments[best.key] = arr.map(id => id === best.aId ? best.bId : id);
    hours[best.aId] -= best.h; hours[best.bId] += best.h;
  }
  return next;
}

// cost of the hour band [from, to) for one employee, overtime-aware
function bandCost(emp, from, to, meta) {
  const ot = meta.overtimeAfter || 1e9;
  const m = meta.overtimeMultiplier || 1;
  let c = 0;
  const reg = Math.min(to, ot) - Math.min(from, ot);
  if (reg > 0) c += reg * emp.rate;
  const over = Math.max(to, ot) - Math.max(from, ot);
  if (over > 0) c += over * emp.rate * m;
  return c;
}

/**
 * Optimise cost: keep the same coverage but swap a higher-cost person for a
 * cheaper available one wherever it lowers the weekly labour bill.
 */
export function optimizeCost(state) {
  const next = { ...state, assignments: cloneAssign(state.assignments) };
  const hours = employeeHours(next);
  const days = activeDays(next);
  let guard = 0;
  while (guard++ < 400) {
    let best = null, bestDelta = -1e-6;
    for (const day of days) {
      for (const shift of next.shifts) {
        const key = slotKey(day, shift.id);
        const arr = next.assignments[key] || [];
        const h = shiftHours(shift);
        for (const aId of arr) {
          const a = empById(next, aId); if (!a) continue;
          const removeCost = bandCost(a, hours[a.id] - h, hours[a.id], next.meta);
          for (const b of next.employees) {
            if (b.id === aId || arr.includes(b.id)) continue;
            if (!isAvailable(b, day, shift.id)) continue;
            if (assignedThisDay(next, day, b.id)) continue;
            if (hours[b.id] + h > b.maxHours + 1e-6) continue;
            const addCost = bandCost(b, hours[b.id], hours[b.id] + h, next.meta);
            const delta = addCost - removeCost;
            if (delta < bestDelta) { bestDelta = delta; best = { key, aId, bId: b.id, h }; }
          }
        }
      }
    }
    if (!best) break;
    const arr = next.assignments[best.key];
    next.assignments[best.key] = arr.map(id => id === best.aId ? best.bId : id);
    hours[best.aId] -= best.h; hours[best.bId] += best.h;
  }
  return next;
}

/**
 * Auto-resolve conflicts: drop availability violations, fix double-bookings,
 * trim anyone over their max, then fill the gaps that frees up.
 */
export function autoResolve(state) {
  let next = { ...state, assignments: cloneAssign(state.assignments) };
  const days = activeDays(next);

  // 1. remove availability violations
  for (const day of days) {
    for (const shift of next.shifts) {
      const key = slotKey(day, shift.id);
      next.assignments[key] = (next.assignments[key] || [])
        .filter(id => { const e = empById(next, id); return e && isAvailable(e, day, shift.id); });
    }
  }
  // 2. one shift per person per day (keep the earliest shift)
  for (const day of days) {
    const seen = new Set();
    for (const shift of next.shifts) {
      const key = slotKey(day, shift.id);
      next.assignments[key] = (next.assignments[key] || [])
        .filter(id => { if (seen.has(id)) return false; seen.add(id); return true; });
    }
  }
  // 3. trim anyone over their weekly maximum
  const hours = employeeHours(next);
  for (const e of next.employees) {
    if (hours[e.id] <= e.maxHours + 1e-6) continue;
    for (const day of days) {
      for (const shift of next.shifts) {
        if (hours[e.id] <= e.maxHours + 1e-6) break;
        const key = slotKey(day, shift.id);
        const arr = next.assignments[key] || [];
        const idx = arr.indexOf(e.id);
        if (idx >= 0) { arr.splice(idx, 1); next.assignments[key] = arr; hours[e.id] -= shiftHours(shift); }
      }
    }
  }
  // 4. fill the resulting gaps
  next = autoFill(next);
  return next;
}

// --- analytics ---
export function costBreakdown(state) {
  const hours = employeeHours(state);
  const rows = state.employees.map(e => {
    const h = hours[e.id] || 0;
    const ot = Math.max(0, h - (state.meta.overtimeAfter || 1e9));
    const reg = h - ot;
    const cost = reg * e.rate + ot * e.rate * (state.meta.overtimeMultiplier || 1);
    return {
      id: e.id, name: e.name, role: e.role, hours: h, regular: reg,
      overtime: ot, rate: e.rate, cost,
      target: e.minHours || 0, max: e.maxHours,
      utilization: e.maxHours ? h / e.maxHours : 0
    };
  });
  const total = rows.reduce((s, r) => s + r.cost, 0);
  const totalHours = rows.reduce((s, r) => s + r.hours, 0);
  return { rows, total, totalHours };
}

export function coverage(state) {
  const days = activeDays(state);
  let required = 0, filled = 0;
  const gaps = [];
  for (const day of days) {
    for (const shift of state.shifts) {
      const arr = state.assignments[slotKey(day, shift.id)] || [];
      const req = requiredFor(state, day, shift.id);
      required += req;
      filled += Math.min(arr.length, req);
      if (arr.length < req) {
        gaps.push({ day, shift, missing: req - arr.length });
      }
    }
  }
  return { required, filled, gaps, ratio: required ? filled / required : 1 };
}

/** Validate every business rule and return a list of issues. */
export function validate(state) {
  const issues = [];
  const days = activeDays(state);
  const hours = employeeHours(state);

  // understaffing
  for (const day of days) {
    for (const shift of state.shifts) {
      const arr = state.assignments[slotKey(day, shift.id)] || [];
      const req = requiredFor(state, day, shift.id);
      if (arr.length < req) {
        issues.push({ level: 'error', type: 'understaffed',
          text: t('val.understaffed', { day: t('day.' + day), shift: shift.name, n: arr.length, req }) });
      }
    }
  }

  // per-employee checks
  for (const e of state.employees) {
    const h = hours[e.id] || 0;
    if (h > e.maxHours + 1e-6) {
      issues.push({ level: 'error', type: 'overhours',
        text: t('val.overhours', { name: e.name, h: fmtH(h), max: e.maxHours }) });
    } else if (e.minHours && h < e.minHours - 1e-6 && h > 0) {
      issues.push({ level: 'warn', type: 'underhours',
        text: t('val.underhours', { name: e.name, h: fmtH(h), min: e.minHours }) });
    } else if (h === 0) {
      issues.push({ level: 'warn', type: 'unscheduled',
        text: t('val.unscheduled', { name: e.name }) });
    }

    // availability + double booking
    for (const day of days) {
      let assignedToday = 0;
      for (const shift of state.shifts) {
        const arr = state.assignments[slotKey(day, shift.id)] || [];
        if (arr.includes(e.id)) {
          assignedToday++;
          if (!(e.availability[day] || []).includes(shift.id)) {
            issues.push({ level: 'error', type: 'availability',
              text: t('val.availability', { name: e.name, day: t('day.' + day), shift: shift.name }) });
          }
        }
      }
      if (assignedToday > 1) {
        issues.push({ level: 'warn', type: 'doublebook',
          text: t('val.doublebook', { name: e.name, n: assignedToday, day: t('day.' + day) }) });
      }
    }
  }
  return issues;
}

export function fmtH(h) {
  return (Math.round(h * 10) / 10).toString().replace(/\.0$/, '') + t('unit.h');
}

// insights / analytics for the dashboard
export function insights(state) {
  const days = activeDays(state);
  const hours = employeeHours(state);
  const { total } = costBreakdown(state);
  const perDay = days.map(day => {
    let req = 0, filled = 0;
    for (const shift of state.shifts) {
      const arr = state.assignments[slotKey(day, shift.id)] || [];
      const need = requiredFor(state, day, shift.id);
      req += need;
      filled += Math.min(arr.length, need);
    }
    return { day, req, filled, ratio: req ? filled / req : 1 };
  });
  const utils = state.employees.map(e => (e.maxHours ? (hours[e.id] || 0) / e.maxHours : 0));
  const avgUtil = utils.length ? utils.reduce((s, u) => s + u, 0) / utils.length : 0;
  const scheduled = state.employees.filter(e => (hours[e.id] || 0) > 0).length;
  const sorted = perDay.slice().sort((a, b) => b.filled - a.filled);
  const busiest = sorted[0];
  const quietest = sorted[sorted.length - 1];
  return {
    perDay, avgUtil, scheduled,
    busiest, quietest,
    costPerDay: days.length ? total / days.length : 0,
    total
  };
}

export function fmtMoney(n, currency = 'KZT') {
  const rounded = Math.round(n);
  const grouped = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${grouped} ${currency}`;
}
