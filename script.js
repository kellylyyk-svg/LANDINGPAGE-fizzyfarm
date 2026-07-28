(() => {
  'use strict';

  const root = document.documentElement;
  const body = document.body;
  root.classList.add('js-enabled');

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

  /* Header and mobile menu */
  const header = document.querySelector('.site-header');
  const menuButton = document.querySelector('.menu-button');
  const mobileNav = document.querySelector('.mobile-nav');

  menuButton?.addEventListener('click', () => {
    const isOpen = mobileNav?.classList.toggle('open') ?? false;
    body.classList.toggle('menu-open', isOpen);
    menuButton.setAttribute('aria-expanded', String(isOpen));
  });

  document.querySelectorAll('.mobile-nav a').forEach((link) => {
    link.addEventListener('click', () => {
      mobileNav?.classList.remove('open');
      body.classList.remove('menu-open');
      menuButton?.setAttribute('aria-expanded', 'false');
    });
  });

  /* Scroll progress and header state */
  const progress = document.querySelector('.scroll-progress');
  let currentScroll = window.scrollY;
  let previousScroll = currentScroll;
  let scrollDirection = 1;
  let scrollTicking = false;

  const updateScrollState = () => {
    currentScroll = window.scrollY;
    scrollDirection = currentScroll >= previousScroll ? 1 : -1;
    previousScroll = currentScroll;

    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const ratio = clamp(currentScroll / maxScroll, 0, 1);
    progress?.style.setProperty('--progress', String(ratio));
    header?.classList.toggle('is-scrolled', currentScroll > 24);

    document.querySelectorAll('[data-parallax]').forEach((element) => {
      const rect = element.getBoundingClientRect();
      if (rect.bottom < -120 || rect.top > window.innerHeight + 120) return;
      const centerOffset = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight;
      const strength = Number(element.dataset.parallax || 24);
      element.style.setProperty('--parallax-y', `${centerOffset * strength * -1}px`);
    });

    scrollTicking = false;
  };

  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      requestAnimationFrame(updateScrollState);
      scrollTicking = true;
    }
  }, { passive: true });

  window.addEventListener('resize', updateScrollState, { passive: true });
  updateScrollState();

  /* Endless ticker: width-aware RAF loop, independent from CSS animation */
  const ticker = document.querySelector('.ticker');
  const tickerTrack = document.querySelector('.ticker-track');
  let tickerWidth = 0;
  let tickerPosition = 0;
  let tickerPaused = false;
  let tickerLastTime = performance.now();

  if (ticker && tickerTrack) {
    const originalMarkup = tickerTrack.innerHTML;
    tickerTrack.innerHTML = `
      <div class="ticker-group">${originalMarkup}</div>
      <div class="ticker-group" aria-hidden="true">${originalMarkup}</div>
    `;

    const measureTicker = () => {
      const group = tickerTrack.querySelector('.ticker-group');
      tickerWidth = group ? group.getBoundingClientRect().width : 0;
      tickerPosition = tickerWidth ? tickerPosition % tickerWidth : 0;
    };

    const tickerResizeObserver = new ResizeObserver(measureTicker);
    tickerResizeObserver.observe(tickerTrack);
    measureTicker();

    ticker.addEventListener('mouseenter', () => { tickerPaused = true; });
    ticker.addEventListener('mouseleave', () => { tickerPaused = false; });
    ticker.addEventListener('focusin', () => { tickerPaused = true; });
    ticker.addEventListener('focusout', () => { tickerPaused = false; });

    const animateTicker = (time) => {
      const delta = Math.min(40, time - tickerLastTime);
      tickerLastTime = time;
      if (!tickerPaused && tickerWidth > 0) {
        const baseSpeed = 0.065;
        const directionalBoost = scrollDirection > 0 ? 1 : 0.72;
        tickerPosition -= delta * baseSpeed * directionalBoost;
        if (Math.abs(tickerPosition) >= tickerWidth) tickerPosition += tickerWidth;
        tickerTrack.style.transform = `translate3d(${tickerPosition}px, 0, 0)`;
      }
      requestAnimationFrame(animateTicker);
    };

    requestAnimationFrame(animateTicker);
  }

  /* Reveal choreography */
  const revealSelectors = [
    '.hero-copy > *',
    '.hero-visual',
    '.section-heading > *',
    '.flavor-card',
    '.ingredients-art',
    '.ingredients-copy > *',
    '.ingredient-row',
    '.mix-step',
    '.ratio-banner',
    '.story-copy > *',
    '.photo-card',
    '.story-stamp',
    '.review-heading > *',
    '.review-card',
    '.newsletter-inner > *',
    '.footer-brand',
    '.footer-links > div',
    '.footer-bottom'
  ];

  const revealElements = Array.from(document.querySelectorAll(revealSelectors.join(',')));
  revealElements.forEach((element, index) => {
    element.dataset.reveal = '';
    const parent = element.parentElement;
    const siblings = parent ? Array.from(parent.children).filter((item) => revealElements.includes(item)) : [];
    const localIndex = Math.max(0, siblings.indexOf(element));
    element.style.setProperty('--reveal-delay', `${Math.min(localIndex * 85, 340)}ms`);
    element.style.setProperty('--reveal-index', String(index));
  });

  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in-view');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -9% 0px', threshold: 0.08 });

  revealElements.forEach((element) => revealObserver.observe(element));

  const revealVisibleNow = () => {
    revealElements.forEach((element) => {
      if (element.classList.contains('in-view')) return;
      const rect = element.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.94 && rect.bottom > 0 && rect.left < window.innerWidth && rect.right > 0) {
        element.classList.add('in-view');
        revealObserver.unobserve(element);
      }
    });
  };

  window.addEventListener('scroll', revealVisibleNow, { passive: true });
  window.addEventListener('resize', revealVisibleNow, { passive: true });

  /* Image mask reveals and gentle parallax */
  const parallaxTargets = [
    ['.hero-visual', 30],
    ['.ingredients-photo-wrap', 22],
    ['.photo-one', 18],
    ['.photo-two', -16],
    ['.sun-badge', -20],
    ['.story-stamp', 18]
  ];

  parallaxTargets.forEach(([selector, strength]) => {
    const element = document.querySelector(selector);
    if (!element) return;
    element.dataset.parallax = String(strength);
  });

  const mediaElements = Array.from(document.querySelectorAll('.hero-visual, .flavor-photo, .ingredients-photo-wrap, .step-photo, .photo-illustration'));
  const mediaObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('media-in-view');
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });

  mediaElements.forEach((element) => {
    element.classList.add('media-reveal');
    mediaObserver.observe(element);
  });

  const revealVisibleMediaNow = () => {
    mediaElements.forEach((element) => {
      if (element.classList.contains('media-in-view')) return;
      const rect = element.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0 && rect.left < window.innerWidth && rect.right > 0) {
        element.classList.add('media-in-view');
        mediaObserver.unobserve(element);
      }
    });
  };

  window.addEventListener('scroll', revealVisibleMediaNow, { passive: true });
  window.addEventListener('resize', revealVisibleMediaNow, { passive: true });

  /* Flavor selection */
  const heroVisual = document.querySelector('.hero-visual');
  const heroFlavorPill = document.querySelector('.hero-flavor-pill');
  const flavorMap = {
    lime: { color: '#d7ff4f', label: 'CITRUS MINT' },
    peach: { color: '#ffb07c', label: 'PEACH HIBISCUS' },
    berry: { color: '#83c8ff', label: 'BERRY LIME' }
  };

  document.querySelectorAll('[data-select]').forEach((button) => {
    button.addEventListener('click', () => {
      const selected = button.dataset.select;
      const config = flavorMap[selected];
      document.querySelectorAll('.flavor-card').forEach((card) => card.classList.remove('is-active'));
      button.closest('.flavor-card')?.classList.add('is-active');

      if (heroVisual && heroFlavorPill && config) {
        heroVisual.style.setProperty('--hero-accent', config.color);
        heroFlavorPill.textContent = config.label;
        heroVisual.classList.remove('flavor-flash');
        void heroVisual.offsetWidth;
        heroVisual.classList.add('flavor-flash');
        window.setTimeout(() => heroVisual.classList.remove('flavor-flash'), 650);
      }

      heroVisual?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });

  /* Pointer tilt for interactive cards */
  const tiltTargets = document.querySelectorAll('.flavor-card, .mix-step, .review-card');
  tiltTargets.forEach((card) => {
    card.classList.add('tilt-card');
    card.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      card.style.setProperty('--tilt-x', `${y * -3.4}deg`);
      card.style.setProperty('--tilt-y', `${x * 4.2}deg`);
      card.style.setProperty('--glow-x', `${(x + 0.5) * 100}%`);
      card.style.setProperty('--glow-y', `${(y + 0.5) * 100}%`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--tilt-x', '0deg');
      card.style.setProperty('--tilt-y', '0deg');
    });
  });

  /* Magnetic CTA feedback */
  document.querySelectorAll('.button, .ratio-banner a, .input-row button').forEach((button) => {
    button.classList.add('magnetic');
    button.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      const rect = button.getBoundingClientRect();
      const x = event.clientX - (rect.left + rect.width / 2);
      const y = event.clientY - (rect.top + rect.height / 2);
      button.style.setProperty('--magnetic-x', `${x * 0.11}px`);
      button.style.setProperty('--magnetic-y', `${y * 0.15}px`);
    });
    button.addEventListener('pointerleave', () => {
      button.style.setProperty('--magnetic-x', '0px');
      button.style.setProperty('--magnetic-y', '0px');
    });
  });

  /* Reviews slider + autoplay */
  const reviewWindow = document.querySelector('.review-window');
  const reviewTrack = document.querySelector('.review-track');
  const reviewCards = Array.from(document.querySelectorAll('.review-card'));
  let reviewIndex = 0;
  let reviewTimer = null;
  let reviewPaused = false;

  const getReviewMaxIndex = () => Math.max(0, reviewCards.length - (window.innerWidth > 1100 ? 2 : 1));

  const updateReviews = () => {
    if (!reviewTrack || !reviewCards.length) return;
    const cardWidth = reviewCards[0].getBoundingClientRect().width;
    reviewIndex = Math.min(reviewIndex, getReviewMaxIndex());
    reviewTrack.style.transform = `translate3d(-${reviewIndex * (cardWidth + 18)}px, 0, 0)`;
  };

  const nextReview = () => {
    const maxIndex = getReviewMaxIndex();
    reviewIndex = reviewIndex >= maxIndex ? 0 : reviewIndex + 1;
    updateReviews();
  };

  const previousReview = () => {
    const maxIndex = getReviewMaxIndex();
    reviewIndex = reviewIndex <= 0 ? maxIndex : reviewIndex - 1;
    updateReviews();
  };

  document.querySelector('.review-next')?.addEventListener('click', nextReview);
  document.querySelector('.review-prev')?.addEventListener('click', previousReview);

  if (reviewWindow && reviewCards.length > 1) {
    const startReviewAutoplay = () => {
      window.clearInterval(reviewTimer);
      reviewTimer = window.setInterval(() => {
        if (!reviewPaused && document.visibilityState === 'visible') nextReview();
      }, 5200);
    };
    reviewWindow.addEventListener('mouseenter', () => { reviewPaused = true; });
    reviewWindow.addEventListener('mouseleave', () => { reviewPaused = false; });
    reviewWindow.addEventListener('focusin', () => { reviewPaused = true; });
    reviewWindow.addEventListener('focusout', () => { reviewPaused = false; });
    startReviewAutoplay();
  }

  window.addEventListener('resize', updateReviews, { passive: true });
  updateReviews();

  /* Newsletter feedback */
  const newsletterForm = document.querySelector('.newsletter-form');
  newsletterForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const input = newsletterForm.querySelector('input');
    const message = newsletterForm.querySelector('.form-message');
    if (!input?.value.trim() || !message) return;
    message.textContent = 'WELCOME TO THE FARM — 상큼한 소식을 보내드릴게요!';
    message.classList.remove('message-pop');
    void message.offsetWidth;
    message.classList.add('message-pop');
    input.value = '';
  });

  /* Active navigation */
  const navLinks = Array.from(document.querySelectorAll('.desktop-nav a'));
  const navSections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => {
        link.classList.toggle('is-active', link.getAttribute('href') === `#${entry.target.id}`);
      });
    });
  }, { rootMargin: '-38% 0px -52% 0px', threshold: 0 });

  navSections.forEach((section) => navObserver.observe(section));

  /* Initial entrance */
  requestAnimationFrame(() => {
    body.classList.add('interactions-ready');
    revealVisibleNow();
    revealVisibleMediaNow();
    window.setTimeout(() => {
      body.classList.add('page-loaded');
      revealVisibleNow();
      revealVisibleMediaNow();
    }, 80);
  });
})();
