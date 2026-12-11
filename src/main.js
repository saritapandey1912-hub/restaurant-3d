import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/sections.css';

import {
  detectWebGLSupport,
  initCardTilt,
  initLazyImages,
  initMagneticButtons,
  populateContent,
  splitHeadlineWords,
} from './utils/dom.js';
import { Preloader } from './ui/Preloader.js';
import { CustomCursor } from './ui/CustomCursor.js';
import { ScrollChoreography } from './ui/ScrollChoreography.js';
import { AmbientAudio } from './audio/AmbientAudio.js';
import {
  initMenuOverlay,
  initReelModal,
  initReserveAndNewsletter,
} from './utils/transitions.js';
import { WebGLWorld } from './webgl/WebGLWorld.js';

async function bootstrap() {
  // 1. Hydrate DOM from src/config/restaurant.js placeholders
  populateContent();
  splitHeadlineWords();
  initLazyImages();

  // 2. Initialize WebGL world or lightweight CSS fallback
  const canvas = document.getElementById('webgl-canvas');
  let webglWorld = null;

  const initScenePromise = (async () => {
    if (canvas && detectWebGLSupport()) {
      try {
        webglWorld = new WebGLWorld(canvas);
        await webglWorld.init();
      } catch (err) {
        console.warn('[WebGL] Falling back to lightweight CSS atmosphere:', err);
        document.documentElement.classList.add('webgl-fallback');
        webglWorld = null;
      }
    } else {
      document.documentElement.classList.add('webgl-fallback');
    }
  })();

  // 3. Run Preloader (0 -> 100%) until 3D scene is ready
  const preloader = new Preloader();
  await preloader.run(initScenePromise);

  // 4. Initialize smooth scroll choreography, audio, cursor, and modals
  const customCursor = new CustomCursor();
  const choreography = new ScrollChoreography(webglWorld, customCursor);
  choreography.init();

  new AmbientAudio();
  initMagneticButtons();
  initCardTilt();
  initReelModal();

  document.getElementById('rain-ingredients-btn')?.addEventListener('click', () => {
    webglWorld?.physicsPlayground?.rainMore();
  });

  const { openReserveModal } = initReserveAndNewsletter();
  initMenuOverlay({
    scrollToSection: (selector) => choreography.scrollToSection(selector),
    openReserveModal,
  });
}

bootstrap();
