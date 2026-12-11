import * as THREE from 'three';
import { RESTAURANT_CONFIG } from '../config/restaurant.js';
import { createSpiceSwirlMaterial } from './shaders/spiceSwirlShader.js';

/**
 * Scene 4: Our Philosophy — Rotating Plate + SVG-Sampled Particle Crest
 * ----------------------------------------------------------------------------
 * Inspired by SAP Good Energy's SVG-to-Particle Cloud: samples a culinary
 * cloche & flame crest SVG path into 3,000+ depth-layered particles with
 * pointer repulsion and interactive mode toggles (Vortex · Crest · Burst).
 */
export class PhilosophyScene3D {
  constructor(scene, assetLoader, { isMobile = false, pixelRatio = 1 } = {}) {
    this.group = new THREE.Group();
    this.group.position.set(isMobile ? 0.0 : 1.5, isMobile ? 1.1 : 0.1, -40.0);
    scene.add(this.group);

    this.mode = 'auto'; // 'auto' | 'vortex' | 'crest' | 'burst'
    this.currentMorph = 0;
    this.currentBurst = 0;

    this.astrolabeRings = [];
    this._buildRotatingPlate(assetLoader);
    this._buildAstrolabeRings();
    this._buildMolecularLattice();
    this._buildSpiceVortex(isMobile, pixelRatio);
    this._bindModeControls();
  }

