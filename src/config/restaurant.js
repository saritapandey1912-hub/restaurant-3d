import { DISH_IMAGES, GALLERY_IMAGES } from './images.js';

/**
 * ============================================================================
 * RESTAURANT CONFIGURATION & PLACEHOLDER CONTENT
 * ============================================================================
 * Replace the placeholder values below with your restaurant's real branding,
 * dishes, imagery, 3D models (.glb with Draco compression), and contact info.
 *
 * Asset conventions:
 * - Images: place compressed .webp/.jpg files in `public/assets/images/`
 *   and set `image: '/assets/images/your-file.webp'`. Leave `null` to use the
 *   built-in procedural culinary canvas artwork.
 * - 3D Models: place Draco-compressed `.glb` files in `public/assets/models/`
 *   and set `modelUrl: '/assets/models/your-model.glb'`. Leave `null` to use
 *   the built-in procedural Three.js sculptural geometry.
 * - Audio: place an ambient loop in `public/assets/audio/ambient.mp3` and set
 *   `audio.ambientTrackUrl`. Leave `null` to use the generative Web Audio API
 *   ambient dining soundscape.
 * - Reel Video: place `/assets/videos/reel.mp4` and set `hero.reelVideoUrl`.
 *   Leave `null` to run the built-in procedural 60fps culinary film reel.
 * ============================================================================
 */

