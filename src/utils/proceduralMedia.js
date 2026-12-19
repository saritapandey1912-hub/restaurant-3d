/**
 * Procedural Dental Editorial Artwork Generator
 * ----------------------------------------------------------------------------
 * Generates minimalist, deep-navy (#0B1220) and aqua (#4FD1C5) visual cards
 * on offscreen canvases so every treatment card and doctor placeholder renders
 * sharply with zero external stock-photo dependencies.
 */

export function createTreatmentArtworkDataUrl(treatment, index = 0) {
  const width = 900;
  const height = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Deep navy studio backdrop
  const bg = ctx.createRadialGradient(
    width * 0.5,
    height * 0.36,
    30,
    width * 0.5,
    height * 0.48,
    width * 0.78
  );
  bg.addColorStop(0, '#13243f');
  bg.addColorStop(0.55, '#0b1220');
  bg.addColorStop(1, '#070c16');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Soft aqua ambient glow
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const glow = ctx.createRadialGradient(
    width * 0.5,
    height * 0.44,
    10,
    width * 0.5,
    height * 0.44,
    width * 0.46
  );
  glow.addColorStop(0, 'rgba(79, 209, 197, 0.28)');
  glow.addColorStop(0.55, 'rgba(79, 209, 197, 0.08)');
  glow.addColorStop(1, 'rgba(11, 18, 32, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  // Subtle architectural grid lines
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.06)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) {
    const y = (height / 6) * i;
    ctx.beginPath();
    ctx.moveTo(48, y);
    ctx.lineTo(width - 48, y);
    ctx.stroke();
  }

  const cx = width * 0.5;
  const cy = height * 0.47;

  // Motif per treatment discipline (pure geometric clinical abstraction)
  ctx.save();
  ctx.strokeStyle = '#4FD1C5';
  ctx.lineCap = 'round';

  if (treatment.motif === 'whitening') {
    // Radiating enamel light halos & soft pearl core
    for (let r = 80; r <= 260; r += 45) {
      ctx.globalAlpha = 1 - (r - 60) / 260;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    const core = ctx.createRadialGradient(cx - 24, cy - 28, 12, cx, cy, 115);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.55, '#b2f5ea');
    core.addColorStop(1, 'rgba(79, 209, 197, 0.12)');
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, 110, 0, Math.PI * 2);
    ctx.fill();
  } else if (treatment.motif === 'aligners') {
    // Paired orthodontic parabolic aligner arches
    for (let i = 0; i < 5; i++) {
      ctx.globalAlpha = 0.25 + i * 0.16;
      ctx.lineWidth = i === 4 ? 3 : 1.5;
      const offset = (i - 2) * 34;
      ctx.beginPath();
      ctx.moveTo(cx - 220, cy + 120 + offset);
      ctx.quadraticCurveTo(cx, cy - 220 + offset, cx + 220, cy + 120 + offset);
      ctx.stroke();
    }
  } else if (treatment.motif === 'implants') {
    // Clean geometric crown silhouette over stepped titanium fixture lines
    ctx.globalAlpha = 0.92;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(cx - 92, cy - 190, 184, 150, [56, 56, 26, 26]);
    ctx.stroke();

    ctx.fillStyle = 'rgba(79, 209, 197, 0.14)';
    ctx.fill();

    for (let s = 0; s < 6; s++) {
      const y = cy - 10 + s * 36;
      const halfW = 58 - s * 6;
      ctx.globalAlpha = 0.88 - s * 0.08;
      ctx.beginPath();
      ctx.moveTo(cx - halfW, y);
      ctx.lineTo(cx + halfW, y);
      ctx.stroke();
    }
  } else if (treatment.motif === 'root-canal') {
    // Precision microscopic target rings + tapered apex vectors
    for (let c = 0; c < 4; c++) {
      ctx.globalAlpha = 0.22 + c * 0.18;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy - 40, 42 + c * 48, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.95;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 195);
    ctx.lineTo(cx, cy + 205);
    ctx.stroke();
  } else {
    // Gentle balanced orb constellation for Kids Dentistry
    const orbs = [
      { x: cx, y: cy - 30, r: 92, alpha: 0.85 },
      { x: cx - 135, y: cy + 85, r: 52, alpha: 0.55 },
      { x: cx + 140, y: cy + 55, r: 64, alpha: 0.65 },
    ];
    orbs.forEach((orb) => {
      const grad = ctx.createRadialGradient(
        orb.x - orb.r * 0.3,
        orb.y - orb.r * 0.3,
        6,
        orb.x,
        orb.y,
        orb.r
      );
      grad.addColorStop(0, '#f1f5f9');
      grad.addColorStop(0.55, '#4fd1c5');
      grad.addColorStop(1, 'rgba(11, 18, 32, 0.2)');
      ctx.globalAlpha = orb.alpha;
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();

  // Floating subtle light specks
  for (let d = 0; d < 24; d++) {
    const a = d * 2.399 + index;
    const rad = 85 + ((d * 29) % 240);
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    ctx.fillStyle = d % 2 === 0 ? '#4FD1C5' : '#F1F5F9';
    ctx.globalAlpha = 0.3 + (d % 4) * 0.12;
    ctx.beginPath();
    ctx.arc(px, py, d % 4 === 0 ? 3.5 : 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Clinical stamp
  ctx.fillStyle = 'rgba(241, 245, 249, 0.58)';
  ctx.font = '500 18px monospace';
  ctx.fillText(`DISCIPLINE ${treatment.index}`, 48, 62);
  ctx.fillStyle = 'rgba(79, 209, 197, 0.85)';
  ctx.fillText(treatment.category, 48, height - 48);

  return canvas.toDataURL('image/png');
}

export function createDoctorPlaceholderDataUrl() {
  const width = 800;
  const height = 960;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#122038');
  bg.addColorStop(1, '#0b1220');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle aqua studio light halo
  const halo = ctx.createRadialGradient(
    width * 0.5,
    height * 0.38,
    20,
    width * 0.5,
    height * 0.44,
    width * 0.52
  );
  halo.addColorStop(0, 'rgba(79, 209, 197, 0.22)');
  halo.addColorStop(1, 'rgba(11, 18, 32, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, width, height);

  // Abstract silhouette emblem
  ctx.strokeStyle = 'rgba(79, 209, 197, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(width * 0.5, height * 0.36, 92, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(width * 0.5, height * 0.72, 210, Math.PI * 1.15, Math.PI * 1.85);
  ctx.stroke();

  ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
  ctx.font = '500 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('[DOCTOR PORTRAIT PLACEHOLDER]', width * 0.5, height - 86);
  ctx.fillStyle = 'rgba(79, 209, 197, 0.85)';
  ctx.font = '400 15px monospace';
  ctx.fillText('REPLACE WITH VERIFIED CLINICAL PHOTO', width * 0.5, height - 54);

  return canvas.toDataURL('image/png');
}
