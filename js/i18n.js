// i18n.js — bilingual (English / Russian) string layer. No DOM business logic.
'use strict';

const LANG_KEY = 'smartrota.lang';

const DICT = {
  en: {
    'app.tagline': 'Shift Planner',
    'btn.generate': 'Auto-generate',
    'btn.fill': 'Fill gaps',
    'btn.clear': 'Clear',
    'btn.balance': 'Balance hours',
    'btn.optimize': 'Optimise cost',
    'btn.resolve': 'Auto-resolve',
    'btn.pdf': 'PDF',
    'btn.jpg': 'JPG',
    'btn.print': 'Print',
    'btn.settings': 'Settings',
    'btn.add': 'Add',
    'btn.done': 'Done',
    'btn.cancel': 'Cancel',
    'btn.delete': 'Delete',

    'panel.team': 'Team',
    'panel.shifts': 'Shift templates',
    'panel.openDays': 'Open days',
    'shift.addNight': 'Add night shift',
    'board.title': 'Weekly schedule',
    'board.hint': 'Generate a rota, then click any cell to adjust assignments manually.',
    'board.corner': 'Shift',
    'analytics.cost': 'Hours & labour cost',
    'analytics.validation': 'Validation',
    'analytics.insights': 'Insights',
    'foot.text': 'SmartRota — local-first scheduling. Your roster never leaves this device.',

    'kpi.coverage': 'Coverage',
    'kpi.seats': '{filled}/{required} seats filled',
    'kpi.hours': 'Scheduled hours',
    'kpi.members': '{n} team members',
    'kpi.cost': 'Weekly labour cost',
    'kpi.avgPerH': 'avg {v}/h',
    'kpi.conflicts': 'Open conflicts',
    'kpi.attention': 'needs attention',
    'kpi.allgood': 'all rules satisfied',

    'cost.member': 'Member',
    'cost.hours': 'Hours',
    'cost.ot': 'Overtime',
    'cost.rate': 'Rate',
    'cost.cost': 'Cost',
    'cost.total': 'Total — week',
    'cost.footnote': 'overtime after {h}h at {m}x',

    'shift.req': '{n} req',
    'cell.staffed': '{n}/{req} staffed',
    'cell.open': '{n}/{req} — {open} open',
    'cell.title': '{day} — {shift}',
    'cell.sub': '{start}–{end} · needs {req} · click to assign or remove',
    'cell.unavail': 'unavailable',
    'cell.reqLabel': 'People needed for this shift',
    'cell.reqReset': 'Reset to default',
    'cell.reqHintDefault': 'Shift default ({n})',
    'cell.reqHintCustom': 'Custom (shift default {n})',

    'val.ready': 'Every shift is covered and no rules are broken. The roster is ready.',
    'val.understaffed': '{day} · {shift}: {n}/{req} staffed',
    'val.overhours': '{name} exceeds max hours ({h} / {max}h)',
    'val.underhours': '{name} below target ({h} / {min}h)',
    'val.unscheduled': '{name} has no shifts this week',
    'val.availability': '{name} assigned to {day} {shift} but is unavailable',
    'val.doublebook': '{name} has {n} shifts on {day}',

    'emp.addTitle': 'Add team member',
    'emp.editTitle': 'Edit team member',
    'emp.name': 'Name',
    'emp.namePh': 'e.g. Aigerim Sultan',
    'emp.role': 'Role',
    'emp.rolePh': 'Operator',
    'emp.rate': 'Hourly rate',
    'emp.target': 'Target hours / week',
    'emp.max': 'Max hours / week',
    'emp.availability': 'Availability',
    'emp.save': 'Save member',
    'emp.defaultRole': 'Staff',

    'sft.addTitle': 'Add shift template',
    'sft.editTitle': 'Edit shift template',
    'sft.name': 'Name',
    'sft.namePh': 'e.g. Morning',
    'sft.start': 'Start',
    'sft.end': 'End',
    'sft.required': 'Staff required per day',
    'sft.save': 'Save shift',

    'set.title': 'Settings',
    'set.org': 'Organisation name',
    'set.currency': 'Currency',
    'set.otAfter': 'Overtime after (h/week)',
    'set.otMult': 'Overtime multiplier',
    'set.budget': 'Weekly budget (0 = off)',
    'set.data': 'Data',
    'set.import': 'Import JSON',
    'set.reset': 'Reset to sample',
    'set.save': 'Save settings',

    'cellTitle.default': 'Assign staff',

    'ins.avgUtil': 'Average utilisation',
    'ins.busiest': 'Busiest day',
    'ins.quietest': 'Quietest day',
    'ins.headcount': 'Staff scheduled',
    'ins.perDay': 'Avg cost / day',
    'ins.budget': 'Weekly budget',
    'ins.budgetOff': 'not set',
    'ins.over': 'over by {v}',
    'ins.under': '{v} left',
    'ins.onBudget': 'on budget',

    'toast.generated': 'Schedule auto-generated',
    'toast.filled': 'Open seats filled',
    'toast.cleared': 'Schedule cleared',
    'toast.balanced': 'Hours balanced across the team',
    'toast.optimized': 'Labour cost optimised',
    'toast.resolved': 'Conflicts resolved',
    'toast.nothingOpt': 'Already cost-optimal',
    'toast.nothingRes': 'No conflicts to resolve',
    'toast.pdf': 'PDF exported',
    'toast.jpg': 'Image exported',
    'toast.memberAdded': 'Member added',
    'toast.memberUpdated': 'Member updated',
    'toast.memberRemoved': 'Member removed',
    'toast.shiftAdded': 'Shift added',
    'toast.shiftUpdated': 'Shift updated',
    'toast.shiftRemoved': 'Shift removed',
    'toast.nightAdded': 'Night shift added',
    'toast.settingsSaved': 'Settings saved',
    'toast.reset': 'Reset to sample roster',
    'toast.imported': 'Roster imported',
    'toast.importErr': 'Could not read that file',
    'toast.keepDay': 'Keep at least one open day',
    'toast.nameNeeded': 'Please enter a name first',

    'day.Mon': 'Monday', 'day.Tue': 'Tuesday', 'day.Wed': 'Wednesday', 'day.Thu': 'Thursday',
    'day.Fri': 'Friday', 'day.Sat': 'Saturday', 'day.Sun': 'Sunday',
    'dayShort.Mon': 'Mon', 'dayShort.Tue': 'Tue', 'dayShort.Wed': 'Wed', 'dayShort.Thu': 'Thu',
    'dayShort.Fri': 'Fri', 'dayShort.Sat': 'Sat', 'dayShort.Sun': 'Sun',
    'unit.h': 'h'
  },
  ru: {
    'app.tagline': 'Планировщик смен',
    'btn.generate': 'Авто-график',
    'btn.fill': 'Заполнить пробелы',
    'btn.clear': 'Очистить',
    'btn.balance': 'Сбалансировать часы',
    'btn.optimize': 'Оптимизировать стоимость',
    'btn.resolve': 'Авто-исправление',
    'btn.pdf': 'PDF',
    'btn.jpg': 'JPG',
    'btn.print': 'Печать',
    'btn.settings': 'Настройки',
    'btn.add': 'Добавить',
    'btn.done': 'Готово',
    'btn.cancel': 'Отмена',
    'btn.delete': 'Удалить',

    'panel.team': 'Команда',
    'panel.shifts': 'Шаблоны смен',
    'panel.openDays': 'Рабочие дни',
    'shift.addNight': 'Добавить ночную смену',
    'board.title': 'График на неделю',
    'board.hint': 'Сгенерируйте график, затем нажмите на любую ячейку, чтобы изменить назначения вручную.',
    'board.corner': 'Смена',
    'analytics.cost': 'Часы и фонд оплаты',
    'analytics.validation': 'Проверка',
    'analytics.insights': 'Аналитика',
    'foot.text': 'SmartRota — планирование без сервера. Данные не покидают это устройство.',

    'kpi.coverage': 'Покрытие',
    'kpi.seats': 'занято {filled}/{required} мест',
    'kpi.hours': 'Запланировано часов',
    'kpi.members': 'сотрудников: {n}',
    'kpi.cost': 'Недельный ФОТ',
    'kpi.avgPerH': 'в среднем {v}/ч',
    'kpi.conflicts': 'Открытые конфликты',
    'kpi.attention': 'требует внимания',
    'kpi.allgood': 'все правила соблюдены',

    'cost.member': 'Сотрудник',
    'cost.hours': 'Часы',
    'cost.ot': 'Сверхурочные',
    'cost.rate': 'Ставка',
    'cost.cost': 'Стоимость',
    'cost.total': 'Итого — неделя',
    'cost.footnote': 'сверхурочные после {h}ч ×{m}',

    'shift.req': 'нужно {n}',
    'cell.staffed': '{n}/{req} укомплектовано',
    'cell.open': '{n}/{req} — {open} свободно',
    'cell.title': '{day} — {shift}',
    'cell.sub': '{start}–{end} · нужно {req} · нажмите, чтобы назначить или снять',
    'cell.unavail': 'недоступен',
    'cell.reqLabel': 'Сколько человек нужно на эту смену',
    'cell.reqReset': 'Сбросить к стандарту',
    'cell.reqHintDefault': 'Стандарт смены ({n})',
    'cell.reqHintCustom': 'Своё значение (стандарт {n})',

    'val.ready': 'Все смены укомплектованы, правила соблюдены. График готов.',
    'val.understaffed': '{day} · {shift}: укомплектовано {n}/{req}',
    'val.overhours': '{name} превышает лимит часов ({h} / {max}ч)',
    'val.underhours': '{name} ниже нормы ({h} / {min}ч)',
    'val.unscheduled': 'у {name} нет смен на этой неделе',
    'val.availability': '{name} назначен(а) на {day} {shift}, но недоступен(на)',
    'val.doublebook': 'у {name} {n} смен(ы) в {day}',

    'emp.addTitle': 'Добавить сотрудника',
    'emp.editTitle': 'Изменить сотрудника',
    'emp.name': 'Имя',
    'emp.namePh': 'например, Айгерим Султан',
    'emp.role': 'Должность',
    'emp.rolePh': 'Оператор',
    'emp.rate': 'Ставка в час',
    'emp.target': 'Норма часов / неделя',
    'emp.max': 'Максимум часов / неделя',
    'emp.availability': 'Доступность',
    'emp.save': 'Сохранить',
    'emp.defaultRole': 'Сотрудник',

    'sft.addTitle': 'Добавить шаблон смены',
    'sft.editTitle': 'Изменить шаблон смены',
    'sft.name': 'Название',
    'sft.namePh': 'например, Утро',
    'sft.start': 'Начало',
    'sft.end': 'Конец',
    'sft.required': 'Нужно сотрудников в день',
    'sft.save': 'Сохранить смену',

    'set.title': 'Настройки',
    'set.org': 'Название организации',
    'set.currency': 'Валюта',
    'set.otAfter': 'Сверхурочные после (ч/неделя)',
    'set.otMult': 'Коэффициент сверхурочных',
    'set.budget': 'Недельный бюджет (0 = выкл.)',
    'set.data': 'Данные',
    'set.import': 'Импорт JSON',
    'set.reset': 'Сбросить к примеру',
    'set.save': 'Сохранить настройки',

    'cellTitle.default': 'Назначение',

    'ins.avgUtil': 'Средняя загрузка',
    'ins.busiest': 'Самый загруженный день',
    'ins.quietest': 'Самый свободный день',
    'ins.headcount': 'Задействовано сотрудников',
    'ins.perDay': 'Средняя стоимость / день',
    'ins.budget': 'Недельный бюджет',
    'ins.budgetOff': 'не задан',
    'ins.over': 'превышен на {v}',
    'ins.under': 'осталось {v}',
    'ins.onBudget': 'в рамках бюджета',

    'toast.generated': 'График сгенерирован',
    'toast.filled': 'Пробелы заполнены',
    'toast.cleared': 'График очищен',
    'toast.balanced': 'Часы сбалансированы по команде',
    'toast.optimized': 'Фонд оплаты оптимизирован',
    'toast.resolved': 'Конфликты исправлены',
    'toast.nothingOpt': 'Уже оптимально по стоимости',
    'toast.nothingRes': 'Конфликтов нет',
    'toast.pdf': 'PDF экспортирован',
    'toast.jpg': 'Изображение экспортировано',
    'toast.memberAdded': 'Сотрудник добавлен',
    'toast.memberUpdated': 'Сотрудник обновлён',
    'toast.memberRemoved': 'Сотрудник удалён',
    'toast.shiftAdded': 'Смена добавлена',
    'toast.shiftUpdated': 'Смена обновлена',
    'toast.shiftRemoved': 'Смена удалена',
    'toast.nightAdded': 'Ночная смена добавлена',
    'toast.settingsSaved': 'Настройки сохранены',
    'toast.reset': 'Сброшено к примеру',
    'toast.imported': 'График импортирован',
    'toast.importErr': 'Не удалось прочитать файл',
    'toast.keepDay': 'Оставьте хотя бы один рабочий день',
    'toast.nameNeeded': 'Сначала введите имя',

    'day.Mon': 'Понедельник', 'day.Tue': 'Вторник', 'day.Wed': 'Среда', 'day.Thu': 'Четверг',
    'day.Fri': 'Пятница', 'day.Sat': 'Суббота', 'day.Sun': 'Воскресенье',
    'dayShort.Mon': 'Пн', 'dayShort.Tue': 'Вт', 'dayShort.Wed': 'Ср', 'dayShort.Thu': 'Чт',
    'dayShort.Fri': 'Пт', 'dayShort.Sat': 'Сб', 'dayShort.Sun': 'Вс',
    'unit.h': 'ч'
  }
};

