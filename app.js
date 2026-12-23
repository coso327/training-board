'use strict';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isFinite(n) ? n : null; };
const rd = (n, d = 0) => { const f = 10 ** d; return Math.round((n || 0) * f) / f; };
const sum = (a, f) => a.reduce((t, i) => t + (f(i) || 0), 0);
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const today = () => iso(new Date());
const add = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
const monday = s => add(s, -((day(s).getDay() + 6) % 7));
const nice = (s, o = { weekday: 'short', month: 'short', day: 'numeric' }) => s === today() ? 'Today' : s === add(today(), -1) ? 'Yesterday' : day(s).toLocaleDateString('en-US', o);
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const clone = o => JSON.parse(JSON.stringify(o));

/* ---------- saved data (IndexedDB on this phone) ---------- */
const fresh = () => ({ v: 1, setup: null, targets: null, start: today(), week: clone(WEEK), routines: clone(ROUTINES), lifts: [], active: null, climbs: [], cActive: null, runs: [], foods: [], meals: [], log: {}, weights: [], skips: {}, strava: { id: '', secret: '', base: 'https://www.strava.com' }, usda: '', backup: null });
let S = fresh(), dbp;
const idb = () => dbp ||= new Promise((ok, no) => { const r = indexedDB.open('training-board', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const load = async () => { const d = await idb(); return new Promise((ok, no) => { const r = d.transaction('kv').objectStore('kv').get('state'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
const save = async () => { try { const d = await idb(); const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(clone(S), 'state'); t.onerror = t.onabort = () => toast('Could not save. Check that your phone has free storage.'); } catch { toast('Could not save on this device.'); } };

/* ---------- icons ---------- */
const HOLD = {
  lift: '<g class="h"><circle cx="12" cy="12" r="10.5" fill="var(--lift)"/><circle cx="12" cy="12" r="7" fill="none" stroke="var(--ply)" stroke-width="1.3" opacity=".6"/><circle cx="12" cy="12" r="2.8" fill="var(--ply)"/></g>',
  climb: '<path class="h" d="M3 10c0-5 6-8 11-7s8 5 7 10-5 8-10 8S3 16 3 10Z" fill="var(--climb)"/>',
  run: '<rect class="h" x="1" y="6.5" width="22" height="11" rx="5.5" fill="var(--run)"/>',
};
const key = k => `<svg class="k" viewBox="0 0 24 24" aria-hidden="true">${HOLD[k]}</svg>`;
const ic = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = {
  today: ic('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>'), lift: ic('<path d="M3 12h18M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5"/>'),
  food: ic('<path d="M7 3v7a2 2 0 0 0 4 0V3M9 12v9M17 3c-2 1-3 4-3 7v3h3m0-10v18"/>'), climb: ic('<path d="m3 20 6.5-13 4 7 2.5-4 5 10z"/>'), run: ic('<circle cx="15" cy="4.5" r="1.8"/><path d="m6 9 4-2 4 2-3 5 4 3v4M11 14l-2 4H5M14 9l2 3h3"/>'),
  gear: ic('<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.8 2.8M16.2 16.2 19 19M19 5l-2.8 2.8M7.8 16.2 5 19"/>'),
  l: ic('<path d="m15 5-7 7 7 7"/>'), r: ic('<path d="m9 5 7 7-7 7"/>'), ok: ic('<path d="m5 12.5 4.5 4.5L19 7"/>'), x: ic('<path d="M6 6l12 12M18 6 6 18"/>'),
};
const A = (a, label, cls = 'btn', d = {}) => `<button type="button" class="${cls}" data-a="${a}"${Object.entries(d).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}>${label}</button>`;
const icon = (a, i, label, d = {}) => A(a, I[i], 'icon', d).replace('>', ` aria-label="${label}">`);
const seg = (a, opts, cur) => `<div class="seg">${opts.map(([v, t]) => `<button type="button" data-a="${a}" data-v="${v}" aria-pressed="${v === cur}">${t}</button>`).join('')}</div>`;
const fld = (label, id, val = '', extra = 'inputmode="decimal"') => `<label>${label}<input id="${id}" value="${esc(val)}" autocomplete="off" ${extra}></label>`;
const pick = (label, id, opts, cur) => `<label>${label}<select id="${id}">${opts.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const val = id => $('#' + id)?.value.trim() ?? '';
let toastT;
function toast(t) { const e = $('#toast'); e.textContent = t; ($('#sheet').open ? $('#sheet') : document.body).append(e); e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 3200); }

/* ---------- plan and streaks ---------- */
const plan = d => S.skips[d] ? {} : (S.week[day(d).getDay()] || {});
const needs = (k, d) => { const p = plan(d); return k === 'lift' ? !!p.lift : k === 'climb' ? !!p.climb && !p.opt : !!p.run; };
const LISTS = { lift: 'lifts', climb: 'climbs', run: 'runs' };
const dates = k => new Set(S[LISTS[k]].map(s => s.date));
// A week is safe when its planned number of sessions is met, so a missed day can be made up by Sunday.
function streak(k) {
  const done = dates(k), t = today(); let after = '0000';
  for (let w = monday(S.start); w <= t; w = add(w, 7)) {
    let need = 0, got = 0, left = 0, lastMiss = null;
    for (let i = 0; i < 7; i++) { const d = add(w, i), n = needs(k, d) && d >= S.start; if (n) need++; if (done.has(d)) got++; else if (d >= t) left++; else if (n) lastMiss = d; }
    if (lastMiss && got + left < need) after = lastMiss;
  }
  return [...done].filter(d => d > after && d <= t).length;
}
const blockWeek = () => { const w = Math.round((day(monday(today())) - day(monday(S.start))) / 6048e5); return { n: w % 4 + 1, block: Math.floor(w / 4), easy: w % 4 === 3 }; };

/* ---------- shell ---------- */
let tab = 'today', foodDay = today(), boardEnd = 0, runMsg = '';
const TABS = [['today', 'Today'], ['lift', 'Lift'], ['food', 'Food'], ['climb', 'Climb'], ['run', 'Run']];
function render(keep) {
  const y = scrollY;
  $('#tabs').hidden = !S.setup; $('#tabs').style.display = S.setup ? '' : 'none';
  $('#tabs').innerHTML = TABS.map(([k, t]) => `<button type="button" data-a="tab" data-v="${k}"${k === tab ? ' aria-current="page"' : ''}>${I[k]}${t}</button>`).join('');
  $('#view').innerHTML = S.setup ? ({ today: vToday, lift: vLift, food: vFood, climb: vClimb, run: vRun, set: vSet })[tab]() : vSetup();
  scrollTo(0, keep ? y : 0);
}
function sheet(html, title) {
  const s = $('#sheet'); stopCam();
  s.innerHTML = `<div class="head"><h2 style="margin:0">${esc(title)}</h2>${icon('close', 'x', 'Close')}</div><div class="stack">${html}</div>`;
  if (!s.open) s.showModal(); s.scrollTop = 0;
}
const close = () => { stopCam(); if ($('#sheet').open) $('#sheet').close(); };
$('#sheet').addEventListener('close', () => { stopCam(); document.body.append($('#toast')); });
$('#sheet').addEventListener('click', e => { if (e.target === $('#sheet')) close(); });
const commit = msg => { save(); close(); render(true); if (msg) toast(msg); };

/* ---------- setup and targets ---------- */
const ACT = [[1.4, 'Light: 1 to 3 sessions a week'], [1.55, 'Active: 4 to 7 sessions a week'], [1.7, 'Very active: 8 or more sessions a week']];
const RATE = [[.1, 'Gentle: 10% below maintenance'], [.15, 'Steady: 15% below'], [.2, 'Faster: 20% below'], [0, 'Maintain weight'], [-.08, 'Gain: 8% above']];
function targets(p) { // Mifflin-St Jeor
  const kg = p.w * .45359, bmr = 10 * kg + 6.25 * p.h * 2.54 - 5 * p.age + (p.sex === 'm' ? 5 : -161), keepUp = bmr * p.act;
  const k = Math.round(Math.max(keepUp * (1 - p.rate), bmr) / 10) * 10, pr = Math.round(Math.min(p.w * .8, 220)), f = Math.round(k * .27 / 9);
  return { maintain: Math.round(keepUp / 10) * 10, k, p: pr, f, c: Math.max(0, Math.round((k - pr * 4 - f * 9) / 4)) };
}
const bodyForm = p => `<div class="two">${fld('Height, feet', 'ft', p.h ? Math.floor(p.h / 12) : '', 'inputmode="numeric"')}${fld('Height, inches', 'in', p.h ? rd(p.h % 12, 1) : '')}${fld('Weight, lb', 'wt', p.w)}${fld('Age', 'age', p.age, 'inputmode="numeric"')}</div>
${pick('Sex, for the calorie formula', 'sex', [['m', 'Male'], ['f', 'Female']], p.sex || 'm')}${pick('Training level', 'act', ACT, p.act || 1.55)}${pick('Goal', 'rate', RATE, p.rate ?? .15)}`;
function readBody() {
  const p = { h: (num(val('ft')) || 0) * 12 + (num(val('in')) || 0), w: num(val('wt')), age: num(val('age')), sex: val('sex'), act: +val('act'), rate: +val('rate') };
  if (p.h < 48 || p.h > 90) return toast('Enter your height in feet and inches.');
  if (!(p.w >= 80 && p.w <= 600)) return toast('Enter your weight in pounds.');
  if (!(p.age >= 18 && p.age <= 100)) return toast('Enter an age of 18 or over. The calorie formula is for adults.');
  return p;
}
const vSetup = () => `<div class="board" style="margin-top:-14px;padding-top:28px;padding-bottom:22px"><h1>Set up your board</h1><p style="margin-top:8px">Each session you finish bolts a hold onto it.</p><div class="row" style="gap:18px;margin-top:14px;font-weight:600">${['lift', 'climb', 'run'].map(k => `<span class="row" style="gap:6px">${key(k)}${{ lift: 'Lift', climb: 'Climb', run: 'Run' }[k]}</span>`).join('')}</div></div>
<div class="stack" style="margin-top:20px">${bodyForm({})}${A('setup', 'Start training', 'btn go wide')}<p class="mut">This gives you starting calorie and macro targets, which you can change. Everything you enter stays on this phone.</p>
<label>Restoring a backup? Choose the file<input type="file" id="restore" accept=".json,application/json"></label></div>`;

/* ---------- today ---------- */
function board(weeks, end) {
  const last = add(monday(today()), 6 + end * 7), first = add(last, 1 - weeks * 7), D = { lift: dates('lift'), climb: dates('climb'), run: dates('run') };
  const at = { lift: [3, 3], climb: [27, 3], run: [15, 26] }; let h = '';
  for (let i = 0; i < weeks * 7; i++) {
    const d = add(first, i), done = Object.keys(at).filter(k => D[k].has(d));
    h += `<button type="button" class="cell${d === today() ? ' now' : ''}" data-a="day" data-v="${d}" aria-label="${esc(nice(d))}: ${done.join(', ') || 'nothing logged'}"><svg viewBox="0 0 52 50">${Object.entries(at).map(([k, [x, y]]) => D[k].has(d) ? `<svg x="${x}" y="${y}" width="21" height="21" viewBox="0 0 24 24">${HOLD[k]}</svg>` : `<circle cx="${x + 10.5}" cy="${y + 10.5}" r="2.3" fill="var(--nut)" opacity="${d > today() ? .45 : 1}"/>`).join('')}</svg></button>`;
  }
  const mo = { month: 'short', day: 'numeric' };
  return `<div class="row sp" style="margin-bottom:4px"><b>${day(first).toLocaleDateString('en-US', mo)} to ${day(last).toLocaleDateString('en-US', mo)}</b><span class="row" style="gap:0">${icon('boardMove', 'l', 'Earlier weeks', { v: -weeks })}${end ? icon('boardMove', 'r', 'Later weeks', { v: weeks }) : ''}</span></div>
  <div class="grid">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<div class="dow">${d}</div>`).join('')}${h}</div>`;
}
const rname = id => S.routines.find(r => r.id === id)?.name || 'Workout';
function planRows(d) {
  const p = plan(d), has = k => S[LISTS[k]].some(s => s.date === d), now = d === today(), out = [];
  const row = (k, t, sub, act) => out.push(`<div class="item">${key(k)}<div class="grow"><h3>${esc(t)}</h3><p class="mut">${esc(sub)}</p></div>${has(k) ? `<b>Done</b>` : now ? act : ''}</div>`);
  const c = p.climb && CLIMBS[p.climb];
  if (c) row('climb', c.name, (p.opt ? 'Optional. ' : '') + c.aim, A('climbStart', S.cActive ? 'Resume' : 'Start', 'btn go sm', { v: p.climb }));
  if (p.lift) row('lift', rname(p.lift), c && (p.climb === 'limit' || p.climb === 'power') ? 'After climbing' : `${S.routines.find(r => r.id === p.lift)?.ex.length || 0} exercises`, A('liftStart', S.active ? 'Resume' : 'Start', 'btn go sm', { v: p.lift }));
  if (p.run) row('run', 'Easy run', '20 to 30 min at a pace where you can talk', A('runAdd', 'Log', 'btn go sm'));
  return out.join('') || `<p class="item">${S.skips[d] ? 'Skipped. This day does not count against your streaks.' : 'Rest day. Your streaks are safe.'}</p>`;
}
function vToday() {
  const t = today(), T = S.targets, L = totals(t), left = T.k - L.k, bw = blockWeek();
  const old = S.backup ? Math.round((day(t) - day(S.backup)) / 864e5) : Math.round((day(t) - day(S.start)) / 864e5);
  const wk = avgWeight(t), prev = avgWeight(add(t, -7));
  return `<div class="head"><h1>${day(t).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</h1>${icon('tab', 'gear', 'Settings', { v: 'set' })}</div>
  <section class="board">${board(4, boardEnd)}<div class="streaks">${[['lift', 'lift'], ['climb', 'climb'], ['run', 'run']].map(([k, w]) => { const n = streak(k); return `<div><span class="row">${key(k)}<b>${n}</b></span><span>${w}${n === 1 ? '' : 's'} in a row</span></div>`; }).join('')}</div></section>
  <h2>On the plan</h2>${bw.easy ? '<p class="mut" style="margin-bottom:8px">Easy week: one set less per exercise, about 10% lighter, and fewer hard climbs.</p>' : ''}${planRows(t)}
  <div class="row" style="margin-top:8px">${A('skip', S.skips[t] ? 'Undo skip' : 'Sick or away today', 'btn sm', { v: t })}</div>
  <h2>Food</h2><div class="row sp"><div><span class="kcal">${Math.abs(rd(left)).toLocaleString()}</span> <span>${left >= 0 ? 'calories left' : 'calories over'}</span></div>${A('foodAdd', 'Add food', 'btn go sm', { d: t })}</div><div class="bar" style="margin-top:8px"><i class="${left < 0 ? 'over' : ''}" style="width:${Math.min(100, L.k / T.k * 100)}%"></i></div>
  <h2>Body weight</h2><div class="row"><div class="grow">${wk ? `<b class="num" style="font-size:28px">${rd(wk, 1)} lb</b><p class="mut">7-day average${prev ? `, ${Math.abs(rd(wk - prev, 1))} lb ${wk <= prev ? 'down' : 'up'} on last week` : ''}</p>` : '<p class="mut">Weigh in a few mornings a week. The average hides daily swings.</p>'}</div>${A('weight', 'Weigh in', 'btn sm')}</div>
  ${wk && prev && (prev - wk) / prev > .012 ? '<p class="warn" style="margin-top:8px">You are losing more than 1% a week. If that keeps up for a second week, add about 150 calories a day to protect your training.</p>' : ''}
  ${old >= 14 && S.lifts.length + S.climbs.length + S.runs.length > 3 ? `<h2>Back up your data</h2><p class="mut">Your logs exist only on this phone. ${S.backup ? `Last backup: ${old} days ago.` : 'You have no backup yet.'}</p><p style="margin-top:10px">${A('export', 'Save a backup', 'btn sm')}</p>` : ''}`;
}
const avgWeight = d => { const w = S.weights.filter(x => x.date <= d && x.date > add(d, -7)); return w.length ? sum(w, x => x.w) / w.length : null; };
function daySheet(d) {
  const L = totals(d), rows = [];
  for (const s of S.lifts.filter(s => s.date === d)) rows.push(['lift', s.name, `${sum(s.ex, e => e.sets.length)} sets`, 'liftView', s.id]);
  for (const s of S.climbs.filter(s => s.date === d)) rows.push(['climb', CLIMBS[s.plan]?.name || 'Climb', climbLine(s), 'climbView', s.id]);
  for (const s of S.runs.filter(s => s.date === d)) rows.push(['run', s.name, runLine(s), 'runView', s.id]);
  sheet(`${rows.map(([k, t, s, a, id]) => `<button type="button" class="item" data-a="${a}" data-v="${esc(id)}">${key(k)}<span class="grow"><b>${esc(t)}</b><br><span class="mut">${esc(s)}</span></span></button>`).join('') || (d <= today() ? '<p>Nothing logged.</p>' : planRows(d))}
  ${L.k ? `<p><b>${rd(L.k).toLocaleString()}</b> calories, ${rd(L.p)} g protein</p>` : ''}
  ${d <= today() ? `<div class="row wrap">${A('liftLate', 'Log a lift', 'btn sm', { d })}${A('climbLate', 'Log a climb', 'btn sm', { d })}${A('runAdd', 'Log a run', 'btn sm', { d })}</div>` : ''}${A('skip', S.skips[d] ? 'Undo skip' : 'Skip this day (sick or away)', 'btn sm', { v: d })}`, nice(d));
}

/* ---------- lifting ---------- */
const lastOf = (n, not) => { for (const s of [...S.lifts].sort((a, b) => b.date.localeCompare(a.date))) { if (s.id === not) continue; const e = s.ex.find(e => e.n.toLowerCase() === n.toLowerCase() && e.sets.length); if (e) return { ...e, date: s.date }; } };
const setsText = a => a.map(s => `${s.w ? s.w + ' lb' : 'Body'} × ${s.r}`).join(', ');
function hint(e) {
  const l = lastOf(e.n); if (!l) return 'First time. Pick a weight that leaves 2 reps in reserve.';
  if (l.pain) return 'This hurt last time. Go lighter or swap it.';
  if (blockWeek().easy) return 'Easy week: use about 10% less.';
  const top = Math.max(...l.sets.map(s => s.w)), work = l.sets.filter(s => s.w === top);
  if (e.hi && work.length >= Math.min(2, e.sets) && work.every(s => s.r >= e.hi)) return top ? `All sets hit ${e.hi} reps. Try ${top + (top >= 60 ? 5 : 2.5)} lb.` : `All sets hit ${e.hi} reps. Add a little weight.`;
  return 'Same weight, aim for one more rep.';
}
function mkEx(e) { const l = lastOf(e.n), n = Math.max(1, e.sets - (blockWeek().easy ? 1 : 0)); return { ...e, pain: false, note: '', sets_: Array.from({ length: n }, (_, i) => ({ w: l?.sets[Math.min(i, l.sets.length - 1)]?.w ?? '', r: '', done: false })) }; }
function startLift(id, d = today()) {
  if (!S.active) { const r = S.routines.find(r => r.id === id); S.active = { rid: id, name: r?.name || 'Workout', date: d, t0: Date.now(), ex: (r?.ex || []).map(mkEx) }; save(); }
  tab = 'lift'; close(); render();
}
function vLift() {
  if (S.active) return vActive();
  const id = plan(today()).lift, best = {};
  for (const s of S.lifts) for (const e of s.ex) if (e.sets.length) (best[e.n] ||= []).push(s.date);
  return `<div class="head"><h1>Lift</h1>${A('liftStart', 'Empty workout', 'btn sm', { v: '' })}</div>
  ${S.routines.map(r => `<div class="item"><div class="grow"><h3>${esc(r.name)}${r.id === id ? ', today' : ''}</h3><p class="mut">${esc(r.ex.map(e => e.n).join(', '))}</p></div><div class="stack" style="flex:none">${A('liftStart', 'Start', `btn sm wide ${r.id === id ? 'go' : ''}`, { v: r.id })}${A('routine', 'Edit', 'btn sm wide', { v: r.id })}</div></div>`).join('')}
  <p style="margin-top:12px">${A('routineNew', 'New routine', 'btn sm')}</p>
  ${Object.keys(best).length ? `<h2>Progress</h2>${Object.entries(best).sort((a, b) => b[1].length - a[1].length).map(([n]) => { const l = lastOf(n); return `<button type="button" class="item" data-a="progress" data-v="${esc(n)}"><span class="grow"><b>${esc(n)}</b><br><span class="mut">${esc(setsText(l.sets))}</span></span>${I.r.replace('<svg', '<svg width="20"')}</button>`; }).join('')}
  <h2>Past workouts</h2>${[...S.lifts].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30).map(s => `<button type="button" class="item" data-a="liftView" data-v="${s.id}"><span class="grow"><b>${esc(s.name)}</b><br><span class="mut">${nice(s.date)}, ${sum(s.ex, e => e.sets.length)} sets${s.min ? `, ${s.min} min` : ''}</span></span></button>`).join('')}` : '<h2>Past workouts</h2><p class="mut">Finish a workout and it shows up here, with your weights ready for next time.</p>'}`;
}
function vActive() {
  const a = S.active;
  return `<div class="head"><h1>${esc(a.name)}</h1>${A('liftFinish', 'Finish', 'btn go')}</div>
  ${a.ex.map((e, i) => { const l = lastOf(e.n); return `<section class="ex"><div class="row sp"><h3>${esc(e.n)}</h3>${A('exMenu', 'Options', 'btn sm', { i })}</div>
  <p class="mut">${e.lo ? `${e.sets_.length} sets of ${e.lo} to ${e.hi}. ` : ''}${l ? `Last time: ${esc(setsText(l.sets))}` : ''}</p><p style="font-size:15px;font-weight:600" class="${e.pain || l?.pain ? 'warn' : ''}">${esc(e.pain ? 'Marked as painful today.' : hint(e))}</p>
  <div class="set mut" style="margin-top:6px"><span></span><span style="text-align:center">lb</span><span style="text-align:center">reps</span><span></span></div>
  ${e.sets_.map((s, j) => `<div class="set${s.done ? ' done' : ''}"><b class="num">${j + 1}</b><input inputmode="decimal" aria-label="${esc(e.n)} set ${j + 1} weight" data-f="w" data-i="${i}" data-j="${j}" value="${esc(s.w)}" placeholder="0"><input inputmode="numeric" aria-label="${esc(e.n)} set ${j + 1} reps" data-f="r" data-i="${i}" data-j="${j}" value="${esc(s.r)}" placeholder="${e.lo ? `${e.lo}-${e.hi}` : ''}"><button type="button" class="chk" data-a="setDone" data-i="${i}" data-j="${j}" aria-label="Set ${j + 1} done" aria-pressed="${s.done}">${I.ok}</button></div>`).join('')}
  <div class="row" style="margin-top:8px">${A('setAdd', 'Add set', 'btn sm', { i })}${e.sets_.length > 1 ? A('setDel', 'Remove last', 'btn sm', { i }) : ''}</div></section>`; }).join('')}
  <div class="row wrap" style="margin-top:8px">${A('exAdd', 'Add exercise')}${A('liftDrop', 'Discard workout', 'btn bad')}</div>`;
}
const known = () => [...new Set([...S.routines.flatMap(r => r.ex.map(e => e.n)), ...S.lifts.flatMap(s => s.ex.map(e => e.n)), ...Object.values(SWAPS).flat()])].sort();
const exInput = (v = '') => `<label>Exercise<input id="exn" list="exl" value="${esc(v)}" autocomplete="off"></label><datalist id="exl">${known().map(n => `<option value="${esc(n)}">`).join('')}</datalist>`;
const swapsFor = n => { const k = Object.keys(SWAPS).find(k => n.toLowerCase().includes(k)); return (k ? SWAPS[k] : []).filter(s => s.toLowerCase() !== n.toLowerCase()); };
function finishLift() {
  const a = S.active, ex = a.ex.map(e => ({ n: e.n, pain: e.pain, note: e.note, sets: e.sets_.filter(s => s.done).map(s => ({ w: num(s.w) || 0, r: num(s.r) || 0 })) })).filter(e => e.sets.length || e.pain);
  if (!ex.some(e => e.sets.length)) return toast('Check off at least one set first.');
  const min = a.orig ? a.orig.min : a.date === today() ? Math.round((Date.now() - a.t0) / 6e4) : 0;
  S.lifts.push({ id: uid(), date: a.date, name: a.name, ex, min: min < 300 ? min : 0 }); S.active = null; stopTimer(); tab = 'today'; boardEnd = 0; save(); render(); toast(`${a.name} saved. Hold added to your board.`);
}
function progress(n) {
  const pts = S.lifts.flatMap(s => s.ex.filter(e => e.n === n && e.sets.length).map(e => ({ d: s.date, s: e.sets, y: Math.max(...e.sets.map(x => x.w ? x.w * (1 + Math.min(x.r, 12) / 30) : x.r)) }))).sort((a, b) => a.d.localeCompare(b.d)).slice(-20), body = pts.every(p => p.s.every(x => !x.w));
  sheet(`<p>${body ? 'Best reps in a set' : 'Estimated one-rep max, from your best set'}</p>${pts.length > 1 ? line(pts.map(p => p.y), body ? '' : ' lb') : '<p class="mut">The chart starts after your second session.</p>'}${[...pts].reverse().map(p => `<div class="item"><b style="width:105px">${nice(p.d)}</b><span class="grow">${esc(setsText(p.s))}</span></div>`).join('')}`, n);
}
function line(ys, u) {
  const lo = Math.min(...ys), hi = Math.max(...ys), g = hi - lo || 1, X = i => 8 + i / (ys.length - 1) * 304, Y = v => 122 - (v - lo) / g * 88;
  return `<svg class="chart" viewBox="0 0 320 150" role="img" aria-label="From ${rd(ys[0])}${u} to ${rd(ys.at(-1))}${u}"><polyline points="${ys.map((v, i) => `${X(i)},${Y(v)}`).join(' ')}" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>${ys.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="4" fill="currentColor"/>`).join('')}<g fill="currentColor" font-size="15" font-weight="700"><text x="4" y="${Y(ys[0]) + (ys[1] >= ys[0] ? 24 : -12)}">${rd(ys[0])}${u}</text><text x="316" y="${Y(ys.at(-1)) - 12}" text-anchor="end">${rd(ys.at(-1))}${u}</text></g></svg>`;
}
let editR;
function routineSheet() {
  sheet(`${fld('Name', 'rn', editR.name, '')}${editR.ex.map((e, i) => `<div class="ex"><div class="row sp"><h3>${esc(e.n)}</h3><span class="row" style="gap:0">${i ? A('rUp', 'Up', 'btn sm', { i }) : ''}${A('rDel', 'Remove', 'btn sm bad', { i })}</span></div><div class="four" style="margin-top:8px">${[['sets', 'Sets'], ['lo', 'Min reps'], ['hi', 'Max reps'], ['rest', 'Rest, s']].map(([k, t]) => `<label style="font-size:14px">${t}<input inputmode="numeric" data-rf="${k}" data-i="${i}" value="${e[k]}"></label>`).join('')}</div></div>`).join('')}
  ${exInput()}${A('rAdd', 'Add this exercise', 'btn wide')}${A('rSave', 'Save routine', 'btn go wide')}${S.routines.some(r => r.id === editR.id) ? A('rKill', 'Delete routine', 'btn bad wide') : ''}`, 'Edit routine');
}
const readR = () => { editR.name = val('rn') || editR.name; };

/* ---------- timers ---------- */
let tm = null, ac, wake;
function beep(f = 880, n = 1) { try { for (let i = 0; i < n; i++) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.value = .25; o.connect(g).connect(ac.destination); o.start(ac.currentTime + i * .22); o.stop(ac.currentTime + i * .22 + .14); } } catch {} }
function startTimer(steps) { // steps: [{t, s}]
  stopTimer(); try { ac ||= new (window.AudioContext || webkitAudioContext)(); ac.resume(); } catch {}
  navigator.wakeLock?.request('screen').then(w => { if (tm) wake = w; else w.release(); }).catch(() => {});
  let i = 0, end = Date.now() + steps[0].s * 1000;
  const tick = () => {
    while (Date.now() >= end) { i++; if (i >= steps.length) { beep(660, 3); const h = steps.done; stopTimer(); h?.(); return; } end += steps[i].s * 1000; beep(steps[i].f || 880); }
    const l = Math.ceil((end - Date.now()) / 1000); const e = $('#tleft'); if (e) { e.textContent = l >= 60 ? `${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}` : l; $('#tname').textContent = steps[i].t; }
  };
  $('#timer').innerHTML = `<div><b id="tleft"></b> <span id="tname" style="font-weight:600"></span></div>${A('timerStop', 'Stop', 'btn sm')}`; $('#timer').hidden = false; tm = setInterval(tick, 200); tick();
}
function stopTimer() { clearInterval(tm); tm = null; $('#timer').hidden = true; wake?.release().catch(() => {}); wake = null; }

/* ---------- climbing ---------- */
const RES = { flash: 'Flashed', sent: 'Sent', tried: 'Not yet' }, STY = ['Small holds', 'Big moves', 'Slab', 'Overhang', 'Slopers', 'Other'];
const climbLine = s => { const up = s.probs.filter(p => p.res !== 'tried'); return `${up.length} sent${up.length ? `, hardest V${Math.max(...up.map(p => p.g))}` : ''}${s.hangs ? ', finger hangs done' : ''}`; };
function startClimb(id, d = today()) { if (!S.cActive) { S.cActive = { plan: id || 'easy', date: d, t0: Date.now(), steps: {}, probs: [], hangs: false }; save(); } tab = 'climb'; close(); render(); }
const hang = () => HANG_BLOCKS[Math.min(blockWeek().block, HANG_BLOCKS.length - 1)];
const hangSets = () => blockWeek().easy ? 3 : hang().sets;
function vClimb() {
  if (S.cActive) return vClimbing();
  const p = plan(today()).climb, sends = S.climbs.filter(c => c.date > add(today(), -60)).flatMap(c => c.probs).filter(x => x.res !== 'tried'), cnt = {};
  sends.forEach(s => cnt[s.g] = (cnt[s.g] || 0) + 1); const gs = Object.keys(cnt).map(Number), mx = Math.max(1, ...Object.values(cnt)), bw = blockWeek();
  return `<div class="head"><h1>Climb</h1><span class="mut">Week ${bw.n} of 4${bw.easy ? ', easy' : ''}</span></div>
  <h2 style="margin-top:8px">Your week</h2>${[1, 2, 3, 4, 5, 6, 0].filter(d => S.week[d]?.climb).map(d => { const w = S.week[d], c = CLIMBS[w.climb]; return `<div class="item"><b style="width:44px">${DAYS[d].slice(0, 3)}</b><div class="grow"><h3>${esc(c.name)}</h3><p class="mut">${w.opt ? 'Optional. ' : ''}${esc(c.aim)}</p></div>${A('climbStart', 'Start', `btn sm ${d === new Date().getDay() ? 'go' : ''}`, { v: w.climb })}</div>`; }).join('')}
  <h2>Finger hangs</h2><p>${hangSets()} hangs of ${hang().on} seconds, ${hang().off} seconds rest.</p><p class="mut" style="margin-top:4px">${hang().how} Twice a week at most, always warmed up. Sharp pain or a tender finger means stop and rest it.</p>
  <h2>Sent in the last 60 days</h2>${gs.length ? gs.sort((a, b) => b - a).map(g => `<div class="pyr"><b>V${g}</b><i style="width:${cnt[g] / mx * 100}%"></i><span class="num">${cnt[g]}</span></div>`).join('') : '<p class="mut">Log problems during a session to build your pyramid.</p>'}
  ${S.climbs.length ? `<h2>Past sessions</h2>${[...S.climbs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30).map(s => `<button type="button" class="item" data-a="climbView" data-v="${s.id}"><span class="grow"><b>${esc(CLIMBS[s.plan]?.name || 'Climb')}</b><br><span class="mut">${nice(s.date)}, ${climbLine(s)}</span></span></button>`).join('')}` : ''}`;
}
function vClimbing() {
  const a = S.cActive, c = CLIMBS[a.plan], lastG = a.probs.at(-1)?.g ?? 3;
  return `<div class="head"><h1>${esc(c.name)}</h1>${A('climbFinish', 'Finish', 'btn go')}</div>${blockWeek().easy ? '<p class="mut" style="margin-bottom:8px">Easy week: do about half the hard problems.</p>' : ''}
  ${c.steps.map(([t, s], i) => `<label class="step"><input type="checkbox" data-step="${i}"${a.steps[i] ? ' checked' : ''}><span><b>${esc(t)}</b><br><span class="mut">${esc(t === 'Finger hangs' ? `${hangSets()} hangs of ${hang().on} s, ${hang().off} s rest. ${hang().how} ${s} Stop if a finger hurts.` : s)}</span></span></label>${t === 'Finger hangs' ? `<p style="margin:0 0 12px 38px">${A('hangTimer', 'Start hang timer', 'btn sm')}</p>` : ''}`).join('')}
  <h2>Problems</h2><div class="stack"><div class="two">${pick('Grade', 'pg', Array.from({ length: 13 }, (_, i) => [i, 'V' + i]), lastG)}${pick('Style', 'ps', STY.map(s => [s, s]), a.probs.at(-1)?.sty || STY[0])}</div>
  <div class="row">${Object.entries(RES).map(([v, t]) => A('prob', t, 'btn grow', { v })).join('')}</div></div>
  <div style="margin-top:14px">${a.probs.map((p, i) => ({ p, i })).reverse().map(({ p, i }) => `<div class="item"><b class="num" style="font-size:22px;width:38px">V${p.g}</b><span class="grow">${RES[p.res]}, ${esc(p.sty.toLowerCase())}</span>${icon('probDel', 'x', 'Remove this problem', { i })}</div>`).join('')}</div>
  <p style="margin-top:14px">${A('climbDrop', 'Discard session', 'btn bad')}</p>`;
}

/* ---------- running and Strava ---------- */
const pace = r => { const s = r.sec / r.mi; return `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')} /mi`; };
const runLine = r => `${rd(r.mi, 2)} mi${r.sec ? `, ${rd(r.sec / 60)} min, ${pace(r)}` : ''}`;
function vRun() {
  const wk = Array.from({ length: 8 }, (_, i) => { const m = add(monday(today()), (i - 7) * 7); return { m, v: sum(S.runs.filter(r => r.date >= m && r.date < add(m, 7)), r => r.mi) }; }), mx = Math.max(1, ...wk.map(w => w.v)), st = S.strava;
  return `<div class="head"><h1>Run</h1>${A('runAdd', 'Log a run', 'btn go')}</div>
  <p><b class="num" style="font-size:42px;line-height:1">${rd(wk[7].v, 1)}</b> miles this week</p><div class="bars" role="img" aria-label="Miles per week, last 8 weeks">${wk.map(w => `<div>${w.v ? rd(w.v, 1) : ''}<i style="height:${w.v / mx * 72}px"></i>${day(w.m).getMonth() + 1}/${day(w.m).getDate()}</div>`).join('')}</div>
  ${st.refresh ? '<h2>Strava</h2>' : '<h2>Bring in runs from Strava</h2>'}${st.refresh ? `<p>Connected${st.who ? ` as ${esc(st.who)}` : ''}.${st.synced ? ` Last sync ${new Date(st.synced).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}.` : ''}</p>${runMsg ? `<p class="warn">${esc(runMsg)}</p>` : ''}<div class="row" style="margin-top:10px">${A('sync', 'Sync now', 'btn sm')}${A('strava', 'Connection', 'btn sm')}</div>` : `<p class="mut">Free. Upload one run, several at once, or your whole history.</p><p style="margin-top:10px">${A('import', 'Upload runs', 'btn sm')}</p>`}
  <h2>Runs</h2>${[...S.runs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 60).map(r => `<button type="button" class="item" data-a="runView" data-v="${esc(r.id)}"><span class="grow"><b>${esc(r.name)}</b><br><span class="mut">${nice(r.date)}, ${runLine(r)}</span></span></button>`).join('') || '<p class="mut">No runs yet.</p>'}`;
}
const redirect = () => location.origin + location.pathname.replace(/index\.html$/, '');
function stravaSheet(code = '') {
  const s = S.strava;
  if (s.refresh && !code) return sheet(`<p>Your runs sync when you open the app.</p>${fld('Strava API address', 'sb', s.base, 'inputmode="url"')}<p class="mut">Strava is moving to https://www.api-v3.strava.com. Change this if syncing stops in 2027.</p>${A('stravaBase', 'Save address', 'btn wide')}${A('stravaOff', 'Disconnect Strava', 'btn bad wide')}`, 'Strava connection');
  sheet(`<p><b>You need a paid Strava subscription.</b> Since June 2026 Strava requires one for personal API access. Without it, import a file or log runs by hand.</p>
  <ol><li>Open <a href="https://www.strava.com/settings/api" target="_blank" rel="noopener">strava.com/settings/api</a> and create an app.</li><li>For the authorization callback domain, enter <b>${esc(location.hostname)}</b></li><li>For the website, enter <b style="overflow-wrap:anywhere">${esc(redirect())}</b></li><li>Copy the client ID and client secret in here.</li></ol>
  ${fld('Client ID', 'si', s.id, 'inputmode="numeric"')}${fld('Client secret', 'ss', s.secret, 'type="password"')}<p class="mut">Both stay on this phone and go only to Strava.</p>${A('stravaGo', 'Sign in to Strava', 'btn go wide')}
  <details${code ? ' open' : ''}><summary>Strava opened in Safari instead?</summary><p class="mut">Copy the code shown there and paste it here.</p>${fld('Code', 'sc', code, '')}<p style="margin-top:10px">${A('stravaCode', 'Finish connecting', 'btn wide')}</p></details>`, 'Connect Strava');
}
async function token(body) {
  const s = S.strava, r = await fetch(s.base + '/api/v3/oauth/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: s.id, client_secret: s.secret, ...body }) });
  if (!r.ok) throw Error(r.status === 402 || r.status === 403 ? 'Strava refused access. Check that your subscription is active.' : r.status === 429 ? 'Strava is limiting requests. Try again in 15 minutes.' : r.status >= 500 ? 'Strava is having trouble. Try again later.' : 'Strava did not accept the sign-in. Check the client ID and secret, then connect again.');
  const j = await r.json(); Object.assign(s, { access: j.access_token, refresh: j.refresh_token, exp: j.expires_at }); if (j.athlete) s.who = [j.athlete.firstname, j.athlete.lastname].filter(Boolean).join(' '); await save();
}
async function stravaFinish(code) { try { await token({ code, grant_type: 'authorization_code' }); close(); tab = 'run'; render(); await sync(true); } catch (e) { toast(e instanceof TypeError ? 'Could not reach Strava. Check your connection.' : e.message); } }
let syncing = false;
async function sync(loud) {
  const s = S.strava; if (!s.refresh || syncing) return; syncing = true; runMsg = '';
  try {
    if (!s.exp || s.exp * 1000 < Date.now() + 3e5) await token({ grant_type: 'refresh_token', refresh_token: s.refresh });
    const after = Math.floor((s.synced ? s.synced - 14 * 864e5 : Date.now() - 180 * 864e5) / 1000); let n = 0;
    for (let page = 1; page <= 10; page++) {
      const r = await fetch(`${s.base}/api/v3/athlete/activities?after=${after}&per_page=100&page=${page}`, { headers: { Authorization: 'Bearer ' + s.access } });
      if (!r.ok) throw Error(r.status === 402 || r.status === 403 ? 'Strava refused access. Check that your subscription is active.' : r.status === 429 ? 'Strava is limiting requests. Try again in 15 minutes.' : r.status === 401 ? 'Strava needs you to sign in again. Disconnect, then connect, and leave the activity box ticked.' : 'Strava is having trouble. Try again later.');
      const list = await r.json();
      for (const a of list) if (/run/i.test(a.sport_type || a.type || '') && a.distance > 0) n += putRun({ id: 's' + a.id, date: a.start_date_local.slice(0, 10), mi: a.distance / 1609.344, sec: a.moving_time, name: a.name || 'Run', src: 'strava' });
      if (list.length < 100) break;
    }
    s.synced = Date.now(); await save(); if (loud) toast(n ? `${n} new run${n > 1 ? 's' : ''} from Strava.` : 'Up to date with Strava.');
  } catch (e) { runMsg = e instanceof TypeError ? 'Could not reach Strava. Check your connection.' : e.message; if (loud) toast(runMsg); }
  syncing = false; if (loud || tab === 'run' || tab === 'today') if (!$('#sheet').open) render(true);
}
// An uploaded run replaces the same run logged another way (same day, distance within 10%).
function putRun(r) { let i = S.runs.findIndex(x => x.id === r.id); if (i < 0 && r.src !== 'manual') { i = S.runs.findIndex(x => x.src !== r.src && x.date === r.date && Math.abs(x.mi - r.mi) <= r.mi * .1); if (i >= 0 && S.runs[i].src === 'strava') return 0; } if (i < 0) { S.runs.push(r); return 1; } S.runs[i] = r; return 0; }
function csv(t) { const out = []; let r = [], c = '', q = false; for (let i = 0; i < t.length; i++) { const h = t[i]; if (q) { if (h === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += h; } else if (h === '"') q = true; else if (h === ',') { r.push(c); c = ''; } else if (h === '\n') { r.push(c.replace(/\r$/, '')); out.push(r); r = []; c = ''; } else c += h; } if (c || r.length) { r.push(c); out.push(r); } return out; }
function importCsv(t) {
  const [h, ...rows] = csv(t.replace(/^\ufeff/, '')), col = n => h.indexOf(n), id = col('Activity ID'), dt = col('Activity Date'), ty = col('Activity Type'), nm = col('Activity Name'), di = h.lastIndexOf('Distance'), first = h.indexOf('Distance'), mv = col('Moving Time') < 0 ? col('Elapsed Time') : col('Moving Time');
  if (id < 0 || dt < 0 || di < 0) throw Error('That is not the activities.csv file from a Strava export.');
  let n = 0;
  for (const r of rows) { if (!/run/i.test(r[ty] || '')) continue; const d = new Date(r[dt] + ' UTC'), m = num(r[di]) * (di === first ? 1000 : 1); if (isNaN(d) || !(m > 0)) continue; n += putRun({ id: 's' + r[id], date: iso(d), mi: m / 1609.344, sec: num(r[mv]) || 0, name: r[nm] || 'Run', src: 'strava' }); }
  return n;
}
function importGpx(t) {
  const x = new DOMParser().parseFromString(t, 'application/xml'), p = [...x.getElementsByTagName('trkpt')].map(e => [+e.getAttribute('lat') * Math.PI / 180, +e.getAttribute('lon') * Math.PI / 180, e.getElementsByTagName('time')[0]?.textContent]); if (p.length < 2) throw Error('That GPX file has no track in it.');
  let m = 0; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]]; m += 2 * 6371000 * Math.asin(Math.sqrt(Math.sin((b[0] - a[0]) / 2) ** 2 + Math.cos(a[0]) * Math.cos(b[0]) * Math.sin((b[1] - a[1]) / 2) ** 2)); }
  const t0 = new Date(p[0][2]), t1 = new Date(p.at(-1)[2]); return putRun({ id: 'g' + (p[0][2] || uid()), date: isNaN(t0) ? today() : iso(t0), mi: m / 1609.344, sec: isNaN(t1 - t0) ? 0 : (t1 - t0) / 1000, name: x.getElementsByTagName('trk')[0]?.getElementsByTagName('name')[0]?.textContent || 'Run', src: 'gpx' });
}

/* ---------- food ---------- */
const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snacks'];
const totals = d => { const L = S.log[d] || []; return { k: sum(L, e => e.k), p: sum(L, e => e.p), c: sum(L, e => e.c), f: sum(L, e => e.f), s: sum(L, e => e.s), miss: L.some(e => e.s == null) }; };
function vFood() {
  const d = foodDay, L = S.log[d] || [], T = S.targets, t = totals(d), left = T.k - t.k;
  const mac = (n, v, g) => `<div class="mac"><span>${n}</span><div class="bar"><i style="width:${g ? Math.min(100, v / g * 100) : 0}%"></i></div><span class="num">${rd(v)} / ${g} g</span></div>`;
  return `<div class="head">${icon('foodDay', 'l', 'Previous day', { v: -1 })}<h1>${nice(d)}</h1>${icon('foodDay', 'r', 'Next day', { v: 1 })}</div>
  <div class="row sp"><div><span class="kcal">${rd(t.k).toLocaleString()}</span> <span>of ${T.k.toLocaleString()} calories</span></div></div><div class="bar" style="margin:8px 0 14px"><i class="${left < 0 ? 'over' : ''}" style="width:${Math.min(100, t.k / T.k * 100)}%"></i></div>
  ${mac('Protein', t.p, T.p)}${mac('Carbs', t.c, T.c)}${mac('Fat', t.f, T.f)}<div class="mac" style="grid-template-columns:72px minmax(0,1fr)"><span>Sugars</span><span class="num" style="font-size:17px">${rd(t.s)} g${t.miss ? ' or more' : ''}</span></div>${t.miss ? '<p class="mut">Some foods do not list their sugar.</p>' : ''}
  ${MEALS.map((m, mi) => { const E = L.filter(e => e.meal === mi); return `<div class="row sp" style="margin-top:26px;margin-bottom:6px"><h2 style="margin:0">${m}${E.length ? ` <span style="font-weight:500">${rd(sum(E, e => e.k))}</span>` : ''}</h2>${A('foodAdd', 'Add', 'btn sm', { d, m: mi })}</div>${E.map(e => `<button type="button" class="item" data-a="entry" data-v="${e.id}"><span class="grow"><b>${esc(e.n)}</b><br><span class="mut">${esc(e.amt)}, ${rd(e.p)} g protein</span></span><b class="num" style="font-size:20px">${rd(e.k)}</b></button>`).join('')}${E.length > 1 ? `<p style="margin-top:8px">${A('mealSave', 'Save as a meal', 'btn sm', { m: mi })}</p>` : ''}`; }).join('')}`;
}
let F = { d: today(), m: 0, mode: 'mine', q: '', res: null, msg: '' }, food;
const mealNow = () => { const h = new Date().getHours(); return h < 11 ? 0 : h < 16 ? 1 : h < 21 ? 2 : 3; };
const n1 = v => v == null ? null : +v;
function foodRow(f, a, v) { const k = f.base === 100 && f.srv ? f.k * f.srv / 100 : f.k; return `<button type="button" class="item" data-a="${a}" data-v="${esc(v)}"><span class="grow"><b>${esc(f.n)}</b><br><span class="mut">${esc([f.b, f.base === 100 ? (f.srv ? `${rd(f.srv)} g serving` : '100 g') : '1 serving'].filter(Boolean).join(', '))}</span></span><b class="num" style="font-size:20px">${rd(k)}</b></button>`; }
function foodSheet() {
  let h = seg('foodMode', [['mine', 'Saved'], ['find', 'Search'], ['scan', 'Scan'], ['quick', 'Type in']], F.mode);
  if (F.mode === 'mine') h += (S.meals.length ? `<h3>Meals</h3><div>${S.meals.map((m, i) => `<div class="row"><button type="button" class="item" data-a="mealAdd" data-i="${i}"><span class="grow"><b>${esc(m.n)}</b><br><span class="mut">${m.items.length} foods</span></span><b class="num" style="font-size:20px">${rd(sum(m.items, e => e.k))}</b></button>${icon('mealDel', 'x', 'Delete this meal', { i })}</div>`).join('')}</div>` : '') + (S.foods.length ? `<h3>Foods</h3><div>${[...S.foods].sort((a, b) => (b.used || 0) - (a.used || 0)).slice(0, 80).map(f => foodRow(f, 'pickMine', f.id)).join('')}</div>` : '<p class="mut">Foods you add are kept here, so the next time takes one tap.</p>');
  if (F.mode === 'find') h += `<form data-form="find" class="row"><input id="fq" type="search" enterkeyhint="search" aria-label="Food name" placeholder="Greek yogurt" value="${esc(F.q)}"><button class="btn go">Search</button></form><p role="status" class="mut">${esc(F.msg)}</p>${F.res ? `<div>${F.res.map((f, i) => foodRow(f, 'pickRes', i)).join('')}</div><p class="mut">Data from USDA FoodData Central and <a href="https://openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a> (ODbL). Check packaged foods against the label.</p>` : ''}`;
  if (F.mode === 'scan') h += `<video id="cam" playsinline muted></video><p id="cmsg" role="status" class="mut">Starting the camera.</p><label>Or scan from a photo<input type="file" id="cphoto" accept="image/*" capture="environment"></label><form data-form="code" class="row"><input id="cnum" inputmode="numeric" aria-label="Barcode number" placeholder="Barcode number"><button class="btn">Look up</button></form>`;
  if (F.mode === 'quick') h += quickForm();
  sheet(h, `Add to ${MEALS[F.m].toLowerCase()}`); if (F.mode === 'scan') startCam();
}
const quickForm = (c = '') => `${fld('Name', 'qn', '', '')}<p class="mut">Enter the values for one serving.</p><div class="two">${fld('Calories', 'qk')}${fld('Protein, g', 'qp')}${fld('Carbs, g', 'qc')}${fld('Fat, g', 'qf')}${fld('Sugars, g', 'qs')}${fld('Servings eaten', 'qa', 1)}</div><label class="row"><input type="checkbox" id="qsave" checked style="margin:0"> Keep in my saved foods</label>${A('quickAdd', 'Add food', 'btn go wide', { c })}`;
function offFood(p, code) {
  const N = p.nutriments || {}, g = k => n1(num(N[k + '_100g'])), k = g('energy-kcal') ?? (g('energy-kj') ?? g('energy')) / 4.184; const nm = Array.isArray(p.product_name) ? p.product_name[0] : p.product_name;
  if (!nm || !(k >= 0) || (k === 0 && g('energy-kcal') == null)) return null;
  const b = (Array.isArray(p.brands) ? p.brands[0] : (p.brands || '').split(',')[0]) || '';
  return { id: 'o' + (code || p.code), n: nm, b: b.replace(/^\w\w:/, ''), base: 100, k, p: g('proteins') || 0, c: g('carbohydrates') || 0, f: g('fat') || 0, s: g('sugars'), srv: num(p.serving_quantity) || null };
}
function usdaFood(x) {
  const g = (...ids) => { for (const i of ids) { const v = x.foodNutrients?.find(n => n.nutrientId === i)?.value; if (v != null) return v; } return null; }; const p = g(1003) || 0, c = g(1005) || 0, f = g(1004) || 0, k = g(1008, 2047, 2048) ?? p * 4 + c * 4 + f * 9;
  return { id: 'u' + x.fdcId, n: x.description, b: x.brandName || x.brandOwner || '', base: 100, k, p, c, f, s: g(2000, 1063), srv: /^(g|grm|ml|mlt)$/i.test(x.servingSizeUnit || '') ? x.servingSize : null };
}
const getJ = async (u, ms = 12000) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw Object.assign(Error(r.status), { status: r.status }); return await r.json(); } finally { clearTimeout(t); } };
async function findFood(q) {
  F.q = q; F.res = null; F.msg = 'Searching.'; foodSheet(); const u = `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${encodeURIComponent(S.usda || 'DEMO_KEY')}&query=${encodeURIComponent(q)}&pageSize=12&dataType=${encodeURIComponent('Foundation,SR Legacy')}`;
  const [a, b] = await Promise.allSettled([getJ(u), getJ(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&page_size=20&fields=code,product_name,brands,nutriments,serving_quantity`)]);
  if (F.q !== q || F.mode !== 'find' || !$('#sheet').open) return;
  const A1 = a.status === 'fulfilled' ? a.value.foods.map(usdaFood) : [], B1 = b.status === 'fulfilled' ? b.value.hits.map(p => offFood(p)).filter(Boolean) : [];
  F.res = [...A1.slice(0, 6), ...B1, ...A1.slice(6)];
  F.msg = F.res.length ? (a.status === 'rejected' ? (a.reason.status === 429 ? 'Basic foods are missing: you hit the shared USDA limit. Add your own free key in Settings.' : 'Basic foods could not load. Showing packaged foods.') : b.status === 'rejected' ? 'Packaged foods could not load. Showing basic foods.' : '') : a.status === 'rejected' && b.status === 'rejected' ? 'Could not reach the food databases. Check your connection, or type the food in.' : 'No match. Try fewer words, or type it in.'; if (!F.res.length) F.res = null; foodSheet();
}
async function lookup(code) {
  code = code.replace(/\D/g, ''); if (code.length < 8) return toast('Enter all the digits under the barcode.'); stopCam(); const m = $('#cmsg'); if (m) m.textContent = `Looking up ${code}.`;
  const mine = S.foods.find(f => f.code === code || f.id === 'o' + code || f.id === 'o0' + code); if (mine) return amount(mine);
  try { const j = await getJ(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,brands,serving_quantity,nutriments`), f = j.product && offFood(j.product, code); if (!f) throw { status: 404 }; f.code = code; amount(f); }
  catch (e) { if (e.status === 404) sheet(`<p>This barcode has no nutrition data yet. Copy it from the label once and the next scan will find it.</p>${quickForm(code)}`, 'Not in the database'); else if (m?.isConnected) { m.textContent = navigator.onLine === false ? 'You are offline. Type the food in instead.' : 'The lookup failed. Try again, or type the food in.'; } }
}
function amount(f, entry) {
  food = { f, entry }; const g = f.base === 100, u = entry?.u || (g && !f.srv ? 'g' : 's');
  sheet(`<p class="mut">${esc(f.b || '')}</p><div class="two">${fld('Amount', 'am', entry?.a ?? (u === 'g' ? 100 : 1))}${pick('Unit', 'au', g ? [...(f.srv ? [['s', `servings (${rd(f.srv, 1)} g)`]] : []), ['g', 'grams'], ['oz', 'ounces']] : [['s', 'servings']], u)}</div>${pick('Meal', 'ameal', MEALS.map((m, i) => [i, m]), entry?.meal ?? F.m)}<p id="aprev" style="font-weight:600"></p>${A('amountOk', entry ? 'Save changes' : 'Add food', 'btn go wide')}${entry ? A('entryDel', 'Delete', 'btn bad wide') : S.foods.some(x => x.id === f.id) ? A('foodForget', 'Remove from saved foods', 'btn bad wide') : ''}`, f.n); preview();
}
function calc() { const { f } = food, a = num(val('am')), u = val('au'); if (!(a > 0)) return null; const g = u === 'g' ? a : u === 'oz' ? a * 28.35 : f.base === 100 ? a * f.srv : a, m = f.base === 100 ? g / 100 : g; const o = { n: f.n, a, u, meal: +val('ameal'), amt: u === 'g' ? `${a} g` : u === 'oz' ? `${a} oz` : `${a} serving${a === 1 ? '' : 's'}` }; for (const k of 'kpcfs') o[k] = f[k] == null ? null : f[k] * m; o.food = f; return o; }
const preview = () => { const e = calc(), el = $('#aprev'); if (el) el.textContent = e ? `${rd(e.k)} calories, ${rd(e.p)} g protein, ${rd(e.c)} g carbs, ${rd(e.f)} g fat, ${e.s == null ? 'sugar not listed' : rd(e.s) + ' g sugars'}` : 'Enter an amount.'; };
const keepFood = f => { const o = S.foods.find(x => x.id === f.id); if (o) o.used = Date.now(); else S.foods.push({ ...f, used: Date.now() }); };
let cam = null;
async function startCam() {
  const me = cam = {}; const say = t => { const m = $('#cmsg'); if (m) m.textContent = t; };
  try {
    const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } }); if (cam !== me) return st.getTracks().forEach(t => t.stop());
    me.st = st; const v = $('#cam'); v.srcObject = st; await v.play(); say('Hold the barcode flat, filling most of the frame.'); await zx(); const c = document.createElement('canvas');
    while (cam === me) { await new Promise(r => setTimeout(r, 160)); if (cam !== me || !v.videoWidth) continue; const vw = v.videoWidth, vh = v.videoHeight, s = Math.min(1, 1000 / vw); c.width = vw * s; c.height = vh * s; c.getContext('2d', { willReadFrequently: true }).drawImage(v, 0, 0, c.width, c.height); const t = decode(c); if (t && cam === me) { navigator.vibrate?.(60); lookup(t); return; } }
  } catch (e) { if (cam === me) say(e.name === 'NotAllowedError' ? 'Camera access is off. Allow it in your iPhone settings, or use a photo or the number below.' : 'The camera is not available. Use a photo or the number below.'); }
}
function stopCam() { cam?.st?.getTracks().forEach(t => t.stop()); cam = null; }
let zp; const zx = () => zp ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'zxing.js'; s.onload = ok; s.onerror = () => { zp = null; no(Error('zxing')); }; document.head.append(s); });
function decode(c) {
  const Z = window.ZXing, h = new Map([[Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E]], [Z.DecodeHintType.TRY_HARDER, true]]);
  try { const r = new Z.MultiFormatOneDReader(h).decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c))), h); return r.getBarcodeFormat() === Z.BarcodeFormat.UPC_E ? Z.UPCEReader.convertUPCEtoUPCA(r.getText()) : r.getText(); } catch { return null; }
}
async function photo(file) { try { await zx(); const u = URL.createObjectURL(file), i = new Image(); i.src = u; await i.decode(); URL.revokeObjectURL(u); for (const w of [1000, 1800, 600]) { const s = Math.min(1, w / i.width), c = document.createElement('canvas'); c.width = i.width * s; c.height = i.height * s; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); const t = decode(c); if (t) return lookup(t); } toast('No barcode found. Try a closer, sharper photo.'); } catch { toast('That photo could not be read.'); } }

