// A survey-target ring that follows a mouse. Touch screens, and people who ask for less motion, never get it.
(() => {
  if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), g = document.createElementNS(NS, 'g');
  svg.setAttribute('viewBox', '-24 -24 48 48'); svg.setAttribute('class', 'aim'); svg.setAttribute('aria-hidden', 'true');
  for (const c of ['under', 'over']) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', 'M14 0A14 14 0 1 1-14 0A14 14 0 1 1 14 0M0-20V-10M0 20V10M-20 0H-10M20 0H10'); p.setAttribute('class', c); g.appendChild(p); }
  svg.appendChild(g); document.body.appendChild(svg);
  let x = 0, y = 0, tx = 0, ty = 0, raf = 0, last = 0, on = false;
  const step = (now) => {
    const k = 1 - Math.exp(-Math.min(50, now - last) / 55); last = now;
    x += (tx - x) * k; y += (ty - y) * k;
    svg.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.2 ? requestAnimationFrame(step) : 0; // stops when it has caught up
  };
  const hide = () => { on = false; svg.classList.remove('on'); };
  addEventListener('pointermove', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return hide();
    tx = e.clientX; ty = e.clientY;
    if (!on) { on = true; x = tx; y = ty; svg.classList.add('on'); }
    const t = e.target && e.target.closest ? e.target : null;
    svg.classList.toggle('hot', !!(t && t.closest('a,button,label.check,.joint,.hit,.work article')));
    svg.classList.toggle('typing', !!(t && t.closest('input,textarea,select,dialog')));
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
  }, { passive: true });
  addEventListener('pointerdown', () => svg.classList.add('down'), { passive: true });
  addEventListener('pointerup', () => svg.classList.remove('down'), { passive: true });
  document.documentElement.addEventListener('mouseleave', hide); addEventListener('blur', hide);
})();
