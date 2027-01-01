// Rotor homepage prototype. Four rings (Forecast, Replenish, Source, Moona), each tile painted from or screenshotted in the owner's own work.
// Scroll or arrow keys turn the rotor, drag spins a ring, click opens it; Esc closes.
// ?ring=<id> starts on a ring, ?state=open starts it opened, &still freezes the idle spin (for screenshots).
import * as THREE from 'three';

const Q = new URLSearchParams(location.search);
addEventListener('error', (e) => { document.body.dataset.err = String(e.message); });
addEventListener('unhandledrejection', (e) => { document.body.dataset.err = String(e.reason && e.reason.message || e.reason); });
const RING_ID = Q.get('ring') || 'replenish';
const STATE = Q.get('state') || 'home';
const STILL = Q.has('still');
const CALM = STILL || matchMedia('(prefers-reduced-motion: reduce)').matches;   // no idle spin, intro, slideshow or tilt
const $ = (id) => document.getElementById(id);

await Promise.all(['400 100px "Instrument Serif"', 'italic 400 100px "Instrument Serif"', '400 20px "Geist"', '500 20px "Geist"', '600 20px "Geist"', '400 20px "Geist Mono"', '500 20px "Geist Mono"']
  .map((f) => document.fonts.load(f).catch(() => null)));
await document.fonts.ready;

// ------------------------------------------------------------------ palette + canvas helpers
const C = { bg: '#07060c', cream: '#ece8f4', ink: '#0b0a12', gold: '#c9a96e', gold2: '#e6d3a8', orange: '#f2561d', orange2: '#f6a27f',
  lilac: '#c8bfdc', good: '#b9e4c9', fg2: 'rgba(236,232,244,.64)', fg3: 'rgba(236,232,244,.42)', card: '#171426', line: 'rgba(255,255,255,.12)' };
const SERIF = '"Instrument Serif", Georgia, serif', SANS = '"Geist", system-ui, sans-serif', MONO = '"Geist Mono", ui-monospace, monospace';
const rng = (seed) => { let s = (seed * 2654435761) >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
function bgDark(g, w, h) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#13101e'); gr.addColorStop(1, '#0a0912'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
function bgFlat(g, w, h, c) { g.fillStyle = c; g.fillRect(0, 0, w, h); }
function lab(g, t, x, y, color = C.gold2, size = 24) { g.save(); g.font = `500 ${size}px ${MONO}`; g.letterSpacing = `${(size * 0.1).toFixed(1)}px`; g.fillStyle = color; g.textBaseline = 'top'; g.fillText(t.toUpperCase(), x, y); g.restore(); }
function serif(g, t, x, y, size, color, italic = false) { g.save(); g.font = `${italic ? 'italic ' : ''}400 ${size}px ${SERIF}`; g.fillStyle = color; g.textBaseline = 'alphabetic'; g.fillText(t, x, y); const w = g.measureText(t).width; g.restore(); return w; }
function sans(g, t, x, y, size, color, weight = 400) { g.save(); g.font = `${weight} ${size}px ${SANS}`; g.fillStyle = color; g.textBaseline = 'alphabetic'; g.fillText(t, x, y); const w = g.measureText(t).width; g.restore(); return w; }
function pill(g, x, y, w, h, fill, stroke) { g.beginPath(); g.roundRect(x, y, w, h, h / 2); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); } }
function mark(g, x, y, s = 1) { g.save(); g.shadowColor = 'rgba(242,86,29,.8)'; g.shadowBlur = 12; g.fillStyle = C.orange; g.fillRect(x, y, 14 * s, 14 * s); g.restore(); g.fillStyle = C.gold; g.fillRect(x + 14 * s, y + 6 * s, 16 * s, 2 * s); g.fillStyle = C.gold2; g.beginPath(); g.arc(x + 34 * s, y + 7 * s, 4 * s, 0, 7); g.fill(); }

// ------------------------------------------------------------------ PLAN (Battery Forecast Optimizer: ERCOT 2025, team project, real replay data)
const BAT = { game: window.GAME, year: window.YEAR, meta: window.META };
const MAE = [['Ensemble', 8.89], ['XGBoost', 8.98], ['LightGBM', 9.02], ['LASSO', 9.37], ['LSTM', 10.14], ['Naive', 11.61]];
const usd = (v) => '$' + Math.round(v).toLocaleString('en-US');
const usdM = (v) => '$' + (v / 1e6).toFixed(2) + 'M';
const dayTile = (k, label) => (g, w, h) => {
  bgDark(g, w, h); lab(g, label, 30, 28);
  const d = BAT.game[k], A = d.actual, F = d.forecast, P = d.plans.fc_opt;
  sans(g, d.title, 30, 94, 24, C.cream, 500); g.font = `500 24px ${SANS}`; sans(g, `· ${d.label}`, 30 + g.measureText(d.title).width + 10, 94, 20, C.fg3);
  g.font = `400 44px ${SERIF}`; const pw = g.measureText(usd(d.profits.fc_opt)).width; serif(g, usd(d.profits.fc_opt), w - 30 - pw, 104, 44, C.orange2);
  lab(g, 'optimizer', w - 30 - pw - 120, 82, C.fg3, 15);
  const x0 = 46, x1 = w - 30, y0 = 150, y1 = h - 152, bw = (x1 - x0) / 24;
  const mx = Math.max(...A, ...F) * 1.06, X = (i) => x0 + bw * (i + 0.5), Y = (v) => y1 - (v / mx) * (y1 - y0);
  P.forEach((p, i) => { if (Math.abs(p) < 1) return; g.fillStyle = p < 0 ? 'rgba(201,169,110,.06)' : 'rgba(242,86,29,.08)'; g.fillRect(X(i) - bw / 2, y0 - 12, bw, y1 - y0 + 12); });
  g.strokeStyle = C.lilac; g.lineWidth = 2.5; g.setLineDash([8, 7]); g.beginPath(); F.forEach((v, i) => g.lineTo(X(i), Y(v))); g.stroke(); g.setLineDash([]);
  g.strokeStyle = C.cream; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); A.forEach((v, i) => g.lineTo(X(i), Y(v))); g.stroke();
  lab(g, 'real price', x0, 118, C.cream, 15); lab(g, 'our forecast', x0 + 150, 118, C.lilac, 15);
  [['12 am', 0], ['6 am', 6], ['noon', 12], ['6 pm', 18]].forEach(([t, i]) => lab(g, t, X(i) - bw / 2, y1 + 8, C.fg3, 14));
  const yb = h - 70, bh = 40;
  g.strokeStyle = C.line; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, yb); g.lineTo(x1, yb); g.stroke();
  P.forEach((p, i) => { if (Math.abs(p) < 1) return; const hh = (Math.abs(p) / 100) * bh;
    if (p < 0) { g.fillStyle = C.gold; g.fillRect(X(i) - bw / 2 + 3, yb + 2, bw - 6, hh); }
    else { g.save(); g.shadowColor = 'rgba(242,86,29,.8)'; g.shadowBlur = 12; g.fillStyle = C.orange; g.fillRect(X(i) - bw / 2 + 3, yb - hh - 2, bw - 6, hh); g.restore(); } });
  lab(g, 'sell', x1 - 50, yb - 26, C.orange2, 15); lab(g, 'buy', x1 - 44, yb + 10, C.gold2, 15);
};
const bridge = (g, w, h) => {
  bgDark(g, w, h); lab(g, 'Forecast · what each step is worth', 30, 28);
  const m = BAT.meta.year, lo = 2.0e6, hi = 3.5e6, x0 = 40, x1 = w - 40, y0 = 110, y1 = h - 140, Y = (v) => y1 - ((v - lo) / (hi - lo)) * (y1 - y0);
  const cols = [['rule of thumb', lo, m.baseline, 'rgba(236,232,244,.4)', usdM(m.baseline), C.fg2],
    ['+ forecast', m.baseline, m.fc_rule, C.gold, '+$' + Math.round((m.fc_rule - m.baseline) / 1e3) + 'k', C.gold2],
    ['+ optimizer', m.fc_rule, m.fc_opt, C.orange, '+$' + Math.round((m.fc_opt - m.fc_rule) / 1e3) + 'k', C.orange2],
    ['our system', lo, m.fc_opt, C.cream, usdM(m.fc_opt), C.cream]];
  const cw = (x1 - x0) / 4;
  g.strokeStyle = C.lilac; g.lineWidth = 2; g.setLineDash([8, 7]); g.beginPath(); g.moveTo(x0, Y(m.ceiling)); g.lineTo(x1, Y(m.ceiling)); g.stroke(); g.setLineDash([]);
  lab(g, `perfect foresight · ${usdM(m.ceiling)}`, x0, Y(m.ceiling) - 28, C.lilac, 15);
  cols.forEach(([t, a, b, col, val, tc], k) => { const x = x0 + k * cw + 14, bwid = cw - 28;
    g.save(); if (col === C.orange) { g.shadowColor = 'rgba(242,86,29,.8)'; g.shadowBlur = 16; } g.fillStyle = col; g.fillRect(x, Y(b), bwid, Y(a) - Y(b)); g.restore();
    lab(g, val, x, Y(b) - 26, tc, 17); lab(g, t, x, y1 + 12, C.fg3, 14); });
  serif(g, '90.5%', 36, h - 34, 60, C.cream); sans(g, 'of what perfect price knowledge earns', 200, h - 44, 20, C.fg2);
};
const maeBars = (g, w, h) => {
  bgDark(g, w, h); lab(g, 'Forecast · price error by model', 30, 28);
  const x0 = 190, x1 = w - 110, y0 = 100, rh = 50, mx = 12;
  MAE.forEach(([n, v], i) => { const y = y0 + i * rh, best = i === 0, bw = ((x1 - x0) * v) / mx;
    sans(g, n, 40, y + 31, 24, best ? C.cream : C.fg2, best ? 500 : 400);
    g.save(); if (best) { g.shadowColor = 'rgba(242,86,29,.8)'; g.shadowBlur = 14; } g.fillStyle = best ? C.orange : 'rgba(201,169,110,.55)'; g.beginPath(); g.roundRect(x0, y + 10, bw, 28, 6); g.fill(); g.restore();
    lab(g, v.toFixed(2), x0 + bw + 12, y + 14, best ? C.orange2 : C.fg3, 18); });
  lab(g, 'mae, $ per mwh · lower is better', 40, h - 74, C.fg3, 16); lab(g, 'ensemble = lightgbm + lstm, half each', 40, h - 46, C.fg3, 16);
};
const yearTile = (g, w, h) => {
  bgDark(g, w, h); lab(g, 'Forecast · every day of 2025, replayed', 30, 28);
  const Yr = BAT.year, P = Yr.profits.fc_opt, mx = Math.max(...P), x0 = 64, y0 = 92, cw = (w - x0 - 30) / 31, ch = 27, L = Math.log1p(mx / 1000);
  'JFMAMJJASOND'.split('').forEach((c, i) => lab(g, c, 36, y0 + i * ch + 3, C.fg3, 15));
  Yr.dates.forEach((ds, i) => { const mo = +ds.slice(5, 7) - 1, dd = +ds.slice(8, 10) - 1, v = P[i], x = x0 + dd * cw, y = y0 + mo * ch;
    if (v < 0) { g.fillStyle = C.orange; } else { g.fillStyle = `rgba(230,211,168,${(0.07 + 0.9 * Math.log1p(v / 1000) / L).toFixed(3)})`; }
    if (v === mx) { g.save(); g.shadowColor = 'rgba(255,240,210,.95)'; g.shadowBlur = 16; g.fillStyle = '#fff4dc'; }
    g.fillRect(x + 1.5, y + 1.5, cw - 3, ch - 3); if (v === mx) g.restore(); });
  serif(g, usdM(BAT.meta.year.fc_opt), 36, h - 40, 56, C.cream); lab(g, '365 days · 18 lost money', 250, h - 72, C.fg2, 16); lab(g, 'orange = a losing day', 250, h - 46, C.orange2, 16);
};
const bigPlan = (g, w, h) => {
  bgFlat(g, w, h, C.cream); serif(g, 'Forecast', 34, 250, 170, C.ink); mark(g, 40, 300);
  lab(g, 'forecast, then optimize', 40, h - 120, 'rgba(11,10,18,.62)', 24); lab(g, '100 mw · 200 mwh · ercot 2025', 40, h - 80, 'rgba(11,10,18,.62)', 24);
};
const bigBuy = (g, w, h) => {
  bgFlat(g, w, h, C.cream); serif(g, 'Buy low,', 34, 190, 116, C.ink); serif(g, 'sell high.', 34, 306, 116, C.orange, true);
  lab(g, 'can you beat the optimizer? · team project', 40, h - 70, 'rgba(11,10,18,.6)', 19);
};

