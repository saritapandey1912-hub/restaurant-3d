/**
 * Procedural Culinary & Architectural Artwork Generator
 * ----------------------------------------------------------------------------
 * Generates high-contrast, studio-lit fine-dining visuals on offscreen canvases
 * so the site renders richly out of the box without external image dependencies.
 * Replace `image: null` in `src/config/restaurant.js` with your real `.webp`
 * or `.jpg` paths whenever photography is ready.
 */

export function createDishArtworkDataUrl(dish, index = 0) {
  const width = 960;
  const height = 720;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const { primary, secondary, highlight } = dish.palette || {
    primary: '#e28735',
    secondary: '#1d1410',
    highlight: '#f5cfa0',
  };

  // Moody table backdrop
  const bg = ctx.createRadialGradient(width * 0.45, height * 0.4, 40, width * 0.5, height * 0.5, width * 0.72);
  bg.addColorStop(0, secondary);
  bg.addColorStop(0.65, '#0d0b0a');
  bg.addColorStop(1, '#060504');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Soft studio spotlight sweep
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const spot = ctx.createRadialGradient(width * 0.36, height * 0.32, 10, width * 0.42, height * 0.38, width * 0.48);
  spot.addColorStop(0, `${primary}44`);
  spot.addColorStop(0.5, `${primary}14`);
  spot.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // Hand-thrown dark ceramic plate
  const cx = width * 0.5;
  const cy = height * 0.52;
  const plateRadius = 235;

  // Plate shadow
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.68)';
  ctx.beginPath();
  ctx.ellipse(cx + 18, cy + 28, plateRadius * 1.04, plateRadius * 0.94, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Outer rim
  const rimGrad = ctx.createLinearGradient(cx - plateRadius, cy - plateRadius, cx + plateRadius, cy + plateRadius);
  rimGrad.addColorStop(0, '#2a2420');
  rimGrad.addColorStop(0.5, '#151210');
  rimGrad.addColorStop(1, '#0c0a09');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, plateRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = `${highlight}38`;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Inner well
  const wellGrad = ctx.createRadialGradient(cx - 45, cy - 45, 16, cx, cy, plateRadius * 0.72);
  wellGrad.addColorStop(0, '#201a16');
  wellGrad.addColorStop(1, '#0b0908');
  ctx.fillStyle = wellGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, plateRadius * 0.74, 0, Math.PI * 2);
  ctx.fill();

  // Saffron / reduction sauce swirl
  ctx.save();
  ctx.strokeStyle = primary;
  ctx.lineWidth = 14 + (index % 3) * 4;
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.86;
  ctx.beginPath();
  for (let i = 0; i <= 42; i++) {
    const t = i / 42;
    const angle = t * Math.PI * 2.1 + index * 0.9;
    const r = 42 + Math.sin(t * Math.PI) * 78;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r * 0.85;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();

  // Hero plated sculptural morsels
  const pieces = 3 + (index % 3);
  for (let p = 0; p < pieces; p++) {
    const a = (p / pieces) * Math.PI * 2 + index * 0.55;
    const dist = p === 0 ? 0 : 52 + (p % 2) * 18;
    const px = cx + Math.cos(a) * dist;
    const py = cy + Math.sin(a) * dist * 0.82;
    const rx = p === 0 ? 54 : 34;
    const ry = p === 0 ? 40 : 25;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(a * 0.4);
    const morselGrad = ctx.createRadialGradient(-10, -10, 4, 0, 0, rx);
    morselGrad.addColorStop(0, highlight);
    morselGrad.addColorStop(0.55, primary);
    morselGrad.addColorStop(1, '#26140c');
    ctx.fillStyle = morselGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Micro-oil droplets & gold leaf / spice dust
  for (let d = 0; d < 28; d++) {
    const angle = d * 2.399 + index;
    const rad = 28 + ((d * 17) % 135);
    const dx = cx + Math.cos(angle) * rad;
    const dy = cy + Math.sin(angle) * rad * 0.88;
    const size = d % 5 === 0 ? 5.5 : 2.2;
    ctx.fillStyle = d % 3 === 0 ? highlight : primary;
    ctx.globalAlpha = d % 5 === 0 ? 0.85 : 0.55;
    ctx.beginPath();
    ctx.arc(dx, dy, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Editorial plate stamp in corner
  ctx.fillStyle = 'rgba(243, 237, 228, 0.45)';
  ctx.font = '500 18px monospace';
  ctx.fillText(`COURSE ${dish.index}`, 42, 54);
  ctx.fillStyle = `${highlight}99`;
  ctx.fillText(dish.course, 42, height - 42);

  return canvas.toDataURL('image/jpeg', 0.88);
}

export function createGalleryArtworkDataUrl(item, index = 0) {
  const width = 900;
  const height = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const { primary, secondary, highlight } = item.palette || {
    primary: '#e28735',
    secondary: '#14100d',
    highlight: '#f3d1a2',
  };

  // Architectural wall & warm candlelight gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#090807');
  bg.addColorStop(0.5, secondary);
  bg.addColorStop(1, '#060504');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Architectural vertical slats / cedar louvers
  ctx.save();
  const slatCount = 14 + (index % 4) * 3;
  for (let i = 0; i < slatCount; i++) {
    const x = (i / slatCount) * width;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 225, 190, 0.03)' : 'rgba(0, 0, 0, 0.25)';
    ctx.fillRect(x, 0, width / slatCount / 2, height);
  }
  ctx.restore();

  // Warm architectural arch & hearth glow
  const archX = width * (0.45 + (index % 2) * 0.12);
  const archY = height * 0.46;
  const glow = ctx.createRadialGradient(archX, archY, 18, archX, archY, width * 0.56);
  glow.addColorStop(0, `${highlight}66`);
  glow.addColorStop(0.35, `${primary}35`);
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Sculptural ring / pendant light silhouette
  ctx.strokeStyle = `${highlight}55`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(archX, archY - 40, 150 + index * 18, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `${primary}88`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(archX, archY + 120, 220, 75, -0.14 + index * 0.08, 0, Math.PI * 2);
  ctx.stroke();

  // Table candle glow dots
  for (let c = 0; c < 4; c++) {
    const cx = width * (0.24 + c * 0.17);
    const cy = height * (0.68 + ((c + index) % 2) * 0.06);
    const cGlow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 68);
    cGlow.addColorStop(0, '#fff2d8');
    cGlow.addColorStop(0.25, `${primary}aa`);
    cGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, 68, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(243, 237, 228, 0.45)';
  ctx.font = '500 18px monospace';
  ctx.fillText(`0${index + 1} · ${item.title.toUpperCase()}`, 44, height - 48);

  return canvas.toDataURL('image/jpeg', 0.88);
}

/**
 * Animated canvas culinary film reel used when `hero.reelVideoUrl` is null.
 */
export class ProceduralReelPlayer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rafId = null;
    this.startTime = 0;
  }

  start() {
    this.stop();
    this.canvas.width = 1280;
    this.canvas.height = 720;
    this.startTime = performance.now();

    const draw = (now) => {
      const t = (now - this.startTime) * 0.001;
      const { width, height } = this.canvas;
      const ctx = this.ctx;

      ctx.fillStyle = '#090807';
      ctx.fillRect(0, 0, width, height);

      // Animated ember & saffron light waves
      for (let i = 0; i < 4; i++) {
        const x = width * (0.5 + Math.cos(t * (0.35 + i * 0.12) + i) * 0.25);
        const y = height * (0.5 + Math.sin(t * (0.42 + i * 0.09) + i * 1.4) * 0.2);
        const grad = ctx.createRadialGradient(x, y, 10, x, y, 360);
        grad.addColorStop(0, i % 2 === 0 ? 'rgba(226,135,53,0.42)' : 'rgba(184,93,40,0.3)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Rotating culinary ring motif
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate(t * 0.25);
      ctx.strokeStyle = 'rgba(240, 179, 106, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 220, 130, 0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(Math.PI / 3);
      ctx.strokeStyle = 'rgba(243, 237, 228, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 240, 145, -0.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Chapter title cycle
      const chapters = [
        'I · LIVE OAK EMBER',
        'II · COASTAL FERMENTATION',
        'III · SAFFRON & SMOKE',
        'IV · TWENTY-EIGHT SEATS NIGHTLY',
      ];
      const idx = Math.floor(t / 3) % chapters.length;
      ctx.fillStyle = 'rgba(243, 237, 228, 0.9)';
      ctx.font = '400 44px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(chapters[idx], width / 2, height / 2 + 14);

      this.rafId = requestAnimationFrame(draw);
    };

    this.rafId = requestAnimationFrame(draw);
  }

  stop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
