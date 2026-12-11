import * as THREE from 'three';

/**
 * Custom GLSL Hearth Flame & Ember Core Shader
 * Renders flickering warm saffron/amber/crimson fire tongues beneath the
 * exploded 3D tasting dish layers in Scene 3.5 ("Hearth & Alchemy").
 */
export function createHearthFlameMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float sway = sin(uv.y * 5.0 - uTime * 3.2 + pos.x * 2.0) * 0.14 * uv.y;
        pos.x += sway;
        pos.z += cos(uv.y * 4.2 - uTime * 2.6) * 0.1 * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 centered = vUv - vec2(0.5, 0.0);
        float taper = 1.0 - smoothstep(0.0, 0.5, abs(centered.x) / max(1.0 - vUv.y * 0.72, 0.15));
        float n = fbm(vec2(vUv.x * 4.5, vUv.y * 3.8 - uTime * 1.85));

        float flameShape = taper * (1.0 - vUv.y) * smoothstep(0.24, 0.85, n + (1.0 - vUv.y) * 0.35);
        float alpha = clamp(flameShape * 0.75 * uIntensity, 0.0, 1.0);
        if (alpha < 0.008) discard;

        vec3 coreColor = vec3(1.0, 0.86, 0.55);   // bright golden core
        vec3 midColor = vec3(0.92, 0.48, 0.14);   // saffron flame
        vec3 edgeColor = vec3(0.68, 0.18, 0.07);  // ember crimson

        vec3 col = mix(edgeColor, midColor, smoothstep(0.1, 0.5, flameShape));
        col = mix(col, coreColor, smoothstep(0.55, 0.9, flameShape));

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}
