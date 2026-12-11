import * as THREE from 'three';
import { RESTAURANT_CONFIG } from '../config/restaurant.js';
import { createSpiceSwirlMaterial } from './shaders/spiceSwirlShader.js';
import { createSteamMaterial } from './shaders/steamShader.js';
import { createMorphBlobMaterial } from './shaders/morphBlobShader.js';

/**
 * Scene 1 (Hero) & Scene 2 (Intro) — Mind-Blowing Culinary 3D Installation
 * ----------------------------------------------------------------------------
 * Hero: Living GLSL Liquid-Gold Morphing Orb + 3-Axis Copper Gyroscope Rings
 * + Glossy Stoneware Plate + Refractive Glass Cloche + Rising Steam +
 * Floating Wine Glass, Cutlery, Chilies, Lemons, Coffee Beans & Herbs.
 * Intro: Sweeping Helical Copper/Saffron Warp Ribbons + Ingredient Tunnel.
 */
export class HeroObjects {
  constructor(scene, assetLoader, { isMobile = false, pixelRatio = 1 } = {}) {
    this.isMobile = isMobile;
    this.baseX = isMobile ? 0.0 : 1.35;
    this.baseY = isMobile ? 0.55 : -0.05;
    this.group = new THREE.Group();
    this.group.position.set(this.baseX, this.baseY, isMobile ? -1.1 : 0);
    scene.add(this.group);

    this.floatingItems = [];
    this.gyroRings = [];
    this.springOffset = new THREE.Vector2(0, 0);
    this.springVel = new THREE.Vector2(0, 0);

    this._buildHeroPlateAndCloche(assetLoader, isMobile);
    this._buildCulinaryFloaters(scene, isMobile);
    this._buildIntroHelixTunnel(scene, isMobile);
    this._buildAmbientSpices(scene, isMobile, pixelRatio);
  }

