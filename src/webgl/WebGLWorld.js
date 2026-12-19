import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { AssetLoader } from './AssetLoader.js';
import { HeroObjects } from './HeroObjects.js';
import { HoverRippleLayer } from './HoverRippleLayer.js';
import { FilmGrainShader } from './shaders/filmGrainShader.js';
import { isMobileViewport, prefersReducedMotion } from '../utils/dom.js';

/**
 * Desktop WebGL World (#0B1220 Deep Navy + #4FD1C5 Aqua Lighting)
 * ----------------------------------------------------------------------------
 * Continuous camera flight through the glossy abstract tooth centerpiece and
 * floating light particles. Mobile / coarse-pointer viewports bypass heavy WebGL
 * in `src/main.js` and render the lightweight CSS fallback automatically.
 */
export class WebGLWorld {
  constructor(canvas) {
    this.canvas = canvas;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.isMobile = isMobileViewport();
    this.reducedMotion = prefersReducedMotion();
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);

    const cores = navigator.hardwareConcurrency || 8;
    const mem = navigator.deviceMemory || 8;
    this.isLowEnd = this.isMobile || cores <= 4 || mem <= 4;

    this.smoothScrollProgress = 0;
    this.mouse = new THREE.Vector2(0, 0);
    this.targetMouse = new THREE.Vector2(0, 0);

    this._camPos = new THREE.Vector3();
    this._lookPos = new THREE.Vector3();
    this._prevCamX = 0;
    this._camRoll = 0;
    this._baseFov = 42;
    this._currentFov = this._baseFov;

