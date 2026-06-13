'use strict';
/* ═══════════════════════════════════════════════════════════════
   SANJAY N - Portfolio Script (Editorial)
   Nav scroll · Theme toggle · Mobile menu · Photo upload
   Scroll reveal · Stats count-up
   ═══════════════════════════════════════════════════════════════ */

/* ══════════════════════════ THEME TOGGLE ══════════════════════════ */
const THEME_KEY = 'sn_theme';
const root = document.documentElement;

function applyTheme(theme) {
  if (theme === 'dark') {
    root.setAttribute('data-theme', 'dark');
  } else {
    root.removeAttribute('data-theme');
  }
}

(function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
  if (saved === 'dark' || saved === 'light') {
    applyTheme(saved);
  } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    applyTheme('dark');
  }
})();

/* View-Transition reveal on theme toggle.
   Ported from the Skiper26 concept (Transition View API) and adapted to this
   site's vanilla `data-theme` toggle: a circle expands from the toggle button
   to reveal the incoming theme. Falls back to an instant switch when the
   View Transitions API is unavailable or the user prefers reduced motion. */
const prefersReducedMotion = !!(window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches);

const THEME_TRANSITION_STYLE_ID = 'theme-transition-styles';

function injectThemeTransitionCSS(originEl) {
  // Origin = center of the clicked toggle; radius = reach to farthest corner
  let cx = window.innerWidth / 2;
  let cy = window.innerHeight / 2;
  if (originEl && typeof originEl.getBoundingClientRect === 'function') {
    const r = originEl.getBoundingClientRect();
    cx = r.left + r.width / 2;
    cy = r.top + r.height / 2;
  }
  const radius = Math.hypot(
    Math.max(cx, window.innerWidth - cx),
    Math.max(cy, window.innerHeight - cy)
  );

  const css = `
    ::view-transition-group(root) {
      animation-duration: 0.6s;
      animation-timing-function: cubic-bezier(0.16, 1, 0.3, 1);
    }
    ::view-transition-new(root) {
      animation-name: sn-theme-reveal;
    }
    ::view-transition-old(root) {
      animation: none;
      z-index: -1;
    }
    @keyframes sn-theme-reveal {
      from { clip-path: circle(0px at ${cx}px ${cy}px); }
      to   { clip-path: circle(${radius}px at ${cx}px ${cy}px); }
    }
  `;

  let styleEl = document.getElementById(THEME_TRANSITION_STYLE_ID);
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = THEME_TRANSITION_STYLE_ID;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = css;
}

document.addEventListener('click', e => {
  const btn = e.target.closest('.theme-toggle');
  if (!btn) return;
  const isDark = root.getAttribute('data-theme') === 'dark';
  const next = isDark ? 'light' : 'dark';

  const applyAndStore = () => {
    applyTheme(next);
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
  };

  // No View Transitions support, or reduced motion → instant switch
  if (typeof document.startViewTransition !== 'function' || prefersReducedMotion) {
    applyAndStore();
    return;
  }

  injectThemeTransitionCSS(btn);
  document.startViewTransition(applyAndStore);
});

/* ══════════════════════════ NAV SCROLL ══════════════════════════ */
const nav = document.getElementById('nav');
const navAnchors = document.querySelectorAll('.nav-links a, .mobile-menu a');
const sections = document.querySelectorAll('section[id]');

/* Scroll-triggered UI elements: back-to-top, hero hint, floating back-button */
const btt        = document.getElementById('backToTop');
const heroHint   = document.getElementById('heroScrollHint');
const backFloat  = document.getElementById('backFloat');
const caseBack   = document.querySelector('.case-back');

btt?.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

window.addEventListener('scroll', () => {
  const y = window.scrollY;
  if (nav) nav.classList.toggle('scrolled', y > 30);

  sections.forEach(s => {
    const rect = s.getBoundingClientRect();
    const inView = rect.top <= 120 && rect.bottom > 120;
    if (inView) {
      navAnchors.forEach(a => {
        const href = a.getAttribute('href') || '';
        a.classList.toggle('active', href === '#' + s.id);
      });
    }
  });

  // Back-to-top button (doubles as scroll-progress ring): show after 300px
  if (btt) btt.classList.toggle('visible', y > 300);

  // Hero scroll hint: hide once user starts scrolling
  if (heroHint) heroHint.classList.toggle('hidden', y > 100);

  // Floating back button (sub-pages): show once original .case-back scrolls past
  if (backFloat && caseBack) {
    const rect = caseBack.getBoundingClientRect();
    backFloat.classList.toggle('visible', rect.bottom < 0);
  }
}, { passive: true });

