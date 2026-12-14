(() => {
  const root = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  if (!reducedMotion) root.classList.add('js-motion');

  // Frame-rate-independent Inertial Smooth Scroll Engine (Lenis-style exponential glide, 0% idle CPU)
  const smoothScrollEnabled = !reducedMotion && finePointer;
  if (smoothScrollEnabled) root.classList.add('js-smooth-scroll');

  let currentScrollY = 0;
  let targetScrollY = 0;
  let lastProgrammaticY = 0;
  let inertiaRaf = 0;
  let lastInertiaTs = 0;

  if (smoothScrollEnabled) {
    requestAnimationFrame(() => {
      if (!inertiaRaf) {
        currentScrollY = window.scrollY;
        targetScrollY = window.scrollY;
        lastProgrammaticY = Math.round(window.scrollY);
      }
    });
  }

  const getMaxScroll = () => Math.max(0, root.scrollHeight - window.innerHeight);
  const clampScroll = (val) => Math.max(0, Math.min(getMaxScroll(), val));

  const stepInertia = (ts) => {
    const dt = lastInertiaTs ? Math.min(0.05, (ts - lastInertiaTs) / 1000) : 1 / 60;
    lastInertiaTs = ts;
    targetScrollY = clampScroll(targetScrollY);

    // lambda = 4.1 (~0.066 lerp @ 60Hz) gives a pronounced, silky ~1.45s inertial deceleration glide
    const alpha = 1 - Math.exp(-4.1 * dt);
    currentScrollY += (targetScrollY - currentScrollY) * alpha;

    const settled = Math.abs(targetScrollY - currentScrollY) < 0.35;
    if (settled) {
      currentScrollY = targetScrollY;
    }

    lastProgrammaticY = Math.round(currentScrollY);
    window.scrollTo(0, currentScrollY);

    if (!settled) {
      inertiaRaf = requestAnimationFrame(stepInertia);
    } else {
      inertiaRaf = 0;
      lastInertiaTs = 0;
    }
  };

  const wakeInertia = () => {
    if (smoothScrollEnabled && !inertiaRaf) {
      inertiaRaf = requestAnimationFrame(stepInertia);
    }
  };

  const smoothScrollTo = (destY) => {
    const clamped = clampScroll(destY);
    if (smoothScrollEnabled) {
      targetScrollY = clamped;
      wakeInertia();
    } else {
      window.scrollTo({ top: clamped, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  };

  if (smoothScrollEnabled) {
    const hasScrollableAncestor = (startNode, deltaY) => {
      let node = startNode instanceof Element ? startNode : null;
      while (node && node !== document.body && node !== root) {
        if (node.tagName === 'IFRAME') return true;
        const style = getComputedStyle(node);
        const oy = style.overflowY;
        if ((oy === 'auto' || oy === 'scroll') && node.scrollHeight > node.clientHeight + 1) {
          if (deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1) return true;
          if (deltaY < 0 && node.scrollTop > 1) return true;
        }
        node = node.parentElement;
      }
      return false;
    };

    window.addEventListener(
      'wheel',
      (e) => {
        if (e.defaultPrevented || e.ctrlKey || e.metaKey) return;
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        if (hasScrollableAncestor(e.target, e.deltaY)) return;

        e.preventDefault();
        const unit = e.deltaMode === 1 ? 38 : e.deltaMode === 2 ? window.innerHeight * 0.9 : 1;
        const delta = e.deltaY * unit * 1.06;
        targetScrollY = clampScroll(targetScrollY + delta);
        wakeInertia();
      },
      { passive: false }
    );

    window.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      const active = document.activeElement;
      const tag = active ? active.tagName : '';
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        tag === 'BUTTON' ||
        tag === 'SUMMARY' ||
        tag === 'A' ||
        (active && active.isContentEditable)
      ) {
        return;
      }
      const vh = window.innerHeight || 800;
      let step = 0;
      if (e.key === 'ArrowDown') step = 115;
      else if (e.key === 'ArrowUp') step = -115;
      else if (e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey)) step = vh * 0.85;
      else if (e.key === 'PageUp' || (e.key === ' ' && e.shiftKey)) step = -vh * 0.85;
      else if (e.key === 'Home') {
        e.preventDefault();
        smoothScrollTo(0);
        return;
      } else if (e.key === 'End') {
        e.preventDefault();
        smoothScrollTo(getMaxScroll());
        return;
      }
      if (step !== 0) {
        e.preventDefault();
        targetScrollY = clampScroll(targetScrollY + step);
        wakeInertia();
      }
    });

    // Cancel inertia immediately if the user grabs the native browser scrollbar
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (e.clientX >= root.clientWidth && inertiaRaf) {
          cancelAnimationFrame(inertiaRaf);
          inertiaRaf = 0;
          lastInertiaTs = 0;
          currentScrollY = window.scrollY;
          targetScrollY = window.scrollY;
          lastProgrammaticY = Math.round(window.scrollY);
        }
      },
      { passive: true }
    );

    window.__smoothScroll = {
      scrollTo: smoothScrollTo,
      get target() {
        return targetScrollY;
      },
      get current() {
        return currentScrollY;
      },
    };
  }

  const header = document.querySelector('[data-site-header]');
  const mobileNav = document.querySelector('[data-mobile-nav]');
  const langDropdown = document.querySelector('[data-lang-dropdown]');
  const chatHub = document.querySelector('[data-chat-hub]');
  const chatToggle = document.querySelector('[data-chat-toggle]');
  const chatToast = document.querySelector('[data-chat-toast]');
  const heroTrack = document.querySelector('[data-hero-track]');
  const heroStage = document.querySelector('[data-hero-stage]');
  const servicesStage = document.querySelector('[data-services-stage]');
  const serviceCols = [...document.querySelectorAll('[data-col-speed]')].map((el) => ({
    el,
    speed: Number(el.getAttribute('data-col-speed') || '0'),
  }));
  const stackCards = [...document.querySelectorAll('[data-stack-card]')];
  const activeRouteNum = document.querySelector('[data-active-route-num]');
  const activeRouteTitle = document.querySelector('[data-active-route-title]');
  const routeSegmentStage = document.querySelector('[data-route-segment-stage]');
  const parallaxWindows = [...document.querySelectorAll('[data-parallax-window]')].map((win) => ({
    win,
    sec: win.closest('section'),
    media: win.querySelector('[data-parallax-media]'),
  }));
  const lightSections = ['#routes', '#mission']
    .map((sel) => document.querySelector(sel))
    .filter(Boolean);
  const marqueeTrack = document.querySelector('[data-marquee-track]');
  let marqueeAnim = null;

  const withViewTransition = (mutate) => {
    if (!reducedMotion && typeof document.startViewTransition === 'function') {
      document.startViewTransition(mutate);
    } else {
      mutate();
    }
  };

  // Live Corridor Country Segments Controller (#routes sticky left panel)
  let activateMiniCorridor = () => {};
  if (routeSegmentStage) {
    let configs = {};
    try {
      configs = JSON.parse(routeSegmentStage.getAttribute('data-route-configs') || '{}');
    } catch {
      configs = {};
    }
    const camera = routeSegmentStage.querySelector('[data-route-camera]');
    const miniOrigins = [...routeSegmentStage.querySelectorAll('[data-mini-origin]')];
    const miniDests = [...routeSegmentStage.querySelectorAll('[data-mini-dest]')];
    const miniLines = [...routeSegmentStage.querySelectorAll('[data-mini-line]')];
    const miniLabels = [...routeSegmentStage.querySelectorAll('[data-mini-label]')];
    const miniSteps = [...routeSegmentStage.querySelectorAll('[data-mini-step]')];
    const miniCodes = routeSegmentStage.querySelector('[data-mini-route-codes]');
    const miniModes = routeSegmentStage.querySelector('[data-mini-route-modes]');
    let currentRouteId = routeSegmentStage.getAttribute('data-active-route') || '';

    activateMiniCorridor = (routeId) => {
      if (!routeId || routeId === currentRouteId || !configs[routeId]) return;
      currentRouteId = routeId;
      routeSegmentStage.setAttribute('data-active-route', routeId);
      const cfg = configs[routeId];

      if (camera) {
        camera.style.transform = `translate3d(${cfg.tx}px, ${cfg.ty}px, 0) scale(${cfg.scale})`;
      }
      miniOrigins.forEach((el) => {
        el.classList.toggle('is-active', el.getAttribute('data-mini-origin') === cfg.origin);
      });
      miniDests.forEach((el) => {
        el.classList.toggle('is-active', cfg.dests.includes(el.getAttribute('data-mini-dest') || ''));
      });
      miniLabels.forEach((el) => {
        el.classList.toggle('is-active', cfg.dests.includes(el.getAttribute('data-mini-label') || ''));
      });
      miniLines.forEach((el) => {
        const hit =
          el.getAttribute('data-from') === cfg.origin &&
          cfg.dests.includes(el.getAttribute('data-to') || '');
        el.classList.toggle('is-active', hit);
      });
      miniSteps.forEach((btn) => {
        btn.classList.toggle('is-active', btn.getAttribute('data-mini-step') === routeId);
      });

      const card = stackCards.find((c) => c.getAttribute('data-route-id') === routeId);
      if (card) {
        if (miniCodes) miniCodes.textContent = card.getAttribute('data-route-codes') || '';
        if (miniModes) {
          const modes = (card.getAttribute('data-route-modes') || '').split('|').filter(Boolean);
          miniModes.replaceChildren(
            ...modes.map((m) => {
              const span = document.createElement('span');
              span.className = 'route-segment-mode';
              span.textContent = m;
              return span;
            })
          );
        }
      }
    };

    const scrollToRouteCard = (routeId) => {
      const card = routeId ? document.getElementById(`route-card-${routeId}`) : null;
      if (!card) return;
      if (card.hasAttribute('hidden')) {
        const allBtn = document.querySelector('[data-route-filter="all"]');
        if (allBtn) allBtn.click();
      }
      activateMiniCorridor(routeId);
      const cardRect = card.getBoundingClientRect();
      smoothScrollTo(window.scrollY + cardRect.top - 96);
      card.classList.add('is-highlighted');
      setTimeout(() => card.classList.remove('is-highlighted'), 1600);
    };

    miniSteps.forEach((btn) => {
      btn.addEventListener('click', () => scrollToRouteCard(btn.getAttribute('data-mini-step')));
    });
    [...miniOrigins, ...miniDests].forEach((node) => {
      node.addEventListener('click', () => scrollToRouteCard(node.getAttribute('data-target-route')));
    });
  }

  // Damped harmonic spring solver (auto-sleeps at rest -> 0% idle CPU)
  const makeSpring = (initial = 0) => ({ val: initial, vel: 0, target: initial });
  const heroSpring = makeSpring(0);
  const mouseXSpring = makeSpring(0);
  const mouseYSpring = makeSpring(0);
  let springRaf = 0;
  let lastSpringTs = 0;

  const advanceSpring = (s, dt, stiffness = 155, damping = 23) => {
    const force = (s.target - s.val) * stiffness;
    s.vel = (s.vel + force * dt) * Math.exp(-damping * dt);
    s.val += s.vel * dt;
    if (Math.abs(s.target - s.val) < 0.0006 && Math.abs(s.vel) < 0.0018) {
      s.val = s.target;
      s.vel = 0;
      return false;
    }
    return true;
  };

  const applySpringFrame = () => {
    const isDesktop = window.innerWidth >= 960;
    const vh = window.innerHeight || 1;
    if (heroStage) {
      if (isDesktop && !reducedMotion) {
        const p = Math.max(0, Math.min(1, heroSpring.val));
        const dimProgress = Math.max(0, (p - 0.38) / 0.62);
        heroStage.style.setProperty('--hero-backdrop-scale', (1 + p * 0.22).toFixed(4));
        heroStage.style.setProperty('--hero-py', `${(p * vh * 0.14).toFixed(1)}px`);
        heroStage.style.setProperty('--hero-copy-y', `${(p * -136).toFixed(1)}px`);
        heroStage.style.setProperty('--hero-copy-scale', (1 - p * 0.085).toFixed(4));
        heroStage.style.setProperty(
          '--hero-copy-opacity',
          Math.max(0.1, 1 - Math.max(0, p - 0.22) * 1.12).toFixed(3)
        );
        heroStage.style.setProperty('--hero-map-scale', (1 + p * 0.135).toFixed(4));
        heroStage.style.setProperty('--hero-map-y', `${(p * -62).toFixed(1)}px`);
        heroStage.style.setProperty('--hero-map-x', `${(p * 20).toFixed(1)}px`);
        heroStage.style.setProperty('--hero-metrics-y', `${(p * 72).toFixed(1)}px`);
        heroStage.style.setProperty(
          '--hero-metrics-opacity',
          Math.max(0.06, 1 - p * 1.25).toFixed(3)
        );
        heroStage.style.setProperty('--hero-dim', (dimProgress * 0.68).toFixed(3));
        heroStage.style.setProperty('--mouse-x', `${mouseXSpring.val.toFixed(2)}px`);
        heroStage.style.setProperty('--mouse-y', `${mouseYSpring.val.toFixed(2)}px`);
      } else {
        heroStage.style.removeProperty('--hero-backdrop-scale');
        heroStage.style.removeProperty('--hero-copy-y');
        heroStage.style.removeProperty('--hero-copy-scale');
        heroStage.style.removeProperty('--hero-copy-opacity');
        heroStage.style.removeProperty('--hero-map-scale');
        heroStage.style.removeProperty('--hero-map-y');
        heroStage.style.removeProperty('--hero-map-x');
        heroStage.style.removeProperty('--hero-metrics-y');
        heroStage.style.removeProperty('--hero-metrics-opacity');
        heroStage.style.removeProperty('--hero-dim');
      }
    }
  };

  const stepSprings = (ts) => {
    const dt = lastSpringTs ? Math.min(0.032, (ts - lastSpringTs) / 1000) : 1 / 60;
    lastSpringTs = ts;
    let active = false;
    if (advanceSpring(heroSpring, dt, 260, 32)) active = true;
    if (advanceSpring(mouseXSpring, dt, 140, 22)) active = true;
    if (advanceSpring(mouseYSpring, dt, 140, 22)) active = true;
    applySpringFrame();
    if (active) {
      springRaf = requestAnimationFrame(stepSprings);
    } else {
      springRaf = 0;
      lastSpringTs = 0;
    }
  };

  const wakeSprings = () => {
    if (!reducedMotion && !springRaf) {
      springRaf = requestAnimationFrame(stepSprings);
    }
  };

  let prevY = 0;
  let ticking = false;
  let velocityDecayTimer = 0;
  let stackScaled = false;

  const updateScrollChoreography = (immediate = false) => {
    ticking = false;
    const y = window.scrollY;
    const vh = window.innerHeight || 1;
    const delta = y - prevY;
    const menuOpen = mobileNav && !mobileNav.hasAttribute('hidden');

    // 1. Synergy-Style Full-Bleed Header: transparent at y<=36, shrinks to frosted bar on scroll
    if (header) {
      const scrolled = y > 36 || Boolean(menuOpen);
      header.setAttribute('data-scrolled', scrolled ? 'true' : 'false');
      header.classList.toggle('is-scrolled', scrolled);
      root.style.setProperty('--sticky-top', scrolled ? '78px' : '96px');

      const probeY = 32;
      const overLight =
        scrolled &&
        !menuOpen &&
        lightSections.some((sec) => {
          const r = sec.getBoundingClientRect();
          return r.top <= probeY && r.bottom >= probeY;
        });
      header.setAttribute('data-over-light', overLight ? 'true' : 'false');
    }

    if (!reducedMotion) {
      // 2. Multi-Scroll Sticky Hero Runway + Curtain Ride-Over (Hero stays pinned at top:0 while #routes slides over it)
      if (window.innerWidth >= 960) {
        const trackHeight = heroTrack ? heroTrack.offsetHeight : vh * 2.7;
        const totalRange = Math.max(vh, trackHeight - vh);
        heroSpring.target = Math.min(1, Math.max(0, y / totalRange));
        if (immediate) {
          heroSpring.val = heroSpring.target;
          heroSpring.vel = 0;
          applySpringFrame();
        } else {
          wakeSprings();
        }
      } else {
        applySpringFrame();
      }

      // 3. Sticky Stacking Route Cards: batch DOM reads before writes to avoid forced reflow
      const visibleCards = stackCards.filter((c) => !c.hasAttribute('hidden'));
      const isDesktop = window.innerWidth >= 960;
      const cardTops = visibleCards.map((card) => card.getBoundingClientRect().top);
      let currentIdx = 0;
      cardTops.forEach((top, i) => {
        if (top <= 220) currentIdx = i;
      });
      if (isDesktop) {
        stackScaled = true;
        visibleCards.forEach((card, i) => {
          if (i + 1 < visibleCards.length) {
            const overlap = Math.min(1, Math.max(0, 1 - (cardTops[i + 1] - cardTops[i]) / 340));
            card.style.setProperty('--stack-scale', (1 - overlap * 0.042).toFixed(4));
          } else {
            card.style.setProperty('--stack-scale', '1');
          }
        });
      } else if (stackScaled) {
        stackScaled = false;
        visibleCards.forEach((card) => card.style.setProperty('--stack-scale', '1'));
      }
      if (visibleCards[currentIdx]) {
        const activeCard = visibleCards[currentIdx];
        if (activeRouteNum) activeRouteNum.textContent = `0${currentIdx + 1}`;
        if (activeRouteTitle) {
          activeRouteTitle.textContent = activeCard.getAttribute('data-route-title') || '';
        }
        activateMiniCorridor(activeCard.getAttribute('data-route-id'));
      }

      // 4. Multi-Speed Column Parallax in Services
      if (servicesStage && isDesktop) {
        const sRect = servicesStage.getBoundingClientRect();
        if (sRect.bottom > -120 && sRect.top < vh + 120) {
          const progressRatio = (vh / 2 - (sRect.top + sRect.height / 2)) / (vh * 0.85);
          const clamped = Math.max(-1.2, Math.min(1.2, progressRatio));
          for (const { el, speed } of serviceCols) {
            el.style.setProperty('--col-y', `${(clamped * speed).toFixed(1)}px`);
          }
        }
      }

      // 5. Inner Photo Window Parallax (skip offscreen content-visibility sections, batch reads -> writes)
      const secBounds = new Map();
      const isSectionNear = (sec) => {
        if (!sec) return true;
        if (!secBounds.has(sec)) secBounds.set(sec, sec.getBoundingClientRect());
        const sr = secBounds.get(sec);
        return sr.bottom >= -120 && sr.top <= vh + 120;
      };
      const parallaxMeasurements = parallaxWindows
        .filter((item) => item.media && isSectionNear(item.sec))
        .map((item) => ({ media: item.media, rect: item.win.getBoundingClientRect() }));
      for (const { media, rect } of parallaxMeasurements) {
        if (rect.bottom < -80 || rect.top > vh + 80) continue;
        const ratio = Math.max(-1, Math.min(1, (rect.top + rect.height / 2 - vh / 2) / (vh / 2)));
        media.style.setProperty('--py', `${(ratio * -36).toFixed(1)}px`);
      }

      // 6. Scroll-velocity boost on Kinetic Marquee
      if (!marqueeAnim && marqueeTrack?.getAnimations && delta !== 0) {
        marqueeAnim = marqueeTrack.getAnimations()[0] || null;
      }
      if (marqueeAnim && delta !== 0) {
        const boost = Math.min(4.2, 1 + Math.abs(delta) / 24);
        marqueeAnim.playbackRate = boost;
        clearTimeout(velocityDecayTimer);
        velocityDecayTimer = window.setTimeout(() => {
          marqueeAnim.playbackRate = 1;
        }, 140);
      }
    }

    prevY = y;
  };

  const onScroll = () => {
    if (smoothScrollEnabled && (!inertiaRaf || Math.abs(window.scrollY - lastProgrammaticY) > 3)) {
      currentScrollY = window.scrollY;
      targetScrollY = window.scrollY;
      lastProgrammaticY = Math.round(window.scrollY);
    }
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(() => updateScrollChoreography(false));
    }
  };

  requestAnimationFrame(() => updateScrollChoreography(true));
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  // Defer background hero video: after load on desktop, on first interaction on mobile (<960px) so 4G LCP/SpeedIndex/TBT stay fast
  const heroVideo = document.querySelector('[data-hero-video]');
  if (heroVideo && !reducedMotion && !(navigator.connection && navigator.connection.saveData)) {
    let videoStarted = false;
    const startHeroVideo = () => {
      if (videoStarted) return;
      videoStarted = true;
      heroVideo.preload = 'auto';
      heroVideo.play().catch(() => {});
    };
    if (window.innerWidth >= 960) {
      if (document.readyState === 'complete') {
        setTimeout(startHeroVideo, 150);
      } else {
        window.addEventListener('load', () => setTimeout(startHeroVideo, 150), { once: true });
      }
    } else {
      for (const evt of ['scroll', 'touchstart', 'pointerdown']) {
        window.addEventListener(evt, startHeroVideo, { once: true, passive: true });
      }
    }
  }

  // Smooth inertial in-page anchor navigation (header, hero CTAs, footer, SVG country links)
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href') || '';
      if (href.length < 2) return;
      if (href === '#top') {
        e.preventDefault();
        smoothScrollTo(0);
        return;
      }
      const targetEl = document.querySelector(href);
      if (!targetEl) return;
      e.preventDefault();
      root.classList.add('js-anchor-nav');
      const offset = 76;
      const dest = window.scrollY + targetEl.getBoundingClientRect().top - offset;
      smoothScrollTo(dest);
    });
  });

  // Single-button Language Dropdown & Chat Hub (outside-click & Escape dismiss)
  document.addEventListener('click', (e) => {
    if (langDropdown && langDropdown.hasAttribute('open') && !langDropdown.contains(e.target)) {
      langDropdown.removeAttribute('open');
    }
    if (chatHub && chatHub.classList.contains('open') && !chatHub.contains(e.target)) {
      chatHub.classList.remove('open');
      if (chatToggle) {
        chatToggle.setAttribute('aria-expanded', 'false');
        chatToggle.setAttribute('aria-label', chatToggle.getAttribute('data-open-label') || 'Open chat');
      }
      if (chatToast) chatToast.setAttribute('hidden', '');
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (langDropdown && langDropdown.hasAttribute('open')) langDropdown.removeAttribute('open');
    if (chatHub && chatHub.classList.contains('open')) {
      chatHub.classList.remove('open');
      if (chatToggle) {
        chatToggle.setAttribute('aria-expanded', 'false');
        chatToggle.setAttribute('aria-label', chatToggle.getAttribute('data-open-label') || 'Open chat');
      }
      if (chatToast) chatToast.setAttribute('hidden', '');
    }
  });

  // Bottom-Right Floating Chat Hub (WhatsApp & Telegram Fly-Out)
  if (chatHub && chatToggle) {
    let toastTimer = 0;
    chatToggle.addEventListener('click', () => {
      const nextOpen = !chatHub.classList.contains('open');
      chatHub.classList.toggle('open', nextOpen);
      chatToggle.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
      chatToggle.setAttribute('aria-label',
        nextOpen
          ? chatToggle.getAttribute('data-close-label') || 'Close chat'
          : chatToggle.getAttribute('data-open-label') || 'Open chat'
      );
      if (!nextOpen && chatToast) chatToast.setAttribute('hidden', '');
    });

    chatHub.querySelectorAll('[data-chat-channel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!chatToast) return;
        chatToast.removeAttribute('hidden');
        clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => {
          chatToast.setAttribute('hidden', '');
        }, 4000);
      });
    });
  }

  // Hero Mouse Parallax (Damped Spring Cargo Video & Country Segments Console)
  if (!reducedMotion && heroStage) {
    heroStage.addEventListener('pointermove', (e) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      mouseXSpring.target = nx * -22;
      mouseYSpring.target = ny * -16;
      wakeSprings();
    });
    heroStage.addEventListener('pointerleave', () => {
      mouseXSpring.target = 0;
      mouseYSpring.target = 0;
      wakeSprings();
    });
  }

  // Interactive Country Cutouts Fan (Hero)
  const consoleEl = document.querySelector('[data-segments-console]');
  if (consoleEl) {
    const destNodes = [...consoleEl.querySelectorAll('[data-dest-node]')];
    const destLabels = [...consoleEl.querySelectorAll('[data-label-for]')];
    const originNodes = [...consoleEl.querySelectorAll('[data-origin-node]')];
    const arcs = [...consoleEl.querySelectorAll('[data-arc-to]')];
    const statusBox = consoleEl.querySelector('[data-network-status]');
    let autoIdx = 0;
    let userPaused = false;

    const highlightDest = (destEl) => {
      const id = destEl.getAttribute('data-dest-node');
      const origins = (destEl.getAttribute('data-dest-origins') || 'tr').split(',');
      destNodes.forEach((d) => {
        d.classList.remove('is-fan-lit');
        d.classList.toggle('is-lit', d === destEl);
      });
      destLabels.forEach((lbl) => {
        lbl.classList.toggle('is-lit', lbl.getAttribute('data-label-for') === id);
      });
      originNodes.forEach((o) =>
        o.classList.toggle('is-lit', origins.includes(o.getAttribute('data-origin-node') || ''))
      );
      arcs.forEach((a) => {
        const match =
          a.getAttribute('data-arc-to') === id &&
          origins.includes(a.getAttribute('data-arc-from') || '');
        a.classList.toggle('is-lit', match);
      });
      if (statusBox) statusBox.textContent = destEl.getAttribute('data-status-text') || '';
    };

    const highlightOrigin = (originCode, statusText) => {
      originNodes.forEach((o) =>
        o.classList.toggle('is-lit', o.getAttribute('data-origin-node') === originCode)
      );
      destNodes.forEach((d) => {
        const origins = (d.getAttribute('data-dest-origins') || '').split(',');
        const hit = origins.includes(originCode);
        d.classList.remove('is-lit');
        d.classList.toggle('is-fan-lit', hit);
      });
      destLabels.forEach((lbl) => lbl.classList.remove('is-lit'));
      arcs.forEach((a) => {
        a.classList.toggle('is-lit', a.getAttribute('data-arc-from') === originCode);
      });
      if (statusBox && statusText) statusBox.textContent = statusText;
    };

    destNodes.forEach((d, idx) => {
      const activate = () => {
        userPaused = true;
        autoIdx = idx;
        highlightDest(d);
      };
      d.addEventListener('pointerenter', activate);
      d.addEventListener('focus', activate);
      d.addEventListener('click', () => {
        const routeId = d.getAttribute('data-target-route');
        const card = routeId ? document.getElementById(`route-card-${routeId}`) : null;
        if (card) {
          card.classList.add('is-highlighted');
          setTimeout(() => card.classList.remove('is-highlighted'), 1800);
        }
      });
    });

    originNodes.forEach((o) => {
      const code = o.getAttribute('data-origin-node') || 'tr';
      const text = o.getAttribute('data-status-text') || '';
      const activate = () => {
        userPaused = true;
        highlightOrigin(code, text);
      };
      o.addEventListener('pointerenter', activate);
      o.addEventListener('focus', activate);
      o.addEventListener('click', activate);
      o.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          activate();
        }
      });
    });

    consoleEl.addEventListener('pointerleave', () => {
      userPaused = false;
    });

    const trOriginEl = originNodes.find((o) => o.getAttribute('data-origin-node') === 'tr');
    const cnOriginEl = originNodes.find((o) => o.getAttribute('data-origin-node') === 'cn');
    const cycleSteps = [
      () => trOriginEl && highlightOrigin('tr', trOriginEl.getAttribute('data-status-text') || ''),
      ...destNodes.map((d) => () => highlightDest(d)),
      ...(cnOriginEl
        ? [() => highlightOrigin('cn', cnOriginEl.getAttribute('data-status-text') || '')]
        : []),
    ];

    if (!reducedMotion && cycleSteps.length > 1) {
      window.setInterval(() => {
        if (userPaused) return;
        autoIdx = (autoIdx + 1) % cycleSteps.length;
        cycleSteps[autoIdx]();
      }, 2700);
    }
  }

  // Mobile Menu
  const menuBtn = document.querySelector('[data-menu-toggle]');
  if (menuBtn && mobileNav) {
    const closeMenu = () => {
      mobileNav.setAttribute('hidden', '');
      menuBtn.setAttribute('aria-expanded', 'false');
      updateScrollChoreography(false);
    };
    menuBtn.addEventListener('click', () => {
      if (langDropdown) langDropdown.removeAttribute('open');
      const open = menuBtn.getAttribute('aria-expanded') === 'true';
      if (open) closeMenu();
      else {
        mobileNav.removeAttribute('hidden');
        menuBtn.setAttribute('aria-expanded', 'true');
        updateScrollChoreography(false);
      }
    });
    mobileNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  }

  // Hero Live Rotator
  const rotator = document.querySelector('[data-rotator]');
  if (rotator && !reducedMotion) {
    const items = [...rotator.querySelectorAll('.hero-rotator-item')];
    if (items.length > 1) {
      let idx = 0;
      setInterval(() => {
        items[idx].classList.remove('is-active');
        idx = (idx + 1) % items.length;
        items[idx].classList.add('is-active');
      }, 2800);
    }
  }

  // Hovering or focusing any route card also syncs the left country segments stage
  stackCards.forEach((card) => {
    const syncMini = () => activateMiniCorridor(card.getAttribute('data-route-id'));
    card.addEventListener('pointerenter', syncMini);
    card.addEventListener('focusin', syncMini);
  });

  // Route Filters (recomputes sticky --stack-index with View Transitions FLIP)
  const filterBtns = [...document.querySelectorAll('[data-route-filter]')];
  if (filterBtns.length && stackCards.length) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.getAttribute('data-route-filter') || 'all';
        withViewTransition(() => {
          filterBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
          let visibleIdx = 0;
          stackCards.forEach((card) => {
            const match = filter === 'all' || card.getAttribute('data-route-origin') === filter;
            if (match) {
              card.removeAttribute('hidden');
              card.style.setProperty('--stack-index', String(visibleIdx));
              visibleIdx++;
            } else {
              card.setAttribute('hidden', '');
            }
          });
          updateScrollChoreography(false);
        });
      });
    });
  }

  // Expandable Route Scope Drawers + Preselect Corridor
  document.querySelectorAll('[data-route-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-route-toggle');
      const panel = id ? document.getElementById(id) : null;
      if (!panel) return;
      const nextOpen = panel.getAttribute('data-open') !== 'true';
      withViewTransition(() => {
        panel.setAttribute('data-open', nextOpen ? 'true' : 'false');
        btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
      });
    });
  });

  // Spotlight on Stack Cards & Magnetic CTAs
  if (!reducedMotion) {
    stackCards.forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${Math.round(e.clientX - rect.left)}px`);
        card.style.setProperty('--my', `${Math.round(e.clientY - rect.top)}px`);
      });
    });

    document.querySelectorAll('[data-magnetic]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const rect = el.getBoundingClientRect();
        const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
        const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.28;
        el.style.setProperty('--mag-x', `${dx.toFixed(1)}px`);
        el.style.setProperty('--mag-y', `${dy.toFixed(1)}px`);
      });
      el.addEventListener('pointerleave', () => {
        el.style.setProperty('--mag-x', '0px');
        el.style.setProperty('--mag-y', '0px');
      });
    });
  }

  // Scroll Reveals & Hero Metrics Count-Up
  if ('IntersectionObserver' in window && !reducedMotion) {
    const revealObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -32px 0px' }
    );
    document.querySelectorAll('[data-reveal]').forEach((el) => revealObs.observe(el));

    if (window.innerWidth >= 960) {
      const countObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            countObs.unobserve(el);
            const target = Number(el.getAttribute('data-count-target') || '0');
            const numSpan = el.querySelector('span');
            if (!numSpan || !target) return;
            const start = performance.now();
            const duration = 1100;
            const step = (now) => {
              const p = Math.min(1, (now - start) / duration);
              const eased = 1 - Math.pow(1 - p, 3);
              numSpan.textContent = String(Math.round(target * eased));
              if (p < 1) requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
          });
        },
        { threshold: 0.3 }
      );
      document.querySelectorAll('[data-count-target]').forEach((el) => countObs.observe(el));
    }
  }

  // Click-to-Load Istanbul Google Maps iframe
  const mapBtn = document.querySelector('[data-map-toggle]');
  const mapStage = document.querySelector('[data-map-stage]');
  const mapPreview = document.querySelector('[data-map-preview]');
  if (mapBtn && mapStage && mapPreview) {
    let loaded = false;
    mapBtn.addEventListener('click', () => {
      if (!loaded) {
        const lat = mapBtn.getAttribute('data-lat') || '41.006838';
        const lng = mapBtn.getAttribute('data-lng') || '28.947543';
        const title = mapBtn.getAttribute('data-map-title') || 'Bass Cargo Istanbul';
        const frame = document.createElement('iframe');
        frame.src = `https://maps.google.com/maps?q=${encodeURIComponent(`${lat},${lng}`)}&z=15&output=embed`;
        frame.title = title;
        frame.loading = 'lazy';
        frame.referrerPolicy = 'no-referrer-when-downgrade';
        mapStage.replaceChildren(frame);
        loaded = true;
      }
      const isVisible = !mapStage.hasAttribute('hidden');
      if (isVisible) {
        mapStage.setAttribute('hidden', '');
        mapPreview.removeAttribute('hidden');
        mapBtn.textContent = mapBtn.getAttribute('data-show-label') || 'Show map';
        mapBtn.setAttribute('aria-expanded', 'false');
      } else {
        mapStage.removeAttribute('hidden');
        mapPreview.setAttribute('hidden', '');
        mapBtn.textContent = mapBtn.getAttribute('data-hide-label') || 'Hide map';
        mapBtn.setAttribute('aria-expanded', 'true');
      }
    });
  }

  // Demo Notice Triggers
  document.querySelectorAll('[data-demo-trigger]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-demo-target');
      const box = targetId ? document.getElementById(targetId) : null;
      if (box) box.removeAttribute('hidden');
    });
  });
})();
