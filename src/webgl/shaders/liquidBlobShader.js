import * as THREE from 'three';

/**
 * Wobbling Refractive Liquid Material (Sauce / Water / Wine Blobs)
 * Uses MeshPhysicalMaterial with transmission on desktop, and a cheaper
 * glossy Fresnel MeshStandardMaterial on mobile/low-end devices.
 */
export function createLiquidBlobMaterial({
  color = '#8a1424',
  transmission = 0.88,
  lowEnd = false,
  timeUniform = { value: 0 },
  seed = 0,
} = {}) {
  const mat = lowEnd
    ? new THREE.MeshStandardMaterial({
        color,
        roughness: 0.12,
        metalness: 0.18,
      })
    : new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.06,
        metalness: 0.0,
        transmission,
        thickness: 0.65,
        ior: 1.42,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
      });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = timeUniform;
    shader.uniforms.uSeed = { value: seed };

    shader.vertexShader =
      `
      uniform float uTime;
      uniform float uSeed;
      ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float t = uTime * 1.8 + uSeed;
        float n1 = sin(transformed.x * 3.8 + t) * cos(transformed.y * 3.4 - t * 0.85);
        float n2 = sin(transformed.z * 4.2 + t * 1.15);
        transformed += normal * ((n1 + n2) * 0.065);
        `
      );
  };

  return mat;
}
