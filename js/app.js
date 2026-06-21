// app.js — controller: state, events, modals, automation triggers
'use strict';

import {
  load, save, resetState, freshSeed, newId, slotKey, DAYS
} from './state.js';
import {
  autoGenerate, autoFill, balanceHours, optimizeCost, autoResolve,
  employeeHours, shiftHours, activeDays, fmtH, fmtMoney, costBreakdown, empById, requiredFor
} from './scheduler.js';
import { renderAll, toast, esc, avatarColor, initials } from './ui.js';
import { t, getLang, setLang, applyStaticI18n } from './i18n.js';

let state = load();
const $ = (id) => document.getElementById(id);

const handlers = {
  openEmployee: openEmployeeModal,
  openShift: openShiftModal,
  openCell: openCellModal,
  toggleDay: (d) => {
    if (state.openDays.includes(d)) {
      if (state.openDays.length <= 1) return toast(t('toast.keepDay'));
      state.openDays = state.openDays.filter(x => x !== d);
    } else {
      state.openDays = DAYS.filter(x => state.openDays.includes(x) || x === d);
    }
    persist();
  }
};

function persist() { save(state); renderAll(state, handlers); }

// ---------- toolbar automation ----------
$('btnGenerate').addEventListener('click', () => { state = autoGenerate(state); persist(); toast(t('toast.generated')); });
$('btnFill').addEventListener('click', () => { state = autoFill(state); persist(); toast(t('toast.filled')); });
$('btnClear').addEventListener('click', () => { state.assignments = {}; persist(); toast(t('toast.cleared')); });
$('btnBalance').addEventListener('click', () => { state = balanceHours(state); persist(); toast(t('toast.balanced')); });
$('btnOptimize').addEventListener('click', () => {
  const before = costBreakdown(state).total;
  const next = optimizeCost(state);
  const after = costBreakdown(next).total;
  state = next; persist();
  toast(after < before - 1 ? t('toast.optimized') : t('toast.nothingOpt'));
});
$('btnResolve').addEventListener('click', () => { state = autoResolve(state); persist(); toast(t('toast.resolved')); });
$('btnExportPdf').addEventListener('click', () => exportSchedule('pdf'));
$('btnExportImg').addEventListener('click', () => exportSchedule('jpg'));
$('btnPrint').addEventListener('click', () => window.print());
$('btnSettings').addEventListener('click', openSettingsModal);
$('btnAddEmployee').addEventListener('click', () => openEmployeeModal(null));
$('btnAddShift').addEventListener('click', () => openShiftModal(null));
$('btnAddNight').addEventListener('click', addNightShift);

// ---------- language ----------
$('btnLang').addEventListener('click', () => {
  setLang(getLang() === 'ru' ? 'en' : 'ru');
  applyLanguage();
});
function applyLanguage() {
  applyStaticI18n(document);
  $('btnLang').textContent = getLang() === 'ru' ? 'EN' : 'RU';
  renderAll(state, handlers);
}

// keyboard shortcuts
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea') || document.querySelector('dialog[open]')) return;
  const k = e.key.toLowerCase();
  if (k === 'g') { $('btnGenerate').click(); }
  else if (k === 'f') { $('btnFill').click(); }
  else if (k === 'p' && !e.metaKey && !e.ctrlKey) { e.preventDefault(); window.print(); }
});

// ---------- employee modal ----------
let editingEmp = null;
function openEmployeeModal(id) {
  editingEmp = id ? empById(state, id) : null;
  $('empModalTitle').textContent = editingEmp ? t('emp.editTitle') : t('emp.addTitle');
  $('empName').value = editingEmp ? editingEmp.name : '';
  $('empRole').value = editingEmp ? editingEmp.role : '';
  $('empRate').value = editingEmp ? editingEmp.rate : 1800;
  $('empMin').value = editingEmp ? editingEmp.minHours : 16;
  $('empMax').value = editingEmp ? editingEmp.maxHours : 38;
  $('roleOptions').innerHTML = [...new Set(state.roles.concat(state.employees.map(e => e.role)))]
    .filter(Boolean).map(r => `<option value="${esc(r)}">`).join('');
  buildAvailGrid(editingEmp);
  // delete control
  let del = $('empDelete');
  const foot = $('employeeForm').querySelector('.modal__foot');
  if (del) del.remove();
  if (editingEmp) {
    del = document.createElement('button');
    del.id = 'empDelete'; del.type = 'submit'; del.value = 'delete'; del.formNoValidate = true;
    del.className = 'btn btn--danger'; del.textContent = t('btn.delete');
    del.style.marginRight = 'auto';
    foot.prepend(del);
  }
  $('employeeModal').showModal();
}

