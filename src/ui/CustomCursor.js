import { prefersReducedMotion } from '../utils/dom.js';

/**
 * Fluid Sauce / Oil Blob Cursor (Driven by Single Main Loop)
 */
export class CustomCursor {
  constructor() {
    this.root = document.getElementById('custom-cursor');
    this.dot = this.root?.querySelector('.cursor__dot');
    this.ring = this.root?.querySelector('.cursor__ring');
    this.textEl = this.root?.querySelector('.cursor__text');
    this.trailDots = Array.from(this.root?.querySelectorAll('.cursor__trail-dot') || []);

    this.enabled =
      Boolean(this.root) &&
      window.matchMedia('(pointer: fine)').matches &&
      !prefersReducedMotion();

    if (!this.enabled) return;

    document.documentElement.classList.add('has-custom-cursor');

    this.target = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };
    this.dotPos = { ...this.target };
    this.ringPos = { ...this.target };
    this.trailPositions = this.trailDots.map(() => ({ ...this.target }));
    this.isExpanded = false;

    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener(
      'pointermove',
      (e) => {
        this.target.x = e.clientX;
        this.target.y = e.clientY;
      },
      { passive: true }
    );

    document.addEventListener('mouseover', (e) => {
      const target = e.target.closest('a, button, [data-cursor="expand"]');
      if (!target) return;
      this.isExpanded = true;
      this.root.classList.add('is-expanded');
      if (this.textEl) {
        this.textEl.textContent = target.dataset.cursorText || '';
      }
    });

    document.addEventListener('mouseout', (e) => {
      const target = e.target.closest('a, button, [data-cursor="expand"]');
      if (!target) return;
      const related = e.relatedTarget?.closest?.('a, button, [data-cursor="expand"]');
      if (related === target) return;
      this.isExpanded = false;
      this.root.classList.remove('is-expanded');
      if (this.textEl) this.textEl.textContent = '';
    });
  }

  update() {
    if (!this.enabled) return;

    this.dotPos.x += (this.target.x - this.dotPos.x) * 0.44;
    this.dotPos.y += (this.target.y - this.dotPos.y) * 0.44;

    const prevX = this.ringPos.x;
    const prevY = this.ringPos.y;
    this.ringPos.x += (this.target.x - this.ringPos.x) * 0.16;
    this.ringPos.y += (this.target.y - this.ringPos.y) * 0.16;

    const vx = this.ringPos.x - prevX;
    const vy = this.ringPos.y - prevY;
    const speed = Math.hypot(vx, vy);
    const angle = Math.atan2(vy, vx) * (180 / Math.PI);
    const squeeze = this.isExpanded ? 0 : Math.min(speed * 0.028, 0.42);
    const scaleX = 1 + squeeze;
    const scaleY = 1 - squeeze * 0.45;

    if (this.dot) {
      this.dot.style.transform = `translate3d(${this.dotPos.x}px, ${this.dotPos.y}px, 0)`;
    }
    if (this.ring) {
      this.ring.style.transform = `translate3d(${this.ringPos.x}px, ${this.ringPos.y}px, 0) rotate(${angle}deg) scale(${scaleX}, ${scaleY})`;
    }

    let leader = this.ringPos;
    for (let i = 0; i < this.trailDots.length; i++) {
      const tp = this.trailPositions[i];
      const ease = 0.24 - i * 0.05;
      tp.x += (leader.x - tp.x) * ease;
      tp.y += (leader.y - tp.y) * ease;
      this.trailDots[i].style.transform = `translate3d(${tp.x}px, ${tp.y}px, 0)`;
      leader = tp;
    }
  }
}
