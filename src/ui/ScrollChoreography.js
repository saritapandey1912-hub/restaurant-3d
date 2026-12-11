import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { RESTAURANT_CONFIG } from '../config/restaurant.js';
import { prefersReducedMotion } from '../utils/dom.js';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

export class ScrollChoreography {
  constructor(webglWorld, customCursor = null) {
    this.webglWorld = webglWorld;
    this.customCursor = customCursor;
    this.lenis = null;

    this.trackOffsetX = 0;
    this.dishScrollDist = 0;
    this.pinMeta = { enabled: false, start: 0, end: 0 };
    this.zeroGMeta = { start: 0, end: 1 };
    this.alchemyProgress = 0;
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
      duration: reduced ? 0.01 : 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: !reduced,
      syncTouch: false,
      touchMultiplier: 1.0,
    });

    this.lenis.on('scroll', ScrollTrigger.update);

    // Initialize GSAP scroll animations & pins BEFORE caching layout
    this._initHeroEntrance(reduced);
    this._initWordReveals(reduced);
    this._initDishesHorizontalTrack(reduced);
    this._initAlchemyPin();
    this._initZeroGravityPin(reduced);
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

    // SINGLE RENDER LOOP: Lenis -> Scroll -> Cursor -> WebGL
    gsap.ticker.lagSmoothing(0);
    gsap.ticker.add((time, deltaMs) => {
      const dt = Math.min(deltaMs * 0.001, 0.05);
      this._elapsed += dt;

      // 1. Advance Lenis smooth scroll
      this.lenis.raf(time * 1000);

      // 2. Read animated scroll ONCE per frame
      const scrollY = this.lenis.scroll;
      const scrollVelocity = this.lenis.velocity || 0;
      const scrollProgress = Math.min(Math.max(scrollY / this.maxScroll, 0), 1);

      const zgSpan = Math.max(this.zeroGMeta.end - this.zeroGMeta.start, 1);
      const zeroGProgress = Math.min(
        Math.max((scrollY - this.zeroGMeta.start) / zgSpan, 0),
        1
      );

      // 3. Update cursor
      this.customCursor?.update();

      // 4. Update & render WebGL world inside single loop
      this.webglWorld?.tick(this._elapsed, dt, {
        scrollY,
        scrollProgress,
        scrollVelocity,
        alchemyProgress: this.alchemyProgress,
        zeroGProgress,
      });

      // 5. Debug FPS overlay (?debug)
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

    const zgSection = document.getElementById('zero-gravity');
    if (zgSection) {
      const start = zgSection.offsetTop;
      const end = start + Math.max(zgSection.offsetHeight - window.innerHeight, 1);
      this.zeroGMeta = { start, end };
    }
  }

  scrollToSection(targetSelector) {
    const el = document.querySelector(targetSelector);
    if (!el) return;
    if (this.lenis) {
      this.lenis.scrollTo(el, { duration: prefersReducedMotion() ? 0 : 1.1 });
    } else {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  _initHeroEntrance(reduced) {
    const targets = ['#hero-eyebrow', '#hero-headline', '#hero-subcopy', '.hero__bottom'];
    if (reduced) {
      gsap.set(targets, { opacity: 1, y: 0 });
      return;
    }

    gsap.from(targets, {
      y: 36,
      opacity: 0,
      duration: 1.15,
      stagger: 0.1,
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
        yPercent: 115,
        opacity: 0,
        duration: 0.9,
        stagger: 0.045,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: headline,
          start: 'top 84%',
          once: true,
        },
      });
    });
  }

  _initDishesHorizontalTrack(reduced) {
    const section = document.getElementById('dishes');
    const pinWrap = document.getElementById('dishes-pin');
    const track = document.getElementById('dishes-track');
    const progressFill = document.getElementById('dishes-progress-fill');
    const activeLabel = document.getElementById('dish-active-label');

    if (!section || !pinWrap || !track) return;

    const mm = gsap.matchMedia();

    mm.add('(min-width: 901px)', () => {
      const computeDist = () => {
        this.dishScrollDist = Math.max(track.scrollWidth - window.innerWidth + 80, 0);
        return this.dishScrollDist;
      };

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
          onRefresh: (self) => {
            this.pinMeta = { enabled: true, start: self.start, end: self.end };
            this.trackOffsetX = -this.dishScrollDist * self.progress;
            this._cacheScrollBounds();
          },
          onUpdate: (self) => {
            const p = self.progress;
            this.trackOffsetX = -this.dishScrollDist * p;

            if (progressFill) {
              progressFill.style.transform = `scaleX(${Math.max(0.12, p)})`;
            }
            const dishes = RESTAURANT_CONFIG.dishes;
            const activeIdx = Math.min(dishes.length - 1, Math.floor(p * dishes.length));
            if (activeLabel) {
              const d = dishes[activeIdx];
              activeLabel.textContent = `${d.index} / 06 · ${d.course}`;
            }
            track.querySelectorAll('.dish-card').forEach((card, idx) => {
              card.classList.toggle('is-focused', idx === activeIdx);
            });
          },
        },
      });

      return () => {
        tween.scrollTrigger?.kill();
        tween.kill();
        this.pinMeta = { enabled: false, start: 0, end: 0 };
        this.trackOffsetX = 0;
        gsap.set(track, { clearProps: 'x' });
      };
    });
  }

  _initChapterRail() {
    const links = Array.from(document.querySelectorAll('[data-chapter-link]'));
    if (!links.length) return;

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

    function setActive(activeLink) {
      links.forEach((l) => l.classList.toggle('is-active', l === activeLink));
    }
  }

  _initAlchemyPin() {
    const section = document.getElementById('hearth-alchemy');
    const pinWrap = document.getElementById('alchemy-pin');
    const counterEl = document.getElementById('alchemy-counter');
    const fillEl = document.getElementById('alchemy-progress-fill');
    const chapters = Array.from(document.querySelectorAll('[data-alchemy-chapter]'));
    if (!section || !pinWrap) return;

    ScrollTrigger.create({
      trigger: section,
      pin: pinWrap,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        this.alchemyProgress = p;
        const activeIdx = Math.min(2, Math.floor(p * 3));

        if (counterEl) {
          counterEl.textContent = `0${activeIdx + 1} / 03`;
        }
        if (fillEl) {
          fillEl.style.transform = `scaleX(${Math.max(0.08, p)})`;
        }
        for (let i = 0; i < chapters.length; i++) {
          chapters[i].classList.toggle('is-active', i === activeIdx);
          chapters[i].classList.toggle('is-past', i < activeIdx);
        }
      },
    });
  }

  _initZeroGravityPin(reduced) {
    const section = document.getElementById('zero-gravity');
    const pinWrap = document.getElementById('zero-g-pin');
    const fallbackImg = document.getElementById('zero-g-fallback-img');
    if (!section || !pinWrap) return;

    ScrollTrigger.create({
      trigger: section,
      pin: pinWrap,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        // Subtle CSS parallax on static fallback when WebGL is disabled or reduced-motion
        if (fallbackImg && (reduced || document.documentElement.classList.contains('webgl-fallback'))) {
          fallbackImg.style.transform = `scale(1.06) translate3d(0, ${(self.progress - 0.5) * -40}px, 0)`;
        }
      },
    });
  }
}
