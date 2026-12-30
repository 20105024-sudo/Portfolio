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

  // A truck crosses the bridge above the footer once, when it comes into view
  const sky = $('.skyline'), truck = $('.skyline .truck');
  if (truck && truck.animate && window.IntersectionObserver && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); truck.animate([{ transform: 'translateX(-330px)', opacity: 0 }, { transform: 'translateX(-300px)', opacity: 1, offset: 0.05 }, { transform: 'translateX(0)', opacity: 1 }], { duration: 6000, easing: 'ease-out' }); } }, { threshold: 0.6 }).observe(sky);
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
