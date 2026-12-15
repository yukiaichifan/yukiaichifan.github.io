/* Restrained progressive enhancement; native anchors and scrolling stay intact. */
(() => {
  'use strict';

  function initMotion() {
    const root = document.documentElement;
    const body = document.body;
    const revealSelector = '[data-reveal]';
    const storageKey = 'yang-yalan:motion';
    const preference = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const toggle = document.querySelector('[data-motion-toggle]');
    const toggleLabel = toggle?.querySelector('[data-motion-label]') || toggle;
    const hasIntersectionObserver = 'IntersectionObserver' in window;
    const sectionIds = new Set(['home', 'ai', 'experience', 'contact']);
    const navLinks = [...document.querySelectorAll('.main-nav a[href^="#"]')]
      .filter(link => sectionIds.has(link.getAttribute('href').slice(1)));
    const sections = [...sectionIds].map(id => document.getElementById(id)).filter(Boolean);
    const visibleSections = new Set();
    let userPaused = false;
    let motionPaused = false;
    let revealObserver;
    let revealGeneration = 0;
    let scrollFrame = 0;

    try {
      userPaused = window.localStorage.getItem(storageKey) === 'paused';
    } catch (_) {
      // The control also works in private or storage-restricted contexts.
    }

    function setDelay(element) {
      const delay = Number(element.dataset.revealDelay) || 0;
      element.style.setProperty('--reveal-delay', Math.max(0, Math.min(240, delay)) + 'ms');
    }

    function reveal(element) {
      setDelay(element);
      element.classList.add('is-revealed');
      revealObserver?.unobserve(element);
    }

    function registerReveals(container) {
      if (container.nodeType !== 1) return;
      const elements = [...container.querySelectorAll(revealSelector)];
      if (container.matches(revealSelector)) elements.unshift(container);
      elements.forEach(element => {
        setDelay(element);
        if (motionPaused || !hasIntersectionObserver) {
          reveal(element);
        } else if (!element.classList.contains('is-revealed')) {
          revealObserver?.observe(element);
        }
      });
    }

    function applyMotionPreference() {
      const systemPaused = Boolean(preference?.matches);
      motionPaused = systemPaused || userPaused;
      const generation = ++revealGeneration;
      body.classList.toggle('motion-paused', motionPaused);
      root.classList.toggle('motion-ready', !motionPaused && hasIntersectionObserver);

      if (toggle) {
        const label = motionPaused ? '动效已关闭' : '关闭动效';
        toggle.setAttribute('aria-pressed', String(motionPaused));
        toggle.setAttribute('aria-label', label);
        toggleLabel.textContent = label;
        // A system accessibility preference takes precedence over a saved choice.
        toggle.disabled = systemPaused;
        toggle.setAttribute('aria-disabled', String(systemPaused));
        toggle.title = systemPaused ? '系统已启用减少动态效果' : '';
      }

      if (motionPaused || !hasIntersectionObserver) {
        revealObserver?.disconnect();
        document.querySelectorAll(revealSelector).forEach(reveal);
        return;
      }

      if (!revealObserver) {
        revealObserver = new IntersectionObserver(entries => {
          entries.forEach(entry => {
            if (motionPaused || entry.isIntersecting) reveal(entry.target);
          });
        }, { threshold: 0.08, rootMargin: '0px 0px -16px 0px' });
      }

      // CSS owns the short translate/fade transition and its easing.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (generation === revealGeneration && !motionPaused) registerReveals(body);
      }));
    }

    toggle?.addEventListener('click', () => {
      if (preference?.matches) return;
      userPaused = !userPaused;
      try {
        window.localStorage.setItem(storageKey, userPaused ? 'paused' : 'enabled');
      } catch (_) {
        // Persisting is optional; the current page state still updates.
      }
      applyMotionPreference();
    });

    if (preference?.addEventListener) {
      preference.addEventListener('change', applyMotionPreference);
    } else {
      preference?.addListener?.(applyMotionPreference);
    }

    function setActiveSection(id) {
      navLinks.forEach(link => {
        const active = link.getAttribute('href') === '#' + id;
        link.classList.toggle('is-active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }

    function updateActiveNav() {
      if (!sections.length) return;
      const atBottom = root.scrollHeight > window.innerHeight + 4
        && window.scrollY + window.innerHeight >= root.scrollHeight - 4;
      if (atBottom) {
        setActiveSection(sections[sections.length - 1].id);
        return;
      }
      const visible = sections.filter(section => visibleSections.has(section.id));
      if (visible.length) {
        setActiveSection(visible[visible.length - 1].id);
      } else {
        const passed = sections.filter(section => section.getBoundingClientRect().top <= window.innerHeight * 0.3);
        setActiveSection((passed[passed.length - 1] || sections[0]).id);
      }
    }

    let navObserver;
    function observeNavigation() {
      navObserver?.disconnect();
      visibleSections.clear();
      if (!hasIntersectionObserver || !sections.length) return;
      const topInset = Math.round(window.innerHeight * 0.18);
      const bottomInset = Math.round(window.innerHeight * 0.55);
      navObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) visibleSections.add(entry.target.id);
          else visibleSections.delete(entry.target.id);
        });
        updateActiveNav();
      }, { threshold: 0, rootMargin: '-' + topInset + 'px 0px -' + bottomInset + 'px 0px' });
      sections.forEach(section => navObserver.observe(section));
    }
    observeNavigation();

    navLinks.forEach(link => link.addEventListener('click', () => {
      setActiveSection(link.getAttribute('href').slice(1));
    }));
    window.addEventListener('hashchange', () => {
      const id = window.location.hash.slice(1);
      if (sectionIds.has(id)) setActiveSection(id);
    });
    setActiveSection(sectionIds.has(window.location.hash.slice(1))
      ? window.location.hash.slice(1) : sections[0]?.id);

    function updateHeader() {
      body.classList.toggle('is-scrolled', window.scrollY > 35);
      updateActiveNav();
      scrollFrame = 0;
    }
    window.addEventListener('scroll', () => {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(updateHeader);
    }, { passive: true });
    window.addEventListener('resize', () => {
      observeNavigation();
      updateHeader();
    }, { passive: true });

    applyMotionPreference();
    updateHeader();

    if ('MutationObserver' in window) {
      const additionsObserver = new MutationObserver(records => {
        records.forEach(record => record.addedNodes.forEach(registerReveals));
      });
      additionsObserver.observe(body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMotion, { once: true });
  } else {
    initMotion();
  }
})();
