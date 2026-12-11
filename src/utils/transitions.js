import gsap from 'gsap';
import { RESTAURANT_CONFIG } from '../config/restaurant.js';
import { prefersReducedMotion } from './dom.js';
import { ProceduralReelPlayer } from './proceduralMedia.js';
import { TransitionWipeGL } from '../webgl/TransitionWipeGL.js';

let wipeGL = null;
function getWipeGL() {
  if (!wipeGL) {
    const canvas = document.getElementById('transition-overlay');
    if (canvas) {
      wipeGL = new TransitionWipeGL(canvas);
      window.addEventListener('resize', () => wipeGL?.resize());
    }
  }
  return wipeGL;
}

/**
 * Fullscreen Fluid Sauce-Pour / Smoke-Sweep Shader Wipe Transition
 */
export function runPageWipe(label, onMidpoint) {
  const wipe = document.getElementById('page-wipe');
  const panel = wipe?.querySelector('.page-wipe__panel');
  const textEl = document.getElementById('page-wipe-label');

  if (!wipe || !panel || prefersReducedMotion()) {
    onMidpoint?.();
    return;
  }

  if (textEl) textEl.textContent = label || RESTAURANT_CONFIG.name;

  const glWipe = getWipeGL();
  const useGL = Boolean(glWipe && glWipe.isReady());
  const state = { progress: 0, dir: 1, t: 0 };

  if (useGL) {
    panel.style.display = 'none';
  } else {
    panel.style.display = '';
  }

  const tl = gsap.timeline({
    onStart: () => {
      wipe.style.visibility = 'visible';
    },
    onUpdate: () => {
      if (useGL) {
        state.t += 0.02;
        glWipe.render(state.progress, state.dir, state.t);
      }
    },
    onComplete: () => {
      wipe.style.visibility = 'hidden';
    },
  });

  if (useGL) {
    tl.set(textEl, { opacity: 0, y: 12 })
      .to(state, { progress: 1, duration: 0.48, ease: 'expo.inOut' })
      .to(textEl, { opacity: 1, y: 0, duration: 0.25, ease: 'power3.out' }, '-=0.18')
      .add(() => {
        onMidpoint?.();
        state.dir = -1;
      })
      .to(textEl, { opacity: 0, y: -12, duration: 0.22, ease: 'power3.in' }, '+=0.08')
      .to(state, { progress: 0, duration: 0.52, ease: 'expo.inOut' }, '-=0.05');
  } else {
    tl.set(panel, { transformOrigin: 'bottom center', scaleY: 0 })
      .set(textEl, { opacity: 0, y: 12 })
      .to(panel, { scaleY: 1, duration: 0.45, ease: 'expo.inOut' })
      .to(textEl, { opacity: 1, y: 0, duration: 0.25, ease: 'power3.out' }, '-=0.18')
      .add(() => {
        onMidpoint?.();
      })
      .to(textEl, { opacity: 0, y: -12, duration: 0.22, ease: 'power3.in' }, '+=0.08')
      .set(panel, { transformOrigin: 'top center' })
      .to(panel, { scaleY: 0, duration: 0.5, ease: 'expo.inOut' }, '-=0.05');
  }
}

/**
 * Fullscreen Menu Overlay with Staggered Link Reveals
 */
export function initMenuOverlay({ scrollToSection, openReserveModal }) {
  const overlay = document.getElementById('menu-overlay');
  const backdrop = overlay?.querySelector('.menu-overlay__backdrop');
  const toggleBtn = document.getElementById('menu-toggle-btn');
  const closeBtn = document.getElementById('menu-close-btn');
  const linkEls = overlay ? Array.from(overlay.querySelectorAll('#menu-links a')) : [];
  const footerEl = overlay?.querySelector('.menu-overlay__footer');

  if (!overlay || !toggleBtn) return;

  let isOpen = false;

  const openMenu = () => {
    if (isOpen) return;
    isOpen = true;
    document.documentElement.classList.add('menu-open');
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    toggleBtn.setAttribute('aria-expanded', 'true');

    if (prefersReducedMotion()) {
      gsap.set(backdrop, { opacity: 1 });
      gsap.set(linkEls, { yPercent: 0, opacity: 1 });
      if (footerEl) gsap.set(footerEl, { opacity: 1, y: 0 });
      return;
    }

    gsap.killTweensOf([backdrop, ...linkEls, footerEl]);
    gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: 'power3.out' });
    gsap.fromTo(
      linkEls,
      { yPercent: 110, opacity: 0 },
      {
        yPercent: 0,
        opacity: 1,
        duration: 0.72,
        stagger: 0.055,
        ease: 'expo.out',
        delay: 0.08,
      }
    );
    if (footerEl) {
      gsap.fromTo(
        footerEl,
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.55, delay: 0.35, ease: 'power3.out' }
      );
    }
  };

  const closeMenu = (immediate = false) => {
    if (!isOpen) return;
    isOpen = false;
    toggleBtn.setAttribute('aria-expanded', 'false');

    const finish = () => {
      overlay.classList.remove('is-open');
      overlay.setAttribute('aria-hidden', 'true');
      document.documentElement.classList.remove('menu-open');
    };

    if (immediate || prefersReducedMotion()) {
      finish();
      return;
    }

    gsap.to(linkEls, {
      yPercent: -60,
      opacity: 0,
      duration: 0.3,
      stagger: 0.02,
      ease: 'power3.in',
    });
    gsap.to(backdrop, {
      opacity: 0,
      duration: 0.38,
      delay: 0.12,
      ease: 'power3.inOut',
      onComplete: finish,
    });
  };

  toggleBtn.addEventListener('click', () => (isOpen ? closeMenu() : openMenu()));
  closeBtn?.addEventListener('click', () => closeMenu());

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) closeMenu();
  });

  // Handle all `[data-nav-target]` clicks (header logo, menu links, back-to-top)
  document.querySelectorAll('[data-nav-target]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const target = el.dataset.navTarget;
      const title = el.dataset.navTitle || RESTAURANT_CONFIG.name;
      const shouldOpenReserve = el.hasAttribute('data-open-reserve-after');

      closeMenu(true);
      runPageWipe(title, () => {
        scrollToSection(target);
        if (shouldOpenReserve) {
          setTimeout(() => openReserveModal(), 360);
        }
      });
    });
  });
}

