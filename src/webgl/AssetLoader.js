import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { CLINIC_CONFIG } from '../config/clinic.js';

/**
 * AssetLoader
 * ----------------------------------------------------------------------------
 * Handles Draco-compressed GLB models and textures cleanly with safe null/error
 * fallbacks so procedural 3D scenes never stall if an optional external asset
 * is left unset.
 */
export class AssetLoader {
  constructor(renderer = null) {
    this.renderer = renderer;
    this.textureLoader = new THREE.TextureLoader();

    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath(CLINIC_CONFIG.assets.dracoDecoderPath);

    this.gltfLoader = new GLTFLoader();
    this.gltfLoader.setDRACOLoader(this.dracoLoader);
  }

  setRenderer(renderer) {
    this.renderer = renderer;
  }

  loadModel(url) {
    if (!url) return Promise.resolve(null);
    return new Promise((resolve) => {
      this.gltfLoader.load(
        url,
        (gltf) => resolve(gltf.scene),
        undefined,
        () => resolve(null)
      );
    });
  }

  loadTexture(url) {
    if (!url) return Promise.resolve(null);
    return new Promise((resolve) => {
      this.textureLoader.load(
        url,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.generateMipmaps = true;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          if (this.renderer) {
            tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
          }
          resolve(tex);
        },
        undefined,
        () => resolve(null)
      );
    });
  }
}
