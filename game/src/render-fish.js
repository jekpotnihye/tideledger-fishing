// Drawing each species so it looks like itself: body plan, markings, fins.

function bodyPath(ctx, len, hgt, shape) {
  ctx.beginPath();
  if (shape === 'eel') {
    ctx.moveTo(-len / 2, 0);
    ctx.bezierCurveTo(-len * 0.2, -hgt * 0.7, len * 0.25, -hgt * 0.55, len / 2, -hgt * 0.1);
    ctx.bezierCurveTo(len * 0.25, hgt * 0.4, -len * 0.2, hgt * 0.55, -len / 2, 0);
  } else if (shape === 'long') {
    ctx.moveTo(-len / 2, 0);
    ctx.bezierCurveTo(-len * 0.25, -hgt * 0.62, len * 0.3, -hgt * 0.5, len / 2, 0);
    ctx.bezierCurveTo(len * 0.3, hgt * 0.5, -len * 0.25, hgt * 0.62, -len / 2, 0);
  } else {
    ctx.moveTo(-len / 2, 0);
    ctx.bezierCurveTo(-len * 0.28, -hgt, len * 0.28, -hgt * 0.92, len / 2, -hgt * 0.08);
    ctx.bezierCurveTo(len * 0.3, hgt * 0.8, -len * 0.3, hgt * 0.88, -len / 2, 0);
  }
  ctx.closePath();
}

function drawBoot(ctx, len) {
  const h = len * 0.62;
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -h);
  ctx.lineTo(len * 0.14, -h);
  ctx.lineTo(len * 0.14, h * 0.25);
  ctx.bezierCurveTo(len * 0.42, h * 0.3, len * 0.52, h * 0.45, len * 0.52, h * 0.72);
  ctx.lineTo(-len * 0.18, h * 0.72);
  ctx.closePath();
  ctx.fillStyle = '#6e5136'; ctx.fill();
  ctx.fillStyle = '#4c3620';
  ctx.fillRect(-len * 0.2, h * 0.6, len * 0.74, h * 0.16);
  ctx.fillRect(-len * 0.2, -h, len * 0.36, h * 0.18);
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = Math.max(1.4, len * 0.03);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-len * 0.1, -h * 0.62 + i * h * 0.3);
    ctx.lineTo(len * 0.06, -h * 0.5 + i * h * 0.3);
    ctx.stroke();
  }
  ctx.fillStyle = '#5f7d4f';
  ctx.beginPath(); ctx.ellipse(len * 0.3, h * 0.55, len * 0.12, h * 0.1, 0.4, 0, 6.29); ctx.fill();
}

