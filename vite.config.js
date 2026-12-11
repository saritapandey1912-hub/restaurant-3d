import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base so the bundle works both at root (/) and on GitHub Pages (/repo-name/)
  base: './',
  // Support .glb / .gltf / .hdr / .ktx2 / .wasm (Draco) assets cleanly
  assetsInclude: ['**/*.glb', '**/*.gltf', '**/*.hdr', '**/*.wasm'],
  build: {
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          motion: ['gsap', 'lenis'],
        },
      },
    },
  },
  server: {
    host: true,
    port: 5173,
    allowedHosts: true,
  },
  preview: {
    host: true,
    port: 4176,
    allowedHosts: true,
  },
});
