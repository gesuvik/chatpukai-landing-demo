// Chatpukai landing: header state, mobile menu, chapter navigation and the demo request form.
(() => {
  const CONTACT_EMAIL = 'services@servcontec.com';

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
        link.setAttribute('aria-current', 'true');
        if (navInner.scrollWidth > navInner.clientWidth) {
          navInner.scrollTo({ left: link.offsetLeft - 24, behavior: 'smooth' });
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

  // Demo request: validate, then open the visitor's mail app with the message ready.
  const form = document.getElementById('demo-form');
  if (!form) return;
  const done = document.getElementById('form-done');
  const fields = [
    { input: form.elements.nombre, error: document.getElementById('e-nombre'), valid: (v) => v.trim().length > 1 },
    { input: form.elements.negocio, error: document.getElementById('e-negocio'), valid: (v) => v.trim().length > 1 },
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
    const canales = data.getAll('canales');
    const negocio = data.get('negocio').trim();
    const lines = [
      'Hola, quiero ver una demo de Chatpukai.',
      '',
      `Nombre: ${data.get('nombre').trim()}`,
      `Negocio: ${negocio}`,
      `WhatsApp: ${data.get('whatsapp').trim()}`,
      `Personas que atienden los chats: ${data.get('equipo')}`,
      `Nos escriben por: ${canales.length ? canales.join(', ') : 'sin indicar'}`,
    ];
    const extra = data.get('mensaje').trim();
    if (extra) lines.push('', extra);
    message = lines.join('\n');
    const subject = `Demo de Chatpukai para ${negocio}`;
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    done.hidden = false;
    done.focus();
  });

  const copyBtn = document.getElementById('copy-msg');
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(`Para: ${CONTACT_EMAIL}\n\n${message}`);
      copyBtn.textContent = 'Mensaje copiado';
    } catch {
      copyBtn.textContent = 'No se pudo copiar';
    }
  });
})();
