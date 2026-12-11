import * as THREE from 'three';

/**
 * GPU Particle ShaderMaterial (Spice Dust, Steam/Smoke & Grill Sparks)
 * Supports curl-like swirling turbulence AND smooth scroll morphing (`uMorph`)
 * between an organic spice/spark vortex (`position`) and a sculpted plate /
 * restaurant emblem shape (`aTargetPos`).
 */
export function createSpiceSwirlMaterial({
  pixelRatio = 1,
  swirlStrength = 1.0,
  pointScale = 18.0,
} = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uSwirlStrength: { value: swirlStrength },
      uPointScale: { value: pointScale },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uScroll: { value: 0 },
      uMorph: { value: 0 },
      uBurst: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uSwirlStrength;
      uniform float uPointScale;
      uniform vec2 uMouse;
      uniform float uScroll;
      uniform float uMorph;
      uniform float uBurst;

      attribute float aScale;
      attribute float aRandom;
      attribute vec3 aColor;
      attribute vec3 aTargetPos;

      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vColor = aColor;

        // 1. Vortex / rising tandoor sparks state
        vec3 vortexPos = position;
        float radius = length(vortexPos.xz);
        float angleOffset = uTime * (0.18 + aRandom * 0.28) * uSwirlStrength / (0.65 + radius * 0.35);
        float c = cos(angleOffset);
        float s = sin(angleOffset);
        vortexPos.xz = mat2(c, -s, s, c) * vortexPos.xz;

        // Rising ember & steam turbulence
        vortexPos.y += sin(uTime * 0.65 + aRandom * 12.0 + vortexPos.x * 0.8) * 0.24;
        vortexPos.x += cos(uTime * 0.45 + aRandom * 9.0) * 0.14;

        // 2. Morphed emblem / plate ring target state
        vec3 targetPos = aTargetPos;
        targetPos.y += sin(uTime * 1.1 + aRandom * 6.28) * 0.04;

        // Smooth staggered morph transition driven by scroll or mode pill
        float localMorph = smoothstep(aRandom * 0.35, 0.65 + aRandom * 0.35, clamp(uMorph, 0.0, 1.0));
        vec3 pos = mix(vortexPos, targetPos, localMorph);

        // SAP-style pointer repulsion field & burst dispersion
        vec2 mouseCenter = uMouse * 2.2;
        vec2 toP = pos.xy - mouseCenter;
        float mDist = length(toP) + 0.001;
        float repel = exp(-mDist * 0.85) * 0.85;
        pos.xy += normalize(toP) * repel;
        pos.z += repel * 0.45;

        if (uBurst > 0.001) {
          vec3 burstDir = normalize(pos + vec3(0.001, 0.02, 0.001));
          pos += burstDir * uBurst * (1.2 + aRandom * 2.2);
        }

        // Subtle mouse parallax response
        pos.x += uMouse.x * (0.2 + aRandom * 0.25);
        pos.y += uMouse.y * (0.16 + aRandom * 0.2);

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;

        float dist = max(-mvPosition.z, 0.5);
        gl_PointSize = clamp((aScale * uPointScale * uPixelRatio) / dist, 1.5, 36.0);

        vAlpha = smoothstep(28.0, 2.0, dist) * (0.58 + 0.42 * sin(uTime * 1.4 + aRandom * 18.0));
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;

        // Soft glowing spice/ember kernel
        float strength = pow(1.0 - d * 2.0, 2.2);
        gl_FragColor = vec4(vColor, strength * vAlpha);
      }
    `,
  });
}
