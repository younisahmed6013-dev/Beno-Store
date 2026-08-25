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
  const contactLocationInput = $('#contactLocationInput');
  const contactForm = $('#contactForm');
  const toast = $('#toast');
  let toastTimer;

  const openContact = (interest = 'استشارة مجانية', location = '') => {
    interestInput.value = interest;
    contactLocationInput.value = location;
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
  // Public orders are written only by the server-side API. The browser never sees
  // the Supabase secret key or accesses the orders table directly.
  contactForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submitButton = $('button[type="submit"]', contactForm);
    const originalLabel = submitButton.innerHTML;
    const formData = new FormData(contactForm);
    const payload = Object.fromEntries(formData.entries());

    submitButton.disabled = true;
    submitButton.textContent = 'جارٍ إرسال الطلب...';

    let success = false;
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || data.ok === false) {
        throw new Error(data.message || 'تعذر إرسال الطلب. يرجى المحاولة لاحقًا.');
      }

      success = true;
      submitButton.innerHTML = '<svg style="width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round"><use href="#i-check"/></svg> تم الإرسال بنجاح';
      submitButton.style.background = 'var(--color-green)';
      contactForm.reset();
      showToast('تم استلام طلبك، سنعود إليك قريبًا.');
      setTimeout(() => { closeContact(); submitButton.style.background = ''; }, 1500);
    } catch (error) {
      showToast(error.message || 'تعذر إرسال الطلب. يرجى المحاولة لاحقًا.');
    } finally {
      if (!success) {
        submitButton.disabled = false;
        submitButton.innerHTML = originalLabel;
      } else {
        setTimeout(() => { submitButton.disabled = false; submitButton.innerHTML = originalLabel; }, 1600);
      }
    }
  });

  // Coverage checks are converted into tracked order enquiries so the team can
  // follow them from the admin dashboard after collecting contact information.
  $('#coverageForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const location = $('#locationInput').value.trim();
    if (!location) return;
    event.currentTarget.reset();
    openContact(`تحقق من تغطية الخدمة في ${location}`, location);
  });

})();
