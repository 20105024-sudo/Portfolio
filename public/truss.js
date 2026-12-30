// Pin-jointed plane truss by the direct stiffness method. Shared by the game and its tests.
(function (g) {
  const G = 4; // metres between joints
  const TENSION = 420, SQUASH = 420, EULER = 9000; // kN, kN, kN·m²
  const LEVELS = [
    { name: 'Village stream', panels: 3, truck: 200, steel: 40 },
    { name: 'River crossing', panels: 5, truck: 210, steel: 68 },
    { name: 'Wide river', panels: 7, truck: 215, steel: 96 },
  ];
  const len = (m) => Math.hypot(m[2] - m[0], m[3] - m[1]) * G;
  const capacity = (m, f) => f >= 0 ? TENSION : Math.min(SQUASH, EULER / len(m) ** 2);
  const deck = (n) => Array.from({ length: n }, (_, i) => [i, 0, i + 1, 0]);
  // bars: [x1, y1, x2, y2] in joint units. Returns forces (tension positive) for each load position, or null if it is a mechanism.
  function solve(panels, bars, loads) {
    const id = new Map(), at = (x, y) => { const k = `${x},${y}`; if (!id.has(k)) id.set(k, id.size); return id.get(k); };
    const M = bars.map((b) => { const L = Math.hypot(b[2] - b[0], b[3] - b[1]); return { a: at(b[0], b[1]), b: at(b[2], b[3]), c: (b[2] - b[0]) / L, s: (b[3] - b[1]) / L, k: 1 / L }; });
    const n = id.size * 2, held = new Set([at(0, 0) * 2, at(0, 0) * 2 + 1, at(panels, 0) * 2 + 1]);
    const free = [...Array(n).keys()].filter((i) => !held.has(i)), pos = new Map(free.map((d, i) => [d, i])), N = free.length;
    const K = free.map(() => new Float64Array(N + loads.length));
    M.forEach((m) => {
      const d = [m.a * 2, m.a * 2 + 1, m.b * 2, m.b * 2 + 1], t = [-m.c, -m.s, m.c, m.s];
      d.forEach((p, i) => d.forEach((q, j) => { if (pos.has(p) && pos.has(q)) K[pos.get(p)][pos.get(q)] += m.k * t[i] * t[j]; }));
    });
    loads.forEach((list, j) => list.forEach(([x, w]) => { const d = at(x, 0) * 2 + 1; if (pos.has(d)) K[pos.get(d)][N + j] -= w; }));
    for (let i = 0; i < N; i++) {
      let p = i; for (let r = i + 1; r < N; r++) if (Math.abs(K[r][i]) > Math.abs(K[p][i])) p = r;
      if (Math.abs(K[p][i]) < 1e-9) return null;
      [K[i], K[p]] = [K[p], K[i]];
      for (let r = 0; r < N; r++) if (r !== i && K[r][i]) { const f = K[r][i] / K[i][i]; for (let c = i; c < N + loads.length; c++) K[r][c] -= f * K[i][c]; }
    }
    return loads.map((_, j) => { const u = (d) => pos.has(d) ? K[pos.get(d)][N + j] / K[pos.get(d)][pos.get(d)] : 0;
      return M.map((m) => m.k * (m.c * (u(m.b * 2) - u(m.a * 2)) + m.s * (u(m.b * 2 + 1) - u(m.a * 2 + 1)))); });
  }
  // One truck at x (in panels), shared by the deck joints either side.
  const loadAt = (x, w, panels) => { const i = Math.min(Math.floor(x), panels - 1), r = x - i; return [[i, w * (1 - r)], [i + 1, w * r]]; };
  const example = (n) => { // Pratt truss
    const b = []; for (let i = 1; i < n; i++) { b.push([i, 0, i, 1]); if (i < n - 1) b.push([i, 1, i + 1, 1]); }
    b.push([0, 0, 1, 1], [n - 1, 1, n, 0]);
    for (let i = 1; i < n - 1; i++) b.push(i + 0.5 < n / 2 ? [i, 1, i + 1, 0] : i + 0.5 > n / 2 ? [i, 0, i + 1, 1] : [i, 1, i + 1, 0]);
    return b.map((m) => m[0] > m[2] ? [m[2], m[3], m[0], m[1]] : m);
  };
  const run = (level, bars, steps = level.panels * 20) => {
    const all = deck(level.panels).concat(bars), xs = Array.from({ length: steps + 1 }, (_, i) => i / steps * level.panels);
    const F = solve(level.panels, all, xs.map((x) => loadAt(x, level.truck, level.panels)));
    if (!F) return { stable: false };
    let fail = null, peak = 0;
    F.forEach((f, s) => f.forEach((v, i) => { const r = Math.abs(v) / capacity(all[i], v); peak = Math.max(peak, r); if (r > 1 && !fail) fail = { step: s, bar: i, force: v }; }));
    return { stable: true, all, xs, F, fail, peak };
  };
  const api = { G, LEVELS, len, capacity, deck, solve, loadAt, example, run };
  if (typeof module !== 'undefined') module.exports = api; else g.Truss = api;
})(typeof window === 'undefined' ? globalThis : window);
