// Sections rise gently into place the first time they are scrolled to. Without this script everything is simply visible.
(() => {
  if (!window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const items = document.querySelectorAll('.head,.about>*,.work article,.papers>li,.compare,.time>li,.wins>li,.shots>*,.teaser>*,.said>li,.touch>*,.art');
  const seen = new IntersectionObserver((es) => {
    es.filter((e) => e.isIntersecting).forEach((e, i) => {
      const el = e.target; seen.unobserve(el);
      el.style.animationDelay = Math.min(i, 5) * 80 + 'ms'; el.classList.remove('wait'); el.classList.add('rise');
      el.addEventListener('animationend', (a) => { if (a.target === el) { el.classList.remove('rise'); el.style.animationDelay = ''; } });
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach((el) => { if (el.getBoundingClientRect().top > innerHeight * 0.92 && !el.parentElement.closest('.wait')) { el.classList.add('wait'); seen.observe(el); } });
  addEventListener('beforeprint', () => items.forEach((el) => el.classList.remove('wait')));
  // Keyboard users never land on something still hidden.
  addEventListener('focusin', (e) => { const w = e.target.closest && e.target.closest('.wait'); if (w) { w.classList.remove('wait'); seen.unobserve(w); } });
})();
