import gsap from 'gsap';
import { RESTAURANT_CONFIG } from '../config/restaurant.js';
import { createDishArtworkDataUrl, createGalleryArtworkDataUrl } from './proceduralMedia.js';

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isMobileViewport() {
  return window.innerWidth <= 900 || window.matchMedia('(pointer: coarse)').matches;
}

export function detectWebGLSupport() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

/**
 * Hydrate all placeholder text, dishes, gallery cards, hours and contact details
 * from `src/config/restaurant.js`.
 */
export function populateContent() {
  const cfg = RESTAURANT_CONFIG;

  document.title = `${cfg.name} — Contemporary Fine Dining Experience`;

  document.querySelectorAll('[data-brand-name]').forEach((el) => {
    el.textContent = cfg.name;
  });

  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el && value !== undefined) el.textContent = value;
  };

  setText('hero-eyebrow', cfg.hero.eyebrow);
  setText('hero-headline', cfg.hero.headline);
  setText('hero-subcopy', cfg.hero.subcopy);
  setText('hero-scroll-hint', cfg.hero.scrollHint);

  setText('intro-eyebrow', cfg.intro.eyebrow);
  setText('intro-headline', cfg.intro.headline);
  setText('intro-body', cfg.intro.body);

  setText('dishes-eyebrow', cfg.dishesSection.eyebrow);
  setText('dishes-title', cfg.dishesSection.title);
  setText('dishes-subtitle', cfg.dishesSection.subtitle);

  setText('philosophy-eyebrow', cfg.philosophy.eyebrow);
  setText('philosophy-headline', cfg.philosophy.headline);
  setText('philosophy-body', cfg.philosophy.body);

  setText('gallery-eyebrow', cfg.gallerySection.eyebrow);
  setText('gallery-title', cfg.gallerySection.title);
  setText('gallery-subtitle', cfg.gallerySection.subtitle);

  setText('cta-eyebrow', cfg.cta.eyebrow);
  setText('cta-headline', cfg.cta.headline);
  setText('cta-subcopy', cfg.cta.subcopy);
  const ctaBtnInner = document.querySelector('#cta-reserve-btn .magnetic-btn__inner');
  if (ctaBtnInner) ctaBtnInner.textContent = cfg.cta.buttonLabel;

  // Populate Philosophy Pillars
  const pillarsEl = document.getElementById('philosophy-pillars');
  if (pillarsEl) {
    pillarsEl.innerHTML = cfg.philosophy.pillars
      .map(
        (pillar) => `
        <div>
          <dt>${pillar.label}</dt>
          <dd>${pillar.value}</dd>
        </div>`
      )
      .join('');
  }

  // Populate 6 Signature Dishes
  const dishesTrack = document.getElementById('dishes-track');
  if (dishesTrack) {
    dishesTrack.innerHTML = cfg.dishes
      .map((dish, idx) => {
        const targetSrc = dish.image || createDishArtworkDataUrl(dish, idx);
        const altText = dish.alt || `${dish.name} — ${dish.course}`;
        return `
        <article class="dish-card" data-dish-index="${idx}" data-cursor="expand" data-cursor-text="TASTE">
          <div
            class="media-frame dish-card__media"
            data-webgl-media
            data-media-kind="dish"
            data-media-id="${dish.id}"
            data-media-src="${targetSrc}"
          >
            <img
              src="${targetSrc}"
              alt="${altText}"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div class="dish-card__body">
            <div class="dish-card__meta">
              <span class="eyebrow">${dish.course}</span>
              <span class="dish-card__num">${dish.index} / 06</span>
            </div>
            <h3 class="dish-card__name">${dish.name}</h3>
            <p class="dish-card__desc">${dish.description}</p>
            <p class="dish-card__notes">${dish.notes}</p>
          </div>
        </article>`;
      })
      .join('');
  }

  // Populate Ambience / Gallery Grid
  const galleryGrid = document.getElementById('gallery-grid');
  if (galleryGrid) {
    galleryGrid.innerHTML = cfg.gallery
      .map((item, idx) => {
        const targetSrc = item.image || createGalleryArtworkDataUrl(item, idx);
        const altText = item.alt || `${item.title} — ${item.caption}`;
        return `
        <figure class="gallery-card" data-gallery-index="${idx}" data-cursor="expand" data-cursor-text="VIEW">
          <div
            class="media-frame gallery-card__media"
            data-webgl-media
            data-media-kind="gallery"
            data-media-id="${item.id}"
            data-media-src="${targetSrc}"
          >
            <img
              src="${targetSrc}"
              alt="${altText}"
              loading="lazy"
              decoding="async"
            />
          </div>
          <figcaption class="gallery-card__info">
            <span class="gallery-card__title">${item.title}</span>
            <span class="gallery-card__caption">${item.caption}</span>
          </figcaption>
        </figure>`;
      })
      .join('');
  }

  // Contact & Footer
  setText('footer-tagline', cfg.tagline);
  setText('footer-address-1', cfg.contact.addressLine1);
  setText('footer-address-2', cfg.contact.addressLine2);
  document.querySelectorAll('[data-contact-address]').forEach((el) => {
    el.textContent = cfg.contact.addressLine1;
  });
  document.querySelectorAll('[data-contact-email]').forEach((el) => {
    el.textContent = cfg.contact.email;
  });

  const phoneEl = document.getElementById('footer-phone');
  if (phoneEl) {
    phoneEl.textContent = cfg.contact.phone;
    phoneEl.href = `tel:${cfg.contact.phone.replace(/[^+\d]/g, '')}`;
  }
  const emailEl = document.getElementById('footer-email');
  if (emailEl) {
    emailEl.textContent = cfg.contact.email;
    emailEl.href = `mailto:${cfg.contact.email}`;
  }

  const hoursEl = document.getElementById('footer-hours');
  if (hoursEl) {
    hoursEl.innerHTML = cfg.contact.hours
      .map((h) => `<li><strong>${h.days}</strong><span>${h.time}</span></li>`)
      .join('');
  }

  const socialsEl = document.getElementById('footer-socials');
  if (socialsEl) {
    socialsEl.innerHTML = cfg.contact.socials
      .map((s) => `<a href="${s.href}" data-cursor="expand" data-cursor-text="OPEN">${s.label}</a>`)
      .join('');
  }

  setText('footer-year', String(new Date().getFullYear()));
}

