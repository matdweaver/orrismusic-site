// orrismusic.com v3: the Apple TV clips and the waitlist. Progressive: without this file the clips are
// stills with captions and the form opens an email. No analytics; the only request is the waitlist's own.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // ---- Apple TV: one large clip, the three names choose it. Plays only while on screen, never under
  // reduced motion (the poster frame stays), and loads nothing until it first plays (preload="none").
  document.querySelectorAll('[data-tvm]').forEach((tvm) => {
    const tabs = [...tvm.querySelectorAll('[role=tab]')];
    const clip = (tab) => document.getElementById(tab.getAttribute('aria-controls'));
    let active = tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];
    let visible = false;
    const sync = () => {
      tabs.forEach((t) => {
        const v = clip(t).querySelector('video');
        if (t === active && visible && !still.matches && !document.hidden) v.play().catch(() => {});
        else v.pause();
      });
    };
    const choose = (tab, focus) => {
      if (tab === active) return;
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        clip(t).classList.toggle('on', on);
      });
      clip(active).querySelector('video').pause();
      active = tab;
      const v = clip(tab).querySelector('video');
      if (v.readyState > 0) v.currentTime = 0;
      if (focus) tab.focus();
      sync();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => choose(t));
      t.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        choose(tabs[(i + step + tabs.length) % tabs.length], true);
      });
    });
    tvm.querySelectorAll('.tvm-clip').forEach((f) => f.setAttribute('role', 'tabpanel'));
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { threshold: 0.35 })
      .observe(tvm.querySelector('.tvm-stage'));
    document.addEventListener('visibilitychange', sync);
    still.addEventListener('change', sync);
  });

  // ---- Waitlist. The provider's URL is the one attribute on <html>; until it's set, submit opens a
  // prefilled email to support@ and the after-submit line shows.
  const endpoint = document.documentElement.dataset.waitlistEndpoint || '';
  const looksLikeEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  document.querySelectorAll('[data-waitlist]').forEach((form) => {
    const input = form.querySelector('input[type=email]');
    const msg = form.querySelector('.wl-msg');
    const say = (key, error) => {
      msg.textContent = msg.dataset[key];
      form.classList.toggle('wl-error', !!error);
      input.setAttribute('aria-invalid', String(!!error));
    };
    input.addEventListener('input', () => { if (form.classList.contains('wl-error')) { msg.textContent = ''; form.classList.remove('wl-error'); input.removeAttribute('aria-invalid'); } });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = input.value.trim();
      if (!looksLikeEmail(email)) { say('invalid', true); input.focus(); return; }
      if (!endpoint) {
        location.href = 'mailto:support@orrismusic.com?subject=Waitlist&body=' + encodeURIComponent(email);
        form.classList.add('wl-done'); say('done');
        return;
      }
      const button = form.querySelector('button');
      button.disabled = true;
      try {
        const res = await fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(String(res.status));
        form.classList.add('wl-done'); say('done');
      } catch {
        say('failed', true);
      } finally {
        button.disabled = false;
      }
    });
  });
})();
