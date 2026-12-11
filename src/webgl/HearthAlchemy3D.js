import * as THREE from 'three';
import { createHearthFlameMaterial } from './shaders/hearthFlameShader.js';

/**
 * Scene 3.5: "THE HEARTH & ALCHEMY" (Scroll-Driven Exploded 3D Culinary Sculpture)
 * ----------------------------------------------------------------------------
 * Runs directly on the single persistent `#webgl-canvas` (zero extra WebGL
 * context, zero external texture wait, never renders black).
 * As the user scrolls (`0..1`), a 5-layer fine-dining dish deconstructs into
 * suspended gastronomic layers above a flickering GLSL hearth flame core, then
 * re-converges seamlessly into Our Philosophy.
 */
export class HearthAlchemy3D {
  constructor(scene, { isMobile = false, reducedMotion = false } = {}) {
    this.isMobile = isMobile;
    this.reducedMotion = reducedMotion;

    this.origin = new THREE.Vector3(isMobile ? 0.0 : 1.15, isMobile ? 0.55 : 0.0, -28.0);
    this.root = new THREE.Group();
    this.root.position.copy(this.origin);
    scene.add(this.root);

    this.layers = [];
    this.orbitItems = [];
    this._v1 = new THREE.Vector3();
    this._quat = new THREE.Quaternion();
    this._euler = new THREE.Euler();
    this._scale = new THREE.Vector3(1, 1, 1);
    this._mat4 = new THREE.Matrix4();

    this._buildExplodedLayers();
    this._buildSunburstAndFilaments();
    this._buildHearthFlame();
    this._buildOrbitingSpices();
  }

