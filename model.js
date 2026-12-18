const D2R = Math.PI / 180, RM = 3958.8;
const AL = (() => { const p1 = 29.5 * D2R, p2 = 45.5 * D2R, p0 = 23 * D2R; const n = (Math.sin(p1) + Math.sin(p2)) / 2; const C = Math.cos(p1) ** 2 + 2 * n * Math.sin(p1); return { n, C, rho0: (RM * Math.sqrt(C - 2 * n * Math.sin(p0))) / n }; })();
function project(lat, lon) { const rho = (RM * Math.sqrt(AL.C - 2 * AL.n * Math.sin(lat * D2R))) / AL.n, th = AL.n * (lon + 96) * D2R; return [rho * Math.sin(th), AL.rho0 - rho * Math.cos(th)]; }
// The 20 largest metro areas, 2020 Census population; one truckload a week per 100,000 people (assumption).
const METROS = [
  ['New York', 20081935, 40.7128, -74.0060], ['Los Angeles', 13200998, 34.0522, -118.2437], ['Chicago', 9449351, 41.8781, -87.6298],
  ['Dallas–Fort Worth', 7637387, 32.7767, -96.7970], ['Houston', 7149642, 29.7604, -95.3698], ['Washington', 6278542, 38.9072, -77.0369],
  ['Philadelphia', 6245051, 39.9526, -75.1652], ['Miami', 6138333, 25.7617, -80.1918], ['Atlanta', 6104803, 33.7490, -84.3880],
  ['Boston', 4941632, 42.3601, -71.0589], ['Phoenix', 4845832, 33.4484, -112.0740], ['San Francisco', 4749008, 37.7749, -122.4194],
  ['Riverside', 4599839, 33.9806, -117.3755], ['Detroit', 4392041, 42.3314, -83.0458], ['Seattle', 4018762, 47.6062, -122.3321],
  ['Minneapolis', 3690261, 44.9778, -93.2650], ['San Diego', 3298634, 32.7157, -117.1611], ['Tampa', 3175275, 27.9506, -82.4572],
  ['Denver', 2963821, 39.7392, -104.9903], ['Baltimore', 2844510, 39.2904, -76.6122],
].map(([name, pop, lat, lon]) => { const [x, y] = project(lat, lon); return { name, pop, x, y, tl: pop / 1e5 }; });
const SITES = [
  ['Inland Empire', 'CA', 34.06, -117.65], ['Reno', 'NV', 39.53, -119.81], ['Dallas–Fort Worth', 'TX', 32.9, -97.04], ['Memphis', 'TN', 35.15, -90.05],
  ['Effingham', 'IL', 39.12, -88.54], ['Atlanta', 'GA', 33.6, -84.4], ['Lehigh Valley', 'PA', 40.6, -75.49], ['Joliet', 'IL', 41.53, -88.08],
].map(([name, st, lat, lon]) => { const [x, y] = project(lat, lon); return { name, st, x, y }; });
const CIRC = 1.2, MPD = 500, RATE = 2.27, RENT = 250000, ALL = (1 << SITES.length) - 1;
const DIST = METROS.map((m) => SITES.map((s) => Math.hypot(m.x - s.x, m.y - s.y) * CIRC));
const popcount = (m) => { let c = 0; while (m) { c += m & 1; m >>= 1; } return c; };
const has = (mask, j) => (mask & (1 << j)) !== 0;
function evaluate(mask, days = 0) {
  const k = popcount(mask), assign = [], per = SITES.map(() => ({ metros: 0, tl: 0 }));
  let freight = 0, late = 0;
  if (k) METROS.forEach((m, i) => {
    let bj = -1, bd = Infinity;
    for (let j = 0; j < SITES.length; j++) if (has(mask, j) && DIST[i][j] < bd) { bd = DIST[i][j]; bj = j; }
    const fr = bd * RATE * m.tl; freight += fr; per[bj].metros++; per[bj].tl += m.tl;
    if (days && bd > days * MPD + 1e-9) late++;
    assign.push({ j: bj, miles: bd, freight: fr });
  });
  const rent = RENT * k; return { mask, k, rent, freight, total: rent + freight, assign, per, ok: k > 0 && late === 0 };
}
const better = (a, b) => !b || a.total < b.total - 0.5 || (Math.abs(a.total - b.total) <= 0.5 && a.k < b.k);
function solve(days = 0) { let best = null; const byK = []; for (let mask = 1; mask <= ALL; mask++) { const e = evaluate(mask, days); if (!e.ok) continue; if (better(e, best)) best = e; if (better(e, byK[e.k])) byK[e.k] = e; } return { best, byK }; }
const SOL = solve(), SOL2 = solve(2), BEST = SOL.best;
const money = (v) => (Math.abs(v) >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : `$${Math.round(v / 1e3)}k`);
const listNames = (mask) => { const a = SITES.filter((_, j) => has(mask, j)).map((s) => s.name); return a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`; };
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
