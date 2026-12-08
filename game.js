// Скидочный рейд — a risograph supermarket flyer. You hold the price gun: punch the right price
// and the item drops into your cart; miss and the reseller bot grabs it.
import { makeTask, TOPIC_IDS, GOODS, goodName } from './gen.js';

const GAME = 'sale-raid';
const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem(GAME + ':' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(GAME + ':' + k, JSON.stringify(v)); } catch (e) {} },
};
const LEVELS = ['easy', 'medium', 'hard'];
const ITEMS = 10;
const BOT_TIME = [260, 200, 160]; // seconds for the bot to walk the whole aisle: generous, pausable, optional
const INK = { pink: '#ff3d8b', blue: '#2c4fa3', yel: '#ffd21f', ink: '#1c1c1c', paper: '#f3efe4' };

const TXT = {
  ru: {
    title: 'Скидочный рейд', issue: 'Листовка недели\nцены действительны, пока считаешь', lead: 'Перекупщик Вася тоже вышел за скидками. Посчитай цену, пробей её ценником-пистолетом — и товар твой. Ошибёшься — Вася заберёт.',
    topics: 'Акции', level: 'Скидки', go: 'В рейд!', botOn: 'Вася: идёт', botOff: 'Вася: дома', lang: 'English', soundOn: 'Звук: вкл', soundOff: 'Звук: выкл',
    names: { pct: 'Проценты', add: 'Сложение', sub: 'Вычитание', mul: 'Умножение', div: 'Деление', mix: 'Вперемешку', frac: 'Дроби', eq: 'Уравнения' },
    sub: { pct: 'скидки и наценки', add: 'итог чека', sub: 'сдача', mul: 'несколько штук', div: 'цена одной', mix: 'всё сразу', frac: 'доля цены', eq: 'найди цену x' },
    lv: [['Мелкие', 'легко'], ['Хорошие', 'средне'], ['Безумные', 'сложно']],
    coll: 'Коллекция покупок', collTxt: (n) => `Собрано ${n} из ${GOODS.length}. Новые товары попадают сюда, когда ты их выкупаешь.`,
    best: (s, p) => `Рекорд на этой акции: ${s} из 3 звёзд, ${p} баллов.`,
    item: (i) => `Товар ${i}/${ITEMS}`, pts: 'Баллы', streak: n => n >= 3 ? `Чёрная пятница ×2` : `Серия ${n}`, fire: 'Пробить', pause: 'Пауза', paused: 'Касса на перерыве', resume: 'Дальше', menu: 'Листовка',
    wrong: 'Вася забрал. Как надо:', aisle: ['вход', 'касса'], you: 'ты', bot: 'Вася',
    endT: s => ['Вася сегодня богаче', 'Неплохой улов', 'Отличный рейд', 'Король скидок'][s], again: 'Ещё рейд',
    eStat: ['Верно', 'Баллы', 'Рекорд'], beat: 'Ты у кассы раньше Васи!', late: 'Вася дошёл до кассы первым — в следующий раз быстрее.', noBot: '',
    formula: 'Пример:',
  },
  en: {
    title: 'Sale Raid', issue: "This week's flyer\nprices valid while you count", lead: 'Vasya the reseller is hunting the same deals. Work out the price, punch it with the price gun and the item is yours. Get it wrong and Vasya grabs it.',
    topics: 'Deals', level: 'Discounts', go: 'Raid!', botOn: 'Vasya: shopping', botOff: 'Vasya: at home', lang: 'Русский', soundOn: 'Sound: on', soundOff: 'Sound: off',
    names: { pct: 'Percentages', add: 'Addition', sub: 'Subtraction', mul: 'Multiplication', div: 'Division', mix: 'Mixed', frac: 'Fractions', eq: 'Equations' },
    sub: { pct: 'sales and mark-ups', add: 'basket total', sub: 'change', mul: 'buying several', div: 'price of one', mix: 'a bit of all', frac: 'part of a price', eq: 'find price x' },
    lv: [['Small', 'easy'], ['Good', 'medium'], ['Crazy', 'hard']],
    coll: 'Shopping collection', collTxt: (n) => `${n} of ${GOODS.length} collected. New goods land here when you buy them.`,
    best: (s, p) => `Best on this deal: ${s} of 3 stars, ${p} points.`,
    item: (i) => `Item ${i}/${ITEMS}`, pts: 'Points', streak: n => n >= 3 ? `Black Friday ×2` : `Streak ${n}`, fire: 'Punch it', pause: 'Pause', paused: 'Till on a break', resume: 'Go on', menu: 'Flyer',
    wrong: 'Vasya grabbed it. Here is how:', aisle: ['in', 'till'], you: 'you', bot: 'Vasya',
    endT: s => ['Vasya got richer today', 'Decent haul', 'Great raid', 'Bargain king'][s], again: 'Raid again',
    eStat: ['Right', 'Points', 'Best'], beat: 'You beat Vasya to the till!', late: 'Vasya reached the till first — be quicker next time.', noBot: '',
    formula: 'Sum:',
  },
};

