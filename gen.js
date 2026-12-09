// Sale Raid: every task is a price you punch with the price gun.
// Percentages are the original topic; the other topics are shop situations.
import { problem, options, shuffle, R, pick } from './mathcore.js';
export const TOPIC_IDS = ['pct', 'add', 'sub', 'mul', 'div', 'mix', 'frac', 'eq'];
export const GOODS = ['milk', 'cheese', 'bread', 'cereal', 'juice', 'can', 'eggs', 'banana', 'choco', 'yogurt', 'melon', 'tea'];
const NAMES = {
  ru: { milk: 'Молоко', cheese: 'Сыр', bread: 'Хлеб', cereal: 'Хлопья', juice: 'Сок', can: 'Фасоль', eggs: 'Яйца', banana: 'Бананы', choco: 'Шоколад', yogurt: 'Йогурт', melon: 'Арбуз', tea: 'Чай' },
  en: { milk: 'Milk', cheese: 'Cheese', bread: 'Bread', cereal: 'Cereal', juice: 'Juice', can: 'Beans', eggs: 'Eggs', banana: 'Bananas', choco: 'Chocolate', yogurt: 'Yoghurt', melon: 'Melon', tea: 'Tea' },
};
export const goodName = (g, lang) => (NAMES[lang] || NAMES.en)[g];
const CUR = { ru: '₽', en: '$' };

// Four price tags: the answer plus typical slips (forgot to subtract, added instead, used the % as money...),
// topped up with near misses. Always 4 distinct non-negative integers, shuffled.
function tags(ans, slips, rnd) {
  const out = [ans];
  for (const v of shuffle(slips.slice(), rnd)) if (out.length < 3 && Number.isInteger(v) && v >= 0 && !out.includes(v)) out.push(v);
  for (const v of options(ans, 8, rnd)) if (out.length < 4 && !out.includes(v)) out.push(v);
  return shuffle(out, rnd);
}