  _buildSunburstAndFilaments() {
    // 12-Blade Rotating Copper Culinary Mandala behind the exploding layers
    this.mandalaGroup = new THREE.Group();
    this.mandalaGroup.position.set(0, 0.25, -1.6);
    this.root.add(this.mandalaGroup);

    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xe28735,
      metalness: 0.9,
      roughness: 0.2,
      emissive: 0x451704,
      emissiveIntensity: 0.4,
    });
    const bladeGeo = new THREE.ConeGeometry(0.08, 2.35, 6);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.position.set(Math.cos(a) * 1.45, Math.sin(a) * 1.45, 0);
      blade.rotation.z = a - Math.PI * 0.5;
      this.mandalaGroup.add(blade);
    }

    // 4 Molten Gold Caramel / Honey Filaments spiraling around layers
    this.filamentGroup = new THREE.Group();
    this.root.add(this.filamentGroup);
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf5c478,
      metalness: 0.85,
      roughness: 0.15,
      emissive: 0x803e0b,
      emissiveIntensity: 0.5,
    });
    for (let f = 0; f < 4; f++) {
      const pts = [];
      const phase = (f * Math.PI) / 2;
      for (let s = 0; s <= 18; s++) {
        const k = s / 18;
        const a = k * Math.PI * 2.2 + phase;
        const r = 0.72 + Math.sin(k * Math.PI) * 0.65;
        pts.push(new THREE.Vector3(Math.cos(a) * r, (k - 0.5) * 2.4, Math.sin(a) * r));
      }
      const tube = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 42, 0.014, 6, false);
      this.filamentGroup.add(new THREE.Mesh(tube, goldMat));
    }
  }

  _buildExplodedLayers() {
    const obsidianMat = new THREE.MeshPhysicalMaterial({
      color: 0x171310,
      roughness: 0.18,
      metalness: 0.24,
      clearcoat: 0.9,
    });
    const saffronMat = new THREE.MeshPhysicalMaterial({
      color: 0xe28735,
      roughness: 0.16,
      metalness: 0.2,
      clearcoat: 1.0,
      emissive: 0x5c2206,
      emissiveIntensity: 0.55,
    });
    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xd9823b,
      metalness: 0.92,
      roughness: 0.2,
    });
    const herbMat = new THREE.MeshStandardMaterial({
      color: 0x456133,
      roughness: 0.42,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffe4be,
      roughness: 0.05,
      transmission: this.isMobile ? 0 : 0.88,
      ior: 1.48,
      thickness: 0.45,
      clearcoat: 1.0,
    });

    // Layer 0: Stoneware base plate + copper foot ring
    const layer0 = new THREE.Group();
    const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 0.92, 0.14, 48), obsidianMat);
    const footHalo = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.02, 12, 72), copperMat);
    footHalo.rotation.x = Math.PI * 0.5;
    layer0.add(basePlate, footHalo);
    this._addLayer(layer0, -0.55, -1.35, 1.0);

    // Layer 1: Golden saffron reduction ring + glossy oil droplets
    const layer1 = new THREE.Group();
    const sauceRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.12, 18, 64), saffronMat);
    sauceRing.rotation.x = Math.PI * 0.5;
    layer1.add(sauceRing);
    const dropGeo = new THREE.SphereGeometry(0.085, 14, 14);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const drop = new THREE.Mesh(dropGeo, glassMat);
      drop.position.set(Math.cos(a) * 1.18, 0.05, Math.sin(a) * 1.18);
      layer1.add(drop);
    }
    this._addLayer(layer1, -0.2, -0.6, -1.2);

    // Layer 2: Triad of seared medallions
    const layer2 = new THREE.Group();
    const medGeo = new THREE.CylinderGeometry(0.32, 0.36, 0.2, 24);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const med = new THREE.Mesh(medGeo, i === 0 ? saffronMat : obsidianMat);
      med.position.set(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55);
      layer2.add(med);
    }
    this._addLayer(layer2, 0.12, 0.2, 1.4);

    // Layer 3: Botanical herb & citrus garnish crown
    const layer3 = new THREE.Group();
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, -0.2);
    leafShape.quadraticCurveTo(0.11, 0, 0, 0.22);
    leafShape.quadraticCurveTo(-0.11, 0, 0, -0.2);
    const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
    });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const leaf = new THREE.Mesh(leafGeo, herbMat);
      leaf.position.set(Math.cos(a) * 0.52, 0, Math.sin(a) * 0.52);
      leaf.rotation.set(0.75, a, 0.3);
      layer3.add(leaf);
    }
    this._addLayer(layer3, 0.36, 0.95, -1.6);

    // Layer 4: Brushed-copper aroma halo + glass finial sphere
    const layer4 = new THREE.Group();
    const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.018, 12, 72), copperMat);
    crownHalo.rotation.x = Math.PI * 0.5;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 24), glassMat);
    finial.position.y = 0.16;
    layer4.add(crownHalo, finial);
    this._addLayer(layer4, 0.58, 1.65, 1.8);

    this.root.rotation.set(0.28, 0, -0.1);
  }

  _addLayer(group, restY, explodeOffsetY, spinDir) {
    group.position.y = restY;
    this.root.add(group);
    this.layers.push({ group, restY, explodeOffsetY, spinDir });
  }

  _buildHearthFlame() {
    this.flameMat = createHearthFlameMaterial();
    const flameGeo = new THREE.PlaneGeometry(1.9, 2.2, 12, 20);
    this.flameGroup = new THREE.Group();
    this.flameGroup.position.set(0, -0.1, 0);

    for (let i = 0; i < 3; i++) {
      const plane = new THREE.Mesh(flameGeo, this.flameMat);
      plane.rotation.y = (i * Math.PI) / 3;
      this.flameGroup.add(plane);
    }
    this.root.add(this.flameGroup);

    this.hearthLight = new THREE.PointLight(0xff8c2b, 16, 16, 1.5);
    this.hearthLight.position.set(0, 0.4, 0.6);
    this.root.add(this.hearthLight);
  }

  _buildOrbitingSpices() {
    const count = this.isMobile ? 16 : 36;
    const geo = new THREE.IcosahedronGeometry(0.065, 1);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xf0b36a,
      emissive: 0x9c3d0d,
      emissiveIntensity: 0.65,
      roughness: 0.28,
      metalness: 0.35,
    });

    this.spiceInst = new THREE.InstancedMesh(geo, mat, count);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = 1.65 + (i % 4) * 0.45;
      this.orbitItems.push({
        angle: a,
        radius: r,
        y: ((i % 5) - 2) * 0.42,
        speed: 0.35 + (i % 4) * 0.14,
        scale: 0.6 + (i % 3) * 0.38,
      });
    }
    this.root.add(this.spiceInst);
  }

  applyCameraChoreography(localProgress, camPosOut, lookAtOut, mouse) {
    const p = THREE.MathUtils.clamp(localProgress, 0, 1);
    const orbitAngle = THREE.MathUtils.lerp(-0.45, 0.55, p);
    const radius = THREE.MathUtils.lerp(6.4, 4.6, Math.sin(p * Math.PI));
    const px = this.reducedMotion ? 0 : mouse.x * 0.25;
    const py = this.reducedMotion ? 0 : mouse.y * 0.16;

    camPosOut.set(
      this.origin.x - 0.8 + Math.sin(orbitAngle) * radius + px,
      this.origin.y + 0.55 + Math.sin(p * Math.PI) * 0.4 + py,
      this.origin.z + Math.cos(orbitAngle) * radius
    );
    lookAtOut.set(this.origin.x - 0.35, this.origin.y + 0.15, this.origin.z);
  }

  update(elapsed, mouse, alchemyProgress = 0, reducedMotion = false) {
    const p = THREE.MathUtils.clamp(alchemyProgress, 0, 1);
    // Explode smoothly on scroll 0 -> 0.5, then re-converge 0.5 -> 1.0
    const explodeAmount = Math.sin(p * Math.PI);

    for (let i = 0; i < this.layers.length; i++) {
      const l = this.layers[i];
      l.group.position.y = l.restY + l.explodeOffsetY * explodeAmount;
      if (!reducedMotion) {
        l.group.rotation.y = elapsed * 0.28 * l.spinDir + p * 3.6 * l.spinDir;
        l.group.rotation.x = mouse.y * 0.12 * (i * 0.2);
        l.group.rotation.z = mouse.x * 0.12 * (i * 0.2);
      }
    }

    if (!reducedMotion) {
      if (this.mandalaGroup) {
        this.mandalaGroup.rotation.z = elapsed * 0.16 + p * 2.4;
        this.mandalaGroup.scale.setScalar(0.85 + explodeAmount * 0.45);
      }
      if (this.filamentGroup) {
        this.filamentGroup.rotation.y = -elapsed * 0.45 - p * 3.2;
        this.filamentGroup.scale.set(1 + explodeAmount * 0.25, 0.55 + explodeAmount * 0.85, 1 + explodeAmount * 0.25);
      }
    }

    if (this.flameMat) {
      this.flameMat.uniforms.uTime.value = reducedMotion ? 0 : elapsed;
      this.flameMat.uniforms.uIntensity.value = 0.85 + explodeAmount * 1.15;
    }

    if (this.hearthLight) {
      this.hearthLight.intensity =
        (12 + explodeAmount * 14) + (reducedMotion ? 0 : Math.sin(elapsed * 7.5) * 2.2);
    }

    if (this.spiceInst && !reducedMotion) {
      for (let i = 0; i < this.orbitItems.length; i++) {
        const it = this.orbitItems[i];
        const a = it.angle + elapsed * it.speed + p * 2.4;
        const r = it.radius * (1 + explodeAmount * 0.38);
        this._v1.set(
          Math.cos(a) * r,
          it.y * (1 + explodeAmount * 0.65) + Math.sin(elapsed * 1.2 + i) * 0.12,
          Math.sin(a) * r
        );
        this._euler.set(elapsed * 0.5 + i, elapsed * 0.7, 0);
        this._quat.setFromEuler(this._euler);
        this._scale.setScalar(it.scale);
        this._mat4.compose(this._v1, this._quat, this._scale);
        this.spiceInst.setMatrixAt(i, this._mat4);
      }
      this.spiceInst.instanceMatrix.needsUpdate = true;
    }
  }
}
