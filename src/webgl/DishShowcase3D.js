import * as THREE from 'three';
import { RESTAURANT_CONFIG } from '../config/restaurant.js';

/**
 * Scene 3: 6 Sculptural 3D Signature Dish Pedestals + Flowing Sauce Ribbon
 * ----------------------------------------------------------------------------
 * Positioned along the horizontal camera glide path. As the user scrolls across
 * the 6 courses, a continuous copper/saffron spline ribbon connects the pedestals
 * while the active dish pedestal tilts forward and scales up smoothly.
 */
export class DishShowcase3D {
  constructor(scene, assetLoader) {
    this.group = new THREE.Group();
    this.group.position.set(0, -0.35, -20);
    scene.add(this.group);

    this.plates = [];
    this._buildPlates(assetLoader);
  }

  async _buildPlates(assetLoader) {
    const dishes = RESTAURANT_CONFIG.dishes;
    const spacing = 3.2;
    const startX = -((dishes.length - 1) * spacing) * 0.5;
    const ribbonPoints = [];

    for (let i = 0; i < dishes.length; i++) {
      const dish = dishes[i];
      const plateGroup = new THREE.Group();
      const px = startX + i * spacing;
      const py = i % 2 === 0 ? 0.35 : -0.25;
      const pz = (i % 3) * -0.9;

      plateGroup.position.set(px, py, pz);
      this.group.add(plateGroup);
      ribbonPoints.push(new THREE.Vector3(px, py - 0.15, pz - 0.35));

      const customModel = await assetLoader.loadModel(dish.modelUrl);
      if (customModel) {
        customModel.scale.setScalar(0.85);
        plateGroup.add(customModel);
      } else {
        const plateGeo = new THREE.CylinderGeometry(0.92, 0.52, 0.14, 48);
        const plateMat = new THREE.MeshPhysicalMaterial({
          color: 0x171412,
          roughness: 0.22,
          metalness: 0.18,
          clearcoat: 0.85,
        });
        const plateMesh = new THREE.Mesh(plateGeo, plateMat);
        plateGroup.add(plateMesh);

        const accentColor = new THREE.Color(dish.palette?.primary || '#e28735');
        const coreGeo = new THREE.IcosahedronGeometry(0.28, 2);
        const coreMat = new THREE.MeshPhysicalMaterial({
          color: accentColor,
          roughness: 0.18,
          metalness: 0.3,
          clearcoat: 1.0,
          emissive: accentColor.clone().multiplyScalar(0.32),
        });
        const coreMesh = new THREE.Mesh(coreGeo, coreMat);
        coreMesh.position.y = 0.22;
        coreMesh.scale.set(1.15, 0.72, 1.15);
        plateGroup.add(coreMesh);

        const haloGeo = new THREE.TorusGeometry(1.05, 0.016, 12, 64);
        const haloMat = new THREE.MeshStandardMaterial({
          color: 0xd99a4e,
          metalness: 0.9,
          roughness: 0.22,
        });
        const halo = new THREE.Mesh(haloGeo, haloMat);
        halo.rotation.x = Math.PI * 0.48;
        plateGroup.add(halo);
      }

      plateGroup.rotation.x = 0.35;
      this.plates.push({ group: plateGroup, baseY: py, phase: i * 0.9, currentScale: 1 });
    }

    // Continuous copper sauce ribbon weaving behind the 6 courses
    const curve = new THREE.CatmullRomCurve3(ribbonPoints);
    const ribbonGeo = new THREE.TubeGeometry(curve, 96, 0.032, 10, false);
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: 0xe28735,
      metalness: 0.88,
      roughness: 0.2,
      emissive: 0x451805,
      emissiveIntensity: 0.5,
    });
    this.ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
    this.group.add(this.ribbon);
  }

  update(elapsed, scrollProgress = 0, reducedMotion = false) {
    if (reducedMotion) return;

    // Map global scroll across Scene 3 (~0.10..0.24) to active dish index 0..5
    const localDish = THREE.MathUtils.clamp((scrollProgress - 0.1) / 0.14, 0, 1) * 5.0;

    for (let i = 0; i < this.plates.length; i++) {
      const p = this.plates[i];
      const dist = Math.abs(i - localDish);
      const focus = Math.max(0, 1 - dist * 0.75);

      const targetScale = 0.88 + focus * 0.48;
      p.currentScale += (targetScale - p.currentScale) * 0.08;
      p.group.scale.setScalar(p.currentScale);

      p.group.rotation.y = elapsed * (0.25 + (i % 2) * 0.08) + p.phase + focus * 0.8;
      p.group.rotation.x = 0.32 + focus * 0.24;
      p.group.position.y = p.baseY + Math.sin(elapsed * 1.1 + p.phase) * 0.12 + focus * 0.28;
    }

    if (this.ribbon) {
      this.ribbon.rotation.x = Math.sin(elapsed * 0.4) * 0.06;
    }
  }
}