/* ---------- settings ---------- */
const vSet = () => { const T = S.targets; return `<div class="head"><h1>Settings</h1>${A('tab', 'Done', 'btn go', { v: 'today' })}</div>
<h2>Daily targets</h2><p class="mut">Estimated maintenance is ${targets(S.setup).maintain.toLocaleString()} calories. Adjust after 2 to 3 weeks if your average weight is not moving.</p><div class="two" style="margin-top:10px">${fld('Calories', 'tk', T.k, 'inputmode="numeric"')}${fld('Protein, g', 'tp', T.p)}${fld('Carbs, g', 'tc', T.c)}${fld('Fat, g', 'tf', T.f)}</div><div class="row wrap" style="margin-top:12px">${A('targetsSave', 'Save targets')}${A('body', 'Recalculate from my body')}</div>
<h2>Weekly plan</h2><p class="mut">Changing this also re-scores past weeks of your streaks.</p>${[1, 2, 3, 4, 5, 6, 0].map(d => { const w = S.week[d]; return `<button type="button" class="item" data-a="planDay" data-v="${d}"><b style="width:100px">${DAYS[d]}</b><span class="grow mut">${esc([w.climb && CLIMBS[w.climb].name + (w.opt ? ' (optional)' : ''), w.lift && rname(w.lift), w.run && 'Run'].filter(Boolean).join(', ') || 'Rest')}</span></button>`; }).join('')}
<h2>Backup</h2><p class="mut">Deleting the app from your Home Screen deletes your logs. Save a backup to Files or iCloud now and then. It leaves out your Strava sign-in.</p><p style="margin:10px 0">${A('export', 'Save a backup')}</p><label>Restore a backup<input type="file" id="restore" accept=".json,application/json"></label>
<h2>Food search key</h2><p class="mut">The shared USDA key allows only about 50 searches a day. Get a free key of your own at <a href="https://fdc.nal.usda.gov/api-key-signup" target="_blank" rel="noopener">fdc.nal.usda.gov</a>.</p><div class="stack" style="margin-top:10px">${fld('USDA key', 'uk', S.usda, '')}${A('usda', 'Save key')}</div>
<h2>Runs</h2><p class="mut">Automatic Strava sync needs a paid Strava subscription. Uploading runs is free.</p><div class="row wrap" style="margin-top:10px">${A('import', 'Upload runs')}${A('strava', 'Strava sync')}</div>
<p class="mut" style="margin-top:30px">Calorie targets are estimates, and the plan is general training guidance. See a physio about pain that keeps coming back.</p>`; };
async function exportData() {
  const o = clone(S); delete o.strava; delete o.usda; const f = new File([JSON.stringify(o)], `training-board-${today()}.json`, { type: 'application/json' });
  try { if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); } S.backup = today(); await save(); render(true); toast('Backup made.'); } catch (e) { if (e.name !== 'AbortError') toast('The backup did not save. Try again.'); }
}
async function restore(file) {
  let o; try { o = JSON.parse(await file.text()); if (o.v !== 1 || !o.setup || !Array.isArray(o.lifts) || !Array.isArray(o.runs)) throw 0; } catch { return toast('That is not a Training board backup.'); }
  pending = () => { S = { ...fresh(), ...o, strava: S.strava, usda: S.usda }; tab = 'today'; commit('Backup restored.'); };
  if (!S.setup) return pending(); ask('Restore this backup?', `It replaces everything in the app now with ${o.lifts.length} lifts, ${o.climbs?.length || 0} climbs and ${o.runs.length} runs.`, 'Replace my data');
}
let pending;
const ask = (t, p, b) => sheet(`<p>${esc(p)}</p>${A('yes', b, 'btn go wide')}${A('close', 'Cancel', 'btn wide')}`, t);
const confirmDo = (t, p, b, f) => { pending = f; ask(t, p, b); };

