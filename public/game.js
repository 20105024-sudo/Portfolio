(() => {
  const $ = (s) => document.querySelector(s), T = window.Truss, board = $('#board'), NS = 'http://www.w3.org/2000/svg';
  const el = (t, a = {}, ...kids) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); e.append(...kids); return e; };
  let best = {}; try { best = JSON.parse(localStorage.getItem('bridge-best')) || {}; } catch {}
  let lv = 0, bars = [], past = [], pick = null, raf = 0, busy = false;
  const L = () => T.LEVELS[lv], u = () => Math.min(130, 760 / L().panels), X = (x) => 480 + (x - L().panels / 2) * u(), Y = (y) => 305 - y * u();
  const steel = () => bars.reduce((s, b) => s + T.len(b), 0), tell = (t) => { $('#tell').textContent = t; };
  const norm = (a, b) => (a[0] - b[0] || a[1] - b[1]) < 0 ? [...a, ...b] : [...b, ...a], same = (a, b) => a.every((v, i) => v === b[i]);
  const keep = () => { past.push(bars.map((b) => [...b])); if (past.length > 100) past.shift(); };
  const colour = (r) => { const m = Math.min(1, Math.abs(r)); if (m < 0.04) return '#8d8379'; const from = [141, 131, 121], to = r > 0 ? [33, 96, 176] : [194, 45, 20], t = 0.35 + 0.65 * m; return `rgb(${from.map((v, i) => Math.round(v + (to[i] - v) * t))})`; };
  const stop = () => { cancelAnimationFrame(raf); busy = false; $('#test').textContent = 'Send the truck'; };

  const line = (b, a) => el('line', { x1: X(b[0]), y1: Y(b[1]), x2: X(b[2]), y2: Y(b[3]), ...a });
  let lines = [], truck;
  const render = () => {
    const n = L().panels, l = X(0), r = X(n);
    lines = [];
    const kids = [
      el('path', { d: `M0 400C160 388 300 408 480 398S800 392 960 402V470H0Z`, fill: '#5e97a8' }), el('path', { d: 'M0 430C200 420 330 438 520 428S820 424 960 432', stroke: '#a9cbd4', 'stroke-width': 4, fill: 'none' }),
      el('path', { d: `M-3000 311H${l + 4}L${l + 14} 360L${l - 18} 470H-3000V311Z`, fill: '#14574f' }), el('path', { d: `M3960 311H${r - 4}L${r - 14} 360L${r + 18} 470H3960Z`, fill: '#0d3c38' }),
      el('path', { d: `M-3000 305H${l}M${r} 305H3960`, stroke: '#152422', 'stroke-width': 13 }),
    ];
    T.deck(n).concat(bars).forEach((b, i) => {
      const own = i >= n, s = line(b, { class: own ? 'm' : '', stroke: own ? '#5e554e' : '#152422', 'stroke-width': own ? 9 : 13 });
      lines.push(s); kids.push(s);
      if (own) { const h = line(b, { class: 'hit' }); h.addEventListener('click', () => { if (busy) return; keep(); bars = bars.filter((q) => q !== b); pick = null; change('Bar removed.'); }); kids.push(h); }
    });
    truck = el('g', { visibility: 'hidden' }, el('rect', { x: -44, y: -50, width: 60, height: 34, rx: 3, fill: '#e8c468', stroke: '#152422', 'stroke-width': 3 }), el('path', { d: 'M18-40H36L46-26V-16H18Z', fill: '#fff', stroke: '#152422', 'stroke-width': 3 }), el('circle', { cx: -24, cy: -13, r: 9, fill: '#152422' }), el('circle', { cx: 28, cy: -13, r: 9, fill: '#152422' }));
    const joints = el('g');
    for (let y = 2; y >= -1; y--) for (let x = 0; x <= n; x++) {
      if (y === -1 && (x === 0 || x === n)) continue; // inside the bank
      const used = y === 0 || bars.some((b) => (b[0] === x && b[1] === y) || (b[2] === x && b[3] === y)), on = pick && pick[0] === x && pick[1] === y;
      const g = el('g', { class: `joint${on ? ' sel' : ''}`, tabindex: 0, role: 'button', 'data-at': `${x},${y}`, 'aria-pressed': !!on, 'aria-label': `Joint ${x * T.G} m along, ${y === 0 ? 'deck level' : `${Math.abs(y) * T.G} m ${y > 0 ? 'above' : 'below'} the deck`}` },
        el('circle', { cx: X(x), cy: Y(y), r: u() * 0.36, fill: 'transparent' }), el('circle', { cx: X(x), cy: Y(y), r: used ? 11 : 9, class: used ? 'j' : 'free' }));
      g.addEventListener('click', () => tap(x, y)); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(x, y); } });
      joints.append(g);
    }
    const focus = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.at;
    board.replaceChildren(...kids, truck, joints);
    if (focus) { const f = board.querySelector(`[data-at="${focus}"]`); if (f) f.focus({ preventScroll: true }); }
    const s = steel(), over = s > L().steel;
    $('#steel').textContent = `${n * T.G} m span, ${L().truck} kN truck. Steel: ${s.toFixed(0)} of ${L().steel} m${best[lv] ? `. Your best: ${best[lv]} m` : ''}`;
    $('#fill').style.width = `${Math.min(100, s / L().steel * 100)}%`; $('#meter').classList.toggle('over', over);
    $('#undo').disabled = !past.length; $('#clear').disabled = !bars.length;
  };
  const change = (t) => { render(); if (t) tell(t); };

  const tap = (x, y) => {
    if (busy) return;
    if (!pick) { pick = [x, y]; render(); return tell('Now tap the joint where this bar should end.'); }
    const [a, b] = pick; pick = null;
    if (a === x && b === y) return change('Tap a joint to start a bar.');
    const m = norm([a, b], [x, y]), dx = m[2] - m[0], dy = Math.abs(m[3] - m[1]);
    if (dx > 1 || dy > 2 || (dx === 0 && dy === 2)) return change('That bar is too long. Reach the next joint over, up to two rows up.');
    if (dy === 0 && m[1] === 0) return change('The deck already joins those two.');
    const old = bars.find((q) => same(q, m)); keep();
    if (old) { bars = bars.filter((q) => q !== old); return change('Bar removed.'); }
    bars.push(m); change(`Bar added: ${T.len(m).toFixed(1)} m. It can push with ${T.capacity(m, -1).toFixed(0)} kN before it buckles.`);
  };

  const finish = (t) => { stop(); tell(t); };
  const test = () => {
    if (busy) { stop(); render(); return tell('Stopped.'); }
    pick = null; render();
    if (steel() > L().steel) return tell(`Too much steel: you have used ${steel().toFixed(0)} m and may use ${L().steel} m. Tap a bar to remove it.`);
    const r = T.run(L(), bars);
    if (!r.stable) return tell(bars.length ? 'This shape can fold up without any bar stretching, so it cannot stand. Every joint needs to be locked in by triangles.' : 'The deck alone just folds. Add bars that form triangles with it.');
    busy = true; $('#test').textContent = 'Stop'; truck.setAttribute('visibility', 'visible');
    const n = L().panels, end = r.fail ? r.fail.step : r.xs.length - 1, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, secs = calm ? 0.01 : 1 + n * 0.55, t0 = performance.now();
    const paint = (s) => { r.F[s].forEach((f, i) => lines[i].setAttribute('stroke', colour(f / T.capacity(r.all[i], f)))); truck.setAttribute('transform', `translate(${X(r.xs[s])} ${Y(0)})`); };
    const fall = (t1) => {
      const b = r.fail.bar; lines[b].setAttribute('stroke-dasharray', '14 12');
      const why = r.fail.force > 0 ? `was pulled with ${r.fail.force.toFixed(0)} kN and snapped` : `was pushed with ${(-r.fail.force).toFixed(0)} kN and buckled`;
      const msg = `It broke. The dashed bar ${why}; it can take ${T.capacity(r.all[b], r.fail.force).toFixed(0)} kN. Try sharing its load or making it shorter.`;
      if (calm) return finish(msg);
      const go = (now) => { const t = (now - t0 - t1) / 1000; truck.setAttribute('transform', `translate(${X(r.xs[end])} ${Y(0) + 260 * t * t}) rotate(${50 * t})`); if (t < 0.9) raf = requestAnimationFrame(go); else finish(msg); };
      raf = requestAnimationFrame(go);
    };
    const tick = (now) => {
      const s = Math.min(end, Math.floor((now - t0) / 1000 / secs * (r.xs.length - 1))); paint(Math.max(0, s));
      if (s < end) { raf = requestAnimationFrame(tick); return; }
      if (r.fail) return fall(now - t0);
      const used = Math.round(steel()), record = !best[lv] || used < best[lv];
      if (record) { best[lv] = used; try { localStorage.setItem('bridge-best', JSON.stringify(best)); } catch {} }
      const worst = Math.round(r.peak * 100);
      finish(`It holds. You used ${used} m of steel and the busiest bar reached ${worst}% of its limit.${record ? ' That is your best so far.' : ''} ${lv < T.LEVELS.length - 1 ? 'Can you do it with less, or try the next level?' : 'Can you do it with less?'}`);
      $('#steel').textContent = `${n * T.G} m span, ${L().truck} kN truck. Steel: ${used} of ${L().steel} m. Your best: ${best[lv]} m`;
    };
    tell('The truck is on its way.'); raf = requestAnimationFrame(tick);
  };
  const level = (i) => {
    stop(); lv = i; bars = []; past = []; pick = null;
    [...$('#levels').children].forEach((b, j) => b.setAttribute('aria-pressed', j === i));
    change(`${L().name}: tap a joint to start a bar.`);
  };
  T.LEVELS.forEach((l, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn line'; b.textContent = l.name; b.addEventListener('click', () => level(i)); $('#levels').append(b); });
  $('#test').addEventListener('click', test);
  $('#undo').addEventListener('click', () => { stop(); if (past.length) bars = past.pop(); pick = null; change('Last step undone.'); });
  $('#clear').addEventListener('click', () => { stop(); keep(); bars = []; pick = null; change('Cleared. Undo brings it back.'); });
  $('#example').addEventListener('click', () => { stop(); keep(); bars = T.example(L().panels); pick = null; change('This is a Pratt truss. Send the truck, then try to beat it with less steel.'); });
  level(0);
})();
