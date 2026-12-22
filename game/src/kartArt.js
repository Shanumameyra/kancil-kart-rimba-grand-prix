// Vector kart art, drawn fresh every frame: body, wheels, spoiler, driver
// with animal ears, exhaust flames and drift smoke. No image files at all,
// so every kart stays crisp at any distance and recolours per racer.

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wheel(ctx, x, y, w, h, spin) {
  ctx.fillStyle = '#111827';
  roundRect(ctx, x - w / 2, y - h, w, h, w * 0.32); ctx.fill();
  ctx.fillStyle = '#374151';
  roundRect(ctx, x - w * 0.32, y - h * 0.86, w * 0.64, h * 0.72, w * 0.2); ctx.fill();
  ctx.strokeStyle = '#9ca3af'; ctx.lineWidth = Math.max(1, w * 0.09);
  ctx.beginPath();
  const a = spin % (Math.PI * 2);
  ctx.moveTo(x - Math.cos(a) * w * 0.26, y - h * 0.5 - Math.sin(a) * h * 0.3);
  ctx.lineTo(x + Math.cos(a) * w * 0.26, y - h * 0.5 + Math.sin(a) * h * 0.3);
  ctx.stroke();
}

function ears(ctx, animal, cx, cy, s, color) {
  ctx.fillStyle = color;
  if (animal === 'mouse-deer' || animal === 'tiger' || animal === 'monkey' || animal === 'rhino') {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + dir * 0.34 * s, cy - 0.52 * s, 0.16 * s, 0.3 * s, dir * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (animal === 'elephant') {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + dir * 0.52 * s, cy - 0.18 * s, 0.3 * s, 0.42 * s, dir * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (animal === 'peacock') {
    ctx.strokeStyle = color; ctx.lineWidth = 0.07 * s;
    for (const dir of [-0.7, 0, 0.7]) {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 0.55 * s);
      ctx.lineTo(cx + dir * 0.5 * s, cy - 1.15 * s);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + dir * 0.5 * s, cy - 1.2 * s, 0.13 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (animal === 'crocodile' || animal === 'turtle') {
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 0.3 * s - 0.12 * s, cy - 0.55 * s);
      ctx.lineTo(cx + i * 0.3 * s, cy - 0.95 * s);
      ctx.lineTo(cx + i * 0.3 * s + 0.12 * s, cy - 0.55 * s);
      ctx.fill();
    }
  }
}

// Draw one kart from behind. (x, y) is the ground contact point, s is the
// kart's width in pixels. opts: steer (-1..1), drift, boost, spin, shield,
// star, ghost (semi-transparent), name label for rivals.
export function drawKart(ctx, x, y, s, racer, opts = {}) {
  const steer = opts.steer || 0;
  const lean = steer * 0.06 + (opts.drift || 0) * 0.16;
  ctx.save();
  ctx.translate(x, y);
  if (opts.ghost) ctx.globalAlpha = 0.55;
  if (opts.spin) ctx.rotate(Math.sin(opts.spin * 22) * 0.5);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(0, -0.02 * s, 0.58 * s, 0.13 * s, 0, 0, Math.PI * 2); ctx.fill();

  ctx.rotate(lean);

  // Exhaust flames when boosting
  if (opts.boost) {
    for (const dir of [-1, 1]) {
      const fl = (0.34 + Math.random() * 0.3) * s;
      const grad = ctx.createLinearGradient(0, -0.16 * s, 0, -0.16 * s + fl);
      grad.addColorStop(0, '#fef08a'); grad.addColorStop(0.45, '#f97316'); grad.addColorStop(1, 'rgba(220,38,38,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(dir * 0.2 * s - 0.09 * s, -0.18 * s);
      ctx.lineTo(dir * 0.2 * s + 0.09 * s, -0.18 * s);
      ctx.lineTo(dir * 0.2 * s, -0.18 * s + fl);
      ctx.closePath(); ctx.fill();
    }
  }

  // Rear wheels (big) and front wheels (small, turned by steering)
  wheel(ctx, -0.46 * s, 0, 0.3 * s, 0.42 * s, opts.wheelSpin || 0);
  wheel(ctx, 0.46 * s, 0, 0.3 * s, 0.42 * s, opts.wheelSpin || 0);
  wheel(ctx, -0.4 * s + steer * 0.03 * s, -0.34 * s, 0.2 * s, 0.3 * s, opts.wheelSpin || 0);
  wheel(ctx, 0.4 * s + steer * 0.03 * s, -0.34 * s, 0.2 * s, 0.3 * s, opts.wheelSpin || 0);

  // Chassis + nose
  ctx.fillStyle = racer.trim;
  roundRect(ctx, -0.44 * s, -0.42 * s, 0.88 * s, 0.34 * s, 0.12 * s); ctx.fill();
  ctx.fillStyle = racer.body;
  roundRect(ctx, -0.4 * s, -0.52 * s, 0.8 * s, 0.36 * s, 0.14 * s); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  roundRect(ctx, -0.34 * s, -0.52 * s, 0.68 * s, 0.1 * s, 0.05 * s); ctx.fill();
  // Racing stripe
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, -0.09 * s, -0.52 * s, 0.18 * s, 0.34 * s, 0.05 * s); ctx.fill();
  // Side pods
  ctx.fillStyle = racer.body;
  roundRect(ctx, -0.56 * s, -0.4 * s, 0.2 * s, 0.26 * s, 0.08 * s); ctx.fill();
  roundRect(ctx, 0.36 * s, -0.4 * s, 0.2 * s, 0.26 * s, 0.08 * s); ctx.fill();
  // Exhaust pipes
  ctx.fillStyle = '#4b5563';
  for (const dir of [-1, 1]) { roundRect(ctx, dir * 0.2 * s - 0.07 * s, -0.26 * s, 0.14 * s, 0.12 * s, 0.04 * s); ctx.fill(); }

  // Seat + driver torso
  ctx.fillStyle = '#1f2937';
  roundRect(ctx, -0.26 * s, -0.78 * s, 0.52 * s, 0.42 * s, 0.12 * s); ctx.fill();
  ctx.fillStyle = racer.trim;
  roundRect(ctx, -0.2 * s, -0.86 * s, 0.4 * s, 0.36 * s, 0.14 * s); ctx.fill();
  // Arms to the wheel
  ctx.strokeStyle = racer.trim; ctx.lineWidth = 0.11 * s; ctx.lineCap = 'round';
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(dir * 0.18 * s, -0.78 * s);
    ctx.lineTo(dir * 0.3 * s + steer * 0.05 * s, -0.58 * s);
    ctx.stroke();
  }
  // Steering wheel
  ctx.strokeStyle = '#111827'; ctx.lineWidth = 0.055 * s;
  ctx.beginPath(); ctx.ellipse(steer * 0.05 * s, -0.6 * s, 0.17 * s, 0.12 * s, steer * 0.4, 0, Math.PI * 2); ctx.stroke();

  // Helmet + animal ears
  ears(ctx, racer.animal, 0, -0.92 * s, s * 0.62, racer.trim);
  const hg = ctx.createRadialGradient(-0.1 * s, -1.12 * s, 0.05 * s, 0, -0.95 * s, 0.42 * s);
  hg.addColorStop(0, '#ffffff'); hg.addColorStop(0.35, racer.helmet); hg.addColorStop(1, racer.body);
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.arc(0, -0.95 * s, 0.245 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  roundRect(ctx, -0.055 * s, -1.19 * s, 0.11 * s, 0.44 * s, 0.05 * s); ctx.fill();

  // Spoiler
  ctx.fillStyle = '#1f2937';
  roundRect(ctx, -0.3 * s, -0.66 * s, 0.09 * s, 0.24 * s, 0.03 * s); ctx.fill();
  roundRect(ctx, 0.21 * s, -0.66 * s, 0.09 * s, 0.24 * s, 0.03 * s); ctx.fill();
  ctx.fillStyle = racer.body;
  roundRect(ctx, -0.52 * s, -0.74 * s, 1.04 * s, 0.13 * s, 0.05 * s); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.max(6, 0.1 * s)}px Trebuchet MS, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (s > 46) ctx.fillText(racer.name.toUpperCase(), 0, -0.675 * s);

  // Leaf shield bubble / star aura
  if (opts.shield || opts.star) {
    ctx.strokeStyle = opts.star ? 'rgba(253,224,71,0.95)' : 'rgba(74,222,128,0.9)';
    ctx.fillStyle = opts.star ? 'rgba(253,224,71,0.16)' : 'rgba(74,222,128,0.14)';
    ctx.lineWidth = Math.max(2, 0.035 * s);
    ctx.beginPath(); ctx.ellipse(0, -0.6 * s, 0.63 * s, 0.7 * s, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  ctx.restore();

  // Name plate for rivals (not rotated with the kart)
  if (opts.label && s > 34) {
    ctx.save();
    ctx.font = `bold ${Math.min(17, Math.max(10, s * 0.16))}px Trebuchet MS, sans-serif`;
    ctx.textAlign = 'center';
    const w = ctx.measureText(opts.label).width + 14;
    ctx.fillStyle = 'rgba(6,32,21,0.72)';
    roundRect(ctx, x - w / 2, y - 1.62 * s, w, 20, 9); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(opts.label, x, y - 1.62 * s + 14);
    ctx.restore();
  }
}

export { roundRect };
