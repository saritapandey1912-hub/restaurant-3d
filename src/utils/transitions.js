import gsap from 'gsap';
import { CLINIC_CONFIG } from '../config/clinic.js';
import { prefersReducedMotion } from './dom.js';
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
 * Fullscreen Aqua / Navy Wave Wipe Transition
 */
export function runPageWipe(label, onMidpoint) {
  const wipe = document.getElementById('page-wipe');
  const panel = wipe?.querySelector('.page-wipe__panel');
  const textEl = document.getElementById('page-wipe-label');

  if (!wipe || !panel || prefersReducedMotion()) {
    onMidpoint?.();
    return;
  }

  if (textEl) textEl.textContent = label || CLINIC_CONFIG.name;

  const glWipe = getWipeGL();
  const useGL = Boolean(glWipe && glWipe.isReady());
  const state = { progress: 0, dir: 1, t: 0 };

  panel.style.display = useGL ? 'none' : '';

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
      .to(state, { progress: 1, duration: 0.44, ease: 'expo.inOut' })
      .to(textEl, { opacity: 1, y: 0, duration: 0.22, ease: 'power3.out' }, '-=0.16')
      .add(() => {
        onMidpoint?.();
        state.dir = -1;
      })
      .to(textEl, { opacity: 0, y: -12, duration: 0.2, ease: 'power3.in' }, '+=0.06')
      .to(state, { progress: 0, duration: 0.48, ease: 'expo.inOut' }, '-=0.05');
  } else {
    tl.set(panel, { transformOrigin: 'bottom center', scaleY: 0 })
      .set(textEl, { opacity: 0, y: 12 })
      .to(panel, { scaleY: 1, duration: 0.42, ease: 'expo.inOut' })
      .to(textEl, { opacity: 1, y: 0, duration: 0.22, ease: 'power3.out' }, '-=0.16')
      .add(() => {
        onMidpoint?.();
      })
      .to(textEl, { opacity: 0, y: -12, duration: 0.2, ease: 'power3.in' }, '+=0.06')
      .set(panel, { transformOrigin: 'top center' })
      .to(panel, { scaleY: 0, duration: 0.46, ease: 'expo.inOut' }, '-=0.05');
  }
}

/**
 * Fullscreen Menu Overlay & Navigation
 */
export function initMenuOverlay({ scrollToSection }) {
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
        stagger: 0.05,
        ease: 'expo.out',
        delay: 0.08,
      }
    );
    if (footerEl) {
      gsap.fromTo(
        footerEl,
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.5, delay: 0.3, ease: 'power3.out' }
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
      duration: 0.28,
      stagger: 0.02,
      ease: 'power3.in',
    });
    gsap.to(backdrop, {
      opacity: 0,
      duration: 0.36,
      delay: 0.1,
      ease: 'power3.inOut',
      onComplete: finish,
    });
  };

  toggleBtn.addEventListener('click', () => (isOpen ? closeMenu() : openMenu()));
  closeBtn?.addEventListener('click', () => closeMenu());

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) closeMenu();
  });

  document.querySelectorAll('[data-nav-target]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      const target = el.dataset.navTarget;
      const title = el.dataset.navTitle || CLINIC_CONFIG.name;
      const wasMenuOpen = isOpen;

      closeMenu(true);
      if (wasMenuOpen) {
        runPageWipe(title, () => {
          scrollToSection(target);
        });
      } else {
        scrollToSection(target);
      }
    });
  });
}

/**
 * Netlify Forms Progressive Appointment Submission
 */
export function initAppointmentForm() {
  const form = document.getElementById('appointment-form');
  const statusEl = document.getElementById('booking-status');
  const submitBtn = document.getElementById('booking-submit-btn');

  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(form);
    const patientName = String(formData.get('name') || '').trim();
    const phone = String(formData.get('phone') || '').trim();

    if (!patientName || phone.replace(/[^\d]/g, '').length < 8) {
      if (statusEl) {
        statusEl.textContent = 'Please enter your name and a valid phone number.';
      }
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    if (statusEl) statusEl.textContent = 'Sending appointment request...';

    try {
      const encoded = new URLSearchParams(formData).toString();
      const response = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: encoded,
      });

      if (response.ok) {
        if (statusEl) {
          statusEl.textContent = `Thank you, ${patientName}. Your request for ${formData.get('treatment')} (${formData.get('preferred-time')}) has been submitted.`;
        }
        form.reset();
      } else {
        // Expected when previewed on non-Netlify static hosts (e.g. GitHub Pages / Vite dev)
        if (statusEl) {
          statusEl.textContent = `Appointment details validated for ${patientName} (${formData.get('treatment')}). Deploy this site to Netlify to receive live Netlify Forms submissions.`;
        }
      }
    } catch {
      if (statusEl) {
        statusEl.textContent =
          'Unable to reach form endpoint right now. Please reach us directly via WhatsApp or phone.';
      }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}
