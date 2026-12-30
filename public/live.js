// Small interactions for each section. Everything stays readable and usable without this file.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, NS = 'http://www.w3.org/2000/svg';
  const make = (t, a, text) => { const n = document.createElement(t); Object.entries(a || {}).forEach(([k, v]) => n.setAttribute(k, v)); if (text) n.textContent = text; return n; };
  const choose = (all, one) => all.forEach((b) => b.setAttribute('aria-pressed', b === one));
  $$('[data-live]').forEach((n) => { n.hidden = false; });

  // Reading progress and the current section in the menu
  const top = $('header.top'), bar = make('i', { class: 'read', 'aria-hidden': 'true' }); top.appendChild(bar);
  let due = 0;
  const read = () => { due = 0; const d = document.documentElement, all = d.scrollHeight - innerHeight; bar.style.transform = `scaleX(${all > 0 ? Math.min(1, Math.max(0, scrollY / all)) : 0})`; };
  addEventListener('scroll', () => { if (!due) due = requestAnimationFrame(read); }, { passive: true }); addEventListener('resize', read); read();
  const links = new Map($$('#nav a[href^="#"]').map((a) => [a.getAttribute('href').slice(1), a]));
  if (window.IntersectionObserver && links.size) {
    const spy = new IntersectionObserver((es) => es.forEach((e) => { const a = links.get(e.target.id); if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }), { rootMargin: '-45% 0px -54% 0px' });
    links.forEach((a, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
  }

  // Research interests: tap one to read what it means
  const about = $('#interest');
  if (about) $$('.tags button').forEach((b, i, all) => b.addEventListener('click', () => {
    const open = b.getAttribute('aria-pressed') === 'true'; choose(all, open ? null : b);
    about.textContent = open ? '' : b.dataset.say;
    if (!open && b.dataset.to) { about.append(' ', make('a', { href: b.dataset.to }, 'See the project')); }
  }));

  // Pushover slider on the thesis drawing (schematic curves, no project values)
  const push = $('#push');
  if (push) {
    const svg = $('.lead .draw svg'), paths = $$('path', svg).slice(1, 3), out = $('#push-say');
    const dots = paths.map((p, i) => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', 11); c.setAttribute('class', i ? 'dot-new' : 'dot-old'); svg.appendChild(c); return c; });
    const at = (p, x) => { let a = 0, b = p.getTotalLength(); for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (p.getPointAtLength(m).x < x) a = m; else b = m; } return p.getPointAtLength(a); };
    const show = () => {
      const x = 70 + push.value * 3.4;
      paths.forEach((p, i) => { const q = at(p, Math.min(x, i ? 411 : 299.5)); dots[i].setAttribute('cx', q.x); dots[i].setAttribute('cy', q.y); });
      out.textContent = x < 72 ? 'Drag to push the roof sideways.' : x < 150 ? 'Both buildings resist, and the jacketed one is stiffer.' : x < 290 ? 'The existing building has reached its strength. The jacketed one carries more.' : x < 400 ? 'The existing building has lost strength. The jacketed one still holds.' : 'Now the jacketed building passes its peak too.';
    };
    push.addEventListener('input', show); show();
  }

  // Guess the result of the conference paper
  const quiz = $('#quiz');
  if (quiz) {
    const hs = $$('[data-h]', quiz), gs = $$('[data-g]', quiz), say = $('#quiz-say'); let h = '3';
    const found = {
      3: [['pin'], 'For three storeys, the pinned base came closest to the soil model in displacement, although its support rotated much more.'],
      6: [['spring'], 'For six storeys, springs matched the soil model best.'],
      10: [['spring', 'fixed'], 'For ten storeys, springs and a fixed base both came close to the soil model.'],
    };
    hs.forEach((b) => b.addEventListener('click', () => { h = b.dataset.h; choose(hs, b); choose(gs, null); say.textContent = 'Now pick a support.'; }));
    gs.forEach((b) => b.addEventListener('click', () => { choose(gs, b); say.textContent = `${found[h][0].includes(b.dataset.g) ? 'Right.' : 'Not this one.'} ${found[h][1]}`; }));
  }

  // Experience: highlight the lines about one tool or topic
  const picks = $$('#focus button'), lines = $$('#experience .what li');
  picks.forEach((b) => b.addEventListener('click', () => {
    const open = b.getAttribute('aria-pressed') === 'true', re = new RegExp(b.dataset.find, 'i'); choose(picks, open ? null : b);
    lines.forEach((l) => { const hit = !open && re.test(l.textContent); l.classList.toggle('hit', hit); l.classList.toggle('dimmed', !open && !hit); });
  }));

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

  // Comment starters
  const body = $('#c-body');
  $$('#starters button').forEach((b) => b.addEventListener('click', () => { if (!body.value.trim() || $$('#starters button').some((o) => o.dataset.text === body.value)) body.value = b.dataset.text; body.focus(); body.setSelectionRange(body.value.length, body.value.length); }));

  // The crane's load follows the mouse across the section
  const load = $('.crane .load'), site = $('#about');
  if (load && !calm) site.addEventListener('pointermove', (e) => { const r = site.getBoundingClientRect(); load.style.transform = `translateX(${(-52 + 76 * (e.clientX - r.left) / r.width).toFixed(1)}px)`; }, { passive: true });

  // A truck crosses the bridge above the footer when it comes into view, and again when tapped
  const sky = $('.skyline'), truck = $('.skyline .truck');
  if (truck && truck.animate && !calm) {
    const drive = () => truck.animate([{ transform: 'translateX(-330px)', opacity: 0 }, { transform: 'translateX(-300px)', opacity: 1, offset: 0.05 }, { transform: 'translateX(320px)', opacity: 1, offset: 0.95 }, { transform: 'translateX(345px)', opacity: 0 }], { duration: 7000 });
    if (window.IntersectionObserver) new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting) { drive(); o.disconnect(); } }), { threshold: 0.6 }).observe(sky);
    sky.addEventListener('click', () => { if (!truck.getAnimations || !truck.getAnimations().length) drive(); });
  }

  // Pictures lean towards the mouse with a soft light on them. On touch screens they lean as they scroll past, and under a finger.
  const frames = [];
  const lens = (box, area, kind) => { if (!box) return; box.classList.add('lens', kind); frames.push(box);
    area.addEventListener('pointermove', (e) => {
      const r = area.getBoundingClientRect(), x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) - 0.5, y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) - 0.5;
      const b = box.getBoundingClientRect(), s = box.style;
      s.setProperty('--gx', `${(100 * (e.clientX - b.left) / b.width).toFixed(1)}%`); s.setProperty('--gy', `${(100 * (e.clientY - b.top) / b.height).toFixed(1)}%`); box.classList.add('lit');
      if (calm) return;
      const deg = box.offsetWidth > 700 ? 5 : 9; // large pictures lean less
      s.setProperty('--ry', `${(x * deg).toFixed(2)}deg`); s.setProperty('--rx', `${(-y * deg).toFixed(2)}deg`); s.setProperty('--ix', `${(-x * 4).toFixed(2)}%`); s.setProperty('--iy', `${(-y * 4).toFixed(2)}%`);
    }, { passive: true });
    const rest = () => { box.classList.remove('lit'); ['--rx', '--ry', '--ix', '--iy'].forEach((v) => box.style.removeProperty(v)); drift(); };
    area.addEventListener('pointerleave', rest); area.addEventListener('pointercancel', rest);
  };
  const seen = new Set(), touch = matchMedia('(hover: none)').matches; let tick = 0;
  const drift = () => { tick = 0; if (!touch || calm) return; seen.forEach((b) => { if (b.classList.contains('lit')) return; const r = b.getBoundingClientRect(), t = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / (innerHeight / 2))); b.style.setProperty('--rx', `${(-t * 7).toFixed(2)}deg`); b.style.setProperty('--iy', `${(t * 2).toFixed(2)}%`); }); };
  const hero = $('.hero .me'); lens(hero, $('.hero .open') || hero, 'flat');
  $$('.work article').forEach((a) => lens($('.draw', a), a, 'plain'));
  $$('.who > img, .event img, #contact aside > img, .shots img, .prose .pic img').forEach((im) => {
    const w = make('span'); im.parentNode.insertBefore(w, im); w.appendChild(im); lens(w, w, im.closest('.shots, .pic') ? 'plain' : 'photo');
  });
  if (touch && !calm && window.IntersectionObserver) {
    const io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))); drift(); });
    frames.forEach((f) => io.observe(f)); addEventListener('scroll', () => { if (!tick) tick = requestAnimationFrame(drift); }, { passive: true });
  }
})();
