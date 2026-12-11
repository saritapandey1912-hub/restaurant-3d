import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { SCENE_ASSETS } from '../config/assets.js';
import { createSpiceSwirlMaterial } from './shaders/spiceSwirlShader.js';
import { createSteamMaterial } from './shaders/steamShader.js';
import { createLiquidBlobMaterial } from './shaders/liquidBlobShader.js';

/**
 * Signature Scene: "THE ZERO-GRAVITY KITCHEN"
 * ----------------------------------------------------------------------------
 * Lazy-loads when within 1.5x viewport height, disposes when far offscreen.
 * Features:
 * - Astronaut-Chef (GLB or articulated procedural + pleated Chef's Hat)
 * - Glossy reflective visor EnvMap + glowing hero plate + rising steam shader
 * - Flexible tether (TubeGeometry on CatmullRomCurve3) with sway inertia
 * - Zero-G InstancedMesh kitchen utensils/ingredients + cannon-es zero-G physics
 * - Wobbling refractive sauce/water/wine blobs + 20k/5k Spice Nebula + Planets
 * - Soft pointer repulsion, click-to-burst ingredients, and plate hover HUD
 */
export class ZeroGravityKitchen3D {
  constructor(scene, camera, assetLoader, { isMobile = false, pixelRatio = 1, reducedMotion = false } = {}) {
    this.parentScene = scene;
    this.camera = camera;
    this.assetLoader = assetLoader;
    this.isMobile = isMobile;
    this.pixelRatio = pixelRatio;
    this.reducedMotion = reducedMotion;

    const cores = navigator.hardwareConcurrency || 8;
    const mem = navigator.deviceMemory || 8;
    this.isLowEnd = isMobile || cores <= 4 || mem <= 4;

    this.origin = new THREE.Vector3(0, 0, -62);
    this.root = new THREE.Group();
    this.root.position.copy(this.origin);

    this.state = 'idle'; // 'idle' | 'loading' | 'ready' | 'disposed'
    this.localProgress = 0; // 0..1 inside #zero-gravity
    this.flashTriggered = false;

    // Pre-allocated scratch objects (zero-GC loop)
    this._v1 = new THREE.Vector3();
    this._v2 = new THREE.Vector3();
    this._v3 = new THREE.Vector3();
    this._mat4 = new THREE.Matrix4();
    this._quat = new THREE.Quaternion();
    this._euler = new THREE.Euler();
    this._scale = new THREE.Vector3(1, 1, 1);
    this._raycaster = new THREE.Raycaster();
    this._pointerNDC = new THREE.Vector2(0, 0);
    this._timeUniform = { value: 0 };

    this.springRot = new THREE.Vector2(0, 0);
    this.springVel = new THREE.Vector2(0, 0);
    this.tetherLag = new THREE.Vector3(0, 0, 0);

    this.physicsItems = [];
    this.instancedBatches = [];
    this.liquidBlobs = [];
    this.tetherPoints = [
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
    ];
    this.tetherCurve = new THREE.CatmullRomCurve3(this.tetherPoints);

    this.loaderEl = document.getElementById('zero-g-loader');
    this.loaderTextEl = document.getElementById('zero-g-loader-text');
    this.hudEl = document.getElementById('chef-special-hud');
    this.flashEl = document.getElementById('zero-g-flash');
    this.sectionEl = document.getElementById('zero-gravity');

    this._bindInteractions();
  }

  _setLoaderProgress(pct, show = true) {
    if (this.loaderEl) this.loaderEl.hidden = !show;
    if (this.loaderTextEl) {
      this.loaderTextEl.textContent = `PREPARING ORBIT · ${Math.round(pct)}%`;
    }
  }