// ------------------------------------------------------------------ SOURCE (FlowChain)
const proposal = (v) => (g, w, h) => {
  bgDark(g, w, h); lab(g, 'Source · FlowChain assistant', 30, 28);
  g.beginPath(); g.roundRect(30, 76, w - 60, h - 106, 20); g.fillStyle = C.card; g.fill(); g.strokeStyle = C.line; g.lineWidth = 2; g.stroke();
  lab(g, v.tag, 60, 104, C.orange2, 21); serif(g, v.title, 58, 196, 66, C.cream); sans(g, v.sub, 60, 238, 25, C.fg2);
  lab(g, 'why', 60, 280, C.fg3, 19); sans(g, v.why, 120, 300, 24, C.fg2);
  const by = h - 156; pill(g, 60, by, 176, 58, C.cream); sans(g, v.yes, 60 + (176 - g.measureText(v.yes).width) / 2 - 22, by + 37, 25, C.ink, 500);
  pill(g, 252, by, 128, 58, null, 'rgba(236,232,244,.35)'); sans(g, 'Edit', 292, by + 37, 25, C.cream, 500); sans(g, 'Not now', 404, by + 37, 25, C.fg3, 500);
  lab(g, 'nothing changes until you confirm', 60, h - 72, C.fg3, 17);
};
const records = (seed) => (g, w, h) => {
  bgDark(g, w, h); lab(g, 'Source · supplier records', 30, 28);
  const r = rng(seed), rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
  lab(g, 'supplier', 40, 86, C.fg3, 18); lab(g, 'on time', 380, 86, C.fg3, 18); lab(g, 'lead', 560, 86, C.fg3, 18);
  rows.forEach((s, i) => {
    const y = 150 + i * 52, ot = Math.round(78 + r() * 20), lt = Math.round(5 + r() * 9);
    g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(40, y + 16); g.lineTo(w - 40, y + 16); g.stroke();
    g.fillStyle = ot > 92 ? C.good : ot > 85 ? C.gold : C.orange; g.beginPath(); g.arc(48, y - 8, 6, 0, 7); g.fill();
    sans(g, `Supplier ${s}`, 66, y, 26, C.cream); sans(g, `${ot}%`, 380, y, 26, C.fg2); sans(g, `${lt} d`, 560, y, 26, C.fg2);
  });
};
const bigSource = (lines, foot) => (g, w, h) => {
  bgFlat(g, w, h, C.cream); lines.forEach((l, i) => serif(g, l, 36, 150 + i * 104, 104, i === lines.length - 1 ? C.orange : C.ink, i === lines.length - 1));
  lab(g, foot, 40, h - 64, 'rgba(11,10,18,.6)', 20);
};
const poTrack = (g, w, h) => {
  bgDark(g, w, h); lab(g, 'Source · open purchase orders', 30, 28);
  const rows = [['PO-0381', 'Supplier A', 'Received', C.good], ['PO-0385', 'Supplier C', 'Confirmed', C.gold2], ['PO-0388', 'Supplier D', '4 days late', C.orange2], ['PO-0390', 'Supplier B', 'Sent', C.fg2], ['PO-0392', 'Supplier F', 'Waits for a yes', C.lilac]];
  rows.forEach(([po, s, st, col], i) => {
    const y = 140 + i * 72; g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(40, y + 26); g.lineTo(w - 40, y + 26); g.stroke();
    lab(g, po, 40, y - 18, C.fg3, 19); sans(g, s, 200, y, 26, C.cream);
    g.font = `500 21px ${SANS}`; const tw = g.measureText(st).width + 36; pill(g, w - 40 - tw, y - 30, tw, 44, null, col); sans(g, st, w - 40 - tw + 18, y, 21, col, 500);
  });
};

// ------------------------------------------------------------------ FlowChain solver tiles (shown on the Source ring)
// Little math typesetter: [text, kind, color?] with kind r (roman), i (italic), s (italic subscript).
function math(g, x, y, size, toks) {
  for (const [t, k, col] of toks) { const sub = k === 's', s = sub ? size * 0.6 : size;
    g.save(); g.font = `${k === 'r' ? '' : 'italic '}400 ${s}px ${SERIF}`; g.fillStyle = col || C.cream; g.textBaseline = 'alphabetic'; g.fillText(t, x, y + (sub ? size * 0.2 : 0)); x += g.measureText(t).width + (sub ? 2 : 0); g.restore(); }
  return x;
}
const milp = (label) => (g, w, h) => {
  bgDark(g, w, h); lab(g, label, 30, 28);
  const S = 52, gx = 40;
  let x = math(g, gx, 176, S, [['min', 'r', C.gold2], ['q', 's', C.gold2]]); x = math(g, x + 22, 176, S, [['1', 'r'], ['/', 'r', C.fg3], ['N', 'i'], ['  Σ', 'r'], ['s', 's'], ['  cost(', 'r'], ['q', 'i'], [', ', 'r'], ['d', 'i'], ['s', 's'], [')', 'r']]);
  const ix = math(g, gx, 266, S, [['s.t.', 'r', C.fg3]]) + 26;
  math(g, ix, 266, S, [['Σ', 'r'], ['i', 's'], ['  c', 'i'], ['i', 's'], [' q', 'i'], ['i', 's'], ['  ≤  budget', 'r']]);
  math(g, ix, 346, S, [['q', 'i'], ['i', 's'], ['  =  0   or   ', 'r'], ['q', 'i'], ['i', 's'], ['  ≥  MOQ', 'r'], ['i', 's']]);
  lab(g, 'sample-average milp · solved exactly', 40, h - 96, C.gold2, 19); lab(g, 'the model explains · never invents a number', 40, h - 60, C.fg3, 17);
};
const regret = (label) => (g, w, h) => {
  bgDark(g, w, h); lab(g, label, 30, 28);
  serif(g, 'Misread the records,', 34, 150, 56, C.cream); serif(g, 'or optimized poorly?', 34, 212, 56, C.orange2, true);
  const y = 318, nodes = [[110, 'records'], [w / 2, 'state'], [w - 110, 'order']], bw = 156;
  nodes.forEach(([cx, t], k) => { g.beginPath(); g.roundRect(cx - bw / 2, y - 30, bw, 60, 14); g.fillStyle = k === 2 ? 'rgba(242,86,29,.16)' : C.card; g.fill(); g.strokeStyle = k === 2 ? C.orange : 'rgba(236,232,244,.28)'; g.lineWidth = 2; g.stroke();
    g.font = `500 25px ${SANS}`; sans(g, t, cx - g.measureText(t).width / 2, y + 9, 25, C.cream, 500); });
  [[nodes[0][0], nodes[1][0], 'read', 'misreading the state', C.lilac], [nodes[1][0], nodes[2][0], 'solve', 'optimizing poorly', C.orange2]].forEach(([a, b, verb, err, col]) => {
    const xa = a + bw / 2 + 10, xb = b - bw / 2 - 12, mx = (xa + xb) / 2; g.strokeStyle = 'rgba(236,232,244,.55)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(xa, y); g.lineTo(xb, y); g.stroke();
    g.fillStyle = 'rgba(236,232,244,.55)'; g.beginPath(); g.moveTo(xb + 4, y); g.lineTo(xb - 10, y - 8); g.lineTo(xb - 10, y + 8); g.closePath(); g.fill();
    lab(g, verb, mx - (verb.length * 12) / 2, y - 44, C.fg3, 17);
    g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(mx, y + 6); g.lineTo(mx, y + 46); g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(mx, y, 7, 0, 7); g.fill();
    lab(g, err, mx - (err.length * 11.7) / 2, y + 56, col, 16); });
  lab(g, 'abstract · poms 2027 · orlando', 40, h - 52, C.fg3, 17);
};

// ------------------------------------------------------------------ REPLENISH (AI Edge team project: an agent with human approval, M5 stores)
const repHome = (g, w, h) => {
  bgDark(g, w, h); lab(g, '02 · Replenish · the week at a glance', 30, 28);
  serif(g, '14 items will run out within 3 days.', 30, 122, 42, C.cream); serif(g, 'Store moves cover all of them.', 30, 170, 42, C.gold2, true);
  const cols = [['300', 'stock count', '10 stores, 30 items', C.cream, 'rgba(236,232,244,.45)'], ['14', 'will run out', 'within 3 days', C.orange2, C.orange],
    ['13', 'plans', '10 moves, 3 orders', C.gold2, C.gold], ['13', 'to approve', 'nothing sent yet', C.good, C.good]];
  const gw = (w - 60 - 3 * 14) / 4, top = 208, bot = h - 80;
  cols.forEach(([n, t, s, col, bar], k) => { const x = 30 + k * (gw + 14);
    g.beginPath(); g.roundRect(x, top, gw, bot - top, 14); g.fillStyle = C.card; g.fill(); g.strokeStyle = C.line; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = bar; g.fillRect(x + 16, top, gw - 32, 4);
    serif(g, n, x + 18, top + 108, 88, col); sans(g, t, x + 18, top + 156, 21, C.cream, 500); sans(g, s, x + 18, top + 186, 16, C.fg3);
    if (REP.sel === k) { g.save(); g.shadowColor = 'rgba(242,86,29,.8)'; g.shadowBlur = 16; g.strokeStyle = C.orange; g.lineWidth = 3; g.beginPath(); g.roundRect(x, top, gw, bot - top, 14); g.stroke(); g.restore(); }
    if (k < 3) { g.fillStyle = 'rgba(236,232,244,.5)'; const ax = x + gw + 7, ay = (top + bot) / 2; g.beginPath(); g.moveTo(ax + 5, ay); g.lineTo(ax - 4, ay - 7); g.lineTo(ax - 4, ay + 7); g.closePath(); g.fill(); } });
  HIT.rep = cols.map((_, k) => [30 + k * (gw + 14), top, gw, bot - top]);
  lab(g, 'moving instead of buying saves $7,461', 30, h - 54, C.gold2, 17);
};
const replayTile = (g, w, h) => {
  bgDark(g, w, h); lab(g, 'Replenish · replayed on real sales', 30, 28);
  sans(g, '30 items · 10 Walmart stores · April 1–28, 2016', 30, 92, 20, C.fg3);
  serif(g, '−84%', 26, 222, 130, C.orange2); sans(g, 'lost sales, in units', 300, 196, 24, C.fg2);
  const x0 = 30, x1 = w - 30;
  sans(g, 'Do nothing', x0, 304, 22, C.fg2); g.font = `400 20px ${SANS}`; let t = '2,662 units · $6,060'; sans(g, t, x1 - g.measureText(t).width, 304, 20, C.fg2);
  g.fillStyle = 'rgba(200,191,220,.4)'; g.beginPath(); g.roundRect(x0, 316, x1 - x0, 32, 6); g.fill();
  sans(g, 'With the agent’s plan', x0, 400, 22, C.cream, 500);
  const bw = ((x1 - x0) * 437) / 2662; g.save(); g.shadowColor = 'rgba(242,86,29,.85)'; g.shadowBlur = 16; g.fillStyle = C.orange; g.beginPath(); g.roundRect(x0, 412, bw, 32, 6); g.fill(); g.restore();
  sans(g, '437 units · $659', x0 + bw + 16, 436, 20, C.orange2, 500);
  lab(g, 'm5 sales · code decides every quantity', 30, h - 52, C.fg3, 16);
};
const network = (g, w, h) => {
  bgDark(g, w, h); lab(g, 'Replenish · move stock between stores', 30, 28);
  const S = { CA_1: [96, 214], CA_2: [196, 150], CA_3: [212, 300], CA_4: [100, 352], TX_1: [336, 370], TX_2: [392, 250], TX_3: [470, 372], WI_1: [566, 168], WI_2: [684, 214], WI_3: [604, 312] };
  [['CA', 150, 260], ['TX', 400, 330], ['WI', 620, 260]].forEach(([t, x, y]) => { g.save(); g.globalAlpha = 0.07; serif(g, t, x - 90, y + 60, 190, C.cream); g.restore(); });
  const moves = [['CA_2', 'CA_1'], ['CA_2', 'CA_3'], ['CA_1', 'CA_3'], ['TX_2', 'TX_1'], ['TX_2', 'TX_3'], ['WI_3', 'WI_1'], ['WI_3', 'WI_2'], ['WI_1', 'WI_2']];
  moves.forEach(([a, b], k) => { const [ax, ay] = S[a], [bx, by] = S[b], mx = (ax + bx) / 2 + (by - ay) * 0.22, my = (ay + by) / 2 - (bx - ax) * 0.22;
    g.strokeStyle = 'rgba(243,215,160,.16)'; g.lineWidth = 9; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(mx, my, bx, by); g.stroke();
    g.strokeStyle = 'rgba(243,215,160,.85)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(mx, my, bx, by); g.stroke();
    const u = 0.55, px = (1 - u) ** 2 * ax + 2 * (1 - u) * u * mx + u * u * bx, py = (1 - u) ** 2 * ay + 2 * (1 - u) * u * my + u * u * by;
    g.fillStyle = 'rgba(255,236,200,.3)'; g.beginPath(); g.arc(px, py, 7, 0, 7); g.fill(); g.fillStyle = '#fff3dc'; g.beginPath(); g.arc(px, py, 2.6, 0, 7); g.fill(); });
  Object.entries(S).forEach(([n, [x, y]]) => { const src = moves.some(([a]) => a === n);
    g.save(); if (src) { g.shadowColor = 'rgba(242,86,29,.9)'; g.shadowBlur = 16; } g.fillStyle = src ? C.orange : C.cream; g.beginPath(); g.roundRect(x - 8, y - 8, 16, 16, 3); g.fill(); g.restore();
    g.save(); g.font = `500 16px ${MONO}`; g.lineJoin = 'round'; g.strokeStyle = 'rgba(7,6,12,.9)'; g.lineWidth = 5; g.strokeText(n, x + 14, y - 10); g.fillStyle = src ? C.orange2 : C.fg2; g.fillText(n, x + 14, y - 10); g.restore(); });
  lab(g, 'orange = gives stock · example: $0.25 a unit to move, $2.91 to order', 30, h - 46, C.fg3, 14);
};
const approvalTile = (g, w, h) => {
  bgDark(g, w, h); lab(g, 'Replenish · nothing is sent until approved', 30, 28);
  g.beginPath(); g.roundRect(30, 80, w - 60, h - 150, 20); g.fillStyle = C.card; g.fill(); g.strokeStyle = C.line; g.lineWidth = 2; g.stroke();
  lab(g, 'store move · email draft', 60, 108, C.orange2, 18);
  serif(g, 'Move 1,594 units', 58, 200, 66, C.cream); sans(g, 'from TX_2 to TX_1, TX_3 · $938 transport', 60, 244, 23, C.fg2);
  const chain = [['Operator', C.good, true], ['Line manager', C.gold2, false], ['Stores', C.fg3, false]]; let x = 60; const cy = 290;
  chain.forEach(([t, col, done], k) => { g.font = `500 21px ${SANS}`; const tw = g.measureText(t).width + (done ? 64 : 40);
    pill(g, x, cy, tw, 46, done ? 'rgba(185,228,201,.12)' : null, col); sans(g, (done ? '✓  ' : '') + t, x + 20, cy + 30, 21, col, 500); x += tw;
    if (k < 2) { g.fillStyle = 'rgba(236,232,244,.5)'; g.beginPath(); g.moveTo(x + 26, cy + 23); g.lineTo(x + 14, cy + 15); g.lineTo(x + 14, cy + 31); g.closePath(); g.fill(); x += 40; } });
  const by = h - 156; pill(g, 60, by, 168, 56, C.cream); sans(g, 'Approve', 98, by + 36, 24, C.ink, 500); sans(g, 'Return with a comment', 252, by + 36, 22, C.fg3, 500);
  lab(g, 'orders over $1,000 and store moves need the line manager', 34, h - 46, C.fg3, 15);
};
const daysTile = (seed) => (g, w, h) => {
  bgDark(g, w, h); lab(g, 'Replenish · days of stock, item by store', 30, 28);
  const r = rng(seed), n = 26, x0 = 40, x1 = w - 40, y0 = 96, y1 = h - 150, mx = 240, Y = (v) => y1 - (v / mx) * (y1 - y0), bw = (x1 - x0) / n;
  for (let i = 0; i < n; i++) { const q = r(), v = q < 0.2 ? 3 + r() * 34 : q > 0.84 ? 192 + r() * 44 : 48 + r() * 120;
    g.fillStyle = v < 42 ? C.orange : v > 182 ? C.lilac : 'rgba(201,169,110,.6)'; g.fillRect(x0 + i * bw + 3, Y(v), bw - 6, y1 - Y(v)); }
  [[42, C.orange, C.orange2, 'getting low · 42 days'], [182, C.lilac, C.lilac, 'overstock · 182 days']].forEach(([v, c, tc, t]) => {
    g.strokeStyle = c; g.lineWidth = 2; g.setLineDash([8, 7]); g.beginPath(); g.moveTo(x0, Y(v)); g.lineTo(x1, Y(v)); g.stroke(); g.setLineDash([]); lab(g, t, x1 - 250, Y(v) - 26, tc, 15); });
  math(g, 40, h - 66, 42, [['order = max(', 'r'], ['EOQ', 'r', C.gold2], [', ', 'r'], ['MOQ', 'r', C.gold2], [', ', 'r'], ['gap', 'i', C.gold2], [')', 'r']]);
  lab(g, 'in whole cases', 40, h - 44, C.fg3, 15);
};
const xgbTile = (seed) => (g, w, h) => {
  bgDark(g, w, h); lab(g, 'Replenish · our xgboost forecast', 30, 28);
  serif(g, '0.979', 30, 172, 96, C.cream); lab(g, 'lowest mae of six models', 268, 112, C.gold2, 17); lab(g, '30,490 item-store series', 268, 140, C.fg3, 16);
  const r = rng(seed), N = 56, F = 28, x0 = 40, x1 = w - 40, y0 = 220, y1 = h - 70, X = (i) => x0 + ((x1 - x0) * i) / (N + F), mxv = 9, Y = (v) => y1 - (v / mxv) * (y1 - y0), bw = (x1 - x0) / (N + F);
  const lvl = (i) => 2.6 + 1.3 * Math.sin((2 * Math.PI * i) / 7 + 1);
  for (let i = 0; i < N + F; i++) { const v = r() < 0.28 ? 0 : Math.max(0, lvl(i) + (r() - 0.5) * 3.4); if (v > 0.2) { g.fillStyle = i < N ? 'rgba(236,232,244,.5)' : 'rgba(236,232,244,.16)'; g.fillRect(X(i) + 1, Y(v), bw - 2, y1 - Y(v)); } }
  g.strokeStyle = C.gold; g.lineWidth = 3; g.beginPath(); for (let i = N; i < N + F; i++) g.lineTo(X(i) + bw / 2, Y(lvl(i) * 0.82)); g.stroke();
  g.strokeStyle = 'rgba(236,232,244,.35)'; g.lineWidth = 1.5; g.setLineDash([4, 6]); g.beginPath(); g.moveTo(X(N), y0 - 10); g.lineTo(X(N), y1 + 8); g.stroke(); g.setLineDash([]);
  lab(g, 'sold', x0, y1 + 14, C.fg3, 15); lab(g, '28 days ahead', X(N) + 12, y1 + 14, C.gold2, 15);
};
const bigRep = (g, w, h) => {
  bgFlat(g, w, h, C.cream); g.font = `400 170px ${SERIF}`; const s = Math.min(170, (170 * (w - 70)) / g.measureText('Replenish').width);
  serif(g, 'Replenish', 34, 250, s, C.ink); mark(g, 40, 300);
  lab(g, 'an agent with human approval', 40, h - 120, 'rgba(11,10,18,.62)', 24); lab(g, 'team of three · mit 15.071', 40, h - 80, 'rgba(11,10,18,.62)', 24);
};
const bigRep2 = (g, w, h) => {
  bgFlat(g, w, h, C.cream); serif(g, 'Code decides.', 34, 190, 104, C.ink); serif(g, 'People approve.', 34, 300, 104, C.orange, true);
  lab(g, 'the model only writes the words', 40, h - 70, 'rgba(11,10,18,.6)', 20);
};

