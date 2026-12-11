/**
 * ============================================================================
 * 3D SCENE & ZERO-GRAVITY KITCHEN ASSET CONFIGURATION
 * ============================================================================
 * Swap any `null` value below with your own Draco-compressed `.glb`, `.hdr`
 * equirectangular environment map, or dish texture path in `public/assets/`.
 * When left `null`, built-in procedural geometry, procedural studio env-map,
 * and canvas/photo textures run automatically.
 * ============================================================================
 */

export const SCENE_ASSETS = {
  // Draco decoder folder (copied from node_modules/three/examples/jsm/libs/draco/gltf/)
  dracoDecoderPath: './assets/draco/',

  // Zero-Gravity Kitchen Astronaut-Chef model (.glb with Draco compression)
  // Leave null to use the articulated procedural Astronaut-Chef + Chef's Hat
  astronautModelUrl: null, // e.g. '/assets/models/astronaut-chef.glb'

  // Optional HDRI environment map for the helmet visor & glossy reflections
  // Leave null to use the procedural Zero-Gravity Kitchen equirectangular EnvMap
  kitchenEnvMapUrl: null, // e.g. '/assets/hdr/kitchen-space.hdr'

  // Hero glowing dish texture displayed on the astronaut's plate
  heroPlateTextureUrl: './images/dishes/dish-01-scallop-saffron.jpg',

  // Static fallback poster when WebGL is unavailable or prefers-reduced-motion is set
  zeroGravityFallbackImage: './images/zero-gravity-fallback.jpg',
};