  _buildMolecularLattice() {
    this.latticeGroup = new THREE.Group();
    this.group.add(this.latticeGroup);

    const wireGeo = new THREE.IcosahedronGeometry(2.65, 1);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xe28735,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
    });
    this.latticeWire = new THREE.Mesh(wireGeo, wireMat);
    this.latticeGroup.add(this.latticeWire);

    const nodeMat = new THREE.MeshStandardMaterial({
      color: 0xf0b36a,
      emissive: 0xe28735,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });
    const nodeGeo = new THREE.SphereGeometry(0.06, 10, 10);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const node = new THREE.Mesh(nodeGeo, nodeMat);
      node.position.set(Math.cos(a) * 2.65, Math.sin(a * 2) * 0.85, Math.sin(a) * 2.65);
      this.latticeGroup.add(node);
    }
  }

  _buildAstrolabeRings() {
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xd9823b,
      metalness: 0.9,
      roughness: 0.22,
    });
    const radii = [1.85, 2.15, 2.45];
    for (let i = 0; i < radii.length; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radii[i], 0.012, 12, 84),
        ringMat
      );
      ring.rotation.x = Math.PI * 0.5;
      this.group.add(ring);
      this.astrolabeRings.push(ring);
    }
  }

  async _buildRotatingPlate(assetLoader) {
    this.plateGroup = new THREE.Group();
    this.group.add(this.plateGroup);

    const customPlate = await assetLoader.loadModel(
      RESTAURANT_CONFIG.assets.philosophyPlateModelUrl
    );
    if (customPlate) {
      customPlate.scale.setScalar(1.4);
      this.plateGroup.add(customPlate);
      return;
    }

    const points = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.85, 0.02),
      new THREE.Vector2(1.18, 0.14),
      new THREE.Vector2(1.52, 0.24),
      new THREE.Vector2(1.56, 0.21),
      new THREE.Vector2(1.15, 0.09),
      new THREE.Vector2(0.0, -0.05),
    ];
    const plateGeo = new THREE.LatheGeometry(points, 64);
    const plateMat = new THREE.MeshPhysicalMaterial({
      color: 0x151210,
      roughness: 0.25,
      metalness: 0.2,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });
    const plate = new THREE.Mesh(plateGeo, plateMat);
    this.plateGroup.add(plate);

    const rimRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.54, 0.018, 16, 96),
      new THREE.MeshStandardMaterial({
        color: 0xe28735,
        metalness: 0.92,
        roughness: 0.2,
      })
    );
    rimRing.rotation.x = Math.PI * 0.5;
    rimRing.position.y = 0.22;
    this.plateGroup.add(rimRing);

    this.plateGroup.rotation.set(0.48, 0, -0.18);
  }

  /**
   * Rasterizes a culinary cloche + flame diamond crest onto an offscreen canvas
   * and samples bright pixels into 3D particle target coordinates.
   */
  _sampleCulinaryCrestPoints(count) {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer double ring
    ctx.beginPath();
    ctx.arc(128, 128, 102, 0, Math.PI * 2);
    ctx.stroke();

    // Cloche dome arch + handle
    ctx.beginPath();
    ctx.arc(128, 152, 62, Math.PI, 0, false);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(128, 84, 8, 0, Math.PI * 2);
    ctx.fill();

    // Base platter line
    ctx.beginPath();
    ctx.moveTo(52, 166);
    ctx.lineTo(204, 166);
    ctx.stroke();

    // Central flame diamond
    ctx.beginPath();
    ctx.moveTo(128, 102);
    ctx.lineTo(144, 128);
    ctx.lineTo(128, 154);
    ctx.lineTo(112, 128);
    ctx.closePath();
    ctx.fill();

    const imgData = ctx.getImageData(0, 0, size, size).data;
    const candidates = [];
    for (let y = 0; y < size; y += 2) {
      for (let x = 0; x < size; x += 2) {
        const idx = (y * size + x) * 4;
        if (imgData[idx] > 120) {
          candidates.push([(x / size - 0.5) * 4.4, -(y / size - 0.5) * 4.4]);
        }
      }
    }

    const targets = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const pt = candidates[i % candidates.length] || [0, 0];
      targets[i * 3] = pt[0] + (Math.random() - 0.5) * 0.08;
      targets[i * 3 + 1] = pt[1] + (Math.random() - 0.5) * 0.08;
      targets[i * 3 + 2] = (Math.random() - 0.5) * 0.25;
    }
    return targets;
  }

  _buildSpiceVortex(isMobile, pixelRatio) {
    const count = isMobile ? 900 : 3200;
    const positions = new Float32Array(count * 3);
    const targetPositions = this._sampleCulinaryCrestPoints(count);
    const scales = new Float32Array(count);
    const randoms = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const saffron = new THREE.Color('#e28735');
    const amber = new THREE.Color('#f0b36a');
    const spark = new THREE.Color('#ff5e2b');
    const steam = new THREE.Color('#f3ede4');

    for (let i = 0; i < count; i++) {
      const arm = i % 3;
      const radius = 0.45 + Math.pow(Math.random(), 0.72) * 3.1;
      const spiralAngle = radius * 2.1 + (arm * Math.PI * 2) / 3 + (Math.random() - 0.5) * 0.55;

      positions[i * 3] = Math.cos(spiralAngle) * radius;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 0.95 + Math.sin(radius * 1.4) * 0.18;
      positions[i * 3 + 2] = Math.sin(spiralAngle) * radius;

      scales[i] = 0.65 + Math.random() * 1.8;
      randoms[i] = Math.random();

      const tCol = radius / 3.55;
      const c =
        i % 7 === 0
          ? spark
          : tCol < 0.3
            ? steam.clone().lerp(amber, tCol / 0.3)
            : saffron.clone().lerp(amber, (tCol - 0.3) / 0.7);

      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aTargetPos', new THREE.BufferAttribute(targetPositions, 3));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geo.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    this.vortexMat = createSpiceSwirlMaterial({
      pixelRatio,
      swirlStrength: 1.45,
      pointScale: 24.0,
    });
    this.vortex = new THREE.Points(geo, this.vortexMat);
    this.vortex.rotation.set(0.28, 0, -0.1);
    this.group.add(this.vortex);
  }

  _bindModeControls() {
    const buttons = Array.from(document.querySelectorAll('[data-particle-mode]'));
    if (!buttons.length) return;
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.mode = btn.dataset.particleMode || 'auto';
        buttons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
      });
    });
  }

  update(elapsed, mouse, scrollProgress = 0, reducedMotion = false) {
    if (!reducedMotion && this.plateGroup) {
      this.plateGroup.rotation.y = elapsed * 0.28 + scrollProgress * 4.2;
      this.plateGroup.rotation.x = 0.48 + Math.sin(scrollProgress * Math.PI * 3) * 0.14;
    }

    if (!reducedMotion && this.astrolabeRings.length) {
      const unfold = THREE.MathUtils.clamp((scrollProgress - 0.35) / 0.25, 0, 1);
      for (let i = 0; i < this.astrolabeRings.length; i++) {
        const ring = this.astrolabeRings[i];
        const dir = i % 2 === 0 ? 1 : -1;
        ring.rotation.x = Math.PI * 0.5 + dir * unfold * (0.55 + i * 0.22);
        ring.rotation.y = elapsed * 0.18 * dir + scrollProgress * 3.0 * dir;
        ring.rotation.z = unfold * 0.4 * dir;
      }
    }

    if (!reducedMotion && this.latticeGroup) {
      this.latticeGroup.rotation.y = -elapsed * 0.14 - scrollProgress * 2.8;
      this.latticeGroup.rotation.x = Math.sin(elapsed * 0.25) * 0.2 + scrollProgress * 1.4;
    }

    if (this.vortexMat) {
      this.vortexMat.uniforms.uTime.value = reducedMotion ? 0 : elapsed;
      this.vortexMat.uniforms.uMouse.value.set(
        reducedMotion ? 0 : mouse.x * 0.75,
        reducedMotion ? 0 : mouse.y * 0.55
      );

      let targetMorph = 0;
      let targetBurst = 0;

      if (this.mode === 'crest') {
        targetMorph = 1.0;
      } else if (this.mode === 'vortex') {
        targetMorph = 0.0;
      } else if (this.mode === 'burst') {
        targetMorph = 0.2;
        targetBurst = 1.0;
      } else {
        const morphWindow = THREE.MathUtils.clamp((scrollProgress - 0.46) / 0.18, 0, 1);
        targetMorph = Math.sin(morphWindow * Math.PI);
      }

      this.currentMorph += (targetMorph - this.currentMorph) * 0.08;
      this.currentBurst += (targetBurst - this.currentBurst) * 0.1;

      this.vortexMat.uniforms.uMorph.value = this.currentMorph;
      this.vortexMat.uniforms.uBurst.value = this.currentBurst;
    }
  }
}
