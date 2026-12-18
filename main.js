// Chatpukai landing: header state, mobile menu, chapter navigation and the free trial request form.
(() => {
  const CONTACT_EMAIL = 'services@servcontec.com';
  const SALES_WHATSAPP = '595981143697';

  // Header border once the page scrolls.
  const header = document.getElementById('site-header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Mobile menu.
  const menuBtn = header.querySelector('.menu-btn');
  const mobileNav = document.getElementById('mobile-nav');
  const setMenu = (open) => {
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    menuBtn.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-menu');
    mobileNav.hidden = !open;
  };
  menuBtn.addEventListener('click', () => setMenu(mobileNav.hidden));
  mobileNav.addEventListener('click', (event) => { if (event.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !mobileNav.hidden) { setMenu(false); menuBtn.focus(); }
  });
  window.matchMedia('(min-width: 961px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const arts = [...document.querySelectorAll('svg.art')];
  if (reduced) arts.forEach((svg) => svg.pauseAnimations?.());

  // Scrollytelling: the step in the middle of the screen picks the screenshot on the sticky stage.
  const steps = [...document.querySelectorAll('.scrolly-step')];
  const stageShots = [...document.querySelectorAll('.stage-shot')];
  const stageDots = [...document.querySelectorAll('.stage-dots li')];
  const setStep = (index) => {
    steps.forEach((step, i) => step.classList.toggle('is-active', i === index));
    stageShots.forEach((shot, i) => shot.classList.toggle('is-active', i === index));
    stageDots.forEach((dot, i) => dot.classList.toggle('is-active', i === index));
  };
  if ('IntersectionObserver' in window && steps.length) {
    setStep(0);
    const stepIo = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) setStep(steps.indexOf(entry.target)); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach((step) => stepIo.observe(step));
  }

  // Chapter navigation: mark the chapter that crosses the upper third of the viewport.
  const chapterLinks = [...document.querySelectorAll('.chapter-nav a')];
  const chapters = chapterLinks.map((link) => document.querySelector(link.getAttribute('href'))).filter(Boolean);
  const navInner = document.querySelector('.chapter-nav-inner');
  let current = null;
  const setCurrent = (id) => {
    if (id === current) return;
    current = id;
    chapterLinks.forEach((link) => {
      const active = link.getAttribute('href') === `#${id}`;
      if (active) {
        link.setAttribute('aria-current', 'location');
        if (navInner.scrollWidth > navInner.clientWidth) {
          navInner.scrollTo({ left: link.offsetLeft - 24, behavior: reduced ? 'auto' : 'smooth' });
        }
      } else {
        link.removeAttribute('aria-current');
      }
    });
  };
  if ('IntersectionObserver' in window && chapters.length) {
    const visible = new Map();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => visible.set(entry.target.id, entry.isIntersecting));
      const active = chapters.find((chapter) => visible.get(chapter.id));
      setCurrent(active ? active.id : null);
      if (!active) chapterLinks.forEach((link) => link.removeAttribute('aria-current'));
    }, { rootMargin: '-35% 0px -60% 0px' });
    chapters.forEach((chapter) => observer.observe(chapter));
  }

  // Free trial request: validate, then open the visitor's mail app with the message ready (or send it by WhatsApp).
  const form = document.getElementById('trial-form');
  if (!form) return;
  form.noValidate = true;
  const out = document.getElementById('f-out');
  const done = document.getElementById('form-done');
  const fields = [
    { input: form.elements.nombre, error: document.getElementById('e-nombre'), valid: (v) => v.trim().length > 1 },
    { input: form.elements.empresa, error: document.getElementById('e-empresa'), valid: (v) => v.trim().length > 1 },
    { input: form.elements.rubro, error: document.getElementById('e-rubro'), valid: (v) => v.trim().length > 1 },
    { input: form.elements.whatsapp, error: document.getElementById('e-tel'), valid: (v) => v.replace(/\D/g, '').length >= 6 },
    { input: form.elements.equipo, error: document.getElementById('e-equipo'), valid: (v) => v !== '' },
  ];
  const check = ({ input, error, valid }) => {
    const ok = valid(input.value);
    input.setAttribute('aria-invalid', String(!ok));
    if (ok) input.removeAttribute('aria-describedby');
    else input.setAttribute('aria-describedby', error.id);
    error.hidden = ok;
    return ok;
  };
  fields.forEach((field) => {
    const event = field.input.tagName === 'SELECT' ? 'change' : 'input';
    field.input.addEventListener(event, () => { if (field.input.hasAttribute('aria-invalid')) check(field); });
    field.input.addEventListener('blur', () => { if (field.input.value) check(field); });
  });

  let message = '';
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const results = fields.map(check);
    const firstInvalid = fields[results.indexOf(false)];
    if (firstInvalid) { firstInvalid.input.focus(); return; }
    const data = new FormData(form);
    const empresa = data.get('empresa').trim();
    const lines = [
      'Hola, quiero probar Chatpukai gratis.',
      '',
      `Nombre: ${data.get('nombre').trim()}`,
      `Empresa: ${empresa}`,
      `Rubro: ${data.get('rubro').trim()}`,
      `WhatsApp o teléfono: ${data.get('whatsapp').trim()}`,
      `Personas que atienden los chats: ${data.get('equipo')}`,
    ];
    message = lines.join('\n');
    const subject = `Prueba gratuita de Chatpukai para ${empresa}`;
    out.value = `Para: ${CONTACT_EMAIL}\nAsunto: ${subject}\n\n${message}`;
    document.getElementById('send-wa').href = `https://wa.me/${SALES_WHATSAPP}?text=${encodeURIComponent(message)}`;
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    done.hidden = false;
    done.focus();
  });

  const copyBtn = document.getElementById('copy-msg');
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(out.value);
      copyBtn.textContent = 'Mensaje copiado';
    } catch {
      out.focus();
      out.select();
      copyBtn.textContent = 'Seleccionado: copialo con Copiar';
    }
  });
})();

