// Rivano signature intro: "From Blueprint to Reality".
// Loaded synchronously in <head> (tiny) so the decision is made before first paint.
// Shown once per browsing session, never on partner portals, never with reduced motion.
// The page renders underneath; the overlay is decorative and can be dismissed with any click or key.
(() => {
  const root = document.documentElement;
  let seen = true;
  try {
    seen = sessionStorage.getItem('rivano.intro') === '1';
    sessionStorage.setItem('rivano.intro', '1');
  } catch { /* Private mode: skip the intro. */ }
  const portal = /^\/(admin|broker|vendor|partner)(\/|$)/.test(location.pathname);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (seen || portal || reduced) return;
  root.classList.add('intro');

  function finish() {
    root.classList.remove('intro');
    document.querySelector('.brand-intro')?.remove();
  }

  document.addEventListener('DOMContentLoaded', () => {
    const overlay = document.querySelector('.brand-intro');
    if (!overlay) return finish();
    const mark = overlay.querySelector('.brand-intro-mark');
    const target = document.querySelector('.brand--header img');
    const skip = () => { overlay.classList.add('is-leaving'); setTimeout(finish, 220); };
    overlay.addEventListener('click', skip, { once: true });
    addEventListener('keydown', skip, { once: true });
    addEventListener('wheel', skip, { once: true, passive: true });
    addEventListener('touchmove', skip, { once: true, passive: true });

    // 1600–1800ms: glide the finished mark into its permanent navbar position.
    setTimeout(() => {
      if (!target || !mark.animate) return;
      const from = mark.getBoundingClientRect();
      const to = target.getBoundingClientRect();
      if (!to.width) return;
      const scale = to.width / from.width;
      const x = to.left + to.width / 2 - (from.left + from.width / 2);
      const y = to.top + to.height / 2 - (from.top + from.height / 2);
      mark.animate([{ transform: 'none' }, { transform: `translate(${x}px, ${y}px) scale(${scale})` }],
        { duration: 260, easing: 'cubic-bezier(.65, 0, .35, 1)', fill: 'forwards' });
    }, 1560);
    setTimeout(finish, 1850);
  });
  // Safety net: never leave the overlay up, even if DOMContentLoaded is slow.
  setTimeout(finish, 4000);
})();