const qs = new URLSearchParams(location.search);
let lang = ['ru', 'en'].includes(qs.get('lang')) ? qs.get('lang') : store.get('lang', 'ru');
let topic = store.get('topic', 'pct'); if (!TOPIC_IDS.includes(topic)) topic = 'pct';
let level = store.get('level', 'easy'); if (!LEVELS.includes(level)) level = 'easy';
if (TOPIC_IDS.includes(qs.get('topic'))) topic = qs.get('topic');
if (LEVELS.includes(qs.get('level'))) level = qs.get('level');
const autostart = TOPIC_IDS.includes(qs.get('topic')) || LEVELS.includes(qs.get('level'));
let soundOn = store.get('sound', false), botOn = store.get('bot', true);
const T = () => TXT[lang];
const key = () => topic + '-' + level;
const CUR = () => lang === 'ru' ? '₽' : '$';

// ---------- sound ----------
let ac = null;
function tone(f, t0, dur, type = 'square', vol = .07, f2) {
  if (!soundOn) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + t0;
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + .05);
  } catch (e) {}
}
const sfx = {
  key: () => tone(900, 0, .03, 'square', .04),
  chaching: () => { tone(1320, 0, .08, 'square', .06); tone(1760, .08, .25, 'triangle', .08); },
  stamp: () => tone(90, 0, .12, 'sine', .3, 50),
  buzz: () => tone(140, 0, .35, 'sawtooth', .06, 110),
  win: () => [660, 880, 990, 1320].forEach((f, i) => tone(f, i * .1, .2, 'triangle', .08)),
};

// ---------- canvas: screen-space layout ----------
const cv = $('cv'); let ctx = cv.getContext('2d');
let dpr = 1, W = 0, H = 0, lowQ = false, halftone = null;
const stage = { x: 0, y: 0, k: 1 };
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, lowQ ? 1 : 2);
  W = innerWidth; H = innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  layoutStage();
}
function layoutStage() {
  const gun = $('gun').getBoundingClientRect(), story = $('story').getBoundingClientRect();
  const right = gun.width ? gun.left - 20 : W * .6, top = 134, bottom = story.height ? story.top - 10 : H * .65;
  stage.k = Math.max(.35, Math.min((right - 20) / 720, (bottom - top) / 400));
  stage.x = 20 + (right - 20 - 720 * stage.k) / 2; stage.y = top + (bottom - top - 400 * stage.k) / 2;
}
function makeHalftone() {
  const c = document.createElement('canvas'); c.width = c.height = 8; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.beginPath(); g.arc(2, 2, 1.4, 0, 7); g.arc(6, 6, 1.4, 0, 7); g.fill();
  halftone = ctx.createPattern(c, 'repeat');
}