// ------------------------------------------------------------------ MOVE (Warehouse Network Lab, real model + map)
const MAPPOS = {};
const mapTile = (mask, o = {}) => (g, w, h) => {
  bgDark(g, w, h);
  const M = window.US_MAP, [BX0, BY0, BX1, BY1] = M.bbox, pad = o.pad ?? 34, z = o.zoom || 1;
  const S = Math.min((w - 2 * pad) / (BX1 - BX0), (h - 2 * pad - 36) / (BY1 - BY0)) * z;
  const mw = (BX1 - BX0) * S, mh = (BY1 - BY0) * S, OX = (w - mw) / 2 + (o.dx || 0), OY = (h - mh) / 2 + 22 + (o.dy || 0);
  const sx = (x) => OX + (x - BX0) * S, sy = (y) => OY + (BY1 - y) * S;
  const land = new Path2D();
  for (const ring of M.outline) { for (let k = 0; k < ring.length; k += 2) { const X = sx(ring[k]), Y = sy(ring[k + 1]); if (k) land.lineTo(X, Y); else land.moveTo(X, Y); } land.closePath(); }
  g.save(); g.shadowColor = 'rgba(140,120,220,.35)'; g.shadowBlur = 44; g.fillStyle = '#141828'; g.fill(land); g.restore();
  const gr = g.createLinearGradient(0, OY, 0, OY + mh); gr.addColorStop(0, '#1b2135'); gr.addColorStop(1, '#10131f'); g.fillStyle = gr; g.fill(land);
  g.strokeStyle = 'rgba(236,232,244,.08)'; g.lineWidth = 1; g.lineJoin = 'round';
  for (const b of M.borders) { g.beginPath(); for (let k = 0; k < b.length; k += 2) { const X = sx(b[k]), Y = sy(b[k + 1]); if (k) g.lineTo(X, Y); else g.moveTo(X, Y); } g.stroke(); }
  g.strokeStyle = 'rgba(236,232,244,.22)'; g.lineWidth = 1.3; g.stroke(land);
  const e = evaluate(mask); g.lineCap = 'round';
  e.assign.forEach((a, i) => {
    const m = METROS[i], s = SITES[a.j], ax = sx(s.x), ay = sy(s.y), bx = sx(m.x), by = sy(m.y);
    g.strokeStyle = 'rgba(243,215,160,.13)'; g.lineWidth = 9 * Math.sqrt(z); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
    g.strokeStyle = 'rgba(243,215,160,.88)'; g.lineWidth = (1.4 + Math.min(2.2, m.tl / 80)) * Math.sqrt(z); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
    for (let k = 0; k < 2; k++) { const u = (0.28 + 0.42 * k + i * 0.13) % 1, px = ax + (bx - ax) * u, py = ay + (by - ay) * u;
      g.fillStyle = 'rgba(255,236,200,.24)'; g.beginPath(); g.arc(px, py, 5.5, 0, 7); g.fill(); g.fillStyle = '#fff3dc'; g.beginPath(); g.arc(px, py, 2, 0, 7); g.fill(); }
  });
  METROS.forEach((m) => { const x = sx(m.x), y = sy(m.y), r = (2 + Math.sqrt(m.pop / 1e6) * 1.1) * Math.sqrt(z);
    const gg = g.createRadialGradient(x, y, 0, x, y, r * 6); gg.addColorStop(0, 'rgba(243,215,160,.55)'); gg.addColorStop(1, 'rgba(243,215,160,0)');
    g.fillStyle = gg; g.beginPath(); g.arc(x, y, r * 6, 0, 7); g.fill(); g.fillStyle = '#fff4dc'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
  SITES.forEach((s, j) => {
    const x = sx(s.x), y = sy(s.y), q = 16;
    if (has(mask, j)) {
      g.save(); g.shadowColor = 'rgba(242,86,29,.95)'; g.shadowBlur = 24; g.fillStyle = C.orange; g.beginPath(); g.roundRect(x - q / 2, y - q / 2, q, q, 3); g.fill(); g.restore();
      g.fillStyle = '#ffd6c2'; g.fillRect(x - q / 2 + 3, y - q / 2 + 3, q - 6, 2.5);
      if (o.names) { g.save(); g.font = `500 17px ${MONO}`; g.lineJoin = 'round'; g.strokeStyle = 'rgba(7,6,12,.9)'; g.lineWidth = 5; const nw = g.measureText(s.name).width, nx = x + 14 + nw > w - 16 ? x - 14 - nw : x + 14; g.strokeText(s.name, nx, y - 12); g.fillStyle = C.orange2; g.fillText(s.name, nx, y - 12); g.restore(); }
    } else if (o.candidates) {
      g.strokeStyle = 'rgba(230,211,168,.4)'; g.lineWidth = 1.4; g.beginPath(); g.arc(x, y, 19, 0, 7); g.stroke();
      g.fillStyle = 'rgba(7,6,12,.88)'; g.fillRect(x - 8, y - 8, 16, 16); g.setLineDash([3, 3]); g.strokeStyle = 'rgba(236,232,244,.85)'; g.lineWidth = 1.5; g.strokeRect(x - 7.5, y - 7.5, 15, 15); g.setLineDash([]);
    }
    if (o.track && s.name === o.track) MAPPOS[o.key || 'site'] = [x, y];
  });
  if (o.sites) MAPPOS.sites = SITES.map((s) => [sx(s.x), sy(s.y)]);
  if (o.label) lab(g, o.label, 30, 28);
};
const ucurve = (g, w, h) => {
  bgDark(g, w, h); lab(g, 'Move · weekly cost vs warehouses', 30, 28);
  const ks = [1, 2, 3, 4, 5, 6, 7, 8], vals = ks.map((k) => SOL.byK[k].total), mn = Math.min(...vals) * 0.9, mx = Math.max(...vals);
  const x0 = 70, x1 = w - 50, y0 = 120, y1 = h - 90, X = (k) => x0 + ((x1 - x0) * (k - 1)) / 7, Y = (v) => y1 - ((v - mn) / (mx - mn)) * (y1 - y0);
  g.beginPath(); ks.forEach((k, i) => g.lineTo(X(k), Y(vals[i]))); g.lineTo(X(8), y1 + 10); g.lineTo(X(1), y1 + 10); g.closePath();
  const ag = g.createLinearGradient(0, y0, 0, y1); ag.addColorStop(0, 'rgba(201,169,110,.28)'); ag.addColorStop(1, 'rgba(201,169,110,0)'); g.fillStyle = ag; g.fill();
  g.strokeStyle = C.gold; g.lineWidth = 3.5; g.lineJoin = 'round'; g.beginPath(); ks.forEach((k, i) => g.lineTo(X(k), Y(vals[i]))); g.stroke();
  ks.forEach((k, i) => { const best = k === BEST.k; g.save(); if (best) { g.shadowColor = 'rgba(242,86,29,.9)'; g.shadowBlur = 18; } g.fillStyle = best ? C.orange : C.gold2; g.beginPath(); g.arc(X(k), Y(vals[i]), best ? 10 : 6, 0, 7); g.fill(); g.restore();
    lab(g, String(k), X(k) - 6, y1 + 34, best ? C.cream : C.fg3, 20); });
  lab(g, `best · ${money(BEST.total)}`, X(BEST.k) + 18, Y(BEST.total) - 44, C.orange2, 20);
  sans(g, 'Too few: long drives', X(1) + 18, Y(vals[0]) + 12, 21, C.fg3); sans(g, 'Too many: rent', X(8) - 170, Y(vals[7]) - 22, 21, C.fg3);
};
const n255 = (g, w, h) => {
  bgDark(g, w, h); serif(g, '255', 30, 220, 200, C.cream); lab(g, 'networks · every one checked', 36, 244, C.fg3, 20);
  const all = []; for (let m = 1; m <= 255; m++) all.push(evaluate(m).total); const sorted = [...all].sort((a, b) => a - b);
  const cols = 17, cell = 15, gp = 7, gx = w - cols * (cell + gp) - 30, gy = h - 15 * (cell + gp) - 26;
  for (let m = 1; m <= 255; m++) { const i = m - 1, c = i % cols, r = Math.floor(i / cols), rank = sorted.indexOf(all[i]) / 254, x = gx + c * (cell + gp), y = gy + r * (cell + gp);
    if (m === BEST.mask) { g.save(); g.shadowColor = 'rgba(242,86,29,.95)'; g.shadowBlur = 16; g.fillStyle = C.orange; g.fillRect(x - 2, y - 2, cell + 4, cell + 4); g.restore(); }
    else { g.fillStyle = `rgba(230,211,168,${(0.08 + 0.5 * (1 - rank) ** 3).toFixed(3)})`; g.fillRect(x, y, cell, cell); } }
  lab(g, 'lab · exact search', 36, h - 44, C.gold2, 18);
};
const bigMove = (g, w, h) => {
  bgFlat(g, w, h, C.cream); serif(g, 'Move', 34, 250, 180, C.ink); mark(g, 40, 300);
  lab(g, '20 metros · 8 sites', 40, h - 120, 'rgba(11,10,18,.62)', 24); lab(g, '$2.27 per truck-mile', 40, h - 80, 'rgba(11,10,18,.62)', 24);
};

// ------------------------------------------------------------------ DECIDE (Ask, Check, or Order?)
const tree = (g, w, h) => {
  bgDark(g, w, h); lab(g, 'Decide · value of information', 30, 28);
  const rx = 120, ry = h / 2 + 20, ends = [['Ask', 'a question to the supplier', 0.3], ['Check', 'a record in the system', 0.55], ['Order', 'act on what you know', 0.8]];
  ends.forEach(([t, s, f]) => { const ey = h * f + 8; g.strokeStyle = 'rgba(200,191,220,.7)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(rx + 34, ry); g.bezierCurveTo(rx + 140, ry, rx + 120, ey, 330, ey); g.stroke();
    g.fillStyle = t === 'Order' ? C.orange : C.lilac; g.beginPath(); g.arc(330, ey, 8, 0, 7); g.fill(); serif(g, t, 356, ey + 14, 60, C.cream); lab(g, s, 358, ey + 24, C.fg3, 16); });
  g.strokeStyle = C.lilac; g.lineWidth = 2.5; g.beginPath(); g.arc(rx, ry, 34, 0, 7); g.stroke(); serif(g, '?', rx - 12, ry + 20, 58, C.lilac, true);
};
const decomp = (g, w, h) => {
  bgDark(g, w, h); lab(g, 'Decide · gap to the best policy', 30, 28);
  serif(g, 'What was missing,', 34, 170, 58, C.cream); serif(g, 'and what went unused.', 34, 232, 58, C.lilac, true);
  const x0 = 40, x1 = w - 40, y = 300, hh = 46, cut = x0 + (x1 - x0) * 0.56;
  g.fillStyle = C.lilac; g.beginPath(); g.roundRect(x0, y, cut - x0 - 4, hh, [8, 0, 0, 8]); g.fill();
  g.fillStyle = C.orange; g.beginPath(); g.roundRect(cut + 4, y, x1 - cut - 4, hh, [0, 8, 8, 0]); g.fill();
  lab(g, 'missing information', x0, y + hh + 22, C.lilac, 19); lab(g, 'poor use', cut + 4, y + hh + 22, C.orange2, 19);
  lab(g, 'vs a bayes-optimal policy', x0, h - 52, C.fg3, 18);
};
const cargo = (g, w, h) => {
  bgDark(g, w, h); lab(g, 'Decide · air cargo after a delay', 30, 28);
  const a = [90, h - 130], b = [w - 110, h - 170];
  g.strokeStyle = 'rgba(200,191,220,.75)'; g.lineWidth = 2.5; g.setLineDash([10, 9]); g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(w / 2, 60, ...b); g.stroke(); g.setLineDash([]);
  for (const p of [a, b]) { g.fillStyle = C.cream; g.beginPath(); g.arc(p[0], p[1], 9, 0, 7); g.fill(); }
  const cx = w / 2 + 10, cy = 210; g.strokeStyle = C.orange; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 44, 0, 7); g.stroke();
  g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy - 28); g.moveTo(cx, cy); g.lineTo(cx + 22, cy + 8); g.stroke();
  lab(g, '+3 h', cx + 58, cy - 12, C.orange2, 24); sans(g, 'Re-plan after a flight delay.', 60, h - 56, 26, C.fg2);
};
const bigDecide = (g, w, h) => {
  bgFlat(g, w, h, C.cream); serif(g, 'Ask, check,', 34, 190, 110, C.ink); serif(g, 'or order?', 34, 300, 110, C.orange, true);
  lab(g, 'working paper · with c. wang', 40, h - 70, 'rgba(11,10,18,.6)', 20);
};