// returns { topic, good, old (shelf price or null), badge (sticker text), lines: [text...], q (one-line display), ans, why, saved }
export function makeTask(topic, d, lang = 'ru', rnd = Math.random) {
  const L = lang === 'ru' ? 'ru' : 'en', c = CUR[L], good = pick(GOODS, rnd), name = goodName(good, L);
  const ru = L === 'ru';
  if (topic === 'mix') topic = pick(['add', 'sub', 'mul', 'div'], rnd);
  if (topic === 'pct') {
    const kind = pick(d === 0 ? ['of', 'sale'] : d === 1 ? ['sale', 'sale', 'up', 'of'] : ['sale', 'up', 'of', 'save'], rnd);
    let p, base;
    if (d === 0) { p = pick([10, 25, 50], rnd); base = p === 25 ? 4 * R(3, 25, rnd) : 10 * R(2, 20, rnd); }
    else if (d === 1) { p = pick([10, 20, 25, 30, 40, 75], rnd); base = 20 * R(2, 20, rnd); }
    else { p = pick([5, 15, 35, 12, 45, 60], rnd); base = 100 * R(1, 9, rnd); if (p !== 12 && rnd() < .5) base = 20 * R(3, 30, rnd); }
    const part = base * p / 100;
    if (!Number.isInteger(part)) return makeTask(topic, d, lang, rnd);
    const pw = p === 50 ? `50% = ½ → ${base} ÷ 2 = ${part}` : p === 25 ? `25% = ¼ → ${base} ÷ 4 = ${part}` : p === 10 ? `10% = ${base} ÷ 10 = ${part}` : p % 10 === 0 ? `10% = ${base} ÷ 10 = ${base / 10} → ${p}% = ${base / 10} × ${p / 10} = ${part}` : p % 5 === 0 && base % 20 === 0 ? `5% = ${base / 20} → ${p}% = ${base / 20} × ${p / 5} = ${part}` : `1% = ${base / 100} → ${p}% = ${base / 100} × ${p} = ${part}`;
    if (kind === 'of') return { topic, good, old: base, badge: p + '%', lines: [ru ? `Сколько это ${p}% от ${base} ${c}?` : `What is ${p}% of ${c}${base}?`], q: `${p}% ${ru ? 'от' : 'of'} ${base}`, ans: part, why: pw, saved: 0, opts: tags(part, [base - part, p, part * 2], rnd) };
    if (kind === 'save') return { topic, good, old: base, badge: '−' + p + '%', lines: [ru ? `Скидка ${p}%. Сколько ${c} сэкономишь?` : `${p}% off. How much do you save?`], q: `${p}% ${ru ? 'от' : 'of'} ${base}`, ans: part, why: pw, saved: part, opts: tags(part, [base - part, p, base - p], rnd) };
    if (kind === 'up') return { topic, good, old: base, badge: '+' + p + '%', lines: [ru ? `Цена выросла на ${p}%. Новая цена?` : `Price up ${p}%. New price?`], q: `${base} + ${p}%`, ans: base + part, why: `${pw}; ${base} + ${part} = ${base + part}`, saved: 0, opts: tags(base + part, [base - part, part, base + p], rnd) };
    return { topic, good, old: base, badge: '−' + p + '%', lines: [ru ? `Скидка ${p}%. Сколько платить?` : `${p}% off. What do you pay?`], q: `${base} − ${p}%`, ans: base - part, why: `${pw}; ${base} − ${part} = ${base - part}`, saved: part, opts: tags(base - part, [part, base + part, base - p], rnd) };
  }
  if (topic === 'frac') {
    const pr = problem('frac', d, lang, rnd); const [n, den, whole] = pr.nums;
    if (d === 0) return { topic, good, old: whole, badge: `${n}/${den}`, lines: [ru ? `Купон: ${n}/${den} цены в подарок. Сколько это ${c}?` : `Coupon: ${n}/${den} of the price free. How much is that?`], q: `${n}/${den} ${ru ? 'от' : 'of'} ${whole}`, ans: pr.ans, why: pr.why, saved: pr.ans, opts: tags(pr.ans, [whole - pr.ans, whole / n, whole / den + n], rnd) };
    return { topic, good, old: whole, badge: `−${n}/${den}`, lines: [ru ? `Скидка ${n}/${den} цены. Сколько платить?` : `${n}/${den} off the price. What do you pay?`], q: `${whole} − ${n}/${den}`, ans: whole - pr.ans, why: `${pr.why}; ${whole} − ${pr.ans} = ${whole - pr.ans}`, saved: pr.ans, opts: tags(whole - pr.ans, [pr.ans, whole + pr.ans, whole - den], rnd) };
  }
  if (topic === 'eq') {
    const k = pick([['add', 'sub'], ['mul', 'lin'], ['lin', 'par']][d], rnd);
    const x = R(d === 0 ? 12 : 4, d === 0 ? 90 : 40, rnd), a = R(2, d === 0 ? 5 : 6, rnd), b = 5 * R(1, d === 0 ? 8 : 6, rnd);
    if (k === 'add') return { topic, good, old: null, badge: 'x', lines: [ru ? `${name} и пакет за ${b} ${c} стоят ${x + b} ${c}. Сколько стоит ${name.toLowerCase()}?` : `${name} and a ${c}${b} bag cost ${c}${x + b}. Price of the ${name.toLowerCase()}?`], q: `x + ${b} = ${x + b}`, ans: x, why: `x = ${x + b} − ${b} = ${x}`, saved: 0, opts: tags(x, [x + 2 * b, x + b], rnd) };
    if (k === 'sub') return { topic, good, old: null, badge: 'x', lines: [ru ? `После скидки ${b} ${c} цена ${x} ${c}. Какая была цена?` : `After ${c}${b} off it costs ${c}${x}. What was the price?`], q: `x − ${b} = ${x}`, ans: x + b, why: `x = ${x} + ${b} = ${x + b}`, saved: b, opts: tags(x + b, [x - b, x], rnd) };
    if (k === 'mul') return { topic, good, old: null, badge: 'x', lines: [ru ? `${name}: ${a} шт. стоят ${a * x} ${c}. Сколько стоит одна штука?` : `${a} packs of ${name.toLowerCase()} cost ${c}${a * x}. How much is one pack?`], q: `${a}x = ${a * x}`, ans: x, why: `x = ${a * x} ÷ ${a} = ${x}`, saved: 0, opts: tags(x, [a * x - a, x + a], rnd) };
    if (k === 'lin') return { topic, good, old: null, badge: 'x', lines: [ru ? `${name}: ${a} шт. и пакет за ${b} ${c} — всего ${a * x + b} ${c}. Сколько стоит одна штука?` : `${a} packs of ${name.toLowerCase()} and a ${c}${b} bag cost ${c}${a * x + b}. How much is one pack?`], q: `${a}x + ${b} = ${a * x + b}`, ans: x, why: `${a}x = ${a * x + b} − ${b} = ${a * x} → x = ${x}`, saved: 0, opts: tags(x, [(a * x + 2 * b) / a, a * x, (a * x + b) - b * a], rnd) };
    return { topic, good, old: null, badge: 'x', lines: [ru ? `Цену подняли на ${b} ${c}. ${name}: ${a} шт. теперь стоят ${a * (x + b)} ${c}. Сколько стоила одна штука раньше?` : `The price went up by ${c}${b}. Now ${a} packs cost ${c}${a * (x + b)}. What was the old price of one pack?`], q: `${a}(x + ${b}) = ${a * (x + b)}`, ans: x, why: `x + ${b} = ${a * (x + b)} ÷ ${a} = ${x + b} → x = ${x}`, saved: 0, opts: tags(x, [x + b, x + 2 * b, a * x], rnd) };
  }
  const pr = problem(topic, d, lang, rnd); const [u, v] = pr.nums;
  if (pr.kind === 'add') { const other = goodName(pick(GOODS.filter(g => g !== good), rnd), L); return { topic, good, old: null, badge: '+', lines: [ru ? `${name} ${u} ${c} + ${other.toLowerCase()} ${v} ${c}. Итого?` : `${name} ${c}${u} + ${other.toLowerCase()} ${c}${v}. Total?`], q: pr.q, ans: pr.ans, why: pr.why, saved: 0, opts: tags(pr.ans, [pr.ans + 10, Math.abs(u - v)], rnd) }; }
  if (pr.kind === 'sub') return { topic, good, old: v, badge: '−', lines: [ru ? `${name} стоит ${v} ${c}. Даёшь ${u} ${c}. Сколько сдачи?` : `${name} costs ${c}${v}. You pay with ${c}${u}. How much change?`], q: pr.q, ans: pr.ans, why: pr.why, saved: 0, opts: tags(pr.ans, [u + v, pr.ans + 10, pr.ans - 10], rnd) };
  if (pr.kind === 'mul') return { topic, good, old: v, badge: '×' + u, lines: [ru ? `${name}: ${u} шт. по ${v} ${c}. Сколько всего?` : `${u} packs of ${name.toLowerCase()} at ${c}${v} each. How much in total?`], q: pr.q, ans: pr.ans, why: pr.why, saved: 0, opts: tags(pr.ans, [u + v, pr.ans + u, pr.ans - v], rnd) };
  return { topic, good, old: u, badge: '÷' + v, lines: [ru ? `Упаковка из ${v} шт. стоит ${u} ${c}. Цена одной?` : `A pack of ${v} costs ${c}${u}. Price of one?`], q: pr.q, ans: pr.ans, why: pr.why, saved: 0, opts: tags(pr.ans, [u - v, v, pr.ans + 1], rnd) };
}