/* ══════════════════════════ MOBILE MENU ══════════════════════════ */
const navToggle = document.getElementById('navToggle');
const mobileMenu = document.getElementById('mobileMenu');

function closeMobileMenu() {
  navToggle?.classList.remove('open');
  mobileMenu?.classList.remove('open');
  document.body.style.overflow = '';
}

navToggle?.addEventListener('click', () => {
  const open = navToggle.classList.toggle('open');
  if (mobileMenu) mobileMenu.classList.toggle('open', open);
  document.body.style.overflow = open ? 'hidden' : '';
});

mobileMenu?.querySelectorAll('a').forEach(a => {
  a.addEventListener('click', closeMobileMenu);
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeMobileMenu();
});

/* ══════════════════════════ SCROLL REVEAL ══════════════════════════ */
const revealEls = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
  revealEls.forEach(el => io.observe(el));
} else {
  revealEls.forEach(el => el.classList.add('visible'));
}

/* ══════════════════════════ STATS COUNT-UP ══════════════════════════ */
function countUp(el, target, suffix, dur = 1400) {
  const start = performance.now();
  const isFloat = target % 1 !== 0;
  function tick(now) {
    const t = Math.min((now - start) / dur, 1);
    const e = 1 - Math.pow(1 - t, 3);
    const val = isFloat ? (target * e).toFixed(1) : Math.floor(target * e);
    el.textContent = val + suffix;
    if (t < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

const statsContainer = document.querySelector('.stats-grid');
if (statsContainer && 'IntersectionObserver' in window) {
  const sio = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.querySelectorAll('.stat-num').forEach(n => {
        const raw = (n.dataset.value || n.textContent).trim();
        const val = parseFloat(raw);
        const suf = raw.replace(/[\d.\-]/g, '');
        if (!isNaN(val)) countUp(n, val, suf);
      });
      sio.unobserve(entry.target);
    });
  }, { threshold: 0.4 });
  sio.observe(statsContainer);
}

/* Photo is static - drop photo.jpg into P:\Portfolio\ to display. No JS needed. */

/* ══════════════════════════ WORKS · SWIPER CARD STACK ══════════════════════════
   Swiper effect-cards: one card visible center, behind it the next cards
   stacked slightly. Drag/swipe to cycle. Tap a card to navigate to its href.
   Built on Swiper.js (loaded via CDN above script.js).
*/
(function initWorksSwiper() {
  const el = document.querySelector('.works-swiper');
  if (!el || typeof Swiper === 'undefined') return;

  const slides = el.querySelectorAll('.swiper-slide');
  const totalEl = document.querySelector('.swiper-total');
  const currentEl = document.querySelector('.swiper-current');
  if (totalEl) totalEl.textContent = slides.length;

  // Track drag distance so a slight drag doesn't trigger navigation
  let dragStartX = 0;
  let dragStartY = 0;
  let didDrag = false;

  const swiper = new Swiper(el, {
    effect: 'cards',
    grabCursor: true,
    loop: true,
    cardsEffect: {
      perSlideOffset: 9,
      perSlideRotate: 2,
      rotate: true,
      slideShadows: false,
    },
    keyboard: { enabled: true },
    navigation: {
      nextEl: '.swiper-button-next',
      prevEl: '.swiper-button-prev',
    },
    on: {
      slideChange: (s) => {
        if (currentEl) currentEl.textContent = (s.realIndex + 1);
      },
      touchStart: (s, e) => {
        const pt = e.touches ? e.touches[0] : e;
        dragStartX = pt.clientX;
        dragStartY = pt.clientY;
        didDrag = false;
      },
      touchMove: (s, e) => {
        const pt = e.touches ? e.touches[0] : e;
        if (Math.abs(pt.clientX - dragStartX) > 6 || Math.abs(pt.clientY - dragStartY) > 6) {
          didDrag = true;
        }
      },
    },
  });

  // Tap card → navigate (only if user didn't drag)
  slides.forEach(slide => {
    slide.addEventListener('click', e => {
      if (didDrag) {
        e.preventDefault();
        return;
      }
      // Only allow click on the ACTIVE slide; clicking a side slide just advances
      if (!slide.classList.contains('swiper-slide-active')) {
        e.preventDefault();
        const realIdx = parseInt(slide.getAttribute('data-swiper-slide-index'), 10);
        if (!isNaN(realIdx)) swiper.slideToLoop(realIdx);
      }
    });
  });
})();

