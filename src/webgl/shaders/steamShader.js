import * as THREE from 'three';

/**
 * Custom GLSL Rising Steam / Culinary Vapor Shader
 * Gently curls and dissipates upward above the hero plated dish.
 */
export function createSteamMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
      uColor: { value: new THREE.Color('#f3ede4') },
      uWarmTint: { value: new THREE.Color('#f0b36a') },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vec3 pos = position;

        // Rising organic curl turbulence
        float heightFactor = uv.y;
        float swayX = sin(uv.y * 4.2 - uTime * 1.35 + pos.z * 2.0) * 0.24 * heightFactor;
        float swayZ = cos(uv.y * 3.5 - uTime * 1.1 + pos.x * 2.0) * 0.18 * heightFactor;

        pos.x += swayX;
        pos.z += swayZ;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uColor;
      uniform vec3 uWarmTint;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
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
        vec2 p = vec2(vUv.x * 2.6, vUv.y * 3.4 - uTime * 0.42);
        float n = fbm(p);

        // Soft horizontal and vertical fade
        float edgeX = smoothstep(0.0, 0.35, vUv.x) * smoothstep(1.0, 0.65, vUv.x);
        float edgeY = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.25, vUv.y);

        float alpha = smoothstep(0.32, 0.78, n) * edgeX * edgeY * 0.24 * uIntensity;
        if (alpha < 0.005) discard;

        vec3 col = mix(uWarmTint, uColor, vUv.y);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}
