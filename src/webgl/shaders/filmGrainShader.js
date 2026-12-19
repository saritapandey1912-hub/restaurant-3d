/**
 * Custom GLSL Post-Processing Shader:
 * Subtle Depth-of-Field Bokeh Blur + Animated Film Grain + Navy Vignette
 */
export const FilmGrainShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrainIntensity: { value: 0.036 },
    uVignetteStrength: { value: 0.32 },
    uDofStrength: { value: 0.0022 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrainIntensity;
    uniform float uVignetteStrength;
    uniform float uDofStrength;
    varying vec2 vUv;

    float random(vec2 co) {
      return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453123);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float distSq = dot(centered, centered);

      // Subtle peripheral depth-of-field bokeh tap around screen edges
      float blurRadius = smoothstep(0.08, 0.55, distSq) * uDofStrength;
      vec4 color = texture2D(tDiffuse, vUv);
      if (blurRadius > 0.0001) {
        vec4 c1 = texture2D(tDiffuse, vUv + vec2(blurRadius, blurRadius));
        vec4 c2 = texture2D(tDiffuse, vUv + vec2(-blurRadius, blurRadius));
        vec4 c3 = texture2D(tDiffuse, vUv + vec2(blurRadius, -blurRadius));
        vec4 c4 = texture2D(tDiffuse, vUv + vec2(-blurRadius, -blurRadius));
        color = mix(color, (c1 + c2 + c3 + c4) * 0.25, 0.55);
      }

      // Animated high-frequency organic film grain
      float grain = random(vUv * 850.0 + fract(uTime * 1.37)) - 0.5;
      color.rgb += grain * uGrainIntensity;

      // Subtle warm obsidian vignette
      float vignette = smoothstep(0.18, 0.78, distSq) * uVignetteStrength;
      color.rgb *= (1.0 - vignette);

      gl_FragColor = color;
    }
  `,
};
