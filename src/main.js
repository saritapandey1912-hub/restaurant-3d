import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/sections.css';

import {
  detectWebGLSupport,
  initCardTilt,
  initLazyImages,
  initMagneticButtons,
  isMobileViewport,
  populateContent,
  prefersReducedMotion,
  splitHeadlineWords,
} from './utils/dom.js';
import { Preloader } from './ui/Preloader.js';
import { CustomCursor } from './ui/CustomCursor.js';
import { ScrollChoreography } from './ui/ScrollChoreography.js';
import { AmbientAudio } from './audio/AmbientAudio.js';
import { initAppointmentForm, initMenuOverlay } from './utils/transitions.js';
import { WebGLWorld } from './webgl/WebGLWorld.js';

async function bootstrap() {
  // 1. Hydrate dental clinic copy, treatments, doctor & clinic placeholders
  populateContent();
  splitHeadlineWords();
  initLazyImages();

  // 2. Mobile-first rule: bypass heavy WebGL on phones / touch viewports or reduced motion
  const canvas = document.getElementById('webgl-canvas');
  const shouldUseLightweightFallback =
    !canvas || isMobileViewport() || !detectWebGLSupport() || prefersReducedMotion();

  let webglWorld = null;
  const initScenePromise = (async () => {
    if (!shouldUseLightweightFallback) {
      try {
        webglWorld = new WebGLWorld(canvas);
        await webglWorld.init();
      } catch (err) {
        console.warn('[WebGL] Switching to lightweight CSS fallback:', err);
        document.documentElement.classList.add('webgl-fallback');
        webglWorld = null;
      }
    } else {
      document.documentElement.classList.add('webgl-fallback');
    }
  })();

  // 3. Run smooth Preloader (0 -> 100%)
  const preloader = new Preloader();
  await preloader.run(initScenePromise);

  // 4. Initialize smooth scroll choreography, sound controller (off by default), cursor, & forms
  const customCursor = new CustomCursor();
  const choreography = new ScrollChoreography(webglWorld, customCursor);
  choreography.init();

  new AmbientAudio();
  initMagneticButtons();
  initCardTilt();
  initAppointmentForm();
  initMenuOverlay({
    scrollToSection: (selector) => choreography.scrollToSection(selector),
  });
}

bootstrap();
