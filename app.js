(() => {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  const body = doc.body;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const hasGsap = Boolean(window.gsap && window.ScrollTrigger);
  const state = {
    hero: 0,
    system: 0,
    menu: false,
    reducedMotion: reducedMotion.matches,
  };
  window.__chatpukaiState = state;

  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    if (window.SplitText) gsap.registerPlugin(SplitText);
    gsap.config({ nullTargetWarn: false });
  }

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const byId = id => doc.getElementById(id);
  const all = (selector, scope = doc) => Array.from(scope.querySelectorAll(selector));

  /* The counter earns the 2.8 seconds: it masks font and image decoding before the first film frame. */
  function runPreloader() {
    const loader = byId('preloader');
    const percent = byId('preloader-percent');
    if (!loader) return Promise.resolve();

    if (state.reducedMotion || !hasGsap || doc.visibilityState === 'hidden') {
      loader.remove();
      return Promise.resolve();
    }

    body.classList.add('is-loading');
    loader.classList.add('is-active');
    const counter = { value: 0 };

    return new Promise(resolve => {
      const rows = all('.preloader-rows span', loader);
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        doc.removeEventListener('visibilitychange', handleVisibility);
        body.classList.remove('is-loading');
        loader.remove();
        resolve();
      };
      const handleVisibility = () => {
        if (doc.visibilityState === 'hidden') finish();
      };
      doc.addEventListener('visibilitychange', handleVisibility);
      const timeline = gsap.timeline({
        onComplete: finish,
      });
      timeline
        .to(counter, {
          value: 100,
          duration: 2.8,
          ease: 'none',
          onUpdate: () => { percent.value = String(Math.round(counter.value)); },
        }, 0)
        .to('.preloader-brand, .preloader-percent', { opacity: 0, duration: 0.28, ease: 'power3.out' }, 2.58)
        .to(rows, {
          yPercent: -102,
          duration: 0.76,
          ease: 'expo.inOut',
          stagger: { each: 0.035, from: 'random' },
        }, 2.68)
        .set(loader, { display: 'none' });
    });
  }

  let lenis = null;
  function initSmoothScroll() {
    if (state.reducedMotion || !window.Lenis || !hasGsap) {
      window.__chatpukaiScrollTo = target => window.scrollTo(0, typeof target === 'number' ? target : target?.offsetTop || 0);
      return;
    }
    lenis = new Lenis({
      duration: 1.12,
      easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.92,
      touchMultiplier: 1,
    });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(time => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    window.__chatpukaiLenis = lenis;
    window.__chatpukaiScrollTo = (target, immediate = true, hold = false) => {
      lenis.stop();
      lenis.scrollTo(target, { immediate, force: true });
      if (!hold) lenis.start();
    };
  }

  function scrollToTarget(target) {
    if (!target) return;
    if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.05 });
    else target.scrollIntoView({ behavior: state.reducedMotion ? 'auto' : 'smooth', block: 'start' });
  }

  function initAnchors() {
    all('a[href^="#"]').forEach(link => {
      link.addEventListener('click', event => {
        const hash = link.getAttribute('href');
        if (!hash || hash === '#') return;
        const target = doc.querySelector(hash);
        if (!target) return;
        event.preventDefault();
        closeMenu();
        scrollToTarget(target);
        history.replaceState(null, '', hash);
      });
    });
  }

  function initHero() {
    const slider = byId('hero-slider');
    const titleTrack = byId('hero-title-track');
    const nextButton = byId('hero-next');
    const previousButton = byId('hero-prev');
    const nextName = byId('hero-next-name');
    const nextThumb = byId('hero-next-thumb');
    const dotsRoot = byId('hero-dots');
    if (!slider || !titleTrack || !nextButton) return;

    const slides = all('.hero-slide', slider);
    const titleItems = all('.hero-title-item', titleTrack);
    let running = false;
    let timer = 0;

    slides.forEach((slide, index) => {
      slide.style.zIndex = index === 0 ? '2' : '1';
      const dot = doc.createElement('button');
      dot.className = `hero-dot${index === 0 ? ' is-active' : ''}`;
      dot.type = 'button';
      dot.setAttribute('aria-label', `Escena ${index + 1}: ${slide.dataset.name}`);
      dot.addEventListener('click', () => goTo(index, index > state.hero ? 1 : -1));
      dotsRoot.appendChild(dot);
    });

    const dots = all('.hero-dot', dotsRoot);
    const itemHeight = () => titleItems[0]?.getBoundingClientRect().height || 136;

    const updatePreview = index => {
      const previewIndex = (index + 1) % slides.length;
      const previewSlide = slides[previewIndex];
      const swap = () => {
        nextName.textContent = previewSlide.dataset.name;
        nextThumb.src = previewSlide.dataset.thumb;
      };
      if (hasGsap && !state.reducedMotion) {
        gsap.to(nextThumb, { opacity: 0, duration: 0.15, ease: 'power3.out', onComplete: () => {
          swap();
          gsap.to(nextThumb, { opacity: 1, duration: 0.15, ease: 'power3.out' });
        } });
      } else swap();
    };

    const resetTimer = () => {
      window.clearTimeout(timer);
      if (!state.reducedMotion) timer = window.setTimeout(() => goTo((state.hero + 1) % slides.length, 1), 7600);
    };

    const goTo = (index, direction = 1) => {
      const nextIndex = (index + slides.length) % slides.length;
      if (running || nextIndex === state.hero) return;
      const current = slides[state.hero];
      const incoming = slides[nextIndex];
      running = true;

      slides.forEach(slide => { slide.style.zIndex = '1'; });
      current.style.zIndex = '2';
      incoming.style.zIndex = '3';
      incoming.classList.add('is-active');

      if (!hasGsap || state.reducedMotion) {
        current.classList.remove('is-active');
        current.style.clipPath = 'inset(0 100% 0 0)';
        incoming.style.clipPath = 'inset(0 0 0 0)';
        state.hero = nextIndex;
        titleTrack.style.transform = `translate3d(0, ${-nextIndex * itemHeight()}px, 0)`;
        dots.forEach((dot, i) => dot.classList.toggle('is-active', i === nextIndex));
        updatePreview(nextIndex);
        running = false;
        resetTimer();
        return;
      }

      const startClip = direction > 0 ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)';
      gsap.set(incoming, { clipPath: startClip });
      gsap.timeline({
        defaults: { ease: 'expo.inOut' },
        onComplete: () => {
          current.classList.remove('is-active');
          gsap.set(current, { clipPath: direction > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' });
          incoming.style.zIndex = '2';
          state.hero = nextIndex;
          running = false;
          resetTimer();
        },
      })
        .to(incoming, { clipPath: 'inset(0 0% 0 0)', duration: 0.7 }, 0)
        .to(titleTrack, { y: -nextIndex * itemHeight(), duration: 0.75 }, 0.02);

      dots.forEach((dot, i) => dot.classList.toggle('is-active', i === nextIndex));
      updatePreview(nextIndex);
    };

    nextButton.addEventListener('click', () => goTo(state.hero + 1, 1));
    previousButton?.addEventListener('click', () => goTo(state.hero - 1, -1));
    doc.addEventListener('keydown', event => {
      if (event.key === 'ArrowRight' && doc.activeElement?.tagName !== 'INPUT') goTo(state.hero + 1, 1);
      if (event.key === 'ArrowLeft' && doc.activeElement?.tagName !== 'INPUT') goTo(state.hero - 1, -1);
    });

    if (hasGsap && !state.reducedMotion) {
      gsap.to('.flow-board', { yPercent: 2.5, rotation: -2.1, duration: 6.2, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      gsap.to('.cable-a', { rotation: 8, xPercent: -3, duration: 8, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      gsap.to('.cable-b', { rotation: -7, yPercent: -3, duration: 9, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      gsap.to('.template-shell', { yPercent: -2, rotationZ: -1.2, duration: 6.5, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      gsap.to('.ring-a', { rotation: 18, duration: 18, repeat: -1, ease: 'none' });
      gsap.to('.ring-b', { rotation: -15, duration: 21, repeat: -1, ease: 'none' });
      gsap.to('.analytics-shell', { yPercent: 1.6, rotationZ: 0.4, duration: 7.2, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      gsap.to('.metric-one', { yPercent: -8, duration: 4.6, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      gsap.to('.metric-two', { yPercent: 8, duration: 5.1, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    }

    updatePreview(0);
    resetTimer();
    window.addEventListener('resize', () => {
      if (hasGsap) gsap.set(titleTrack, { y: -state.hero * itemHeight() });
    }, { passive: true });
  }

  function initSplitText() {
    if (!hasGsap || !window.SplitText || state.reducedMotion) return;
    all('[data-split="lines"]').forEach((element, index) => {
      const split = SplitText.create(element, { type: 'lines', linesClass: 'split-line' });
      split.lines.forEach(line => {
        const wrapper = doc.createElement('span');
        wrapper.className = 'split-mask';
        line.parentNode.insertBefore(wrapper, line);
        wrapper.appendChild(line);
      });
      gsap.from(split.lines, {
        yPercent: 112,
        opacity: 0.15,
        duration: 0.9,
        ease: 'power4.out',
        stagger: 0.07,
        scrollTrigger: {
          trigger: element,
          start: 'top 82%',
          once: true,
        },
        delay: index === 0 ? 0.05 : 0,
      });
    });
  }

  function initWorkCards() {
    all('.work-card').forEach(card => {
      const media = card.querySelector('.work-media');
      const image = card.querySelector('img');
      card.style.setProperty('--card-border', card.dataset.border || '#19B36B');
      card.addEventListener('mouseenter', () => media?.classList.add('is-hovered'));
      card.addEventListener('mouseleave', () => media?.classList.remove('is-hovered'));
      if (!hasGsap || state.reducedMotion || !image) return;
      gsap.fromTo(image, { scale: 1.075 }, {
        scale: 1,
        ease: 'none',
        scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: 0.7 },
      });
    });
  }

  function initSystemStage() {
    const stage = doc.querySelector('.system-stage');
    const list = byId('system-list');
    const marker = byId('moving-marker');
    const caption = byId('system-caption');
    if (!stage || !list || !marker) return;
    const items = all('li', list);
    const visuals = all('.system-visual');

    const activate = index => {
      if (state.system === index && items[index]?.classList.contains('is-active')) return;
      state.system = index;
      items.forEach((item, i) => item.classList.toggle('is-active', i === index));
      visuals.forEach((visual, i) => visual.classList.toggle('is-active', i === index));
      caption.textContent = items[index]?.textContent || '';
    };

    if (!hasGsap || state.reducedMotion) {
      items.forEach((item, index) => item.addEventListener('click', () => activate(index)));
      return;
    }

    const markerTravel = () => Math.max(0, list.getBoundingClientRect().height - marker.offsetHeight - 32);
    ScrollTrigger.create({
      trigger: stage,
      start: 'top 34%',
      end: 'bottom 66%',
      scrub: 1.2,
      onUpdate: self => {
        const progress = clamp(self.progress, 0, 1);
        const scaled = progress * (items.length - 1);
        const activeIndex = clamp(Math.round(scaled), 0, items.length - 1);
        gsap.set(marker, { y: progress * markerTravel(), rotation: progress * 360 });
        items.forEach((item, index) => {
          const distance = Math.abs(index - scaled);
          const displacement = Math.max(0, 1 - distance) * clamp(window.innerWidth * 0.17, 36, 240);
          gsap.to(item, { x: displacement, duration: 0.3, ease: 'power2.out', overwrite: true });
        });
        activate(activeIndex);
      },
    });
  }

  function initProcess() {
    if (!hasGsap || state.reducedMotion) return;
    all('.phase-panel').forEach(panel => {
      const copy = panel.querySelector(':scope > p');
      const figure = panel.querySelector('figure');
      gsap.fromTo(copy, { opacity: 0.16 }, {
        opacity: 1,
        ease: 'none',
        scrollTrigger: { trigger: panel, start: 'top 72%', end: 'top 8%', scrub: 0.65 },
      });
      gsap.fromTo(figure, { yPercent: 8 }, {
        yPercent: -4,
        ease: 'none',
        scrollTrigger: { trigger: panel, start: 'top bottom', end: 'bottom top', scrub: 0.8 },
      });
    });
  }

  function setNavTheme(theme) {
    const nav = byId('site-nav');
    if (!nav) return;
    nav.classList.toggle('nav-on-light', theme === 'light');
    nav.classList.toggle('nav-on-dark', theme !== 'light');
  }

  function initNavThemes() {
    const navEl = byId('site-nav');
    const markScrolled = () => navEl?.classList.toggle('is-scrolled', window.scrollY > 40);
    window.addEventListener('scroll', markScrolled, { passive: true });
    markScrolled();
    if (!hasGsap) return;
    all('[data-nav-theme]').forEach(section => {
      const theme = section.dataset.navTheme;
      ScrollTrigger.create({
        trigger: section,
        start: 'top 8%',
        end: 'bottom 8%',
        onEnter: () => setNavTheme(theme),
        onEnterBack: () => setNavTheme(theme),
      });
    });
    const last = byId('last-section');
    const nav = byId('site-nav');
    if (last && nav) {
      ScrollTrigger.create({
        trigger: last,
        start: 'top 25%',
        onEnter: () => nav.classList.add('is-hidden'),
        onLeaveBack: () => nav.classList.remove('is-hidden'),
      });
    }
  }

  let proofSwiper = null;
  let menuReturnFocus = null;
  function initProofSlider() {
    if (!window.Swiper) return;
    proofSwiper = new Swiper('.proof-swiper', {
      slidesPerView: 'auto',
      spaceBetween: 18,
      speed: state.reducedMotion ? 1 : 650,
      grabCursor: finePointer.matches,
      watchOverflow: true,
      keyboard: { enabled: true, onlyInViewport: true },
      navigation: { prevEl: '#proof-prev', nextEl: '#proof-next' },
      a11y: { enabled: true },
    });
  }

  function initMarquee() {
    if (!window.Splide) return;
    all('.module-marquee').forEach((element, index) => {
      const splide = new Splide(element, {
        type: 'loop',
        autoWidth: true,
        arrows: false,
        pagination: false,
        drag: 'free',
        focus: 'center',
        gap: 0,
        direction: element.classList.contains('is-reverse') ? 'rtl' : 'ltr',
        autoScroll: {
          speed: state.reducedMotion ? 0 : (index % 2 === 0 ? 0.55 : 0.42),
          pauseOnHover: true,
          pauseOnFocus: true,
        },
      });
      splide.mount(window.splide?.Extensions || {});
    });
  }

  function openMenu() {
    const menu = byId('mobile-menu');
    const toggle = byId('menu-toggle');
    if (!menu || state.menu) return;
    state.menu = true;
    menuReturnFocus = toggle;
    menu.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    body.classList.add('menu-open');
    lenis?.stop();
    if (hasGsap && !state.reducedMotion) {
      gsap.fromTo(menu, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0)', duration: 0.42, ease: 'power4.out' });
      gsap.from(all('a', menu), { yPercent: 110, duration: 0.5, stagger: 0.05, ease: 'power4.out' });
    }
    requestAnimationFrame(() => menu.querySelector('a')?.focus({ preventScroll: true }));
  }

  function closeMenu() {
    const menu = byId('mobile-menu');
    const toggle = byId('menu-toggle');
    if (!menu || !state.menu) return;
    const finish = () => {
      menu.hidden = true;
      body.classList.remove('menu-open');
      lenis?.start();
      (menuReturnFocus?.isConnected ? menuReturnFocus : toggle).focus({ preventScroll: true });
      menuReturnFocus = null;
    };
    state.menu = false;
    toggle.setAttribute('aria-expanded', 'false');
    if (hasGsap && !state.reducedMotion) gsap.to(menu, { clipPath: 'inset(0 0 100% 0)', duration: 0.3, ease: 'power3.out', onComplete: finish });
    else finish();
  }

  function initMenu() {
    const toggle = byId('menu-toggle');
    if (!toggle) return;
    toggle.addEventListener('click', () => state.menu ? closeMenu() : openMenu());
    doc.addEventListener('keydown', event => {
      if (event.key === 'Escape') closeMenu();
      if (event.key !== 'Tab' || !state.menu) return;
      const menu = byId('mobile-menu');
      const focusable = [toggle, ...all('a', menu)];
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && doc.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && doc.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  function initCursor() {
    const cursor = byId('cursor');
    if (!cursor || !finePointer.matches || state.reducedMotion || !hasGsap) return;
    const copy = all('.cursor-copy span', cursor);
    const pointer = { x: -100, y: -100, tx: -100, ty: -100 };

    const setLabel = text => copy.forEach(span => { span.textContent = `${text} ·`; });
    const tick = () => {
      pointer.x += (pointer.tx - pointer.x) * 0.24;
      pointer.y += (pointer.ty - pointer.y) * 0.24;
      gsap.set(cursor, { x: pointer.x, y: pointer.y });
    };
    gsap.ticker.add(tick);

    window.addEventListener('pointermove', event => {
      pointer.tx = event.clientX;
      pointer.ty = event.clientY;
      cursor.classList.remove('is-hidden');
    }, { passive: true });
    doc.documentElement.addEventListener('mouseleave', () => cursor.classList.add('is-hidden'));

    all('a, button').forEach(element => {
      element.addEventListener('mouseenter', () => cursor.classList.add('is-link'));
      element.addEventListener('mouseleave', () => cursor.classList.remove('is-link'));
    });
    all('[data-cursor]').forEach(element => {
      element.addEventListener('mouseenter', () => {
        setLabel(element.dataset.cursor || 'EXPLORAR');
        cursor.classList.remove('is-link');
        cursor.classList.add('is-view');
      });
      element.addEventListener('mouseleave', () => cursor.classList.remove('is-view'));
    });
    const proof = doc.querySelector('.proof-swiper');
    proof?.addEventListener('mouseenter', () => { setLabel('ARRASTRAR'); cursor.classList.add('is-drag'); });
    proof?.addEventListener('mouseleave', () => cursor.classList.remove('is-drag'));
    proof?.addEventListener('pointerdown', () => setLabel('SOLTAR'));
    proof?.addEventListener('pointerup', () => setLabel('ARRASTRAR'));
  }

  /* Canvas field matches the reference's spatial pointer wake without borrowing its glyph pattern. */
  function initAsciiField() {
    const canvas = byId('ascii-field');
    if (!canvas || !finePointer.matches || state.reducedMotion || !hasGsap) return;
    const context = canvas.getContext('2d', { alpha: true });
    const chars = 'CHATPUKAI';
    const pointer = { x: -999, y: -999, lastX: -999, lastY: -999, speed: 0 };
    const cells = [];
    const spacing = 18;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let ripple = null;

    const rebuild = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      cells.length = 0;
      for (let y = spacing / 2; y < height; y += spacing) {
        for (let x = spacing / 2; x < width; x += spacing) {
          if ((x / spacing + y / spacing) % 3 < 1) cells.push({ x, y, char: chars[Math.floor(Math.random() * chars.length)] });
        }
      }
    };

    window.addEventListener('resize', rebuild, { passive: true });
    window.addEventListener('pointermove', event => {
      pointer.lastX = pointer.x;
      pointer.lastY = pointer.y;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.speed = clamp(Math.hypot(pointer.x - pointer.lastX, pointer.y - pointer.lastY), 0, 70);
    }, { passive: true });
    window.addEventListener('pointerdown', event => { ripple = { x: event.clientX, y: event.clientY, radius: 0, alpha: 1 }; }, { passive: true });

    const draw = () => {
      context.clearRect(0, 0, width, height);
      context.font = '8px "Geist Mono", monospace';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      const radiusX = 80 + pointer.speed * 2.5;
      const radiusY = 80 + pointer.speed * 0.65;

      for (const cell of cells) {
        const dx = cell.x - pointer.x;
        const dy = cell.y - pointer.y;
        const normalized = Math.sqrt((dx * dx) / (radiusX * radiusX) + (dy * dy) / (radiusY * radiusY));
        let alpha = 0.028;
        if (normalized < 1) alpha += (1 - normalized) * 0.32;
        if (ripple) {
          const distance = Math.hypot(cell.x - ripple.x, cell.y - ripple.y);
          const ring = Math.max(0, 1 - Math.abs(distance - ripple.radius) / 32);
          alpha += ring * ripple.alpha * 0.45;
        }
        if (alpha < 0.035 && (cell.x + cell.y) % 4 !== 0) continue;
        context.fillStyle = `rgba(255,255,255,${clamp(alpha, 0, 0.55)})`;
        context.fillText(cell.char, cell.x, cell.y);
      }

      if (ripple) {
        ripple.radius += 5.2;
        ripple.alpha *= 0.94;
        if (ripple.alpha < 0.025) ripple = null;
      }
      pointer.speed *= 0.9;
    };

    rebuild();
    gsap.ticker.add(draw);
  }

  function initFocusAndActiveStates() {
    all('button, a').forEach(control => {
      control.addEventListener('pointerdown', () => control.classList.add('is-pressed'));
      control.addEventListener('pointerup', () => control.classList.remove('is-pressed'));
      control.addEventListener('pointercancel', () => control.classList.remove('is-pressed'));
      control.addEventListener('blur', () => control.classList.remove('is-pressed'));
    });
  }

  function init() {
    initSmoothScroll();
    initAnchors();
    initHero();
    initMenu();
    initProofSlider();
    initMarquee();
    initCursor();
    initAsciiField();
    initFocusAndActiveStates();

    const afterFonts = doc.fonts?.ready || Promise.resolve();
    afterFonts.then(() => {
      initSplitText();
      initWorkCards();
      initSystemStage();
      initProcess();
      initNavThemes();
      if (hasGsap) ScrollTrigger.refresh();
      window.__chatpukaiReady = true;
      window.dispatchEvent(new Event('chatpukai:ready'));
    });
  }

  runPreloader().then(init).catch(error => {
    console.error('[chatpukai] initialization failed', error);
    body.classList.remove('is-loading');
    byId('preloader')?.remove();
    init();
  });
})();
