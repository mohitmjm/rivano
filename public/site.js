// Rivano Realty — progressive enhancements. Every page works without this file.
(() => {
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const running = new Set();

  function enter(element, { x = 0, y = 10, duration = 360, delay = 0 } = {}) {
    if (!element?.animate || !motion.matches) return;
    const animation = element.animate([
      { opacity: .68, translate: x + 'px ' + y + 'px' },
      { opacity: 1, translate: '0 0' },
    ], { duration, delay, easing: 'cubic-bezier(.22, 1, .36, 1)' });
    running.add(animation);
    animation.finished.catch(() => {}).finally(() => running.delete(animation));
  }

  motion.addEventListener('change', () => {
    if (!motion.matches) for (const animation of running) animation.cancel();
  });
  const kinds = {
    'Flats & Apartments': 'flat', 'Residential Plots': 'plot', 'NA Plots': 'plot', 'Farmhouses': 'farmhouse',
    'Farms & Agricultural Land': 'agri', 'Independent Houses': 'house', 'Villas': 'house',
    'Commercial Properties': 'commercial', 'Industrial Properties': 'commercial',
  };

  // Dropdown menus: one open at a time, close on outside click or Escape.
  const menus = $$('details.menu, details.mobile-menu');
  menus.forEach(menu => menu.addEventListener('toggle', () => {
    if (menu.open) menus.forEach(other => { if (other !== menu) other.open = false; });
  }));
  document.addEventListener('click', event => menus.forEach(menu => { if (menu.open && !menu.contains(event.target)) menu.open = false; }));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') menus.forEach(menu => { if (menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
  });

  async function resizePhoto(file, maxBytes) {
    if (file.size <= maxBytes) return file;
    const source = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    try {
      for (let size = 2400; size >= 300; size = Math.floor(size * .75)) {
        const scale = Math.min(1, size / Math.max(source.width, source.height));
        canvas.width = Math.max(1, Math.round(source.width * scale));
        canvas.height = Math.max(1, Math.round(source.height * scale));
        context.drawImage(source, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .8));
        if (blob && blob.size <= maxBytes) {
          return new File([blob], file.name.replace(/\.[^.]+$/, '') + (blob.type === 'image/webp' ? '.webp' : '.png'), { type: blob.type });
        }
      }
      throw new Error('Photo is still too large');
    } finally {
      source.close();
    }
  }

  // Dependent location selects and category-specific fields.
  $$('form').forEach(form => {
    const district = form.querySelector('[data-district]');
    const taluka = form.querySelector('[data-taluka]');
    if (district && taluka) {
      const sync = () => {
        $$('option[data-district]', taluka).forEach(option => {
          const show = !district.value || option.dataset.district === district.value;
          option.hidden = option.disabled = !show;
        });
        if (taluka.selectedOptions[0]?.disabled) taluka.value = '';
      };
      district.addEventListener('change', sync);
      sync();
    }
    const category = form.querySelector('[data-category]');
    if (category) {
      const sync = event => {
        const kind = kinds[category.value] || '';
        $$('[data-kind]', form).forEach(group => {
          group.hidden = group.dataset.kind !== kind;
          $$('select, input', group).forEach(field => { field.disabled = group.hidden; });
        });
        $$('[data-kinds]', form).forEach(spec => {
          const list = spec.dataset.kinds.split(' ');
          spec.hidden = Boolean(kind) && !list.includes('*') && !list.includes(kind);
        });
        const unit = form.querySelector('select[name="unit"], select[name="areaUnit"]');
        if (event && unit && !unit.dataset.touched) unit.value = kind === 'agri' ? 'acre' : 'sq ft';
      };
      form.querySelector('select[name="unit"], select[name="areaUnit"]')?.addEventListener('change', event => { event.target.dataset.touched = '1'; });
      category.addEventListener('change', sync);
      sync();
    }
    const photos = form.querySelector('[data-photo-limit]');
    if (photos) {
      const status = form.querySelector('[data-photo-status]');
      const limit = Number(photos.dataset.photoLimit);
      const maxBytes = Number(photos.dataset.photoBytes);
      let preparing = false;
      photos.addEventListener('change', () => {
        photos.setCustomValidity(photos.files.length > limit ? 'Choose up to ' + limit + ' photos.' : '');
        status.textContent = '';
      });
      form.addEventListener('submit', async event => {
        if (preparing) {
          event.preventDefault();
          return;
        }
        const files = [...photos.files];
        if (files.reduce((total, file) => total + file.size, 0) <= maxBytes ||
            files.some(file => file.type === 'application/pdf' || /\.pdf$/i.test(file.name))) return;
        event.preventDefault();
        preparing = true;
        photos.disabled = true;
        status.textContent = 'Preparing photos for upload…';
        try {
          const transfer = new DataTransfer();
          for (const file of files) transfer.items.add(await resizePhoto(file, Math.floor(maxBytes / files.length)));
          photos.files = transfer.files;
        } catch {
          status.textContent = 'A photo could not be resized. Try uploading fewer photos or choose a JPEG, PNG or WebP.';
          return;
        } finally {
          preparing = false;
          photos.disabled = false;
        }
        status.textContent = '';
        form.requestSubmit(event.submitter);
      });
    }

  });

  const search = document.querySelector('#property-search');
  const filterSheet = document.querySelector('.filter-sheet');
  const filterButton = document.querySelector('[data-open-filters]');
  if (search && filterSheet?.showModal && filterButton) {
    const narrow = matchMedia('(max-width: 680px)');
    const placeSearch = () => {
      if (narrow.matches) filterSheet.append(search);
      else {
        if (filterSheet.open) filterSheet.close();
        filterSheet.after(search);
      }
      filterButton.hidden = !narrow.matches;
    };
    narrow.addEventListener('change', placeSearch);
    filterButton.addEventListener('click', () => filterSheet.showModal());
    filterSheet.querySelector('[data-close-filters]').addEventListener('click', () => filterSheet.close());
    filterSheet.addEventListener('close', () => {
      if (!filterButton.hidden) filterButton.focus({ preventScroll: true });
    });
    placeSearch();
  }

  // Animate content on entry without hiding it while waiting for JavaScript or scroll.
  if ('IntersectionObserver' in window && motion.matches) {
    const elements = $$('main > section:not(.hero), main > .detail-layout, main > .split, main > .office, .site-footer');
    const observer = new IntersectionObserver(entries => entries.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      observer.unobserve(target);
      enter(target, { y: 12, duration: 440 });
    }), { threshold: 0 });
    elements.filter(element => element.getBoundingClientRect().top >= innerHeight)
      .forEach(element => observer.observe(element));
  }

  // Animated statistics.
  const counters = $$('.stat [data-count]');
  if (counters.length && 'IntersectionObserver' in window && motion.matches) {
    const format = value => value.toLocaleString('en-IN');
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      const el = entry.target;
      const target = Number(el.dataset.count);
      const decimals = (el.dataset.count.split('.')[1] || '').length;
      const start = performance.now();
      const step = now => {
        const t = motion.matches ? Math.min(1, (now - start) / 1400) : 1;
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = format(Number((target * eased).toFixed(decimals))) + el.dataset.suffix;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }), { threshold: .6 });
    counters.forEach(el => observer.observe(el));
  }

  // Category tabs on latest listings.
  $$('[data-tabs]').forEach(section => {
    const tabs = $$('[role="tab"]', section);
    const empty = section.querySelector('.tab-empty');
    tabs.forEach(tab => tab.addEventListener('click', () => {
      tabs.forEach(other => other.setAttribute('aria-selected', String(other === tab)));
      const allowed = tab.dataset.tab ? tab.dataset.tab.split('|') : null;
      let shown = 0;
      $$('.card', section).forEach(card => {
        const visible = !allowed || allowed.includes(card.dataset.category);
        const newlyVisible = visible && card.hidden;
        card.hidden = !visible;
        if (newlyVisible) enter(card, { y: 8, delay: Math.min(shown, 3) * 35 });
        shown += visible;
      });
      if (empty) empty.hidden = shown > 0 || !$$('.card', section).length;
    }));
  });

  // Testimonial carousel.
  $$('[data-carousel]').forEach(carousel => {
    const track = carousel.querySelector('.carousel-track');
    const move = direction => track.scrollBy({ left: direction * track.clientWidth * .85, behavior: motion.matches ? 'smooth' : 'instant' });
    carousel.querySelector('[data-prev]').addEventListener('click', () => move(-1));
    carousel.querySelector('[data-next]').addEventListener('click', () => move(1));
    track.addEventListener('keydown', event => {
      if (event.key === 'ArrowRight') move(1);
      if (event.key === 'ArrowLeft') move(-1);
    });
  });

  // Full-screen gallery.
  const gallery = document.querySelector('[data-gallery]');
  const dialog = document.querySelector('dialog.lightbox');
  if (gallery && dialog && dialog.showModal) {
    const photos = JSON.parse(gallery.dataset.gallery);
    const image = dialog.querySelector('img');
    const counter = dialog.querySelector('[data-counter]');
    const frame = dialog.querySelector('.lightbox-frame');
    let index = 0;
    let zoomed = false;
    if (photos.length < 2) dialog.dataset.single = '';
    const setZoom = (on, x = 50, y = 50) => {
      zoomed = on;
      frame.classList.toggle('zoomed', on);
      image.style.transformOrigin = x + '% ' + y + '%';
    };
    const show = next => {
      index = (next + photos.length) % photos.length;
      setZoom(false);
      image.src = photos[index].src;
      image.alt = photos[index].alt;
      if (dialog.open) enter(frame, { y: 0, duration: 260 });
      counter.textContent = (index + 1) + ' / ' + photos.length;
      const preload = new Image();
      preload.src = photos[(index + 1) % photos.length].src;
    };
    $$('[data-open]', gallery).forEach(button => button.addEventListener('click', () => {
      show(Number(button.dataset.open));
      dialog.showModal();
      document.documentElement.classList.add('locked');
    }));
    dialog.addEventListener('close', () => document.documentElement.classList.remove('locked'));
    dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
    dialog.querySelector('[data-prev]').addEventListener('click', () => show(index - 1));
    dialog.querySelector('[data-next]').addEventListener('click', () => show(index + 1));
    dialog.addEventListener('keydown', event => {
      if (event.key === 'ArrowRight') show(index + 1);
      if (event.key === 'ArrowLeft') show(index - 1);
    });
    image.addEventListener('dblclick', event => {
      const rect = image.getBoundingClientRect();
      setZoom(!zoomed, ((event.clientX - rect.left) / rect.width) * 100, ((event.clientY - rect.top) / rect.height) * 100);
    });
    // Swipe to navigate, pinch to zoom.
    let startX = 0, startY = 0, pinch = 0;
    frame.addEventListener('touchstart', event => {
      if (event.touches.length === 2) {
        pinch = Math.hypot(event.touches[0].clientX - event.touches[1].clientX, event.touches[0].clientY - event.touches[1].clientY);
      } else {
        startX = event.touches[0].clientX;
        startY = event.touches[0].clientY;
      }
    }, { passive: true });
    frame.addEventListener('touchmove', event => {
      if (event.touches.length === 2 && pinch) {
        const distance = Math.hypot(event.touches[0].clientX - event.touches[1].clientX, event.touches[0].clientY - event.touches[1].clientY);
        if (distance / pinch > 1.25 && !zoomed) setZoom(true);
        if (distance / pinch < .8 && zoomed) setZoom(false);
      }
    }, { passive: true });
    frame.addEventListener('touchend', event => {
      if (pinch) { if (!event.touches.length) pinch = 0; return; }
      if (zoomed) return;
      const dx = event.changedTouches[0].clientX - startX;
      const dy = event.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) show(index + (dx < 0 ? 1 : -1));
    });
  }

  // Multi-step forms.
  $$('[data-stepper]').forEach(form => {
    const steps = $$('fieldset[data-step]', form);
    const labels = $$('[data-step-label]', form);
    const back = form.querySelector('[data-back]');
    const forward = form.querySelector('[data-forward]');
    const submit = form.querySelector('[data-submit]');
    let current = 0;
    const firstInvalid = steps.findIndex(step => step.querySelector(':invalid') && form.querySelector('.error'));
    const render = (direction = 0) => {
      steps.forEach((step, i) => { step.hidden = i !== current; });
      labels.forEach((label, i) => { label.classList.toggle('active', i === current); label.classList.toggle('done', i < current); });
      back.hidden = current === 0;
      forward.hidden = current === steps.length - 1;
      submit.hidden = current !== steps.length - 1;
      if (direction) enter(steps[current], { x: direction * 10, y: 0, duration: 290 });
    };
    form.classList.add('stepper--active');
    forward.addEventListener('click', () => {
      const fields = $$('input, select, textarea', steps[current]).filter(field => !field.closest('[hidden]'));
      if (fields.every(field => field.reportValidity())) {
        current += 1;
        render(1);
        form.scrollIntoView({ behavior: motion.matches ? 'smooth' : 'instant', block: 'start' });
      }
    });
    back.addEventListener('click', () => { current -= 1; render(-1); });
    form.addEventListener('submit', event => {
      const files = $$('input[type="file"]', form).flatMap(input => [...input.files]);
      if (files.reduce((sum, file) => sum + file.size, 0) > 3_000_000) {
        event.preventDefault();
        alert('Photos and documents must total less than 3 MB. Please choose fewer or smaller files.');
      }
    });
    if (firstInvalid > 0) current = firstInvalid;
    render();
  });
})();
