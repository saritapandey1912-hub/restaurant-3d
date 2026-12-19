import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { CLINIC_CONFIG } from '../config/clinic.js';
import { prefersReducedMotion } from '../utils/dom.js';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

export class ScrollChoreography {
  constructor(webglWorld, customCursor = null) {
    this.webglWorld = webglWorld;
    this.customCursor = customCursor;
    this.lenis = null;
    this.maxScroll = 1;

    this._elapsed = 0;
    this._debugEl = document.getElementById('debug-overlay');
    this._debugEnabled = new URLSearchParams(window.location.search).has('debug');
    this._fpsFrames = 0;
    this._fpsAccum = 0;
  }

  init() {
    const reduced = prefersReducedMotion();
    if (reduced) {
      document.documentElement.classList.add('reduced-motion');
    }

    // Native touch scrolling on mobile (`syncTouch: false`); smooth wheel on desktop
    this.lenis = new Lenis({
      duration: reduced ? 0.01 : 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: !reduced,
      syncTouch: false,
      touchMultiplier: 1.0,
    });

    this.lenis.on('scroll', ScrollTrigger.update);

    this._initHeroEntrance(reduced);
    this._initWordReveals(reduced);
    this._initTreatmentsHorizontalTrack();
    this._initChapterRail();
    this._cacheScrollBounds();

    this.webglWorld?.onLayoutResize(() => {
      ScrollTrigger.refresh();
      this._cacheScrollBounds();
    });

    window.addEventListener('load', () => {
      ScrollTrigger.refresh();
      this._cacheScrollBounds();
    });
    document.fonts?.ready?.then(() => {
      ScrollTrigger.refresh();
      this._cacheScrollBounds();
    });

    if (this._debugEnabled && this._debugEl) {
      this._debugEl.hidden = false;
      this._debugEl.textContent = 'FPS -- | --.- ms';
    }

    // SINGLE RENDER LOOP: Lenis -> Scroll -> Cursor -> WebGL (desktop)
    gsap.ticker.lagSmoothing(0);
    gsap.ticker.add((time, deltaMs) => {
      const dt = Math.min(deltaMs * 0.001, 0.05);
      this._elapsed += dt;

      this.lenis.raf(time * 1000);

      const scrollY = this.lenis.scroll;
      const scrollVelocity = this.lenis.velocity || 0;
      const scrollProgress = Math.min(Math.max(scrollY / this.maxScroll, 0), 1);

      this.customCursor?.update();

      this.webglWorld?.tick(this._elapsed, dt, {
        scrollY,
        scrollProgress,
        scrollVelocity,
      });

      if (this._debugEnabled && this._debugEl) {
        this._fpsFrames++;
        this._fpsAccum += deltaMs;
        if (this._fpsAccum >= 250) {
          const fps = Math.round((this._fpsFrames * 1000) / this._fpsAccum);
          const avgMs = (this._fpsAccum / this._fpsFrames).toFixed(1);
          this._debugEl.textContent = `FPS ${fps} | ${avgMs} ms`;
          this._fpsFrames = 0;
          this._fpsAccum = 0;
        }
      }
    });
  }

  _cacheScrollBounds() {
    this.maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
  }

  scrollToSection(targetSelector) {
    const el = document.querySelector(targetSelector);
    if (!el) return;
    if (this.lenis) {
      this.lenis.scrollTo(el, { duration: prefersReducedMotion() ? 0 : 1.05 });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  _initHeroEntrance(reduced) {
    const targets = ['#hero-eyebrow', '#hero-headline', '#hero-subcopy', '.hero__cta-row', '.hero__bottom'];
    if (reduced) {
      gsap.set(targets, { opacity: 1, y: 0 });
      return;
    }

    gsap.from(targets, {
      y: 32,
      opacity: 0,
      duration: 1.05,
      stagger: 0.08,
      ease: 'expo.out',
      clearProps: 'transform',
    });
  }

  _initWordReveals(reduced) {
    document.querySelectorAll('[data-split="words"]').forEach((headline) => {
      const words = headline.querySelectorAll('.split-word');
      if (!words.length) return;

      if (reduced) {
        gsap.set(words, { yPercent: 0, opacity: 1 });
        return;
      }

      gsap.from(words, {
        yPercent: 112,
        opacity: 0,
        duration: 0.85,
        stagger: 0.04,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: headline,
          start: 'top 86%',
          once: true,
        },
      });
    });
  }

  _initTreatmentsHorizontalTrack() {
    const section = document.getElementById('treatments');
    const pinWrap = document.getElementById('treatments-pin');
    const track = document.getElementById('treatments-track');
    const progressFill = document.getElementById('treatments-progress-fill');
    const activeLabel = document.getElementById('treatment-active-label');

    if (!section || !pinWrap || !track) return;

    const mm = gsap.matchMedia();

    mm.add('(min-width: 901px)', () => {
      const computeDist = () => Math.max(track.scrollWidth - window.innerWidth + 80, 0);

      const tween = gsap.to(track, {
        x: () => -computeDist(),
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          pin: pinWrap,
          scrub: true,
          start: 'top top',
          end: () => `+=${computeDist()}`,
          invalidateOnRefresh: true,
          onRefresh: () => this._cacheScrollBounds(),
          onUpdate: (self) => {
            const p = self.progress;
            if (progressFill) {
              progressFill.style.transform = `scaleX(${Math.max(0.18, p)})`;
            }
            const items = CLINIC_CONFIG.treatments;
            const activeIdx = Math.min(items.length - 1, Math.floor(p * items.length));
            if (activeLabel) {
              const t = items[activeIdx];
              activeLabel.textContent = `${t.index} / 05 · ${t.name.toUpperCase()}`;
            }
            track.querySelectorAll('.treatment-card').forEach((card, idx) => {
              card.classList.toggle('is-focused', idx === activeIdx);
            });
          },
        },
      });

      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
        gsap.set(track, { clearProps: 'x' });
      };
    });
  }

  _initChapterRail() {
    const links = Array.from(document.querySelectorAll('[data-chapter-link]'));
    if (!links.length) return;

    const setActive = (activeLink) => {
      links.forEach((l) => l.classList.toggle('is-active', l === activeLink));
    };

    links.forEach((link) => {
      const targetSel = link.dataset.chapterLink;
      link.addEventListener('click', (e) => {
        e.preventDefault();
        this.scrollToSection(targetSel);
      });

      const targetEl = document.querySelector(targetSel);
      if (!targetEl) return;

      ScrollTrigger.create({
        trigger: targetEl,
        start: 'top center',
        end: 'bottom center',
        onEnter: () => setActive(link),
        onEnterBack: () => setActive(link),
      });
    });
  }
}
