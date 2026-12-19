import gsap from 'gsap';
import { CLINIC_CONFIG } from '../config/clinic.js';
import {
  createDoctorPlaceholderDataUrl,
  createTreatmentArtworkDataUrl,
} from './proceduralMedia.js';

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
        (canvas.getContext('webgl2') ||
          canvas.getContext('webgl') ||
          canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

/**
 * Hydrate all clinic copy, treatments, doctor placeholders, technology cards,
 * review placeholders, opening hours, Google Maps link & WhatsApp button.
 */
export function populateContent() {
  const cfg = CLINIC_CONFIG;

  document.title = `${cfg.name} — Dental Clinic in New Delhi`;

  document.querySelectorAll('[data-brand-name]').forEach((el) => {
    el.textContent = cfg.name;
  });

  const setText = (id, value) => {
    const el = document.getElementById(id);
    if (el && value !== undefined) el.textContent = value;
  };

  // Hero
  setText('hero-eyebrow', cfg.hero.eyebrow);
  setText('hero-coords', cfg.hero.locationBadge);
  setText('hero-headline', cfg.hero.headline);
  setText('hero-subcopy', cfg.hero.subcopy);
  setText('hero-scroll-hint', cfg.hero.scrollHint);

  // Treatments
  setText('treatments-eyebrow', cfg.treatmentsSection.eyebrow);
  setText('treatments-title', cfg.treatmentsSection.title);
  setText('treatments-subtitle', cfg.treatmentsSection.subtitle);

  const trackEl = document.getElementById('treatments-track');
  if (trackEl) {
    trackEl.innerHTML = cfg.treatments
      .map((item, idx) => {
        const src = createTreatmentArtworkDataUrl(item, idx);
        return `
        <article class="treatment-card" data-treatment-index="${idx}" data-cursor="expand" data-cursor-text="CARE">
          <div
            class="media-frame treatment-card__media"
            data-webgl-media
            data-media-kind="treatment"
            data-media-id="${item.id}"
            data-media-src="${src}"
          >
            <img
              src="${src}"
              alt="${item.name} — ${item.category}"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div class="treatment-card__body">
            <div class="treatment-card__meta">
              <span class="eyebrow">${item.category}</span>
              <span class="treatment-card__num">${item.index} / 05</span>
            </div>
            <h3 class="treatment-card__name">${item.name}</h3>
            <p class="treatment-card__desc">${item.description}</p>
            <p class="treatment-card__notes">${item.notes}</p>
          </div>
        </article>`;
      })
      .join('');
  }

  // Treatment select dropdown options inside booking form
  const treatmentSelect = document.getElementById('book-treatment');
  if (treatmentSelect) {
    treatmentSelect.innerHTML =
      cfg.treatments
        .map((t) => `<option value="${t.value}">${t.name}</option>`)
        .join('') + `<option value="General Check-up">General Check-up &amp; Consultation</option>`;
  }

  // Meet Dr. [Name]
  setText('doctor-eyebrow', cfg.doctor.eyebrow);
  setText('doctor-name', cfg.doctor.name);
  setText('doctor-qualifications', cfg.doctor.qualifications);
  setText('doctor-bio', cfg.doctor.bio);
  setText('doctor-approach-title', cfg.doctor.approachTitle);
  setText('doctor-approach-body', cfg.doctor.approachBody);

  const doctorImg = document.getElementById('doctor-portrait-img');
  if (doctorImg) {
    doctorImg.src = createDoctorPlaceholderDataUrl();
    doctorImg.alt = `${cfg.doctor.name} portrait placeholder`;
  }

  const highlightsEl = document.getElementById('doctor-highlights');
  if (highlightsEl) {
    highlightsEl.innerHTML = cfg.doctor.highlights
      .map(
        (item) => `
        <div>
          <dt>${item.label}</dt>
          <dd>${item.value}</dd>
        </div>`
      )
      .join('');
  }

  // Clinic Technology & Hygiene
  setText('tech-eyebrow', cfg.technologySection.eyebrow);
  setText('tech-title', cfg.technologySection.title);
  setText('tech-subtitle', cfg.technologySection.body);

  const techGrid = document.getElementById('tech-grid');
  if (techGrid) {
    techGrid.innerHTML = cfg.technologySection.items
      .map(
        (item) => `
        <article class="tech-card">
          <span class="eyebrow">${item.code}</span>
          <h3 class="tech-card__title">${item.title}</h3>
          <p class="tech-card__desc">${item.description}</p>
        </article>`
      )
      .join('');
  }

  // Patient Reviews (Placeholders)
  setText('reviews-eyebrow', cfg.reviewsSection.eyebrow);
  setText('reviews-title', cfg.reviewsSection.title);
  setText('reviews-subtitle', cfg.reviewsSection.subtitle);
  setText('reviews-disclaimer', cfg.reviewsSection.disclaimer);

  const reviewsGrid = document.getElementById('reviews-grid');
  if (reviewsGrid) {
    reviewsGrid.innerHTML = cfg.reviewsSection.items
      .map(
        (rev) => `
        <article class="review-card">
          <div>
            <span class="eyebrow">${rev.tag}</span>
            <p class="review-card__quote" style="margin-top: 1rem;">${rev.quote}</p>
          </div>
          <div class="review-card__author">
            <strong>${rev.author}</strong>
            <span>${rev.area}</span>
          </div>
        </article>`
      )
      .join('');
  }

  // Opening Hours & Location
  const hoursEl = document.getElementById('clinic-hours-list');
  if (hoursEl) {
    hoursEl.innerHTML = cfg.hours
      .map((h) => `<li><strong>${h.days}</strong><span>${h.time}</span></li>`)
      .join('');
  }

  setText('clinic-address-1', cfg.contact.addressLine1);
  setText('clinic-address-2', cfg.contact.addressLine2);

  document.querySelectorAll('[data-contact-address]').forEach((el) => {
    el.textContent = cfg.contact.addressLine1;
  });
  document.querySelectorAll('[data-contact-email]').forEach((el) => {
    el.textContent = cfg.contact.email;
  });

  const phoneEl = document.getElementById('clinic-phone-link');
  if (phoneEl) {
    phoneEl.textContent = cfg.contact.phone;
    phoneEl.href = `tel:${cfg.contact.phone.replace(/[^+\d]/g, '')}`;
  }

  const emailEl = document.getElementById('clinic-email-link');
  if (emailEl) {
    emailEl.textContent = cfg.contact.email;
    emailEl.href = `mailto:${cfg.contact.email}`;
  }

  const mapIframe = document.getElementById('clinic-google-map');
  if (mapIframe) {
    mapIframe.src = cfg.contact.googleMapsEmbedUrl;
  }

  const mapDirectLink = document.getElementById('clinic-map-direct');
  if (mapDirectLink) {
    mapDirectLink.href = cfg.contact.googleMapsDirectUrl;
  }

  // Booking Section
  setText('booking-eyebrow', cfg.booking.eyebrow);
  setText('booking-title', cfg.booking.headline);
  setText('booking-subcopy', cfg.booking.subcopy);

  // Floating WhatsApp Button
  const waBtn = document.getElementById('whatsapp-fab');
  if (waBtn) {
    const msg = encodeURIComponent(cfg.contact.whatsappMessage);
    waBtn.href = `https://wa.me/${cfg.contact.whatsappDigits}?text=${msg}`;
  }

  setText('footer-tagline', cfg.tagline);
  setText('footer-year', String(new Date().getFullYear()));
}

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

export function initMagneticButtons() {
  if (prefersReducedMotion() || window.matchMedia('(pointer: coarse)').matches) return;

  document.querySelectorAll('.magnetic-btn').forEach((btn) => {
    const inner = btn.querySelector('.magnetic-btn__inner');
    const strength = 0.24;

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

export function initCardTilt() {
  if (prefersReducedMotion() || window.matchMedia('(pointer: coarse)').matches) return;

  document.querySelectorAll('.treatment-card').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      gsap.to(card, {
        rotateY: nx * 5,
        rotateX: -ny * 4,
        duration: 0.45,
        ease: 'power3.out',
        transformPerspective: 900,
      });
    });

    card.addEventListener('mouseleave', () => {
      gsap.to(card, {
        rotateY: 0,
        rotateX: 0,
        duration: 0.6,
        ease: 'expo.out',
      });
    });
  });
}
