import * as THREE from 'three';
import * as CANNON from 'cannon-es';

/**
 * Scene 5 & 6: Interactive Physics Playground (`cannon-es`)
 * ----------------------------------------------------------------------------
 * Plates, spice bowls, lemons, chilies, and copper cups drop from above and
 * pile up around the CTA ("Ready for a table?") and Footer. Users can drag
 * and throw any object with real gravity, restitution, and collisions.
 */
export class PhysicsPlayground3D {
  constructor(scene, camera, { isMobile = false, reducedMotion = false } = {}) {
    this.scene = scene;
    this.camera = camera;
    this.isMobile = isMobile;
    this.reducedMotion = reducedMotion;

    this.originZ = -92.0;
    this.hasDropped = false;
    this.active = false;

    this.items = [];
    this.meshes = [];

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();
    this.dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -this.originZ);
    this.dragHitPoint = new THREE.Vector3();
    this.prevDragPoint = new THREE.Vector3();
    this.dragVelocity = new THREE.Vector3();
    this.grabbedItem = null;

    this._initWorld();
    this._buildCulinaryBodies();
    this._bindPointer();
  }

  _initWorld() {
    this.world = new CANNON.World({
      gravity: new CANNON.Vec3(0, -11.5, 0),
    });
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.allowSleep = true;

    const defaultMat = new CANNON.Material('ceramic');
    const contactMat = new CANNON.ContactMaterial(defaultMat, defaultMat, {
      friction: 0.42,
      restitution: 0.36,
    });
    this.world.addContactMaterial(contactMat);
    this.defaultMat = defaultMat;

    // Floor shelf (physics plane + visible dark stoneware & copper trim counter)
    const floor = new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Plane(),
      material: defaultMat,
    });
    floor.quaternion.setFromEuler(-Math.PI * 0.5, 0, 0);
    floor.position.set(0, -2.35, this.originZ);
    this.world.addBody(floor);

    const shelfMesh = new THREE.Mesh(
      new THREE.BoxGeometry(9.4, 0.08, 3.6),
      new THREE.MeshPhysicalMaterial({
        color: 0x161210,
        roughness: 0.25,
        metalness: 0.3,
        clearcoat: 0.85,
      })
    );
    shelfMesh.position.set(0, -2.39, this.originZ);
    this.scene.add(shelfMesh);

    const shelfTrim = new THREE.Mesh(
      new THREE.BoxGeometry(9.44, 0.03, 0.06),
      new THREE.MeshStandardMaterial({
        color: 0xe28735,
        metalness: 0.92,
        roughness: 0.2,
      })
    );
    shelfTrim.position.set(0, -2.36, this.originZ + 1.8);
    this.scene.add(shelfTrim);

    // Side containment walls so objects pile beside the CTA button cleanly
    const addWall = (x, z, rotY) => {
      const wall = new CANNON.Body({
        type: CANNON.Body.STATIC,
        shape: new CANNON.Plane(),
        material: defaultMat,
      });
      wall.position.set(x, 0, z);
      wall.quaternion.setFromEuler(0, rotY, 0);
      this.world.addBody(wall);
    };
    addWall(-4.6, this.originZ, Math.PI * 0.5);
    addWall(4.6, this.originZ, -Math.PI * 0.5);
    addWall(0, this.originZ - 2.2, 0);
    addWall(0, this.originZ + 2.2, Math.PI);

    // Kinematic mouse-drag anchor body
    this.mouseBody = new CANNON.Body({
      type: CANNON.Body.KINEMATIC,
      position: new CANNON.Vec3(0, 0, this.originZ),
    });
    this.mouseBody.addShape(new CANNON.Sphere(0.1));
    this.mouseBody.collisionFilterGroup = 0;
    this.mouseBody.collisionFilterMask = 0;
    this.world.addBody(this.mouseBody);
    this.dragConstraint = null;
  }

  _buildCulinaryBodies() {
    const ceramicMat = new THREE.MeshPhysicalMaterial({
      color: 0x191512,
      roughness: 0.2,
      metalness: 0.18,
      clearcoat: 0.9,
    });
    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xd9823b,
      metalness: 0.9,
      roughness: 0.22,
    });
    const saffronMat = new THREE.MeshPhysicalMaterial({
      color: 0xe28735,
      roughness: 0.28,
      clearcoat: 0.65,
    });
    const chiliMat = new THREE.MeshPhysicalMaterial({
      color: 0xb8291d,
      roughness: 0.22,
      clearcoat: 0.8,
    });
    const lemonMat = new THREE.MeshStandardMaterial({
      color: 0xe6b43c,
      roughness: 0.35,
    });

    const count = this.isMobile ? 8 : 18;

    for (let i = 0; i < count; i++) {
      const kind = i % 5;
      let mesh;
      let shape;
      let mass = 1.0;

      if (kind === 0) {
        // Ceramic Tasting Plate
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.36, 0.09, 28), ceramicMat);
        shape = new CANNON.Cylinder(0.54, 0.36, 0.09, 12);
        mass = 1.6;
      } else if (kind === 1) {
        // Copper Spice Bowl
        mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.2, 0.24, 24), copperMat);
        shape = new CANNON.Cylinder(0.32, 0.2, 0.24, 12);
        mass = 1.2;
      } else if (kind === 2) {
        // Citrus Lemon Sphere
        mesh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 18), lemonMat);
        mesh.scale.set(1.2, 0.9, 0.9);
        shape = new CANNON.Sphere(0.22);
        mass = 0.7;
      } else if (kind === 3) {
        // Saffron Spice Orb
        mesh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 18), saffronMat);
        shape = new CANNON.Sphere(0.24);
        mass = 0.8;
      } else {
        // Chili / Ember Pod
        mesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.28, 6, 14), chiliMat);
        shape = new CANNON.Sphere(0.2);
        mass = 0.55;
      }

      // Arrange left and right of the centered CTA button
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (1.2 + Math.random() * 2.7);
      const y = 4.2 + i * 0.48;
      const z = this.originZ + (Math.random() - 0.5) * 1.8;

      mesh.position.set(x, y, z);
      mesh.visible = false;
      this.scene.add(mesh);

      const body = new CANNON.Body({
        mass,
        material: this.defaultMat,
        position: new CANNON.Vec3(x, y, z),
        linearDamping: 0.15,
        angularDamping: 0.25,
      });
      body.addShape(shape);
      body.quaternion.setFromEuler(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      );
      body.sleep();
      this.world.addBody(body);

      const item = { mesh, body, homePos: new THREE.Vector3(x, y, z) };
      this.items.push(item);
      this.meshes.push(mesh);
    }
  }

  _bindPointer() {
    if (this.reducedMotion) return;

    window.addEventListener('pointerdown', (e) => {
      if (!this.active) return;
      if (e.target.closest('button, a, input, select, label, form')) return;

      this._updateRay(e);
      const hits = this.raycaster.intersectObjects(this.meshes, false);
      if (!hits.length) return;

      const hitMesh = hits[0].object;
      const item = this.items.find((it) => it.mesh === hitMesh);
      if (!item) return;

      this.grabbedItem = item;
      item.body.wakeUp();
      this.prevDragPoint.copy(hits[0].point);
      this.mouseBody.position.set(hits[0].point.x, hits[0].point.y, this.originZ);

      const localPivot = new CANNON.Vec3(0, 0, 0);
      this.dragConstraint = new CANNON.PointToPointConstraint(
        item.body,
        localPivot,
        this.mouseBody,
        new CANNON.Vec3(0, 0, 0),
        35
      );
      this.world.addConstraint(this.dragConstraint);
    });

    window.addEventListener(
      'pointermove',
      (e) => {
        if (!this.grabbedItem) return;
        this._updateRay(e);
        if (this.raycaster.ray.intersectPlane(this.dragPlane, this.dragHitPoint)) {
          this.dragVelocity.subVectors(this.dragHitPoint, this.prevDragPoint).multiplyScalar(18);
          this.prevDragPoint.copy(this.dragHitPoint);
          this.mouseBody.position.set(
            THREE.MathUtils.clamp(this.dragHitPoint.x, -4.3, 4.3),
            THREE.MathUtils.clamp(this.dragHitPoint.y, -2.0, 3.6),
            this.originZ
          );
        }
      },
      { passive: true }
    );

    const release = () => {
      if (!this.grabbedItem) return;
      if (this.dragConstraint) {
        this.world.removeConstraint(this.dragConstraint);
        this.dragConstraint = null;
      }
      // Throw impulse based on pointer drag velocity
      this.grabbedItem.body.velocity.set(
        THREE.MathUtils.clamp(this.dragVelocity.x, -12, 12),
        THREE.MathUtils.clamp(this.dragVelocity.y, -10, 14),
        (Math.random() - 0.5) * 2.5
      );
      this.grabbedItem.body.angularVelocity.set(
        (Math.random() - 0.5) * 6,
        (Math.random() - 0.5) * 6,
        (Math.random() - 0.5) * 6
      );
      this.grabbedItem = null;
    };

    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
  }

  _updateRay(e) {
    this.pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
    this.pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
  }

  triggerDrop() {
    if (this.hasDropped) return;
    this.hasDropped = true;
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      it.mesh.visible = true;
      it.body.wakeUp();
      it.body.velocity.set((Math.random() - 0.5) * 1.4, -1.5, (Math.random() - 0.5) * 0.8);
      it.body.angularVelocity.set(Math.random() * 2, Math.random() * 2, Math.random() * 2);
    }
  }

  rainMore() {
    this.hasDropped = true;
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      it.mesh.visible = true;
      it.body.wakeUp();
      const side = i % 2 === 0 ? -1 : 1;
      it.body.position.set(
        side * (1.1 + Math.random() * 2.8),
        3.6 + i * 0.36,
        this.originZ + (Math.random() - 0.5) * 1.6
      );
      it.body.velocity.set((Math.random() - 0.5) * 2.4, -2.2 - Math.random() * 1.5, (Math.random() - 0.5) * 1.2);
      it.body.angularVelocity.set(Math.random() * 4, Math.random() * 4, Math.random() * 4);
    }
  }

  update(delta, scrollProgress, scrollVelocity = 0) {
    this.active = scrollProgress >= 0.78;
    if (scrollProgress >= 0.8 && !this.hasDropped) {
      this.triggerDrop();
    }

    if (!this.hasDropped) return;

    // Gentle scroll-momentum bounce when user flicks near the Footer
    if (!this.reducedMotion && this.active && Math.abs(scrollVelocity) > 12) {
      const kick = Math.min(Math.abs(scrollVelocity) * 0.04, 1.8);
      for (let i = 0; i < this.items.length; i++) {
        const { body } = this.items[i];
        if (body.position.y < -1.1) {
          body.wakeUp();
          body.velocity.y = Math.max(body.velocity.y, kick * (0.4 + (i % 3) * 0.25));
        }
      }
    }

    const dt = Math.min(delta, 0.033);
    this.world.step(1 / 60, dt, 2);

    for (let i = 0; i < this.items.length; i++) {
      const { mesh, body } = this.items[i];
      mesh.position.set(body.position.x, body.position.y, body.position.z);
      mesh.quaternion.set(
        body.quaternion.x,
        body.quaternion.y,
        body.quaternion.z,
        body.quaternion.w
      );
    }
  }
}