/* ══════════════════════ SCROLL FX ══════════════════════════════
   1. Edge fade (Skiper87 port): fixed top/bottom gradient overlays that
      melt content into the page bg as you scroll. Injected here so every
      page that loads this script gets it — no per-page HTML needed.
   2. Scroll-progress ring (Skiper89 port): merged INTO the existing
      back-to-top button so it shares that corner's footprint and never
      obstructs content. Ring fills with scroll %; hover shows the number.
*/
(function initScrollFX() {
  // ── Inject the two edge-fade overlays ──
  const fadeTop = document.createElement('div');
  fadeTop.className = 'scroll-fade scroll-fade-top';
  fadeTop.setAttribute('aria-hidden', 'true');
  const fadeBottom = document.createElement('div');
  fadeBottom.className = 'scroll-fade scroll-fade-bottom';
  fadeBottom.setAttribute('aria-hidden', 'true');
  document.body.appendChild(fadeTop);
  document.body.appendChild(fadeBottom);

  // ── Enhance back-to-top into a progress ring (if the button exists) ──
  const bttEl = document.getElementById('backToTop');
  const R = 21;
  const C = 2 * Math.PI * R;
  let bar = null;
  let pct = null;

  if (bttEl) {
    bttEl.insertAdjacentHTML('afterbegin',
      '<svg class="btt-progress" viewBox="0 0 48 48" aria-hidden="true">' +
        '<circle class="btt-track" cx="24" cy="24" r="' + R + '"></circle>' +
        '<circle class="btt-bar" cx="24" cy="24" r="' + R + '"></circle>' +
      '</svg>');
    const arrow = bttEl.querySelector('svg:not(.btt-progress)');
    if (arrow) arrow.classList.add('btt-arrow');
    pct = document.createElement('span');
    pct.className = 'btt-percent';
    pct.textContent = '0%';
    bttEl.appendChild(pct);
    bar = bttEl.querySelector('.btt-bar');
    if (bar) {
      bar.style.strokeDasharray = C.toFixed(2);
      bar.style.strokeDashoffset = C.toFixed(2);
    }
  }

  // Element that marks where the bottom fade should switch off (so it never
  // tints the dark CTA / footer). Falls back to a doc-bottom heuristic.
  const tailMarker = document.querySelector('.cta-wrap') || document.querySelector('.footer');

  function updateScrollFX() {
    const y = window.scrollY || window.pageYOffset || 0;
    const winH = window.innerHeight;
    const docH = document.documentElement.scrollHeight;
    const max = Math.max(docH - winH, 1);
    const p = Math.min(Math.max(y / max, 0), 1);

    // Progress ring
    if (bar) bar.style.strokeDashoffset = (C * (1 - p)).toFixed(2);
    if (pct) pct.textContent = Math.round(p * 100) + '%';

    // Top fade: on once past the hero top
    fadeTop.classList.toggle('is-visible', y > 60);

    // Bottom fade: on while scrolling, off near the tail (CTA/footer)
    let bottomOn = y > 60;
    if (tailMarker) {
      if (tailMarker.getBoundingClientRect().top < winH) bottomOn = false;
    } else if (y + winH > docH - 160) {
      bottomOn = false;
    }
    fadeBottom.classList.toggle('is-visible', bottomOn);
  }

  updateScrollFX();
  window.addEventListener('scroll', updateScrollFX, { passive: true });
  window.addEventListener('resize', updateScrollFX, { passive: true });
})();
