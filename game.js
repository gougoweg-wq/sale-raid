// Скидочный рейд / Sale Raid — a risograph supermarket flyer. Work out the price and grab the right
// price tag off the rail before Vasya the reseller rolls his trolley up to the shelf.
import { makeTask, TOPIC_IDS, GOODS, goodName } from './gen.js';
import { rampOrder } from './mathcore.js';

const GAME = 'sale-raid';
const $ = id => document.getElementById(id);
const store = {
  get(k, d) { try { const v = localStorage.getItem(GAME + ':' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(GAME + ':' + k, JSON.stringify(v)); } catch (e) {} },
};
const LEVELS = ['easy', 'medium', 'hard'];
const ITEMS = 10;
const BOT_T = [30, 45, 60]; // seconds Vasya needs to reach each item: about twice the time to solve it on paper; pausable and optional
const INK = { pink: '#ff3d8b', blue: '#2c4fa3', yel: '#ffd21f', ink: '#1c1c1c', paper: '#f3efe4', red: '#b3261e' };

const TXT = {
  ru: {
    title: 'Скидочный рейд', issue: 'Листовка недели\nцены действительны, пока считаешь',
    lead: 'Перекупщик Вася охотится за теми же скидками. Посчитай цену и хватай верный ценник, пока его тележка не доехала до товара. Ошибёшься — Вася заберёт.',
    topics: 'Акции', level: 'Скидки', go: 'В рейд!', botOn: 'Вася: идёт', botOff: 'Вася: дома', lang: 'English', soundOn: 'Звук: вкл', soundOff: 'Звук: выкл',
    names: { pct: 'Проценты', add: 'Сложение', sub: 'Вычитание', mul: 'Умножение', div: 'Деление', mix: 'Вперемешку', frac: 'Дроби', eq: 'Уравнения' },
    sub: { pct: 'скидки и наценки', add: 'итог чека', sub: 'сдача', mul: 'несколько штук', div: 'цена одной', mix: 'всё сразу', frac: 'доля цены', eq: 'найди цену x' },
    lv: [['Мелкие', 'легко'], ['Хорошие', 'средне'], ['Безумные', 'сложно']],
    coll: 'Коллекция покупок', collTxt: (n) => `Собрано ${n} из ${GOODS.length}. Новые товары попадают сюда, когда ты их выкупаешь.`,
    best: (s, p) => `Рекорд на этой акции: ${s} из 3 звёзд, ${p} баллов.`,
    item: (i) => `Товар ${i}/${ITEMS}`, pts: 'Баллы', streak: n => n >= 3 ? `Чёрная пятница ×2` : `Серия ${n}`, pause: 'Пауза', paused: 'Касса на перерыве', resume: 'Дальше', menu: 'Листовка',
    grab: 'Хватай верный ценник', keys: 'Клик, касание или клавиши 1–4 · P — пауза', next: 'Нажми или Enter — дальше',
    wrong: 'Вася забрал. Как считать:', late: 'Вася успел первым. Как считать:', right: ['В корзину!', 'Твоё!', 'Выгодно!'], vasya: 'Вася', sold: 'ТВОЁ',
    endT: s => ['Вася сегодня богаче', 'Неплохой улов', 'Отличный рейд', 'Король скидок'][s], again: 'Ещё рейд',
    eStat: ['Верно', 'Баллы', 'Рекорд'], empty: 'Вася ушёл с пустой тележкой!', took: n => `Вася унёс товаров: ${n}. В следующий раз отберём!`,
  },
  en: {
    title: 'Sale Raid', issue: "This week's flyer\nprices valid while you count",
    lead: 'Vasya the reseller is after the same deals. Work out the price and grab the right price tag before his trolley reaches the shelf. Pick the wrong one and Vasya gets it.',
    topics: 'Deals', level: 'Discounts', go: 'Raid!', botOn: 'Vasya: shopping', botOff: 'Vasya: at home', lang: 'Русский', soundOn: 'Sound: on', soundOff: 'Sound: off',
    names: { pct: 'Percentages', add: 'Addition', sub: 'Subtraction', mul: 'Multiplication', div: 'Division', mix: 'Mixed', frac: 'Fractions', eq: 'Equations' },
    sub: { pct: 'sales and mark-ups', add: 'basket total', sub: 'change', mul: 'buying several', div: 'price of one', mix: 'a bit of all', frac: 'part of a price', eq: 'find price x' },
    lv: [['Small', 'easy'], ['Good', 'medium'], ['Crazy', 'hard']],
    coll: 'Shopping collection', collTxt: (n) => `${n} of ${GOODS.length} collected. New goods land here when you buy them.`,
    best: (s, p) => `Best on this deal: ${s} of 3 stars, ${p} points.`,
    item: (i) => `Item ${i}/${ITEMS}`, pts: 'Points', streak: n => n >= 3 ? `Black Friday ×2` : `Streak ${n}`, pause: 'Pause', paused: 'Till on a break', resume: 'Go on', menu: 'Flyer',
    grab: 'Grab the right price tag', keys: 'Click, tap or keys 1–4 · P to pause', next: 'Tap or press Enter to go on',
    wrong: "Vasya got it. Here's how:", late: "Vasya got there first. Here's how:", right: ['In the basket!', 'Yours!', 'Bargain!'], vasya: 'Vasya', sold: 'YOURS',
    endT: s => ['Vasya got richer today', 'Decent haul', 'Great raid', 'Bargain king'][s], again: 'Raid again',
    eStat: ['Right', 'Points', 'Best'], empty: 'Vasya went home with an empty trolley!', took: n => `Vasya grabbed ${n}. Beat him next time!`,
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
const money = v => lang === 'ru' ? `${v} ₽` : `$${v}`;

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


// ---------- canvas: virtual 1280×720 scene, scaled to fit, paper fills the rest ----------
const cv = $('cv'); let ctx = cv.getContext('2d');
let dpr = 1, W = 0, H = 0, k = 1, ox = 0, oy = 0, lowQ = false, halftone = null;
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, lowQ ? 1 : 2);
  W = innerWidth; H = innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  k = Math.min(W / 1280, H / 720); ox = (W - 1280 * k) / 2; oy = (H - 720 * k) / 2;
  $('top').style.fontSize = (16 * Math.max(.8, Math.min(2, k))).toFixed(1) + 'px';
}
// layout constants (virtual px)
const PROD = { x: 270, y: 560 }, RAIL = 300, TAG = { x: 650, y: 322, w: 132, h: 118, gap: 150 }, LANE = 668, Q = { x: 650, y: 150, w: 590 };
const tagX = i => TAG.x + i * TAG.gap;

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
let phase = 'menu', paused = false, round = null, task = null;
let clock = 0, last = 0, shake = 0, hitstop = 0, hover = -1;
const anim = { slide: 0, t: 0, ok: false, pick: -1, late: false, msg: '' };
let qLines = [], whyLines = [];
const P = []; for (let i = 0; i < 160; i++) P.push({ on: false });
function emit(n, x, y, cols, sp = 260, up = 120, s = 7, life = 1) {
  for (const p of P) { if (n <= 0) break; if (p.on) continue; n--; const a = Math.random() * 6.283, v = Math.random() * sp;
    Object.assign(p, { on: true, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, life: 0, max: life * (.5 + Math.random() * .6), c: cols[(Math.random() * cols.length) | 0], s: s * (.5 + Math.random()) }); }
}
// wrap text once per task (no per-frame measuring)
function wrap(text, font, width, max) {
  ctx.save(); ctx.font = font; const out = []; let line = '';
  for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > width && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line); ctx.restore(); return out.slice(0, max);
}
const QFONT = '800 30px Golos, sans-serif', WFONT = '800 22px Golos, sans-serif';