/**
 * Splits `[data-split="words"]` headlines into masked word spans for clean scroll reveals.
 */
export function splitHeadlineWords() {
  document.querySelectorAll('[data-split="words"]').forEach((el) => {
    const raw = el.textContent.trim();
    el.setAttribute('aria-label', raw);
    const words = raw.split(/\s+/);
    el.innerHTML = words
      .map(
        (word) =>
          `<span class="split-word-mask" aria-hidden="true"><span class="split-word">${word}</span></span>`
      )
      .join(' ');
  });
}

/**
 * Track image load completion for soft dark gradient loading placeholder.
 */
export function initLazyImages() {
  document.querySelectorAll('.media-frame img').forEach((img) => {
    const frame = img.closest('.media-frame');
    if (!frame) return;
    const markLoaded = () => frame.classList.add('is-img-loaded');
    if (img.complete && img.naturalWidth > 0) {
      markLoaded();
    } else {
      img.addEventListener('load', markLoaded, { once: true });
      img.addEventListener('error', markLoaded, { once: true });
    }
  });
}

/**
 * Magnetic attraction on buttons for fine pointers (respects reduced motion).
 */
export function initMagneticButtons() {
  if (prefersReducedMotion() || window.matchMedia('(pointer: coarse)').matches) return;

  document.querySelectorAll('.magnetic-btn').forEach((btn) => {
    const inner = btn.querySelector('.magnetic-btn__inner');
    const strength = 0.28;

    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;

      gsap.to(btn, { x: dx, y: dy, duration: 0.45, ease: 'power3.out' });
      if (inner) {
        gsap.to(inner, { x: dx * 0.45, y: dy * 0.45, duration: 0.45, ease: 'power3.out' });
      }
    });

    btn.addEventListener('mouseleave', () => {
      gsap.to(btn, { x: 0, y: 0, duration: 0.7, ease: 'expo.out' });
      if (inner) {
        gsap.to(inner, { x: 0, y: 0, duration: 0.7, ease: 'expo.out' });
      }
    });
  });
}

/**
 * Tactile 3D perspective tilt + specular glare sheen on dish cards (desktop fine pointer).
 */
export function initCardTilt() {
  if (prefersReducedMotion() || window.matchMedia('(pointer: coarse)').matches) return;

  document.querySelectorAll('.dish-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      const rotY = (nx - 0.5) * 9;
      const rotX = (0.5 - ny) * 9;

      card.style.setProperty('--sheen-x', `${(nx * 100).toFixed(1)}%`);
      card.style.setProperty('--sheen-y', `${(ny * 100).toFixed(1)}%`);

      gsap.to(card, {
        rotateX: rotX,
        rotateY: rotY,
        transformPerspective: 900,
        duration: 0.45,
        ease: 'power3.out',
      });
    });

    card.addEventListener('pointerleave', () => {
      gsap.to(card, {
        rotateX: 0,
        rotateY: 0,
        duration: 0.65,
        ease: 'expo.out',
      });
    });
  });
}