// ------------------------------------------------------------------ MOONA
const moon = (seed) => (g, w, h) => {
  bgDark(g, w, h); const r = rng(seed);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(236,232,244,${(0.15 + r() * 0.6).toFixed(2)})`; g.beginPath(); g.arc(r() * w, r() * h, r() * 1.8 + 0.4, 0, 7); g.fill(); }
  const cx = w * 0.58, cy = h * 0.52, R = 130; const halo = g.createRadialGradient(cx, cy, R * 0.6, cx, cy, R * 2.6); halo.addColorStop(0, 'rgba(200,191,220,.35)'); halo.addColorStop(1, 'rgba(200,191,220,0)');
  g.fillStyle = halo; g.beginPath(); g.arc(cx, cy, R * 2.6, 0, 7); g.fill();
  const disc = g.createRadialGradient(cx - 40, cy - 40, 10, cx, cy, R); disc.addColorStop(0, '#f6f1ff'); disc.addColorStop(1, '#b9aed6'); g.fillStyle = disc; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  g.fillStyle = 'rgba(13,11,22,.86)'; g.beginPath(); g.arc(cx + 58, cy - 26, R * 0.96, 0, 7); g.fill();
  lab(g, 'Moona · moona.fun', 30, 28, C.lilac);
};
const tarot = (g, w, h) => {
  bgDark(g, w, h); lab(g, 'Moona · a reading', 30, 28, C.lilac);
  [[-0.16, -70, 0.35], [0.14, 70, 0.35], [0, 0, 1]].forEach(([rot, dx, a]) => {
    g.save(); g.translate(w / 2 + dx, h / 2 + 30); g.rotate(rot); g.globalAlpha = a; g.beginPath(); g.roundRect(-95, -165, 190, 330, 14); g.fillStyle = '#1b1730'; g.fill();
    g.strokeStyle = C.lilac; g.lineWidth = 2.5; g.stroke(); g.beginPath(); g.roundRect(-80, -150, 160, 300, 8); g.strokeStyle = 'rgba(200,191,220,.4)'; g.lineWidth = 1.5; g.stroke();
    if (a === 1) { g.fillStyle = C.gold2; g.beginPath(); for (let k = 0; k < 10; k++) { const rr = k % 2 ? 18 : 46, t = (k * Math.PI) / 5 - Math.PI / 2; g.lineTo(Math.cos(t) * rr, Math.sin(t) * rr - 20); } g.closePath(); g.fill();
      g.font = `500 17px ${MONO}`; g.letterSpacing = '2px'; g.fillStyle = C.lilac; g.textAlign = 'center'; g.fillText('THE STAR', 0, 110); }
    g.restore();
  });
};
const chat = (g, w, h) => {
  bgDark(g, w, h); lab(g, 'Moona · conversation', 30, 28, C.lilac);
  g.beginPath(); g.roundRect(34, 90, w - 68, 210, 24); g.fillStyle = C.card; g.fill(); g.strokeStyle = 'rgba(200,191,220,.35)'; g.lineWidth = 2; g.stroke();
  serif(g, 'The Star, upright.', 62, 168, 50, C.cream); serif(g, 'What would you like more of', 62, 226, 42, C.fg2); serif(g, 'this week?', 62, 274, 42, C.lilac, true);
  let x = 40; for (const t of ['Calm', 'Focus', 'Courage']) { g.font = `500 24px ${SANS}`; const tw = g.measureText(t).width + 44; pill(g, x, 330, tw, 52, null, 'rgba(236,232,244,.35)'); sans(g, t, x + 22, 364, 24, C.cream, 500); x += tw + 12; }
  lab(g, 'en · 中文 · 日本語 · +8 languages', 40, h - 60, C.fg3, 19);
};
const bigMoona = (g, w, h) => {
  bgFlat(g, w, h, C.lilac); serif(g, 'Moona', 34, 250, 180, C.ink); serif(g, 'tarot, the sky, and a book of stars', 40, 320, 44, 'rgba(11,10,18,.7)', true);
  lab(g, 'designed, built and shipped solo', 40, h - 70, 'rgba(11,10,18,.6)', 20);
};

// ------------------------------------------------------------------ rings
const NT = 8, TW = 768, TH = 538, GAP = 10;
// Real screens of the two apps: shown in a window when the ring is open, and painted on the rotor tiles.
const SHOTS = {
  plan: { name: 'Can you beat the optimizer?', items: [
    { src: 'shots/forecast-play.jpg', t: 'Play', c: 'On a phone: read tomorrow’s price forecast, tap Buy or Sell for each hour, then see what the orders earn at the real prices.' },
    { src: 'shots/forecast-race.jpg', t: 'The race', c: 'On the class screen, four strategies run the same real day hour by hour, from copying yesterday to perfect hindsight.' },
    { src: 'shots/forecast-split.jpg', t: 'Where it pays', c: 'Our forecast plus the optimizer keeps 91% of the perfect-hindsight profit, from a forecast made the day before.' },
    { src: 'shots/forecast-any.jpg', t: 'Any day of 2025', c: 'Pick any day of 2025 and drag the dashed forecast. The optimizer re-plans at once and is paid the real prices.' }] },
  replenish: { name: 'Replenish', items: [
    { src: 'shots/rep-home.jpg', t: 'Home', c: 'The week at a glance: what runs out, the cheaper fix, and what waits for approval.' },
    { src: 'shots/rep-inbox.jpg', t: 'Inbox', c: 'Every email waits for a person. Orders over $1,000 go to a manager next.' },
    { src: 'shots/rep-reply.jpg', t: 'Supplier reply', c: 'The model reads the reply, code checks it, and the store update waits for a yes.' }] },
  moona: { name: 'MOONA', items: [
    { src: 'shots/moona-home.jpg', t: 'Ask', c: 'Ask anything. The companion answers in your language and remembers what you told it.' },
    { src: 'shots/moona-tarot.jpg', t: 'Tarot', c: 'Hold to shuffle, then draw one card, three, a relationship spread, or A or B.' },
    { src: 'shots/moona-today.jpg', t: 'Today', c: 'Today’s sky for your sign. Drag the Moon to see two weeks either side.' },
    { src: 'shots/moona-learn.jpg', t: 'Book of Night', c: 'The Book of Night: a star encyclopedia of signs, planets and the Moon. Search it, or open the cover and turn the pages.' }] },
  source: { name: 'FlowChain', items: [
    { src: 'shots/flowchain-today.jpg', t: 'Today', c: 'Today’s work: every late order, invoice and reorder in one list, with how late each one is.' },
    { src: 'shots/flowchain-assistant.jpg', t: 'Assistant', c: 'The assistant lines up the next step for each item: a follow-up to copy, an order to create. Nothing happens until you click.' },
    { src: 'shots/flowchain-reorder.jpg', t: 'Reorder list', c: 'What to order next, the soonest first, with stock against the reorder point. Nothing is ordered until you submit a request.' },
    { src: 'shots/flowchain-orders.jpg', t: 'Purchase orders', c: 'Every open order says whether it is late, by how many days, and what is still to receive.' }] },
};
// Rotor tiles use 800px thumbnails (shots/t/), loaded in the background: a tile repaints when its picture arrives.
// The gallery and the lightbox use the full-size screenshots, fetched when a project opens.
const IMG = {}, thumbOf = (src) => src.replace('shots/', 'shots/t/');
let LIVE = false; const DIRTY = new Set();
function thumb(src) {
  if (IMG[src]) return IMG[src];
  const im = new Image(); im.decoding = 'async'; IMG[src] = im;
  im.ready = new Promise((res) => { im.onload = () => { res(); if (LIVE) { if (!DIRTY.size) requestAnimationFrame(repaintLoaded); DIRTY.add(src); } }; im.onerror = () => res(); });
  return im;   // fetched later, the first ring's pictures first
}
function fetchThumb(src, low = false) { const im = IMG[src]; if (!im.getAttribute('src')) { if (low) im.fetchPriority = 'low'; im.src = thumbOf(src); } return im.ready; }
function repaintLoaded() {
  RINGS.forEach((r, i) => { const ks = r.tiles.map((p, k) => (DIRTY.has(p.src) ? k : -1)).filter((k) => k >= 0); if (!ks.length) return;
    if (i === S.opened) paintRing(i, true); else { ks.forEach((k) => paintTile(r.cv, r.tiles[k], k)); r.tex.needsUpdate = true; } });
  DIRTY.clear();
}
const shotTile = (src, label) => { thumb(src); const paint = (g, w, h) => {
  bgDark(g, w, h); lab(g, label, 28, 24, C.gold2, 19);
  const im = IMG[src], x = 24, y = 58, iw = w - 48, ih = h - y - 22, ok = im.complete && im.naturalWidth;
  g.save(); g.beginPath(); g.roundRect(x, y, iw, ih, 12); g.clip(); g.fillStyle = ok ? '#f6f5f2' : '#17141f'; g.fillRect(x, y, iw, ih);
  if (ok) { const k = Math.max(iw / im.naturalWidth, ih / im.naturalHeight); g.imageSmoothingQuality = 'high'; g.drawImage(im, x, y, im.naturalWidth * k, im.naturalHeight * k); }
  else { g.fillStyle = 'rgba(255,255,255,.05)'; [[0, 0, 0.17, 1], [0.21, 0, 0.42, 0.1], [0.21, 0.16, 0.79, 0.34], [0.21, 0.56, 0.79, 0.44]].forEach(([a, b, c, d]) => { g.beginPath(); g.roundRect(x + 16 + a * (iw - 32), y + 16 + b * (ih - 32), c * (iw - 32), d * (ih - 32) - 10, 8); g.fill(); }); }
  g.restore(); g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x, y, iw, ih, 12); g.stroke();
}; paint.src = src; return paint; };
const EFF_ONLY = 1 << SITES.findIndex((s) => s.name === 'Effingham');
const P1 = { tag: 'Draft · purchase request', title: 'Order 240 units', sub: 'from Supplier B · arrives in 9 days', why: 'Stock runs out in 6 days.', yes: 'Confirm' };
const P2 = { tag: 'Draft · supplier follow-up', title: 'Chase PO-0388?', sub: 'Supplier D · 4 days late', why: 'Two orders wait on it.', yes: 'Send' };

// Game state behind the opened rings.
const GAME = { mask: EFF_ONLY, touched: false };                                  // Move: beat the solver
const PLAY = { day: 0, actions: new Array(24).fill(0), settled: false };          // Plan: pick the hours
const REP = { sel: -1 };                                                          // Replenish: chosen column
const HIT = {};                                                                   // tile-local hit areas, filled by the painters

const movePlay = (g, w, h) => mapTile(GAME.mask, { names: true, candidates: true, track: 'Inland Empire', key: 'ie', sites: true, label: '04 · Move · beat the solver' })(g, w, h);
const dayPlay = (g, w, h) => {
  const d = BAT.game[PLAY.day], A = d.actual, F = d.forecast, sim = Core.simulate(PLAY.actions), opt = Core.netToCD(d.plans.fc_opt);
  bgDark(g, w, h); lab(g, '01 · Forecast · your turn', 30, 28);
  sans(g, d.title, 30, 94, 24, C.cream, 500); g.font = `500 24px ${SANS}`; sans(g, `· ${d.label}`, 30 + g.measureText(d.title).width + 10, 94, 20, C.fg3);
  const x0 = 46, x1 = w - 30, y0 = 150, y1 = h - 152, bw = (x1 - x0) / 24, X = (i) => x0 + bw * (i + 0.5);
  const mx = Math.max(...F, ...(PLAY.settled ? A : [])) * 1.06, Y = (v) => y1 - (v / mx) * (y1 - y0);
  for (let i = 0; i < 24; i++) { const a = PLAY.actions[i]; g.fillStyle = a === 1 ? 'rgba(201,169,110,.16)' : a === 2 ? 'rgba(242,86,29,.18)' : i % 2 ? 'rgba(255,255,255,.025)' : 'rgba(255,255,255,0)'; g.fillRect(x0 + i * bw, y0 - 12, bw, h - 20 - (y0 - 12)); }
  g.strokeStyle = C.lilac; g.lineWidth = 2.5; g.setLineDash([8, 7]); g.beginPath(); F.forEach((v, i) => g.lineTo(X(i), Y(v))); g.stroke(); g.setLineDash([]);
  if (PLAY.settled) { g.strokeStyle = C.cream; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); A.forEach((v, i) => g.lineTo(X(i), Y(v))); g.stroke(); }
  { let lx = x0; for (const [t, c] of PLAY.settled ? [['real price', C.cream], ['our forecast', C.lilac], ['outline = the optimizer', C.fg2]] : [['our forecast', C.lilac]]) { lab(g, t, lx, 118, c, 15); g.font = `500 15px ${MONO}`; lx += g.measureText(t.toUpperCase()).width + t.length * 1.6 + 34; } }
  [['12 am', 0], ['6 am', 6], ['noon', 12], ['6 pm', 18]].forEach(([t, i]) => lab(g, t, X(i) - bw / 2, y1 + 8, C.fg3, 14));
  const yb = h - 70, bh = 40;
  g.strokeStyle = C.line; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, yb); g.lineTo(x1, yb); g.stroke();
  for (let i = 0; i < 24; i++) {
    if (PLAY.settled) { g.strokeStyle = 'rgba(236,232,244,.45)'; g.lineWidth = 1.5; if (opt.c[i] > 1) g.strokeRect(X(i) - bw / 2 + 3, yb + 2, bw - 6, (opt.c[i] / 100) * bh); if (opt.d[i] > 1) g.strokeRect(X(i) - bw / 2 + 3, yb - 2 - (opt.d[i] / 100) * bh, bw - 6, (opt.d[i] / 100) * bh); }
    if (sim.c[i] > 0.5) { g.fillStyle = C.gold; g.fillRect(X(i) - bw / 2 + 5, yb + 2, bw - 10, (sim.c[i] / 100) * bh); }
    if (sim.d[i] > 0.5) { g.save(); g.shadowColor = 'rgba(242,86,29,.8)'; g.shadowBlur = 12; g.fillStyle = C.orange; g.fillRect(X(i) - bw / 2 + 5, yb - 2 - (sim.d[i] / 100) * bh, bw - 10, (sim.d[i] / 100) * bh); g.restore(); }
    if (sim.flag[i]) lab(g, sim.flag[i], X(i) - 14, yb - 22, C.fg3, 11);
  }
  lab(g, 'sell', x1 - 50, yb - 26, C.orange2, 15); lab(g, 'buy', x1 - 44, yb + 10, C.gold2, 15);
  HIT.plan = { x0, bw, top: y0 - 12, bottom: h - 20 };
};

const RINGS = [
  { id: 'plan', turn: 0.38, tiles: [shotTile('shots/forecast-play.jpg', '01 · Forecast · can you beat the optimizer?'), shotTile('shots/forecast-race.jpg', 'Forecast · the race'), bigPlan, shotTile('shots/forecast-any.jpg', 'Forecast · any day of 2025'), shotTile('shots/forecast-split.jpg', 'Forecast · where the money came from'), bigBuy, shotTile('shots/forecast-receipt.jpg', 'Forecast · your receipt'), yearTile] },
  { id: 'replenish', turn: 0.16, tiles: [shotTile('shots/rep-home.jpg', '02 · Replenish · home'), replayTile, bigRep, shotTile('shots/rep-inbox.jpg', 'Replenish · inbox'), network, shotTile('shots/rep-reply.jpg', 'Replenish · a supplier reply'), bigRep2, xgbTile(4)] },
  { id: 'source', turn: -0.34, tiles: [shotTile('shots/flowchain-today.jpg', '03 · Source · FlowChain today'), shotTile('shots/flowchain-orders.jpg', 'Source · open purchase orders'), bigSource(['Proposes.', 'Waits.', 'Acts.'], 'flowchain · uci online retail · m5'), shotTile('shots/flowchain-assistant.jpg', 'Source · the assistant'), milp('Source · flowchain order plan'), shotTile('shots/flowchain-reorder.jpg', 'Source · the reorder list'), regret('Source · flowchain · where regret comes from'), bigSource(['Confirm', 'first.'], 'every write needs a yes')] },
  /* Hidden for now (owner, 2026-12-18); put back with their COPY, CALLOUT, tabs and list items.
  { id: 'move', turn: 0.2, play: movePlay, tiles: [mapTile(BEST.mask, { names: true, label: '04 · Move · warehouse network lab' }), ucurve, n255, bigMove,
      mapTile(BEST.mask, { zoom: 2.3, dx: -420, dy: 120, label: 'Move · the east coast', names: true }), mapTile(SOL2.best.mask, { label: 'Move · 2-day promise · 5 sites' }), ucurve, n255] },
  { id: 'decide', turn: 0.46, tiles: [tree, decomp, bigDecide, cargo, tree, decomp, cargo, bigDecide] }, */
  { id: 'moona', turn: -0.22, tiles: [shotTile('shots/moona-home.jpg', '04 · Moona · ask anything'), shotTile('shots/moona-learn.jpg', 'Moona · The Book of Night'), shotTile('shots/moona-tarot.jpg', 'Moona · a tarot draw'), bigMoona, shotTile('shots/moona-today.jpg', 'Moona · today’s sky'), shotTile('shots/moona-journal.jpg', 'Moona · your journal'), shotTile('shots/moona-home-zh.jpg', 'Moona · the stars are listening'), bigMoona] },
];
const FRONT = (0.5 - 0.04) / NT - 0.5;                       // texture offset that puts tile 0 head-on
const START = Math.max(0, RINGS.findIndex((r) => r.id === RING_ID));
RINGS[START].turn = -0.04;
// Wait briefly for the first ring's pictures so it does not appear empty; the rest arrive while it spins.
const srcsOf = (i) => RINGS[i].tiles.filter((p) => p.src).map((p) => p.src);
const nearFirst = RINGS.map((_, i) => i).sort((a, b) => Math.abs(a - START) - Math.abs(b - START));   // START, then its neighbours
const firstShots = (STILL ? nearFirst.flatMap(srcsOf) : srcsOf(START)).map((src) => fetchThumb(src));
await Promise.race([Promise.all(firstShots), new Promise((r) => setTimeout(r, STILL ? 20000 : 1500))]);
nearFirst.slice(1).flatMap(srcsOf).forEach((src) => fetchThumb(src, true));
Promise.all(Object.values(IMG).map((im) => im.ready)).then(() => { document.body.dataset.shots = '1'; });
function paintTile(cv, painter, k) { const g = cv.getContext('2d'), x = k * TW; g.fillStyle = C.bg; g.fillRect(x, 0, TW, TH);
  g.save(); g.beginPath(); g.rect(x + GAP / 2, 0, TW - GAP, TH); g.clip(); g.translate(x + GAP / 2, 0); painter(g, TW - GAP, TH, k); g.restore(); }
function paintRing(i, opened = false) {
  const r = RINGS[i], cv = r.cv;
  r.tiles.forEach((p, k) => paintTile(cv, k === 0 && opened && r.play ? r.play : p, k));
  if (opened) { const g = cv.getContext('2d'); g.fillStyle = 'rgba(7,6,12,.9)'; g.fillRect(TW, 0, TW * (NT - 1), TH); } // only the front tile stays lit
  if (r.tex) r.tex.needsUpdate = true;
}
function repaintFront(i) { const r = RINGS[i]; paintTile(r.cv, r.play || r.tiles[0], 0); r.tex.needsUpdate = true; }

const RIBBONS = ['MILP • stochastic optimization • sample average approximation', 'Value of information • Bayes-optimal policies • decisions under uncertainty', 'LLM agents • tool use • human in the loop • time-series forecasting'];
const CALLOUT = { plan: '01 · Forecast — Can you beat the optimizer?', replenish: '02 · Replenish — An agent with human approval', source: '03 · Source — FlowChain', move: '04 · Move — Warehouse Network Lab', decide: '05 · Decide — Ask, check, or order?', moona: '04 · Moona' };
// What each ring says once it is opened: one line (plain and technical), three numbers, one button, one credit line.
const COPY = {
  plan: { n: '01 · Forecast', h: 'Can you beat the optimizer?', p: 'Forecast tomorrow’s electricity prices, then decide when a battery buys and sells. Play a real 2025 day against the optimizer.',
    t: 'A LightGBM + LSTM blend forecasts 24 hourly ERCOT prices the morning before (MAE $8.89/MWh). A mixed-integer program schedules a 100 MW / 200 MWh battery with 90% round trip and $5/MWh wear, replayed on every day of 2025.',
    facts: [['$3.05M', 'earned in 2025'], ['90.5%', 'of perfect foresight'], ['+$674k', 'over a rule of thumb']], cta: 'Play the full game →', href: 'https://kimchen001.github.io/battery-forecast-optimizer/', credit: 'MIT 15.774 AI for Operations · team project · code by me' },
  replenish: { n: '02 · Replenish', h: 'An agent with human approval', p: 'An AI agent reads a store team’s weekly stock count, finds what will run out, picks the cheaper fix, moving stock or ordering, and drafts every email. People approve what goes out.',
    t: 'Next.js and FastAPI. An XGBoost forecast feeds a day-by-day stock projection; stores above 10 days of stock give when a move costs less than buying, otherwise orders are max(EOQ, MOQ, gap) in whole cases. The LLM only matches columns and words emails, and a check rejects any number not in the plan.',
    facts: [['−84%', 'lost sales, replayed'], ['10 × 30', 'stores × items'], ['$7,461', 'saved by moving stock']], cta: 'See how it works →', href: 'https://github.com/KimChen001/m5-replenishment-agent', credit: 'MIT 15.071 The AI Edge · team project · code by me' },
  source: { n: '03 · Source', h: 'FlowChain', p: 'A purchasing and inventory system with an AI assistant built in. It prepares the next step for every late order, invoice and reorder; nothing is created or sent until a person clicks.',
    t: 'One agent loop with read tools over the records and confirm cards for every write. Order quantities come from a sample-average mixed-integer program solved exactly; the language model explains them and never makes up the numbers.',
    facts: [['2027', 'POMS abstract accepted'], ['MILP', 'solved exactly'], ['UCI · M5', 'public retail data']], cta: 'See the showcase →', href: 'https://github.com/KimChen001/flowchain-showcase', credit: 'Independent project' },
  move: { n: '04 · Move', h: 'Warehouse Network Lab', p: 'How many warehouses, and where? Open dashed sites on the map and try to beat the solver.',
    t: 'Uncapacitated facility location: each metro goes to its nearest open site; minimise weekly rent plus truck-miles × $2.27 × loads, with road miles = 1.2 × straight line. Eight sites give 255 networks, all checked exactly.',
    facts: [['255', 'networks checked'], ['$1.84M', 'cheapest week'], ['2 days', 'promise test']], cta: 'Show the answer', credit: 'Independent project · three.js' },
  decide: { n: '05 · Decide', h: 'Ask, check, or order?', p: 'A benchmark that prices every question and record check exactly, then shows where language agents lose value: missing information, or poor use of it.',
    t: 'Every question and record check is valued against a Bayes-optimal policy, in replenishment and in air-cargo re-planning after flight delays; each model’s gap to that policy splits into missing information and poor use of information.',
    facts: [['5', 'language models'], ['2', 'domains'], ['Exact', 'Bayes-optimal values']], cta: 'Paper coming soon', off: true, credit: 'Working paper · with C. Wang' },
  moona: { n: '04 · Moona', h: 'Moona', p: 'A tarot and astrology companion. Ask it anything, draw a card, read today’s sky, or look things up in The Book of Night, its encyclopedia of the stars.',
    t: 'Replies evaluated on 870 WildChat sessions in nine languages with a rubric and LLM judges. Fine-tuned Qwen3-8B with LoRA.',
    facts: [['4', 'tarot spreads'], ['12', 'signs, a new sky daily'], ['Live', 'moona.fun']], cta: 'Open moona.fun →', href: 'https://moona.fun', credit: 'Designed, built and shipped solo' },
};
// The sample week behind the Replenish columns (from the app's own home screen).
const REPCOLS = [
  { h: 'From the stock count', rows: [['Stock count', '300 rows'], ['Forecast', 'XGBoost, daily for the next 28 days'], ['Items', '30 items: supplier, price, minimum order'], ['Suppliers', '5 suppliers: email, order fee, freight'], ['Transport', '74 routes and costs'], ['Contacts', '12 store and team emails']] },
  { h: '14 run out within 3 days', rows: [['FOODS_1_045 at WI_1', '0.9 days left · move 49 units from WI_3, $17'], ['FOODS_3_399 at WI_1', '1.1 days left · move 118 units from WI_3, $41'], ['FOODS_3_393 at CA_2', '1.3 days left · move 129 units from CA_1, $32'], ['FOODS_1_067 at CA_3', '1.3 days left · move 258 units from CA_1 and CA_4, $144'], ['FOODS_3_617 at WI_3', '1.5 days left · move 56 units from WI_1, $20']], foot: '9 more below' },
  { h: '10 store moves · 3 supplier orders', rows: [['CA_2 → CA_1, CA_3', '1,838 units of 12 items · $523'], ['TX_2 → TX_1, TX_3', '1,594 units of 15 items · $938'], ['CA_1 → CA_2, CA_3', '819 units of 7 items · $224'], ['WI_3 → WI_1, WI_2', '815 units of 10 items · $602'], ['WI_1 → WI_2, WI_3', '476 units of 4 items · $168']], foot: 'Moving instead of buying saves $7,461' },
  { h: '13 emails, nothing sent until approved', rows: [['Ask merchandising to clear 58 overstocked positions', 'Merchandising · $27,506'], ['Move 1,594 units from TX_2 to TX_1, TX_3', 'Store · TX_2 · $938'], ['Move 1,838 units from CA_2 to CA_1, CA_3', 'Store · CA_2 · $523'], ['Move 815 units from WI_3 to WI_1, WI_2', 'Store · WI_3 · $602']], foot: '$2,388 in supplier orders · $3,380 in transport' },
];
function ribbonCanvas(text) {
  const cv = document.createElement('canvas'), T = text.toUpperCase(); let g = cv.getContext('2d');
  const style = () => { g.font = `500 58px ${MONO}`; g.letterSpacing = '5px'; g.textBaseline = 'middle'; };
  style(); const unit = g.measureText(T).width + 124;              // one phrase + gap + marker: the canvas holds whole repeats, so the loop has no seam
  cv.width = Math.round(Math.max(1, Math.round(8192 / unit)) * unit); cv.height = 104; g = cv.getContext('2d'); style();
  g.fillStyle = C.cream; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = C.ink;
  let x = 30;
  while (x + unit - 124 < cv.width + 30) { g.fillText(T, x, 55); x += g.measureText(T).width + 50; g.save(); g.shadowColor = 'rgba(242,86,29,.6)'; g.shadowBlur = 8; g.fillStyle = C.orange; g.fillRect(x, 42, 24, 24); g.restore(); g.fillStyle = C.ink; x += 74; }
  return cv;
}
function gradientCanvas() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 8; const g = cv.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 1024, 0); [[0, C.orange], [0.3, C.gold], [0.55, C.lilac], [0.8, C.orange2], [1, C.orange]].forEach(([o, c]) => gr.addColorStop(o, c));
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 8); return cv;
}

// ------------------------------------------------------------------ three.js scene (Rotor camera: fov 5 at 100, tilt -0.4, radius 4, gap 3)
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, alpha: true, preserveDrawingBuffer: STILL });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(innerWidth, innerHeight); renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(5, innerWidth / innerHeight, 0.1, 1000); camera.position.set(0, 0, 100);
const R = 4, H = 2.2, GY = 3, OPEN_T = 0.88, OPEN_S = 1.78, SEGS = 220;
const main = new THREE.Group(); scene.add(main);
const stack = new THREE.Group(); main.add(stack);
const aniso = renderer.capabilities.getMaxAnisotropy();
// A strip that is a cylinder at t=0 and a flat panel at t=1 (u=0.5 faces the camera); bent in place each frame while it opens.
function bend(geo, t) { const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = geo.userData.u[i], v = geo.userData.v[i], th = (u - 0.5) * 2 * Math.PI, cx = R * Math.sin(th), cz = R * Math.cos(th);
    p.setXYZ(i, cx + (R * th - cx) * t, (v - 0.5) * H, cz + (R - cz) * t); }
  p.needsUpdate = true; geo.computeBoundingSphere(); }
function strip() { const geo = new THREE.PlaneGeometry(1, 1, SEGS, 1), p = geo.attributes.position; geo.userData.u = []; geo.userData.v = [];
  for (let i = 0; i < p.count; i++) { geo.userData.u.push(p.getX(i) + 0.5); geo.userData.v.push(p.getY(i) + 0.5); } bend(geo, 0); return geo; }
RINGS.forEach((ring, i) => {
  ring.cv = document.createElement('canvas'); ring.cv.width = TW * NT; ring.cv.height = TH; paintRing(i);
  const tex = new THREE.CanvasTexture(ring.cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = aniso; tex.offset.x = (0.5 + ring.turn) / NT - 0.5;
  const geo = strip();
  const front = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide, toneMapped: false, transparent: true }));
  const back = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, toneMapped: false, color: new THREE.Color(0.1, 0.09, 0.14), transparent: true }));
  front.userData.ring = i; back.renderOrder = -1;
  const grp = new THREE.Group(); grp.position.y = -i * GY; grp.add(back, front); stack.add(grp);
  Object.assign(ring, { tex, geo, grp, front, back, t: 0, dim: 1, hover: 0, spin: (i % 2 ? -1 : 1) * (0.0036 + 0.0008 * i), drag: 0 });
});
// Upload the big ring textures one per frame (the first ring first) instead of all in the first frame.
const UPLOAD = nearFirst.slice(1); RINGS.forEach((r, i) => { r.grp.visible = i === START; });
const ribbons = RIBBONS.map((text, i) => {
  const tex = new THREE.CanvasTexture(ribbonCanvas(text)); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = aniso; tex.offset.x = i * 0.17;
  const rr = R + 0.7, geo = new THREE.CylinderGeometry(rr, rr, rr * 0.07, 260, 1, true);
  const gradTex = new THREE.CanvasTexture(gradientCanvas()); gradTex.colorSpace = THREE.SRGBColorSpace; gradTex.wrapS = THREE.RepeatWrapping; gradTex.repeat.x = 3;
  const f = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, side: THREE.FrontSide, toneMapped: false, transparent: true }));
  const b = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: gradTex, side: THREE.BackSide, toneMapped: false, transparent: true }));
  const grp = new THREE.Group(); grp.add(b, f); grp.position.y = -i * GY - GY / 2; grp.rotation.z = 0.3; stack.add(grp); return { tex, f, b };
});

// ------------------------------------------------------------------ state
const S = { focus: START, target: START, active: START, mode: 'home', k: 0, opened: -1, t0: 0, offFrom: 0, offTo: 0, spinV: 0, lastWheel: 0, pending: -1, dur: 850, shot: 0, lay: null };
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function visibleWidth() { return 2 * 100 * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect; }
function ringPoint(i, u, v) { const r = RINGS[i], th = (u - 0.5) * 2 * Math.PI, cx = R * Math.sin(th), cz = R * Math.cos(th), t = r.t;
  return r.front.localToWorld(new THREE.Vector3(cx + (R * th - cx) * t, (v - 0.5) * H, cz + (R - cz) * t)); }
function toScreen(p) { const q = p.clone().project(camera); return [((q.x + 1) / 2) * innerWidth, ((1 - q.y) / 2) * innerHeight]; }
const fract = (x) => ((x % 1) + 1) % 1;
// tile-local canvas point of tile k -> geometry u,v on ring i (with the texture where it is now)
function tileUV(i, k, xc, yc) { return [fract((k * TW + GAP / 2 + xc) / (TW * NT) - RINGS[i].tex.offset.x), 1 - yc / TH]; }

function setActive(i) {
  if (i === S.active && document.body.dataset.ring) return; S.active = i; const id = RINGS[i].id, c = COPY[id];
  document.querySelector('.open-ui').scrollTop = 0;   // portrait column: a new project starts at its top
  document.body.dataset.ring = id; document.body.className = document.body.className.replace(/\bring-\S+/g, '').trim() + ` ring-${id}`;
  document.querySelectorAll('.chapters li').forEach((li) => li.classList.toggle('on', li.dataset.ring === id));
  $('callout').querySelector('.t').innerHTML = `${CALLOUT[id]} <span>→</span>`; document.querySelectorAll('.pt').forEach((t) => t.classList.toggle('on', t.dataset.ring === id));
  $('chapN').textContent = c.n.toUpperCase(); $('chapH').textContent = c.h; $('chapP').textContent = S.tech ? c.t : c.p;
  $('chapFacts').innerHTML = c.facts.map(([v, t]) => `<div>${v}<span>${t}</span></div>`).join('');
  const a = $('chapCta'); a.textContent = c.cta.replace(/\s*→\s*$/, ''); if (/→\s*$/.test(c.cta)) { const ic = document.createElement('i'); ic.textContent = '→'; a.append(' ', ic); } a.classList.toggle('off', !!c.off); if (c.href) { a.href = c.href; a.target = '_blank'; a.rel = 'noopener'; } else a.removeAttribute('href');
  $('chapCredit').textContent = c.credit; $('coach2t').textContent = c.coach || ''; $('coach2').classList.toggle('none', !c.coach);
}
setActive(START);

function open(instant = false) {
  if (S.mode !== 'home') return; const i = S.active, r = RINGS[i];
  S.mode = 'opening'; S.opened = i; S.target = i; S.t0 = performance.now(); S.dur = 850; paintRing(i, true); updateCards();
  if (SHOTS[r.id]) { $('shot').classList.toggle('auto', !CALM); setShot(r.id, 0, 'open'); preload(r.id); }
  const ch = document.querySelector('.chap'); ch.classList.remove('anim'); void ch.offsetWidth; ch.classList.add('anim');
  S.offFrom = r.tex.offset.x; S.offTo = S.offFrom + (fract(FRONT - S.offFrom + 0.5) - 0.5);
  document.body.classList.add('open'); $('pop').classList.remove('on');
  if (instant) { S.mode = 'open'; S.k = 1; r.tex.offset.x = S.offTo; }
}
function close(fast = false) {
  if (S.mode !== 'open') return; S.mode = 'closing'; S.t0 = performance.now(); S.dur = fast ? 560 : 850; lightbox(false); document.body.classList.remove('open'); $('pop').classList.remove('on');
  if (REP.sel >= 0) { REP.sel = -1; }
}

// One click goes straight in: scroll the rotor to ring i, then open it (closing the open one first).
function go(i) {
  if (i < 0 || i >= RINGS.length) return;
  if (S.mode === 'home') { S.pending = i; S.target = i; }
  else if (S.mode === 'open' && i !== S.opened) { S.pending = i; close(true); }
}
const FULL = {};
function full(src) { if (!FULL[src]) { const im = new Image(); im.decoding = 'async'; im.src = src; FULL[src] = im; } return FULL[src]; }
function preload(id, all = true) { const s = SHOTS[id]; if (s) (all ? s.items : s.items.slice(0, 1)).forEach((it) => full(it.src)); }
// how: 'open' (a project's first picture), 'next' / 'prev' (slides in from that side), or 'jump' (side picked from the order)
function setShot(id, j, how = 'jump') {
  const s = SHOTS[id]; if (!s) return; const n = s.items.length, was = S.shot; S.shot = ((j % n) + n) % n;
  const it = s.items[S.shot], img = $('shotImg'), fr = $('shotFrame'), f = full(it.src), ready = f.complete && f.naturalWidth > 0;
  if (how === 'jump') how = S.shot > was ? 'next' : 'prev';
  fr.style.backgroundImage = how === 'open' || !img.getAttribute('src') ? '' : `url("${img.currentSrc || img.src}")`;   // the old picture stays underneath while the new one fades in
  img.dataset.want = it.src; img.style.backgroundImage = `url("${thumbOf(it.src)}")`; img.src = ready ? it.src : thumbOf(it.src);
  if (!ready) f.decode().catch(() => {}).then(() => { if (img.dataset.want === it.src && f.naturalWidth) img.src = it.src; });   // sharpen once the full size is in
  img.alt = `${s.name}: ${it.t}`; img.classList.remove('in', 'fwd', 'back', 'fade'); void img.offsetWidth; img.classList.add('in', how === 'next' ? 'fwd' : how === 'prev' ? 'back' : 'fade');
  $('shotUrl').textContent = `${s.name} · ${it.t}`; $('shotN').textContent = `${S.shot + 1} / ${n}`;
  const tabs = $('shotTabs'), focused = tabs.contains(document.activeElement);
  tabs.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
  tabs.innerHTML = s.items.map((x, k) => `<div class="st${k === S.shot ? ' on' : ''}" data-k="${k}" role="button" tabindex="0" aria-pressed="${k === S.shot}"><b>${String(k + 1).padStart(2, '0')} · ${x.t}</b><span>${x.c}</span></div>`).join('');
  if (focused) tabs.querySelector('.st.on').focus({ preventScroll: true });
  if ($('lightbox').classList.contains('on')) syncLightbox();
}
function syncLightbox() {
  const s = S.opened >= 0 && SHOTS[RINGS[S.opened].id]; if (!s) return; const it = s.items[S.shot];
  $('lbImg').src = it.src; $('lbImg').alt = `${s.name}: ${it.t}, enlarged`; $('lbCap').textContent = `${s.name} · ${it.t}`; $('lbN').textContent = `${S.shot + 1} / ${s.items.length}`;
}
function lightbox(on) { if (on && S.mode !== 'open') return; $('lightbox').classList.toggle('on', on); document.body.classList.toggle('lb', on); if (on) syncLightbox(); }
function manual() { $('shot').classList.remove('auto'); }   // the visitor took over: no slideshow until the next project
function step(d) { if (S.mode !== 'open' || !SHOTS[RINGS[S.opened].id]) return; manual(); setShot(RINGS[S.opened].id, S.shot + d, d > 0 ? 'next' : 'prev'); }
$('shotTabs').addEventListener('click', (e) => { const t = e.target.closest('.st'); if (t && S.opened >= 0) { manual(); setShot(RINGS[S.opened].id, +t.dataset.k); } });
$('shotTabs').addEventListener('animationend', (e) => { if (e.animationName === 'fill' && S.mode === 'open' && $('shot').classList.contains('auto')) setShot(RINGS[S.opened].id, S.shot + 1, 'next'); });
document.querySelectorAll('.arr').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); step(b.classList.contains('next') ? 1 : -1); }));
function swipe(el) { let s0 = null;
  el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') s0 = { x: e.clientX, y: e.clientY }; });
  el.addEventListener('pointerup', (e) => { if (!s0) return; const dx = e.clientX - s0.x, dy = e.clientY - s0.y; s0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > 1.4 * Math.abs(dy)) { el.dataset.swiped = String(Date.now()); step(dx < 0 ? 1 : -1); } });
  el.addEventListener('pointercancel', () => { s0 = null; }); }
const swiped = (el) => Date.now() - (+el.dataset.swiped || 0) < 450;
swipe($('shotFrame')); swipe($('lightbox'));
$('shotImg').addEventListener('click', () => { if (!swiped($('shotFrame'))) lightbox(true); });
$('lightbox').addEventListener('click', () => { if (!swiped($('lightbox'))) lightbox(false); });
// Hold the slideshow while the window is scrolled out of view (portrait and phone columns).
if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => $('shot').classList.toggle('hold', en.intersectionRatio < 0.55), { threshold: [0, 0.55, 1] }).observe($('shotFrame'));

// ------------------------------------------------------------------ opened rings: what a click does
function updateCards() {
  const e = evaluate(GAME.mask), start = evaluate(EFF_ONLY).total, best = BEST.total, f = clamp((start - e.total) / (start - best), 0, 1), done = e.total <= best + 1;
  $('mVal').textContent = money(e.total); $('mK').textContent = `${e.k} warehouse${e.k > 1 ? 's' : ''}`; $('mDot').style.left = `calc(${(f * 100).toFixed(1)}% - ${(f * 12).toFixed(1)}px)`;
  $('mGap').textContent = done ? 'You matched the solver.' : `${money(e.total - best)} a week to go`;
  $('mLine').textContent = e.k === 1 ? `Every truck leaves ${listNames(GAME.mask)}.` : `Open: ${listNames(GAME.mask)}.`;
  $('card').classList.toggle('won', done);
  for (const id of ['ring1', 'ring2', 'coach']) $(id).classList.toggle('gone', GAME.touched);
  const d = BAT.game[PLAY.day], sim = Core.simulate(PLAY.actions), any = PLAY.actions.some((a) => a);
  const you = Core.profit(PLAY.settled ? d.actual : d.forecast, sim.c, sim.d), opt = d.profits.fc_opt;
  $('pVal').textContent = Core.money(you); $('pAt').textContent = PLAY.settled ? 'at real prices' : 'if our forecast is right';
  $('pGap').textContent = PLAY.settled ? (you >= opt - 1 ? 'You beat the optimizer.' : `${Core.money(opt - you)} behind the optimizer`) : any ? Core.describe(sim.d.map((x, h) => x - sim.c[h])) : 'Pick a cheap hour to buy and a dear one to sell';
  $('pOpt').textContent = PLAY.settled ? `Optimizer ${Core.money(opt)}` : '';
  $('pGo').textContent = PLAY.settled ? 'Try again' : 'Settle at real prices'; $('pGo').classList.toggle('dis', !any && !PLAY.settled);
  if (RINGS[S.active] && RINGS[S.active].id === 'plan') $('coach2t').textContent = PLAY.settled ? 'Outlines = what the optimizer did' : COPY.plan.coach;
}
function clickTile(id, k, x, y, sx, sy) {
  if (k !== 0) return false;
  if (id === 'move' && MAPPOS.sites) {
    let bj = -1, bd = 30; MAPPOS.sites.forEach(([px, py], j) => { const dd = Math.hypot(px - x, py - y); if (dd < bd) { bd = dd; bj = j; } });
    if (bj < 0) return false; const m = GAME.mask ^ (1 << bj); if (!m) return true;
    GAME.mask = m; GAME.touched = true; repaintFront(S.opened); updateCards(); return true;
  }
  if (id === 'plan' && HIT.plan && !PLAY.settled) { const p = HIT.plan, h = Math.floor((x - p.x0) / p.bw);
    if (h < 0 || h > 23 || y < p.top || y > p.bottom) return false; PLAY.actions[h] = (PLAY.actions[h] + 1) % 3; repaintFront(S.opened); updateCards(); return true; }
  if (id === 'replenish' && HIT.rep) { const c = HIT.rep.findIndex(([cx, cy, cw, ch]) => x >= cx && x <= cx + cw && y >= cy && y <= cy + ch);
    if (c < 0) { REP.sel = -1; repaintFront(S.opened); $('pop').classList.remove('on'); return false; }
    REP.sel = c; repaintFront(S.opened); showPop(c, sx, sy); return true; }
  return false;
}
function showPop(c, sx, sy) {
  const d = REPCOLS[c], p = $('pop');
  p.innerHTML = `<div class="ph">${d.h}</div>${d.rows.map(([a, b]) => `<div class="pr"><b>${a}</b><span>${b}</span></div>`).join('')}${d.foot ? `<div class="pf">${d.foot}</div>` : ''}<div class="ps">Sample week from the app</div>`;
  p.classList.add('on'); const w = 340; p.style.left = `${Math.min(innerWidth - w - 24, sx + 18)}px`; p.style.top = `${Math.max(90, Math.min(innerHeight - p.offsetHeight - 24, sy - 40))}px`;
}
$('pGo').addEventListener('click', () => { if (PLAY.settled) { PLAY.settled = false; PLAY.actions.fill(0); } else if (PLAY.actions.some((a) => a)) PLAY.settled = true; repaintFront(S.opened); updateCards(); });
$('pDay').addEventListener('click', () => { PLAY.day = (PLAY.day + 1) % BAT.game.length; PLAY.settled = false; PLAY.actions.fill(0); repaintFront(S.opened); updateCards(); });
$('mAns').addEventListener('click', () => { GAME.mask = BEST.mask; GAME.touched = true; repaintFront(S.opened); updateCards(); });
$('chapCta').addEventListener('click', (ev) => { if (S.active === RINGS.findIndex((r) => r.id === 'move')) { ev.preventDefault(); $('mAns').click(); } });
document.querySelectorAll('.seg span').forEach((b, k) => b.addEventListener('click', () => { S.tech = k === 1; document.querySelectorAll('.seg span').forEach((x, j) => x.classList.toggle('on', j === k));
  const c = COPY[RINGS[S.active].id]; $('chapP').textContent = S.tech ? c.t : c.p; }));
$('back').addEventListener('click', () => close());
$('callout').addEventListener('click', () => open());
// ------------------------------------------------------------------ nav: Research and Contact open a side panel; Projects and the name go back to the rotor
let PANEL = null;
function panel(id) {
  PANEL = id || null;
  document.querySelectorAll('.panel').forEach((p) => p.classList.toggle('on', p.id === `panel-${id}`));
  document.querySelectorAll('.links a[data-panel]').forEach((a) => a.classList.toggle('on', a.dataset.panel === id));
  document.body.classList.toggle('paneled', !!PANEL); lightbox(false);
  history.replaceState(null, '', PANEL ? `#${PANEL}` : location.pathname + location.search);
}
document.querySelectorAll('[data-panel]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); panel(PANEL === a.dataset.panel ? null : a.dataset.panel); }));
document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => panel(null)));
$('scrim').addEventListener('click', () => panel(null));
document.querySelectorAll('[data-nav]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); panel(null); if (S.mode === 'open' || S.mode === 'opening') close(); }));
if (location.hash === '#research' || location.hash === '#contact') panel(location.hash.slice(1));
document.querySelectorAll('.chapters li, .pt').forEach((el) => el.addEventListener('click', () => go(RINGS.findIndex((r) => r.id === el.dataset.ring))));
document.querySelectorAll('.chapters li').forEach((li) => li.addEventListener('pointerenter', (e) => {
  const i = RINGS.findIndex((r) => r.id === li.dataset.ring); preload(li.dataset.ring, false);
  if (e.pointerType === 'mouse' && S.mode === 'home' && i >= 0) { S.pending = -1; S.target = i; } }));
$('callout').addEventListener('pointerenter', () => preload(RINGS[S.active].id, false));

// ------------------------------------------------------------------ pointer: hover, drag to spin, click to focus / open / play
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), P = { x: 0, y: 0, down: null, hover: -1, hit: null };
const PX = { x: 0, y: 0, tx: 0, ty: 0 };   // mouse tilt: the rotor leans a little toward the pointer
document.documentElement.addEventListener('mouseleave', () => { PX.tx = PX.ty = 0; });
function pick(x, y) { ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(RINGS.map((r) => r.front), false).filter((h) => { const r = RINGS[h.object.userData.ring]; return S.mode === 'home' || h.object.userData.ring === S.opened; });
  if (!hits.length) return null; const h = hits[0], i = h.object.userData.ring, r = RINGS[i];
  const cx = fract(h.uv.x + r.tex.offset.x) * TW * NT, k = Math.floor(cx / TW); return { i, k, x: cx - k * TW - GAP / 2, y: (1 - h.uv.y) * TH }; }