// size 1 ≈ 92px long. dir 1 faces right. opts: {alpha, silhouette, angle}
export function drawFish(ctx, species, x, y, size, dir, phase, opts = {}) {
  const len = 92 * size * (species.shape === 'long' || species.shape === 'eel' ? 1.35 : 1);
  const hgt = len * (species.shape === 'round' ? 0.34 : species.shape === 'eel' ? 0.13 : 0.24);
  const wag = Math.sin(phase) * 0.16;
  ctx.save();
  ctx.translate(x, y);
  if (opts.angle) ctx.rotate(opts.angle);
  ctx.scale(dir, 1);
  ctx.globalAlpha = opts.alpha ?? 1;

  if (species.shape === 'boot') { drawBoot(ctx, len * 0.8); ctx.restore(); return; }

  const body = opts.silhouette ? 'rgba(16,52,66,0.82)' : species.body;
  const belly = opts.silhouette ? 'rgba(16,52,66,0.82)' : species.belly;
  const fin = opts.silhouette ? 'rgba(12,42,54,0.85)' : species.fin;
  const mark = opts.silhouette ? 'rgba(10,36,46,0.6)' : species.mark;

  // Tail, wagging with the swim phase.
  ctx.save();
  ctx.translate(-len / 2, 0);
  ctx.rotate(wag);
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(-len * 0.3, -hgt * 0.95);
  ctx.quadraticCurveTo(-len * 0.2, 0, -len * 0.3, hgt * 0.95);
  ctx.closePath();
  ctx.fillStyle = fin; ctx.fill();
  ctx.restore();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -hgt * 0.82);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 1.5, len * 0.24, -hgt * 0.78);
  ctx.quadraticCurveTo(0, -hgt * 0.6, -len * 0.18, -hgt * 0.82);
  ctx.fillStyle = fin; ctx.fill();

  // Body with a pale belly.
  bodyPath(ctx, len, hgt, species.shape);
  const grad = ctx.createLinearGradient(0, -hgt, 0, hgt);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad; ctx.fill();

  // Species markings, clipped to the body.
  ctx.save();
  bodyPath(ctx, len, hgt, species.shape);
  ctx.clip();
  ctx.fillStyle = mark;
  if (species.id === 'perch' || species.id === 'pike') {
    ctx.globalAlpha *= 0.55;
    for (let i = 0; i < 5; i++) {
      const bx = -len * 0.32 + i * len * 0.16;
      ctx.beginPath();
      ctx.ellipse(bx, 0, len * 0.035, hgt * 1.05, 0.25, 0, 6.29);
      ctx.fill();
    }
  } else if (species.id === 'trout' || species.id === 'dace' || species.id === 'minnow') {
    ctx.globalAlpha *= 0.6;
    for (let i = 0; i < 9; i++) {
      const sx = -len * 0.36 + (i % 5) * len * 0.17;
      const sy = -hgt * 0.45 + Math.floor(i / 5) * hgt * 0.7 + (i % 2) * hgt * 0.2;
      ctx.beginPath(); ctx.arc(sx, sy, len * 0.028, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha /= 0.6;
    ctx.strokeStyle = mark; ctx.lineWidth = len * 0.035; ctx.globalAlpha *= 0.5;
    ctx.beginPath(); ctx.moveTo(-len * 0.45, hgt * 0.12); ctx.quadraticCurveTo(0, -hgt * 0.1, len * 0.45, hgt * 0.05); ctx.stroke();
  } else if (species.id === 'koi') {
    const patches = ['#e86a92', '#3fa7a0', '#ffb340', '#e86a92'];
    patches.forEach((color, i) => {
      ctx.fillStyle = opts.silhouette ? mark : color;
      ctx.beginPath();
      ctx.ellipse(-len * 0.3 + i * len * 0.2, (i % 2 ? 1 : -1) * hgt * 0.3, len * 0.085, hgt * 0.42, i * 0.7, 0, 6.29);
      ctx.fill();
    });
  } else if (species.id === 'carp' || species.id === 'sturgeon') {
    ctx.strokeStyle = mark; ctx.lineWidth = Math.max(1, len * 0.014); ctx.globalAlpha *= 0.5;
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(-len * 0.34 + i * len * 0.14 + (row % 2) * len * 0.07, -hgt * 0.5 + row * hgt * 0.5, len * 0.075, 0.15, Math.PI - 0.15);
        ctx.stroke();
      }
    }
    if (species.id === 'sturgeon') {
      ctx.fillStyle = opts.silhouette ? mark : '#e8ddf2';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.ellipse(-len * 0.3 + i * len * 0.16, -hgt * 0.72, len * 0.045, hgt * 0.22, 0, 0, 6.29);
        ctx.fill();
      }
    }
  } else if (species.id === 'eel') {
    ctx.strokeStyle = mark; ctx.lineWidth = len * 0.03; ctx.globalAlpha *= 0.45;
    ctx.beginPath(); ctx.moveTo(-len * 0.48, 0); ctx.quadraticCurveTo(0, -hgt * 0.5, len * 0.48, -hgt * 0.1); ctx.stroke();
  }
  ctx.restore();

  // Pectoral fin.
  ctx.save();
  ctx.translate(len * 0.16, hgt * 0.35);
  ctx.rotate(0.6 + Math.sin(phase * 1.4) * 0.25);
  ctx.beginPath();
  ctx.ellipse(0, len * 0.07, len * 0.05, len * 0.11, 0, 0, 6.29);
  ctx.fillStyle = fin; ctx.fill();
  ctx.restore();

  // Gill curve, eye, mouth.
  ctx.strokeStyle = mark; ctx.lineWidth = Math.max(1.2, len * 0.02); ctx.globalAlpha *= 0.65;
  ctx.beginPath(); ctx.arc(len * 0.3, 0, hgt * 0.78, -1.1, 1.1); ctx.stroke();
  ctx.globalAlpha = opts.alpha ?? 1;
  if (!opts.silhouette) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(len * 0.37, -hgt * 0.32, len * 0.045, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#17242b';
    ctx.beginPath(); ctx.arc(len * 0.385, -hgt * 0.32, len * 0.026, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(len * 0.395, -hgt * 0.42, len * 0.01, 0, 6.29); ctx.fill();
  }
  ctx.strokeStyle = mark; ctx.lineWidth = Math.max(1.2, len * 0.018);
  ctx.beginPath();
  ctx.moveTo(len * 0.5, hgt * 0.12);
  ctx.quadraticCurveTo(len * 0.44, hgt * 0.3, len * 0.38, hgt * 0.26);
  ctx.stroke();

  // Catfish whiskers.
  if (species.shape === 'catfish') {
    ctx.strokeStyle = fin; ctx.lineWidth = Math.max(1.2, len * 0.016);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.47, hgt * 0.18);
      ctx.quadraticCurveTo(len * 0.62, hgt * (0.18 + s * 0.5), len * 0.56, hgt * (0.18 + s * 1.05));
      ctx.stroke();
    }
  }
  ctx.restore();
}
