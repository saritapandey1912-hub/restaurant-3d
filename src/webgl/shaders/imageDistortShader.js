import * as THREE from 'three';

/**
 * Custom GLSL Image Hover Ripple & Subtle Scroll Micro-Wave Material
 * ----------------------------------------------------------------------------
 * - Uses object-fit: cover UV mapping via `uPlaneSize` and `uImageSize`
 * - Scroll velocity `uVelocity` is clamped to [-0.15, 0.15] and lerped in JS
 * - Bend is subtle (max ~3.3% of plane height) and disabled on < 768px / touch
 * - RGB-shift is near zero to prevent chromatic tearing
 */
export function createImageDistortMaterial(texture) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uTexture: { value: texture },
      uTime: { value: 0 },
      uHover: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uVelocity: { value: 0 },
      uPlaneSize: { value: new THREE.Vector2(400, 500) },
      uImageSize: { value: new THREE.Vector2(1600, 1200) },
      uRadius: { value: 16.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uHover;
      uniform float uVelocity;
      uniform vec2 uMouse;

      varying vec2 vUv;

      void main() {
        vUv = uv;
        vec3 pos = position;

        // Gentle hover/tap ripple along Z (does not push outside DOM bounds)
        float distToMouse = distance(uv, uMouse);
        float ripple = sin(distToMouse * 12.0 - uTime * 4.2) * exp(-distToMouse * 3.5);
        pos.z += ripple * uHover * 6.0;

        // Subtle scroll bend (normalized plane height units, max ~3.3%)
        float clampedVel = clamp(uVelocity, -0.15, 0.15);
        float arch = sin(uv.x * 3.14159) * sin(uv.y * 3.14159);
        pos.y += arch * clampedVel * 0.22;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTexture;
      uniform float uTime;
      uniform float uHover;
      uniform vec2 uMouse;
      uniform float uVelocity;
      uniform vec2 uPlaneSize;
      uniform vec2 uImageSize;
      uniform float uRadius;

      varying vec2 vUv;

      // Exact object-fit: cover UV calculation (prevents any stretching)
      vec2 getCoverUv(vec2 uv, vec2 planeSize, vec2 imageSize) {
        float planeAspect = planeSize.x / max(planeSize.y, 1.0);
        float imageAspect = imageSize.x / max(imageSize.y, 1.0);
        vec2 ratio = vec2(
          min(planeAspect / imageAspect, 1.0),
          min(imageAspect / planeAspect, 1.0)
        );
        return vec2(
          uv.x * ratio.x + (1.0 - ratio.x) * 0.5,
          uv.y * ratio.y + (1.0 - ratio.y) * 0.5
        );
      }

      // Rounded-rectangle signed distance function for clean border-radius match
      float roundedBoxSDF(vec2 centerPos, vec2 halfSize, float radius) {
        return length(max(abs(centerPos) - halfSize + radius, 0.0)) - radius;
      }

      void main() {
        vec2 coverUv = getCoverUv(vUv, uPlaneSize, uImageSize);

        // Gentle radial liquid ripple around pointer on hover/tap
        vec2 toMouse = vUv - uMouse;
        float dist = length(toMouse);
        float wave = sin(dist * 20.0 - uTime * 4.0) * exp(-dist * 4.2);
        vec2 dir = dist > 0.0001 ? toMouse / dist : vec2(0.0);

        vec2 distortedUv = coverUv + dir * wave * 0.014 * uHover;
        // Subtle zoom on hover
        distortedUv = (distortedUv - 0.5) * (1.0 - 0.032 * uHover) + 0.5;

        // Near-zero chromatic shift (prevents heavy RGB split)
        float clampedVel = abs(clamp(uVelocity, -0.15, 0.15));
        float shift = (0.001 * uHover) + (clampedVel * 0.0015);
        float r = texture2D(uTexture, clamp(distortedUv + vec2(shift, 0.0), 0.001, 0.999)).r;
        float g = texture2D(uTexture, clamp(distortedUv, 0.001, 0.999)).g;
        float b = texture2D(uTexture, clamp(distortedUv - vec2(shift, 0.0), 0.001, 0.999)).b;

        vec3 color = vec3(r, g, b);

        // Subtle warm amber sheen near pointer when hovered
        float glow = exp(-dist * 5.0) * 0.1 * uHover;
        color += vec3(0.94, 0.62, 0.28) * glow;

        // Rounded corner alpha mask
        vec2 pxPos = (vUv - 0.5) * uPlaneSize;
        float sdf = roundedBoxSDF(pxPos, uPlaneSize * 0.5, uRadius);
        float alpha = 1.0 - smoothstep(-1.0, 1.0, sdf);
        if (alpha < 0.01) discard;

        gl_FragColor = vec4(color, alpha);
      }
    `,
  });
}
