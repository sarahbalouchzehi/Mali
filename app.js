import htm from 'https://unpkg.com/htm@3.1.1/dist/htm.module.js';

const { useState, useEffect, useMemo, useRef } = React;
const html = htm.bind(React.createElement);

/* ===================== Jalali calendar ===================== */
const div = (a, b) => ~~(a / b);
const mod = (a, b) => a - ~~(a / b) * b;
function jalCal(jy) {
  const breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
  const gy = jy + 621;
  let leapJ = -14, jp = breaks[0], jm, jump = 0, n, i;
  for (i = 1; i < breaks.length; i++) { jm = breaks[i]; jump = jm - jp; if (jy < jm) break; leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4); jp = jm; }
  n = jy - jp;
  leapJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}
function g2d(gy, gm, gd) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}
function d2g(jdn) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}
function j2d(jy, jm, jd) { const r = jalCal(jy); return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1; }
function d2j(jdn) {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f, jm, jd;
  if (k >= 0) {
    if (k <= 185) { jm = 1 + div(k, 31); jd = mod(k, 31) + 1; return { jy, jm, jd }; }
    k -= 186;
  } else { jy -= 1; k += 179; if (r.leap === 1) k += 1; }
  jm = 7 + div(k, 30); jd = mod(k, 30) + 1;
  return { jy, jm, jd };
}
const toJalali = (gy, gm, gd) => d2j(g2d(gy, gm, gd));
const toGregorian = (jy, jm, jd) => d2g(j2d(jy, jm, jd));
const jMonthLen = (jy, jm) => (jm <= 6 ? 31 : jm <= 11 ? 30 : jalCal(jy).leap === 0 ? 30 : 29);
const J_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
const J_DAYS = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'];

const pad = (n) => String(n).padStart(2, '0');
// ISO (gregorian) date string <-> jalali
function isoToJ(iso) { const [y, m, d] = iso.split('-').map(Number); return toJalali(y, m, d); }
function jToIso(jy, jm, jd) { const g = toGregorian(jy, jm, jd); return `${g.gy}-${pad(g.gm)}-${pad(g.gd)}`; }
function todayIso() { const t = new Date(); return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; }
function fmtJ(iso) { if (!iso) return ''; const j = isoToJ(iso); return `${j.jy}/${pad(j.jm)}/${pad(j.jd)}`; }
function fmtJLong(iso) { const j = isoToJ(iso); return `${j.jd} ${J_MONTHS[j.jm - 1]} ${j.jy}`; }
function monthKeyOf(iso) { const j = isoToJ(iso); return `${j.jy}/${pad(j.jm)}`; }
function monthLabel(key) { const [y, m] = key.split('/').map(Number); return `${J_MONTHS[m - 1]} ${y}`; }
function shiftMonth(key, n) { let [y, m] = key.split('/').map(Number); m += n; while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; } return `${y}/${pad(m)}`; }
function parseJalaliInput(s) {
  const t = toEnDigits(s).trim().replace(/[-.]/g, '/');
  const m = t.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if (!m) return null;
  const jy = +m[1], jm = +m[2], jd = +m[3];
  if (jm < 1 || jm > 12 || jd < 1 || jd > jMonthLen(jy, jm)) return null;
  return jToIso(jy, jm, jd);
}
const localDate = (iso) => new Date(iso + 'T12:00:00'); // avoid UTC day-shift on negative-offset timezones
const addDays = (iso, n) => { const d = localDate(iso); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

/* ===================== numbers ===================== */
function toEnDigits(s) { return String(s ?? '').replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)); }
function num(v) { const n = parseFloat(toEnDigits(v).replace(/[^\d.-]/g, '')); return isNaN(n) ? 0 : n; }
const fa = (n, d = 0) => Number(n || 0).toLocaleString('fa-IR', { maximumFractionDigits: d });
function money(n) { return `${fa(Math.round(n))}`; }
function moneyShort(n) {
  const a = Math.abs(n);
  if (a >= 1e9) return `${fa(n / 1e9, 2)} میلیارد`;
  if (a >= 1e6) return `${fa(n / 1e6, 1)} میلیون`;
  if (a >= 1e3) return `${fa(n / 1e3, 0)} هزار`;
  return fa(n);
}
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const sum = (arr, f = (x) => x.amount) => arr.reduce((s, x) => s + (Number(f(x)) || 0), 0);

/* ===================== storage ===================== */
const KEY = 'mali-data-v1';
const DEFAULT = {
  incomes: [], expenses: [], fixedCosts: [], assets: [], debts: [],
  incomeCategories: ['درآمد کاری', 'فروش', 'سود سرمایه‌گذاری', 'درآمد متفرقه'],
  expenseCategories: ['خوراک ضروری', 'خوراک غیرضروری', 'بنزین', 'حمل‌ونقل', 'خرید', 'تفریح', 'زیبایی و مراقبت شخصی', 'قبض و اینترنت', 'هزینه‌های متفرقه'],
  assetTypes: [
    { key: 'gold18', name: 'طلای ۱۸ عیار', unit: 'گرم' },
    { key: 'coin', name: 'سکه', unit: 'عدد' },
    { key: 'silver', name: 'نقره', unit: 'گرم' },
    { key: 'rice', name: 'برنج', unit: 'کیلو' },
    { key: 'usd', name: 'دلار', unit: 'دلار' },
    { key: 'other', name: 'سایر', unit: 'واحد' },
  ],
  prices: {},          // assetTypeKey -> { price, date }
  budgets: {},         // monthKey -> { income, fixed, variable, saving }
  savings: {},         // monthKey -> { goal, actual }
  cash: 0,
  snapshots: {},       // ISO date -> net worth
};
function load() {
  try { const raw = localStorage.getItem(KEY); if (!raw) return structuredClone(DEFAULT); return { ...structuredClone(DEFAULT), ...JSON.parse(raw) }; }
  catch { return structuredClone(DEFAULT); }
}
function useStore() {
  const [data, setData] = useState(load);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { console.error(e); } }, [data]);
  const update = (fn) => setData((d) => { const n = { ...d }; fn(n); return n; });
  return [data, update, setData];
}

/* ===================== derived calculations ===================== */
function calc(data, monthKey) {
  const inMonth = (x) => monthKeyOf(x.date) === monthKey;
  const incomes = data.incomes.filter(inMonth);
  const expenses = data.expenses.filter(inMonth);
  const income = sum(incomes);
  const variable = sum(expenses);
  const fixed = sum(data.fixedCosts);
  const budget = data.budgets[monthKey] || {};
  const saving = data.savings[monthKey] || {};
  const savingActual = num(saving.actual);
  const savingGoal = num(saving.goal) || num(budget.saving);
  const remaining = income - fixed - variable;
  const variableBudget = num(budget.variable);
  const assetsInfo = assetsCalc(data);
  const totalSavings = Object.values(data.savings).reduce((s, v) => s + num(v.actual), 0);
  const totalDebt = sum(data.debts);
  const netWorth = num(data.cash) + totalSavings + assetsInfo.current - totalDebt;
  return { incomes, expenses, income, variable, fixed, budget, saving, savingActual, savingGoal, remaining, variableBudget, assetsInfo, totalSavings, totalDebt, netWorth, overBudget: variableBudget > 0 && variable > variableBudget };
}
function assetsCalc(data) {
  let cost = 0, current = 0;
  const rows = data.assets.map((a) => {
    const p = data.prices[a.type]?.price;
    const curPrice = p != null && p !== '' ? num(p) : num(a.unitPrice);
    const cur = num(a.qty) * curPrice;
    const c = num(a.total) || num(a.qty) * num(a.unitPrice);
    cost += c; current += cur;
    return { ...a, curPrice, cur, cost: c, pl: cur - c, plPct: c > 0 ? ((cur - c) / c) * 100 : 0 };
  });
  const byType = {};
  rows.forEach((r) => { byType[r.type] = (byType[r.type] || 0) + r.cur; });
  return { rows, cost, current, pl: current - cost, plPct: cost > 0 ? ((current - cost) / cost) * 100 : 0, byType };
}