/* ---------- actions ---------- */
const drop = (l, id) => { S[l] = S[l].filter(x => x.id !== id); };
const dateFld = d => fld('Date', 'dt', d, `type="date" max="${today()}"`);
const okDate = () => { const d = val('dt'); return /^\d{4}-\d\d-\d\d$/.test(d) && d <= today() ? d : today(); };
const ACTS = {
  tab: e => { tab = e.v; if (tab === 'food') foodDay = today(); render(); }, close, yes: () => pending?.(), timerStop: stopTimer,
  setup() { const p = readBody(); if (!p) return; S.setup = p; S.targets = targets(p); S.start = today(); S.weights = [{ date: today(), w: p.w }]; navigator.storage?.persist?.(); commit(`Your target is ${S.targets.k.toLocaleString()} calories a day.`); scrollTo(0, 0); },
  boardMove: e => { boardEnd = Math.min(0, boardEnd + +e.v); render(true); }, day: e => daySheet(e.v),
  skip: e => { if (S.skips[e.v]) delete S.skips[e.v]; else S.skips[e.v] = 1; commit(S.skips[e.v] ? 'Skipped. Your streaks are safe.' : 'Back on the plan.'); },
  weight: () => sheet(`${fld('Weight, lb', 'wl', S.weights.at(-1)?.w)}${dateFld(today())}${A('weightOk', 'Save weight', 'btn go wide')}`, 'Weigh in'),
  weightOk() { const w = num(val('wl')), d = okDate(); if (!(w > 60 && w < 700)) return toast('Enter your weight in pounds.'); S.weights = [...S.weights.filter(x => x.date !== d), { date: d, w }].sort((a, b) => a.date.localeCompare(b.date)); commit('Weight saved.'); },
  liftStart: e => { if (S.active && S.active.rid !== e.v) toast(`${S.active.name} is still open. Finish or discard it first.`); startLift(e.v); },
  liftLate: e => { if (S.active) { close(); tab = 'lift'; render(); return toast('Finish or discard this workout first.'); } sheet(S.routines.map(r => A('liftLateGo', esc(r.name), 'btn wide', { v: r.id, d: e.d })).join(''), 'Which workout?'); }, liftLateGo: e => startLift(e.v, e.d),
  setDone(e) { const x = S.active.ex[e.i], s = x.sets_[e.j]; s.done = !s.done; if (s.done) { if (s.r === '') s.r = x.lo || ''; if (!num(s.r)) { s.done = false; return toast('Enter the reps first.'); } const n = x.sets_[+e.j + 1]; if (n && n.w === '') n.w = s.w; startTimer(Object.assign([{ t: 'rest', s: x.rest || 90 }])); } save(); render(true); },
  setAdd(e) { const a = S.active.ex[e.i].sets_; a.push({ w: a.at(-1)?.w ?? '', r: '', done: false }); save(); render(true); }, setDel(e) { S.active.ex[e.i].sets_.pop(); save(); render(true); },
  exMenu(e) { const x = S.active.ex[e.i], sw = swapsFor(x.n); sheet(`${A('exPain', x.pain ? 'Clear the pain mark' : 'This hurts', 'btn wide', { i: e.i })}${x.pain ? '<p class="mut">Stop this exercise if the pain is sharp or getting worse. A lighter weight, a shorter range or a swap may feel better.</p>' : ''}${sw.length ? `<h3>Swap for</h3>${sw.map(n => A('exSwap', esc(n), 'btn wide', { i: e.i, v: n })).join('')}` : ''}${exInput()}${A('exSwap', 'Swap for this', 'btn wide', { i: e.i })}${A('exKeep', 'Use this swap in the routine from now on', 'btn wide', { i: e.i })}${A('progress', 'See progress', 'btn wide', { v: x.n })}${A('exDel', 'Remove from this workout', 'btn bad wide', { i: e.i })}`, x.n); },
  exPain(e) { const x = S.active.ex[e.i]; x.pain = !x.pain; save(); render(true); if (x.pain) ACTS.exMenu(e); else close(); },
  exSwap(e) { const n = e.v || val('exn'); if (!n) return toast('Enter an exercise.'); const x = S.active.ex[e.i], done = x.sets_.some(s => s.done), nx = { ...mkEx({ n, sets: x.sets, lo: x.lo, hi: x.hi, rest: x.rest }), from: x.from || x.n }; if (done || x.pain) { x.sets_ = x.sets_.filter(s => s.done); S.active.ex.splice(+e.i + 1, 0, nx); } else S.active.ex[e.i] = nx; commit(`Swapped to ${n}.`); },
  exKeep(e) { const x = S.active.ex[e.i], r = S.routines.find(r => r.id === S.active.rid), i = r?.ex.findIndex(y => y.n === x.from) ?? -1; if (i < 0) return toast('Swap the exercise first, then use this.'); r.ex[i].n = x.n; commit(`${x.n} is now in ${r.name}.`); },
  exDel(e) { S.active.ex.splice(e.i, 1); commit(); }, exAdd: () => sheet(`${exInput()}${A('exAddOk', 'Add exercise', 'btn go wide')}`, 'Add exercise'),
  exAddOk() { const n = val('exn'); if (!n) return toast('Enter an exercise.'); S.active.ex.push(mkEx(x(n, 3, 8, 12, 90))); commit(); },
  liftFinish() { const l = S.active.ex.reduce((t, x) => t + x.sets_.filter(s => !s.done && s.r !== '').length, 0); l ? confirmDo('Finish now?', `${l} set${l > 1 ? 's have' : ' has'} reps but no check mark, and will not be saved.`, 'Finish workout', () => { close(); finishLift(); }) : finishLift(); },
  liftDrop: () => confirmDo(S.active.orig ? 'Discard your changes?' : 'Discard this workout?', S.active.orig ? 'The workout goes back to how it was saved.' : 'The sets you logged in it will be lost.', S.active.orig ? 'Discard changes' : 'Discard workout', () => { if (S.active.orig) S.lifts.push(S.active.orig); S.active = null; stopTimer(); commit(); }),
  liftView(e) { const s = S.lifts.find(s => s.id === e.v); sheet(`<p>${nice(s.date)}${s.min ? `, ${s.min} min` : ''}</p>${s.ex.map(x => `<div class="item"><div class="grow"><b>${esc(x.n)}</b>${x.pain ? ' <span class="warn">hurt</span>' : ''}<br><span class="mut">${esc(setsText(x.sets))}</span></div></div>`).join('')}${A('liftEdit', 'Edit', 'btn wide', { v: s.id })}${A('del', 'Delete workout', 'btn bad wide', { l: 'lifts', v: s.id })}`, s.name); },
  liftEdit(e) { if (S.active) return toast('Finish or discard the open workout first.'); const s = S.lifts.find(s => s.id === e.v), r = S.routines.find(r => r.name === s.name); S.active = { orig: clone(s), rid: r?.id || '', name: s.name, date: s.date, t0: Date.now() - s.min * 6e4, ex: s.ex.map(q => { const y = r?.ex.find(z => z.n === q.n) || {}; return { n: q.n, sets: q.sets.length || 3, lo: y.lo, hi: y.hi, rest: y.rest || 90, pain: q.pain, note: q.note, sets_: q.sets.map(z => ({ ...z, done: true })) }; }) }; drop('lifts', s.id); tab = 'lift'; commit('Change what you need, then press Finish.'); },
  del: e => confirmDo('Delete this for good?', 'It is removed from your log and your board.', 'Delete', () => { drop(e.l, e.v); commit('Deleted.'); }),
  progress: e => progress(e.v),
  routine: e => { editR = clone(S.routines.find(r => r.id === e.v)); routineSheet(); }, routineNew: () => { editR = { id: uid(), name: 'New routine', ex: [] }; routineSheet(); },
  rUp(e) { readR(); const i = +e.i; [editR.ex[i - 1], editR.ex[i]] = [editR.ex[i], editR.ex[i - 1]]; routineSheet(); }, rDel(e) { readR(); editR.ex.splice(e.i, 1); routineSheet(); }, rAdd() { const n = val('exn'); if (!n) return toast('Enter an exercise.'); readR(); editR.ex.push(x(n, 3, 8, 12, 90)); routineSheet(); },
  rSave() { readR(); const i = S.routines.findIndex(r => r.id === editR.id); i < 0 ? S.routines.push(editR) : S.routines[i] = editR; commit('Routine saved.'); },
  rKill: () => confirmDo(`Delete ${editR.name}?`, 'It also comes off your weekly plan. Past workouts stay.', 'Delete routine', () => { drop('routines', editR.id); for (const w of Object.values(S.week)) if (w.lift === editR.id) delete w.lift; commit('Routine deleted.'); }),
  climbStart: e => { if (S.cActive && S.cActive.plan !== e.v) toast(`${CLIMBS[S.cActive.plan].name} is still open. Finish or discard it first.`); startClimb(e.v); },
  climbLate: e => { if (S.cActive) { close(); tab = 'climb'; render(); return toast('Finish or discard this session first.'); } sheet(Object.entries(CLIMBS).map(([k, c]) => A('climbLateGo', c.name, 'btn wide', { v: k, d: e.d })).join(''), 'Which session?'); }, climbLateGo: e => startClimb(e.v, e.d),
  prob(e) { S.cActive.probs.push({ g: +val('pg'), sty: val('ps'), res: e.v }); save(); render(true); }, probDel(e) { S.cActive.probs.splice(e.i, 1); save(); render(true); },
  hangTimer() { const h = hang(), n = hangSets(), a = [{ t: 'get ready', s: 8 }]; for (let i = 1; i <= n; i++) { a.push({ t: `hang ${i} of ${n}`, s: h.on, f: 1040 }); if (i < n) a.push({ t: 'rest', s: h.off, f: 520 }); } a.done = () => { if (!S.cActive) return; S.cActive.hangs = true; const i = CLIMBS[S.cActive.plan].steps.findIndex(s => s[0] === 'Finger hangs'); if (i >= 0) S.cActive.steps[i] = true; save(); if (tab === 'climb') render(true); }; startTimer(a); },
  climbFinish() { const a = S.cActive, i = CLIMBS[a.plan].steps.findIndex(s => s[0] === 'Finger hangs'); if (!a.probs.length && !Object.values(a.steps).some(Boolean)) return toast('Tick a step or log a problem first.'); S.climbs.push({ id: uid(), date: a.date, plan: a.plan, probs: a.probs, hangs: a.hangs || !!a.steps[i] }); S.cActive = null; stopTimer(); tab = 'today'; boardEnd = 0; save(); render(); toast('Climb saved. Hold added to your board.'); },
  climbDrop: () => confirmDo('Discard this session?', 'The problems you logged in it will be lost.', 'Discard session', () => { S.cActive = null; stopTimer(); commit(); }),
  climbView(e) { const s = S.climbs.find(s => s.id === e.v); sheet(`<p>${nice(s.date)}, ${climbLine(s)}</p>${s.probs.map(p => `<div class="item"><b style="width:38px">V${p.g}</b><span>${RES[p.res]}, ${esc(p.sty.toLowerCase())}</span></div>`).join('')}${A('del', 'Delete session', 'btn bad wide', { l: 'climbs', v: s.id })}`, CLIMBS[s.plan]?.name || 'Climb'); },
  runAdd: e => ACTS.runView({ d: e.d || today() }),
  runView(e) { const r = S.runs.find(r => r.id === e.v) || { date: e.d, name: 'Easy run' }, s = r.sec || 0; sheet(r.src === 'strava' ? `<p>${nice(r.date)}</p><p style="font-size:20px">${runLine(r)}</p>${/^s\d+$/.test(r.id) ? `<p><a href="https://www.strava.com/activities/${r.id.slice(1)}" target="_blank" rel="noopener">View on Strava</a></p>` : ''}${S.strava.refresh ? '' : A('del', 'Delete run', 'btn bad wide', { l: 'runs', v: r.id })}` : `${fld('Name', 'rnm', r.name, '')}<div class="two">${fld('Miles', 'rmi', r.mi ? rd(r.mi, 2) : '')}<div class="two">${fld('Minutes', 'rmn', s ? Math.floor(Math.round(s) / 60) : '', 'inputmode="numeric"')}${fld('Seconds', 'rsc', s ? Math.round(s) % 60 : '', 'inputmode="numeric"')}</div></div><p id="rpace" style="font-weight:600"></p>${dateFld(r.date)}${A('runOk', 'Save run', 'btn go wide', { v: r.id || '' })}${r.id ? A('del', 'Delete run', 'btn bad wide', { l: 'runs', v: r.id }) : ''}`, r.src === 'strava' ? r.name : r.id ? 'Edit run' : 'Log a run'); },
  runOk(e) { const mi = num(val('rmi')); if (!(mi > 0)) return toast('Enter the distance in miles.'); putRun({ id: e.v || uid(), date: okDate(), mi, sec: (num(val('rmn')) || 0) * 60 + (num(val('rsc')) || 0), name: val('rnm') || 'Run', src: 'manual' }); commit('Run saved.'); },
  import: () => sheet(`<label>Choose files<input type="file" id="imp" multiple></label><p class="mut">Takes .gpx files and activities.csv. Uploading a run twice, or one you already typed in, does not count it twice. Treadmill runs have no GPX, so type those in.</p>
  <h3>One run</h3><ol><li>Open strava.com in a browser and sign in.</li><li>Open the run, press the three dots, then Export GPX.</li><li>Choose that file here.</li></ol>
  <h3>Your whole history</h3><ol><li>On strava.com open Settings, My Account.</li><li>Under Download or Delete Your Account press Get Started, then request the <b>download</b>. Do not press the delete button on that page.</li><li>Strava emails you a link to a zip, often within a few hours. Save it to Files and tap it to unzip.</li><li>Choose <b>activities.csv</b> here.</li></ol>`, 'Upload runs'),
  strava: () => stravaSheet(), sync: () => sync(true),
  stravaGo() { const s = S.strava; s.id = val('si'); s.secret = val('ss'); if (!/^\d+$/.test(s.id) || !s.secret) return toast('Enter the client ID and client secret.'); s.state = uid(); save().then(() => setTimeout(() => { location.href = `https://www.strava.com/oauth/authorize?${new URLSearchParams({ client_id: s.id, redirect_uri: redirect(), response_type: 'code', scope: 'activity:read_all', approval_prompt: 'auto', state: s.state })}`; }, 150)); },
  stravaCode() { const c = val('sc').replace(/^.*[?&]code=([^&]+).*$/, '$1'); S.strava.id = val('si') || S.strava.id; S.strava.secret = val('ss') || S.strava.secret; if (!c) return toast('Paste the code first.'); stravaFinish(c); },
  stravaBase() { const b = val('sb').replace(/\/+$/, ''); if (!/^https:\/\/([\w-]+\.)*strava\.com$/.test(b)) return toast('Enter an https address that ends in strava.com.'); S.strava.base = b; commit('Address saved.'); },
  stravaOff: () => confirmDo('Disconnect Strava?', 'Runs you already synced stay in the app. To remove its access as well, open My Apps in your Strava settings.', 'Disconnect', () => { const { id, secret, base } = S.strava; S.strava = { id, secret, base }; commit('Strava disconnected.'); }),
  copyCode: e => navigator.clipboard.writeText(e.v).then(() => toast('Code copied.'), () => toast('Press and hold the code to copy it.')),
  foodDay: e => { foodDay = add(foodDay, +e.v); render(true); }, foodAdd: e => { F = { d: e.d, m: e.m == null ? mealNow() : +e.m, mode: S.foods.length ? 'mine' : 'find', q: '', res: null, msg: '' }; foodSheet(); }, foodMode: e => { F.mode = e.v; foodSheet(); },
  pickMine: e => amount(S.foods.find(f => f.id === e.v)), pickRes: e => amount(F.res[e.v]),
  amountOk() { const o = calc(); if (!o) return toast('Enter an amount.'); const en = food.entry; if (en) Object.assign(en, o); else { (S.log[F.d] ||= []).push({ id: uid(), ...o }); keepFood(food.f); } commit(en ? 'Changes saved.' : `${o.n} added.`); },
  entry(e) { const en = S.log[foodDay].find(x => x.id === e.v); amount(en.food, en); }, entryDel() { S.log[foodDay] = S.log[foodDay].filter(x => x !== food.entry); commit('Deleted.'); }, foodForget() { drop('foods', food.f.id); save(); foodSheet(); },
  quickAdd(e) { const k = num(val('qk')), a = num(val('qa')) || 1; if (k == null || k < 0) return toast('Enter the calories.'); const f = { id: 'q' + uid(), n: val('qn') || 'Quick add', b: '', base: 1, k, p: num(val('qp')) || 0, c: num(val('qc')) || 0, f: num(val('qf')) || 0, s: num(val('qs')) }; if (e.c) f.code = e.c; const o = { id: uid(), n: f.n, a, u: 's', meal: F.m, amt: `${a} serving${a === 1 ? '' : 's'}`, food: f }; for (const q of 'kpcfs') o[q] = f[q] == null ? null : f[q] * a; (S.log[F.d] ||= []).push(o); if ($('#qsave').checked) keepFood(f); commit(`${f.n} added.`); },
  mealSave: e => sheet(`${fld('Meal name', 'mn', 'Usual ' + MEALS[e.m].toLowerCase(), '')}${A('mealOk', 'Save meal', 'btn go wide', { m: e.m })}`, 'Save as a meal'), mealOk(e) { S.meals.push({ n: val('mn') || 'Meal', items: clone(S.log[foodDay].filter(x => x.meal === +e.m)) }); commit('Meal saved.'); },
  mealAdd(e) { const m = S.meals[e.i]; (S.log[F.d] ||= []).push(...clone(m.items).map(x => ({ ...x, id: uid(), meal: F.m }))); commit(`${m.n} added.`); }, mealDel(e) { const m = S.meals[e.i]; confirmDo(`Delete ${m.n}?`, 'Days you already logged it on stay the same.', 'Delete meal', () => { S.meals.splice(e.i, 1); save(); foodSheet(); }); },
  targetsSave() { const t = { k: num(val('tk')), p: num(val('tp')), c: num(val('tc')), f: num(val('tf')) }; if (!(t.k >= 1200) || [t.p, t.c, t.f].some(v => v == null || v < 0)) return toast('Enter at least 1,200 calories and a number for each macro.'); S.targets = t; commit('Targets saved.'); },
  body: () => sheet(`${bodyForm({ ...S.setup, w: rd(avgWeight(today()) || S.setup.w, 1) })}${A('bodyOk', 'Update targets', 'btn go wide')}`, 'Recalculate targets'), bodyOk() { const p = readBody(); if (!p) return; S.setup = p; S.targets = targets(p); commit(`New target: ${S.targets.k.toLocaleString()} calories.`); },
  planDay(e) { const w = S.week[e.v]; sheet(`${pick('Lift', 'pl', [['', 'None'], ...S.routines.map(r => [r.id, r.name])], w.lift || '')}${pick('Climb', 'pc', [['', 'None'], ...Object.entries(CLIMBS).map(([k, c]) => [k, c.name])], w.climb || '')}<label class="row"><input type="checkbox" id="po" style="margin:0"${w.opt ? ' checked' : ''}> The climb is optional</label><label class="row"><input type="checkbox" id="pr" style="margin:0"${w.run ? ' checked' : ''}> Run</label>${A('planOk', 'Save day', 'btn go wide', { v: e.v })}`, DAYS[e.v]); },
  planOk(e) { const o = {}; if (val('pl')) o.lift = val('pl'); if (val('pc')) { o.climb = val('pc'); if ($('#po').checked) o.opt = true; } if ($('#pr').checked) o.run = true; S.week[e.v] = o; commit('Plan updated.'); },
  usda() { S.usda = val('uk'); commit('Key saved.'); }, export: exportData,
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) ACTS[b.dataset.a]?.({ ...b.dataset }); });
document.addEventListener('input', e => { const t = e.target, d = t.dataset; if (d.f) { S.active.ex[d.i].sets_[d.j][d.f] = t.value; save(); } else if (d.rf) editR.ex[d.i][d.rf] = num(t.value) || 0; else if (t.id === 'am') preview(); else if (/^r(mi|mn|sc)$/.test(t.id)) { const q = { mi: num(val('rmi')), sec: (num(val('rmn')) || 0) * 60 + (num(val('rsc')) || 0) }; $('#rpace').textContent = q.mi > 0 && q.sec ? pace(q) : ''; } });
document.addEventListener('change', async e => {
  const t = e.target, file = t.files?.[0]; if (t.dataset.step) { S.cActive.steps[t.dataset.step] = t.checked; save(); } if (t.id === 'au') preview(); if (!file) return;
  if (t.id === 'restore') restore(file); if (t.id === 'cphoto') photo(file);
  if (t.id === 'imp') { let n = 0, bad = []; for (const f of t.files) try { const x = await f.text(); n += /<gpx/i.test(x.slice(0, 2000)) ? importGpx(x) : importCsv(x); } catch { bad.push(f.name); } const m = n ? `${n} run${n > 1 ? 's' : ''} added.` : 'No new runs.'; if (bad.length) { save(); render(true); toast(`${m} Could not read ${bad.join(', ')}. Use .gpx files or activities.csv.`); } else commit(m); }
});
document.addEventListener('submit', e => { e.preventDefault(); const f = e.target.dataset.form; document.activeElement?.blur(); if (f === 'find' && val('fq')) findFood(val('fq')); if (f === 'code') lookup(val('cnum')); });