  async ensureLoaded() {
    if (this.state === 'loading' || this.state === 'ready' || this.reducedMotion) return;
    this.state = 'loading';
    this._setLoaderProgress(12, true);

    this.parentScene.add(this.root);

    // 1. Load environment map & hero dish texture
    this.envRT = await this.assetLoader.loadEnvironmentMap(SCENE_ASSETS.kitchenEnvMapUrl);
    this._setLoaderProgress(40, true);

    this.heroDishTex = await this.assetLoader.loadTexture(SCENE_ASSETS.heroPlateTextureUrl);
    this._setLoaderProgress(62, true);

    // 2. Build Astronaut-Chef, Plate + Tether, Spice Nebula, Planets, Blobs & Zero-G Props
    await this._buildAstronautChef();
    this._setLoaderProgress(78, true);

    this._buildHeroPlateAndTether();
    this._buildSpiceNebulaAndPlanets();
    this._buildLiquidBlobs();
    this._buildInstancedKitchenProps();
    this._buildZeroGPhysics();

    this._setLoaderProgress(100, false);
    this.state = 'ready';
  }

  async _buildAstronautChef() {
    this.astronautGroup = new THREE.Group();
    this.root.add(this.astronautGroup);

    const suitMat = new THREE.MeshPhysicalMaterial({
      color: 0xeae4dc,
      roughness: 0.34,
      metalness: 0.08,
      clearcoat: 0.4,
    });
    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xd9823b,
      metalness: 0.9,
      roughness: 0.22,
    });
    const visorMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e1814,
      metalness: 0.95,
      roughness: 0.04,
      clearcoat: 1.0,
      envMap: this.envRT?.texture || null,
      envMapIntensity: 2.2,
    });
    const toqueMat = new THREE.MeshStandardMaterial({
      color: 0xf7f2ea,
      roughness: 0.65,
      metalness: 0.02,
    });

    const customModel = await this.assetLoader.loadModel(SCENE_ASSETS.astronautModelUrl);
    if (customModel) {
      customModel.scale.setScalar(1.25);
      this.astronautGroup.add(customModel);
    } else {
      // Sculpted torso + life-support backpack
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.56, 8, 20), suitMat);
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.3), suitMat);
      pack.position.set(0, 0.06, -0.36);
      const chestUnit = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.14), copperMat);
      chestUnit.position.set(0, 0.15, 0.4);

      // Helmet + glossy reflective visor
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.35, 28, 28), suitMat);
      helmet.position.set(0, 0.72, 0.02);
      this.visorMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.31, 28, 22, -Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.2, Math.PI * 0.52),
        visorMat
      );
      this.visorMesh.position.set(0, 0.72, 0.08);

      // Articulated arms reaching forward toward the glowing plate
      const armGeo = new THREE.CapsuleGeometry(0.11, 0.44, 6, 12);
      const leftArm = new THREE.Mesh(armGeo, suitMat);
      leftArm.position.set(-0.52, 0.16, 0.28);
      leftArm.rotation.set(-0.95, 0, 0.35);

      const rightArm = new THREE.Mesh(armGeo, suitMat);
      rightArm.position.set(0.52, 0.16, 0.28);
      rightArm.rotation.set(-0.95, 0, -0.35);

      // Zero-G bent legs + copper-trim boots
      const legGeo = new THREE.CapsuleGeometry(0.13, 0.5, 6, 12);
      const leftLeg = new THREE.Mesh(legGeo, suitMat);
      leftLeg.position.set(-0.22, -0.72, -0.08);
      leftLeg.rotation.set(0.32, 0, 0.12);

      const rightLeg = new THREE.Mesh(legGeo, suitMat);
      rightLeg.position.set(0.22, -0.68, 0.08);
      rightLeg.rotation.set(-0.24, 0, -0.14);

      const bootGeo = new THREE.BoxGeometry(0.2, 0.16, 0.32);
      const leftBoot = new THREE.Mesh(bootGeo, copperMat);
      leftBoot.position.set(-0.26, -1.06, -0.14);
      const rightBoot = new THREE.Mesh(bootGeo, copperMat);
      rightBoot.position.set(0.26, -1.02, 0.14);

      this.astronautGroup.add(
        torso,
        pack,
        chestUnit,
        helmet,
        this.visorMesh,
        leftArm,
        rightArm,
        leftLeg,
        rightLeg,
        leftBoot,
        rightBoot
      );
    }

    // Chef's Toque Hat mounted on top of the helmet
    const chefHat = new THREE.Group();
    chefHat.position.set(0, 1.05, 0.02);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.16, 24), toqueMat);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 18), toqueMat);
    puff.scale.set(1.08, 0.82, 1.08);
    puff.position.y = 0.22;
    chefHat.add(band, puff);
    this.astronautGroup.add(chefHat);
  }

  _buildHeroPlateAndTether() {
    this.plateGroup = new THREE.Group();
    this.plateGroup.position.set(0, -0.04, 1.12);
    this.astronautGroup.add(this.plateGroup);

    const plateMat = new THREE.MeshPhysicalMaterial({
      color: 0x181411,
      roughness: 0.16,
      metalness: 0.25,
      clearcoat: 1.0,
      emissive: 0x451b06,
      emissiveIntensity: 0.35,
    });
    const plateMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.36, 0.08, 36), plateMat);
    this.plateGroup.add(plateMesh);

    const dishTopMat = new THREE.MeshStandardMaterial({
      map: this.heroDishTex || null,
      color: this.heroDishTex ? 0xffffff : 0xe28735,
      roughness: 0.3,
      emissive: 0x3b1807,
      emissiveIntensity: 0.3,
    });
    this.heroPlateHitTarget = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.5, 0.04, 32),
      dishTopMat
    );
    this.heroPlateHitTarget.position.y = 0.045;
    this.plateGroup.add(this.heroPlateHitTarget);

    this.plateGlowLight = new THREE.PointLight(0xf0b36a, 4.5, 6, 1.5);
    this.plateGlowLight.position.set(0, 0.35, 0);
    this.plateGroup.add(this.plateGlowLight);

    // Volumetric rising steam shader above the hero dish
    this.steamMat = createSteamMaterial();
    const steamGeo = new THREE.PlaneGeometry(0.95, 1.45, 10, 16);
    for (let i = 0; i < 3; i++) {
      const wisp = new THREE.Mesh(steamGeo, this.steamMat);
      wisp.position.y = 0.72;
      wisp.rotation.y = (i * Math.PI) / 3;
      this.plateGroup.add(wisp);
    }

    // Flexible tether cable connecting suit chest to plate rim
    this.tetherMat = new THREE.MeshStandardMaterial({
      color: 0xd9823b,
      metalness: 0.85,
      roughness: 0.28,
    });
    this.tetherMesh = new THREE.Mesh(
      new THREE.TubeGeometry(this.tetherCurve, 18, 0.018, 6, false),
      this.tetherMat
    );
    this.astronautGroup.add(this.tetherMesh);
  }

  _buildSpiceNebulaAndPlanets() {
    const count = this.isLowEnd ? 5000 : 20000;
    const positions = new Float32Array(count * 3);
    const targetPositions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const randoms = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const saffron = new THREE.Color('#e28735');
    const paprika = new THREE.Color('#c73e1d');
    const turmeric = new THREE.Color('#f5b82e');
    const cream = new THREE.Color('#fff2d6');

    for (let i = 0; i < count; i++) {
      const arm = i % 4;
      const r = 1.6 + Math.pow(Math.random(), 0.75) * 16.5;
      const angle = r * 0.42 + (arm * Math.PI) / 2 + (Math.random() - 0.5) * 0.8;
      const x = Math.cos(angle) * r;
      const y = (Math.random() - 0.5) * (3.2 + r * 0.35);
      const z = Math.sin(angle) * r - 4.0;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      targetPositions[i * 3] = x;
      targetPositions[i * 3 + 1] = y;
      targetPositions[i * 3 + 2] = z;

      scales[i] = 0.5 + Math.random() * 1.9;
      randoms[i] = Math.random();

      const pick = i % 10;
      const c = pick < 4 ? saffron : pick < 7 ? paprika : pick < 9 ? turmeric : cream;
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

    this.nebulaMat = createSpiceSwirlMaterial({
      pixelRatio: this.pixelRatio,
      swirlStrength: 0.32,
      pointScale: 16.0,
    });
    this.nebulaPoints = new THREE.Points(geo, this.nebulaMat);
    this.root.add(this.nebulaPoints);

    // Tandoori-orange planet with Saturn-like Spice Ring & Matcha-green moon
    const tandooriMat = new THREE.MeshStandardMaterial({
      color: 0xd85722,
      emissive: 0x6e1f08,
      emissiveIntensity: 0.75,
      roughness: 0.58,
    });
    this.tandooriPlanet = new THREE.Mesh(new THREE.SphereGeometry(2.3, 32, 32), tandooriMat);
    this.tandooriPlanet.position.set(-7.8, 3.2, -11.5);
    this.root.add(this.tandooriPlanet);

    const saturnRing = new THREE.Mesh(
      new THREE.RingGeometry(2.9, 4.3, 64),
      new THREE.MeshBasicMaterial({
        color: 0xf0b36a,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45,
      })
    );
    saturnRing.rotation.set(Math.PI * 0.42, 0.28, 0);
    this.tandooriPlanet.add(saturnRing);

    const matchaMat = new THREE.MeshStandardMaterial({
      color: 0x6a994e,
      emissive: 0x223b18,
      emissiveIntensity: 0.5,
      roughness: 0.62,
    });
    this.matchaMoon = new THREE.Mesh(new THREE.SphereGeometry(0.95, 24, 24), matchaMat);
    this.matchaMoon.position.set(6.8, -2.5, -8.5);
    this.root.add(this.matchaMoon);

    // Floating Golden Cutlery Constellation orbiting the Astronaut-Chef
    this.cutleryOrbit = new THREE.Group();
    this.root.add(this.cutleryOrbit);
    const cutleryMat = new THREE.MeshStandardMaterial({
      color: 0xf0b36a,
      metalness: 0.92,
      roughness: 0.18,
    });
    const knifeShape = new THREE.Shape();
    knifeShape.moveTo(0, -0.5);
    knifeShape.lineTo(0.06, -0.5);
    knifeShape.lineTo(0.08, 0.55);
    knifeShape.quadraticCurveTo(0.0, 0.78, -0.04, 0.52);
    knifeShape.closePath();
    const knife = new THREE.Mesh(
      new THREE.ExtrudeGeometry(knifeShape, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005 }),
      cutleryMat
    );
    knife.position.set(2.35, 0.9, 0.6);
    knife.rotation.set(0.4, 0.3, -0.5);
    this.cutleryOrbit.add(knife);

    const ladleBowl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), cutleryMat);
    ladleBowl.material = cutleryMat;
    const ladleHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 1.0, 10), cutleryMat);
    ladleHandle.position.y = 0.5;
    const ladle = new THREE.Group();
    ladle.add(ladleBowl, ladleHandle);
    ladle.position.set(-2.45, -0.65, 0.9);
    ladle.rotation.set(-0.3, 0.5, 0.4);
    this.cutleryOrbit.add(ladle);
  }

  _buildLiquidBlobs() {
    const configs = [
      { color: '#7a1220', pos: [-1.45, 0.7, 0.5], r: 0.24, seed: 1.1 },  // wine
      { color: '#d87e28', pos: [1.35, -0.5, 0.7], r: 0.21, seed: 2.7 },  // saffron sauce
      { color: '#dceeff', pos: [-0.95, -0.8, 1.2], r: 0.17, seed: 4.3 }, // water
      { color: '#8c1724', pos: [-1.25, 0.45, 0.65], r: 0.15, seed: 5.9 }, // merging wine drop
    ];

    configs.forEach((cfg, i) => {
      const mat = createLiquidBlobMaterial({
        color: cfg.color,
        transmission: i === 2 ? 0.92 : 0.75,
        lowEnd: this.isLowEnd,
        timeUniform: this._timeUniform,
        seed: cfg.seed,
      });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(cfg.r, 24, 24), mat);
      mesh.position.set(...cfg.pos);
      this.root.add(mesh);
      this.liquidBlobs.push({
        mesh,
        base: new THREE.Vector3(...cfg.pos),
        phase: cfg.seed,
        speed: 0.55 + i * 0.14,
      });
    });
  }

  _buildInstancedKitchenProps() {
    const countPerType = this.isLowEnd ? 6 : 14;
    const specs = [
      {
        geo: new THREE.CylinderGeometry(0.14, 0.14, 0.025, 16), // lemon slices
        mat: new THREE.MeshStandardMaterial({ color: 0xe6b43c, roughness: 0.35 }),
      },
      {
        geo: new THREE.ConeGeometry(0.05, 0.28, 10), // chili pods
        mat: new THREE.MeshStandardMaterial({ color: 0xb8291d, roughness: 0.28 }),
      },
      {
        geo: new THREE.TorusGeometry(0.12, 0.02, 8, 18, Math.PI * 1.4), // noodles
        mat: new THREE.MeshStandardMaterial({ color: 0xf0d290, roughness: 0.45 }),
      },
      {
        geo: new THREE.CylinderGeometry(0.015, 0.035, 0.44, 10), // copper spoons
        mat: new THREE.MeshStandardMaterial({ color: 0xd9823b, metalness: 0.88, roughness: 0.25 }),
      },
    ];

    specs.forEach((spec, typeIdx) => {
      const inst = new THREE.InstancedMesh(spec.geo, spec.mat, countPerType);
      const items = [];
      for (let i = 0; i < countPerType; i++) {
        const angle = (i / countPerType) * Math.PI * 2 + typeIdx;
        const r = 2.0 + Math.random() * 4.5;
        items.push({
          pos: new THREE.Vector3(
            Math.cos(angle) * r,
            (Math.random() - 0.5) * 4.2,
            Math.sin(angle) * r * 0.85
          ),
          rot: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6),
          spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.5),
          scale: 0.8 + Math.random() * 0.55,
        });
      }
      this.root.add(inst);
      this.instancedBatches.push({ inst, items });
    });
  }

  _buildZeroGPhysics() {
    this.world = new CANNON.World({
      gravity: new CANNON.Vec3(0, 0, 0),
    });

    // Astronaut spherical soft collider in center
    this.astroBody = new CANNON.Body({
      type: CANNON.Body.KINEMATIC,
      position: new CANNON.Vec3(0, 0, 0),
    });
    this.astroBody.addShape(new CANNON.Sphere(1.15));
    this.world.addBody(this.astroBody);

    const metalMat = new THREE.MeshStandardMaterial({ color: 0x8e9399, metalness: 0.86, roughness: 0.25 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xd9823b, metalness: 0.9, roughness: 0.22 });
    const tomatoMat = new THREE.MeshPhysicalMaterial({ color: 0xc92a1d, roughness: 0.22, clearcoat: 0.8 });
    const breadMat = new THREE.MeshStandardMaterial({ color: 0xc28a48, roughness: 0.82 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xfff0dc,
      roughness: 0.05,
      transmission: this.isLowEnd ? 0 : 0.9,
      ior: 1.5,
    });

    const propCount = this.isLowEnd ? 8 : 16;
    for (let i = 0; i < propCount; i++) {
      const kind = i % 6;
      let mesh;
      let radius = 0.26;

      if (kind === 0) {
        // Pot / pan
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.22, 20), metalMat);
        radius = 0.34;
      } else if (kind === 1) {
        // Whisk / copper jar
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.32, 16), copperMat);
        radius = 0.22;
      } else if (kind === 2) {
        // Wine glass
        mesh = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 16, 1, true), glassMat);
        radius = 0.24;
      } else if (kind === 3) {
        // Tomato
        mesh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), tomatoMat);
        radius = 0.18;
      } else if (kind === 4) {
        // Artisan bread loaf
        mesh = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 14), breadMat);
        mesh.scale.set(1.35, 0.78, 0.9);
        radius = 0.25;
      } else {
        // Spice jar
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 14), copperMat);
        radius = 0.18;
      }

      const angle = (i / propCount) * Math.PI * 2;
      const dist = 2.1 + (i % 3) * 0.85;
      const x = Math.cos(angle) * dist;
      const y = ((i % 5) - 2) * 0.72;
      const z = Math.sin(angle) * dist * 0.75;

      mesh.position.set(x, y, z);
      this.root.add(mesh);

      const body = new CANNON.Body({
        mass: 0.8 + (i % 3) * 0.4,
        position: new CANNON.Vec3(x, y, z),
        linearDamping: 0.35,
        angularDamping: 0.22,
      });
      body.addShape(new CANNON.Sphere(radius));
      body.velocity.set((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.3);
      body.angularVelocity.set(Math.random() * 0.6, Math.random() * 0.6, Math.random() * 0.6);
      this.world.addBody(body);

      this.physicsItems.push({ mesh, body, home: new THREE.Vector3(x, y, z) });
    }
  }

  _bindInteractions() {
    window.addEventListener(
      'pointermove',
      (e) => {
        this._pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
        this._pointerNDC.y = -((e.clientY / window.innerHeight) * 2 - 1);
      },
      { passive: true }
    );

    // Tap/click (pointer travel < 10px) bursts floating ingredients outward in zero-G
    let downX = 0;
    let downY = 0;
    window.addEventListener(
      'pointerdown',
      (e) => {
        downX = e.clientX;
        downY = e.clientY;
      },
      { passive: true }
    );
    window.addEventListener('pointerup', (e) => {
      if (this.state !== 'ready' || this.localProgress <= 0.01 || this.localProgress >= 0.99) return;
      if (e.target.closest('button, a, input, select')) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 10) return;

      for (let i = 0; i < this.physicsItems.length; i++) {
        const { body } = this.physicsItems[i];
        this._v1.set(body.position.x, body.position.y, body.position.z).normalize();
        const impulse = 3.2 + Math.random() * 2.4;
        body.velocity.set(this._v1.x * impulse, this._v1.y * impulse + 0.6, this._v1.z * impulse);
        body.angularVelocity.set(
          (Math.random() - 0.5) * 5,
          (Math.random() - 0.5) * 5,
          (Math.random() - 0.5) * 5
        );
      }
    });
  }

  /**
   * Computes camera trajectory inside Zero-Gravity Kitchen (0..1 local scroll progress).
   */
  applyCameraChoreography(localProgress, camPosOut, lookAtOut, mouse) {
    this.localProgress = THREE.MathUtils.clamp(localProgress, 0, 1);
    const p = this.localProgress;
    const parallaxX = this.reducedMotion ? 0 : mouse.x * 0.25;
    const parallaxY = this.reducedMotion ? 0 : mouse.y * 0.16;

    if (p < 0.25) {
      // 0-25%: far away in starfield, tiny astronaut silhouette
      const k = p / 0.25;
      camPosOut.set(
        THREE.MathUtils.lerp(0, -1.2, k) + parallaxX,
        THREE.MathUtils.lerp(1.4, 0.5, k) + parallaxY,
        this.origin.z + THREE.MathUtils.lerp(15.5, 9.0, k)
      );
      lookAtOut.set(this.origin.x, this.origin.y + 0.2, this.origin.z);
    } else if (p < 0.6) {
      // 25-60%: fly in past parallaxing ingredients
      const k = (p - 0.25) / 0.35;
      camPosOut.set(
        THREE.MathUtils.lerp(-1.2, 0.9, k) + parallaxX,
        THREE.MathUtils.lerp(0.5, 0.25, k) + parallaxY,
        this.origin.z + THREE.MathUtils.lerp(9.0, 4.2, k)
      );
      lookAtOut.set(this.origin.x, this.origin.y + 0.1, this.origin.z + 0.4);
    } else if (p < 0.85) {
      // 60-85%: orbit around astronaut presenting glowing steaming plate
      const k = (p - 0.6) / 0.25;
      const angle = THREE.MathUtils.lerp(0.3, -0.55, k);
      const rad = THREE.MathUtils.lerp(4.2, 3.1, k);
      camPosOut.set(
        this.origin.x + Math.sin(angle) * rad + parallaxX,
        this.origin.y + 0.32 + parallaxY,
        this.origin.z + Math.cos(angle) * rad
      );
      lookAtOut.set(this.origin.x, this.origin.y + 0.05, this.origin.z + 0.95);
    } else {
      // 85-100%: push through the helmet visor into bright transition flash
      const k = (p - 0.85) / 0.15;
      camPosOut.set(
        this.origin.x + THREE.MathUtils.lerp(-1.5, 0.0, k),
        this.origin.y + THREE.MathUtils.lerp(0.32, 0.72, k),
        this.origin.z + THREE.MathUtils.lerp(2.6, 0.12, k)
      );
      lookAtOut.set(this.origin.x, this.origin.y + 0.72, this.origin.z - 0.5);
    }

    // Visor push-through flash opacity
    if (this.flashEl) {
      const flashOpacity = p > 0.88 ? THREE.MathUtils.smoothstep(p, 0.88, 0.99) : 0;
      this.flashEl.style.opacity = String(flashOpacity);
    }
  }

  update(elapsed, delta, mouse, scrollY) {
    // Check lazy-load & offscreen disposal distances relative to #zero-gravity
    if (this.sectionEl && !this.reducedMotion) {
      const vh = window.innerHeight;
      const top = this.sectionEl.offsetTop;
      const bottom = top + this.sectionEl.offsetHeight;
      const dist = scrollY < top ? top - (scrollY + vh) : scrollY > bottom ? scrollY - bottom : 0;

      if (dist < vh * 1.5 && (this.state === 'idle' || this.state === 'disposed')) {
        this.ensureLoaded();
      } else if (dist > vh * 3.0 && this.state === 'ready') {
        this.dispose();
        return;
      }
    }

    if (this.state !== 'ready') return;

    const dt = Math.min(delta, 0.033);
    this._timeUniform.value = elapsed;

    // 1. Astronaut-Chef slow tumble + spring rotation toward pointer
    if (this.astronautGroup) {
      const presentTurn =
        this.localProgress >= 0.6 && this.localProgress <= 0.85
          ? THREE.MathUtils.smoothstep(this.localProgress, 0.6, 0.72) * 0.25
          : 0;

      const targetYaw = mouse.x * 0.45 + presentTurn;
      const targetPitch = -mouse.y * 0.25;
      this.springVel.x += ((targetYaw - this.springRot.x) * 14 - this.springVel.x * 5) * dt;
      this.springVel.y += ((targetPitch - this.springRot.y) * 14 - this.springVel.y * 5) * dt;
      this.springRot.x += this.springVel.x * dt;
      this.springRot.y += this.springVel.y * dt;

      this.astronautGroup.position.y = Math.sin(elapsed * 0.7) * 0.14;
      this.astronautGroup.rotation.y = this.springRot.x + Math.sin(elapsed * 0.35) * 0.12;
      this.astronautGroup.rotation.x = this.springRot.y + Math.cos(elapsed * 0.4) * 0.06;
      this.astronautGroup.rotation.z = Math.sin(elapsed * 0.28) * 0.08;
    }

    // 2. Plate glow & steam intensify during 60-85% presentation
    const focusBoost =
      this.localProgress >= 0.55 && this.localProgress <= 0.9
        ? Math.sin(THREE.MathUtils.clamp((this.localProgress - 0.55) / 0.35, 0, 1) * Math.PI)
        : 0;
    if (this.steamMat) {
      this.steamMat.uniforms.uTime.value = elapsed;
      this.steamMat.uniforms.uIntensity.value = 1.0 + focusBoost * 1.45;
    }
    if (this.plateGlowLight) {
      this.plateGlowLight.intensity = 4.0 + focusBoost * 6.5;
    }

    // 3. Flexible CatmullRom tether between suit chest & plate rim
    if (this.plateGroup && this.tetherMesh) {
      const plateSwayX = Math.sin(elapsed * 1.3) * 0.08;
      const plateSwayY = Math.cos(elapsed * 1.1) * 0.06;
      this.plateGroup.position.x = plateSwayX;
      this.plateGroup.position.y = -0.04 + plateSwayY;

      this.tetherLag.lerp(this._v1.set(-plateSwayX * 1.6, -plateSwayY * 1.6 - 0.16, 0), 0.1);
      this.tetherPoints[0].set(0, 0.14, 0.42);
      this.tetherPoints[1].set(this.tetherLag.x * 0.5, 0.04 + this.tetherLag.y * 0.5, 0.58);
      this.tetherPoints[2].set(this.tetherLag.x, -0.08 + this.tetherLag.y, 0.76);
      this.tetherPoints[3].set(plateSwayX * 0.7, -0.06 + plateSwayY * 0.7, 0.92);
      this.tetherPoints[4].set(plateSwayX, plateSwayY - 0.04, 0.78);

      const newGeo = new THREE.TubeGeometry(this.tetherCurve, 16, 0.016, 6, false);
      this.tetherMesh.geometry.dispose();
      this.tetherMesh.geometry = newGeo;
    }

    // 4. Wobbling liquid blobs (orbiting & merging/splitting)
    for (let i = 0; i < this.liquidBlobs.length; i++) {
      const b = this.liquidBlobs[i];
      b.mesh.position.x = b.base.x + Math.sin(elapsed * b.speed + b.phase) * 0.28;
      b.mesh.position.y = b.base.y + Math.cos(elapsed * (b.speed * 0.9) + b.phase) * 0.22;
    }

    // 5. Instanced kitchen props
    for (let b = 0; b < this.instancedBatches.length; b++) {
      const { inst, items } = this.instancedBatches[b];
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        it.rot.x += it.spin.x * dt;
        it.rot.y += it.spin.y * dt;
        this._quat.setFromEuler(it.rot);
        this._v1.set(
          it.pos.x + Math.sin(elapsed * 0.4 + i) * 0.18,
          it.pos.y + Math.cos(elapsed * 0.5 + i) * 0.18,
          it.pos.z
        );
        this._scale.setScalar(it.scale);
        this._mat4.compose(this._v1, this._quat, this._scale);
        inst.setMatrixAt(i, this._mat4);
      }
      inst.instanceMatrix.needsUpdate = true;
    }

    // 6. Zero-G physics step + soft pointer repulsion + soft elastic return
    this._v2.set(mouse.x * 3.5, mouse.y * 2.5, 0.6); // pointer repulsion center in local space
    for (let i = 0; i < this.physicsItems.length; i++) {
      const { body, home } = this.physicsItems[i];
      // Soft homing spring so objects stay around the kitchen
      body.applyForce(
        new CANNON.Vec3(
          (home.x - body.position.x) * 0.45,
          (home.y - body.position.y) * 0.45,
          (home.z - body.position.z) * 0.45
        )
      );

      // Soft repulsion field from cursor
      const dx = body.position.x - this._v2.x;
      const dy = body.position.y - this._v2.y;
      const dSq = dx * dx + dy * dy + 0.1;
      if (dSq < 4.0) {
        const rep = 2.6 / dSq;
        body.applyForce(new CANNON.Vec3(dx * rep, dy * rep, 0.4));
      }
    }
    this.world.step(1 / 60, dt, 1);

    for (let i = 0; i < this.physicsItems.length; i++) {
      const { mesh, body } = this.physicsItems[i];
      mesh.position.set(body.position.x, body.position.y, body.position.z);
      mesh.quaternion.set(body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w);
    }

    // 7. Spice nebula & planets
    if (this.nebulaMat) {
      this.nebulaMat.uniforms.uTime.value = elapsed;
      this.nebulaMat.uniforms.uMouse.value.set(mouse.x * 0.4, mouse.y * 0.3);
    }
    if (this.tandooriPlanet) this.tandooriPlanet.rotation.y = elapsed * 0.08;
    if (this.matchaMoon) this.matchaMoon.rotation.y = -elapsed * 0.14;
    if (this.cutleryOrbit) {
      this.cutleryOrbit.rotation.y = elapsed * 0.16 + this.localProgress * 2.2;
    }

    // 8. Raycast hover over astronaut's hero plate -> show "Chef's special" HUD
    if (this.hudEl && this.heroPlateHitTarget && this.localProgress > 0.05 && this.localProgress < 0.92) {
      this._raycaster.setFromCamera(this._pointerNDC, this.camera);
      const hits = this._raycaster.intersectObject(this.heroPlateHitTarget, false);
      const showHud = hits.length > 0 || (this.localProgress >= 0.64 && this.localProgress <= 0.84);
      this.hudEl.classList.toggle('is-visible', showHud);
      this.hudEl.setAttribute('aria-hidden', String(!showHud));
    } else if (this.hudEl) {
      this.hudEl.classList.remove('is-visible');
      this.hudEl.setAttribute('aria-hidden', 'true');
    }
  }

  dispose() {
    if (this.state !== 'ready') return;
    this.root.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    this.root.clear();
    this.parentScene.remove(this.root);
    this.envRT?.dispose();
    this.physicsItems = [];
    this.instancedBatches = [];
    this.liquidBlobs = [];
    this.tetherMesh = null;
    this.astronautGroup = null;
    this.plateGroup = null;
    this.heroPlateHitTarget = null;
    this.cutleryOrbit = null;
    this.world = null;
    this.state = 'disposed';
  }
}
