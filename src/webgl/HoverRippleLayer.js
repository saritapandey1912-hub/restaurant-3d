import * as THREE from 'three';
import { prefersReducedMotion } from '../utils/dom.js';

/**
 * Zero-Drift DOM-Locked Hover Ripple Shader
 * ----------------------------------------------------------------------------
 * Keeps real `<img>` elements locked inside the browser's DOM compositor
 * layer at all times (0px scroll jitter / 0px drift on desktop & mobile).
 * On fine-pointer desktops, a single shared lightweight WebGL canvas attaches
 * directly inside the currently hovered `.media-frame` (`position: absolute;
 * inset: 0`) so even scrolling while hovering moves 1:1 with the card.
 */
export class HoverRippleLayer {
  constructor(assetLoader) {
    this.assetLoader = assetLoader;
    this.enabled =
      !prefersReducedMotion() &&
      window.matchMedia('(pointer: fine)').matches;

    this.activeItem = null;
    this.hoverAmount = 0;
    this.targetHover = 0;
    this.mouse = new THREE.Vector2(0.5, 0.5);
    this.targetMouse = new THREE.Vector2(0.5, 0.5);
    this.textures = new Map();

    if (!this.enabled) return;

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'hover-ripple-canvas';
    this.canvas.setAttribute('aria-hidden', 'true');

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        alpha: true,
        antialias: false,
        powerPreference: 'high-performance',
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    } catch {
      this.enabled = false;
      return;
    }

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0, 10);
    this.camera.position.z = 1;

    this.material = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uTexture: { value: null },
        uTime: { value: 0 },
        uHover: { value: 0 },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uPlaneSize: { value: new THREE.Vector2(400, 500) },
        uImageSize: { value: new THREE.Vector2(1600, 1200) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uTexture;
        uniform float uTime;
        uniform float uHover;
        uniform vec2 uMouse;
        uniform vec2 uPlaneSize;
        uniform vec2 uImageSize;
        varying vec2 vUv;

        vec2 getCoverUv(vec2 uv, vec2 planeSize, vec2 imageSize) {
          float planeAspect = planeSize.x / max(planeSize.y, 1.0);
          float imageAspect = imageSize.x / max(imageSize.y, 1.0);
          vec2 ratio = vec2(
            min(planeAspect / imageAspect, 1.0),
            min(imageAspect / planeAspect, 1.0)
          );
          return vec2(
            uv.x * ratio.x + (1.0 - ratio.x) * 0.5,
            uv.y * ratio.y + (1.0 - ratio.y) * 0.5
          );
        }

        void main() {
          vec2 coverUv = getCoverUv(vUv, uPlaneSize, uImageSize);
          vec2 toMouse = vUv - uMouse;
          float dist = length(toMouse);
          float wave = sin(dist * 22.0 - uTime * 4.2) * exp(-dist * 4.2);
          vec2 dir = dist > 0.0001 ? toMouse / dist : vec2(0.0);

          vec2 distortedUv = coverUv + dir * wave * 0.015 * uHover;
          distortedUv = (distortedUv - 0.5) * (1.0 - 0.035 * uHover) + 0.5;

          float shift = 0.0012 * uHover;
          float r = texture2D(uTexture, clamp(distortedUv + vec2(shift, 0.0), 0.001, 0.999)).r;
          float g = texture2D(uTexture, clamp(distortedUv, 0.001, 0.999)).g;
          float b = texture2D(uTexture, clamp(distortedUv - vec2(shift, 0.0), 0.001, 0.999)).b;

          vec3 color = vec3(r, g, b);
          float glow = exp(-dist * 5.0) * 0.1 * uHover;
          color += vec3(0.94, 0.62, 0.28) * glow;

          gl_FragColor = vec4(color, uHover);
        }
      `,
    });

    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.material);
    this.scene.add(this.mesh);
    this._bindFrames();
  }

  _bindFrames() {
    const frames = Array.from(document.querySelectorAll('[data-webgl-media]'));
    frames.forEach((frame) => {
      const host = frame.closest('.dish-card, .gallery-card') || frame;
      const src = frame.dataset.mediaSrc;

      host.addEventListener('pointerenter', async (e) => {
        if (!this.enabled) return;
        const tex = await this._getTexture(src);
        if (!tex) return;

        const rect = frame.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        this.activeItem = { frame, tex, width: rect.width, height: rect.height };
        this.renderer.setSize(Math.round(rect.width), Math.round(rect.height), false);
        this.material.uniforms.uTexture.value = tex;
        this.material.uniforms.uPlaneSize.value.set(rect.width, rect.height);
        if (tex.image) {
          this.material.uniforms.uImageSize.value.set(
            tex.image.naturalWidth || tex.image.width || 1600,
            tex.image.naturalHeight || tex.image.height || 1200
          );
        }

        if (this.canvas.parentElement !== frame) {
          frame.appendChild(this.canvas);
        }
        this.canvas.classList.add('is-active');
        this.targetHover = 1;
        this._updateMouse(e, frame);
      });

      host.addEventListener(
        'pointermove',
        (e) => {
          if (!this.activeItem || this.activeItem.frame !== frame) return;
          this._updateMouse(e, frame);
        },
        { passive: true }
      );

      host.addEventListener('pointerleave', () => {
        if (this.activeItem && this.activeItem.frame === frame) {
          this.targetHover = 0;
        }
      });
    });
  }

  async _getTexture(src) {
    if (!src) return null;
    if (this.textures.has(src)) return this.textures.get(src);
    const tex = await this.assetLoader.loadTexture(src);
    if (tex) this.textures.set(src, tex);
    return tex;
  }

  _updateMouse(e, frame) {
    const rect = frame.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.targetMouse.set(
      THREE.MathUtils.clamp((e.clientX - rect.left) / rect.width, 0, 1),
      THREE.MathUtils.clamp(1 - (e.clientY - rect.top) / rect.height, 0, 1)
    );
  }

  update(elapsed) {
    if (!this.enabled || !this.activeItem) return;

    this.hoverAmount += (this.targetHover - this.hoverAmount) * 0.14;
    this.mouse.lerp(this.targetMouse, 0.18);

    if (this.targetHover === 0 && this.hoverAmount < 0.01) {
      this.hoverAmount = 0;
      this.canvas.classList.remove('is-active');
      this.activeItem = null;
      return;
    }

    this.material.uniforms.uTime.value = elapsed;
    this.material.uniforms.uHover.value = this.hoverAmount;
    this.material.uniforms.uMouse.value.copy(this.mouse);
    this.renderer.render(this.scene, this.camera);
  }
}