function buildAvailGrid(emp) {
  const grid = $('availGrid');
  grid.innerHTML = '';
  DAYS.forEach(d => {
    const row = document.createElement('div');
    row.className = 'avail-day';
    const chips = state.shifts.map(s => {
      const on = emp ? (emp.availability[d] || []).includes(s.id) : true;
      return `<button type="button" class="avail-chip${on ? ' is-on' : ''}" data-day="${d}" data-shift="${s.id}">${esc(s.name)}</button>`;
    }).join('');
    row.innerHTML = `<b>${t('dayShort.' + d)}</b><span class="avail-day__shifts">${chips}</span>`;
    grid.appendChild(row);
  });
  grid.querySelectorAll('.avail-chip').forEach(btn => {
    btn.addEventListener('click', () => btn.classList.toggle('is-on'));
  });
}

$('employeeForm').addEventListener('submit', (e) => {
  const action = e.submitter ? e.submitter.value : 'cancel';
  if (action === 'cancel') return;            // close freely, no validation
  if (action === 'delete') {
    if (editingEmp) {
      state.employees = state.employees.filter(x => x.id !== editingEmp.id);
      for (const k of Object.keys(state.assignments)) {
        state.assignments[k] = state.assignments[k].filter(x => x !== editingEmp.id);
      }
      toast(t('toast.memberRemoved'));
    }
    persist();
    return;
  }
  const name = $('empName').value.trim();
  if (!name) { e.preventDefault(); flagField($('empName')); toast(t('toast.nameNeeded')); return; }
  const availability = {};
  DAYS.forEach(d => { availability[d] = []; });
  $('availGrid').querySelectorAll('.avail-chip.is-on').forEach(btn => {
    availability[btn.dataset.day].push(btn.dataset.shift);
  });
  const payload = {
    name,
    role: $('empRole').value.trim() || t('emp.defaultRole'),
    rate: Math.max(0, +$('empRate').value || 0),
    minHours: Math.max(0, +$('empMin').value || 0),
    maxHours: Math.max(1, +$('empMax').value || 1),
    availability
  };
  if (editingEmp) Object.assign(editingEmp, payload);
  else state.employees.push({ id: newId('emp'), ...payload });
  if (payload.role && !state.roles.includes(payload.role)) state.roles.push(payload.role);
  persist();
  toast(editingEmp ? t('toast.memberUpdated') : t('toast.memberAdded'));
});

// ---------- shift modal ----------
let editingShift = null;
function openShiftModal(id) {
  editingShift = id ? state.shifts.find(s => s.id === id) : null;
  $('shiftModalTitle').textContent = editingShift ? t('sft.editTitle') : t('sft.addTitle');
  $('shiftName').value = editingShift ? editingShift.name : '';
  $('shiftStart').value = editingShift ? editingShift.start : '08:00';
  $('shiftEnd').value = editingShift ? editingShift.end : '14:00';
  $('shiftReq').value = editingShift ? editingShift.required : 2;
  $('shiftDelete').hidden = !editingShift;
  $('shiftModal').showModal();
}
$('shiftForm').addEventListener('submit', (e) => {
  const action = e.submitter ? e.submitter.value : 'cancel';
  if (action === 'cancel') return;
  if (action === 'delete') {
    if (editingShift) {
      state.shifts = state.shifts.filter(s => s.id !== editingShift.id);
      for (const k of Object.keys(state.assignments)) {
        if (k.split('__')[1] === editingShift.id) delete state.assignments[k];
      }
      state.employees.forEach(emp => {
        DAYS.forEach(d => { emp.availability[d] = (emp.availability[d] || []).filter(x => x !== editingShift.id); });
      });
      toast(t('toast.shiftRemoved'));
    }
    persist();
    return;
  }
  const name = $('shiftName').value.trim();
  if (!name) { e.preventDefault(); flagField($('shiftName')); toast(t('toast.nameNeeded')); return; }
  const payload = {
    name,
    start: $('shiftStart').value || '08:00',
    end: $('shiftEnd').value || '14:00',
    required: Math.max(1, +$('shiftReq').value || 1)
  };
  if (editingShift) Object.assign(editingShift, payload);
  else addShift(payload);
  persist();
  toast(editingShift ? t('toast.shiftUpdated') : t('toast.shiftAdded'));
});

