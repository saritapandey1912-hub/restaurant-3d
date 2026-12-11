# [RESTAURANT NAME] — Immersive 3D Fine Dining Website

An original, award-style 3D single-page fine-dining experience built with **Vite**, **Three.js (WebGL + GLSL shaders)**, **GSAP + ScrollTrigger**, and **Lenis**.

## Setup & Scripts

```bash
pnpm install
pnpm dev      # Start local Vite dev server
pnpm build    # Build production bundle in dist/
pnpm preview  # Preview production build locally
```

## Folder Structure

```text
restaurant-3d/
├── index.html                        # Semantic HTML, SEO/JSON-LD meta, header, overlay, 7 sections, modals
├── vite.config.js                    # Vite config, glTF/Draco asset support & chunk splitting
├── public/
│   ├── images/
│   │   ├── dishes/                   # 6 signature dish photos (1600px .jpg)
│   │   └── gallery/                  # 4 ambience/gallery photos (1600px .jpg)
│   └── assets/
│       ├── draco/                    # Three.js Draco decoder (.wasm + wrappers)
│       ├── models/                   # Drop Draco-compressed .glb dish/hero models here
│       └── audio/                    # Drop optional ambient.mp3 dining-room loop here
└── src/
    ├── main.js                       # App bootstrap & WebGL availability detection/fallback
    ├── config/
    │   ├── images.js                 # SINGLE FILE for all dish & gallery image paths
    │   └── restaurant.js             # Central placeholder text, dishes, gallery, hours & asset paths
    ├── audio/AmbientAudio.js         # Generative Web Audio ambient soundscape + optional MP3 loop
    ├── styles/                       # tokens.css, base.css, layout.css, sections.css
    ├── ui/
    │   ├── Preloader.js              # 0–100% counter & SVG emblem reveal
    │   ├── CustomCursor.js           # Viscous fluid sauce/oil blob cursor + droplet trail
    │   └── ScrollChoreography.js     # Lenis smooth scroll, GSAP word reveals & horizontal dish pin
    ├── utils/
    │   ├── dom.js                    # Content hydration, split words, loading state, magnetic buttons
    │   ├── proceduralMedia.js        # Canvas artwork fallback & Play Reel fallback
    │   └── transitions.js            # Fluid shader wipe, staggered menu overlay, reel & reserve modals
    └── webgl/
        ├── shaders/
        │   ├── filmGrainShader.js    # Post-processing DOF edge bokeh, film grain & warm vignette
        │   ├── spiceSwirlShader.js   # Morphing GPU particle vortex shader (spices, steam & sparks)
        │   ├── steamShader.js        # Rising fbm culinary vapor shader for hero dish
        │   └── imageDistortShader.js # Hover liquid ripple + RGB chromatic shift + SDF corners
        ├── AssetLoader.js            # GLTFLoader + DRACOLoader + TextureLoader
        ├── HeroObjects.js            # Hero rotating plate, glass cloche, steam, wine glass & culinary floaters
        ├── DishShowcase3D.js         # Scene 3 3D pedestals for the 6 signature dishes
        ├── PhilosophyScene3D.js      # Scene 4 rotating ceramic plate + morphing GPU spice vortex
        ├── PhysicsPlayground3D.js    # Interactive cannon-es falling plates/bowls/ingredients around CTA
        ├── TransitionWipeGL.js       # Fullscreen WebGL fluid sauce-pour / smoke-sweep wipe
        ├── MediaPlanes3D.js          # DOM-synced GLSL shader planes with per-frame <img> fallback
        └── WebGLWorld.js             # Master renderer (DPR <= 2), spline camera & EffectComposer
```

## Replacing Placeholder Content & Assets

1. **Restaurant Name, Menu, Address, Hours & Contact**:
   Edit `src/config/restaurant.js` (and update `<title>`, `<meta>`, and JSON-LD in `index.html`).
2. **Dishes & Gallery Photography**:
   Add `.webp` or `.jpg` images to `public/assets/images/` and set `image: '/assets/images/...'` in `src/config/restaurant.js`. Leave `null` to use the built-in procedural studio artwork.
3. **3D Models (glTF + Draco)**:
   Add compressed `.glb` files to `public/assets/models/` and set `heroModelUrl`, `philosophyPlateModelUrl`, or `dishes[i].modelUrl` in `src/config/restaurant.js`.
4. **Reel Video & Ambient Audio**:
   Set `hero.reelVideoUrl` (e.g. `'/assets/videos/reel.mp4'`) and `audio.ambientTrackUrl` (e.g. `'/assets/audio/ambient.mp3'`) in `src/config/restaurant.js`.
5. **Reservation Backend**:
   Connect your booking API inside `initReserveAndNewsletter()` in `src/utils/transitions.js`.
