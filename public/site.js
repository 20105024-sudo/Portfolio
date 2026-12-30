(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // Menu
  const menu = $('#menu'), nav = $('#nav');
  const openMenu = (on) => { nav.classList.toggle('open', on); menu.setAttribute('aria-expanded', on); menu.textContent = on ? 'Close' : 'Menu'; };
  menu.addEventListener('click', () => openMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a,button')) openMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { openMenu(false); menu.focus(); } });

  // CV dialog
  const cv = $('#cv');
  const openCv = () => { if (!cv.open) cv.showModal ? cv.showModal() : cv.setAttribute('open', ''); };
  const closeCv = () => (cv.close ? cv.close() : cv.removeAttribute('open'));
  document.addEventListener('click', (e) => { if (e.target.closest('[data-cv]')) openCv(); });
  $('[data-close]').addEventListener('click', closeCv);
  cv.addEventListener('click', (e) => { if (e.target === cv) closeCv(); });
  const fromHash = () => { if (location.hash === '#cv') openCv(); };
  addEventListener('hashchange', fromHash); fromHash();

  // Visiting card
  const share = $('#share');
  if (share) share.addEventListener('click', async () => {
    const url = 'https://rubyat.me/card/';
    try { if (navigator.share) return await navigator.share({ title: document.title, url }); await navigator.clipboard.writeText(url); share.textContent = 'Link copied'; }
    catch (e) { if (e.name !== 'AbortError') share.textContent = 'rubyat.me/card'; }
  });

  // Database: Postgres functions over Supabase's REST API. The tables cannot be read from here.
  const { dbUrl, dbKey } = document.body.dataset;
  const call = async (fn, args) => {
    const r = await fetch(`${dbUrl}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: dbKey, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
    const data = await r.json().catch(() => null);
    if (!r.ok) { const e = new Error(data && data.message || 'failed'); e.known = !!data && data.code === 'P0001'; throw e; }
    return data;
  };
  const save = ({ filename, content }) => {
    const bytes = Uint8Array.from(atob(content.replace(/\s/g, '')), (c) => c.charCodeAt(0));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })); a.download = filename;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  };
  const thanks = {
    request_cv: 'Thank you. Your download has started.',
    send_request: 'Thank you. Your request has been sent.',
    add_comment: 'Thank you. Your comment will appear once I have read it.',
  };
  $$('form[data-rpc]').forEach((form) => form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const out = $('.status', form), btn = $('[type=submit]', form), fn = form.dataset.rpc;
    const say = (t, ok) => { out.textContent = t; out.className = `status full ${ok ? 'ok' : 'err'}`; };
    if (!dbUrl || !dbKey) return say('This is a preview. The form is not connected to the database yet, so nothing was sent.');
    btn.disabled = true; out.textContent = '';
    try {
      const args = Object.fromEntries([...new FormData(form)].map(([k, v]) => [`p_${k}`, v.trim()]));
      const data = await call(fn, args);
      if (fn === 'request_cv') { if (!data) throw new Error('no file'); save(data); }
      form.reset(); say(thanks[fn], true);
    } catch (err) {
      say(err.known ? err.message : 'Something went wrong and this was not sent. Please try again in a minute.');
    } finally { btn.disabled = false; }
  }));

  // Approved comments. Always text, never markup.
  const said = $('#said');
  if (said) {
    const show = (list) => said.replaceChildren(...(list.length ? list.map((c) => {
      const li = document.createElement('li'), p = document.createElement('p'), f = document.createElement('footer'), b = document.createElement('strong');
      p.textContent = c.body; b.textContent = c.name;
      f.append(b, `${c.role ? `, ${c.role}` : ''}. ${new Date(c.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`);
      li.append(p, f); return li;
    }) : [Object.assign(document.createElement('li'), { textContent: 'No comments yet. Yours could be the first.' })]));
    if (dbUrl && dbKey) call('list_comments', {}).then(show, () => { said.textContent = 'Comments could not be loaded right now.'; });
    else show([]);
  }

  // Shear-frame model: N equal storeys, 5% damping in the first mode, period 0.1 s per storey.
  const svg = $('.frames');
  if (!svg) return;
  const H = 40, W = 104, BASE = 424, FPS = 60, T = 14, DT = 0.001, STEPS = Math.round(1 / (FPS * DT)), h0 = 1 / (FPS * STEPS);
  const waves = [[0.95, 1, 0.3], [0.62, 0.42, 1.9], [0.41, 0.2, 4.1], [0.29, 0.09, 2.2]]; // period, amplitude, phase
  const ug = (t) => t <= 0 || t >= 9 ? 0 : Math.sin(Math.PI * Math.min(t / 2.4, 1) / 2) ** 2 * Math.cos(Math.PI * Math.max(0, (t - 3.2) / 5.8) / 2) ** 2 * waves.reduce((s, [P, A, f]) => s + A * Math.sin(2 * Math.PI * t / P + f), 0);
  const acc = (t) => (ug(t + 1e-3) - 2 * ug(t) + ug(t - 1e-3)) / 1e-6;
  const frames = $$('g[data-n]', svg).map((g) => ({ n: +g.dataset.n, x: +g.dataset.x, cols: $$('.col', g), slabs: $$('.slab', g), base: $('.base', g), hist: [] }));
  const total = T * FPS;
  const accs = Float64Array.from({ length: total * STEPS }, (_, i) => acc(i * h0));
  let top = 0, drift = 0;
  frames.forEach((f) => {
    const w1 = 2 * Math.PI / (0.1 * f.n), k = (w1 / (2 * Math.sin(Math.PI / (2 * (2 * f.n + 1))))) ** 2, c = 0.1 / w1 * k;
    const u = new Float64Array(f.n + 1), v = new Float64Array(f.n + 1), a = new Float64Array(f.n + 1);
    for (let s = 0; s < total * STEPS; s++) {
      if (s % STEPS === 0) f.hist.push(Float32Array.from(u));
      for (let i = 1; i <= f.n; i++) {
        let F = k * (u[i - 1] - u[i]) + c * (v[i - 1] - v[i]);
        if (i < f.n) F += k * (u[i + 1] - u[i]) + c * (v[i + 1] - v[i]);
        a[i] = F - accs[s];
      }
      for (let i = 1; i <= f.n; i++) { v[i] += a[i] * h0; u[i] += v[i] * h0; }
    }
    f.hist.forEach((h) => { for (let i = 1; i <= f.n; i++) { top = Math.max(top, Math.abs(h[i])); drift = Math.max(drift, Math.abs(h[i] - h[i - 1])); } });
  });
  const S = 46 / top;
  const pose = (f, g, h, hot) => {
      const X = (i) => f.x + g + h[i] * S;
      f.base.setAttribute('x', f.x - 16 + g);
      f.slabs.forEach((r, i) => r.setAttribute('x', X(i + 1) - 9));
      f.cols.forEach((p, j) => {
        const i = Math.floor(j / 3), o = (j % 3) * W / 2, y = BASE - i * H, a = (X(i) + o).toFixed(1), b = (X(i + 1) + o).toFixed(1);
        p.setAttribute('d', `M${a} ${y}C${a} ${y - H / 2} ${b} ${y - H / 2} ${b} ${y - H}`);
        p.classList.toggle('hot', hot && Math.abs(h[i + 1] - h[i]) > drift * 0.6);
      });
  };
  const draw = (q) => frames.forEach((f) => pose(f, ug(q / FPS) * S, f.hist[q], true));
  const [ghost, live] = $$('.trace path'), gmax = Math.max(...Array.from({ length: total }, (_, i) => Math.abs(ug(i / FPS))));
  const pts = Array.from({ length: total }, (_, i) => `${(i / total * 600).toFixed(1)} ${(30 - ug(i / FPS) / gmax * 27).toFixed(1)}`);
  ghost.setAttribute('d', `M${pts.join('L')}`);
  let raf = 0, shaking = false;
  const shake = () => {
    cancelAnimationFrame(raf); shaking = true;
    const t0 = performance.now();
    const tick = (now) => {
      const q = Math.min(total - 1, Math.max(0, Math.floor((now - t0) / 1000 * FPS)));
      draw(q); live.setAttribute('d', `M${pts.slice(0, q + 1).join('L')}`);
      if (q < total - 1) raf = requestAnimationFrame(tick); else { raf = 0; shaking = false; draw(0); live.setAttribute('d', ''); }
    };
    raf = requestAnimationFrame(tick);
  };
  $('#shake').addEventListener('click', shake);
  // Sweeping a mouse past the frames pushes them; each then swings at its own first-mode period.
  const first = frames.map((f) => ({ w: 2 * Math.PI / (0.1 * f.n), q: 0, v: 0, shape: Float32Array.from({ length: f.n + 1 }, (_, i) => Math.sin(Math.PI * i / (2 * f.n + 1)) / Math.sin(Math.PI * f.n / (2 * f.n + 1))) }));
  let prev = 0;
  const swing = (now) => {
    let dt = Math.min(0.05, (now - prev) / 1000), moving = false; prev = now;
    first.forEach((m, j) => {
      for (let i = 0; i < 20; i++) { m.v -= (m.w * m.w * m.q + 0.1 * m.w * m.v) * dt / 20; m.q += m.v * dt / 20; }
      if (Math.abs(m.q) + Math.abs(m.v / m.w) > top * 0.01) moving = true; else m.q = m.v = 0;
      pose(frames[j], 0, m.shape.map((s) => s * m.q), false);
    });
    raf = moving ? requestAnimationFrame(swing) : 0;
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Tapping one building pushes only that one.
  if (!calm) svg.addEventListener('click', (e) => {
    const g = e.target.closest('g[data-n]'); if (!g || shaking) return;
    const m = first[frames.findIndex((f) => f.n === +g.dataset.n)]; m.v = 0.8 * top * m.w;
    if (!raf) { prev = performance.now(); raf = requestAnimationFrame(swing); }
  });
  if (!calm) svg.addEventListener('pointermove', (e) => {
    if (shaking || (e.pointerType && e.pointerType !== 'mouse') || !e.movementX) return;
    const push = Math.max(-1, Math.min(1, e.movementX / 25)) * top * 0.35;
    first.forEach((m) => { m.v = Math.max(-0.7 * top * m.w, Math.min(0.7 * top * m.w, m.v + push * m.w)); });
    if (!raf) { prev = performance.now(); raf = requestAnimationFrame(swing); }
  });
  if (!calm) setTimeout(shake, 700);
})();
