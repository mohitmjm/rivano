// Rivano premium experience: motion system and property interactions.
// Plain JavaScript, no libraries. Everything degrades to a fully working page.
(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const connection = navigator.connection || {};
  const lite = reduced || connection.saveData || (navigator.hardwareConcurrency || 8) <= 4 || /2g/.test(connection.effectiveType || '');
  if (lite) root.classList.add('lite');
  const store = {
    get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ } },
  };
  const t = text => text; // language.js translates rendered text nodes; dynamic toasts stay short.

  function toast(message) {
    $('.toast')?.remove();
    const el = document.createElement('p');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.textContent = message;
    document.body.append(el);
    setTimeout(() => el.remove(), 2400);
  }

  // Header: transparent over the hero, solid once the visitor scrolls.
  const header = $('.overlay-header .header');
  if (header) {
    const update = () => header.classList.toggle('is-solid', scrollY > 40 || $('.mobile-menu[open]') !== null);
    update();
    addEventListener('scroll', update, { passive: true });
    $('.mobile-menu')?.addEventListener('toggle', update);
  }

  // Scroll reveals — only for content that starts below the first screen, so nothing visible ever blinks.
  if (!reduced && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('reveal-go', 'is-in');
      io.unobserve(entry.target);
    }), { rootMargin: '0px 0px -10% 0px' });
    $$('[data-reveal]').forEach((el, i) => {
      if (el.getBoundingClientRect().top < innerHeight) { el.classList.add('is-in'); return; }
      el.classList.add('reveal-wait');
      if (el.matches('.cat-rail')) el.classList.add('reveal-mask');
      el.style.transitionDelay = (el.parentElement?.children.length > 1 ? Math.min([...el.parentElement.children].indexOf(el), 5) * 70 : 0) + 'ms';
      io.observe(el);
    });
  } else {
    $$('[data-reveal]').forEach(el => el.classList.add('is-in'));
  }

  // Parallax on large photography (transform only, rAF-throttled, off on low-power devices).
  const layers = $$('[data-parallax]');
  if (layers.length && !lite) {
    let ticking = false;
    const frame = () => {
      ticking = false;
      for (const el of layers) {
        const box = el.parentElement.getBoundingClientRect();
        if (box.bottom < 0 || box.top > innerHeight) continue;
        const progress = (box.top + box.height / 2 - innerHeight / 2) / innerHeight;
        el.style.transform = `translate3d(0, ${(progress * -6).toFixed(2)}%, 0)`;
      }
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
    frame();
  }

  // Magnetic buttons (desktop, fine pointer only).
  if (finePointer && !lite) {
    for (const el of $$('[data-magnetic]')) {
      el.addEventListener('pointermove', event => {
        const box = el.getBoundingClientRect();
        const x = (event.clientX - box.left - box.width / 2) * .18;
        const y = (event.clientY - box.top - box.height / 2) * .28;
        el.style.transform = `translate(${x}px, ${y}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    }
  }

  // Hero quick search: Buy searches listings, Sell starts the listing wizard.
  for (const form of $$('[data-quick-search]')) {
    const label = $('[data-qs-label]', form);
    const sync = () => {
      const selling = form.elements.intent.value === 'sell';
      form.classList.toggle('is-sell', selling);
      form.action = selling ? '/sell' : '/buy';
      label.textContent = selling ? 'Start listing' : 'Search';
    };
    form.addEventListener('change', sync);
    form.addEventListener('submit', () => {
      for (const field of form.elements) if (!field.value || (field.name === 'intent' && field.value === 'buy') || (form.classList.contains('is-sell') && field.name === 'budget')) field.disabled = true;
    });
    sync();
  }

  // Favourites (kept on this device only).
  const favourites = new Set(store.get('rivano.favourites', []));
  const paintFavourites = () => $$('[data-favourite]').forEach(button => {
    const saved = favourites.has(button.dataset.favourite);
    button.setAttribute('aria-pressed', String(saved));
  });
  document.addEventListener('click', event => {
    const fav = event.target.closest('[data-favourite]');
    if (fav) {
      const id = fav.dataset.favourite;
      favourites.has(id) ? favourites.delete(id) : favourites.add(id);
      store.set('rivano.favourites', [...favourites]);
      paintFavourites();
      toast(favourites.has(id) ? 'Saved to your shortlist' : 'Removed from your shortlist');
      if (!reduced && fav.animate) fav.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 320 });
      applySaved();
    }
    const share = event.target.closest('[data-share]');
    if (share) {
      const url = new URL(share.dataset.share, location.origin).href;
      if (navigator.share) navigator.share({ title: share.dataset.shareTitle, url }).catch(() => {});
      else navigator.clipboard?.writeText(url).then(() => toast('Link copied')).catch(() => toast(url));
    }
  });
  paintFavourites();

  // Saved-only filter.
  const savedButton = $('[data-saved-filter]');
  function applySaved() {
    if (!savedButton) return;
    const only = savedButton.getAttribute('aria-pressed') === 'true';
    let shown = 0;
    for (const card of $$('.card')) {
      const id = $('[data-favourite]', card)?.dataset.favourite;
      const visible = !only || favourites.has(id);
      card.hidden = !visible;
      shown += visible && !card.closest('[hidden]');
    }
    $('.saved-empty').hidden = !only || shown > 0;
  }
  savedButton?.addEventListener('click', () => {
    savedButton.setAttribute('aria-pressed', String(savedButton.getAttribute('aria-pressed') !== 'true'));
    applySaved();
  });

  // Discovery tabs.
  const tabButtons = $$('[data-panel-tab]');
  tabButtons.forEach(button => button.addEventListener('click', () => {
    tabButtons.forEach(other => other.setAttribute('aria-selected', String(other === button)));
    $$('[data-panel]').forEach(panel => {
      const show = panel.dataset.panel === button.dataset.panelTab;
      panel.hidden = !show;
      if (show && !reduced && panel.animate) panel.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
    });
    applySaved();
  }));

  // Grid / list view, remembered.
  const viewButtons = $$('[data-view]');
  const setView = view => {
    viewButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === view)));
    $$('[data-view-target]').forEach(list => list.classList.toggle('cards--list', view === 'list'));
    store.set('rivano.view', view);
  };
  if (viewButtons.length) {
    viewButtons.forEach(button => button.addEventListener('click', () => setView(button.dataset.view)));
    setView(store.get('rivano.view', 'grid'));
  }

  // Journey timeline progress follows the scroll.
  const journey = $('[data-journey]');
  if (journey) {
    let ticking = false;
    const frame = () => {
      ticking = false;
      const box = journey.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (innerHeight * .7 - box.top) / box.height));
      journey.style.setProperty('--progress', reduced ? 1 : progress.toFixed(3));
      $$('li', journey).forEach(li => li.classList.toggle('is-in', li.getBoundingClientRect().top < innerHeight * .7 || reduced));
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
    frame();
  }

  // Sell wizard: keep a private draft on this device and show a review before submitting.
  const wizard = $('form[data-stepper]');
  if (wizard) {
    const key = 'rivano.sellDraft';
    const fields = () => [...wizard.elements].filter(field => field.name && !['file', 'hidden', 'checkbox', 'submit'].includes(field.type) && field.name !== 'website');
    const draft = store.get(key, null);
    if (draft && !wizard.querySelector('.error')) {
      let restored = false;
      for (const field of fields()) if (!field.value && draft[field.name]) { field.value = draft[field.name]; restored = true; }
      if (restored) {
        wizard.querySelectorAll('select').forEach(select => select.dispatchEvent(new Event('change', { bubbles: true })));
        const note = document.createElement('p');
        note.className = 'draft-note';
        note.innerHTML = '<span>Your saved draft was restored.</span> <button type="button" class="text-link">Start over</button>';
        note.querySelector('button').addEventListener('click', () => { store.set(key, null); localStorage.removeItem(key); location.reload(); });
        wizard.prepend(note);
      }
    }
    wizard.addEventListener('input', () => store.set(key, Object.fromEntries(fields().map(field => [field.name, field.value]))));
    wizard.addEventListener('submit', () => { try { localStorage.removeItem(key); } catch { /* ignore */ } });

    const last = $$('fieldset[data-step]', wizard).at(-1);
    const summary = document.createElement('dl');
    summary.className = 'review-summary';
    (last?.querySelector('legend') || last)?.after(summary);
    const labelFor = field => (field.closest('label')?.firstChild?.textContent || field.name).trim();
    const paint = () => {
      summary.replaceChildren(...fields().filter(field => field.value && !field.closest('.spec[hidden], [data-kind][hidden]') && field.closest('fieldset') !== last).slice(0, 14).flatMap(field => {
        const dt = document.createElement('dt'); dt.textContent = labelFor(field);
        const dd = document.createElement('dd'); dd.textContent = field.tagName === 'SELECT' ? field.selectedOptions[0]?.textContent : field.value;
        const wrap = document.createElement('div'); wrap.append(dt, dd); return [wrap];
      }));
    };
    new MutationObserver(paint).observe(last, { attributes: true, attributeFilter: ['hidden'] });
    paint();
  }
})();
