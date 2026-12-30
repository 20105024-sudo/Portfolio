// Quiet extras. The page is complete without this file.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const make = (t, a, text) => { const n = document.createElement(t); Object.entries(a || {}).forEach(([k, v]) => n.setAttribute(k, v)); if (text) n.textContent = text; return n; };

  // The current section in the menu
  const links = new Map($$('#nav a[href^="#"]').map((a) => [a.getAttribute('href').slice(1), a]));
  if (window.IntersectionObserver && links.size) {
    const spy = new IntersectionObserver((es) => es.forEach((e) => { const a = links.get(e.target.id); if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }), { rootMargin: '-45% 0px -54% 0px' });
    links.forEach((a, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
  }

  // Touch screens have no hover, so a picture grows a little while it is in the middle of the screen
  if (window.IntersectionObserver && matchMedia('(hover: none)').matches) {
    const mid = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('near', e.isIntersecting)), { rootMargin: '-35% 0px -35% 0px' });
    $$('.frame,.work .draw').forEach((n) => mid.observe(n));
  }

  // Comparison slider: before and after retrofitting, or models A to D from the paper
  const cmp = $('#compare');
  if (cmp) {
    cmp.hidden = false;
    const tabs = $$('[data-show]', cmp);
    tabs.forEach((b) => b.addEventListener('click', () => tabs.forEach((o) => { const on = o === b; o.setAttribute('aria-pressed', on); $(`#cmp-${o.dataset.show}`).hidden = !on; })));
    const say = (n, t) => { if (n.textContent !== t) n.textContent = t; };

    const fit = $('#fit'), jk = $('#jk'), tie = $('#tie'), bars = $$('#bars circle');
    const nums = (t) => t.split(' ').map(Number), lines = $$('.now[data-before]', cmp).map((n) => ({ n, a: nums(n.dataset.before), b: nums(n.dataset.after) }));
    // Both ends get the same number of points, so one curve can glide into the other.
    const spread = (p, m = 60) => { const q = [], L = [0]; for (let i = 2; i < p.length; i += 2) L.push(L[L.length - 1] + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1])); for (let k = 0, i = 0; k <= m; k++) { const d = L[L.length - 1] * k / m; while (i < L.length - 2 && L[i + 1] < d) i++; const t = (d - L[i]) / (L[i + 1] - L[i] || 1); q.push(p[2 * i] + t * (p[2 * i + 2] - p[2 * i]), p[2 * i + 1] + t * (p[2 * i + 3] - p[2 * i + 1])); } return q; };
    lines.forEach((l) => { l.p = spread(l.a); l.q = spread(l.b); });
    const box = (n, h) => { n.setAttribute('x', -h); n.setAttribute('y', -h); n.setAttribute('width', 2 * h); n.setAttribute('height', 2 * h); };
    const draw = () => {
      const t = fit.value / 100, half = 60 + 42 * t;
      box(jk, half); box(tie, Math.max(60, half - 13)); tie.style.opacity = t; $('#bars').style.opacity = t;
      bars.forEach((c) => { c.setAttribute('cx', c.dataset.x * Math.max(60, half - 22)); c.setAttribute('cy', c.dataset.y * Math.max(60, half - 22)); });
lines.forEach((l) => l.n.setAttribute('points', t === 0 ? l.n.dataset.before : t === 1 ? l.n.dataset.after : l.p.map((v, i) => (v + (l.q[i] - v) * t).toFixed(1)).join(' ')));
      say($('#fit-say'), t < 0.05 ? 'Before: the building peaks at about 86 kip along X but only 46 kip along Y, its weak direction.' : t < 0.95 ? 'New concrete, bars and ties are wrapped around the column: 10 by 10 inches becomes 18 by 18.' : 'After: about 108 kip along X and 82 kip along Y, and the curves run on past 9 inches instead of stopping at 4 to 6.');
      fit.setAttribute('aria-valuetext', t < 0.05 ? 'Before' : t < 0.95 ? `${fit.value} percent` : 'After');
    };
    fit.addEventListener('input', draw); draw();

    const model = $('#model'), names = $$('.four button', cmp);
    const pick = () => { const n = names[model.value]; cmp.dataset.model = 'ABCD'[model.value]; names.forEach((o) => o.setAttribute('aria-pressed', o === n)); say($('#model-say'), n.dataset.say); model.setAttribute('aria-valuetext', n.textContent); };
    model.addEventListener('input', pick); names.forEach((n) => n.addEventListener('click', () => { model.value = n.dataset.i; pick(); })); pick();
  }

  // Photos and drawings open large, with next and previous
  const pics = $$('.event img, .shots img, .prose .pic img');
  if (pics.length && window.HTMLDialogElement && HTMLDialogElement.prototype.showModal) {
    const box = make('dialog', { class: 'zoom', 'aria-label': 'Larger picture' }), img = make('img', { alt: '' }), cap = make('p'), row = make('div', { class: 'row' });
    const btn = (t, f) => { const b = make('button', { class: 'btn', type: 'button' }, t); b.addEventListener('click', f); row.appendChild(b); return b; };
    let i = 0;
    const show = (n) => { if (!img.parentNode) box.insertBefore(img, cap); i = (n + pics.length) % pics.length; const f = pics[i].closest('figure'); img.src = pics[i].currentSrc || pics[i].src; img.alt = pics[i].alt; cap.textContent = f ? $('figcaption', f).textContent : pics[i].alt; };
    if (pics.length > 1) { btn('Previous', () => show(i - 1)); btn('Next', () => show(i + 1)); }
    btn('Close', () => box.close());
    box.append(cap, row); document.body.appendChild(box);
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
    box.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); });
    pics.forEach((p, n) => {
      const open = () => { show(n); box.showModal(); };
      p.setAttribute('tabindex', '0'); p.setAttribute('role', 'button'); p.setAttribute('aria-label', `Enlarge picture: ${p.alt}`); p.classList.add('can-zoom');
      p.addEventListener('click', open); p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
    box.addEventListener('close', () => pics[i].focus({ preventScroll: true }));
  }
})();
