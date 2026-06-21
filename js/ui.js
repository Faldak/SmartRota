// ui.js — rendering helpers (DOM only, no business logic)
'use strict';

import { DAYS, slotKey } from './state.js';
import {
  activeDays, employeeHours, costBreakdown, coverage, validate, insights,
  shiftHours, fmtH, fmtMoney, empById, requiredFor
} from './scheduler.js';
import { t } from './i18n.js';

const AVATAR_COLORS = ['#1f49d6', '#0e8a74', '#b9560a', '#7a4ce0', '#0f7bb9', '#c2306a', '#3a7d2c'];
export function avatarColor(name) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}
export function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0].toUpperCase()).join('');
}
const el = (id) => document.getElementById(id);

const todayKey = DAYS[(new Date().getDay() + 6) % 7]; // Mon-based

export function renderAll(state, h) {
  renderKpis(state);
  renderTeam(state, h);
  renderShifts(state, h);
  renderOpenDays(state, h);
  renderBoard(state, h);
  renderCost(state);
  renderIssues(state);
  renderInsights(state);
  el('orgName').textContent = state.meta.orgName || 'SmartRota';
}

function renderKpis(state) {
  const cov = coverage(state);
  const cost = costBreakdown(state);
  const issues = validate(state);
  const errors = issues.filter(i => i.level === 'error').length;
  const covPct = Math.round(cov.ratio * 100);

  el('kpis').innerHTML = `
    ${kpi('brand', t('kpi.coverage'), `${covPct}%`, t('kpi.seats', { filled: cov.filled, required: cov.required }))}
    ${kpi('ok', t('kpi.hours'), fmtH(cost.totalHours), t('kpi.members', { n: state.employees.length }))}
    ${kpi('cost', t('kpi.cost'), fmtMoney(cost.total, state.meta.currency), t('kpi.avgPerH', { v: fmtMoney(cost.totalHours ? cost.total / cost.totalHours : 0, state.meta.currency) }))}
    ${kpi(errors ? 'warn' : 'ok', t('kpi.conflicts'), String(errors), errors ? t('kpi.attention') : t('kpi.allgood'))}
  `;
}
function kpi(kind, label, value, sub) {
  return `<div class="kpi kpi--${kind}"><div class="kpi__label">${label}</div><div class="kpi__value">${value}</div><div class="kpi__sub">${sub}</div></div>`;
}

function renderTeam(state, h) {
  const hours = employeeHours(state);
  const list = el('teamList');
  list.innerHTML = '';
  state.employees.forEach(e => {
    const hrs = hours[e.id] || 0;
    const pct = Math.min(100, e.maxHours ? (hrs / e.maxHours) * 100 : 0);
    let barCls = '';
    if (hrs > e.maxHours + 1e-6) barCls = 'is-over';
    else if (e.minHours && hrs < e.minHours - 1e-6) barCls = 'is-under';
    const li = document.createElement('li');
    li.className = 'member';
    li.tabIndex = 0;
    li.innerHTML = `
      <span class="avatar" style="background:${avatarColor(e.name)}">${initials(e.name)}</span>
      <span class="member__main">
        <span class="member__name">${esc(e.name)}</span>
        <span class="member__role">${esc(e.role || '—')} · ${fmtMoney(e.rate, state.meta.currency)}/${t('unit.h')}</span>
      </span>
      <span class="member__hours">
        <b>${fmtH(hrs)}</b>
        <span class="member__bar ${barCls}"><i style="width:${pct}%"></i></span>
      </span>`;
    li.addEventListener('click', () => h.openEmployee(e.id));
    li.addEventListener('keydown', ev => { if (ev.key === 'Enter') h.openEmployee(e.id); });
    list.appendChild(li);
  });
}