  async _buildHeroPlateAndCloche(assetLoader, isMobile) {
    this.plateAssembly = new THREE.Group();
    this.group.add(this.plateAssembly);

    const customModel = await assetLoader.loadModel(RESTAURANT_CONFIG.assets.heroModelUrl);
    if (customModel) {
      customModel.scale.setScalar(1.3);
      this.plateAssembly.add(customModel);
    } else {
      // Glossy dark stoneware hero plate
      const platePts = [
        new THREE.Vector2(0.0, -0.18),
        new THREE.Vector2(0.85, -0.14),
        new THREE.Vector2(1.18, -0.04),
        new THREE.Vector2(1.42, 0.04),
        new THREE.Vector2(1.44, 0.0),
        new THREE.Vector2(1.02, -0.09),
        new THREE.Vector2(0.0, -0.21),
      ];
      const plateMat = new THREE.MeshPhysicalMaterial({
        color: 0x17120e,
        roughness: 0.14,
        metalness: 0.25,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
      });
      const plateMesh = new THREE.Mesh(
        new THREE.LatheGeometry(platePts, isMobile ? 36 : 64),
        plateMat
      );
      this.plateAssembly.add(plateMesh);

      // Living Liquid-Gold Saffron Morphing Sculpture hovering above plate
      this.morphMat = createMorphBlobMaterial();
      const orbGeo = new THREE.IcosahedronGeometry(0.68, isMobile ? 18 : 34);
      this.morphOrb = new THREE.Mesh(orbGeo, this.morphMat);
      this.morphOrb.position.y = 0.56;
      this.plateAssembly.add(this.morphOrb);

      // 3-Axis Illuminated Copper Gyroscope Rings studded with Amber Pearls
      const copperMat = new THREE.MeshStandardMaterial({
        color: 0xe28a3e,
        metalness: 0.92,
        roughness: 0.18,
      });
      const pearlMat = new THREE.MeshStandardMaterial({
        color: 0xffd7a3,
        emissive: 0xe28735,
        emissiveIntensity: 1.5,
        roughness: 0.15,
      });
      const pearlGeo = new THREE.SphereGeometry(0.055, 12, 12);

      const ringRadii = [1.48, 1.72, 1.96];
      for (let r = 0; r < ringRadii.length; r++) {
        const ringGrp = new THREE.Group();
        ringGrp.position.y = 0.45;
        const torus = new THREE.Mesh(
          new THREE.TorusGeometry(ringRadii[r], 0.016, 12, isMobile ? 48 : 88),
          copperMat
        );
        ringGrp.add(torus);

        for (let p = 0; p < 3; p++) {
          const a = (p / 3) * Math.PI * 2 + r * 0.7;
          const pearl = new THREE.Mesh(pearlGeo, pearlMat);
          pearl.position.set(Math.cos(a) * ringRadii[r], Math.sin(a) * ringRadii[r], 0);
          ringGrp.add(pearl);
        }

        ringGrp.rotation.set(0.45 + r * 0.45, r * 0.6, r * 0.35);
        this.plateAssembly.add(ringGrp);
        this.gyroRings.push(ringGrp);
      }

      // Refractive Glass Cloche Dome floating above the Living Orb
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xfff5e8,
        roughness: 0.04,
        metalness: 0.0,
        transmission: isMobile ? 0 : 0.92,
        transparent: isMobile,
        opacity: isMobile ? 0.25 : 1.0,
        thickness: 0.45,
        ior: 1.5,
        clearcoat: 1.0,
      });
      const clocheGeo = new THREE.SphereGeometry(
        1.14,
        isMobile ? 28 : 48,
        isMobile ? 16 : 28,
        0,
        Math.PI * 2,
        0,
        Math.PI * 0.5
      );
      this.clocheGroup = new THREE.Group();
      this.clocheGroup.position.y = 0.35;
      const clocheDome = new THREE.Mesh(clocheGeo, glassMat);
      const clocheKnob = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 20), copperMat);
      clocheKnob.position.y = 1.18;
      this.clocheGroup.add(clocheDome, clocheKnob);
      this.plateAssembly.add(this.clocheGroup);
    }

    this.plateAssembly.rotation.set(0.32, 0, -0.1);

    // Rising GLSL Steam wisps above the hot hero orb
    this.steamMat = createSteamMaterial();
    const steamGeo = new THREE.PlaneGeometry(1.7, 2.5, 12, 20);
    this.steamGroup = new THREE.Group();
    this.steamGroup.position.set(0, 1.5, 0);
    for (let i = 0; i < 3; i++) {
      const wisp = new THREE.Mesh(steamGeo, this.steamMat);
      wisp.rotation.y = (i * Math.PI) / 3;
      this.steamGroup.add(wisp);
    }
    this.group.add(this.steamGroup);
  }

  _buildCulinaryFloaters(scene, isMobile) {
    this.introGroup = new THREE.Group();
    this.introGroup.position.set(0, 0, -9.5);
    scene.add(this.introGroup);

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffe8cb,
      roughness: 0.04,
      transmission: isMobile ? 0 : 0.9,
      transparent: isMobile,
      opacity: isMobile ? 0.45 : 1.0,
      thickness: 0.5,
      ior: 1.5,
      clearcoat: 1.0,
    });
    const chiliMat = new THREE.MeshPhysicalMaterial({
      color: 0xc92a1e,
      emissive: 0x3b0804,
      emissiveIntensity: 0.4,
      roughness: 0.2,
      clearcoat: 0.85,
    });
    const lemonMat = new THREE.MeshStandardMaterial({
      color: 0xf2bf3f,
      emissive: 0x452d05,
      emissiveIntensity: 0.3,
      roughness: 0.32,
      metalness: 0.05,
    });
    const coffeeMat = new THREE.MeshPhysicalMaterial({
      color: 0x382014,
      roughness: 0.25,
      clearcoat: 0.65,
    });
    const herbMat = new THREE.MeshStandardMaterial({
      color: 0x476634,
      roughness: 0.4,
    });
    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xe28a3e,
      metalness: 0.92,
      roughness: 0.2,
    });

    const chiliGeo = new THREE.ConeGeometry(0.065, 0.38, 12);
    const lemonGeo = new THREE.CylinderGeometry(0.19, 0.19, 0.032, 18);
    const coffeeGeo = new THREE.SphereGeometry(0.085, 14, 14);
    coffeeGeo.scale(1.0, 1.35, 0.72);
    const dropletGeo = new THREE.SphereGeometry(0.095, 18, 18);

    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, -0.22);
    leafShape.quadraticCurveTo(0.12, 0, 0, 0.24);
    leafShape.quadraticCurveTo(-0.12, 0, 0, -0.22);
    const herbGeo = new THREE.ExtrudeGeometry(leafShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
    });

    // Stylized refractive wine glass floating in Hero/Intro
    const winePts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.24, 0.0),
      new THREE.Vector2(0.02, 0.04),
      new THREE.Vector2(0.02, 0.44),
      new THREE.Vector2(0.26, 0.65),
      new THREE.Vector2(0.28, 0.96),
      new THREE.Vector2(0.23, 1.18),
    ];
    const wineGlass = new THREE.Mesh(new THREE.LatheGeometry(winePts, 28), glassMat);
    wineGlass.position.set(-1.85, 0.35, 0.4);
    wineGlass.rotation.z = -0.22;
    this.group.add(wineGlass);
    this.floatingItems.push({
      mesh: wineGlass,
      basePos: wineGlass.position.clone(),
      speed: 0.42,
      phase: 0.7,
      isHeroRing: true,
    });

    // Stylized copper tasting spoon
    const spoonGroup = new THREE.Group();
    const spoonBowl = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), copperMat);
    spoonBowl.scale.set(0.85, 0.35, 1.25);
    const spoonHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.76, 10), copperMat);
    spoonHandle.rotation.x = Math.PI * 0.5;
    spoonHandle.position.z = 0.44;
    spoonGroup.add(spoonBowl, spoonHandle);
    spoonGroup.position.set(1.75, -0.6, 0.65);
    spoonGroup.rotation.set(0.3, -0.5, 0.4);
    this.group.add(spoonGroup);
    this.floatingItems.push({
      mesh: spoonGroup,
      basePos: spoonGroup.position.clone(),
      speed: 0.5,
      phase: 2.1,
      isHeroRing: true,
    });

    const heroCount = isMobile ? 10 : 20;
    for (let i = 0; i < heroCount; i++) {
      const kind = i % 5;
      let mesh;
      if (kind === 0) mesh = new THREE.Mesh(chiliGeo, chiliMat);
      else if (kind === 1) mesh = new THREE.Mesh(lemonGeo, lemonMat);
      else if (kind === 2) mesh = new THREE.Mesh(coffeeGeo, coffeeMat);
      else if (kind === 3) mesh = new THREE.Mesh(herbGeo, herbMat);
      else mesh = new THREE.Mesh(dropletGeo, glassMat);

      const angle = (i / heroCount) * Math.PI * 2;
      const radius = 2.0 + (i % 3) * 0.45;
      const basePos = new THREE.Vector3(
        Math.cos(angle) * radius,
        ((i % 5) - 2) * 0.38,
        Math.sin(angle) * radius * 0.65
      );
      mesh.position.copy(basePos);
      mesh.scale.setScalar(0.88 + (i % 3) * 0.22);
      this.group.add(mesh);
      this.floatingItems.push({
        mesh,
        basePos,
        speed: 0.48 + (i % 4) * 0.18,
        phase: i * 1.15,
        isHeroRing: true,
      });
    }

    const introCount = isMobile ? 10 : 22;
    for (let i = 0; i < introCount; i++) {
      const kind = i % 5;
      let mesh;
      if (kind === 0) mesh = new THREE.Mesh(chiliGeo, chiliMat);
      else if (kind === 1) mesh = new THREE.Mesh(lemonGeo, lemonMat);
      else if (kind === 2) mesh = new THREE.Mesh(coffeeGeo, coffeeMat);
      else if (kind === 3) mesh = new THREE.Mesh(herbGeo, herbMat);
      else mesh = new THREE.Mesh(dropletGeo, glassMat);

      const basePos = new THREE.Vector3(
        Math.sin(i * 1.9) * 3.8,
        Math.cos(i * 2.3) * 2.1,
        ((i / introCount) - 0.5) * 8.0
      );
      mesh.position.copy(basePos);
      mesh.scale.setScalar(1.0 + (i % 3) * 0.3);
      this.introGroup.add(mesh);
      this.floatingItems.push({
        mesh,
        basePos,
        speed: 0.38 + (i % 3) * 0.16,
        phase: i * 0.8,
      });
    }
  }

  /**
   * 3 sweeping helical brushed-copper & glowing saffron ribbons down the Intro corridor.
   */
  _buildIntroHelixTunnel(scene, isMobile) {
    this.helixGroup = new THREE.Group();
    scene.add(this.helixGroup);

    const colors = [0xe28735, 0xf0b36a, 0xb85028];
    const strands = isMobile ? 2 : 3;

    for (let s = 0; s < strands; s++) {
      const pts = [];
      const phase = (s * Math.PI * 2) / strands;
      for (let i = 0; i <= 24; i++) {
        const k = i / 24;
        const angle = k * Math.PI * 3.2 + phase;
        const radius = 2.6 + Math.sin(k * Math.PI) * 1.1;
        pts.push(
          new THREE.Vector3(
            Math.cos(angle) * radius,
            Math.sin(angle) * radius * 0.72,
            -2.5 - k * 11.5
          )
        );
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, isMobile ? 48 : 84, 0.022, 8, false);
      const mat = new THREE.MeshStandardMaterial({
        color: colors[s],
        metalness: 0.88,
        roughness: 0.2,
        emissive: colors[s],
        emissiveIntensity: 0.35,
      });
      this.helixGroup.add(new THREE.Mesh(geo, mat));
    }
  }

  _buildAmbientSpices(scene, isMobile, pixelRatio) {
    const count = isMobile ? 420 : 1400;
    const positions = new Float32Array(count * 3);
    const targetPositions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const randoms = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const palette = [
      new THREE.Color('#e28735'),
      new THREE.Color('#f0b36a'),
      new THREE.Color('#b85d28'),
      new THREE.Color('#fff0d6'),
    ];

    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 18;
      const y = (Math.random() - 0.5) * 12;
      const z = 4 - Math.random() * 52;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      targetPositions[i * 3] = x;
      targetPositions[i * 3 + 1] = y;
      targetPositions[i * 3 + 2] = z;

      scales[i] = 0.6 + Math.random() * 2.0;
      randoms[i] = Math.random();

      const col = palette[i % palette.length];
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aTargetPos', new THREE.BufferAttribute(targetPositions, 3));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geo.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    this.spiceMat = createSpiceSwirlMaterial({
      pixelRatio,
      swirlStrength: 0.25,
      pointScale: 15.0,
    });
    this.spicePoints = new THREE.Points(geo, this.spiceMat);
    scene.add(this.spicePoints);
  }

  update(elapsed, delta, mouse, scrollProgress, reducedMotion = false) {
    const dt = Math.min(delta, 0.05);

    const targetX = reducedMotion ? 0 : mouse.x * 0.55;
    const targetY = reducedMotion ? 0 : mouse.y * 0.38;
    const stiffness = 18;
    const damping = 5.5;

    this.springVel.x += ((targetX - this.springOffset.x) * stiffness - this.springVel.x * damping) * dt;
    this.springVel.y += ((targetY - this.springOffset.y) * stiffness - this.springVel.y * damping) * dt;
    this.springOffset.x += this.springVel.x * dt;
    this.springOffset.y += this.springVel.y * dt;

    this.group.position.x = this.baseX + this.springOffset.x;
    this.group.position.y = this.baseY + this.springOffset.y;

    if (!reducedMotion) {
      const openFactor = THREE.MathUtils.smoothstep(scrollProgress, 0.0, 0.14);

      if (this.morphMat) {
        this.morphMat.uniforms.uTime.value = elapsed;
        this.morphMat.uniforms.uScroll.value = openFactor;
        this.morphMat.uniforms.uMouse.value.set(this.springOffset.x, this.springOffset.y);
      }
      if (this.morphOrb) {
        this.morphOrb.position.y = 0.56 + openFactor * 0.45;
        this.morphOrb.scale.setScalar(1.0 + openFactor * 0.25);
      }

      if (this.plateAssembly) {
        this.plateAssembly.rotation.y = elapsed * 0.2 + this.springOffset.x * 0.45 + openFactor * 1.8;
      }

      // 3-Axis Copper Gyroscope Rings open wide like a warp portal on scroll
      for (let r = 0; r < this.gyroRings.length; r++) {
        const ring = this.gyroRings[r];
        const dir = r % 2 === 0 ? 1 : -1;
        ring.rotation.x = 0.45 + r * 0.45 + elapsed * 0.35 * dir + openFactor * 1.4 * dir;
        ring.rotation.y = r * 0.6 + elapsed * 0.48 * dir;
        ring.scale.setScalar(1.0 + openFactor * (0.45 + r * 0.15));
      }

      if (this.clocheGroup) {
        this.clocheGroup.position.y = 0.35 + Math.sin(elapsed * 0.9) * 0.06 + openFactor * 2.5;
        this.clocheGroup.rotation.z = openFactor * 0.36;
        this.clocheGroup.scale.setScalar(1.0 - openFactor * 0.22);
      }
      if (this.introGroup) {
        this.introGroup.rotation.z = scrollProgress * 4.8;
      }
      if (this.helixGroup) {
        this.helixGroup.rotation.z = -elapsed * 0.15 - scrollProgress * 7.5;
      }
      if (this.steamMat) {
        this.steamMat.uniforms.uTime.value = elapsed;
        this.steamMat.uniforms.uIntensity.value = 1.0 + openFactor * 1.1;
      }

      for (let i = 0; i < this.floatingItems.length; i++) {
        const item = this.floatingItems[i];
        const radialExpand = item.isHeroRing ? 1.0 + openFactor * 1.45 : 1.0;
        item.mesh.position.x = item.basePos.x * radialExpand;
        item.mesh.position.z = item.basePos.z * radialExpand;
        item.mesh.position.y =
          item.basePos.y * radialExpand + Math.sin(elapsed * item.speed + item.phase) * 0.18;
        item.mesh.rotation.x += dt * 0.35 * item.speed;
        item.mesh.rotation.y += dt * 0.45 * item.speed;
      }
    }

    if (this.spiceMat) {
      this.spiceMat.uniforms.uTime.value = reducedMotion ? 0 : elapsed;
      this.spiceMat.uniforms.uMouse.value.set(this.springOffset.x, this.springOffset.y);
      this.spiceMat.uniforms.uScroll.value = scrollProgress;
    }
  }
}