// riso overprint helper: draw a path twice with misregistration, multiply blend
function riso(path, col, off = [3, 2], col2 = null) {
  // misregistered second drum peeks out from under the main ink (plain multiply turned overlaps near-black)
  if (col2) { ctx.save(); ctx.translate(off[0], off[1]); ctx.fillStyle = col2; path(); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = col; path(); ctx.fill();
}
function shade(path) { ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = .35; ctx.fillStyle = halftone; path(); ctx.fill(); ctx.restore(); }
const P2 = (fn) => () => { ctx.beginPath(); fn(); };
// goods drawn around (0,0) = bottom centre, ~200 tall
function drawGood(kind, gray = false) {
  const A = gray ? '#d8d3c6' : INK.blue, B = gray ? '#e6e1d4' : INK.pink, C = gray ? '#ece7da' : INK.yel;
  const r = (x, y, w, h) => ctx.rect(x, y, w, h);
  switch (kind) {
    case 'milk': riso(P2(() => { r(-55, -170, 110, 170); }), '#fff', [0, 0]); riso(P2(() => { r(-55, -170, 110, 170); }), C, [4, 3], gray ? null : B);
      riso(P2(() => { ctx.moveTo(-55, -170); ctx.lineTo(0, -215); ctx.lineTo(55, -170); }), A); riso(P2(() => { r(-55, -110, 110, 46); }), A); break;
    case 'cheese': riso(P2(() => { ctx.moveTo(-90, 0); ctx.lineTo(90, 0); ctx.lineTo(90, -90); ctx.lineTo(-90, -40); ctx.closePath(); }), C, [4, 3], B);
      riso(P2(() => { for (const [x, y, s] of [[-40, -20, 11], [20, -40, 15], [60, -18, 9], [-5, -10, 6]]) { ctx.moveTo(x + s, y); ctx.arc(x, y, s, 0, 7); } }), A); break;
    case 'bread': riso(P2(() => { ctx.ellipse(0, -55, 100, 55, 0, Math.PI, 0); ctx.lineTo(100, 0); ctx.lineTo(-100, 0); ctx.closePath(); }), C, [4, 3], B);
      riso(P2(() => { for (const x of [-50, 0, 50]) { ctx.moveTo(x - 14, -70); ctx.lineTo(x + 14, -96); ctx.lineTo(x + 20, -90); ctx.lineTo(x - 8, -64); } }), A); shade(P2(() => r(-100, -30, 200, 30))); break;
    case 'cereal': riso(P2(() => r(-65, -210, 130, 210)), B, [4, 3], A); riso(P2(() => { ctx.ellipse(0, -70, 42, 26, 0, 0, Math.PI); }), '#fff'); riso(P2(() => { for (let i = 0; i < 6; i++) { ctx.moveTo(-25 + i * 10 + 6, -74); ctx.arc(-25 + i * 10, -74, 6, 0, 7); } }), C);
      riso(P2(() => r(-50, -190, 100, 34)), C); break;
    case 'juice': riso(P2(() => { r(-42, -150, 84, 150); r(-18, -190, 36, 40); }), C, [4, 3], B); riso(P2(() => r(-22, -206, 44, 18)), A);
      riso(P2(() => { ctx.arc(0, -80, 30, 0, 7); }), B); shade(P2(() => r(16, -150, 26, 150))); break;
    case 'can': riso(P2(() => { r(-50, -140, 100, 140); }), A, [4, 3], B); riso(P2(() => { ctx.ellipse(0, -140, 50, 14, 0, 0, 7); }), '#fff');
      riso(P2(() => r(-50, -105, 100, 50)), C); riso(P2(() => { for (const x of [-25, 0, 25]) { ctx.moveTo(x + 9, -80); ctx.ellipse(x, -80, 9, 13, 0, 0, 7); } }), B); break;
    case 'eggs': riso(P2(() => r(-100, -50, 200, 50)), A, [4, 3], B); riso(P2(() => { for (const x of [-66, 0, 66]) { ctx.moveTo(x + 30, -50); ctx.ellipse(x, -50, 30, 40, 0, Math.PI, 0); } }), '#fff'); shade(P2(() => r(-100, -50, 200, 50))); break;
    case 'banana': for (let i = 0; i < 3; i++) riso(P2(() => { const o = i * 18 - 18; ctx.moveTo(-90, -40 + o); ctx.quadraticCurveTo(0, 40 + o, 90, -60 + o); ctx.quadraticCurveTo(0, 10 + o, -90, -40 + o); }), C, [3, 3], B);
      riso(P2(() => r(78, -84, 14, 30)), A); break;
    case 'choco': riso(P2(() => r(-95, -110, 190, 110)), B, [4, 3], A); riso(P2(() => { for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) r(-85 + i * 44, -100 + j * 46, 38, 40); }), A); riso(P2(() => r(-95, -110, 70, 110)), C); break;
    case 'yogurt': riso(P2(() => { ctx.moveTo(-55, -130); ctx.lineTo(55, -130); ctx.lineTo(40, 0); ctx.lineTo(-40, 0); ctx.closePath(); }), '#fff', [0, 0]);
      riso(P2(() => { ctx.moveTo(-55, -130); ctx.lineTo(55, -130); ctx.lineTo(40, 0); ctx.lineTo(-40, 0); ctx.closePath(); }), B, [4, 3], gray ? null : A); riso(P2(() => r(-62, -142, 124, 16)), C); riso(P2(() => { ctx.arc(0, -66, 22, 0, 7); }), C); break;
    case 'melon': riso(P2(() => { ctx.arc(0, -10, 95, Math.PI, 0); ctx.closePath(); }), A, [4, 3]); riso(P2(() => { ctx.arc(0, -10, 80, Math.PI, 0); ctx.closePath(); }), B);
      riso(P2(() => { for (const [x, y] of [[-40, -40], [0, -60], [40, -40], [-20, -30], [20, -30]]) { ctx.moveTo(x + 5, y); ctx.ellipse(x, y, 4, 7, 0, 0, 7); } }), INK.ink); break;
    case 'tea': riso(P2(() => r(-80, -120, 160, 120)), A, [4, 3], B); riso(P2(() => { ctx.arc(-20, -60, 28, 0, 7); }), C); riso(P2(() => { r(40, -150, 3, 60); r(30, -95, 24, 20); }), INK.ink); break;
  }
}