function renderShifts(state, h) {
  const list = el('shiftList');
  list.innerHTML = '';
  state.shifts.forEach(s => {
    const li = document.createElement('li');
    li.className = 'shift-row';
    li.innerHTML = `
      <span>
        <span class="shift-row__name">${esc(s.name)}</span><br>
        <span class="shift-row__time">${s.start}–${s.end} · ${fmtH(shiftHours(s))}</span>
      </span>
      <span class="shift-row__req">${t('shift.req', { n: s.required })}</span>`;
    li.addEventListener('click', () => h.openShift(s.id));
    list.appendChild(li);
  });
}

function renderOpenDays(state, h) {
  const row = el('openDays');
  row.innerHTML = '';
  DAYS.forEach(d => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'day-toggle' + (state.openDays.includes(d) ? ' is-on' : '');
    b.textContent = t('dayShort.' + d);
    b.addEventListener('click', () => h.toggleDay(d));
    row.appendChild(b);
  });
}

function renderBoard(state, h) {
  const days = activeDays(state);
  const board = el('board');
  board.style.setProperty('--cols', days.length);
  board.innerHTML = '';

  // header row
  const head = rowEl();
  head.appendChild(cellEl('board__corner', `<small style="font-size:.66rem;color:var(--ink-3);font-weight:700;text-transform:uppercase;letter-spacing:.1em">${t('board.corner')}</small>`));
  days.forEach(d => {
    const c = cellEl('board__dayhead' + (d === todayKey ? ' is-today' : ''), `<b>${t('day.' + d)}</b><small>${t('dayShort.' + d)}</small>`);
    head.appendChild(c);
  });
  board.appendChild(head);

  // shift rows
  state.shifts.forEach(shift => {
    const row = rowEl();
    row.appendChild(cellEl('board__rowlabel', `<b>${esc(shift.name)}</b><span>${shift.start}–${shift.end}</span>`));
    days.forEach(day => {
      const cell = document.createElement('div');
      const arr = state.assignments[slotKey(day, shift.id)] || [];
      const req = requiredFor(state, day, shift.id);
      const short = arr.length < req;
      const custom = state.requirements && state.requirements[slotKey(day, shift.id)] != null;
      cell.className = 'cell' + (short ? ' is-short' : '') + (custom ? ' is-custom' : '');
      cell.innerHTML = arr.map(id => {
        const e = empById(state, id);
        if (!e) return '';
        return `<span class="chip"><span class="chip__dot" style="background:${avatarColor(e.name)}"></span><span class="chip__name">${esc(e.name.split(' ')[0])}</span></span>`;
      }).join('') + (short
        ? `<span class="cell__gap">${t('cell.open', { n: arr.length, req, open: req - arr.length })}</span>`
        : `<span class="cell__ok">${t('cell.staffed', { n: arr.length, req })}</span>`);
      cell.addEventListener('click', () => h.openCell(day, shift.id));
      row.appendChild(cell);
    });
    board.appendChild(row);
  });
}
function rowEl() { const r = document.createElement('div'); r.className = 'board__row'; return r; }
function cellEl(cls, html) { const c = document.createElement('div'); c.className = cls; c.innerHTML = html; return c; }

function renderCost(state) {
  const { rows, total, totalHours } = costBreakdown(state);
  const cur = state.meta.currency;
  const head = `<div class="cost-row cost-row--head"><span>${t('cost.member')}</span><span>${t('cost.hours')}</span><span class="col-ot">${t('cost.ot')}</span><span>${t('cost.rate')}</span><span>${t('cost.cost')}</span></div>`;
  const body = rows.map(r => `
    <div class="cost-row">
      <span class="cost-name"><span class="avatar" style="background:${avatarColor(r.name)};width:26px;height:26px;border-radius:7px;font-size:.7rem">${initials(r.name)}</span><b>${esc(r.name)}</b></span>
      <span class="num">${fmtH(r.hours)}</span>
      <span class="num col-ot">${r.overtime > 0 ? fmtH(r.overtime) + '<span class="ot-tag">OT</span>' : '—'}</span>
      <span class="num">${fmtMoney(r.rate, cur)}</span>
      <span class="num">${fmtMoney(r.cost, cur)}</span>
    </div>`).join('');
  const totalRow = `
    <div class="cost-row cost-row--total">
      <span class="cost-name"><b>${t('cost.total')}</b></span>
      <span class="num">${fmtH(totalHours)}</span>
      <span class="num col-ot"></span>
      <span class="num"></span>
      <span class="num">${fmtMoney(total, cur)}</span>
    </div>`;
  el('costTable').innerHTML = head + body + totalRow;
  el('costFootnote').textContent = t('cost.footnote', { h: state.meta.overtimeAfter, m: state.meta.overtimeMultiplier });
}