function addShift(payload) {
  const id = newId('sft');
  state.shifts.push({ id, ...payload });
  state.employees.forEach(emp => DAYS.forEach(d => { (emp.availability[d] = emp.availability[d] || []).push(id); }));
  return id;
}

function addNightShift() {
  addShift({ name: getLang() === 'ru' ? 'Ночь' : 'Night', start: '23:00', end: '07:00', required: 1 });
  persist();
  toast(t('toast.nightAdded'));
}

// ---------- cell (manual assignment) modal ----------
let cellCtx = null;
function openCellModal(day, shiftId) {
  const shift = state.shifts.find(s => s.id === shiftId);
  if (!state.openDays.includes(day)) return;
  cellCtx = { day, shiftId };
  $('cellModalTitle').textContent = t('cell.title', { day: t('day.' + day), shift: shift.name });
  syncCellReqUI();
  const key = slotKey(day, shiftId);
  const assigned = state.assignments[key] || [];
  const hours = employeeHours(state);
  const list = $('assignList');
  list.innerHTML = '';
  state.employees.forEach(e => {
    const on = assigned.includes(e.id);
    const avail = (e.availability[day] || []).includes(shiftId);
    const li = document.createElement('li');
    li.className = 'assign-item' + (on ? ' is-on' : '') + (!avail ? ' is-unavail' : '');
    li.innerHTML = `
      <span class="assign-toggle"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l4 4L19 6"/></svg></span>
      <span><b style="font-size:.85rem">${esc(e.name)}</b><br><span class="assign-item__meta">${esc(e.role)} · ${fmtH(hours[e.id] || 0)}/${e.maxHours}${t('unit.h')}${avail ? '' : ' · ' + t('cell.unavail')}</span></span>
      <span class="avatar" style="background:${avatarColor(e.name)};width:26px;height:26px;border-radius:7px;font-size:.7rem">${initials(e.name)}</span>`;
    li.addEventListener('click', () => {
      const cur = state.assignments[key] || [];
      if (cur.includes(e.id)) state.assignments[key] = cur.filter(x => x !== e.id);
      else state.assignments[key] = cur.concat(e.id);
      save(state);
      openCellModal(day, shiftId);
      renderAll(state, handlers);
    });
    list.appendChild(li);
  });
  if (!$('cellModal').open) $('cellModal').showModal();
}

// per-cell staffing requirement editor
function syncCellReqUI() {
  if (!cellCtx) return;
  const shift = state.shifts.find(s => s.id === cellCtx.shiftId);
  if (!shift) return;
  const key = slotKey(cellCtx.day, cellCtx.shiftId);
  const custom = state.requirements[key] != null;
  const eff = requiredFor(state, cellCtx.day, cellCtx.shiftId);
  $('cellSub').textContent = t('cell.sub', { start: shift.start, end: shift.end, req: eff });
  $('cellReq').value = eff;
  $('cellReqHint').textContent = custom
    ? t('cell.reqHintCustom', { n: shift.required })
    : t('cell.reqHintDefault', { n: shift.required });
  $('cellReqReset').style.display = custom ? '' : 'none';
}
function commitCellReq(val) {
  if (!cellCtx) return;
  const key = slotKey(cellCtx.day, cellCtx.shiftId);
  state.requirements[key] = Math.max(0, Math.min(99, Math.round(+val || 0)));
  save(state);
  renderAll(state, handlers);
  syncCellReqUI();
}
function resetCellReq() {
  if (!cellCtx) return;
  delete state.requirements[slotKey(cellCtx.day, cellCtx.shiftId)];
  save(state);
  renderAll(state, handlers);
  syncCellReqUI();
}
$('cellReqMinus').addEventListener('click', () => commitCellReq((+$('cellReq').value || 0) - 1));
$('cellReqPlus').addEventListener('click', () => commitCellReq((+$('cellReq').value || 0) + 1));
$('cellReqReset').addEventListener('click', resetCellReq);
$('cellReq').addEventListener('change', () => commitCellReq($('cellReq').value));
$('cellReq').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); commitCellReq($('cellReq').value); } });

