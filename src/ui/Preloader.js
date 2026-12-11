import gsap from 'gsap';
import { prefersReducedMotion } from '../utils/dom.js';

export class Preloader {
  constructor() {
    this.el = document.getElementById('preloader');
    this.counterEl = document.getElementById('preloader-counter');
    this.ringEl = document.querySelector('.preloader__ring');
    this.progress = { value: 0 };
    this.circumference = 226.2;
  }

  /**
   * Animates from 0 to 100% smoothly while resolving once scene init finishes.
   */
  run(readyPromise) {
    return new Promise((resolve) => {
      if (!this.el) {
        document.documentElement.classList.remove('is-loading');
        resolve();
        return;
      }

      const duration = prefersReducedMotion() ? 0.25 : 1.55;
      let assetsReady = false;
      readyPromise.finally(() => {
        assetsReady = true;
      });

      gsap.to(this.progress, {
        value: 100,
        duration,
        ease: 'power3.out',
        onUpdate: () => {
          const pct = Math.round(this.progress.value);
          if (this.counterEl) {
            this.counterEl.textContent = `${String(pct).padStart(3, '0')}%`;
          }
          if (this.ringEl) {
            this.ringEl.style.strokeDashoffset = String(
              this.circumference * (1 - this.progress.value / 100)
            );
          }
        },
        onComplete: () => {
          const finish = () => {
            gsap.to(this.el, {
              yPercent: -100,
              duration: prefersReducedMotion() ? 0.15 : 0.9,
              ease: 'expo.inOut',
              onComplete: () => {
                this.el.style.display = 'none';
                document.documentElement.classList.remove('is-loading');
                resolve();
              },
            });
          };

          if (assetsReady) finish();
          else readyPromise.finally(finish);
        },
      });
    });
  }
}