function renderIssues(state) {
  const issues = validate(state);
  const ul = el('issues');
  const count = el('issueCount');
  const errors = issues.filter(i => i.level === 'error').length;
  ul.innerHTML = '';
  if (!issues.length) {
    ul.innerHTML = `<li class="issue issue--ok"><span class="issue__dot"></span><span>${t('val.ready')}</span></li>`;
    count.textContent = 'OK';
    count.className = 'pill pill--good';
    return;
  }
  count.textContent = String(issues.length);
  count.className = 'pill ' + (errors ? 'pill--bad' : 'pill--neutral');
  // errors first
  issues.sort((a, b) => (a.level === 'error' ? -1 : 1) - (b.level === 'error' ? -1 : 1));
  issues.forEach(i => {
    const li = document.createElement('li');
    li.className = 'issue issue--' + (i.level === 'error' ? 'error' : 'warn');
    li.innerHTML = `<span class="issue__dot"></span><span>${esc(i.text)}</span>`;
    ul.appendChild(li);
  });
}

function renderInsights(state) {
  const wrap = el('insights');
  if (!wrap) return;
  const ins = insights(state);
  const cur = state.meta.currency;
  const budget = state.meta.weeklyBudget || 0;

  let budgetSub, budgetCls;
  if (!budget) { budgetSub = t('ins.budgetOff'); budgetCls = ''; }
  else if (ins.total > budget + 1e-6) { budgetSub = t('ins.over', { v: fmtMoney(ins.total - budget, cur) }); budgetCls = 'is-over'; }
  else { budgetSub = t('ins.under', { v: fmtMoney(budget - ins.total, cur) }); budgetCls = 'is-ok'; }

  const bars = ins.perDay.map(d => {
    const pct = Math.round(d.ratio * 100);
    const cls = pct >= 100 ? 'is-full' : (pct >= 60 ? 'is-mid' : 'is-low');
    return `<div class="daybar"><span class="daybar__lab">${t('dayShort.' + d.day)}</span><span class="daybar__track"><i class="${cls}" style="width:${Math.max(4, pct)}%"></i></span><span class="daybar__val">${pct}%</span></div>`;
  }).join('');

  wrap.innerHTML = `
    <div class="insight-grid">
      <div class="insight"><span class="insight__lab">${t('ins.avgUtil')}</span><span class="insight__val">${Math.round(ins.avgUtil * 100)}%</span></div>
      <div class="insight"><span class="insight__lab">${t('ins.headcount')}</span><span class="insight__val">${ins.scheduled}/${state.employees.length}</span></div>
      <div class="insight"><span class="insight__lab">${t('ins.perDay')}</span><span class="insight__val">${fmtMoney(ins.costPerDay, cur)}</span></div>
      <div class="insight insight--budget ${budgetCls}"><span class="insight__lab">${t('ins.budget')}</span><span class="insight__val">${budget ? fmtMoney(budget, cur) : '—'}</span><span class="insight__sub">${budgetSub}</span></div>
    </div>
    <div class="daybars">${bars}</div>`;
}

export function toast(msg) {
  const tn = el('toast');
  tn.textContent = msg;
  tn.classList.add('is-visible');
  clearTimeout(tn._timer);
  tn._timer = setTimeout(() => tn.classList.remove('is-visible'), 2400);
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
