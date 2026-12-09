// Procedural math core: 8 topics x 3 difficulties. Pure functions, runs in the browser and in node.
// d: 0 easy, 1 medium, 2 hard. rnd: () => [0,1)
export const TOPICS = ['add', 'sub', 'mul', 'div', 'mix', 'frac', 'pct', 'eq'];
export const R = (a, b, rnd = Math.random) => a + Math.floor(rnd() * (b - a + 1));
export const pick = (arr, rnd = Math.random) => arr[Math.floor(rnd() * arr.length)];
export function shuffle(a, rnd = Math.random) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const W = { ru: { of: 'от', because: 'потому что' }, en: { of: 'of', because: 'because' } };

// Each problem: { topic, kind, nums, q (display text), ans (integer), why (short reasoning) }
export function problem(topic, d, lang = 'ru', rnd = Math.random) {
  if (topic === 'mix') topic = pick(['add', 'sub', 'mul', 'div'], rnd);
  const w = W[lang] || W.en;
  if (topic === 'add') {
    let a, b;
    if (d === 0) { a = R(2, 12, rnd); b = R(2, 9, rnd); }
    else if (d === 1) { a = R(12, 89, rnd); b = R(3, 49, rnd); }
    else { a = R(105, 899, rnd); b = R(26, 399, rnd); }
    const ans = a + b;
    let why = `${a} + ${b} = ${ans}`;
    const k = 10 - (a % 10);
    if (b < 10 && a % 10 + b > 10) why = `${a} + ${b} = ${a} + ${k} + ${b - k} = ${ans}`;
    else if (b >= 10) { const t = b - b % 10; if (b % 10) why = `${a} + ${b} = ${a} + ${t} + ${b % 10} = ${a + t} + ${b % 10} = ${ans}`; }
    return { topic, kind: 'add', nums: [a, b], q: `${a} + ${b}`, ans, why };
  }
  if (topic === 'sub') {
    let a, b;
    if (d === 0) { a = R(11, 20, rnd); b = R(2, 9, rnd); }
    else if (d === 1) { a = R(31, 99, rnd); b = R(6, a - 10, rnd); }
    else { a = R(210, 999, rnd); b = R(37, a - 50, rnd); }
    const ans = a - b;
    let why = `${a} − ${b} = ${ans}`;
    const k = a % 10;
    if (b < 10 && b > k && k > 0) why = `${a} − ${b} = ${a} − ${k} − ${b - k} = ${ans}`;
    else if (b >= 10) { const t = b - b % 10; if (b % 10) why = `${a} − ${b} = ${a} − ${t} − ${b % 10} = ${a - t} − ${b % 10} = ${ans}`; }
    return { topic, kind: 'sub', nums: [a, b], q: `${a} − ${b}`, ans, why };
  }
  if (topic === 'mul' || topic === 'div') {
    let a, b;
    if (d === 0) { a = pick([2, 3, 5, 10], rnd); b = R(2, 10, rnd); }
    else if (d === 1) { a = R(3, 9, rnd); b = R(3, 10, rnd); }
    else { a = R(12, 25, rnd); b = R(3, 9, rnd); }
    if (rnd() < 0.5 && d < 2) [a, b] = [b, a];
    const p = a * b;
    if (topic === 'mul') {
      let why = `${a} × ${b} = ${p}`;
      const big = Math.max(a, b), small = Math.min(a, b);
      if (big > 10) { const t = big - big % 10; why = `${big} × ${small} = ${t} × ${small} + ${big % 10} × ${small} = ${t * small} + ${(big % 10) * small} = ${p}`; }
      else if (big > 5 && big < 10 && small > 2) why = `${big} × ${small} = 5 × ${small} + ${big - 5} × ${small} = ${5 * small} + ${(big - 5) * small} = ${p}`;
      return { topic, kind: 'mul', nums: [a, b], q: `${a} × ${b}`, ans: p, why };
    }
    return { topic, kind: 'div', nums: [p, b], q: `${p} ÷ ${b}`, ans: a, why: `${p} ÷ ${b} = ${a}, ${w.because} ${b} × ${a} = ${p}` };
  }
  if (topic === 'frac') {
    let n, den, k;
    if (d === 0) { n = 1; den = pick([2, 3, 4, 5, 10], rnd); k = R(2, 10, rnd); }
    else if (d === 1) { den = pick([3, 4, 5, 6, 8, 10], rnd); n = R(2, den - 1, rnd); k = R(2, 12, rnd); }
    else { den = pick([6, 7, 8, 9, 12, 15, 20], rnd); n = R(2, den - 1, rnd); k = R(3, 15, rnd); }
    const gcd = (a, b) => b ? gcd(b, a % b) : a;
    if (gcd(n, den) > 1) return problem('frac', d, lang, rnd);
    const whole = den * k, ans = n * k;
    const why = n === 1 ? `${whole} ÷ ${den} = ${ans}` : `${whole} ÷ ${den} = ${k}, ${k} × ${n} = ${ans}`;
    return { topic, kind: 'frac', nums: [n, den, whole], q: `${n}/${den} ${w.of} ${whole}`, ans, why };
  }
  if (topic === 'pct') {
    let p, base;
    if (d === 0) { p = pick([10, 50, 100, 25], rnd); base = pick([20, 40, 60, 80, 100, 120, 200], rnd); }
    else if (d === 1) { p = pick([10, 20, 25, 50, 75, 30], rnd); base = 20 * R(2, 15, rnd); }
    else { p = pick([5, 15, 35, 45, 60, 12, 40, 90], rnd); base = 100 * R(1, 9, rnd); if (p % 5 === 0 && rnd() < .5) base = 20 * R(3, 30, rnd); }
    const ans = base * p / 100;
    if (!Number.isInteger(ans)) return problem('pct', d, lang, rnd);
    const fr = { 50: 2, 25: 4, 20: 5, 10: 10, 5: 20, 100: 1 }[p];
    const why = p === 100 ? `100% = ${base}` : fr ? `${p}% = 1/${fr}: ${base} ÷ ${fr} = ${ans}`
      : `10% = ${base / 10}; ${p}% = ${base / 10} × ${p / 10} = ${ans}`;
    const ok = fr || p % 10 === 0;
    const alt = p % 5 === 0 && base % 20 === 0 ? `5% = ${base / 20}; ${p}% = ${base / 20} × ${p / 5} = ${ans}` : `1% = ${base / 100}; ${p}% = ${base / 100} × ${p} = ${ans}`;
    return { topic, kind: 'pct', nums: [p, base], q: `${p}% ${w.of} ${base}`, ans, why: ok ? why : alt };
  }
  if (topic === 'eq') {
    const kinds = [['add', 'sub'], ['mul', 'lin'], ['linm', 'par', 'divx']][d];
    const k = pick(kinds, rnd);
    const x = R(d === 0 ? 2 : 2, d === 0 ? 20 : 12, rnd), a = R(2, d === 2 ? 6 : 9, rnd), b = R(1, d === 0 ? 15 : 20, rnd);
    let q, why;
    if (k === 'add') { q = `x + ${b} = ${x + b}`; why = `x = ${x + b} − ${b} = ${x}`; }
    else if (k === 'sub') { q = `x − ${b} = ${x}`; why = `x = ${x} + ${b} = ${x + b}`; return { topic, kind: 'eq', nums: [], q, ans: x + b, why }; }
    else if (k === 'mul') { q = `${a}x = ${a * x}`; why = `x = ${a * x} ÷ ${a} = ${x}`; }
    else if (k === 'lin') { q = `${a}x + ${b} = ${a * x + b}`; why = `${a}x = ${a * x + b} − ${b} = ${a * x} → x = ${x}`; }
    else if (k === 'linm') { q = `${a}x − ${b} = ${a * x - b}`; if (a * x - b < 0) return problem('eq', d, lang, rnd); why = `${a}x = ${a * x - b} + ${b} = ${a * x} → x = ${x}`; }
    else if (k === 'par') { q = `${a}(x + ${b}) = ${a * (x + b)}`; why = `x + ${b} = ${a * (x + b)} ÷ ${a} = ${x + b} → x = ${x}`; }
    else { const xx = a * x; q = `x ÷ ${a} + ${b} = ${x + b}`; why = `x ÷ ${a} = ${x + b} − ${b} = ${x} → x = ${x} × ${a} = ${xx}`; return { topic, kind: 'eq', nums: [], q, ans: xx, why }; }
    return { topic, kind: 'eq', nums: [], q, ans: x, why };
  }
  throw new Error('topic? ' + topic);
}

// 4 plausible, distinct, non-negative options including ans
export function options(ans, n = 4, rnd = Math.random) {
  const set = new Set([ans]);
  const near = [1, -1, 2, -2, 10, -10, 5, -5, Math.max(3, Math.round(ans * 0.1)), -Math.max(3, Math.round(ans * 0.1))];
  shuffle(near, rnd);
  for (const dlt of near) { const v = ans + dlt; if (v >= 0 && set.size < n) set.add(v); }
  let g = 1; while (set.size < n) set.add(ans + 10 * g++);
  return shuffle([...set], rnd);
}

// Difficulty ramp inside a round: order a pool of problems from "small numbers" to "big numbers".
// Score = sum of every number in the question text plus the answer.
export function rampOrder(list, text = p => p.q) {
  const score = p => (String(text(p)).match(/\d+/g) || []).reduce((s, n) => s + +n, 0) + Math.abs(p.ans);
  return list.map(p => [score(p), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
