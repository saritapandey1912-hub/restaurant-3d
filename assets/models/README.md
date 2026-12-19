# 3D Models (glTF + Draco)

Place Draco-compressed `.glb` models in this folder (`public/assets/models/`) and reference them in `src/config/restaurant.js`:

- `assets.heroModelUrl`: e.g. `'/assets/models/hero-sculpture.glb'`
- `assets.philosophyPlateModelUrl`: e.g. `'/assets/models/philosophy-plate.glb'`
- `dishes[i].modelUrl`: e.g. `'/assets/models/dish-01.glb'`

## Draco Compression Tip
Use `gltf-transform` to compress `.glb` models before deployment:
```bash
npx @gltf-transform/cli optimize input.glb public/assets/models/dish-01.glb --compress draco --texture-compress webp
```
Also place the Three.js Draco decoder files (`draco_decoder.wasm`, `draco_wasm_wrapper.js`) in `public/assets/draco/` (found in `node_modules/three/examples/jsm/libs/draco/gltf/`).