    this.assetLoader = new AssetLoader();
    this._resizeTimer = null;
    this._onResizeCallbacks = [];
  }

  onLayoutResize(cb) {
    this._onResizeCallbacks.push(cb);
  }

  async init() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !this.isLowEnd,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.assetLoader.setRenderer(this.renderer);

    this.worldScene = new THREE.Scene();
    this.worldScene.background = new THREE.Color(0x0b1220);
    this.worldScene.fog = new THREE.FogExp2(0x0b1220, 0.024);

    this.worldCamera = new THREE.PerspectiveCamera(
      this._baseFov,
      this.width / this.height,
      0.1,
      140
    );

    this._setupLighting();
    this._setupCameraSplines();

    this.heroObjects = new HeroObjects(this.worldScene, this.assetLoader);
    this.hoverRipple = new HoverRippleLayer(this.assetLoader);

    this._setupPostProcessing();
    this._bindEvents();
  }

  _setupLighting() {
    const ambient = new THREE.AmbientLight(0x283e5c, 1.35);
    this.worldScene.add(ambient);

    // Cool clinical daylight key
    this.keyLight = new THREE.DirectionalLight(0xeef8fc, 2.9);
    this.keyLight.position.set(4, 6, 5);
    this.worldScene.add(this.keyLight);

    // Aqua rim highlight
    this.rimLight = new THREE.PointLight(0x4fd1c5, 16, 28, 1.6);
    this.rimLight.position.set(-4, -1.5, 2.5);
    this.worldScene.add(this.rimLight);

    // Soft slate fill
    const fillLight = new THREE.DirectionalLight(0x5b7c99, 1.25);
    fillLight.position.set(-5, 3, -4);
    this.worldScene.add(fillLight);

    this.travelLight = new THREE.PointLight(0x4fd1c5, 11, 26, 1.5);
    this.worldScene.add(this.travelLight);
  }

  _setupCameraSplines() {
    this.cameraPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.15, 6.1),   // Hero (Tooth sculpture)
      new THREE.Vector3(-1.1, 0.25, -9.0), // Treatments entry
      new THREE.Vector3(1.2, 0.2, -21.0),  // Meet Dr. [Name]
      new THREE.Vector3(-0.8, 0.3, -34.0), // Clinic Tech & Hygiene
      new THREE.Vector3(0.9, 0.15, -47.0), // Patient Reviews
      new THREE.Vector3(-0.4, 0.1, -59.0), // Hours & Location
      new THREE.Vector3(0.0, 0.05, -70.0), // Book Appointment
    ]);

    this.lookAtPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.85, 0.0, 0.0),
      new THREE.Vector3(-0.4, 0.0, -16.0),
      new THREE.Vector3(0.5, 0.05, -28.0),
      new THREE.Vector3(0.0, 0.1, -41.0),
      new THREE.Vector3(0.3, 0.0, -54.0),
      new THREE.Vector3(-0.2, 0.0, -65.0),
      new THREE.Vector3(0.0, -0.15, -77.0),
    ]);
  }

  _setupPostProcessing() {
    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(this.pixelRatio);
    this.composer.setSize(this.width, this.height);

    this.composer.addPass(new RenderPass(this.worldScene, this.worldCamera));

    if (!this.isLowEnd && !this.reducedMotion) {
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(this.width, this.height),
        0.26,
        0.48,
        0.78
      );
      this.composer.addPass(this.bloomPass);
    }

    this.grainPass = new ShaderPass(FilmGrainShader);
    this.grainPass.uniforms.uGrainIntensity.value = this.reducedMotion ? 0.01 : 0.024;
    this.grainPass.uniforms.uDofStrength.value = this.isLowEnd || this.reducedMotion ? 0.0 : 0.0014;
    this.composer.addPass(this.grainPass);

    this.composer.addPass(new OutputPass());
  }

  _bindEvents() {
    window.addEventListener(
      'pointermove',
      (e) => {
        this.targetMouse.x = (e.clientX / this.width) * 2 - 1;
        this.targetMouse.y = -((e.clientY / this.height) * 2 - 1);
      },
      { passive: true }
    );

    window.addEventListener('resize', () => {
      clearTimeout(this._resizeTimer);
      this._resizeTimer = setTimeout(() => {
        const newW = window.innerWidth;
        const newH = window.innerHeight;
        if (newW === this.width && Math.abs(newH - this.height) < 120) {
          return;
        }
        this.onResize(newW, newH);
      }, 150);
    });
  }

  onResize(newW = window.innerWidth, newH = window.innerHeight) {
    this.width = newW;
    this.height = newH;
    this.isMobile = isMobileViewport();
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 1.75);

    this.worldCamera.fov = this._baseFov;
    this.worldCamera.aspect = this.width / this.height;
    this.worldCamera.updateProjectionMatrix();

    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(this.width, this.height, false);
    this.composer.setPixelRatio(this.pixelRatio);
    this.composer.setSize(this.width, this.height);

    this._onResizeCallbacks.forEach((cb) => cb());
  }

  tick(elapsed, delta, { scrollProgress, scrollVelocity }) {
    this.mouse.lerp(this.targetMouse, 0.08);
    this.smoothScrollProgress += (scrollProgress - this.smoothScrollProgress) * 0.1;

    const t = THREE.MathUtils.clamp(this.smoothScrollProgress, 0, 1);
    this.cameraPath.getPointAt(t, this._camPos);
    this.lookAtPath.getPointAt(t, this._lookPos);

    const parallaxAmp = this.reducedMotion ? 0 : 0.22;
    this._camPos.x += this.mouse.x * parallaxAmp;
    this._camPos.y += this.mouse.y * (parallaxAmp * 0.65);

    this.worldCamera.position.copy(this._camPos);
    this.worldCamera.lookAt(this._lookPos);

    if (!this.reducedMotion) {
      const lateralDelta = this._camPos.x - this._prevCamX;
      this._prevCamX = this._camPos.x;
      const targetRoll = THREE.MathUtils.clamp(-lateralDelta * 1.1, -0.04, 0.04);
      this._camRoll += (targetRoll - this._camRoll) * 0.1;
      this.worldCamera.rotation.z += this._camRoll;

      const targetFov = this._baseFov + Math.min(Math.abs(scrollVelocity) * 0.06, 4.0);
      if (Math.abs(targetFov - this._currentFov) > 0.02) {
        this._currentFov += (targetFov - this._currentFov) * 0.08;
        this.worldCamera.fov = this._currentFov;
        this.worldCamera.updateProjectionMatrix();
      }
    }

    this.travelLight.position.set(
      this._lookPos.x + Math.sin(elapsed * 0.35) * 1.0,
      this._lookPos.y + 1.2,
      this._lookPos.z + 2.8
    );

    this.heroObjects.update(elapsed, delta, this.mouse, t, this.reducedMotion);
    this.hoverRipple.update(elapsed);

    if (this.grainPass) {
      this.grainPass.uniforms.uTime.value = this.reducedMotion ? 0 : elapsed;
    }

    this.composer.render();
  }
}
