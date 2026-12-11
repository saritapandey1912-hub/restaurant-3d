import * as THREE from 'three';
import { createImageDistortMaterial } from './shaders/imageDistortShader.js';

/**
 * DOM-Synchronized WebGL Shader Image Planes (Zero-Layout-Thrash)
 * ----------------------------------------------------------------------------
 * - Caches top/left/width/height on load and debounced resize (no per-frame getBoundingClientRect)
 * - Uses lenis.scroll as single scroll source:
 *     meshY = Math.round(viewportHeight / 2 - (screenTop + height / 2))
 * - Clamps velocity to [-0.15, 0.15] with 0.08 damping; 0 under 768px / touch
 * - Passes uPlaneSize & uImageSize for exact object-fit: cover UVs
 */
export class MediaPlanes3D {
  constructor(mediaScene, assetLoader) {
    this.mediaScene = mediaScene;
    this.assetLoader = assetLoader;
    this.items = [];
    this.planeGeo = new THREE.PlaneGeometry(1, 1, 20, 20);
    this.smoothedVelocity = 0;
  }

  async init() {
    const frames = Array.from(document.querySelectorAll('[data-webgl-media]'));
    if (!frames.length) return;

    const loadPromises = frames.map(async (el) => {
      const src = el.dataset.mediaSrc;
      const texture = await this.assetLoader.loadTexture(src);
      if (!texture) return;

      const mat = createImageDistortMaterial(texture);
      if (texture.image) {
        mat.uniforms.uImageSize.value.set(
          texture.image.naturalWidth || texture.image.width || 1600,
          texture.image.naturalHeight || texture.image.height || 1200
        );
      }

      const mesh = new THREE.Mesh(this.planeGeo, mat);
      mesh.visible = false;
      this.mediaScene.add(mesh);

      const item = {
        el,
        hoverHost: el.closest('.dish-card, .gallery-card') || el,
        isDish: el.dataset.mediaKind === 'dish',
        mesh,
        mat,
        cachedTop: 0,
        cachedLeft: 0,
        relTopInPin: 0,
        width: 0,
        height: 0,
        targetHover: 0,
        currentHover: 0,
        targetMouse: new THREE.Vector2(0.5, 0.5),
        currentMouse: new THREE.Vector2(0.5, 0.5),
      };

      this._bindHoverEvents(item);
      this.items.push(item);
      el.classList.add('is-webgl-ready');
    });

    await Promise.all(loadPromises);
  }

  /**
   * Cache document coordinates when layout settles (called on load & 150ms debounced resize).
   */
  cacheLayout(currentScrollY = 0, currentTrackX = 0, pinEl = null) {
    const pinRect = pinEl ? pinEl.getBoundingClientRect() : null;

    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      const rect = item.el.getBoundingClientRect();

      item.width = rect.width;
      item.height = rect.height;
      item.cachedTop = rect.top + currentScrollY;
      item.cachedLeft = rect.left - (item.isDish ? currentTrackX : 0);

      if (item.isDish && pinRect) {
        item.relTopInPin = rect.top - pinRect.top;
      }

      if (rect.width > 0 && rect.height > 0) {
        item.mat.uniforms.uPlaneSize.value.set(rect.width, rect.height);
        item.mat.uniforms.uRadius.value =
          parseFloat(getComputedStyle(item.el).borderTopLeftRadius) || 16;
      }
    }
  }

  _bindHoverEvents(item) {
    const host = item.hoverHost;

    const updateMouseUV = (e) => {
      if (item.width <= 0 || item.height <= 0) return;
      const rect = item.el.getBoundingClientRect();
      const u = THREE.MathUtils.clamp((e.clientX - rect.left) / item.width, 0, 1);
      const v = THREE.MathUtils.clamp(1 - (e.clientY - rect.top) / item.height, 0, 1);
      item.targetMouse.set(u, v);
    };

    host.addEventListener('pointerenter', (e) => {
      updateMouseUV(e);
      item.targetHover = 1;
    });
    host.addEventListener('pointerleave', () => {
      item.targetHover = 0;
    });
    host.addEventListener('pointerdown', (e) => {
      updateMouseUV(e);
      item.targetHover = 0.85;
      setTimeout(() => {
        item.targetHover = 0;
      }, 360);
    });
    host.addEventListener('pointermove', updateMouseUV, { passive: true });
  }

  update(
    elapsed,
    viewportWidth,
    viewportHeight,
    scrollY = 0,
    scrollVelocity = 0,
    trackOffsetX = 0,
    pinMeta = null,
    reducedMotion = false
  ) {
    const isTouchOrSmall =
      viewportWidth < 768 || window.matchMedia('(pointer: coarse)').matches;

    const targetVelocity =
      reducedMotion || isTouchOrSmall
        ? 0
        : THREE.MathUtils.clamp(scrollVelocity * 0.01, -0.15, 0.15);

    this.smoothedVelocity += (targetVelocity - this.smoothedVelocity) * 0.08;
    if (Math.abs(this.smoothedVelocity) < 0.0004 && targetVelocity === 0) {
      this.smoothedVelocity = 0;
    }

    const halfW = viewportWidth * 0.5;
    const halfH = viewportHeight * 0.5;

    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      const w = item.width;
      const h = item.height;
      if (w <= 0 || h <= 0) {
        item.mesh.visible = false;
        continue;
      }

      let screenTop;
      let screenLeft = item.cachedLeft;

      if (item.isDish && pinMeta && pinMeta.enabled) {
        screenLeft += trackOffsetX;
        if (scrollY < pinMeta.start) {
          screenTop = item.cachedTop - scrollY;
        } else if (scrollY <= pinMeta.end) {
          screenTop = item.relTopInPin;
        } else {
          screenTop = item.cachedTop + (pinMeta.end - pinMeta.start) - scrollY;
        }
      } else {
        screenTop = item.cachedTop - scrollY;
      }

      const inViewport =
        screenTop + h > -60 &&
        screenTop < viewportHeight + 60 &&
        screenLeft + w > -60 &&
        screenLeft < viewportWidth + 60;

      item.mesh.visible = inViewport;
      if (!inViewport) continue;

      // Exact integer-rounded positioning eliminates sub-pixel jitter
      const meshX = Math.round(screenLeft + w * 0.5 - halfW);
      const meshY = Math.round(halfH - (screenTop + h * 0.5));

      item.mesh.position.set(meshX, meshY, 0);
      item.mesh.scale.set(Math.round(w), Math.round(h), 1);

      item.currentHover += (item.targetHover - item.currentHover) * 0.12;
      item.currentMouse.lerp(item.targetMouse, 0.16);

      item.mat.uniforms.uTime.value = reducedMotion ? 0 : elapsed;
      item.mat.uniforms.uHover.value = reducedMotion ? 0 : item.currentHover;
      item.mat.uniforms.uMouse.value.copy(item.currentMouse);
      item.mat.uniforms.uVelocity.value = this.smoothedVelocity;
      item.mat.uniforms.uPlaneSize.value.set(w, h);
    }
  }
}
