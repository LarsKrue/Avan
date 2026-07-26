/* ════════════════════════════════════════════════════════════════
   AVAN Scrollytelling — story.js
   Vanilla JS · IntersectionObserver · requestAnimationFrame
   ════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = () => window.matchWidth <= 900;

  /* ─── Scene Registry ─── */
  const scenes = Array.from(document.querySelectorAll('main#main-story .scene'));
  const timelineItems = Array.from(document.querySelectorAll('.timeline__item'));
  const sheetLinks = Array.from(document.querySelectorAll('.timeline-sheet__link'));

  /* ─── Scroll Progress Bar ─── */
  const progressBar = document.querySelector('.scroll-progress__bar');
  let ticking = false;

  function updateScrollProgress() {
    const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollableHeight > 0 ? (window.scrollY / scrollableHeight) * 100 : 0;
    progressBar.style.width = progress + '%';
    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) {
      requestAnimationFrame(updateScrollProgress);
      ticking = true;
    }
  }, { passive: true });

  /* ─── IntersectionObserver: Active Scene ─── */
  const observerOptions = {
    root: null,
    rootMargin: '-35% 0px -50% 0px',
    threshold: 0
  };

  let currentSceneId = null;

  function onSceneIntersect(entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        const sceneId = entry.target.id;
        if (sceneId !== currentSceneId) {
          currentSceneId = sceneId;
          setActiveScene(sceneId, entry.target);
        }
      }
    });
  }

  const sceneObserver = new IntersectionObserver(onSceneIntersect, observerOptions);
  scenes.forEach(function (scene) { sceneObserver.observe(scene); });

  function setActiveScene(sceneId, sceneEl) {
    /* Desktop timeline */
    timelineItems.forEach(function (item) {
      const isActive = item.dataset.scene === sceneId;
      item.classList.toggle('is-active', isActive);
    });

    /* Mobile header */
    const idx = parseInt(sceneEl.dataset.sceneIndex || '0', 10);
    const title = sceneEl.dataset.sceneTitle || '';
    const chapter = sceneEl.dataset.sceneChapter || '';
    const total = scenes.length;

    const numberEl = document.querySelector('.mobile-scene-header__number');
    const titleEl = document.querySelector('.mobile-scene-header__title');
    const progressEl = document.querySelector('.mobile-scene-header__progress-bar');

    if (numberEl) numberEl.textContent = (idx + 1) + ' / ' + total;
    if (titleEl) titleEl.textContent = chapter + ' · ' + title;
    if (progressEl) progressEl.style.width = ((idx + 1) / total * 100) + '%';

    /* URL hash update without polluting history */
    if (sceneId && sceneId !== 'prologue') {
      history.replaceState(null, '', '#' + sceneId);
    }
  }

  /* ─── Reveal Groups (ERP trade-offs, options, etc.) ─── */
  const revealObserverOptions = {
    root: null,
    rootMargin: '0px',
    threshold: 0.15
  };

  function onRevealIntersect(entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        const group = entry.target;
        const items = group.querySelectorAll('[data-reveal-item]');
        items.forEach(function (item) {
          item.classList.add('is-visible');
        });
        revealObserver.unobserve(group);
      }
    });
  }

  const revealObserver = new IntersectionObserver(onRevealIntersect, revealObserverOptions);

  document.querySelectorAll('[data-reveal-group]').forEach(function (group) {
    revealObserver.observe(group);
  });

  /* Also observe standalone reveal items (not in a group) */
  document.querySelectorAll('[data-reveal-item]:not([data-reveal-group] [data-reveal-item])').forEach(function (item) {
    const standaloneObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          standaloneObserver.unobserve(entry.target);
        }
      });
    }, revealObserverOptions);
    standaloneObserver.observe(item);
  });

  /* ─── Smooth Scroll Navigation ─── */
  function smoothScrollTo(target) {
    if (prefersReducedMotion) {
      target.scrollIntoView({ behavior: 'auto', block: 'start' });
    } else {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  /* Timeline items (desktop) */
  timelineItems.forEach(function (item) {
    item.addEventListener('click', function (e) {
      e.preventDefault();
      const href = item.getAttribute('href');
      if (href && href.startsWith('#')) {
        const target = document.querySelector(href);
        if (target) smoothScrollTo(target);
      }
    });
  });

  /* Sheet links (mobile) */
  sheetLinks.forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        const target = document.querySelector(href);
        if (target) smoothScrollTo(target);
      }
      closeSheet();
    });
  });

  /* ─── Mobile Bottom Sheet ─── */
  const sheetBtn = document.querySelector('.header-timeline-btn');
  const sheet = document.getElementById('mobile-timeline-sheet');
  const overlay = document.querySelector('.timeline-overlay');
  const closeBtn = document.querySelector('.timeline-sheet__close');
  let lastFocused = null;

  function openSheet() {
    if (!sheet || !overlay) return;
    lastFocused = document.activeElement;
    sheet.hidden = false;
    overlay.hidden = false;
    /* Force reflow for transition */
    sheet.offsetHeight;
    overlay.offsetHeight;
    sheet.classList.add('is-open');
    overlay.classList.add('is-open');
    sheetBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';

    /* Focus first link */
    const firstLink = sheet.querySelector('a, button');
    if (firstLink) firstLink.focus();
  }

  function closeSheet() {
    if (!sheet || !overlay) return;
    sheet.classList.remove('is-open');
    overlay.classList.remove('is-open');
    sheetBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';

    setTimeout(function () {
      sheet.hidden = true;
      overlay.hidden = true;
    }, 400);

    if (lastFocused) lastFocused.focus();
  }

  if (sheetBtn) {
    sheetBtn.addEventListener('click', function () {
      if (sheet.classList.contains('is-open')) {
        closeSheet();
      } else {
        openSheet();
      }
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', closeSheet);
  }

  if (overlay) {
    overlay.addEventListener('click', closeSheet);
  }

  /* Escape key */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && sheet && sheet.classList.contains('is-open')) {
      closeSheet();
    }
  });

  /* Focus trap inside sheet */
  if (sheet) {
    sheet.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      const focusable = sheet.querySelectorAll('a, button');
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  /* ─── Initial scene from hash ─── */
  function initFromHash() {
    const hash = window.location.hash;
    if (hash && hash.length > 1) {
      const target = document.querySelector(hash);
      if (target) {
        /* Small delay to let layout settle */
        setTimeout(function () {
          smoothScrollTo(target);
        }, 100);
      }
    }
  }

  /* ─── Boot ─── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initFromHash);
  } else {
    initFromHash();
  }

})();
