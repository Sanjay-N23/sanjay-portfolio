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

document.addEventListener('click', e => {
  const btn = e.target.closest('.theme-toggle');
  if (!btn) return;
  const isDark = root.getAttribute('data-theme') === 'dark';
  const next = isDark ? 'light' : 'dark';
  applyTheme(next);
  try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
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

  // Back-to-top button (home page): show after 600px
  if (btt) btt.classList.toggle('visible', y > 600);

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

/* ══════════════════════════ WORKS · 3-STATE DECK ══════════════════════════
   State 1: Deck (stacked cards). Click deck → State 2.
   State 2: Popup (3×2 mini grid). Click a mini → State 3; click outside → State 1.
   State 3: Detail (one full card centered). Click outside → State 1; click card → navigate.
   Escape key → State 1 from any state.
*/
(function initWorks() {
  const grid = document.querySelector('.works-grid');
  const deckHint = document.querySelector('.deck-hint');
  if (!grid) return;

  const STATES = { DECK: 'is-deck', POPUP: 'is-popup', DETAIL: 'is-detail' };

  // Portal: track grid's original DOM home so we can teleport it to <body>
  // when opening popup/detail (escapes the parent's `isolation: isolate`
  // stacking context so position:fixed overlay sits above everything).
  let originalParent = null;
  let originalNextSibling = null;

  function setState(state) {
    grid.classList.remove(STATES.DECK, STATES.POPUP, STATES.DETAIL);
    grid.classList.add(state);

    if (state === STATES.POPUP || state === STATES.DETAIL) {
      // Open overlay: move to body if not already there
      if (!originalParent && grid.parentElement !== document.body) {
        originalParent = grid.parentElement;
        originalNextSibling = grid.nextElementSibling;
        document.body.appendChild(grid);
      }
    } else {
      // Close overlay: restore to original DOM position
      if (originalParent) {
        if (originalNextSibling && originalNextSibling.parentElement === originalParent) {
          originalParent.insertBefore(grid, originalNextSibling);
        } else {
          originalParent.appendChild(grid);
        }
        originalParent = null;
        originalNextSibling = null;
      }
    }

    if (deckHint) deckHint.style.display = state === STATES.DECK ? '' : 'none';
    document.body.style.overflow = state === STATES.DECK ? '' : 'hidden';

    if (state !== STATES.DETAIL) {
      grid.querySelectorAll('.work-card.is-active').forEach(c => c.classList.remove('is-active'));
    }
  }

  // Start in deck mode
  setState(STATES.DECK);

  // Back button (visible only in detail state) → return to popup grid
  const detailBack = grid.querySelector('.detail-back');
  detailBack?.addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    if (grid.classList.contains(STATES.DETAIL)) {
      setState(STATES.POPUP);
    }
  });

  // Click handler delegated to grid
  grid.addEventListener('click', e => {
    const card = e.target.closest('.work-card');

    // STATE 1: deck → click anywhere on grid (including a card) opens popup
    if (grid.classList.contains(STATES.DECK)) {
      e.preventDefault();
      setState(STATES.POPUP);
      return;
    }

    // STATE 2: popup
    if (grid.classList.contains(STATES.POPUP)) {
      if (card) {
        // Clicked a mini card → expand to detail
        e.preventDefault();
        grid.querySelectorAll('.work-card').forEach(c => c.classList.remove('is-active'));
        card.classList.add('is-active');
        setState(STATES.DETAIL);
      } else {
        // Clicked backdrop (gap between cards) → back to deck
        setState(STATES.DECK);
      }
      return;
    }

    // STATE 3: detail
    if (grid.classList.contains(STATES.DETAIL)) {
      if (!card) {
        // Clicked backdrop → back to deck
        setState(STATES.DECK);
      }
      // else: clicked the active card → let the <a> link navigate normally
      return;
    }
  });

  // Escape key closes popup/detail
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (grid.classList.contains(STATES.POPUP) || grid.classList.contains(STATES.DETAIL)) {
      setState(STATES.DECK);
    }
  });
})();
