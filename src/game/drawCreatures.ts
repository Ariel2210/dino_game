// Canvas creature renderer for the in-game player.
// Each avatar keeps its own silhouette so the chosen creature is recognisable while running.

export interface CreaturePalette {
  color: string;
  accent: string;
}

export function drawCreature(
  ctx: CanvasRenderingContext2D,
  avatarId: string,
  x: number,
  y: number,
  w: number,
  h: number,
  palette: CreaturePalette
) {
  const { color, accent } = palette;
  const cream = '#fef3c7';
  const eye = '#0c0a09';

  ctx.save();
  ctx.translate(x, y);

  const cx = w / 2;

  if (avatarId === 'astro_fox') {
    // tail
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(w - 6, h * 0.62);
    ctx.quadraticCurveTo(w + 10, h * 0.45, w - 2, h * 0.3);
    ctx.quadraticCurveTo(w - 10, h * 0.45, w - 10, h * 0.68);
    ctx.closePath();
    ctx.fill();
    // body
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx - 4, h * 0.72, w * 0.34, h * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // ears
    ctx.beginPath();
    ctx.moveTo(cx - 16, h * 0.34);
    ctx.lineTo(cx - 13, h * 0.06);
    ctx.lineTo(cx - 4, h * 0.24);
    ctx.closePath();
    ctx.moveTo(cx + 2, h * 0.24);
    ctx.lineTo(cx + 12, h * 0.07);
    ctx.lineTo(cx + 14, h * 0.34);
    ctx.closePath();
    ctx.fill();
    // head
    ctx.beginPath();
    ctx.arc(cx - 2, h * 0.38, w * 0.3, 0, Math.PI * 2);
    ctx.fill();
    // muzzle
    ctx.fillStyle = cream;
    ctx.beginPath();
    ctx.ellipse(cx - 1, h * 0.47, w * 0.16, h * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();
    // eyes
    drawEyes(ctx, cx - 10, cx + 6, h * 0.36, eye);
  } else if (avatarId === 'quantum_ghost') {
    // ghost body with wavy bottom
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(6, h - 8);
    ctx.lineTo(6, h * 0.42);
    ctx.arc(cx, h * 0.38, w * 0.4, Math.PI, 0);
    ctx.lineTo(w - 6, h - 8);
    for (let i = 0; i < 3; i++) {
      const base = w - 6 - (i * (w - 12)) / 3;
      ctx.quadraticCurveTo(base - (w - 12) / 6, h, base - (w - 12) / 3, h - 8);
    }
    ctx.closePath();
    ctx.fill();
    // inner glow
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.ellipse(cx, h * 0.45, w * 0.2, h * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // eyes
    ctx.fillStyle = eye;
    ctx.beginPath();
    ctx.ellipse(cx - 8, h * 0.36, 3.2, 4.6, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 8, h * 0.36, 3.2, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(cx - 7, h * 0.34, 1.1, 0, Math.PI * 2);
    ctx.arc(cx + 9, h * 0.34, 1.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (avatarId === 'solar_phoenix') {
    // tail
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(cx - 6, h * 0.8);
    ctx.lineTo(cx - 12, h);
    ctx.lineTo(cx, h * 0.86);
    ctx.lineTo(cx + 12, h);
    ctx.lineTo(cx + 6, h * 0.8);
    ctx.closePath();
    ctx.fill();
    // wings
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(cx - 6, h * 0.45);
    ctx.quadraticCurveTo(-2, h * 0.4, 2, h * 0.72);
    ctx.quadraticCurveTo(cx - 4, h * 0.62, cx - 6, h * 0.56);
    ctx.closePath();
    ctx.moveTo(cx + 6, h * 0.45);
    ctx.quadraticCurveTo(w + 2, h * 0.4, w - 2, h * 0.72);
    ctx.quadraticCurveTo(cx + 4, h * 0.62, cx + 6, h * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    // body
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx, h * 0.6, w * 0.18, h * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    // head
    ctx.beginPath();
    ctx.arc(cx, h * 0.26, w * 0.16, 0, Math.PI * 2);
    ctx.fill();
    // crest
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(cx - 4, h * 0.14);
    ctx.lineTo(cx - 8, 0);
    ctx.lineTo(cx - 1, h * 0.1);
    ctx.lineTo(cx + 2, h * 0.02);
    ctx.lineTo(cx + 4, h * 0.12);
    ctx.closePath();
    ctx.fill();
    // beak
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(cx + w * 0.16, h * 0.25);
    ctx.lineTo(cx + w * 0.3, h * 0.29);
    ctx.lineTo(cx + w * 0.16, h * 0.32);
    ctx.closePath();
    ctx.fill();
    // eye
    ctx.fillStyle = eye;
    ctx.beginPath();
    ctx.arc(cx + 4, h * 0.24, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (avatarId === 'mecha_dino') {
    // tail
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(10, h * 0.72);
    ctx.quadraticCurveTo(0, h * 0.72, 2, h * 0.9);
    ctx.lineTo(14, h * 0.82);
    ctx.closePath();
    ctx.fill();
    // body/head silhouette
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(10, h * 0.82);
    ctx.lineTo(10, h * 0.55);
    ctx.quadraticCurveTo(12, h * 0.28, 24, h * 0.3);
    ctx.lineTo(26, h * 0.12);
    ctx.quadraticCurveTo(30, 0, 38, h * 0.06);
    ctx.quadraticCurveTo(w - 2, h * 0.16, w - 4, h * 0.4);
    ctx.lineTo(w - 10, h * 0.55);
    ctx.lineTo(w - 10, h * 0.82);
    ctx.closePath();
    ctx.fill();
    // spikes
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(18, h * 0.36);
    ctx.lineTo(12, h * 0.26);
    ctx.lineTo(21, h * 0.26);
    ctx.closePath();
    ctx.moveTo(24, h * 0.26);
    ctx.lineTo(22, h * 0.12);
    ctx.lineTo(29, h * 0.2);
    ctx.closePath();
    ctx.fill();
    // belly
    ctx.fillStyle = cream;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(20, h * 0.7, w * 0.14, h * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // eye
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(w - 14, h * 0.22, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = eye;
    ctx.beginPath();
    ctx.arc(w - 13, h * 0.22, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (avatarId === 'neon_valkyrie') {
    // halo
    ctx.strokeStyle = cream;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, 5, w * 0.2, 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    // wings
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(cx - 4, h * 0.44);
    ctx.quadraticCurveTo(-4, h * 0.22, 2, h * 0.3);
    ctx.quadraticCurveTo(6, h * 0.4, cx - 4, h * 0.54);
    ctx.closePath();
    ctx.moveTo(cx + 4, h * 0.44);
    ctx.quadraticCurveTo(w + 4, h * 0.22, w - 2, h * 0.3);
    ctx.quadraticCurveTo(w - 6, h * 0.4, cx + 4, h * 0.54);
    ctx.closePath();
    ctx.fill();
    // torso
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx, h * 0.42);
    ctx.lineTo(cx + 9, h * 0.55);
    ctx.lineTo(cx + 6, h * 0.94);
    ctx.lineTo(cx - 6, h * 0.94);
    ctx.lineTo(cx - 9, h * 0.55);
    ctx.closePath();
    ctx.fill();
    // head
    ctx.beginPath();
    ctx.arc(cx, h * 0.3, w * 0.18, 0, Math.PI * 2);
    ctx.fill();
    // helmet
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.18, h * 0.27);
    ctx.lineTo(cx + w * 0.18, h * 0.27);
    ctx.lineTo(cx + w * 0.12, h * 0.17);
    ctx.lineTo(cx - w * 0.12, h * 0.17);
    ctx.closePath();
    ctx.fill();
    // eyes
    drawEyes(ctx, cx - 6, cx + 6, h * 0.33, eye, 1.6);
  } else {
    // cyber lynx (default)
    // tail
    ctx.strokeStyle = accent;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w - 8, h * 0.7);
    ctx.quadraticCurveTo(w + 6, h * 0.6, w - 2, h * 0.36);
    ctx.stroke();
    // body
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx - 4, h * 0.72, w * 0.34, h * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // ears
    ctx.beginPath();
    ctx.moveTo(cx - 16, h * 0.32);
    ctx.lineTo(cx - 14, h * 0.04);
    ctx.lineTo(cx - 3, h * 0.22);
    ctx.closePath();
    ctx.moveTo(cx + 1, h * 0.22);
    ctx.lineTo(cx + 12, h * 0.05);
    ctx.lineTo(cx + 14, h * 0.32);
    ctx.closePath();
    ctx.fill();
    // head
    ctx.beginPath();
    ctx.arc(cx - 2, h * 0.38, w * 0.3, 0, Math.PI * 2);
    ctx.fill();
    // visor
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.roundRect(cx - 13, h * 0.33, 24, 7, 4);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(cx - 6, h * 0.37, 1.6, 0, Math.PI * 2);
    ctx.arc(cx + 4, h * 0.37, 1.6, 0, Math.PI * 2);
    ctx.fill();
    // muzzle
    ctx.fillStyle = cream;
    ctx.beginPath();
    ctx.ellipse(cx - 1, h * 0.5, w * 0.13, h * 0.07, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawEyes(
  ctx: CanvasRenderingContext2D,
  leftX: number,
  rightX: number,
  y: number,
  eyeColor: string,
  radius = 2.2
) {
  ctx.fillStyle = eyeColor;
  ctx.beginPath();
  ctx.arc(leftX, y, radius, 0, Math.PI * 2);
  ctx.arc(rightX, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(leftX + 0.7, y - 0.7, radius * 0.35, 0, Math.PI * 2);
  ctx.arc(rightX + 0.7, y - 0.7, radius * 0.35, 0, Math.PI * 2);
  ctx.fill();
}