const glEl = $('gl');
addEventListener('pointermove', (e) => {
  P.x = e.clientX; P.y = e.clientY; if (e.pointerType === 'mouse' && !CALM) { PX.tx = e.clientX / innerWidth - 0.5; PX.ty = e.clientY / innerHeight - 0.5; }
  if (P.down && S.mode === 'home') { const dx = e.clientX - P.down.x, dy = e.clientY - P.down.y;
    if (!P.down.axis && Math.hypot(dx, dy) > 6) { P.down.axis = Math.abs(dy) > Math.abs(dx) ? 'y' : 'x'; P.down.dragging = true; document.body.classList.add('used'); }
    if (P.down.axis === 'x' && P.down.ring >= 0) { const r = RINGS[P.down.ring], d = (e.clientX - P.down.lx) * 0.00055; r.tex.offset.x -= d; r.drag = -d / 0.016; }
    if (P.down.axis === 'y') { const visH = visibleWidth() / camera.aspect; S.pending = -1; S.target = clamp(S.target - (e.clientY - P.down.ly) * visH / (GY * innerHeight), 0, RINGS.length - 1); S.lastWheel = performance.now(); }
    P.down.lx = e.clientX; P.down.ly = e.clientY; }
  if (e.target !== glEl) { P.hover = -1; P.hit = null; glEl.style.cursor = ''; $('peek').classList.remove('on'); return; }
  const h = pick(e.clientX, e.clientY); P.hit = h; P.hover = h ? h.i : -1;
  let pointer = !!h && S.mode === 'home';
  if (h && S.mode === 'open' && h.k === 0) { const id = RINGS[h.i].id;
    pointer = (id === 'move' && MAPPOS.sites && MAPPOS.sites.some(([px, py]) => Math.hypot(px - h.x, py - h.y) < 30)) || (id === 'plan' && !PLAY.settled && HIT.plan && h.y > HIT.plan.top) || (id === 'replenish' && HIT.rep && HIT.rep.some(([cx, cy, cw, ch]) => h.x >= cx && h.x <= cx + cw && h.y >= cy && h.y <= cy + ch)); }
  glEl.style.cursor = P.down && P.down.dragging ? 'grabbing' : pointer ? 'pointer' : h && S.mode === 'home' ? 'grab' : '';
  const pk = $('peek'); if (h && S.mode === 'home' && h.i !== S.active) { pk.textContent = `${CALLOUT[RINGS[h.i].id]}`; pk.style.left = `${e.clientX + 16}px`; pk.style.top = `${e.clientY + 16}px`; pk.classList.add('on'); } else pk.classList.remove('on');
});
glEl.addEventListener('pointerdown', (e) => { const h = pick(e.clientX, e.clientY); P.down = { x: e.clientX, lx: e.clientX, y: e.clientY, ly: e.clientY, ring: h ? h.i : -1, dragging: false, axis: null }; });
addEventListener('pointerup', (e) => {
  const d = P.down; P.down = null; if (!d || d.dragging || e.target !== glEl) return;
  const h = pick(e.clientX, e.clientY);
  if (S.mode === 'home') { if (h) go(h.i); return; }
  if (S.mode === 'open' && h) clickTile(RINGS[h.i].id, h.k, h.x, h.y, e.clientX, e.clientY);
});
addEventListener('wheel', (e) => { if (PANEL || (e.target.closest && e.target.closest('.panel, body.portrait .open-ui'))) return; e.preventDefault(); if (S.mode !== 'home') return; document.body.classList.add('used');
  S.pending = -1; S.target = clamp(S.target + e.deltaY * 0.0024, 0, RINGS.length - 1); S.spinV += e.deltaY * 0.00003; S.lastWheel = performance.now(); }, { passive: false });
