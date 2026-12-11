/**
 * Dedicated Fullscreen WebGL Fluid Wipe Transition (`#transition-overlay`)
 * ----------------------------------------------------------------------------
 * Renders an organic liquid sauce-pour / smoke-sweep fbm shader across the
 * screen during section/page transitions, with zero Three.js overhead.
 */
export class TransitionWipeGL {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = null;
    this.program = null;
    this.progress = 0;
    this.direction = 1; // 1 = pour in (bottom->top), -1 = reveal out
    this.time = 0;

    if (!canvas) return;
    this._initGL();
  }

  _initGL() {
    const gl =
      this.canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false }) ||
      this.canvas.getContext('experimental-webgl', { alpha: true });
    if (!gl) return;
    this.gl = gl;

    const vertSrc = `
      attribute vec2 aPos;
      varying vec2 vUv;
      void main() {
        vUv = aPos * 0.5 + 0.5;
        gl_Position = vec4(aPos, 0.0, 1.0);
      }
    `;

    const fragSrc = `
      precision mediump float;
      varying vec2 vUv;
      uniform float uProgress;
      uniform float uTime;
      uniform float uDirection;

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
          p *= 2.02;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        float n = fbm(vec2(vUv.x * 3.8, vUv.y * 2.5 + uTime * 0.35));
        float sweep = uDirection > 0.0 ? vUv.y : (1.0 - vUv.y);
        float front = sweep + (n - 0.5) * 0.28;
        float threshold = mix(-0.2, 1.25, uProgress);

        float mask = 1.0 - smoothstep(threshold - 0.08, threshold + 0.04, front);
        float edgeGlow = smoothstep(threshold - 0.14, threshold - 0.02, front) * mask;

        vec3 baseColor = vec3(0.055, 0.045, 0.04); // warm obsidian reduction
        vec3 saffronEdge = vec3(0.89, 0.53, 0.21); // glowing saffron/amber pour edge
        vec3 col = mix(baseColor, saffronEdge, edgeGlow * 0.72);

        gl_FragColor = vec4(col, mask);
      }
    `;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };

    const vs = compile(gl.VERTEX_SHADER, vertSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      this.gl = null;
      return;
    }

    this.program = prog;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    this.uProgress = gl.getUniformLocation(prog, 'uProgress');
    this.uTime = gl.getUniformLocation(prog, 'uTime');
    this.uDirection = gl.getUniformLocation(prog, 'uDirection');

    this.resize();
  }

  resize() {
    if (!this.gl) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(window.innerWidth * dpr);
    this.canvas.height = Math.floor(window.innerHeight * dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  isReady() {
    return Boolean(this.gl && this.program);
  }

  render(progress, direction = 1, time = 0) {
    if (!this.gl) return;
    const gl = this.gl;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.uniform1f(this.uProgress, progress);
    gl.uniform1f(this.uTime, time);
    gl.uniform1f(this.uDirection, direction);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