export const RESTAURANT_CONFIG = {
  // Replace "[RESTAURANT NAME]" with your restaurant brand name everywhere
  name: '[RESTAURANT NAME]',
  shortMonogram: 'RN',
  tagline: 'Contemporary Hearth & Tasting Experience',
  established: 'EST. 2026',

  // Optional custom Draco decoder path (defaults to Three.js static CDN or local /assets/draco/)
  assets: {
    dracoDecoderPath: './assets/draco/',
    heroModelUrl: null, // e.g. '/assets/models/hero-sculpture.glb'
    philosophyPlateModelUrl: null, // e.g. '/assets/models/philosophy-plate.glb'
  },

  audio: {
    // Optional MP3/OGG path. When null, Web Audio API synthesizes warm dining ambience.
    ambientTrackUrl: null, // e.g. '/assets/audio/ambient.mp3'
    masterVolume: 0.28,
  },

  hero: {
    eyebrow: 'TASTING MENU · SEASON IV',
    headline: 'We serve flavours that feel like a story',
    subcopy:
      'An intimate dialogue between open fire, coastal fermentation, and rare botanicals—plated in seven sensory chapters.',
    scrollHint: 'Scroll to explore',
    reelLabel: 'Play Reel',
    reelVideoUrl: null, // e.g. '/assets/videos/culinary-reel.mp4'
  },

  intro: {
    eyebrow: '01 · THE PROLOGUE',
    headline: 'Bold flavours, brought to life',
    body: 'Every course begins in silence—charred bone, aged miso, wild saffron threads, and cold-pressed oils suspended at the edge of smoke and light.',
  },

  dishesSection: {
    eyebrow: '02 · SIGNATURE DISHES',
    title: 'Six Courses in Motion',
    subtitle:
      'Hover each plate to disturb the glaze. Scroll to glide across the tasting progression.',
  },

  // Replace with your 6 signature dishes, photography, and optional Draco .glb models
  dishes: [
    {
      id: 'dish-01',
      index: '01',
      course: 'FIRST LIGHT',
      name: 'Charred Scallop & Saffron Dashi',
      description:
        'Hand-dived Hokkaido scallop glazed in fermented yuzu tare, set over smoked kombu broth and golden saffron oil.',
      notes: 'Saffron · Kombu · Sea Buckthorn',
      image: DISH_IMAGES.dish01.src,
      alt: DISH_IMAGES.dish01.alt,
      modelUrl: null, // e.g. '/assets/models/dish-01.glb'
      palette: { primary: '#e28735', secondary: '#2a1810', highlight: '#f5cfa0' },
    },
    {
      id: 'dish-02',
      index: '02',
      course: 'EARTH & EMBER',
      name: 'Black Garlic Celeriac Mille-Feuille',
      description:
        'Paper-thin roasted celeriac layered with 90-day aged black garlic emulsion, hazelnut praline, and winter truffle jus.',
      notes: 'Black Garlic · Truffle · Hazelnut',
      image: DISH_IMAGES.dish02.src,
      alt: DISH_IMAGES.dish02.alt,
      modelUrl: null,
      palette: { primary: '#c86d2d', secondary: '#1c1512', highlight: '#e7b98a' },
    },
    {
      id: 'dish-03',
      index: '03',
      course: 'COASTAL SMOKE',
      name: 'Dry-Aged Turbot over Bincho',
      description:
        'Seven-day dry-aged turbot kissed by white oak embers, served with fermented gooseberry beurre blanc and sea fennel.',
      notes: 'Bincho Oak · Gooseberry · Fennel',
      image: DISH_IMAGES.dish03.src,
      alt: DISH_IMAGES.dish03.alt,
      modelUrl: null,
      palette: { primary: '#d99a4e', secondary: '#14191b', highlight: '#f2e2c4' },
    },
    {
      id: 'dish-04',
      index: '04',
      course: 'THE HEARTH',
      name: 'Smoked Duck Breast & Spiced Fig',
      description:
        'Crisp honey-lacquered duck aged in beeswax, paired with charred fig reduction, cardamom jus, and pickled elderberry.',
      notes: 'Cardamom · Beeswax · Fig',
      image: DISH_IMAGES.dish04.src,
      alt: DISH_IMAGES.dish04.alt,
      modelUrl: null,
      palette: { primary: '#b85028', secondary: '#24110f', highlight: '#f0b36a' },
    },
    {
      id: 'dish-05',
      index: '05',
      course: 'CELLAR RESERVE',
      name: 'A5 Wagyu & Bone Marrow Lacquer',
      description:
        'Seared over cherrywood coals with roasted bone marrow glaze, crispy shallot ash, and mountain peppercorn jus.',
      notes: 'Cherrywood · Marrow · Sansho',
      image: DISH_IMAGES.dish05.src,
      alt: DISH_IMAGES.dish05.alt,
      modelUrl: null,
      palette: { primary: '#d67c3a', secondary: '#1a1110', highlight: '#ffd5a8' },
    },
    {
      id: 'dish-06',
      index: '06',
      course: 'FINAL MEMORY',
      name: 'Burnt Honey & Copper Pear Tart',
      description:
        'Caramelized buckwheat shell filled with poached Williams pear, smoked meadowsweet cream, and spun amber sugar.',
      notes: 'Burnt Honey · Buckwheat · Amber',
      image: DISH_IMAGES.dish06.src,
      alt: DISH_IMAGES.dish06.alt,
      modelUrl: null,
      palette: { primary: '#f0b36a', secondary: '#261a12', highlight: '#fff0d6' },
    },
  ],

  philosophy: {
    eyebrow: '03 · OUR PHILOSOPHY',
    headline: 'Where simple ingredients become unforgettable experiences',
    body: 'We treat fire as an instrument and time as a seasoning. By stripping away noise until only terroir, texture, and warmth remain, each plate becomes a quiet ritual shared around our open kitchen.',
    pillars: [
      { label: '01 · SOURCING', value: 'Hyper-seasonal coastal & biodynamic farms' },
      { label: '02 · TECHNIQUE', value: 'Live wood hearth & 12-month lacto-ferments' },
      { label: '03 · HOSPITALITY', value: '28 seats nightly · Unhurried pacing' },
    ],
  },

  gallerySection: {
    eyebrow: '04 · AMBIENCE & SPACE',
    title: 'Architecture of Warmth',
    subtitle:
      'Charred cedar, hand-troweled lime plaster, brushed copper, and candlelight tuned to linger.',
  },

  // Replace with real architectural / dining room / plating photography
  gallery: [
    {
      id: 'gal-01',
      title: 'The Hearth Counter',
      caption: 'Twelve seats facing the live oak fire',
      aspect: GALLERY_IMAGES.gallery01.aspect,
      image: GALLERY_IMAGES.gallery01.src,
      alt: GALLERY_IMAGES.gallery01.alt,
      palette: { primary: '#e28735', secondary: '#120d0a', highlight: '#f3d1a2' },
    },
    {
      id: 'gal-02',
      title: 'Hand-Thrown Stoneware',
      caption: 'Kiln-fired ceramic vessels crafted in studio',
      aspect: GALLERY_IMAGES.gallery02.aspect,
      image: GALLERY_IMAGES.gallery02.src,
      alt: GALLERY_IMAGES.gallery02.alt,
      palette: { primary: '#c86d2d', secondary: '#181412', highlight: '#e7ccb0' },
    },
    {
      id: 'gal-03',
      title: 'The Cellar Vault',
      caption: 'Low-intervention vintages & botanical infusions',
      aspect: GALLERY_IMAGES.gallery03.aspect,
      image: GALLERY_IMAGES.gallery03.src,
      alt: GALLERY_IMAGES.gallery03.alt,
      palette: { primary: '#b56333', secondary: '#130f0e', highlight: '#f0b36a' },
    },
    {
      id: 'gal-04',
      title: 'Midnight Service',
      caption: 'Warm amber acoustics & intimate table lighting',
      aspect: GALLERY_IMAGES.gallery04.aspect,
      image: GALLERY_IMAGES.gallery04.src,
      alt: GALLERY_IMAGES.gallery04.alt,
      palette: { primary: '#d99a4e', secondary: '#0d0b0a', highlight: '#fbe0b8' },
    },
  ],

  cta: {
    eyebrow: '05 · RESERVATIONS',
    headline: 'Ready for a table?',
    subcopy: 'Tasting tables release on the first of each month at 10:00 AM.',
    buttonLabel: 'Reserve a Table',
  },

  // Placeholder Contact, Hours & Socials
  contact: {
    addressLine1: '[124 Obsidian Alley, Culinary Quarter]',
    addressLine2: '[City, State 00000 · Valet Available]',
    hours: [
      { days: 'Wednesday – Friday', time: '18:00 – 23:00' },
      { days: 'Saturday – Sunday', time: '17:30 – 23:30' },
      { days: 'Monday – Tuesday', time: 'Closed (Prep & Fermentation)' },
    ],
    phone: '+1 (555) 019-2834',
    email: 'reservations@restaurant-placeholder.com',
    socials: [
      { label: 'Instagram', href: '#instagram' },
      { label: 'Journal', href: '#journal' },
      { label: 'Michelin Guide', href: '#guide' },
    ],
  },
};