function newRound() {
  const d = LEVELS.indexOf(level);
  // ten items with different goods where possible, easier numbers first
  const pool = [];
  for (let i = 0; i < ITEMS; i++) { let t; for (let n = 0; n < 12; n++) { t = makeTask(topic, d, lang); if (!pool.some(p => p.good === t.good)) break; } pool.push(t); }
  round = { d, i: 0, correct: 0, pts: 0, streak: 0, best: 0, vasya: 0, collected: [], pool: rampOrder(pool, p => p.lines.join(' ') + ' ' + (p.old ?? '')) };
  ['menu', 'end', 'pause'].forEach(id => $(id).hidden = true);
  $('top').hidden = false; paused = false;
  nextItem();
}
function nextItem() {
  task = round.pool[round.i];
  anim.slide = 0; anim.t = 0; anim.ok = false; anim.pick = -1; anim.late = false; hover = -1;
  round.botT = 0;
  qLines = wrap(task.lines.join(' '), QFONT, Q.w, 4); whyLines = [];
  phase = 'input'; hud();
}
function hud() {
  const t = T();
  $('gLogo').textContent = t.title; $('cItem').textContent = t.item(Math.min(ITEMS, round.i + 1));
  $('cSaved').innerHTML = `${t.pts}: <b>${round.pts}</b>`;
  const s = $('streak'); s.hidden = round.streak < 2; s.textContent = t.streak(round.streak);
}
function choose(i) {
  if (paused || phase !== 'input' || i < 0 || i > 3) return;
  const ok = task.opts[i] === task.ans, t = T();
  anim.pick = i; anim.ok = ok; anim.t = 0; phase = 'result';
  if (ok) {
    round.correct++; round.streak++; round.best = Math.max(round.best, round.streak);
    const speed = botOn ? Math.round(5 * Math.max(0, 1 - round.botT / BOT_T[round.d])) : 0;
    round.pts += (10 + speed) * (round.d + 1) * (round.streak >= 3 ? 2 : 1);
    if (!store.get('coll', []).includes(task.good) && !round.collected.includes(task.good)) round.collected.push(task.good);
    anim.msg = t.right[(Math.random() * t.right.length) | 0];
    hitstop = .08; shake = 10; sfx.stamp(); sfx.chaching();
    emit(40, tagX(i) + TAG.w / 2, TAG.y + 40, [INK.pink, INK.blue, INK.yel], 340, 180, 10, 1);
  } else miss(false);
  hud();
}
function miss(late) {
  const t = T();
  round.streak = 0; round.vasya++; anim.late = late; anim.ok = false; anim.t = 0; phase = 'result';
  shake = 7; sfx.buzz();
  whyLines = wrap(`${late ? t.late : t.wrong} ${task.why}`, WFONT, Q.w - 28, 4);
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
  $('eS').textContent = round.vasya ? t.took(round.vasya) : t.empty;
  $('eStat').innerHTML = `<div>${t.eStat[0]}<b>${c}/${ITEMS}</b></div><div>${t.eStat[1]}<b>${round.pts}</b></div><div>${t.eStat[2]}<b>${Math.max(prevP, round.pts)}</b></div>`;
  $('bAgain').textContent = t.again; $('bMenu2').textContent = t.menu;
  if (stars) sfx.win();
  emit(90, 640, 300, [INK.pink, INK.blue, INK.yel], 520, 260, 12, 2);
  setTimeout(() => { $('end').hidden = false; $('bAgain').focus(); }, 500);
  try { window.parent.postMessage({ type: 'rts-game-result', game: GAME, topic, level, correct: c, total: ITEMS, stars }, '*'); } catch (e) {}
}
const starSVG = on => `<svg viewBox="0 0 24 24"><path d="M12 2.5l2.8 6.3 6.8.6-5.2 4.5 1.6 6.7L12 17.1l-6 3.5 1.6-6.7-5.2-4.5 6.8-.6z" fill="${on ? '#ffd21f' : 'none'}" stroke="#1c1c1c" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

// ---------- input ----------
addEventListener('keydown', e => {
  if (phase === 'menu') return;
  if (['p', 'P', 'з', 'З', 'Escape'].includes(e.key)) { if (phase !== 'end') setPause(!paused); return; }
  if (paused || phase === 'end') return;
  if (/^[1-4]$/.test(e.key)) choose(+e.key - 1);
  else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); advance(); }
});
function tagAt(e) {
  const x = (e.clientX - ox) / k, y = (e.clientY - oy) / k;
  for (let i = 0; i < 4; i++) if (x >= tagX(i) && x <= tagX(i) + TAG.w && y >= TAG.y - 8 && y <= TAG.y + TAG.h + 8) return i;
  return -1;
}
cv.addEventListener('pointerdown', e => { if (paused) return; if (phase === 'wait') return advance(); if (phase === 'input') choose(tagAt(e)); });
cv.addEventListener('pointermove', e => { const h = phase === 'input' ? tagAt(e) : -1; if (h !== hover) { hover = h; cv.style.cursor = h >= 0 ? 'pointer' : ''; } });

// ---------- update ----------
const ease = t => 1 - Math.pow(1 - t, 3);
function update(dt) {
  clock += dt;
  if (round && task && phase !== 'menu' && phase !== 'end') {
    if (anim.slide < 1) anim.slide = Math.min(1, anim.slide + dt * 2.6);
    if (phase === 'input' && botOn) { round.botT += dt; if (round.botT >= BOT_T[round.d]) miss(true); }
    else if (phase === 'result') { anim.t += dt; if (anim.t >= (anim.ok ? 1.1 : 1.3)) { if (anim.ok) { phase = 'wait'; advance(); } else phase = 'wait'; } }
  }
  for (const p of P) { if (!p.on) continue; p.life += dt; if (p.life > p.max) { p.on = false; continue; } p.vy += 700 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  shake = Math.max(0, shake - dt * 35);
}

// ---------- draw ----------
function txt(s, x, y, font, col, align = 'left') { ctx.font = font; ctx.fillStyle = col; ctx.textAlign = align; ctx.fillText(s, x, y); }
function drawShelf() {
  riso(P2(() => ctx.rect(30, PROD.y, 560, 24)), INK.blue, [4, 4], INK.pink);
  shade(P2(() => ctx.rect(30, PROD.y + 24, 560, 44)));
}
function vasyaX() {
  const start = 1250, end = PROD.x + 130;
  if (phase === 'input') return start - (start - end) * Math.min(1, round.botT / BOT_T[round.d]);
  if (!anim.ok && phase !== 'input') { const f = ease(Math.min(1, anim.t / .7)); const from = start - (start - end) * Math.min(1, round.botT / BOT_T[round.d]); return from + (end - from) * f; }
  return start - (start - end) * Math.min(1, round.botT / BOT_T[round.d]);
}
function drawCart(x, y, label) {
  riso(P2(() => { ctx.moveTo(x - 46, y - 40); ctx.lineTo(x + 40, y - 40); ctx.lineTo(x + 30, y - 6); ctx.lineTo(x - 38, y - 6); ctx.closePath(); }), INK.blue, [3, 3], INK.pink);
  riso(P2(() => { ctx.rect(x + 40, y - 56, 6, 20); ctx.moveTo(x - 24, y + 4); ctx.arc(x - 28, y + 4, 7, 0, 7); ctx.moveTo(x + 28, y + 4); ctx.arc(x + 24, y + 4, 7, 0, 7); }), INK.ink);
  ctx.textBaseline = 'alphabetic'; txt(label, x, y - 50, '700 18px Golos, sans-serif', INK.ink, 'center');
}
function drawProduct() {
  let px = PROD.x + (1 - ease(anim.slide)) * -500, py = PROD.y, sc = 1.15, rot = 0, show = true;
  if (phase !== 'input') {
    if (anim.ok) { const g = Math.max(0, (anim.t - .45) / .6); const e = ease(Math.min(1, g)); px += (120 - px) * e; py += (40 - py) * e; sc = 1.15 * (1 - .8 * e) + Math.sin(Math.min(1, anim.t * 4) * Math.PI) * .08; rot = -e; if (g >= 1) show = false; }
    else if (anim.t > .7) { const g = ease(Math.min(1, (anim.t - .7) / .5)); px = PROD.x + (1400 - PROD.x) * g; py = PROD.y + (LANE - 40 - PROD.y) * g; sc = 1.15 - .6 * g; }
  }
  if (show) { ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.scale(sc, sc); drawGood(task.good); ctx.restore(); }
  // the stamped "yours" label
  if (anim.ok && phase !== 'input' && show) {
    const s = Math.min(1, anim.t * 5), z = 1.8 - .8 * ease(s);
    ctx.save(); ctx.translate(px + 10, py - 120); ctx.rotate(-.12); ctx.scale(z, z); ctx.globalAlpha = s;
    riso(P2(() => ctx.rect(-80, -30, 160, 60)), INK.pink, [4, 4], INK.yel);
    ctx.textBaseline = 'middle'; txt(T().sold, 0, 2, '400 34px Dela, sans-serif', '#fff', 'center'); ctx.restore();
  }
}
function drawOldTag() {
  ctx.save(); ctx.translate(470, 280); ctx.rotate(-.04);
  ctx.fillStyle = '#fff'; ctx.fillRect(-110, -70, 220, 140);
  riso(P2(() => ctx.rect(-110, -70, 220, 28)), INK.blue);
  ctx.textBaseline = 'middle'; txt(goodName(task.good, lang).toUpperCase(), 0, -56, '600 17px Golos, sans-serif', INK.paper, 'center');
  if (task.old != null) txt(money(task.old), 0, 14, '400 50px Dela, sans-serif', INK.ink, 'center');
  else txt('?', 0, 14, '400 60px Dela, sans-serif', INK.blue, 'center');
  ctx.restore();
  // sale sticker
  ctx.save(); ctx.translate(120, 200); ctx.rotate(-.18 + Math.sin(clock * 2) * .03);
  riso(P2(() => { for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2, rr = i % 2 ? 58 : 74; i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(rr, 0); } ctx.closePath(); }), INK.yel, [4, 3], INK.pink);
  ctx.font = '400 36px Dela, sans-serif'; ctx.fillStyle = INK.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (task.bw == null) task.bw = ctx.measureText(task.badge).width; if (task.bw > 100) ctx.scale(100 / task.bw, 100 / task.bw); ctx.fillText(task.badge, 0, 2);
  ctx.restore();
}
function drawQuestion() {
  const t = T();
  ctx.textBaseline = 'alphabetic';
  txt((goodName(task.good, lang) + (task.old != null ? ' · ' + money(task.old) : '')).toUpperCase(), Q.x, 118, '600 16px Golos, sans-serif', INK.blue);
  for (let i = 0; i < qLines.length; i++) txt(qLines[i], Q.x, Q.y + i * 38, QFONT, INK.ink);
  txt(phase === 'input' ? t.grab : '', Q.x, RAIL - 14, '600 16px Golos, sans-serif', '#56524a');
}
function drawTags() {
  ctx.strokeStyle = INK.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(630, RAIL); ctx.lineTo(1250, RAIL); ctx.stroke();
  const done = phase !== 'input', right = task.opts.indexOf(task.ans);
  for (let i = 0; i < 4; i++) {
    const x = tagX(i), on = hover === i && !done;
    let y = TAG.y + (on ? -6 : 0) + Math.sin(clock * 2 + i * 1.7) * 1.5, rot = Math.sin(clock * 1.3 + i) * .015;
    if (done && i === anim.pick && anim.ok) { y -= 40 * Math.sin(Math.min(1, anim.t * 3) * Math.PI); }
    if (done && i === right && !anim.ok) y -= 8 * Math.abs(Math.sin(clock * 6));
    // string
    ctx.strokeStyle = INK.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + TAG.w / 2, RAIL); ctx.lineTo(x + TAG.w / 2, y + 12); ctx.stroke();
    ctx.save(); ctx.translate(x + TAG.w / 2, y); ctx.rotate(rot);
    const fill = done && i === right ? INK.yel : '#fff';
    riso(P2(() => { ctx.moveTo(-TAG.w / 2 + 16, 0); ctx.lineTo(TAG.w / 2 - 16, 0); ctx.lineTo(TAG.w / 2, 16); ctx.lineTo(TAG.w / 2, TAG.h); ctx.lineTo(-TAG.w / 2, TAG.h); ctx.lineTo(-TAG.w / 2, 16); ctx.closePath(); }), fill, [4, 4], on ? INK.blue : INK.pink);
    ctx.fillStyle = INK.paper; ctx.beginPath(); ctx.arc(0, 12, 5, 0, 7); ctx.fill();
    ctx.textBaseline = 'middle';
    txt(String(i + 1), -TAG.w / 2 + 14, 30, '700 15px Golos, sans-serif', '#56524a', 'center');
    const s = money(task.opts[i]); const size = s.length > 6 ? 28 : s.length > 4 ? 34 : 40;
    txt(s, 0, 70, `400 ${size}px Dela, sans-serif`, INK.ink, 'center');
    if (done && i === anim.pick && !anim.ok) { ctx.strokeStyle = INK.red; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-50, 34); ctx.lineTo(50, 104); ctx.moveTo(50, 34); ctx.lineTo(-50, 104); ctx.stroke(); }
    ctx.restore();
  }
}
function drawWhy() {
  if (phase === 'input' || anim.ok || !whyLines.length) return;
  const a = Math.min(1, anim.t * 3), h = 24 + whyLines.length * 30;
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = INK.yel; ctx.fillRect(Q.x - 4, 466, Q.w + 4, h);
  ctx.strokeStyle = INK.ink; ctx.lineWidth = 2; ctx.strokeRect(Q.x - 4, 466, Q.w + 4, h);
  ctx.textBaseline = 'alphabetic';
  for (let i = 0; i < whyLines.length; i++) txt(whyLines[i], Q.x + 10, 494 + i * 30, WFONT, INK.ink);
  if (phase === 'wait') txt(T().next + '  →', Q.x + Q.w, 466 + h + 30, '700 17px Golos, sans-serif', INK.blue, 'right');
  ctx.restore();
}
function drawLane() {
  if (!botOn) return;
  ctx.save(); ctx.setLineDash([2, 10]); ctx.lineCap = 'round'; ctx.strokeStyle = INK.ink; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(PROD.x + 80, LANE + 12); ctx.lineTo(1250, LANE + 12); ctx.stroke(); ctx.restore();
  drawCart(vasyaX(), LANE, T().vasya);
}
function render() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = INK.paper; ctx.fillRect(0, 0, W, H);
  if (!lowQ) { ctx.save(); ctx.globalAlpha = .05; ctx.fillStyle = halftone; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  if (round && task && phase !== 'menu') {
    const sx = shake ? (Math.random() - .5) * shake : 0, sy = shake ? (Math.random() - .5) * shake : 0;
    ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (ox + sx), dpr * (oy + sy));
    drawShelf(); drawOldTag(); drawLane(); drawProduct(); drawQuestion(); drawTags(); drawWhy();
    if (phase === 'input') { ctx.textBaseline = 'alphabetic'; txt(T().keys, Q.x, 488, '600 15px Golos, sans-serif', '#56524a'); }
    if (anim.ok && phase !== 'input') { const a = Math.max(0, 1 - Math.abs(anim.t - .5) * 1.6); ctx.globalAlpha = a; ctx.textBaseline = 'middle'; txt(anim.msg, 940, 520, '400 44px Dela, sans-serif', INK.pink, 'center'); ctx.globalAlpha = 1; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  for (const p of P) { if (!p.on) continue; ctx.globalAlpha = 1 - p.life / p.max; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(ox + p.x * k, oy + p.y * k, p.s * k, 0, 7); ctx.fill(); }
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
function toMenu() { phase = 'menu'; paused = false; round = null; task = null; ['top', 'pause', 'end'].forEach(id => $(id).hidden = true); $('menu').hidden = false; drawMenu(); $('bGo').focus(); }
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
window.__sr = { get state() { return { phase, ans: task && task.ans, opts: task && task.opts, i: round && round.i }; }, choose, next: advance };
