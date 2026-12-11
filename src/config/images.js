/**
 * ============================================================================
 * CENTRAL IMAGE CONFIGURATION (SWAP ANY IMAGE IN ONE LINE)
 * ============================================================================
 * Local high-resolution 1600px photos are stored in:
 *   - /public/images/dishes/
 *   - /public/images/gallery/
 *
 * To replace any image with your own photography:
 *   1. Drop your .jpg/.webp file into /public/images/dishes/ or /public/images/gallery/
 *   2. Update the single `src` line below (or point `src` directly to an Unsplash/CDN URL).
 * ============================================================================
 */

export const DISH_IMAGES = {
  dish01: {
    src: './images/dishes/dish-01-scallop-saffron.jpg',
    unsplashSource: 'https://images.unsplash.com/photo-1735485462654-a43339aafe06?auto=format&fit=crop&w=1600&q=80',
    alt: 'Charred Hokkaido scallop glazed in fermented yuzu tare with caviar and golden saffron dashi',
  },
  dish02: {
    src: './images/dishes/dish-02-celeriac-truffle.jpg',
    unsplashSource: 'https://images.unsplash.com/photo-1546549032-9571cd6b27df?auto=format&fit=crop&w=1600&q=80',
    alt: 'Black garlic celeriac mille-feuille plated with hazelnut praline and shaved winter truffle jus',
  },
  dish03: {
    src: './images/dishes/dish-03-aged-turbot.jpg',
    unsplashSource: 'https://images.unsplash.com/photo-1598576887372-fccd3172229f?auto=format&fit=crop&w=1600&q=80',
    alt: 'Dry-aged turbot roasted over binchotan oak embers with sea fennel and fermented gooseberry beurre blanc',
  },
  dish04: {
    src: './images/dishes/dish-04-smoked-duck.jpg',
    unsplashSource: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1600&q=80',
    alt: 'Beeswax-aged smoked duck breast with honey lacquer, charred fig reduction, and cardamom jus',
  },
  dish05: {
    src: './images/dishes/dish-05-wagyu-marrow.jpg',
    unsplashSource: 'https://images.unsplash.com/photo-1432139555190-58524dae6a55?auto=format&fit=crop&w=1600&q=80',
    alt: 'Cherrywood-seared A5 Wagyu steak finished with bone marrow glaze and crispy shallot ash',
  },
  dish06: {
    src: './images/dishes/dish-06-honey-pear-tart.jpg',
    unsplashSource: 'https://images.unsplash.com/photo-1600798058166-d52ee3afc542?auto=format&fit=crop&w=1600&q=80',
    alt: 'Caramelized tarts and seasonal patisserie mignardises plated in warm evening light',
  },
};

export const GALLERY_IMAGES = {
  gallery01: {
    src: './images/gallery/gallery-01-hearth-counter.jpg',
    unsplashSource: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=1600&q=80',
    alt: 'Chef plating courses at the twelve-seat open-fire hearth counter',
    aspect: '4 / 5',
  },
  gallery02: {
    src: './images/gallery/gallery-02-stoneware-plating.jpg',
    unsplashSource: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1600&q=80',
    alt: 'Warm candlelit dining room featuring dark cedar tables and custom stoneware',
    aspect: '16 / 9',
  },
  gallery03: {
    src: './images/gallery/gallery-03-cellar-vault.jpg',
    unsplashSource: 'https://images.unsplash.com/photo-1680209667591-ff5930635a09?auto=format&fit=crop&w=1600&q=80',
    alt: 'Intimate wine cellar vault stocked with low-intervention vintages and warm timber shelving',
    aspect: '1 / 1',
  },
  gallery04: {
    src: './images/gallery/gallery-04-midnight-service.jpg',
    unsplashSource: 'https://images.unsplash.com/photo-1556742393-d75f468bfcb0?auto=format&fit=crop&w=1600&q=80',
    alt: 'Evening tasting service bathed in warm amber pendant lighting',
    aspect: '4 / 5',
  },
};
