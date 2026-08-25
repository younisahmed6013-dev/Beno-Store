(() => {
  'use strict';

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];

  // Keep date current without needing a build step.
  $('#year').textContent = new Date().getFullYear();

  // Header state and responsive navigation.
  const header = $('.site-header');
  const menuToggle = $('#menuToggle');
  const mainNav = $('#mainNav');
  const menuIcon = $('use', menuToggle);

  const syncHeader = () => header.classList.toggle('scrolled', window.scrollY > 16);
  syncHeader();
  window.addEventListener('scroll', syncHeader, { passive: true });

  const closeMenu = () => {
    mainNav.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'فتح القائمة');
    menuIcon.setAttribute('href', '#i-menu');
  };

  menuToggle.addEventListener('click', () => {
    const isOpen = mainNav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'إغلاق القائمة' : 'فتح القائمة');
    menuIcon.setAttribute('href', isOpen ? '#i-close' : '#i-menu');
  });

  $$('.nav-link', mainNav).forEach((link) => link.addEventListener('click', closeMenu));
  window.addEventListener('resize', () => { if (window.innerWidth > 680) closeMenu(); });

  // Highlight the active navigation item based on where the user is on the page.
  const navLinks = $$('.nav-link');
  const sectionsForNav = navLinks
    .map((link) => ({ link, section: $(link.getAttribute('href')) }))
    .filter(({ section }) => section);

  const updateNav = () => {
    const marker = window.scrollY + 145;
    let current = sectionsForNav[0];
    sectionsForNav.forEach((entry) => {
      if (entry.section.offsetTop <= marker) current = entry;
    });
    navLinks.forEach((link) => link.classList.toggle('active', link === current.link));
  };
  updateNav();
  window.addEventListener('scroll', updateNav, { passive: true });

  // Scroll reveal with individual delays specified in markup.
  const revealElements = $$('[data-reveal]');
  revealElements.forEach((element) => {
    const delay = element.dataset.delay;
    if (delay) element.style.setProperty('--delay', `${delay}ms`);
  });
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });
    revealElements.forEach((element) => revealObserver.observe(element));
  } else {
    revealElements.forEach((element) => element.classList.add('is-visible'));
  }

  // Animated speed number in the hero.
  const counters = $$('[data-count]');
  const animateCounter = (element) => {
    const target = Number(element.dataset.count || 0);
    const duration = 1150;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = Math.round(target * eased);
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if ('IntersectionObserver' in window) {
    const counterObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: .6 });
    counters.forEach((counter) => counterObserver.observe(counter));
  } else counters.forEach(animateCounter);

  // FAQ accordion.
  $$('.faq-item').forEach((item) => {
    const button = $('button', item);
    button.addEventListener('click', () => {
      const isOpen = item.classList.contains('active');
      $$('.faq-item').forEach((other) => {
        other.classList.remove('active');
        $('button', other).setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) {
        item.classList.add('active');
        button.setAttribute('aria-expanded', 'true');
      }
    });
  });

  // Contact dialog. The request type follows the visitor through the form.
  const modal = $('#contactModal');
  const modalClose = $('#modalClose');
  const interestInput = $('#interestInput');
  const contactForm = $('#contactForm');
  const toast = $('#toast');
  let toastTimer;

  const openContact = (interest = 'استشارة مجانية') => {
    interestInput.value = interest;
    if (typeof modal.showModal === 'function') {
      modal.showModal();
    } else {
      modal.setAttribute('open', '');
    }
    document.body.classList.add('modal-open');
    window.setTimeout(() => $('input[name="name"]', modal).focus(), 120);
  };
  const closeContact = () => {
    if (typeof modal.close === 'function') modal.close();
    else modal.removeAttribute('open');
    document.body.classList.remove('modal-open');
  };
  const showToast = (message) => {
    $('.toast p', toast).textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 4300);
  };

  $$('[data-open-contact]').forEach((trigger) => {
    trigger.addEventListener('click', (event) => {
      event.preventDefault();
      closeMenu();
      openContact(trigger.dataset.openContact);
    });
  });
  modalClose.addEventListener('click', closeContact);
  modal.addEventListener('cancel', () => document.body.classList.remove('modal-open'));
  modal.addEventListener('click', (event) => {
    const rect = modal.getBoundingClientRect();
    const clickedOutside = event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
    if (clickedOutside) closeContact();
  });
  contactForm.addEventListener('submit', (event) => {
    event.preventDefault();
    closeContact();
    contactForm.reset();
    showToast('تم استلام طلبك، سنعود إليك قريبًا.');
  });

  // A small useful interaction for the coverage form.
  $('#coverageForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const location = $('#locationInput').value.trim();
    if (!location) return;
    showToast(`سنتحقق من توفر الخدمة في ${location} ونعاود التواصل معك.`);
    event.currentTarget.reset();
  });

  // Subtle canvas constellation layer.
  const canvas = $('#spaceCanvas');
  const context = canvas.getContext('2d', { alpha: true });
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let particles = [];
  let canvasWidth = 0;
  let canvasHeight = 0;
  let dpr = 1;
  let animationFrame;

  const buildParticles = () => {
    const amount = Math.max(28, Math.min(70, Math.floor((canvasWidth * canvasHeight) / 23500)));
    particles = Array.from({ length: amount }, (_, index) => ({
      x: Math.random() * canvasWidth,
      y: Math.random() * canvasHeight,
      r: Math.random() * 1.05 + .24,
      speed: Math.random() * .10 + .025,
      drift: (Math.random() - .5) * .09,
      alpha: Math.random() * .45 + .12,
      phase: Math.random() * Math.PI * 2,
      special: index % 11 === 0
    }));
  };
  const resizeCanvas = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvasWidth = window.innerWidth;
    canvasHeight = window.innerHeight;
    canvas.width = Math.floor(canvasWidth * dpr);
    canvas.height = Math.floor(canvasHeight * dpr);
    canvas.style.width = `${canvasWidth}px`;
    canvas.style.height = `${canvasHeight}px`;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildParticles();
  };
  const renderSpace = (time = 0) => {
    context.clearRect(0, 0, canvasWidth, canvasHeight);
    particles.forEach((particle, index) => {
      particle.y -= particle.speed;
      particle.x += particle.drift;
      if (particle.y < -8) { particle.y = canvasHeight + 8; particle.x = Math.random() * canvasWidth; }
      if (particle.x < -8) particle.x = canvasWidth + 8;
      if (particle.x > canvasWidth + 8) particle.x = -8;
      const flicker = .75 + Math.sin(time * .0012 + particle.phase) * .25;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
      context.fillStyle = `rgba(145, 213, 255, ${particle.alpha * flicker})`;
      context.fill();
      if (particle.special) {
        const next = particles[(index + 7) % particles.length];
        const dx = particle.x - next.x;
        const dy = particle.y - next.y;
        if (dx * dx + dy * dy < 24000) {
          context.beginPath();
          context.moveTo(particle.x, particle.y);
          context.lineTo(next.x, next.y);
          context.strokeStyle = 'rgba(76, 167, 255, .055)';
          context.lineWidth = .6;
          context.stroke();
        }
      }
    });
    if (!reduceMotion) animationFrame = requestAnimationFrame(renderSpace);
  };
  resizeCanvas();
  renderSpace();
  window.addEventListener('resize', () => {
    cancelAnimationFrame(animationFrame);
    resizeCanvas();
    renderSpace();
  }, { passive: true });
})();