// ---------- settings ----------
function openSettingsModal() {
  $('setOrg').value = state.meta.orgName || '';
  $('setCurrency').value = state.meta.currency || 'KZT';
  $('setOtAfter').value = state.meta.overtimeAfter;
  $('setOtMult').value = state.meta.overtimeMultiplier;
  $('setBudget').value = state.meta.weeklyBudget || 0;
  $('settingsModal').showModal();
}
$('settingsForm').addEventListener('submit', (e) => {
  const action = e.submitter ? e.submitter.value : 'cancel';
  if (action !== 'save') return;
  state.meta.orgName = $('setOrg').value.trim() || 'SmartRota';
  state.meta.currency = $('setCurrency').value.trim() || 'KZT';
  state.meta.overtimeAfter = Math.max(0, +$('setOtAfter').value || 0);
  state.meta.overtimeMultiplier = Math.max(1, +$('setOtMult').value || 1);
  state.meta.weeklyBudget = Math.max(0, +$('setBudget').value || 0);
  persist();
  toast(t('toast.settingsSaved'));
});
$('btnReset').addEventListener('click', () => {
  state = resetState();
  $('settingsModal').close();
  persist();
  toast(t('toast.reset'));
});
$('btnImport').addEventListener('click', () => $('importFile').click());
$('importFile').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      state = { ...freshSeed(), ...data };
      $('settingsModal').close();
      persist();
      toast(t('toast.imported'));
    } catch (err) { toast(t('toast.importErr')); }
  };
  reader.readAsText(file);
});

// ---------- shared helpers ----------
function flagField(input) {
  input.classList.add('is-invalid');
  input.focus();
  input.addEventListener('input', () => input.classList.remove('is-invalid'), { once: true });
}

function fileStem() {
  return 'smartrota-' + (state.meta.orgName || 'roster').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}
function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

