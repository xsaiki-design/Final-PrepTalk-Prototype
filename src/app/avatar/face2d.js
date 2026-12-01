// Draws the avatar's face with Canvas 2D. Used as the texture on the 3D head and for
// face-option thumbnails, and as a lightweight fallback while the 3D module loads.

const INK = '#1A1A1A';

// cfg: { eyes, brows, mouth, cheeks, sweat } ids. W is the canvas width; H its height.
// scale sets the feature size and spread how far apart the eyes and cheeks sit. The 3D head
// passes its own layout (cy, mouthDy, cheekDy, mouthW) measured from docs/avatar/reference.png.
export function drawFace(ctx, W, cfg, { blink = false, H = W, scale = 1, spread = 1, cy, mouthDy = .165, cheekDy = .1, mouthW = 1 } = {}) {
  const f = cfg, S = H * scale, lw = k => k * S, CX = W / 2, CY = cy ?? H / 2;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const EY = CY - .03 * S, EXs = [CX - .165 * S * spread, CX + .165 * S * spread], MY = CY + mouthDy * S;
  const ck = [[CX - .265 * S * spread, CY + cheekDy * S], [CX + .265 * S * spread, CY + cheekDy * S]];
  if (f.cheeks === 'blush' || f.cheeks === 'both') {   // soft, feathered pink (#F28B9A at about 60%)
    ck.forEach(([x, y]) => {
      ctx.save(); ctx.translate(x, y); ctx.scale(1, .6);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, .075 * S);
      g.addColorStop(0, 'rgba(242,139,154,.62)'); g.addColorStop(.55, 'rgba(242,139,154,.5)'); g.addColorStop(1, 'rgba(242,139,154,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, .075 * S, 0, 7); ctx.fill(); ctx.restore();
    });
  }
  if (f.cheeks === 'freckles' || f.cheeks === 'both') {
    ctx.fillStyle = 'rgba(40,20,15,.55)';
    ck.forEach(([x, y]) => [[-.022, -.012], [.004, -.02], [-.006, .01], [.022, .004]].forEach(([dx, dy]) => {
      ctx.beginPath(); ctx.arc(x + dx * S, y + dy * S, .0085 * S, 0, 7); ctx.fill();
    }));
  }
  const bead = (x, y, rx = .052, ry = .068) => {
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(x, y, rx * S, ry * S, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + rx * .32 * S, y - ry * .38 * S, rx * .33 * S, 0, 7); ctx.fill();
  };
  const arc = (x, y) => {
    ctx.strokeStyle = INK; ctx.lineWidth = lw(.024); ctx.beginPath();
    ctx.moveTo(x - .056 * S, y + .022 * S); ctx.quadraticCurveTo(x, y - .07 * S, x + .056 * S, y + .022 * S); ctx.stroke();
  };
  const closed = (x, y) => {
    ctx.strokeStyle = INK; ctx.lineWidth = lw(.02); ctx.beginPath();
    ctx.moveTo(x - .05 * S, y); ctx.quadraticCurveTo(x, y + .025 * S, x + .05 * S, y); ctx.stroke();
  };
  const eye = (x, y, i) => {
    const t = f.eyes;
    if (blink && !['happy', 'spiral'].includes(t) && !(t === 'wink' && i === 1)) return closed(x, y);
    if (t === 'bead') bead(x, y);
    else if (t === 'shiny') {
      ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = lw(.012);
      ctx.beginPath(); ctx.ellipse(x, y, .078 * S, .088 * S, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(x + .004 * S, y + .012 * S, .054 * S, .064 * S, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - .016 * S, y - .014 * S, .024 * S, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(x + .022 * S, y + .034 * S, .01 * S, 0, 7); ctx.fill();
    } else if (t === 'happy') arc(x, y);
    else if (t === 'dot') { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(x, y, .03 * S, .04 * S, 0, 0, 7); ctx.fill(); }
    else if (t === 'wink') { i === 0 ? bead(x, y) : arc(x, y); }
    else if (t === 'sleepy') {
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(x, y + .008 * S, .052 * S, .06 * S, 0, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = lw(.02); ctx.beginPath(); ctx.moveTo(x - .064 * S, y + .004 * S); ctx.lineTo(x + .064 * S, y + .004 * S); ctx.stroke();
    } else if (t === 'fierce') {
      const s = i === 0 ? 1 : -1; ctx.save(); ctx.beginPath();
      ctx.moveTo(x - .09 * S, y + .1 * S); ctx.lineTo(x + .09 * S, y + .1 * S);
      ctx.lineTo(x + .09 * S, y + (s > 0 ? -.005 : -.06) * S); ctx.lineTo(x - .09 * S, y + (s > 0 ? -.06 : -.005) * S); ctx.closePath(); ctx.clip();
      bead(x, y); ctx.restore();
    } else if (t === 'spiral') {
      ctx.strokeStyle = INK; ctx.lineWidth = lw(.014); ctx.beginPath();
      for (let a = 0; a < Math.PI * 5.2; a += .1) { const r = .006 * S + a * .0036 * S; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; a === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py); }
      ctx.stroke();
    } else if (t === 'star') {
      ctx.fillStyle = INK; ctx.beginPath();
      for (let k = 0; k < 10; k++) { const r = k % 2 ? .03 * S : .07 * S, a = -Math.PI / 2 + k * Math.PI / 5; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
      ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + .012 * S, y - .016 * S, .012 * S, 0, 7); ctx.fill();
    } else if (t === 'heart') {
      const r = .036 * S; ctx.fillStyle = '#E2335A'; ctx.beginPath();
      ctx.moveTo(x, y + r * 1.7); ctx.bezierCurveTo(x - r * 2.4, y + r * .2, x - r * 1.5, y - r * 1.9, x, y - r * .7);
      ctx.bezierCurveTo(x + r * 1.5, y - r * 1.9, x + r * 2.4, y + r * .2, x, y + r * 1.7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(x - r * .7, y - r * .45, r * .32, 0, 7); ctx.fill();
    }
  };
  EXs.forEach((x, i) => eye(x, EY, i));
  ctx.strokeStyle = INK; ctx.lineWidth = lw(.03);
  const brow = p => { ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.quadraticCurveTo(p[2], p[3], p[4], p[5]); ctx.stroke(); };
  EXs.forEach((x, i) => {
    const s = i === 0 ? 1 : -1, y = EY - .13 * S; // s: +1 for the left eye, whose inner side is +x
    if (f.brows === 'soft') brow([x - .058 * S, y + .012 * S, x, y - .022 * S, x + .058 * S, y + .012 * S]);
    if (f.brows === 'raised') brow([x - .058 * S, y - .012 * S, x, y - .05 * S, x + .058 * S, y - .012 * S]);
    if (f.brows === 'angry') brow([x - s * .06 * S, y - .02 * S, x, y, x + s * .058 * S, y + .03 * S]);
    if (f.brows === 'worried') brow([x - s * .06 * S, y + .025 * S, x, y, x + s * .058 * S, y - .025 * S]);
    if (f.brows === 'bold') { ctx.save(); ctx.lineWidth = lw(.05); brow([x - .05 * S, y + .004 * S, x, y - .016 * S, x + .05 * S, y + .004 * S]); ctx.restore(); }
  });
  if (f.sweat) {
    const x = CX + .36 * S * spread, y = EY - .16 * S, r = .03 * S;
    ctx.fillStyle = '#9FDBF5'; ctx.strokeStyle = INK; ctx.lineWidth = lw(.008); ctx.beginPath();
    ctx.moveTo(x, y - r * 2.2); ctx.bezierCurveTo(x + r * .9, y - r * .6, x + r, y, x + r, y + r * .3); ctx.arc(x, y + r * .3, r, 0, Math.PI); ctx.bezierCurveTo(x - r, y, x - r * .9, y - r * .6, x, y - r * 2.2);
    ctx.fill(); ctx.stroke();
  }
  ctx.save(); ctx.translate(CX, MY); ctx.scale(mouthW, 1); ctx.translate(-CX, -MY);
  ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineWidth = lw(.022);
  const m = f.mouth, cx = CX;
  if (m === 'smile') { ctx.beginPath(); ctx.moveTo(cx - .048 * S, MY - .006 * S); ctx.quadraticCurveTo(cx, MY + .05 * S, cx + .048 * S, MY - .006 * S); ctx.stroke(); }
  if (m === 'grin') {
    ctx.beginPath(); ctx.moveTo(cx - .07 * S, MY - .016 * S); ctx.quadraticCurveTo(cx, MY + .1 * S, cx + .07 * S, MY - .016 * S); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#F07C8C'; ctx.beginPath(); ctx.ellipse(cx, MY + .04 * S, .032 * S, .016 * S, 0, 0, 7); ctx.fill();
  }
  if (m === 'beam') {
    ctx.beginPath(); ctx.moveTo(cx - .085 * S, MY - .02 * S); ctx.quadraticCurveTo(cx, MY + .11 * S, cx + .085 * S, MY - .02 * S); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = '#fff'; ctx.fillRect(cx - .09 * S, MY - .03 * S, .18 * S, .032 * S);
    ctx.fillStyle = '#F07C8C'; ctx.beginPath(); ctx.ellipse(cx, MY + .07 * S, .04 * S, .022 * S, 0, 0, 7); ctx.fill(); ctx.restore();
  }
  if (m === 'teeth') {
    const w = .15 * S, h = .07 * S; ctx.fillStyle = INK; rr(ctx, cx - w / 2 - .008 * S, MY - h / 2 - .008 * S, w + .016 * S, h + .016 * S, h * .55); ctx.fill();
    ctx.fillStyle = '#fff'; rr(ctx, cx - w / 2, MY - h / 2, w, h, h * .4); ctx.fill(); ctx.lineWidth = lw(.008);
    [-1, 0, 1].forEach(k => { ctx.beginPath(); ctx.moveTo(cx + k * w / 4, MY - h / 2); ctx.lineTo(cx + k * w / 4, MY + h / 2); ctx.stroke(); });
    ctx.beginPath(); ctx.moveTo(cx - w / 2, MY); ctx.lineTo(cx + w / 2, MY); ctx.stroke();
  }
  if (m === 'o') { ctx.beginPath(); ctx.ellipse(cx, MY + .01 * S, .024 * S, .032 * S, 0, 0, 7); ctx.fill(); }
  if (m === 'cat') { ctx.beginPath(); ctx.moveTo(cx - .05 * S, MY - .008 * S); ctx.quadraticCurveTo(cx - .025 * S, MY + .04 * S, cx, MY); ctx.quadraticCurveTo(cx + .025 * S, MY + .04 * S, cx + .05 * S, MY - .008 * S); ctx.stroke(); }
  if (m === 'wobble') {
    ctx.lineWidth = lw(.018); ctx.beginPath();
    for (let k = 0; k <= 40; k++) { const x = cx - .065 * S + k * .13 * S / 40, y = MY + Math.sin(k / 40 * Math.PI * 4) * .012 * S; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
  }
  if (m === 'smirk') { ctx.beginPath(); ctx.moveTo(cx - .045 * S, MY + .012 * S); ctx.quadraticCurveTo(cx + .01 * S, MY + .03 * S, cx + .055 * S, MY - .022 * S); ctx.stroke(); }
  if (m === 'tongue') {
    ctx.beginPath(); ctx.moveTo(cx - .05 * S, MY - .006 * S); ctx.quadraticCurveTo(cx, MY + .045 * S, cx + .05 * S, MY - .006 * S); ctx.stroke();
    ctx.fillStyle = '#F07C8C'; ctx.lineWidth = lw(.012); ctx.beginPath(); ctx.moveTo(cx + .002 * S, MY + .018 * S);
    ctx.quadraticCurveTo(cx + .008 * S, MY + .07 * S, cx + .03 * S, MY + .06 * S); ctx.quadraticCurveTo(cx + .046 * S, MY + .05 * S, cx + .034 * S, MY + .012 * S);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (m === 'flat') { ctx.beginPath(); ctx.moveTo(cx - .04 * S, MY + .01 * S); ctx.lineTo(cx + .04 * S, MY + .01 * S); ctx.stroke(); }
  ctx.restore();
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

export function shadeHex(hex, k) { // lighten (k>0) or darken (k<0) in HSL
  let r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0, l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = (mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; }
  l = Math.max(0, Math.min(1, l + k));
  const f = n => { const q = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round((l - a * Math.max(-1, Math.min(q - 3, 9 - q, 1))) * 255).toString(16).padStart(2, '0'); };
  return '#' + f(0) + f(8) + f(4);
}

// A round "head" with the face on it, as a data URL. Cached.
const swatchCache = new Map();
export function faceSwatch(head, face, px = 112) {
  const key = head + JSON.stringify(face) + px;
  if (swatchCache.has(key)) return swatchCache.get(key);
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d');
  const gr = g.createRadialGradient(px * .36, px * .3, px * .05, px * .5, px * .52, px * .62);
  gr.addColorStop(0, shadeHex(head, .16)); gr.addColorStop(.6, head); gr.addColorStop(1, shadeHex(head, -.16));
  g.fillStyle = gr; g.beginPath(); g.ellipse(px / 2, px / 2, px * .48, px * .44, 0, 0, 7); g.fill();
  g.save(); g.translate(px * .06, px * .04); drawFace(g, px * .88, face); g.restore();
  const url = c.toDataURL(); swatchCache.set(key, url); return url;
}
