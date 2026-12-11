import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { RESTAURANT_CONFIG } from '../config/restaurant.js';
import { SCENE_ASSETS } from '../config/assets.js';

/**
 * AssetLoader
 * ----------------------------------------------------------------------------
 * - GLTFLoader + DRACOLoader for compressed .glb models
 * - RGBELoader + PMREMGenerator for .hdr environment maps (or procedural env map)
 * - TextureLoader with mipmaps enabled and anisotropy capped at 4
 */
export class AssetLoader {
  constructor(renderer = null) {
    this.renderer = renderer;
    this.textureLoader = new THREE.TextureLoader();
    this.rgbeLoader = new RGBELoader();
    this.dracoLoader = new DRACOLoader();
    this.dracoLoader.setDecoderPath(
      SCENE_ASSETS.dracoDecoderPath || RESTAURANT_CONFIG.assets.dracoDecoderPath
    );

    this.gltfLoader = new GLTFLoader();
    this.gltfLoader.setDRACOLoader(this.dracoLoader);
    this.textureCache = new Map();
  }

  setRenderer(renderer) {
    this.renderer = renderer;
  }

  async loadModel(url, onProgress) {
    if (!url) return null;
    try {
      const gltf = await this.gltfLoader.loadAsync(url, (evt) => {
        if (onProgress && evt.total > 0) {
          onProgress(evt.loaded / evt.total);
        }
      });
      return gltf.scene;
    } catch (err) {
      console.warn(`[AssetLoader] Could not load model "${url}", using procedural geometry.`, err);
      return null;
    }
  }

  loadTexture(url) {
    if (!url) return Promise.resolve(null);
    if (this.textureCache.has(url)) {
      return Promise.resolve(this.textureCache.get(url));
    }

    return new Promise((resolve) => {
      this.textureLoader.load(
        url,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.generateMipmaps = true;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          const maxAniso = this.renderer?.capabilities?.getMaxAnisotropy?.() || 4;
          tex.anisotropy = Math.min(4, maxAniso);
          tex.needsUpdate = true;
          this.textureCache.set(url, tex);
          resolve(tex);
        },
        undefined,
        () => resolve(null)
      );
    });
  }

  /**
   * Loads an HDRI env map or generates a glossy equirectangular Zero-Gravity
   * Kitchen reflection environment map (saffron lights + starry space + kitchen highlights).
   */
  async loadEnvironmentMap(url) {
    if (!this.renderer) return null;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();

    if (url) {
      try {
        const hdrTex = await this.rgbeLoader.loadAsync(url);
        const envRT = pmrem.fromEquirectangular(hdrTex);
        hdrTex.dispose();
        pmrem.dispose();
        return envRT;
      } catch (err) {
        console.warn(`[AssetLoader] Could not load HDR "${url}", using procedural env map.`, err);
      }
    }

    // Procedural equirectangular floating-kitchen reflection canvas
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#131624');
    grad.addColorStop(0.48, '#261810');
    grad.addColorStop(0.54, '#e28735');
    grad.addColorStop(0.65, '#1b120d');
    grad.addColorStop(1, '#070607');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Floating kitchen pendant lights & spice stars reflected in helmet visor
    const spots = [
      [110, 88, 36, '#ffdcb0'],
      [256, 72, 46, '#f0b36a'],
      [390, 96, 32, '#e28735'],
      [180, 175, 28, '#5588bb'],
      [340, 165, 24, '#92c28e'],
    ];
    for (const [x, y, r, color] of spots) {
      const rg = ctx.createRadialGradient(x, y, 2, x, y, r);
      rg.addColorStop(0, color);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    const eqTex = new THREE.CanvasTexture(canvas);
    eqTex.mapping = THREE.EquirectangularReflectionMapping;
    eqTex.colorSpace = THREE.SRGBColorSpace;
    const envRT = pmrem.fromEquirectangular(eqTex);
    eqTex.dispose();
    pmrem.dispose();
    return envRT;
  }

  dispose() {
    this.dracoLoader.dispose();
    this.textureCache.forEach((tex) => tex.dispose());
    this.textureCache.clear();
  }
}