// ---------- export: render the schedule to a canvas, then save as JPG or PDF ----------
function exportSchedule(kind) {
  const { canvas, w, h } = renderScheduleCanvas(state);
  if (kind === 'jpg') {
    canvas.toBlob((blob) => { download(blob, fileStem() + '.jpg'); toast(t('toast.jpg')); }, 'image/jpeg', 0.95);
    return;
  }
  const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
  const bin = atob(dataUrl.split(',')[1]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const pdf = buildPdfFromJpeg(bytes, w, h);
  download(pdf, fileStem() + '.pdf');
  toast(t('toast.pdf'));
}

function renderScheduleCanvas(state) {
  const days = activeDays(state);
  const cur = state.meta.currency;
  const hoursMap = employeeHours(state);
  const cost = costBreakdown(state);

  const PAD = 44, W = 1360, INNER = W - PAD * 2;
  const C = { ink: '#0f1424', gray: '#6b7280', faint: '#9aa1ad', line: '#e6e8ee', brand: '#1f49d6', redLine: '#f1c9c4', redTxt: '#c0392b', redBg: '#fdf3f2', headBg: '#f7f8fb' };

  // pre-compute rows
  const labelW = 150;
  const dayW = (INNER - labelW) / days.length;
  const rows = state.shifts.map(shift => {
    const cells = days.map(day => {
      const arr = (state.assignments[slotKey(day, shift.id)] || []).map(id => empById(state, id)).filter(Boolean);
      const req = requiredFor(state, day, shift.id);
      return { arr, req, short: arr.length < req, day };
    });
    const maxN = Math.max(...cells.map(c => Math.max(c.req, c.arr.length)), 1);
    const rowH = Math.max(58, 26 + maxN * 19 + 8);
    return { shift, cells, rowH };
  });

  // layout heights
  let y = PAD;
  const titleH = 30, subH = 22, gap = 18;
  const kpiH = 70, headRowH = 34;
  const tableH = headRowH + rows.reduce((s, r) => s + r.rowH, 0);
  const totalLineH = 40, footH = 34;
  const H = PAD + titleH + subH + gap + kpiH + gap + tableH + totalLineH + footH + PAD;

  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = W * scale; canvas.height = H * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);

  const font = (s, w = '600') => `${w} ${s}px "Plus Jakarta Sans", system-ui, -apple-system, sans-serif`;
  const text = (str, x, yy, color, f, align = 'left') => { ctx.fillStyle = color; ctx.font = f; ctx.textAlign = align; ctx.fillText(str, x, yy); };
  const fit = (str, max, f) => {
    ctx.font = f;
    if (ctx.measureText(str).width <= max) return str;
    let s = str;
    while (s.length > 1 && ctx.measureText(s + '…').width > max) s = s.slice(0, -1);
    return s + '…';
  };
  const roundRect = (x, yy, w, hh, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, yy); ctx.arcTo(x + w, yy, x + w, yy + hh, r);
    ctx.arcTo(x + w, yy + hh, x, yy + hh, r); ctx.arcTo(x, yy + hh, x, yy, r);
    ctx.arcTo(x, yy, x + w, yy, r); ctx.closePath();
  };

  // header
  text(state.meta.orgName || 'SmartRota', PAD, y + 24, C.ink, font(26, '800'));
  y += titleH;
  text(t('board.title'), PAD, y + 15, C.gray, font(14, '600'));
  text('SmartRota', W - PAD, y + 15, C.brand, font(14, '700'), 'right');
  y += subH + gap;

  // KPI row
  const kpis = [
    [t('kpi.coverage'), Math.round((cost.totalHours, coverageRatio(state)) * 100) + '%'],
    [t('kpi.hours'), fmtH(cost.totalHours)],
    [t('kpi.cost'), fmtMoney(cost.total, cur)],
    [t('kpi.conflicts'), String(conflictCount(state))]
  ];
  const kw = INNER / 4;
  kpis.forEach((k, i) => {
    const x = PAD + i * kw;
    ctx.strokeStyle = C.line; ctx.lineWidth = 1; roundRect(x + 2, y, kw - 4, kpiH, 10); ctx.stroke();
    text(k[0].toUpperCase(), x + 16, y + 24, C.faint, font(10.5, '700'));
    text(k[1], x + 16, y + 52, C.ink, font(22, '800'));
  });
  y += kpiH + gap;

  // table header
  ctx.strokeStyle = C.line;
  text(t('board.corner').toUpperCase(), PAD + 14, y + 22, C.faint, font(10.5, '700'));
  days.forEach((d, i) => {
    const x = PAD + labelW + i * dayW;
    text(fit(t('day.' + d), dayW - 20, font(12.5, '700')), x + 12, y + 22, C.ink, font(12.5, '700'));
  });
  y += headRowH;
  ctx.beginPath(); ctx.moveTo(PAD, y); ctx.lineTo(W - PAD, y); ctx.stroke();

  // rows
  rows.forEach(r => {
    const rowTop = y;
    // label cell
    text(fit(r.shift.name, labelW - 20, font(13, '700')), PAD + 14, rowTop + 24, C.ink, font(13, '700'));
    text(`${r.shift.start}–${r.shift.end}`, PAD + 14, rowTop + 42, C.faint, font(10.5, '600'));
    // day cells
    r.cells.forEach((c, i) => {
      const x = PAD + labelW + i * dayW;
      if (c.short) { ctx.fillStyle = C.redBg; ctx.fillRect(x, rowTop, dayW, r.rowH); }
      let ny = rowTop + 22;
      c.arr.forEach(e => {
        ctx.fillStyle = avatarColor(e.name); ctx.beginPath(); ctx.arc(x + 16, ny - 4, 4, 0, Math.PI * 2); ctx.fill();
        text(fit(e.name.split(' ')[0], dayW - 36, font(11.5, '600')), x + 26, ny, C.ink, font(11.5, '600'));
        ny += 19;
      });
      const st = c.short
        ? t('cell.open', { n: c.arr.length, req: c.req, open: c.req - c.arr.length })
        : t('cell.staffed', { n: c.arr.length, req: c.req });
      text(st, x + 12, rowTop + r.rowH - 9, c.short ? C.redTxt : C.faint, font(9.5, '600'));
    });
    y += r.rowH;
    ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(PAD, y); ctx.lineTo(W - PAD, y); ctx.stroke();
  });

  // column separators
  ctx.strokeStyle = C.line;
  for (let i = 0; i <= days.length; i++) {
    const x = PAD + labelW + i * dayW;
    ctx.beginPath(); ctx.moveTo(x, y - tableH + headRowH); ctx.lineTo(x, y); ctx.stroke();
  }

  // total line
  y += 8;
  text(t('cost.total'), PAD + 14, y + 22, C.ink, font(13, '700'));
  text(`${fmtH(cost.totalHours)}  ·  ${fmtMoney(cost.total, cur)}`, W - PAD, y + 22, C.brand, font(15, '800'), 'right');
  y += totalLineH;

  // footer
  const stamp = new Date().toLocaleDateString(getLang() === 'ru' ? 'ru-RU' : 'en-GB');
  text('SmartRota · ' + stamp, PAD, H - PAD + 8, C.faint, font(11, '600'));

  return { canvas, w: W, h: H };
}

