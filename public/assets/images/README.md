# Photography & Dish Images

Place compressed `.webp` or `.jpg` images (recommended max width `1400px`, `< 250KB`) in `public/assets/images/` and update `image` in `src/config/restaurant.js`:

- `dishes[i].image`: e.g. `'/assets/images/dish-01.webp'`
- `gallery[i].image`: e.g. `'/assets/images/gallery-01.webp'`

When set to `null`, the site automatically renders studio-lit procedural culinary artwork via `src/utils/proceduralMedia.js`.