/* ===================== tiny SVG charts ===================== */
function BarChart({ series, labels, colors, height = 140 }) {
  // series: array of arrays (same length as labels)
  const W = 320, H = height, padL = 4, padB = 18, padT = 12;
  const max = Math.max(1, ...series.flat());
  const n = labels.length, gw = (W - padL) / n, bw = (gw * 0.7) / series.length;
  return html`<svg class="chart" viewBox="0 0 ${W} ${H}">
    <line class="axis" x1="0" y1=${H - padB} x2=${W} y2=${H - padB} />
    ${labels.map((l, i) => html`<g key=${i}>
      ${series.map((s, k) => {
        const v = s[i] || 0, h = ((H - padB - padT) * v) / max;
        const x = padL + i * gw + gw * 0.15 + k * bw;
        return html`<rect key=${k} x=${x} y=${H - padB - h} width=${bw - 2} height=${h} rx="3" fill=${colors[k]} />`;
      })}
      <text x=${padL + i * gw + gw / 2} y=${H - 4} text-anchor="middle">${l}</text>
    </g>`)}
  </svg>`;
}
function LineChart({ values, labels, color, height = 140 }) {
  const W = 320, H = height, padB = 18, padT = 12;
  const max = Math.max(1, ...values), min = Math.min(0, ...values);
  const n = values.length, step = n > 1 ? W / (n - 1) : 0;
  const y = (v) => H - padB - ((H - padB - padT) * (v - min)) / (max - min || 1);
  const pts = values.map((v, i) => `${i * step},${y(v)}`).join(' ');
  const area = `0,${H - padB} ${pts} ${(n - 1) * step},${H - padB}`;
  return html`<svg class="chart" viewBox="0 0 ${W} ${H}">
    <line class="axis" x1="0" y1=${H - padB} x2=${W} y2=${H - padB} />
    <polygon points=${area} fill=${color} opacity="0.12" />
    <polyline points=${pts} fill="none" stroke=${color} stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
    ${values.map((v, i) => html`<circle key=${i} cx=${i * step} cy=${y(v)} r="3.5" fill="#fff" stroke=${color} stroke-width="2" />`)}
    ${labels.map((l, i) => html`<text key=${i} x=${i * step} y=${H - 4} text-anchor=${i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>${l}</text>`)}
  </svg>`;
}
function lastMonths(key, n) { const out = []; for (let i = n - 1; i >= 0; i--) out.push(shiftMonth(key, -i)); return out; }
const shortMonth = (key) => J_MONTHS[+key.split('/')[1] - 1].slice(0, 3);

/* ===================== UI atoms ===================== */
function Sheet({ title, onClose, children }) {
  return html`<div class="overlay" onClick=${(e) => e.target === e.currentTarget && onClose()}>
    <div class="sheet"><div class="handle"></div><h3>${title}</h3>${children}</div>
  </div>`;
}
function Field({ label, hint, err, children }) { return html`<div class=${'field' + (err ? ' err' : '')}><label>${label}</label>${children}${hint && html`<div class="hint">${hint}</div>`}</div>`; }
function AmountInput({ value, onChange, placeholder = '۰' }) {
  return html`<input inputmode="numeric" placeholder=${placeholder} value=${value === '' || value == null ? '' : fa(num(value))} onInput=${(e) => onChange(String(num(e.target.value)))} />`;
}
function DateInput({ value, onChange }) {
  const [txt, setTxt] = useState(fmtJ(value));
  const [bad, setBad] = useState(false);
  useEffect(() => { setTxt(fmtJ(value)); }, [value]);
  return html`<${Field} label="تاریخ" hint="مثلاً ۱۴۰۵/۰۵/۲۰" err=${bad}>
    <input inputmode="numeric" value=${txt} onInput=${(e) => setTxt(e.target.value)} onBlur=${() => { const iso = parseJalaliInput(txt); if (iso) { setBad(false); onChange(iso); } else setBad(true); }} />
  <//>`;
}
function MonthNav({ month, setMonth }) {
  return html`<div class="monthnav">
    <button onClick=${() => setMonth(shiftMonth(month, -1))}>‹</button>
    <b>${monthLabel(month)}</b>
    <button onClick=${() => setMonth(shiftMonth(month, 1))}>›</button>
  </div>`;
}
function Progress({ value, max, cls = '' }) {
  const p = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return html`<div class=${'bar ' + cls}><div style=${{ width: p + '%' }}></div></div>`;
}
function Stat({ lbl, val, cls = '', unit = 'تومان' }) {
  return html`<div class=${'stat ' + cls}><div class="lbl">${lbl}</div><div class="val num">${val}${unit && html`<small>${unit}</small>`}</div></div>`;
}
function Empty({ text }) { return html`<div class="empty">${text}</div>`; }
function confirmDel(cb) { if (confirm('این مورد حذف شود؟')) cb(); }

/* ===================== transaction form (income & expense) ===================== */
function TxForm({ kind, data, update, initial, onDone, toast }) {
  const isIn = kind === 'income';
  const cats = isIn ? data.incomeCategories : data.expenseCategories;
  const [f, setF] = useState(initial || { amount: '', date: todayIso(), category: cats[0], source: '', note: '' });
  const [newCat, setNewCat] = useState('');
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const save = () => {
    if (!num(f.amount)) return toast('مبلغ را وارد کنید');
    const item = { ...f, id: f.id || uid(), amount: num(f.amount) };
    update((d) => { const k = isIn ? 'incomes' : 'expenses'; d[k] = f.id ? d[k].map((x) => (x.id === f.id ? item : x)) : [item, ...d[k]]; });
    toast(f.id ? 'ویرایش شد' : 'ثبت شد'); onDone();
  };
  const addCat = () => {
    const c = newCat.trim(); if (!c) return;
    update((d) => { const k = isIn ? 'incomeCategories' : 'expenseCategories'; if (!d[k].includes(c)) d[k] = [...d[k], c]; });
    set('category')(c); setNewCat('');
  };
  return html`<div>
    <${Field} label="مبلغ (تومان)"><${AmountInput} value=${f.amount} onChange=${set('amount')} /><//>
    <${DateInput} value=${f.date} onChange=${set('date')} />
    <${Field} label="دسته‌بندی">
      <select value=${f.category} onChange=${(e) => set('category')(e.target.value)}>${cats.map((c) => html`<option key=${c} value=${c}>${c}</option>`)}</select>
    <//>
    <div class="field"><label>دسته‌بندی جدید</label>
      <div class="row"><input placeholder="نام دسته جدید" value=${newCat} onInput=${(e) => setNewCat(e.target.value)} style=${{ flex: 1, border: '1px solid var(--line)', background: 'var(--bg)', borderRadius: 12, padding: '10px 12px', fontSize: 16 }} />
        <button class="btn sm ghost" type="button" onClick=${addCat}>افزودن</button></div></div>
    ${isIn && html`<${Field} label="منبع درآمد"><input placeholder="مثلاً حقوق شرکت" value=${f.source} onInput=${(e) => set('source')(e.target.value)} /><//>`}
    <${Field} label="توضیحات"><textarea value=${f.note} onInput=${(e) => set('note')(e.target.value)}></textarea><//>
    <button class="btn" onClick=${save}>${f.id ? 'ذخیره تغییرات' : isIn ? 'ثبت درآمد' : 'ثبت هزینه'}</button>
  </div>`;
}

function TxList({ items, kind, onEdit, onDelete }) {
  const isIn = kind === 'income';
  if (!items.length) return html`<${Empty} text=${isIn ? 'هنوز درآمدی ثبت نشده. با دکمه + شروع کنید.' : 'هنوز هزینه‌ای ثبت نشده. با دکمه + شروع کنید.'} />`;
  const sorted = [...items].sort((a, b) => (a.date < b.date ? 1 : -1));
  return html`<div class="list">${sorted.map((x) => html`<div class="item" key=${x.id}>
    <div class="dot" style=${{ background: isIn ? 'var(--income-soft)' : 'var(--expense-soft)', color: isIn ? 'var(--income)' : 'var(--expense)' }}>${(x.category || '؟').slice(0, 2)}</div>
    <div class="body"><div class="t">${x.category}${x.source ? ` · ${x.source}` : ''}</div><div class="s">${fmtJ(x.date)}${x.note ? ` · ${x.note}` : ''}</div></div>
    <div class=${'amt num ' + (isIn ? 'pos' : 'neg')}>${isIn ? '+' : '−'}${money(x.amount)}</div>
    <div class="acts"><button onClick=${() => onEdit(x)}>✎</button><button onClick=${() => confirmDel(() => onDelete(x.id))}>✕</button></div>
  </div>`)}</div>`;
}

/* ===================== HOME ===================== */
function Home({ data, update, month, setMonth, go, openSheet }) {
  const c = calc(data, month);
  const months = lastMonths(month, 6);
  const perMonth = months.map((m) => calc(data, m));
  const nwHist = months.map((m) => { const keys = Object.keys(data.snapshots).filter((k) => monthKeyOf(k) === m).sort(); return keys.length ? data.snapshots[keys[keys.length - 1]] : null; });
  // fill forward
  for (let i = 0; i < nwHist.length; i++) if (nwHist[i] == null) nwHist[i] = i ? nwHist[i - 1] : 0;
  const prevMonthNW = (() => { const ks = Object.keys(data.snapshots).filter((k) => monthKeyOf(k) === shiftMonth(month, -1)).sort(); return ks.length ? data.snapshots[ks[ks.length - 1]] : null; })();
  const prevYearNW = (() => { const ks = Object.keys(data.snapshots).filter((k) => monthKeyOf(k) === shiftMonth(month, -12)).sort(); return ks.length ? data.snapshots[ks[ks.length - 1]] : null; })();
  const Delta = ({ lbl, base }) => {
    if (base == null) return html`<span>${lbl}: <b>—</b></span>`;
    const d = c.netWorth - base, p = base ? (d / Math.abs(base)) * 100 : 0;
    return html`<span>${lbl}: <b class=${d >= 0 ? 'up' : 'down'}>${d >= 0 ? '▲' : '▼'} ${moneyShort(Math.abs(d))} (${fa(Math.abs(p), 1)}٪)</b></span>`;
  };
  const comp = [
    { lbl: 'نقد', v: num(data.cash), col: '#9AA6A0' },
    { lbl: 'پس‌انداز', v: c.totalSavings, col: '#2F6FD6' },
    ...data.assetTypes.map((t, i) => ({ lbl: t.name, v: c.assetsInfo.byType[t.key] || 0, col: ['#C79A2B', '#E2B84F', '#B8BCC4', '#8FB996', '#1E8A5F', '#7B6FB0'][i % 6] })),
  ].filter((x) => x.v > 0);
  const compTotal = sum(comp, (x) => x.v) || 1;
  return html`<div>
    <${MonthNav} month=${month} setMonth=${setMonth} />
    <div class="hero">
      <div class="lbl">ارزش خالص دارایی شما</div>
      <div class="big num">${money(c.netWorth)} <small>تومان</small></div>
      <div class="delta"><${Delta} lbl="نسبت به ماه قبل" base=${prevMonthNW} /><${Delta} lbl="نسبت به سال قبل" base=${prevYearNW} /></div>
      <div class="compbar">${comp.map((x) => html`<span key=${x.lbl} style=${{ width: (x.v / compTotal) * 100 + '%', background: x.col }} title=${x.lbl}></span>`)}</div>
      <div class="legend">${comp.length ? comp.map((x) => html`<span key=${x.lbl}><i style=${{ background: x.col }}></i>${x.lbl} ${pct(x.v, compTotal)}٪</span>`) : html`<span>نقد، پس‌انداز و دارایی‌هایتان را ثبت کنید تا ترکیب سرمایه اینجا نمایش داده شود.</span>`}</div>
    </div>

    ${c.overBudget && html`<div class="alert">⚠️ هزینه‌های متغیر این ماه (${money(c.variable)}) از بودجه تعیین‌شده (${money(c.variableBudget)}) بیشتر شده است.</div>`}
    ${c.remaining < 0 && c.income > 0 && html`<div class="alert">⚠️ مجموع هزینه‌های شما از درآمد این ماه بیشتر است.</div>`}

    <div class="card"><h2>${monthLabel(month)} <button class="link" onClick=${() => go('reports')}>گزارش کامل</button></h2>
      <div class="grid2">
        <${Stat} lbl="درآمد این ماه" val=${money(c.income)} cls="income" />
        <${Stat} lbl="هزینه این ماه" val=${money(c.fixed + c.variable)} cls="expense" />
        <${Stat} lbl="هزینه‌های ثابت" val=${money(c.fixed)} />
        <${Stat} lbl="هزینه‌های متغیر" val=${money(c.variable)} />
        <${Stat} lbl="باقی‌مانده از درآمد" val=${money(c.remaining)} cls=${c.remaining < 0 ? 'expense' : 'income'} />
        <${Stat} lbl="پس‌انداز این ماه" val=${money(c.savingActual)} cls="saving" />
        <${Stat} lbl="ارزش فعلی دارایی‌ها" val=${money(c.assetsInfo.current)} cls="gold" />
        <${Stat} lbl="سود/زیان سرمایه‌گذاری" val=${(c.assetsInfo.pl >= 0 ? '+' : '−') + money(Math.abs(c.assetsInfo.pl))} cls=${c.assetsInfo.pl >= 0 ? 'income' : 'expense'} />
      </div>
    </div>

    <div class="card"><h2>پیشرفت پس‌انداز ماهانه <button class="link" onClick=${() => go('savings')}>مدیریت</button></h2>
      ${c.savingGoal ? html`<div class="row"><span class="small">${money(c.savingActual)} از ${money(c.savingGoal)} تومان</span><b class="num">${pct(c.savingActual, c.savingGoal)}٪</b></div>
        <div style=${{ marginTop: 8 }}><${Progress} value=${c.savingActual} max=${c.savingGoal} cls="income" /></div>`
        : html`<div class="small">هنوز هدفی برای این ماه تعیین نشده. <button class="link" style=${{ fontSize: 12 }} onClick=${() => go('savings')}>تعیین هدف</button></div>`}
    </div>

    ${c.variableBudget > 0 && html`<div class="card"><h2>بودجه هزینه‌های متغیر <button class="link" onClick=${() => go('expense', 'budget')}>ویرایش</button></h2>
      <div class="row"><span class="small">${money(c.variable)} خرج شده · ${money(Math.max(0, c.variableBudget - c.variable))} باقی‌مانده</span><b class="num">${pct(c.variable, c.variableBudget)}٪</b></div>
      <div style=${{ marginTop: 8 }}><${Progress} value=${c.variable} max=${c.variableBudget} cls=${c.overBudget ? 'warn' : ''} /></div>
    </div>`}

    <div class="card"><h2>درآمد و هزینه ۶ ماه اخیر</h2>
      <${BarChart} labels=${months.map(shortMonth)} series=${[perMonth.map((x) => x.income), perMonth.map((x) => x.fixed + x.variable)]} colors=${['#1E8A5F', '#D9483B']} />
      <div class="legend" style=${{ opacity: 1, color: 'var(--muted)' }}><span><i style=${{ background: '#1E8A5F' }}></i>درآمد</span><span><i style=${{ background: '#D9483B' }}></i>هزینه</span></div>
    </div>
    <div class="card"><h2>روند پس‌انداز</h2><${LineChart} labels=${months.map(shortMonth)} values=${perMonth.map((x) => x.savingActual)} color="#2F6FD6" /></div>
    <div class="card"><h2>رشد ارزش خالص دارایی</h2><${LineChart} labels=${months.map(shortMonth)} values=${nwHist} color="#C79A2B" />
      <div class="small" style=${{ marginTop: 6 }}>هر بار که برنامه را باز می‌کنید، ارزش خالص آن روز ذخیره می‌شود تا روند رشد ساخته شود.</div></div>
  </div>`;
}

/* ===================== INCOME ===================== */
function Income({ data, update, month, setMonth, openSheet, toast }) {
  const c = calc(data, month);
  const byCat = {};
  c.incomes.forEach((x) => { byCat[x.category] = (byCat[x.category] || 0) + x.amount; });
  return html`<div>
    <${MonthNav} month=${month} setMonth=${setMonth} />
    <div class="card"><div class="grid2"><${Stat} lbl="مجموع درآمد این ماه" val=${money(c.income)} cls="income" /><${Stat} lbl="تعداد ثبت" val=${fa(c.incomes.length)} unit="" /></div>
      ${Object.keys(byCat).length > 0 && html`<div style=${{ marginTop: 12 }}>${Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => html`<div key=${k} style=${{ marginBottom: 8 }}><div class="row small"><span>${k}</span><span class="num">${money(v)} · ${pct(v, c.income)}٪</span></div><${Progress} value=${v} max=${c.income} cls="income" /></div>`)}</div>`}
    </div>
    <div class="card"><h2>درآمدهای ${monthLabel(month)}</h2>
      <${TxList} items=${c.incomes} kind="income" onEdit=${(x) => openSheet({ type: 'income', initial: x })} onDelete=${(id) => { update((d) => { d.incomes = d.incomes.filter((y) => y.id !== id); }); toast('حذف شد'); }} />
    </div>
  </div>`;
}

/* ===================== EXPENSE ===================== */
function Expense({ data, update, month, setMonth, openSheet, toast, tab, setTab }) {
  const c = calc(data, month);
  const [filter, setFilter] = useState('همه');
  const [fc, setFc] = useState(null); // fixed cost being edited
  const items = filter === 'همه' ? c.expenses : c.expenses.filter((x) => x.category === filter);
  const byCat = {};
  c.expenses.forEach((x) => { byCat[x.category] = (byCat[x.category] || 0) + x.amount; });
  const b = c.budget;
  const setB = (k, v) => update((d) => { d.budgets = { ...d.budgets, [month]: { ...(d.budgets[month] || {}), [k]: num(v) } }; });
  const saveFc = () => {
    if (!fc.name.trim() || !num(fc.amount)) return toast('نام و مبلغ را وارد کنید');
    const it = { ...fc, id: fc.id || uid(), amount: num(fc.amount), day: Math.min(31, Math.max(1, num(fc.day) || 1)) };
    update((d) => { d.fixedCosts = fc.id ? d.fixedCosts.map((x) => (x.id === fc.id ? it : x)) : [...d.fixedCosts, it]; });
    setFc(null); toast('ذخیره شد');
  };
  return html`<div>
    <div class="tabs">${[['list', 'هزینه‌ها'], ['fixed', 'ثابت ماهانه'], ['budget', 'بودجه']].map(([k, l]) => html`<button key=${k} class=${tab === k ? 'on' : ''} onClick=${() => setTab(k)}>${l}</button>`)}</div>
    ${tab !== 'fixed' && html`<${MonthNav} month=${month} setMonth=${setMonth} />`}

    ${tab === 'list' && html`<div>
      ${c.overBudget && html`<div class="alert">⚠️ از بودجه هزینه‌های متغیر این ماه عبور کرده‌اید (${money(c.variable - c.variableBudget)} تومان بیشتر).</div>`}
      <div class="card"><div class="grid2"><${Stat} lbl="هزینه‌های متغیر این ماه" val=${money(c.variable)} cls="expense" /><${Stat} lbl="به‌علاوه ثابت‌ها" val=${money(c.variable + c.fixed)} /></div>
        ${Object.keys(byCat).length > 0 && html`<div style=${{ marginTop: 12 }}>${Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => html`<div key=${k} style=${{ marginBottom: 8 }}><div class="row small"><span>${k}</span><span class="num">${money(v)} · ${pct(v, c.variable)}٪</span></div><${Progress} value=${v} max=${c.variable} cls="warn" /></div>`)}</div>`}
      </div>
      <div class="chips">${['همه', ...data.expenseCategories].map((k) => html`<button key=${k} class=${'chip' + (filter === k ? ' on' : '')} onClick=${() => setFilter(k)}>${k}</button>`)}</div>
      <div class="card"><${TxList} items=${items} kind="expense" onEdit=${(x) => openSheet({ type: 'expense', initial: x })} onDelete=${(id) => { update((d) => { d.expenses = d.expenses.filter((y) => y.id !== id); }); toast('حذف شد'); }} /></div>
    </div>`}

    ${tab === 'fixed' && html`<div>
      <div class="card"><h2>خلاصه ماهانه</h2>
        <table class="rep"><tbody>
          <tr><td>درآمد ${monthLabel(month)}</td><td class="num pos">${money(c.income)}</td></tr>
          <tr><td>منهای هزینه‌های ثابت</td><td class="num neg">− ${money(c.fixed)}</td></tr>
          <tr><td><b>= مبلغ قابل خرج / پس‌انداز</b></td><td class=${'num ' + (c.income - c.fixed < 0 ? 'neg' : '')}>${money(c.income - c.fixed)}</td></tr>
        </tbody></table>
      </div>
      <div class="card"><h2>هزینه‌های ثابت <button class="link" onClick=${() => setFc({ name: '', amount: '', day: 1, note: '' })}>+ افزودن</button></h2>
        ${data.fixedCosts.length ? html`<div class="list">${[...data.fixedCosts].sort((a, b) => a.day - b.day).map((x) => html`<div class="item" key=${x.id}>
          <div class="dot" style=${{ background: 'var(--bg)' }}>${fa(x.day)}</div>
          <div class="body"><div class="t">${x.name}</div><div class="s">هر ماه روز ${fa(x.day)}${x.note ? ` · ${x.note}` : ''}</div></div>
          <div class="amt num">${money(x.amount)}</div>
          <div class="acts"><button onClick=${() => setFc({ ...x })}>✎</button><button onClick=${() => confirmDel(() => { update((d) => { d.fixedCosts = d.fixedCosts.filter((y) => y.id !== x.id); }); toast('حذف شد'); })}>✕</button></div>
        </div>`)}</div>` : html`<${Empty} text="اجاره، باشگاه، اینترنت، اقساط و اشتراک‌ها را اینجا اضافه کنید." />`}
        <div class="row" style=${{ marginTop: 10, fontWeight: 600 }}><span>مجموع ثابت‌ها</span><span class="num">${money(c.fixed)} تومان</span></div>
      </div>
      ${fc && html`<${Sheet} title=${fc.id ? 'ویرایش هزینه ثابت' : 'هزینه ثابت جدید'} onClose=${() => setFc(null)}>
        <${Field} label="نام هزینه"><input placeholder="مثلاً اجاره خانه" value=${fc.name} onInput=${(e) => setFc({ ...fc, name: e.target.value })} /><//>
        <div class="frow"><${Field} label="مبلغ (تومان)"><${AmountInput} value=${fc.amount} onChange=${(v) => setFc({ ...fc, amount: v })} /><//>
          <${Field} label="روز پرداخت (۱ تا ۳۱)"><input inputmode="numeric" value=${fc.day} onInput=${(e) => setFc({ ...fc, day: toEnDigits(e.target.value) })} /><//></div>
        <${Field} label="توضیحات"><input value=${fc.note || ''} onInput=${(e) => setFc({ ...fc, note: e.target.value })} /><//>
        <button class="btn" onClick=${saveFc}>ذخیره</button>
      <//>`}
    </div>`}

    ${tab === 'budget' && html`<div>
      <div class="card"><h2>بودجه ${monthLabel(month)}</h2>
        <${Field} label="درآمد ماهانه پیش‌بینی‌شده" hint=${'درآمد ثبت‌شده تا الان: ' + money(c.income)}><${AmountInput} value=${b.income ?? ''} onChange=${(v) => setB('income', v)} /><//>
        <${Field} label="هزینه ثابت" hint=${'مجموع ثابت‌های ثبت‌شده: ' + money(c.fixed)}><${AmountInput} value=${b.fixed ?? ''} onChange=${(v) => setB('fixed', v)} /><//>
        <${Field} label="بودجه هزینه‌های متغیر"><${AmountInput} value=${b.variable ?? ''} onChange=${(v) => setB('variable', v)} /><//>
        <${Field} label="هدف پس‌انداز"><${AmountInput} value=${b.saving ?? ''} onChange=${(v) => setB('saving', v)} /><//>
        ${num(b.income) > 0 && html`<div class=${num(b.fixed) + num(b.variable) + num(b.saving) > num(b.income) ? 'alert' : 'note'}>
          درآمد ${moneyShort(num(b.income))} − ثابت ${moneyShort(num(b.fixed))} − متغیر ${moneyShort(num(b.variable))} − پس‌انداز ${moneyShort(num(b.saving))} = <b class="num">${moneyShort(num(b.income) - num(b.fixed) - num(b.variable) - num(b.saving))}</b> تومان
        </div>`}
        <button class="btn ghost sm" onClick=${() => { const p = data.budgets[shiftMonth(month, -1)]; if (p) { update((d) => { d.budgets = { ...d.budgets, [month]: { ...p } }; }); toast('کپی شد'); } else toast('بودجه‌ای برای ماه قبل نیست'); }}>کپی از ماه قبل</button>
      </div>
      <div class="card"><h2>وضعیت مصرف بودجه</h2>
        ${c.variableBudget > 0 ? html`<div class="grid2">
          <${Stat} lbl="خرج شده" val=${money(c.variable)} cls="expense" />
          <${Stat} lbl="باقی‌مانده" val=${money(c.variableBudget - c.variable)} cls=${c.overBudget ? 'expense' : 'income'} />
          <${Stat} lbl="درصد مصرف" val=${pct(c.variable, c.variableBudget) + '٪'} unit="" />
          <${Stat} lbl="وضعیت" val=${c.overBudget ? 'بیش از بودجه' : 'در محدوده'} cls=${c.overBudget ? 'expense' : 'income'} unit="" />
        </div><div style=${{ marginTop: 12 }}><${Progress} value=${c.variable} max=${c.variableBudget} cls=${c.overBudget ? 'warn' : ''} /></div>` : html`<${Empty} text="بودجه هزینه‌های متغیر را وارد کنید تا وضعیت مصرف نمایش داده شود." />`}
      </div>
    </div>`}
  </div>`;
}

/* ===================== SAVINGS ===================== */
function Savings({ data, update, month, setMonth, toast }) {
  const c = calc(data, month);
  const s = data.savings[month] || {};
  const setS = (k, v) => update((d) => { d.savings = { ...d.savings, [month]: { ...(d.savings[month] || {}), [k]: num(v) } }; });
  const months = lastMonths(month, 12);
  let run = 0;
  const cum = months.map((m) => (run += num(data.savings[m]?.actual)));
  const allKeys = Object.keys(data.savings).sort().reverse();
  return html`<div>
    <${MonthNav} month=${month} setMonth=${setMonth} />
    <div class="card"><h2>پس‌انداز ${monthLabel(month)}</h2>
      <div class="frow"><${Field} label="هدف پس‌انداز" hint=${!s.goal && c.budget.saving ? 'از بودجه: ' + money(c.budget.saving) : ''}><${AmountInput} value=${s.goal ?? ''} onChange=${(v) => setS('goal', v)} /><//>
        <${Field} label="پس‌انداز واقعی"><${AmountInput} value=${s.actual ?? ''} onChange=${(v) => setS('actual', v)} /><//></div>
      ${c.savingGoal > 0 && html`<div class="row"><span class="small">پیشرفت</span><b class="num" style=${{ fontSize: 20 }}>${pct(c.savingActual, c.savingGoal)}٪</b></div><div style=${{ marginTop: 6 }}><${Progress} value=${c.savingActual} max=${c.savingGoal} cls="income" /></div>`}
      <div class="note" style=${{ marginTop: 12, marginBottom: 0 }}>پیشنهاد بر اساس ثبت‌ها: درآمد ${moneyShort(c.income)} − هزینه‌ها ${moneyShort(c.fixed + c.variable)} = <b class="num">${moneyShort(c.remaining)}</b> تومان قابل پس‌انداز.
        ${c.remaining > 0 && html` <button class="link" style=${{ fontSize: 12 }} onClick=${() => setS('actual', c.remaining)}>ثبت همین مبلغ</button>`}</div>
    </div>
    <div class="card"><h2>رشد پس‌انداز (تجمعی ۱۲ ماه)</h2><${LineChart} labels=${months.filter((_, i) => i % 2 === 0).map(shortMonth)} values=${cum.filter((_, i) => i % 2 === 0)} color="#2F6FD6" />
      <div class="row" style=${{ marginTop: 8 }}><span class="small">کل پس‌انداز ثبت‌شده</span><b class="num">${money(c.totalSavings)} تومان</b></div></div>
    <div class="card"><h2>تاریخچه</h2>
      ${allKeys.length ? html`<table class="rep"><tbody>${allKeys.map((k) => html`<tr key=${k}><td>${monthLabel(k)}</td><td class="small">هدف ${moneyShort(num(data.savings[k].goal))}</td><td class="num">${money(num(data.savings[k].actual))}</td></tr>`)}</tbody></table>` : html`<${Empty} text="هنوز پس‌اندازی ثبت نشده." />`}
    </div>
  </div>`;
}

/* ===================== ASSETS ===================== */
function Assets({ data, update, toast, tab, setTab }) {
  const info = assetsCalc(data);
  const [ed, setEd] = useState(null);
  const [debt, setDebt] = useState(null);
  const [newType, setNewType] = useState({ name: '', unit: '' });
  const typeOf = (k) => data.assetTypes.find((t) => t.key === k) || { name: k, unit: '' };
  const totalSavings = Object.values(data.savings).reduce((s, v) => s + num(v.actual), 0);
  const totalDebt = sum(data.debts);
  const netWorth = num(data.cash) + totalSavings + info.current - totalDebt;
  const save = () => {
    if (!num(ed.qty) || !(num(ed.unitPrice) || num(ed.total))) return toast('مقدار و قیمت را وارد کنید');
    const qty = num(ed.qty), unitPrice = num(ed.unitPrice) || num(ed.total) / qty, total = num(ed.total) || qty * unitPrice;
    const it = { ...ed, id: ed.id || uid(), qty, unitPrice, total };
    update((d) => { d.assets = ed.id ? d.assets.map((x) => (x.id === ed.id ? it : x)) : [it, ...d.assets]; if (ed.curPriceInput !== '' && ed.curPriceInput != null) d.prices = { ...d.prices, [ed.type]: { price: num(ed.curPriceInput), date: todayIso() } }; });
    setEd(null); toast('ذخیره شد');
  };
  const setPrice = (k, v) => update((d) => { d.prices = { ...d.prices, [k]: { price: num(v), date: todayIso() } }; });
  const addType = () => { const n = newType.name.trim(); if (!n) return; update((d) => { d.assetTypes = [...d.assetTypes, { key: 't_' + uid(), name: n, unit: newType.unit.trim() || 'واحد' }]; }); setNewType({ name: '', unit: '' }); toast('نوع دارایی اضافه شد'); };
  const saveDebt = () => { if (!debt.name.trim() || !num(debt.amount)) return toast('نام و مبلغ را وارد کنید'); const it = { ...debt, id: debt.id || uid(), amount: num(debt.amount) }; update((d) => { d.debts = debt.id ? d.debts.map((x) => (x.id === debt.id ? it : x)) : [...d.debts, it]; }); setDebt(null); toast('ذخیره شد'); };

  return html`<div>
    <div class="tabs">${[['list', 'دارایی‌ها'], ['prices', 'نرخ‌ها'], ['nw', 'ارزش خالص']].map(([k, l]) => html`<button key=${k} class=${tab === k ? 'on' : ''} onClick=${() => setTab(k)}>${l}</button>`)}</div>

    ${tab === 'list' && html`<div>
      <div class="card"><div class="grid2">
        <${Stat} lbl="ارزش خرید" val=${money(info.cost)} />
        <${Stat} lbl="ارزش فعلی" val=${money(info.current)} cls="gold" />
        <${Stat} lbl="سود / زیان" val=${(info.pl >= 0 ? '+' : '−') + money(Math.abs(info.pl))} cls=${info.pl >= 0 ? 'income' : 'expense'} />
        <${Stat} lbl="درصد رشد سرمایه" val=${(info.plPct >= 0 ? '+' : '−') + fa(Math.abs(info.plPct), 1) + '٪'} cls=${info.pl >= 0 ? 'income' : 'expense'} unit="" />
      </div></div>
      <div class="card"><h2>خریدها <button class="link" onClick=${() => setEd({ type: data.assetTypes[0].key, qty: '', unitPrice: '', total: '', date: todayIso(), note: '', curPriceInput: '' })}>+ خرید جدید</button></h2>
        ${info.rows.length ? html`<div class="list">${[...info.rows].sort((a, b) => (a.date < b.date ? 1 : -1)).map((a) => { const t = typeOf(a.type); return html`<div class="item" key=${a.id}>
          <div class="dot" style=${{ background: 'var(--gold-soft)', color: 'var(--gold)' }}>${t.name.slice(0, 2)}</div>
          <div class="body"><div class="t">${t.name} · ${fa(a.qty, 3)} ${t.unit}</div><div class="s">${fmtJ(a.date)} · خرید ${moneyShort(a.unitPrice)}/${t.unit} · الان ${moneyShort(a.curPrice)}</div></div>
          <div style=${{ textAlign: 'left' }}><div class="amt num">${money(a.cur)}</div><div class=${'small num ' + (a.pl >= 0 ? 'pos' : 'neg')}>${a.pl >= 0 ? '+' : '−'}${moneyShort(Math.abs(a.pl))} (${fa(Math.abs(a.plPct), 1)}٪)</div></div>
          <div class="acts"><button onClick=${() => setEd({ ...a, curPriceInput: '' })}>✎</button><button onClick=${() => confirmDel(() => { update((d) => { d.assets = d.assets.filter((y) => y.id !== a.id); }); toast('حذف شد'); })}>✕</button></div>
        </div>`; })}</div>` : html`<${Empty} text="اولین خرید طلا، نقره، ارز یا دارایی دیگر را ثبت کنید." />`}
      </div>
      ${ed && html`<${Sheet} title=${ed.id ? 'ویرایش خرید' : 'ثبت خرید دارایی'} onClose=${() => setEd(null)}>
        <${Field} label="نوع دارایی"><select value=${ed.type} onChange=${(e) => setEd({ ...ed, type: e.target.value })}>${data.assetTypes.map((t) => html`<option key=${t.key} value=${t.key}>${t.name} (${t.unit})</option>`)}</select><//>
        <div class="frow">
          <${Field} label=${'مقدار (' + typeOf(ed.type).unit + ')'}><input inputmode="decimal" value=${ed.qty} onInput=${(e) => setEd({ ...ed, qty: toEnDigits(e.target.value) })} /><//>
          <${DateInput} value=${ed.date} onChange=${(v) => setEd({ ...ed, date: v })} />
        </div>
        <${Field} label="قیمت خرید هر واحد (تومان)"><${AmountInput} value=${ed.unitPrice} onChange=${(v) => setEd({ ...ed, unitPrice: v, total: String(num(v) * num(ed.qty)) })} /><//>
        <${Field} label="مبلغ کل خرید (تومان)" hint="با وارد کردن قیمت واحد خودکار محاسبه می‌شود؛ می‌توانید دستی هم تغییر دهید."><${AmountInput} value=${ed.total} onChange=${(v) => setEd({ ...ed, total: v })} /><//>
        <${Field} label="نرخ فعلی هر واحد (اختیاری)" hint=${data.prices[ed.type] ? 'آخرین نرخ ثبت‌شده: ' + money(data.prices[ed.type].price) : 'اگر خالی بماند از آخرین نرخ ثبت‌شده استفاده می‌شود'}><${AmountInput} value=${ed.curPriceInput} onChange=${(v) => setEd({ ...ed, curPriceInput: v })} /><//>
        <${Field} label="توضیحات"><input value=${ed.note || ''} onInput=${(e) => setEd({ ...ed, note: e.target.value })} /><//>
        <button class="btn" onClick=${save}>ذخیره</button>
      <//>`}
    </div>`}

    ${tab === 'prices' && html`<div>
      <div class="note">نرخ روز هر دارایی را اینجا وارد کنید؛ ارزش همه خریدهای همان نوع بر اساس آخرین نرخ دوباره محاسبه می‌شود.</div>
      <div class="card">${data.assetTypes.map((t) => html`<div class="field" key=${t.key}>
        <label>${t.name} — قیمت هر ${t.unit} (تومان) ${data.prices[t.key]?.date && html`<span class="small">· به‌روزرسانی ${fmtJ(data.prices[t.key].date)}</span>`}</label>
        <${AmountInput} value=${data.prices[t.key]?.price ?? ''} onChange=${(v) => setPrice(t.key, v)} />
      </div>`)}</div>
      <div class="card"><h2>نوع دارایی جدید</h2>
        <div class="frow"><${Field} label="نام"><input placeholder="مثلاً بیت‌کوین" value=${newType.name} onInput=${(e) => setNewType({ ...newType, name: e.target.value })} /><//>
          <${Field} label="واحد"><input placeholder="مثلاً عدد" value=${newType.unit} onInput=${(e) => setNewType({ ...newType, unit: e.target.value })} /><//></div>
        <button class="btn ghost" onClick=${addType}>افزودن</button>
      </div>
    </div>`}

    ${tab === 'nw' && html`<div>
      <div class="card"><h2>ارزش خالص سرمایه</h2>
        <table class="rep"><tbody>
          <tr><td>پول نقد</td><td class="num">${money(num(data.cash))}</td></tr>
          <tr><td>پس‌انداز (مجموع ماه‌ها)</td><td class="num">${money(totalSavings)}</td></tr>
          ${data.assetTypes.filter((t) => info.byType[t.key]).map((t) => html`<tr key=${t.key}><td>ارزش فعلی ${t.name}</td><td class="num">${money(info.byType[t.key])}</td></tr>`)}
          <tr><td><b>= کل دارایی</b></td><td class="num">${money(num(data.cash) + totalSavings + info.current)}</td></tr>
          <tr><td>منهای بدهی‌ها</td><td class="num neg">− ${money(totalDebt)}</td></tr>
          <tr><td><b>ارزش خالص</b></td><td class="num" style=${{ fontSize: 17, color: 'var(--gold)' }}>${money(netWorth)}</td></tr>
        </tbody></table>
      </div>
      <div class="card"><${Field} label="پول نقد فعلی (حساب بانکی + نقد)"><${AmountInput} value=${data.cash || ''} onChange=${(v) => update((d) => { d.cash = num(v); })} /><//></div>
      <div class="card"><h2>بدهی‌ها <button class="link" onClick=${() => setDebt({ name: '', amount: '', note: '' })}>+ افزودن</button></h2>
        ${data.debts.length ? html`<div class="list">${data.debts.map((x) => html`<div class="item" key=${x.id}><div class="body"><div class="t">${x.name}</div>${x.note && html`<div class="s">${x.note}</div>`}</div><div class="amt num neg">${money(x.amount)}</div>
          <div class="acts"><button onClick=${() => setDebt({ ...x })}>✎</button><button onClick=${() => confirmDel(() => { update((d) => { d.debts = d.debts.filter((y) => y.id !== x.id); }); toast('حذف شد'); })}>✕</button></div></div>`)}</div>` : html`<${Empty} text="وام، قسط باقی‌مانده یا بدهی به دیگران را ثبت کنید." />`}
      </div>
      ${debt && html`<${Sheet} title="بدهی" onClose=${() => setDebt(null)}>
        <${Field} label="عنوان"><input value=${debt.name} onInput=${(e) => setDebt({ ...debt, name: e.target.value })} /><//>
        <${Field} label="مبلغ باقی‌مانده (تومان)"><${AmountInput} value=${debt.amount} onChange=${(v) => setDebt({ ...debt, amount: v })} /><//>
        <${Field} label="توضیحات"><input value=${debt.note || ''} onInput=${(e) => setDebt({ ...debt, note: e.target.value })} /><//>
        <button class="btn" onClick=${saveDebt}>ذخیره</button>
      <//>`}
    </div>`}
  </div>`;
}

/* ===================== REPORTS ===================== */
function Reports({ data, month }) {
  const [period, setPeriod] = useState('month');
  const [ref, setRef] = useState(todayIso());
  const range = useMemo(() => {
    const j = isoToJ(ref);
    if (period === 'day') return [ref, ref];
    if (period === 'week') { const dow = (localDate(ref).getDay() + 1) % 7; const s = addDays(ref, -dow); return [s, addDays(s, 6)]; } // week starts Saturday
    if (period === 'month') return [jToIso(j.jy, j.jm, 1), jToIso(j.jy, j.jm, jMonthLen(j.jy, j.jm))];
    return [jToIso(j.jy, 1, 1), jToIso(j.jy, 12, jMonthLen(j.jy, 12))];
  }, [period, ref]);
  const [s, e] = range;
  const within = (x) => x.date >= s && x.date <= e;
  const incomes = data.incomes.filter(within), expenses = data.expenses.filter(within), buys = data.assets.filter(within);
  const monthsIn = new Set(); for (let d = s; d <= e; d = addDays(d, 1)) monthsIn.add(monthKeyOf(d));
  const monthsArr = [...monthsIn];
  const fixed = period === 'day' || period === 'week' ? 0 : sum(data.fixedCosts) * monthsArr.length;
  const saving = monthsArr.reduce((t, m) => t + num(data.savings[m]?.actual), 0);
  const info = assetsCalc(data);
  const buyTotal = sum(buys, (x) => num(x.total));
  const snapKeys = Object.keys(data.snapshots).sort();
  const nwStart = snapKeys.filter((k) => k < s).pop(), nwEnd = snapKeys.filter((k) => k <= e).pop();
  const nwDelta = nwStart && nwEnd ? data.snapshots[nwEnd] - data.snapshots[nwStart] : null;
  const move = (n) => { const j = isoToJ(ref); if (period === 'day') setRef(addDays(ref, n)); else if (period === 'week') setRef(addDays(ref, 7 * n)); else if (period === 'month') { const k = shiftMonth(`${j.jy}/${pad(j.jm)}`, n).split('/').map(Number); setRef(jToIso(k[0], k[1], 1)); } else setRef(jToIso(j.jy + n, 1, 1)); };
  const label = period === 'day' ? `${J_DAYS[localDate(ref).getDay()]} ${fmtJLong(ref)}` : period === 'week' ? `${fmtJ(s)} تا ${fmtJ(e)}` : period === 'month' ? monthLabel(monthKeyOf(ref)) : `سال ${fa(isoToJ(ref).jy).replace(/٬/g, '')}`;
  const byCat = {}; expenses.forEach((x) => { byCat[x.category] = (byCat[x.category] || 0) + x.amount; });
  const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  const income = sum(incomes), variable = sum(expenses);
  const fileStamp = fmtJ(todayIso()).replace(/\//g, '-');
  const exportCsv = () => {
    const rows = [['نوع', 'تاریخ', 'دسته', 'منبع/توضیح', 'مبلغ']];
    incomes.forEach((x) => rows.push(['درآمد', fmtJ(x.date), x.category, x.source || x.note || '', x.amount]));
    expenses.forEach((x) => rows.push(['هزینه', fmtJ(x.date), x.category, x.note || '', x.amount]));
    const csv = '\uFEFF' + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    download(`report-${fileStamp}.csv`, csv, 'text/csv');
  };
  return html`<div>
    <div class="tabs">${[['day', 'روزانه'], ['week', 'هفتگی'], ['month', 'ماهانه'], ['year', 'سالانه']].map(([k, l]) => html`<button key=${k} class=${period === k ? 'on' : ''} onClick=${() => setPeriod(k)}>${l}</button>`)}</div>
    <div class="monthnav"><button onClick=${() => move(-1)}>‹</button><b style=${{ fontSize: 14 }}>${label}</b><button onClick=${() => move(1)}>›</button></div>
    <div class="card"><h2>خلاصه</h2><table class="rep"><tbody>
      <tr><td>درآمد</td><td class="num pos">${money(income)}</td></tr>
      <tr><td>هزینه متغیر</td><td class="num neg">${money(variable)}</td></tr>
      ${fixed > 0 && html`<tr><td>هزینه ثابت${monthsArr.length > 1 ? ` (${fa(monthsArr.length)} ماه)` : ''}</td><td class="num neg">${money(fixed)}</td></tr>`}
      <tr><td>مجموع هزینه</td><td class="num neg">${money(variable + fixed)}</td></tr>
      <tr><td>مانده (درآمد − هزینه)</td><td class=${'num ' + (income - variable - fixed >= 0 ? 'pos' : 'neg')}>${money(income - variable - fixed)}</td></tr>
      ${(period === 'month' || period === 'year') && html`<tr><td>پس‌انداز ثبت‌شده</td><td class="num">${money(saving)}</td></tr>`}
      <tr><td>خرید دارایی (${fa(buys.length)} مورد)</td><td class="num">${money(buyTotal)}</td></tr>
      <tr><td>سود/زیان کل سرمایه‌گذاری‌ها (تا امروز)</td><td class=${'num ' + (info.pl >= 0 ? 'pos' : 'neg')}>${(info.pl >= 0 ? '+' : '−') + money(Math.abs(info.pl))}</td></tr>
      <tr><td>تغییر ارزش خالص در این بازه</td><td class=${'num ' + (nwDelta == null ? '' : nwDelta >= 0 ? 'pos' : 'neg')}>${nwDelta == null ? 'داده کافی نیست' : (nwDelta >= 0 ? '+' : '−') + money(Math.abs(nwDelta))}</td></tr>
    </tbody></table></div>
    ${cats.length > 0 && html`<div class="card"><h2>هزینه‌ها بر اساس دسته</h2>${cats.map(([k, v]) => html`<div key=${k} style=${{ marginBottom: 8 }}><div class="row small"><span>${k}</span><span class="num">${money(v)} · ${pct(v, variable)}٪</span></div><${Progress} value=${v} max=${variable} cls="warn" /></div>`)}</div>`}
    ${period === 'year' && html`<div class="card"><h2>ماه به ماه</h2>
      <${BarChart} labels=${Array.from({ length: 12 }, (_, i) => J_MONTHS[i].slice(0, 2))} series=${[Array.from({ length: 12 }, (_, i) => calc(data, `${isoToJ(ref).jy}/${pad(i + 1)}`).income), Array.from({ length: 12 }, (_, i) => { const c = calc(data, `${isoToJ(ref).jy}/${pad(i + 1)}`); return c.variable + c.fixed; })]} colors=${['#1E8A5F', '#D9483B']} />
    </div>`}
    <div class="card"><h2>تراکنش‌های این بازه (${fa(incomes.length + expenses.length)})</h2>
      ${incomes.length + expenses.length ? html`<div class="list">${[...incomes.map((x) => ({ ...x, k: 'i' })), ...expenses.map((x) => ({ ...x, k: 'e' }))].sort((a, b) => (a.date < b.date ? 1 : -1)).map((x) => html`<div class="item" key=${x.id}>
        <div class="body"><div class="t">${x.category}${x.source ? ` · ${x.source}` : ''}</div><div class="s">${fmtJ(x.date)}${x.note ? ` · ${x.note}` : ''}</div></div>
        <div class=${'amt num ' + (x.k === 'i' ? 'pos' : 'neg')}>${x.k === 'i' ? '+' : '−'}${money(x.amount)}</div></div>`)}</div>
      <button class="btn ghost sm" style=${{ marginTop: 10 }} onClick=${exportCsv}>خروجی CSV این گزارش</button>` : html`<${Empty} text="در این بازه تراکنشی ثبت نشده." />`}
    </div>
  </div>`;
}

/* ===================== SETTINGS (backup) ===================== */
function download(name, content, type) {
  const blob = new Blob([content], { type }); const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function Settings({ data, setData, onClose, toast }) {
  const fileRef = useRef();
  const exportJson = () => { download(`mali-backup-${fmtJ(todayIso()).replace(/\//g, '-')}.json`, JSON.stringify(data, null, 2), 'application/json'); toast('فایل پشتیبان ساخته شد'); };
  const shareJson = async () => {
    const file = new File([JSON.stringify(data)], `mali-backup-${fmtJ(todayIso()).replace(/\//g, '-')}.json`, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'پشتیبان مالی من' }); } catch {} } else exportJson();
  };
  const importJson = (e) => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => { try { const obj = JSON.parse(r.result); if (!obj || !Array.isArray(obj.incomes)) throw 0; if (confirm('اطلاعات فعلی با فایل پشتیبان جایگزین شود؟')) { setData({ ...structuredClone(DEFAULT), ...obj }); toast('بازیابی شد'); onClose(); } } catch { toast('فایل معتبر نیست'); } };
    r.readAsText(f);
  };
  const counts = `${fa(data.incomes.length)} درآمد · ${fa(data.expenses.length)} هزینه · ${fa(data.assets.length)} دارایی`;
  return html`<${Sheet} title="پشتیبان‌گیری و تنظیمات" onClose=${onClose}>
    <div class="note">اطلاعات فقط روی همین دستگاه ذخیره می‌شود (${counts}). هر چند وقت یک‌بار پشتیبان بگیرید و در iCloud یا جای امنی نگه دارید.</div>
    <div class="btnrow"><button class="btn" onClick=${shareJson}>ذخیره / اشتراک پشتیبان</button><button class="btn ghost" onClick=${exportJson}>دانلود JSON</button></div>
    <div style=${{ height: 10 }}></div>
    <button class="btn ghost" onClick=${() => fileRef.current.click()}>بازیابی از فایل پشتیبان</button>
    <input ref=${fileRef} type="file" accept="application/json,.json" style=${{ display: 'none' }} onChange=${importJson} />
    <div style=${{ height: 10 }}></div>
    <button class="btn danger" onClick=${() => { if (confirm('همه اطلاعات پاک شود؟ این کار قابل بازگشت نیست.') && confirm('مطمئن هستید؟')) { setData(structuredClone(DEFAULT)); toast('پاک شد'); onClose(); } }}>پاک کردن همه اطلاعات</button>
  <//>`;
}