let lang = detectLang();

function detectLang() {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    if (saved === 'en' || saved === 'ru') return saved;
  } catch (e) { /* ignore */ }
  try {
    if ((navigator.language || '').toLowerCase().startsWith('ru')) return 'ru';
  } catch (e) { /* ignore */ }
  return 'en';
}

export function getLang() { return lang; }

export function setLang(next) {
  lang = (next === 'ru') ? 'ru' : 'en';
  try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* ignore */ }
  try { document.documentElement.lang = lang; } catch (e) { /* ignore */ }
  return lang;
}

export function t(key, vars) {
  const table = DICT[lang] || DICT.en;
  let s = table[key];
  if (s == null) s = (DICT.en[key] != null ? DICT.en[key] : key);
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m));
  return s;
}

// Apply translations to static markup annotated with data-i18n attributes.
export function applyStaticI18n(root) {
  const scope = root || document;
  scope.querySelectorAll('[data-i18n]').forEach(elm => { elm.textContent = t(elm.getAttribute('data-i18n')); });
  scope.querySelectorAll('[data-i18n-ph]').forEach(elm => { elm.setAttribute('placeholder', t(elm.getAttribute('data-i18n-ph'))); });
  scope.querySelectorAll('[data-i18n-title]').forEach(elm => { elm.setAttribute('title', t(elm.getAttribute('data-i18n-title'))); });
  scope.querySelectorAll('[data-i18n-aria]').forEach(elm => { elm.setAttribute('aria-label', t(elm.getAttribute('data-i18n-aria'))); });
  try { document.documentElement.lang = lang; } catch (e) { /* ignore */ }
}