function coverageRatio(state) {
  let req = 0, fill = 0;
  for (const day of activeDays(state)) for (const s of state.shifts) {
    const arr = state.assignments[slotKey(day, s.id)] || [];
    const need = requiredFor(state, day, s.id);
    req += need; fill += Math.min(arr.length, need);
  }
  return req ? fill / req : 1;
}
function conflictCount(state) {
  // count understaffed + availability/over-hours via a light recompute
  let n = 0;
  const hours = employeeHours(state);
  for (const day of activeDays(state)) for (const s of state.shifts) {
    const arr = state.assignments[slotKey(day, s.id)] || [];
    if (arr.length < requiredFor(state, day, s.id)) n++;
  }
  for (const e of state.employees) if ((hours[e.id] || 0) > e.maxHours + 1e-6) n++;
  return n;
}

// ---------- minimal single-image PDF (embeds the JPEG via DCTDecode) ----------
function buildPdfFromJpeg(jpegBytes, iwPx, ihPx) {
  const sc = 0.6; // px -> pt
  const pw = (iwPx * sc).toFixed(2);
  const ph = (ihPx * sc).toFixed(2);
  const enc = (s) => new TextEncoder().encode(s);

  const chunks = [];
  let len = 0;
  const offsets = [];
  const push = (b) => { chunks.push(b); len += b.length; };
  const objStart = (n) => { offsets[n] = len; };

  push(enc('%PDF-1.4\n'));
  push(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));

  objStart(1); push(enc('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n'));
  objStart(2); push(enc('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n'));
  objStart(3); push(enc(`3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>\nendobj\n`));
  const content = `q\n${pw} 0 0 ${ph} 0 0 cm\n/Im0 Do\nQ\n`;
  objStart(4); push(enc(`4 0 obj\n<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`));
  objStart(5);
  push(enc(`5 0 obj\n<< /Type /XObject /Subtype /Image /Width ${iwPx} /Height ${ihPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`));
  push(jpegBytes);
  push(enc('\nendstream\nendobj\n'));

  const xrefPos = len;
  let xref = 'xref\n0 6\n0000000000 65535 f \n';
  for (let i = 1; i <= 5; i++) xref += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  push(enc(xref));
  push(enc(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`));

  const out = new Uint8Array(len);
  let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return new Blob([out], { type: 'application/pdf' });
}

// ---------- boot ----------
function isFirstRun() { try { return !localStorage.getItem('smartrota.seen'); } catch { return true; } }
function markSeen() { try { localStorage.setItem('smartrota.seen', '1'); } catch (e) { /* ignore */ } }

if (isFirstRun() && Object.keys(state.assignments).length === 0) {
  state = autoGenerate(state);
  save(state);
  markSeen();
}

applyStaticI18n(document);
$('btnLang').textContent = getLang() === 'ru' ? 'EN' : 'RU';
renderAll(state, handlers);