// ---------- state ----------
let phase = 'menu', paused = false, round = null, task = null, entry = '';
let clock = 0, last = 0, shake = 0, hitstop = 0, waitT = 0;
const anim = { slide: 0, stamp: 0, fly: 0, ok: false };
const P = []; for (let i = 0; i < 140; i++) P.push({ on: false });
function emit(n, x, y, cols, sp = 260, up = 120, s = 7, life = 1) {
  for (const p of P) { if (n <= 0) break; if (p.on) continue; n--; const a = Math.random() * 6.283, v = Math.random() * sp;
    Object.assign(p, { on: true, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, life: 0, max: life * (.5 + Math.random() * .6), c: cols[(Math.random() * cols.length) | 0], s: s * (.5 + Math.random()) }); }
}

function newRound() {
  round = { d: LEVELS.indexOf(level), i: 0, correct: 0, pts: 0, streak: 0, best: 0, botT: 0, botBonus: 0, botDone: false, youDone: false, collected: [], recent: [] };
  ['menu', 'end', 'pause'].forEach(id => $(id).hidden = true);
  ['top', 'story', 'gun'].forEach(id => $(id).hidden = false);
  $('receipt').innerHTML = ''; $('receipt').dataset.h = lang === 'ru' ? 'ЧЕК' : 'RECEIPT'; paused = false;
  drawPad(); layoutStage(); nextItem();
}
function nextItem() {
  // avoid the same product twice in a short run (random pick from 12 repeats a lot)
  for (let n = 0; n < 8; n++) { task = makeTask(topic, round.d, lang); if (!round.recent.includes(task.good)) break; }
  round.recent.push(task.good); if (round.recent.length > 4) round.recent.shift();
  entry = ''; drawEntry();
  anim.slide = 0; anim.stamp = 0; anim.fly = 0; anim.ok = false;
  const t = T();
  $('sK').textContent = goodName(task.good, lang) + (task.old != null ? ` · ${task.old} ${CUR()}` : '');
  $('sL').textContent = task.lines.join(' ');
  $('sF').textContent = round.d === 0 && task.topic !== 'add' && task.topic !== 'sub' ? `${t.formula} ${task.q}` : '';
  $('why').hidden = true; $('screen').classList.remove('bad');
  phase = 'input'; hud(); layoutStage();
}
function hud() {
  const t = T();
  $('gLogo').textContent = t.title; $('cItem').innerHTML = t.item(Math.min(ITEMS, round.i + 1));
  $('cSaved').innerHTML = `${t.pts}: <b>${round.pts}</b>`;
  const s = $('streak'); s.hidden = round.streak < 2; s.textContent = t.streak(round.streak);
}
function drawEntry() { $('val').textContent = entry || '0'; $('val').style.opacity = entry ? 1 : .35; $('cur').textContent = CUR(); }
function drawPad() {
  const keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '⌫', '0', 'C'];
  $('pad').innerHTML = keys.map(k => `<button class="key" data-k="${k}">${k}</button>`).join('') + `<button class="key fire" data-k="ok">${T().fire}</button>`;
  $('pad').querySelectorAll('[data-k]').forEach(b => b.onpointerdown = e => { e.preventDefault(); press(b.dataset.k); });
}
function press(k) {
  if (paused) return;
  if (phase === 'wait') { if (k === 'ok') advance(); return; }
  if (phase !== 'input') return;
  if (k === 'ok') return fire();
  if (k === '⌫') entry = entry.slice(0, -1); else if (k === 'C') entry = ''; else if (entry.length < 5) entry = (entry === '0' ? '' : entry) + k;
  sfx.key(); drawEntry();
}
function fire() {
  if (!entry) { $('screen').classList.remove('bad'); void $('screen').offsetWidth; $('screen').classList.add('bad'); return; }
  const v = +entry, ok = v === task.ans, t = T();
  anim.ok = ok; anim.stamp = .001; phase = 'stamp';
  const name = goodName(task.good, lang);
  const line = document.createElement('div');
  line.innerHTML = `<span>${name}</span><span></span><span>${ok ? v : task.ans} ${CUR()}</span>`;
  if (!ok) line.className = 'x';
  $('receipt').appendChild(line); while ($('receipt').children.length > 12) $('receipt').firstChild.remove();
  if (ok) {
    round.correct++; round.streak++; round.best = Math.max(round.best, round.streak);
    round.pts += 10 * (round.d + 1) * (round.streak >= 3 ? 2 : 1);
    if (!store.get('coll', []).includes(task.good) && !round.collected.includes(task.good)) round.collected.push(task.good);
    hitstop = .08; shake = 10; sfx.stamp(); sfx.chaching();
  } else {
    round.streak = 0; round.botBonus += 1 / ITEMS; shake = 7; sfx.buzz();
    $('screen').classList.remove('bad'); void $('screen').offsetWidth; $('screen').classList.add('bad');
    $('why').hidden = false; $('why').textContent = `${t.wrong} ${task.why}`;
  }
  hud();
}
function advance() {
  if (phase !== 'wait') return;
  round.i++;
  if (round.i >= ITEMS) return finish();
  nextItem();
}
function finish() {
  phase = 'end'; const t = T();
  const c = round.correct, stars = c >= 9 ? 3 : c >= 7 ? 2 : c >= 4 ? 1 : 0;
  const bs = store.get('stars', {}), bp = store.get('pts', {}); const prevS = bs[key()] || 0, prevP = bp[key()] || 0;
  if (stars > prevS) { bs[key()] = stars; store.set('stars', bs); }
  if (round.pts > prevP) { bp[key()] = round.pts; store.set('pts', bp); }
  if (round.collected.length) store.set('coll', [...new Set([...store.get('coll', []), ...round.collected])]);
  $('eT').textContent = t.endT(stars);
  $('eStars').innerHTML = [0, 1, 2].map(i => starSVG(i < stars)).join('');
  $('eS').textContent = botOn ? (round.botDone ? t.late : t.beat) : '';
  $('eStat').innerHTML = `<div>${t.eStat[0]}<b>${c}/${ITEMS}</b></div><div>${t.eStat[1]}<b>${round.pts}</b></div><div>${t.eStat[2]}<b>${Math.max(prevP, round.pts)}</b></div>`;
  $('bAgain').textContent = t.again; $('bMenu2').textContent = t.menu;
  if (stars) sfx.win();
  emit(90, W * .3, H * .4, [INK.pink, INK.blue, INK.yel], 520, 260, 12, 2);
  setTimeout(() => { $('end').hidden = false; $('bAgain').focus(); }, 500);
  try { window.parent.postMessage({ type: 'rts-game-result', game: GAME, topic, level, correct: c, total: ITEMS, stars }, '*'); } catch (e) {}
}
const starSVG = on => `<svg viewBox="0 0 24 24"><path d="M12 2.5l2.8 6.3 6.8.6-5.2 4.5 1.6 6.7L12 17.1l-6 3.5 1.6-6.7-5.2-4.5 6.8-.6z" fill="${on ? '#ffd21f' : 'none'}" stroke="#1c1c1c" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

addEventListener('keydown', e => {
  if (phase === 'menu') return;
  if (['p', 'P', 'з', 'З', 'Escape'].includes(e.key)) { if (phase !== 'end') setPause(!paused); return; }
  if (paused || phase === 'end') return;
  if (/^[0-9]$/.test(e.key)) press(e.key);
  else if (e.key === 'Backspace') { e.preventDefault(); press('⌫'); }
  else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press('ok'); }
});
cv.addEventListener('pointerdown', () => { if (phase === 'wait') advance(); });

// ---------- update & draw ----------
const ease = t => 1 - Math.pow(1 - t, 3);
function update(dt) {
  clock += dt;
  if (round && phase !== 'menu' && phase !== 'end') {
    if (botOn && !round.botDone) { round.botT += dt; if (round.botT / BOT_TIME[round.d] + round.botBonus >= 1) round.botDone = true; }
    if (anim.slide < 1) anim.slide = Math.min(1, anim.slide + dt * 2.6);
    if (phase === 'stamp') { anim.stamp += dt * 4; if (anim.stamp >= 1) { anim.stamp = 1; phase = 'fly'; if (anim.ok) emitStamp(); } }
    else if (phase === 'fly') { anim.fly += dt * (anim.ok ? 1.8 : 1.2); if (anim.fly >= 1) { phase = 'wait'; waitT = anim.ok ? .25 : 3.6; } }
    else if (phase === 'wait') { waitT -= dt; if (waitT <= 0) advance(); }
  }
  for (const p of P) { if (!p.on) continue; p.life += dt; if (p.life > p.max) { p.on = false; continue; } p.vy += 700 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  shake = Math.max(0, shake - dt * 35);
}
function emitStamp() { const k = stage.k; emit(36, stage.x + 540 * k, stage.y + 160 * k, [INK.pink, INK.blue, INK.yel], 320, 160, 10, 1); }
function aisleY() { return 92; }
function drawAisle() {
  const y = aisleY(), x0 = 96, x1 = W - 96, t = T();
  ctx.save(); ctx.setLineDash([2, 9]); ctx.lineCap = 'round'; ctx.strokeStyle = INK.ink; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.restore();
  ctx.font = '600 13px Golos, sans-serif'; ctx.fillStyle = INK.ink; ctx.textBaseline = 'middle';
  ctx.textAlign = 'right'; ctx.fillText(t.aisle[0], x0 - 24, y); ctx.textAlign = 'left'; ctx.fillText(t.aisle[1], x1 + 24, y);
  const you = round.i / ITEMS + (phase === 'fly' && anim.ok ? anim.fly / ITEMS : 0);
  const bot = botOn ? Math.min(1, round.botT / BOT_TIME[round.d] + round.botBonus) : -1;
  const cart = (p, col, label, ly) => { const x = x0 + (x1 - x0) * Math.min(1, p); riso(P2(() => { ctx.rect(x - 16, y - 12, 32, 16); ctx.moveTo(x - 12, y + 6); ctx.arc(x - 10, y + 8, 4, 0, 7); ctx.moveTo(x + 14, y + 6); ctx.arc(x + 10, y + 8, 4, 0, 7); }), col, [2, 2], col === INK.pink ? INK.blue : null);
    ctx.fillStyle = INK.ink; ctx.textAlign = 'center'; ctx.fillText(label, x, y + ly); return x; };
  if (bot >= 0) cart(bot, INK.blue, t.bot, 26);
  cart(you, INK.pink, t.you, -22);
}
function drawStage() {
  const k = stage.k;
  ctx.save(); ctx.translate(stage.x, stage.y); ctx.scale(k, k);
  // shelf
  riso(P2(() => ctx.rect(-10, 330, 740, 22)), INK.blue, [4, 4], INK.pink);
  shade(P2(() => ctx.rect(-10, 352, 740, 40)));
  // product (slides in, then flies to a cart)
  let px = 250, py = 330, sc = 1, rot = 0;
  px += (1 - ease(anim.slide)) * 760;
  if (phase === 'stamp' && anim.ok) { sc = 1 + Math.sin(anim.stamp * Math.PI) * .08; }
  if (phase === 'fly' || phase === 'wait') {
    const f = ease(Math.min(1, anim.fly));
    if (anim.ok) { px += -200 * f; py += -420 * f; sc = 1 - .8 * f; rot = -f * 1.2; }
    else { px += 500 * f; py += -400 * f; sc = 1 - .8 * f; rot = f * 1.5; }
  }
  if (!(phase === 'wait' && anim.fly >= 1)) {
    ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.scale(sc * 1.25, sc * 1.25); drawGood(task.good); ctx.restore();
  }
  // price tag
  ctx.save(); ctx.translate(540, 160); ctx.rotate(-.04);
  ctx.fillStyle = '#fff'; ctx.fillRect(-110, -70, 220, 140);
  riso(P2(() => ctx.rect(-110, -70, 220, 26)), INK.blue);
  ctx.fillStyle = INK.paper; ctx.font = '600 16px Golos, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(goodName(task.good, lang).toUpperCase(), 0, -57);
  if (task.old != null) {
    ctx.fillStyle = INK.ink; ctx.font = '400 54px Dela, sans-serif'; ctx.fillText(`${task.old}`, -12, 8);
    ctx.font = '400 26px Dela, sans-serif'; ctx.fillText(CUR(), 74, 14);
  } else { ctx.fillStyle = INK.blue; ctx.font = '400 60px Dela, sans-serif'; ctx.fillText('?', 0, 10); }
  // the stamped new label
  if (anim.stamp > 0) {
    const s = anim.stamp < 1 ? 1.8 - .8 * ease(anim.stamp) : 1;
    ctx.save(); ctx.translate(6, 20); ctx.rotate(.08); ctx.scale(s, s);
    ctx.globalAlpha = Math.min(1, anim.stamp * 2);
    riso(P2(() => ctx.rect(-96, -40, 192, 80)), anim.ok ? INK.pink : '#fff', [4, 4], anim.ok ? INK.yel : null);
    ctx.fillStyle = anim.ok ? '#fff' : '#b3261e'; ctx.font = '400 46px Dela, sans-serif';
    ctx.fillText(`${entry}`, 0, 4);
    if (!anim.ok) { ctx.strokeStyle = '#b3261e'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-80, -26); ctx.lineTo(80, 30); ctx.stroke(); }
    ctx.restore();
  }
  ctx.restore();
  // sale sticker (starburst)
  ctx.save(); ctx.translate(110, 70); ctx.rotate(-.18 + Math.sin(clock * 2) * .03);
  riso(P2(() => { for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2, rr = i % 2 ? 58 : 74; i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(rr, 0); } ctx.closePath(); }), INK.yel, [4, 3], INK.pink);
  ctx.fillStyle = INK.ink; ctx.font = '400 36px Dela, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (task.bw == null) task.bw = ctx.measureText(task.badge).width; const bw = task.bw; if (bw > 100) ctx.scale(100 / bw, 100 / bw); ctx.fillText(task.badge, 0, 2);
  ctx.restore();
  ctx.restore();
}
function render() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = INK.paper; ctx.fillRect(0, 0, W, H);
  // paper tooth
  if (!lowQ) { ctx.save(); ctx.globalAlpha = .05; ctx.fillStyle = halftone; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (round && task && phase !== 'menu') {
    const sx = shake ? (Math.random() - .5) * shake : 0, sy = shake ? (Math.random() - .5) * shake : 0;
    ctx.translate(sx, sy);
    drawAisle(); drawStage();
  }
  for (const p of P) { if (!p.on) continue; ctx.globalAlpha = 1 - p.life / p.max; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1;
}
let slowT = 0;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
  if (dt > 1 / 40) slowT += dt; else slowT = Math.max(0, slowT - dt);
  if (!lowQ && slowT > 3) { lowQ = true; resize(); }
  if (!paused) { if (hitstop > 0) hitstop -= dt; else update(dt); }
  render(); requestAnimationFrame(frame);
}

// ---------- menu ----------
function drawColl() {
  const c = $('coll'), keep = ctx; const owned = store.get('coll', []);
  ctx = c.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  try {
    GOODS.forEach((g, i) => { const x = 100 + (i % 6) * 200, y = i < 6 ? 215 : 455; ctx.save(); ctx.translate(x, y); ctx.scale(.72, .72); drawGood(g, !owned.includes(g)); ctx.restore(); });
  } finally { ctx = keep; }
  return owned.length;
}
const spk = on => on ? '<svg viewBox="0 0 20 20"><path d="M3 7h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M14 6a5 5 0 0 1 0 8" stroke="currentColor" stroke-width="2" fill="none"/></svg>' : '<svg viewBox="0 0 20 20"><path d="M3 7h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M14 7l5 6M19 7l-5 6" stroke="currentColor" stroke-width="2"/></svg>';
function drawSound() { const t = T(); $('bSound').innerHTML = spk(soundOn) + (soundOn ? t.soundOn : t.soundOff); $('bSound2').textContent = soundOn ? t.soundOn : t.soundOff; }
function drawMenu() {
  const t = T(); document.documentElement.lang = lang; document.title = t.title;
  $('mTitle').textContent = t.title; $('mIssue').innerHTML = t.issue.replace('\n', '<br>'); $('mLead').textContent = t.lead;
  $('mTopics').textContent = t.topics; $('mLevel').textContent = t.level; $('mColl').textContent = t.coll;
  const stars = store.get('stars', {});
  $('coupons').innerHTML = TOPIC_IDS.map(k => `<button class="cp ${k === topic ? 'on' : ''}" data-t="${k}">${t.names[k]}<small>${t.sub[k]}${stars[k + '-' + level] ? ' · ' + '★'.repeat(stars[k + '-' + level]) : ''}</small></button>`).join('');
  $('levels').innerHTML = LEVELS.map((k, i) => `<button class="lv ${k === level ? 'on' : ''}" data-l="${k}"><b>${t.lv[i][0]}</b><span>${t.lv[i][1]}</span></button>`).join('');
  $('bGo').textContent = t.go; $('bBot').textContent = botOn ? t.botOn : t.botOff; $('bLang').textContent = t.lang;
  $('best').textContent = stars[key()] || store.get('pts', {})[key()] ? t.best(stars[key()] || 0, store.get('pts', {})[key()] || 0) : '';
  $('coupons').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { topic = b.dataset.t; store.set('topic', topic); sfx.key(); drawMenu(); });
  $('levels').querySelectorAll('[data-l]').forEach(b => b.onclick = () => { level = b.dataset.l; store.set('level', level); sfx.key(); drawMenu(); });
  $('mCollTxt').textContent = t.collTxt(drawColl());
  drawSound(); $('pT').textContent = t.paused; $('bRes').textContent = t.resume; $('bMenu').textContent = t.menu; $('bPause').querySelector('span').textContent = t.pause;
}
function toMenu() { phase = 'menu'; paused = false; round = null; task = null; ['top', 'story', 'gun', 'pause', 'end'].forEach(id => $(id).hidden = true); $('menu').hidden = false; drawMenu(); $('bGo').focus(); }
function setPause(on) { if (phase === 'menu' || phase === 'end') return; paused = on; $('pause').hidden = !on; if (on) { $('pS').textContent = `${T().names[topic]} · ${T().lv[LEVELS.indexOf(level)][1]} · ${T().item(round.i + 1)}`; $('bRes').focus(); } }

$('bGo').onclick = () => { sfx.key(); newRound(); };
$('bBot').onclick = () => { botOn = !botOn; store.set('bot', botOn); drawMenu(); };
$('bLang').onclick = () => { lang = lang === 'ru' ? 'en' : 'ru'; store.set('lang', lang); drawMenu(); };
$('bSound').onclick = $('bSound2').onclick = () => { soundOn = !soundOn; store.set('sound', soundOn); drawSound(); sfx.key(); };
$('bPause').onclick = () => setPause(true); $('bRes').onclick = () => setPause(false);
$('bMenu').onclick = toMenu; $('bMenu2').onclick = toMenu; $('bAgain').onclick = () => newRound();
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { if (document.hidden && round && phase !== 'menu' && phase !== 'end' && !paused) setPause(true); });

makeHalftone(); resize(); drawMenu();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (phase === 'menu') drawMenu(); });
if (autostart) newRound(); else $('bGo').focus();
requestAnimationFrame(t => { last = t; frame(t); });
window.__sr = { get state() { return { phase, ans: task && task.ans, i: round && round.i }; }, press };
