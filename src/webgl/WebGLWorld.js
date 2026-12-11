import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { AssetLoader } from './AssetLoader.js';
import { HeroObjects } from './HeroObjects.js';
import { DishShowcase3D } from './DishShowcase3D.js';
import { HearthAlchemy3D } from './HearthAlchemy3D.js';
import { PhilosophyScene3D } from './PhilosophyScene3D.js';
import { ZeroGravityKitchen3D } from './ZeroGravityKitchen3D.js';
import { HoverRippleLayer } from './HoverRippleLayer.js';
import { PhysicsPlayground3D } from './PhysicsPlayground3D.js';
import { FilmGrainShader } from './shaders/filmGrainShader.js';
import { isMobileViewport, prefersReducedMotion } from '../utils/dom.js';
import { runPageWipe } from '../utils/transitions.js';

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

    // Pre-allocated scratch vectors (zero loop allocations)
    this._camPos = new THREE.Vector3();
    this._lookPos = new THREE.Vector3();
    this._zgCamPos = new THREE.Vector3();
    this._zgLookPos = new THREE.Vector3();
    this._alchCamPos = new THREE.Vector3();
    this._alchLookPos = new THREE.Vector3();

    this.assetLoader = new AssetLoader();
    this._resizeTimer = null;
    this._onResizeCallbacks = [];
    this._visorWipeFired = false;
    this._prevCamX = 0;
    this._camRoll = 0;
    this._baseFov = this.isMobile ? 52 : 42;
    this._currentFov = this._baseFov;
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
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.assetLoader.setRenderer(this.renderer);

    this.worldScene = new THREE.Scene();
    this.worldScene.background = new THREE.Color(0x090807);
    this.worldScene.fog = new THREE.FogExp2(0x090807, 0.026);

    this.worldCamera = new THREE.PerspectiveCamera(
      this.isMobile ? 52 : 42,
      this.width / this.height,
      0.1,
      140
    );

    this._setupLighting();
    this._setupCameraSplines();

    this.heroObjects = new HeroObjects(this.worldScene, this.assetLoader, {
      isMobile: this.isLowEnd,
      pixelRatio: this.pixelRatio,
    });
    this.dishShowcase = new DishShowcase3D(this.worldScene, this.assetLoader);
    this.hearthAlchemy = new HearthAlchemy3D(this.worldScene, {
      isMobile: this.isLowEnd,
      reducedMotion: this.reducedMotion,
    });
    this.philosophyScene = new PhilosophyScene3D(this.worldScene, this.assetLoader, {
      isMobile: this.isLowEnd,
      pixelRatio: this.pixelRatio,
    });
    this.zeroGravityKitchen = new ZeroGravityKitchen3D(
      this.worldScene,
      this.worldCamera,
      this.assetLoader,
      {
        isMobile: this.isLowEnd,
        pixelRatio: this.pixelRatio,
        reducedMotion: this.reducedMotion,
      }
    );
    this._buildGalleryAndCtaArch();
    this.physicsPlayground = new PhysicsPlayground3D(this.worldScene, this.worldCamera, {
      isMobile: this.isLowEnd,
      reducedMotion: this.reducedMotion,
    });

    this.hoverRipple = new HoverRippleLayer(this.assetLoader);

    this._setupPostProcessing();
    this._bindEvents();
  }

  _setupLighting() {
    const ambient = new THREE.AmbientLight(0x362a20, 1.35);
    this.worldScene.add(ambient);

    this.keyLight = new THREE.DirectionalLight(0xffcb8c, 3.2);
    this.keyLight.position.set(4, 6, 5);
    this.worldScene.add(this.keyLight);

    this.rimLight = new THREE.PointLight(0xe28735, 18, 28, 1.6);
    this.rimLight.position.set(-4, -2, 2);
    this.worldScene.add(this.rimLight);

    const fillLight = new THREE.DirectionalLight(0x524b47, 1.2);
    fillLight.position.set(-5, 3, -4);
    this.worldScene.add(fillLight);

    this.hearthLight = new THREE.PointLight(0xf0b36a, 14, 28, 1.5);
    this.worldScene.add(this.hearthLight);
  }

  _setupCameraSplines() {
    this.cameraPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.2, 6.2),    // 0: Hero
      new THREE.Vector3(-0.6, 0.1, -4.5),  // 1: Intro
      new THREE.Vector3(-3.8, 0.5, -13.5), // 2a: Dishes entry
      new THREE.Vector3(3.8, 0.3, -14.8),  // 2b: Dishes exit
      new THREE.Vector3(-0.2, 0.5, -22.5), // 3: Hearth & Alchemy
      new THREE.Vector3(-0.7, 0.7, -34.0), // 4: Philosophy
      new THREE.Vector3(0.0, 0.4, -47.0),  // 5: Zero-G entry
      new THREE.Vector3(0.4, 0.2, -74.5),  // 6: Gallery
      new THREE.Vector3(0.0, 0.2, -85.0),  // 7: CTA & Footer Physics Arena
    ]);

    this.lookAtPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.7, 0.0, 0.0),
      new THREE.Vector3(0.0, 0.0, -10.5),
      new THREE.Vector3(-2.5, -0.3, -20.0),
      new THREE.Vector3(2.8, -0.3, -20.0),
      new THREE.Vector3(0.8, 0.1, -28.0),
      new THREE.Vector3(1.1, 0.1, -40.0),
      new THREE.Vector3(0.0, 0.2, -62.0),
      new THREE.Vector3(0.0, 0.1, -80.0),
      new THREE.Vector3(0.0, -0.4, -92.0),
    ]);
  }

  _buildGalleryAndCtaArch() {
    this.archGroup = new THREE.Group();
    this.worldScene.add(this.archGroup);

    const archMat = new THREE.MeshStandardMaterial({
      color: 0xb86228,
      metalness: 0.88,
      roughness: 0.28,
    });
    const candleMat = new THREE.MeshPhysicalMaterial({
      color: 0xffd296,
      emissive: 0xe28735,
      emissiveIntensity: 1.4,
      roughness: 0.15,
    });

    const ringCount = this.isLowEnd ? 5 : 10;
    const candleGeo = new THREE.SphereGeometry(0.09, 12, 12);
    this.archRings = [];
    for (let i = 0; i < ringCount; i++) {
      const ringGroup = new THREE.Group();
      const radius = 2.4 + (i % 3) * 0.45;
      const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.024, 12, 72),
        archMat
      );
      ringGroup.add(mesh);

      // Orbiting warm candle-glass orbs mounted to each architectural arch
      for (let c = 0; c < 4; c++) {
        const a = (c / 4) * Math.PI * 2 + i * 0.5;
        const orb = new THREE.Mesh(candleGeo, candleMat);
        orb.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
        ringGroup.add(orb);
      }

      ringGroup.position.set(0, 0.1, -72 - i * 2.3);
      ringGroup.rotation.z = i * 0.35;
      this.archGroup.add(ringGroup);
      this.archRings.push(ringGroup);
    }
  }

  _setupPostProcessing() {
    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(this.pixelRatio);
    this.composer.setSize(this.width, this.height);

    const worldPass = new RenderPass(this.worldScene, this.worldCamera);
    this.composer.addPass(worldPass);

    if (!this.isLowEnd && !this.reducedMotion) {
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(this.width, this.height),
        0.34,
        0.52,
        0.74
      );
      this.composer.addPass(this.bloomPass);
    }

    this.grainPass = new ShaderPass(FilmGrainShader);
    this.grainPass.uniforms.uGrainIntensity.value = this.reducedMotion ? 0.012 : 0.032;
    this.grainPass.uniforms.uDofStrength.value = this.isLowEnd || this.reducedMotion ? 0.0 : 0.0018;
    this.composer.addPass(this.grainPass);

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);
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

    // Debounced 150ms resize; ignore mobile address-bar height-only changes < 120px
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

    this._baseFov = this.isMobile ? 52 : 42;
    this.worldCamera.fov = this._baseFov;
    this.worldCamera.aspect = this.width / this.height;
    this.worldCamera.updateProjectionMatrix();

    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(this.width, this.height, false);
    this.composer.setPixelRatio(this.pixelRatio);
    this.composer.setSize(this.width, this.height);

    this._onResizeCallbacks.forEach((cb) => cb());
  }

  /**
   * Single-loop per-frame tick driven by gsap.ticker AFTER lenis.raf().
   */
  tick(elapsed, delta, { scrollY, scrollProgress, scrollVelocity, alchemyProgress = 0, zeroGProgress = 0 }) {
    this.mouse.lerp(this.targetMouse, 0.08);
    this.smoothScrollProgress += (scrollProgress - this.smoothScrollProgress) * 0.1;

    const t = THREE.MathUtils.clamp(this.smoothScrollProgress, 0, 1);
    this.cameraPath.getPointAt(t, this._camPos);
    this.lookAtPath.getPointAt(t, this._lookPos);

    const parallaxAmp = this.reducedMotion ? 0 : 0.24;
    this._camPos.x += this.mouse.x * parallaxAmp;
    this._camPos.y += this.mouse.y * (parallaxAmp * 0.65);

    // Blend smoothly into Hearth & Alchemy exploded dish orbit
    if (alchemyProgress > 0 && alchemyProgress < 1 && !this.reducedMotion) {
      this.hearthAlchemy.applyCameraChoreography(
        alchemyProgress,
        this._alchCamPos,
        this._alchLookPos,
        this.mouse
      );
      const aBlend =
        alchemyProgress < 0.08
          ? alchemyProgress / 0.08
          : alchemyProgress > 0.92
            ? (1 - alchemyProgress) / 0.08
            : 1;
      this._camPos.lerp(this._alchCamPos, aBlend);
      this._lookPos.lerp(this._alchLookPos, aBlend);
    }

    // Blend smoothly into Zero-Gravity Kitchen choreography when inside #zero-gravity
    if (zeroGProgress > 0 && zeroGProgress < 1 && !this.reducedMotion) {
      this.zeroGravityKitchen.applyCameraChoreography(
        zeroGProgress,
        this._zgCamPos,
        this._zgLookPos,
        this.mouse
      );
      const blend =
        zeroGProgress < 0.06
          ? zeroGProgress / 0.06
          : zeroGProgress > 0.94
            ? (1 - zeroGProgress) / 0.06
            : 1;
      this._camPos.lerp(this._zgCamPos, blend);
      this._lookPos.lerp(this._zgLookPos, blend);

      // Fullscreen shader wipe when pushing through visor at 97%+
      if (zeroGProgress > 0.975 && scrollVelocity > 0.5 && !this._visorWipeFired) {
        this._visorWipeFired = true;
        runPageWipe('AMBIENCE & SPACE', () => {});
      } else if (zeroGProgress < 0.85) {
        this._visorWipeFired = false;
      }
      this.worldScene.fog.density = THREE.MathUtils.lerp(0.025, 0.011, blend);
    } else {
      this.worldScene.fog.density += (0.025 - this.worldScene.fog.density) * 0.08;
    }

    this.worldCamera.position.copy(this._camPos);
    this.worldCamera.lookAt(this._lookPos);

    // Lusion-style subtle steadicam roll banking + dynamic FOV speed punch
    if (!this.reducedMotion) {
      const lateralDelta = this._camPos.x - this._prevCamX;
      this._prevCamX = this._camPos.x;
      const targetRoll = THREE.MathUtils.clamp(-lateralDelta * 1.4, -0.055, 0.055);
      this._camRoll += (targetRoll - this._camRoll) * 0.1;
      this.worldCamera.rotation.z += this._camRoll;

      const targetFov = this._baseFov + Math.min(Math.abs(scrollVelocity) * 0.08, 5.5);
      if (Math.abs(targetFov - this._currentFov) > 0.02) {
        this._currentFov += (targetFov - this._currentFov) * 0.08;
        this.worldCamera.fov = this._currentFov;
        this.worldCamera.updateProjectionMatrix();
      }
    }

    this.hearthLight.position.set(
      this._lookPos.x + Math.sin(elapsed * 0.4) * 1.2,
      this._lookPos.y + 1.4,
      this._lookPos.z + 3.0
    );

    this.heroObjects.update(elapsed, delta, this.mouse, t, this.reducedMotion);
    this.dishShowcase.update(elapsed, t, this.reducedMotion);
    this.hearthAlchemy.update(elapsed, this.mouse, alchemyProgress, this.reducedMotion);
    this.philosophyScene.update(elapsed, this.mouse, t, this.reducedMotion);
    this.zeroGravityKitchen.update(elapsed, delta, this.mouse, scrollY);
    this.physicsPlayground.update(delta, t, scrollVelocity);

    if (!this.reducedMotion && this.archRings) {
      for (let i = 0; i < this.archRings.length; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        this.archRings[i].rotation.z =
          i * 0.25 + elapsed * (0.06 + (i % 2) * 0.04) * dir + t * 5.5 * dir;
      }
    }

    this.hoverRipple.update(elapsed);

    if (this.grainPass) {
      this.grainPass.uniforms.uTime.value = this.reducedMotion ? 0 : elapsed;
      if (!this.isLowEnd && !this.reducedMotion) {
        this.grainPass.uniforms.uDofStrength.value =
          0.0016 + Math.min(Math.abs(scrollVelocity) * 0.00014, 0.0022);
      }
    }

    this.composer.render();
  }
}