/* ---------- start ---------- */
let seen = today();
document.addEventListener('visibilitychange', () => { if (document.hidden) return stopCam(); if (seen !== today()) { seen = today(); foodDay = today(); if (!$('#sheet').open) render(true); } if (Date.now() - (S.strava.synced || 0) > 18e5) sync(); });
(async () => {
  try { const o = await load(); if (o) S = { ...fresh(), ...o }; } catch { toast('This browser is blocking storage, so nothing will be saved.'); }
  const q = new URLSearchParams(location.search), code = q.get('code'), err = q.get('error'); if (code || err) history.replaceState(null, '', redirect());
  render();
  if (code) {
    if (S.strava.state && S.strava.state === q.get('state')) { delete S.strava.state; stravaFinish(code); }
    else if (!S.setup || !S.strava.id) sheet(`<p>Copy this code. Then open Training board from your Home Screen, go to Run, Connect Strava, and paste it under “Strava opened in Safari instead?”.</p><p style="overflow-wrap:anywhere;font-weight:700">${esc(code)}</p>${A('copyCode', 'Copy code', 'btn go wide', { v: code })}`, 'Almost connected');
    else toast('That Strava sign-in did not start in this app. Connect again from the Run tab.');
  } else if (err) toast('Strava access was not allowed, so nothing was connected.'); else sync();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
