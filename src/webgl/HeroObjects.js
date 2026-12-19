import * as THREE from 'three';
import { CLINIC_CONFIG } from '../config/clinic.js';

/**
 * Hero & Continuous Scroll World — Glossy Abstract Tooth + Floating Light Particles
 * ----------------------------------------------------------------------------
 * - Centerpiece: Sculpted soft glossy abstract porcelain-enamel tooth form
 *   with dual crown cusps, gentle cervical taper, and soft twin roots, framed
 *   by slender aqua optical rings that respond to mouse parallax with spring easing.
 * - Atmosphere: Floating bioluminescent aqua & pearl light particles across
 *   the deep-navy (#0B1220) scroll corridor, plus minimal optical ring stations.
 */
export class HeroObjects {
  constructor(scene, assetLoader) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.position.set(1.42, 0.04, 0.0);
    scene.add(this.group);

    this.haloRings = [];
    this.stationRings = [];
    this.floatingPrisms = [];
    this.springOffset = new THREE.Vector2(0, 0);
    this.springVel = new THREE.Vector2(0, 0);

    this._buildToothSculpture(assetLoader);
    this._buildFloatingLightParticles(scene);
    this._buildScrollLightStations(scene);
  }

  /**
   * Procedurally sculpts a silky-smooth abstract tooth from a high-res sphere
   * so crown cusps, waist, and tapered twin roots blend organically.
   */
  _createAbstractToothGeometry() {
    const geo = new THREE.SphereGeometry(1.0, 72, 56);
    const pos = geo.attributes.position;
    const v = new THREE.Vector3();

    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);

      // Normalize height t in [-1, 1]
      const y = v.y;
      const crownMask = THREE.MathUtils.smoothstep(y, -0.15, 0.75);
      const rootMask = THREE.MathUtils.smoothstep(y, 0.05, -0.92);

      // Slightly rounded squircle crown cross-section
      const xzLen = Math.hypot(v.x, v.z) + 1e-5;
      const angle = Math.atan2(v.z, v.x);
      const squircle = 1.0 + 0.09 * Math.cos(4.0 * angle) * crownMask;

      // Soft cervical taper near the gumline (y ~ -0.15)
      const waistPinch = 1.0 - 0.14 * Math.exp(-Math.pow((y + 0.12) / 0.28, 2));

      // Gentle crown cushion & soft occlusal dip at the top
      const cuspWave =
        (Math.cos(v.x * 2.5) * 0.09 + Math.cos(v.z * 2.5) * 0.05) *
        THREE.MathUtils.smoothstep(y, 0.35, 0.98);
      const topFlatten = y > 0.4 ? -0.18 * Math.pow(y - 0.4, 2) : 0;

      // Twin abstract root bifurcation below y = -0.18
      const sideSign = v.x >= 0 ? 1 : -1;
      const rootOffsetX = sideSign * 0.26 * Math.pow(rootMask, 1.35);
      const pinchCenter = 1.0 - 0.48 * Math.exp(-Math.pow(v.x / 0.22, 2)) * rootMask;
      const rootTaperX = 1.0 - 0.46 * Math.pow(rootMask, 1.25);
      const rootTaperZ = 1.0 - 0.48 * Math.pow(rootMask, 1.15);

      const scaleXZ = (0.78 + 0.16 * crownMask) * squircle * waistPinch;
      let nx = v.x * scaleXZ * rootTaperX + rootOffsetX;
      let nz = v.z * scaleXZ * 0.82 * rootTaperZ * pinchCenter;
      let ny = y * 1.14 + cuspWave + topFlatten;

      // Softly round off root tips cleanly
      if (y < -0.55) {
        ny += 0.12 * Math.pow(Math.abs(y + 0.55), 1.5) * (1 - Math.abs(v.x) * 0.3);
      }

      // Subtle organic smoothing
      const micro = 1.0 + 0.015 * Math.sin(angle * 2.0 + y * 2.0);
      pos.setXYZ(i, nx * micro, ny, nz * micro);
    }

    geo.computeVertexNormals();
    return geo;
  }

  async _buildToothSculpture(assetLoader) {
    this.toothAssembly = new THREE.Group();
    this.group.add(this.toothAssembly);

    const customModel = await assetLoader.loadModel(CLINIC_CONFIG.assets.heroToothModelUrl);
    if (customModel) {
      customModel.scale.setScalar(1.25);
      this.toothAssembly.add(customModel);
    } else {
      const toothGeo = this._createAbstractToothGeometry();
      const enamelMat = new THREE.MeshPhysicalMaterial({
        color: 0xedf6fb,
        roughness: 0.1,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        sheen: 0.9,
        sheenRoughness: 0.28,
        sheenColor: new THREE.Color('#4fd1c5'),
        emissive: new THREE.Color('#0c1f30'),
        emissiveIntensity: 0.22,
      });

      this.toothMesh = new THREE.Mesh(toothGeo, enamelMat);
      this.toothMesh.scale.setScalar(0.95);
      this.toothAssembly.add(this.toothMesh);

      // Soft frosted aqua glass aura shell / optical halo rings around tooth
      const ringMat = new THREE.MeshStandardMaterial({
        color: 0x4fd1c5,
        emissive: 0x4fd1c5,
        emissiveIntensity: 0.42,
        metalness: 0.65,
        roughness: 0.2,
        transparent: true,
        opacity: 0.72,
      });
      const glassRingMat = new THREE.MeshPhysicalMaterial({
        color: 0xb2f5ea,
        roughness: 0.08,
        metalness: 0.1,
        transmission: 0.85,
        thickness: 0.3,
        ior: 1.45,
        transparent: true,
        opacity: 0.55,
      });

      const specs = [
        { r: 1.38, tube: 0.011, mat: ringMat, rot: [0.55, 0.25, 0.3] },
        { r: 1.66, tube: 0.014, mat: glassRingMat, rot: [-0.42, 0.65, -0.25] },
        { r: 1.94, tube: 0.008, mat: ringMat, rot: [0.95, -0.35, 0.4] },
      ];

      const pearlGeo = new THREE.SphereGeometry(0.036, 12, 12);
      const pearlMat = new THREE.MeshBasicMaterial({ color: 0x81e6d9 });

      specs.forEach((spec, idx) => {
        const ringGrp = new THREE.Group();
        const torus = new THREE.Mesh(new THREE.TorusGeometry(spec.r, spec.tube, 14, 96), spec.mat);
        ringGrp.add(torus);

        // Two subtle orbiting aqua light nodes on the halo ring
        for (let n = 0; n < 2; n++) {
          const a = n * Math.PI + idx * 0.9;
          const node = new THREE.Mesh(pearlGeo, pearlMat);
          node.position.set(Math.cos(a) * spec.r, Math.sin(a) * spec.r, 0);
          ringGrp.add(node);
        }

        ringGrp.rotation.set(...spec.rot);
        this.toothAssembly.add(ringGrp);
        this.haloRings.push(ringGrp);
      });

      // Local subtle aqua underglow behind the abstract tooth
      const toothGlow = new THREE.PointLight(0x4fd1c5, 9, 9, 1.8);
      toothGlow.position.set(0.2, -0.4, 0.8);
      this.toothAssembly.add(toothGlow);
    }

    this.toothAssembly.rotation.set(0.14, -0.28, -0.06);
  }

  _buildFloatingLightParticles(scene) {
    const count = 1600;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const seeds = new Float32Array(count);

    const palette = [
      new THREE.Color('#4FD1C5'),
      new THREE.Color('#81E6D9'),
      new THREE.Color('#E2F5F4'),
      new THREE.Color('#38B2AC'),
    ];

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const spread = 12 + (i % 7) * 1.4;
      positions[i3] = (Math.random() - 0.5) * spread * 1.35;
      positions[i3 + 1] = (Math.random() - 0.5) * 11;
      // Distributed gently along the entire camera scroll spline
      positions[i3 + 2] = 4.5 - Math.random() * 82;

      const c = palette[i % palette.length];
      colors[i3] = c.r;
      colors[i3 + 1] = c.g;
      colors[i3 + 2] = c.b;

      scales[i] = 0.45 + Math.random() * 1.35;
      seeds[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    this.particleMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
        uMouse: { value: new THREE.Vector2(0, 0) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPixelRatio;
        uniform vec2 uMouse;
        attribute vec3 aColor;
        attribute float aScale;
        attribute float aSeed;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vColor = aColor;
          vec3 pos = position;

          pos.x += sin(uTime * 0.28 + aSeed) * 0.28 + uMouse.x * (0.2 + aScale * 0.12);
          pos.y += cos(uTime * 0.34 + aSeed * 1.3) * 0.24 + uMouse.y * (0.16 + aScale * 0.1);
          pos.z += sin(uTime * 0.2 + aSeed * 0.7) * 0.18;

          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPos;

          float dist = max(-mvPos.z, 0.8);
          gl_PointSize = clamp((aScale * 24.0 * uPixelRatio) / dist, 1.5, 22.0);
          vAlpha = smoothstep(32.0, 2.5, dist) * (0.35 + 0.45 * sin(uTime * 0.9 + aSeed));
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float glow = pow(1.0 - d * 2.0, 2.4);
          gl_FragColor = vec4(vColor, glow * vAlpha);
        }
      `,
    });

    this.lightParticles = new THREE.Points(geo, this.particleMat);
    scene.add(this.lightParticles);
  }

  _buildScrollLightStations(scene) {
    this.stationsGroup = new THREE.Group();
    scene.add(this.stationsGroup);

    const aquaWireMat = new THREE.MeshStandardMaterial({
      color: 0x4fd1c5,
      emissive: 0x1d4e56,
      emissiveIntensity: 0.45,
      metalness: 0.8,
      roughness: 0.2,
      transparent: true,
      opacity: 0.42,
    });

    const prismMat = new THREE.MeshPhysicalMaterial({
      color: 0xdcf7f5,
      roughness: 0.08,
      metalness: 0.05,
      transmission: 0.82,
      thickness: 0.4,
      ior: 1.48,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.65,
    });

    // Subtle geometric optical rings spaced cleanly along camera corridor
    const zPositions = [-14, -24, -36, -48, -60, -70];
    zPositions.forEach((zPos, i) => {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(2.6 + (i % 2) * 0.65, 0.012, 12, 84),
        aquaWireMat
      );
      ring.position.set(i % 2 === 0 ? -1.4 : 1.5, (i % 3 - 1) * 0.35, zPos);
      ring.rotation.set(0.25 * i, 0.4 * i, i * 0.3);
      this.stationsGroup.add(ring);
      this.stationRings.push(ring);
    });

    // Minimal refractive crystal octahedrons / enamel facets
    const prismGeo = new THREE.OctahedronGeometry(0.22, 0);
    for (let i = 0; i < 12; i++) {
      const prism = new THREE.Mesh(prismGeo, prismMat);
      const side = i % 2 === 0 ? -1 : 1;
      prism.position.set(
        side * (1.8 + (i % 3) * 0.75),
        ((i % 5) - 2) * 0.55,
        -10 - i * 5.2
      );
      prism.scale.setScalar(0.65 + (i % 3) * 0.3);
      this.stationsGroup.add(prism);
      this.floatingPrisms.push({
        mesh: prism,
        basePos: prism.position.clone(),
        phase: i * 0.8,
      });
    }
  }

  update(elapsed, delta, mouse, scrollProgress, reducedMotion) {
    // Spring-damped mouse parallax for hero sculpture
    const targetX = reducedMotion ? 0 : mouse.x * 0.28;
    const targetY = reducedMotion ? 0 : mouse.y * 0.2;
    const stiffness = 12;
    const damping = 5.5;

    this.springVel.x += ((targetX - this.springOffset.x) * stiffness - this.springVel.x * damping) * delta;
    this.springVel.y += ((targetY - this.springOffset.y) * stiffness - this.springVel.y * damping) * delta;
    this.springOffset.addScaledVector(this.springVel, delta);

    const scrollLift = scrollProgress * 1.4;
    this.group.position.x = 1.42 + this.springOffset.x;
    this.group.position.y =
      0.04 + this.springOffset.y + (reducedMotion ? 0 : Math.sin(elapsed * 0.85) * 0.08) + scrollLift;

    if (this.toothAssembly && !reducedMotion) {
      this.toothAssembly.rotation.y =
        -0.28 + Math.sin(elapsed * 0.38) * 0.22 + mouse.x * 0.34 + scrollProgress * 1.8;
      this.toothAssembly.rotation.x = 0.14 + Math.cos(elapsed * 0.32) * 0.07 - mouse.y * 0.22;
    }

    if (!reducedMotion) {
      for (let i = 0; i < this.haloRings.length; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        this.haloRings[i].rotation.z += delta * 0.18 * dir;
        this.haloRings[i].rotation.y += delta * 0.12 * (i === 1 ? -1 : 1);
      }

      for (let i = 0; i < this.stationRings.length; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        this.stationRings[i].rotation.z = i * 0.3 + elapsed * 0.08 * dir + scrollProgress * 3.0 * dir;
      }

      for (let i = 0; i < this.floatingPrisms.length; i++) {
        const item = this.floatingPrisms[i];
        item.mesh.position.y = item.basePos.y + Math.sin(elapsed * 0.7 + item.phase) * 0.22;
        item.mesh.rotation.x += delta * 0.22;
        item.mesh.rotation.y += delta * 0.3;
      }
    }

    if (this.particleMat) {
      this.particleMat.uniforms.uTime.value = reducedMotion ? 0 : elapsed;
      this.particleMat.uniforms.uMouse.value.copy(mouse);
    }
  }
}