/* ===================== APP ===================== */
const NAV = [
  ['home', 'خانه', 'M3 11l9-8 9 8v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z'],
  ['income', 'درآمد', 'M12 3v18m6-12l-6-6-6 6'],
  ['expense', 'هزینه', 'M12 3v18m-6-6l6 6 6-6'],
  ['assets', 'دارایی‌ها', 'M12 2l9 5v10l-9 5-9-5V7zM12 7v10M3 7l9 5 9-5'],
  ['reports', 'گزارش‌ها', 'M4 20V10m6 10V4m6 16v-7m4 7H2'],
];
function App() {
  const [data, update, setData] = useStore();
  const [page, setPage] = useState('home');
  const [subTab, setSubTab] = useState({ expense: 'list', assets: 'list' });
  const [month, setMonth] = useState(monthKeyOf(todayIso()));
  const [sheet, setSheet] = useState(null); // {type:'quick'|'income'|'expense'|'settings', initial}
  const [toastMsg, setToastMsg] = useState('');
  const toast = (m) => { setToastMsg(m); setTimeout(() => setToastMsg(''), 1800); };
  const go = (p, tab) => { setPage(p); if (tab) setSubTab((s) => ({ ...s, [p]: tab })); window.scrollTo(0, 0); };

  // daily net-worth snapshot (for growth tracking)
  useEffect(() => {
    const c = calc(data, monthKeyOf(todayIso()));
    const t = todayIso();
    if (data.snapshots[t] !== c.netWorth) update((d) => { d.snapshots = { ...d.snapshots, [t]: c.netWorth }; });
  }, [data.cash, data.savings, data.assets, data.prices, data.debts]);

  const title = { home: 'مالی من', income: 'درآمد', expense: 'هزینه‌ها', assets: 'دارایی‌ها', reports: 'گزارش‌ها', savings: 'پس‌انداز' }[page];
  const props = { data, update, month, setMonth, go, toast, openSheet: setSheet };
  return html`<div class="app">
    <div class="topbar"><div><h1>${title}</h1><div class="sub">${fmtJLong(todayIso())}</div></div>
      <div style=${{ display: 'flex', gap: 8 }}>${page !== 'home' && html`<button class="iconbtn" onClick=${() => go('home')} title="خانه">⌂</button>`}<button class="iconbtn" onClick=${() => setSheet({ type: 'settings' })} title="تنظیمات">⚙︎</button></div></div>

    ${page === 'home' && html`<${Home} ...${props} />`}
    ${page === 'income' && html`<${Income} ...${props} />`}
    ${page === 'expense' && html`<${Expense} ...${props} tab=${subTab.expense} setTab=${(t) => setSubTab({ ...subTab, expense: t })} />`}
    ${page === 'assets' && html`<${Assets} ...${props} tab=${subTab.assets} setTab=${(t) => setSubTab({ ...subTab, assets: t })} />`}
    ${page === 'reports' && html`<${Reports} ...${props} />`}
    ${page === 'savings' && html`<${Savings} ...${props} />`}

    <button class="fab" onClick=${() => setSheet({ type: page === 'income' ? 'income' : page === 'expense' ? 'expense' : 'quick' })} aria-label="ثبت سریع">+</button>
    <nav class="nav"><div class="inner">${NAV.map(([k, l, d]) => html`<button key=${k} class=${page === k ? 'on' : ''} onClick=${() => go(k)}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d=${d} /></svg>${l}</button>`)}</div></nav>

    ${sheet?.type === 'quick' && html`<${Sheet} title="ثبت سریع" onClose=${() => setSheet(null)}>
      <div class="quick"><button class="qi" onClick=${() => setSheet({ type: 'income' })}>+ درآمد</button><button class="qe" onClick=${() => setSheet({ type: 'expense' })}>− هزینه</button></div>
    <//>`}
    ${(sheet?.type === 'income' || sheet?.type === 'expense') && html`<${Sheet} title=${sheet.initial ? 'ویرایش' : sheet.type === 'income' ? 'ثبت درآمد' : 'ثبت هزینه'} onClose=${() => setSheet(null)}>
      <${TxForm} kind=${sheet.type} data=${data} update=${update} initial=${sheet.initial} toast=${toast} onDone=${() => setSheet(null)} />
    <//>`}
    ${sheet?.type === 'settings' && html`<${Settings} data=${data} setData=${setData} toast=${toast} onClose=${() => setSheet(null)} />`}
    ${toastMsg && html`<div class="toast">${toastMsg}</div>`}
  </div>`;
}

ReactDOM.createRoot(document.getElementById('root')).render(html`<${App} />`);