addEventListener('keydown', (e) => {
  const rb = e.target.closest && e.target.closest('[role=button]');
  if (rb && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); rb.click(); return; }   // spans and list items that act as buttons
  if (PANEL) { if (e.key === 'Escape') panel(null); return; }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('a, button')) return;   // links and buttons keep their own Enter
  const up = e.key === 'ArrowUp', down = e.key === 'ArrowDown', side = e.key === 'ArrowLeft' || e.key === 'ArrowRight';
  if (e.key === 'Escape') { if ($('lightbox').classList.contains('on')) lightbox(false); else close(); }
  else if (S.mode === 'home' && (up || down)) { document.body.classList.add('used'); S.pending = -1; S.target = clamp(Math.round(S.target) + (down ? 1 : -1), 0, RINGS.length - 1); e.preventDefault(); }
  else if (S.mode === 'home' && e.key === 'Enter') open();
  else if (S.mode === 'open' && (up || down)) { go(S.opened + (down ? 1 : -1)); e.preventDefault(); }
  else if (S.mode === 'open' && side && SHOTS[RINGS[S.opened].id]) { step(e.key === 'ArrowRight' ? 1 : -1); e.preventDefault(); }
});

// ------------------------------------------------------------------ layout + loop
// Where the opened tile goes. TILE_K = tile width on screen / (viewport height x open scale), measured at 1600x1000.
const TILE_K = 0.4067, PHONE_TY = +(Q.get('pty') || 0.13);
function layout() {
  const W = innerWidth, Hh = innerHeight, por = W < Hh * 1.05, phone = document.body.classList.contains('phone');
  const tk = TILE_K * Math.tan((5 * Math.PI) / 360) / Math.tan((camera.fov * Math.PI) / 360);   // TILE_K was measured at fov 5
  if (por) { const sc = Math.min(3.2, (W - (phone ? 32 : 48)) / (tk * Hh)); return { por, phone, s: sc, cx: 0.5, ty: S.lay && S.lay.por ? S.lay.ty : 1.2, top: phone ? 120 : 124 }; }
  const l = 560, r = W - 48, sc = Math.min(OPEN_S, (r - l) / (TILE_K * Hh)); return { por, s: sc, cx: (l + r) / 2 / W, ty: 0.55 };
}
function frame() {
  const phone = innerWidth < 640 && innerWidth < innerHeight; document.body.classList.toggle('phone', phone);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = innerWidth < innerHeight * 1.05 ? Math.max(5, (2 * Math.atan(9.6 / (200 * camera.aspect)) * 180) / Math.PI) : 5;   // portrait (phones, tablets): widen the view so the whole rotor fits
  camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight);
  S.lay = layout(); document.body.classList.toggle('portrait', S.lay.por);
}
addEventListener('resize', frame); frame();
function place() {
  const k = S.k, L = S.lay, visH = visibleWidth() / camera.aspect;
  const homeTy = 1.25 - 2.15 * clamp(1 - S.focus, 0, 1) + (L.por ? (L.phone ? PHONE_TY : 0.17) * visH : 0), homeCx = L.por ? 0.5 : 0.66;
  const tx = -(lerp(homeCx, L.cx, k) - 0.5) * visibleWidth(), ty = lerp(homeTy, L.ty, k);
  camera.position.set(tx, ty, 100); camera.lookAt(tx, ty, 0); camera.updateMatrixWorld();
  main.rotation.x = lerp(-0.4, -0.1, k) + PX.y * 0.07 * (1 - k); main.rotation.z = -PX.x * 0.05 * (1 - k); stack.position.y = S.focus * GY - (1 - EI) * 1.4; scene.updateMatrixWorld(true);
  if (L.por && S.mode === 'open' && S.opened >= 0) { const [u] = tileUV(S.opened, 0, (TW - GAP) / 2, 0), [, y] = toScreen(ringPoint(S.opened, u, 1)), err = y - L.top;
    if (Math.abs(err) > 0.5 && Math.abs(err) < innerHeight) { L.ty -= err * (visH / innerHeight) * 0.9; } }
}
function anchors() {
  const i = S.mode === 'home' ? S.active : S.opened, snapped = Math.abs(S.focus - S.active) < 0.06 && S.mode === 'home' && EI > 0.85;
  $('callout').classList.toggle('show', snapped);
  if (snapped) { const [x, y] = toScreen(ringPoint(i, 0.5 - 0.085, -0.02)); $('callout').style.left = `${x}px`; $('callout').style.top = `${y}px`; }
  if (S.mode === 'home' || S.opened < 0) return;
  const [u0] = tileUV(i, 0, 0, 0), [u1] = tileUV(i, 0, TW - GAP, 0), [bx, by] = toScreen(ringPoint(i, u1, 0)), [mx] = toScreen(ringPoint(i, (u0 + u1) / 2, 0));
  for (const id of ['card', 'pcard']) { const c = $(id); c.style.left = `${Math.round(Math.min(bx - 372, innerWidth - 384))}px`; c.style.top = `${Math.round(by + 22)}px`; }
  const [ax] = toScreen(ringPoint(i, u0, 0)), c2 = $('coach2'); c2.style.left = `${ax + c2.offsetWidth / 2}px`; c2.style.top = `${by + 24}px`;
  if (MAPPOS.ie) { const [u, v] = tileUV(i, 0, ...MAPPOS.ie), [sx, sy] = toScreen(ringPoint(i, u, v));
    for (const [id, d] of [['ring1', 64], ['ring2', 96]]) { const el = $(id); el.style.left = `${sx}px`; el.style.top = `${sy}px`; el.style.width = el.style.height = `${d}px`; }
    const c = $('coach'); c.style.left = `${sx}px`; c.style.top = `${sy + 58}px`; }
}
let INTRO = CALM || STATE === 'open' ? 1 : 0, EI = INTRO;   // first-load rise: the rotor fades up from below while it spins in
const clock = new THREE.Clock();
function tick() {
  const dt = Math.min(0.05, clock.getDelta()), now = performance.now();
  if (UPLOAD.length) { const r = RINGS[UPLOAD.shift()]; renderer.initTexture(r.tex); r.grp.visible = true; }
  if (INTRO < 1) { INTRO = Math.min(1, INTRO + dt / 1.7); EI = 1 - Math.pow(1 - INTRO, 3); }
  PX.x += (PX.tx - PX.x) * (1 - Math.exp(-dt * 3)); PX.y += (PX.ty - PX.y) * (1 - Math.exp(-dt * 3));
  // scroll: ease toward the target, then settle on the nearest ring
  if (S.mode === 'home' && now - S.lastWheel > 180 && !P.down) S.target = Math.round(S.target);
  if (S.mode !== 'home' && S.opened >= 0) S.target = S.opened;
  S.focus += (S.target - S.focus) * (1 - Math.exp(-dt * 7)); if (Math.abs(S.target - S.focus) < 1e-4) S.focus = S.target;
  if (S.mode === 'home' && Math.round(S.focus) !== S.active) setActive(Math.round(S.focus));
  S.spinV *= Math.exp(-dt * 2.5);
  // open / close
  if (S.mode === 'opening' || S.mode === 'closing') { const p = clamp((now - S.t0) / S.dur, 0, 1), e = ease(p);
    S.k = S.mode === 'opening' ? e : 1 - e; const r = RINGS[S.opened];
    if (S.mode === 'opening') r.tex.offset.x = lerp(S.offFrom, S.offTo, ease(clamp(p * 1.4, 0, 1)));
    if (p >= 1) { if (S.mode === 'opening') S.mode = 'open'; else { S.mode = 'home'; paintRing(S.opened); S.opened = -1; if (S.pending >= 0) S.target = S.pending; } } }
  if (S.mode === 'home' && S.pending >= 0 && Math.abs(S.focus - S.pending) < 0.06) { if (S.active !== S.pending) setActive(S.pending); S.pending = -1; open(); }
  const shotRing = S.opened >= 0 && !!SHOTS[RINGS[S.opened].id];
  document.body.classList.toggle('shotting', shotRing && (S.mode === 'open' || (S.mode === 'opening' && S.k > 0.72)));
  RINGS.forEach((r, i) => {
    const isOpen = i === S.opened, kk = isOpen ? S.k : 0;
    if (isOpen && Math.abs(r.t - OPEN_T * kk) > 1e-4) { r.t = OPEN_T * kk; bend(r.geo, r.t); }
    r.grp.scale.setScalar(lerp(1, S.lay.s, kk)); r.grp.position.z = lerp(0, 6, kk);
    if (!CALM && S.mode === 'home') r.tex.offset.x += dt * (r.spin * (i === S.active ? 0.35 : 1) + S.spinV * (i % 2 ? -1 : 1) + (1 - EI) * 0.3 * (i % 2 ? -1 : 1)) + (P.down && P.down.dragging ? 0 : r.drag * dt);
    r.drag *= Math.exp(-dt * 3);
    r.hover += ((P.hover === i && S.mode === 'home' ? 1 : 0) - r.hover) * (1 - Math.exp(-dt * 10));
    const homeDim = 1 - 0.54 * clamp(Math.abs(i - S.focus), 0, 1) + 0.16 * r.hover;
    const dim = isOpen ? 1 : lerp(homeDim, 0.12, S.k), op = isOpen ? (shotRing && S.mode !== 'closing' ? 1 - clamp((S.k - 0.75) / 0.25, 0, 1) : 1) : lerp(1, shotRing ? 0.1 : 0.22, S.k);
    r.front.material.color.setScalar(Math.min(1, dim)); r.front.material.opacity = r.back.material.opacity = op * EI;
  });
  ribbons.forEach((rb, i) => { if (!CALM) rb.tex.offset.x += dt * 0.012 + S.spinV * 0.5; rb.f.material.opacity = rb.b.material.opacity = lerp(1, 0.04, S.k) * EI; });
  place(); anchors(); renderer.render(scene, camera); requestAnimationFrame(tick);
}
if (STATE === 'open') open(true);
place(); tick();
LIVE = true; document.body.dataset.ready = '1';
