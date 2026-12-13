// One masthead for home and Why Orris (owner 2026-12-13). Two states, both read from IntersectionObservers:
// is-stuck once the page has moved (the masthead takes its ground), and show-mark on home once the hero
// lockup has gone up under the masthead (the small lockup appears). Why Orris shows its lockup throughout.
(() => {
  const shell = document.querySelector('.m3');
  if (!shell || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('mast-js');
  const top = document.createElement('div');
  top.setAttribute('aria-hidden', 'true');
  top.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:12px;pointer-events:none';
  document.body.prepend(top);
  new IntersectionObserver(([e]) => shell.classList.toggle('is-stuck', !e.isIntersecting)).observe(top);
  const big = document.querySelector('.hr-lockup, .b2-lockup');
  if (shell.dataset.mast !== 'home' || !big) { shell.classList.add('show-mark'); return; }
  new IntersectionObserver(([e]) => shell.classList.toggle('show-mark', !e.isIntersecting && e.boundingClientRect.top < 80),
    { rootMargin: `-${shell.offsetHeight}px 0px 0px 0px` }).observe(big);
})();