// Motion: scroll reveals, split headlines, the hero tilt and pings, the team chat and parallax.
// Everything here is decoration on top of a complete static page; it never runs with reduced motion.
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('motion')) return;
  const vh = () => window.innerHeight;

  // Smooth wheel scrolling (touch keeps native scrolling). Anchors land below the sticky bars.
  if (window.Lenis) {
    const offset = () => -(document.querySelector('.site-header').offsetHeight + 8
      + (document.querySelector('.chapter-nav')?.offsetHeight || 0));
    // eslint-disable-next-line no-new
    new window.Lenis({ autoRaf: true, lerp: 0.11, anchors: { offset: offset() } });
  }

  // Split section headlines into words (text nodes only, nested spans keep their markup).
  const splitWords = (el) => {
    let index = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(part); return; }
            const span = document.createElement('span');
            span.className = 'w';
            span.style.setProperty('--wi', index);
            index += 1;
            span.textContent = part;
            frag.append(span);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE && !child.matches('svg, .flag')) {
          walk(child);
        }
      });
    };
    walk(el);
  };

  // Tag only what starts below the fold, so nothing on screen ever disappears and comes back.
  const below = (el) => el.getBoundingClientRect().top > vh() * 0.92;
  const tag = (el, kind = 'up', k = 0) => {
    if (!below(el)) return;
    el.dataset.r = kind;
    el.style.setProperty('--k', k);
  };
  document.querySelectorAll('main h2.display-xxl, main h2.display-xl, main h2.display-l, main h2.display-m').forEach((h) => {
    if (!below(h)) return;
    splitWords(h);
    h.dataset.r = 'words';
  });
  document.querySelectorAll('.chapter-head .lead, .split-copy .lead, .onboarding-head .lead, .made-copy, .statement-copy, .faq-head p, .cta-copy .lead, .cta-contact, .plans-foot, .preflight').forEach((el) => tag(el));
  document.querySelectorAll('.facts-row').forEach((row) => [...row.children].forEach((col, i) => tag(col, 'up', i + 1)));
  document.querySelectorAll('.facts').forEach((list) => [...list.children].forEach((row, i) => tag(row, 'up', i + 2)));
  document.querySelectorAll('.scrolly-stage').forEach((el) => tag(el, 'shot'));
  document.querySelectorAll('.spec > div').forEach((col, i) => tag(col, 'up', i));
  document.querySelectorAll('.plans > li').forEach((card, i) => tag(card, 'up', i + 1));
  document.querySelectorAll('.steps > li').forEach((li, i) => tag(li, 'up', i * 2));
  document.querySelectorAll('.faq-list details').forEach((d, i) => tag(d, 'up', i));
  document.querySelectorAll('main .shot:not(.shot-hero):not(.stage-shot), .chat-demo, .demo-form').forEach((el) => tag(el, 'shot'));
  document.querySelectorAll('.ticks').forEach((el) => tag(el, 'draw'));

  // Drawings: draw in when their section arrives; SMIL loops only run while on screen.
  const artIo = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const svg = entry.target;
      if (entry.isIntersecting) { svg.classList.add('is-in'); svg.unpauseAnimations?.(); } else svg.pauseAnimations?.();
    });
  }, { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('svg.art').forEach((svg) => {
    if (svg.getBoundingClientRect().top < vh() * 0.9) svg.classList.add('is-in');
    artIo.observe(svg);
  });

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-in');
      io.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.01 });
  document.querySelectorAll('[data-r]').forEach((el) => io.observe(el));

  // Team chat: plays once, like a real exchange.
  const chat = document.querySelector('[data-chat]');
  if (chat) {
    const items = [...chat.querySelectorAll('.chat-log > li')];
    const typing = chat.querySelector('.typing');
    const timeline = [[0, 250], [1, 1350], ['typing', 2500], [3, 4300], [4, 5600], [5, 7000]];
    const play = () => {
      timeline.forEach(([which, at]) => setTimeout(() => {
        if (which === 'typing') { typing.classList.add('is-in'); return; }
        if (which === 3) typing.classList.remove('is-in');
        items[which].classList.add('is-in');
      }, at));
    };
    const visible = chat.getBoundingClientRect().top < vh();
    if (visible && !chat.dataset.r) { items.forEach((li) => li.classList.add('is-in')); typing.remove(); } else {
      const chatIo = new IntersectionObserver((entries) => {
        if (!entries[0].isIntersecting) return;
        chatIo.disconnect();
        setTimeout(play, 500);
      }, { threshold: 0.45 });
      chatIo.observe(chat);
    }
  }

  // Hero pings: one at a time, like notifications arriving.
  const pings = [...document.querySelectorAll('.ping')];
  if (pings.length) {
    let i = 0;
    let timer;
    const step = () => {
      pings.forEach((p) => p.classList.remove('is-on'));
      pings[i % pings.length].classList.add('is-on');
      i += 1;
      timer = setTimeout(step, 3600);
    };
    setTimeout(step, 1700);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearTimeout(timer); else timer = setTimeout(step, 1200);
    });
  }

  // Scroll-linked: hero screenshot flattens as you scroll, ghosts drift, chapter progress fills.
  const shot = document.querySelector('.shot-hero');
  const stage = document.querySelector('.hero-stage');
  const ghosts = [...document.querySelectorAll('.ghost, .art-faq, .art-plane, .art-informes')];
  const product = document.getElementById('producto');
  const progress = document.querySelector('.chapter-progress');
  let ticking = false;
  const update = () => {
    ticking = false;
    const h = vh();
    if (shot && stage) {
      const top = stage.getBoundingClientRect().top;
      const p = Math.min(1, Math.max(0, 1 - (top - h * 0.18) / (h * 0.62)));
      shot.style.setProperty('--tilt', (10 * (1 - p)).toFixed(2));
      shot.style.setProperty('--sc', (0.94 + 0.06 * p).toFixed(4));
    }
    ghosts.forEach((g) => {
      const r = g.closest('section').getBoundingClientRect();
      if (r.bottom < 0 || r.top > h) return;
      const centre = (r.top + r.height / 2 - h / 2) / h;
      g.style.setProperty('--py', `${(centre * -90).toFixed(1)}px`);
    });
    if (product && progress) {
      const r = product.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (h * 0.35 - r.top) / (r.height - h * 0.5)));
      progress.style.setProperty('--progress', p.toFixed(4));
    }
  };
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request);
  update();
})();
