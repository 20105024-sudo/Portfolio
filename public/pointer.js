// A soft glow around the dot cursor (the dot itself is set in site.css). It never shows on touch screens.
(() => {
  if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const glow = document.createElement('i'); glow.className = 'glow'; glow.setAttribute('aria-hidden', 'true'); document.body.appendChild(glow);
  let x = 0, y = 0, tx = 0, ty = 0, raf = 0, last = 0, on = false;
  const step = (now) => {
    const k = calm.matches ? 1 : 1 - Math.exp(-Math.min(50, now - last) / 45); last = now;
    x += (tx - x) * k; y += (ty - y) * k;
    glow.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.2 ? requestAnimationFrame(step) : 0; // stops when it has caught up
  };
  const hide = () => { on = false; glow.classList.remove('on'); };
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return hide();
    tx = e.clientX; ty = e.clientY;
    if (!on) { on = true; x = tx; y = ty; glow.classList.add('on'); }
    const t = e.target && e.target.closest ? e.target : null;
    glow.classList.toggle('hot', !!(t && t.closest('a,button,label.check,summary,.can-zoom,.joint,.hit,.work article')));
    glow.classList.toggle('typing', !!(t && t.closest('input:not([type=checkbox]),textarea,select,dialog')));
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', hide); addEventListener('blur', hide);
})();
