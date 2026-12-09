// node test/gen.test.mjs — recompute each answer from the DISPLAYED formula, check the story text carries the same numbers,
// and check the four price tags: distinct, non-negative, exactly one right answer, answer position not predictable.
import { makeTask, TOPIC_IDS } from '../gen.js';
function solveText(q) {
  let m;
  if ((m = q.match(/^(\d+) \+ (\d+)$/))) return +m[1] + +m[2];
  if ((m = q.match(/^(\d+) − (\d+)$/))) return +m[1] - +m[2];
  if ((m = q.match(/^(\d+) × (\d+)$/))) return +m[1] * +m[2];
  if ((m = q.match(/^(\d+) ÷ (\d+)$/))) return +m[1] / +m[2];
  if ((m = q.match(/^(\d+)\/(\d+) (?:of|от) (\d+)$/))) return +m[3] / +m[2] * +m[1];
  if ((m = q.match(/^(\d+) − (\d+)\/(\d+)$/))) return +m[1] - +m[1] * +m[2] / +m[3];
  if ((m = q.match(/^(\d+)% (?:of|от) (\d+)$/))) return +m[2] * +m[1] / 100;
  if ((m = q.match(/^(\d+) − (\d+)%$/))) return +m[1] * (100 - +m[2]) / 100;
  if ((m = q.match(/^(\d+) \+ (\d+)%$/))) return +m[1] * (100 + +m[2]) / 100;
  if (q.includes('=')) {
    const f = q.replace(/−/g, '-').replace(/(\d)x/g, '$1*x').replace(/(\d)\(/g, '$1*(');
    const [l, r] = f.split('='); const fn = new Function('x', `return (${l}) - (${r})`);
    const roots = []; for (let x = 0; x <= 20000; x++) if (Math.abs(fn(x)) < 1e-9) roots.push(x);
    return roots.length === 1 ? roots[0] : NaN;
  }
  return NaN;
}
let n = 0, fails = 0; const pos = [0, 0, 0, 0];
for (const lang of ['ru', 'en']) for (const t of TOPIC_IDS) for (const d of [0, 1, 2]) {
  let ex;
  for (let i = 0; i < 600; i++) {
    const k = makeTask(t, d, lang); n++; ex = k;
    const v = solveText(k.q);
    const qn = (k.q.match(/\d+/g) || []).filter(x => x !== '100');
    const story = k.lines.join(' ');
    const missing = qn.filter(x => !story.includes(x) && !(k.old != null && String(k.old) === x));
    const o = k.opts || [];
    const tagsOk = o.length === 4 && new Set(o).size === 4 && o.every(x => Number.isInteger(x) && x >= 0) && o.filter(x => x === k.ans).length === 1;
    if (tagsOk) pos[o.indexOf(k.ans)]++;
    const bad = !tagsOk || v !== k.ans || !Number.isInteger(k.ans) || k.ans < 0 || !k.why.includes(String(k.ans)) || missing.length;
    if (bad) { fails++; if (fails < 15) console.log('FAIL', lang, t, d, JSON.stringify(k), 'recomputed', v, 'missing', missing); }
  }
  if (lang === 'ru') console.log(t.padEnd(4), d, '|', ex.lines.join(' '), '|', ex.q, '=', ex.ans, '|', ex.why);
}
const tot = pos.reduce((a, b) => a + b, 0), skew = Math.max(...pos) / tot;
console.log('answer tag position share:', pos.map(x => (x / tot * 100).toFixed(1) + '%').join(' '));
if (skew > .3) { fails++; console.log('FAIL answer position is predictable'); }
console.log(fails ? `FAIL ${fails}/${n}` : `OK ${n} tasks`);
process.exit(fails ? 1 : 0);
