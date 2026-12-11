import * as THREE from 'three';

/**
 * Custom GLSL Liquid-Gold Culinary Morphing Orb Shader
 * Organic 3D vertex displacement + iridescent saffron/copper Fresnel rim light
 * for the Hero centerpiece.
 */
export function createMorphBlobMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uBaseColor: { value: new THREE.Color('#1c120b') },
      uGoldColor: { value: new THREE.Color('#f0b36a') },
      uEmberColor: { value: new THREE.Color('#e26422') },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uScroll;
      uniform vec2 uMouse;

      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying float vNoise;

      // Smooth 3D trig-harmonic displacement (fast & artifact-free)
      float harmonicNoise(vec3 p, float t) {
        float a = sin(p.x * 2.4 + t * 1.4) * cos(p.y * 2.1 - t * 1.1) * sin(p.z * 2.5 + t * 0.9);
        float b = sin(p.y * 4.2 - t * 1.9 + p.z * 3.1) * cos(p.x * 3.8 + t * 1.3);
        return a * 0.65 + b * 0.35;
      }

      void main() {
        vec3 dir = normalize(position);
        float amp = 0.16 + clamp(uScroll * 1.2, 0.0, 0.22);
        float n = harmonicNoise(dir, uTime);
        float nDx = harmonicNoise(dir + vec3(0.03, 0.0, 0.0), uTime);
        float nDy = harmonicNoise(dir + vec3(0.0, 0.03, 0.0), uTime);

        vec3 displaced = position + dir * (n * amp);
        // Subtle mouse pull
        displaced.xy += uMouse * 0.12 * (0.5 + n * 0.5);

        // Perturbed normal for crisp glossy highlights
        vec3 approxNormal = normalize(normal - vec3(nDx - n, nDy - n, 0.0) * 3.2);
        vNormal = normalize(normalMatrix * approxNormal);

        vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
        vViewDir = normalize(-mvPos.xyz);
        vNoise = n;

        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseColor;
      uniform vec3 uGoldColor;
      uniform vec3 uEmberColor;

      varying vec3 vNormal;
      varying vec3 vViewDir;
      varying float vNoise;

      void main() {
        vec3 N = normalize(vNormal);
        vec3 V = normalize(vViewDir);

        // Studio 3-point lighting
        vec3 keyDir = normalize(vec3(0.6, 0.8, 0.7));
        vec3 rimDir = normalize(vec3(-0.8, -0.3, 0.4));

        float diff = max(dot(N, keyDir), 0.0);
        vec3 H = normalize(keyDir + V);
        float spec = pow(max(dot(N, H), 0.0), 42.0);

        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.6);
        float rimGlow = max(dot(N, rimDir), 0.0) * 0.5 + fresnel;

        vec3 col = uBaseColor;
        col += uEmberColor * diff * 0.72;
        col += mix(uEmberColor, uGoldColor, clamp(vNoise * 0.5 + 0.5, 0.0, 1.0)) * rimGlow * 1.15;
        col += vec3(1.0, 0.92, 0.78) * spec * 1.35;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}