/**
 * Play Reel Modal (Real MP4 video or 60fps procedural culinary film)
 */
export function initReelModal() {
  const modal = document.getElementById('reel-modal');
  const openBtn = document.getElementById('play-reel-btn');
  const videoEl = document.getElementById('reel-video');
  const canvasEl = document.getElementById('reel-fallback-canvas');

  if (!modal || !openBtn) return;

  const proceduralPlayer = canvasEl ? new ProceduralReelPlayer(canvasEl) : null;

  const openModal = () => {
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('modal-open');

    const videoUrl = RESTAURANT_CONFIG.hero.reelVideoUrl;
    if (videoUrl && videoEl) {
      videoEl.hidden = false;
      if (canvasEl) canvasEl.hidden = true;
      if (videoEl.src !== videoUrl) videoEl.src = videoUrl;
      videoEl.play().catch(() => {});
    } else if (proceduralPlayer) {
      if (videoEl) videoEl.hidden = true;
      if (canvasEl) canvasEl.hidden = false;
      proceduralPlayer.start();
    }
  };

  const closeModal = () => {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('modal-open');
    if (videoEl) {
      videoEl.pause();
    }
    proceduralPlayer?.stop();
  };

  openBtn.addEventListener('click', openModal);
  modal.querySelectorAll('[data-close-reel]').forEach((el) => {
    el.addEventListener('click', closeModal);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
  });
}

/**
 * Reservation Drawer Modal & Newsletter Form
 */
export function initReserveAndNewsletter() {
  const modal = document.getElementById('reserve-modal');
  const form = document.getElementById('reserve-form');
  const statusEl = document.getElementById('reserve-status');
  const dateInput = document.getElementById('res-date');

  if (dateInput && !dateInput.value) {
    const tomorrow = new Date(Date.now() + 86400000);
    dateInput.value = tomorrow.toISOString().split('T')[0];
  }

  const openModal = () => {
    if (!modal) return;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('modal-open');
  };

  const closeModal = () => {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('modal-open');
  };

  document.querySelectorAll('[data-open-reserve]').forEach((btn) => {
    btn.addEventListener('click', () => openModal());
  });

  modal?.querySelectorAll('[data-close-reserve]').forEach((el) => {
    el.addEventListener('click', closeModal);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal?.classList.contains('is-open')) closeModal();
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const guestName = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    if (!guestName || !email.includes('@')) {
      if (statusEl) statusEl.textContent = 'Please enter your name and a valid email address.';
      return;
    }
    if (statusEl) {
      statusEl.textContent = `Placeholder request logged for ${guestName} (${data.get('guests')} guests on ${data.get('date')} at ${data.get('seating')}). Connect your booking API in src/utils/transitions.js.`;
    }
  });

  // Footer newsletter
  const newsForm = document.getElementById('newsletter-form');
  const newsStatus = document.getElementById('newsletter-status');
  newsForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const emailInput = document.getElementById('newsletter-email');
    const val = emailInput?.value.trim() || '';
    if (!val.includes('@')) {
      if (newsStatus) newsStatus.textContent = 'Please enter a valid email address.';
      return;
    }
    if (newsStatus) {
      newsStatus.textContent = `Subscribed ${val} to seasonal tasting dispatches (demo).`;
    }
    newsForm.reset();
  });

  return { openReserveModal: openModal };
}
