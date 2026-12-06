// paint.js — every painted scene of The Gullrock Light, drawn with canvas
// shapes only (no image files, no network). paintScene(ctx, view) renders
// one frame; view carries the scene, flags, clock and Wren's position.

export const W = 1280;
export const H = 720;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function poly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function ell(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function vgrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}

// Deterministic pseudo-random from a seed, so stars and rocks never flicker.
function seeded(n) {
  let x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function stars(ctx, count, ymax, t) {
  for (let i = 0; i < count; i++) {
    const x = seeded(i + 1) * W;
    const y = seeded(i + 101) * ymax;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.fillStyle = `rgba(255,244,214,${(0.75 * tw).toFixed(3)})`;
    ctx.fillRect(x, y, i % 7 === 0 ? 2.4 : 1.4, i % 7 === 0 ? 2.4 : 1.4);
  }
}

function moon(ctx, x, y, r) {
  ell(ctx, x, y, r * 1.9, r * 1.9, 'rgba(246,231,190,0.10)');
  ell(ctx, x, y, r, r, '#f4e6bd');
  ell(ctx, x + r * 0.42, y - r * 0.18, r * 0.86, r * 0.86, 'rgba(27,42,82,0.92)');
  ell(ctx, x - r * 0.3, y + r * 0.3, r * 0.13, r * 0.13, 'rgba(190,170,130,0.5)');
}

function cloud(ctx, x, y, s, colour) {
  ctx.fillStyle = colour;
  for (const [dx, dy, rx, ry] of [[0, 0, 90, 26], [-70, 8, 62, 20], [72, 9, 66, 21], [-28, -14, 58, 22], [38, -12, 52, 20]]) {
    ctx.beginPath();
    ctx.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function sea(ctx, y0, t, dark) {
  ctx.fillStyle = vgrad(ctx, y0, 580, dark
    ? [[0, '#274b63'], [0.5, '#17384f'], [1, '#0e2a3e']]
    : [[0, '#3d6a80'], [0.5, '#24506a'], [1, '#16394f']]);
  ctx.fillRect(0, y0, W, 580 - y0);
  ctx.strokeStyle = 'rgba(220,240,245,0.35)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const y = y0 + 14 + row * 22;
    ctx.beginPath();
    for (let x = -40; x <= W + 40; x += 16) {
      const yy = y + Math.sin(x * 0.02 + t * 1.6 + row * 1.7) * 3;
      if (x === -40) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.globalAlpha = 0.16 + row * 0.07;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // moon glitter path
  ctx.fillStyle = 'rgba(244,230,189,0.5)';
  for (let i = 0; i < 26; i++) {
    const y = y0 + 8 + i * 6.4;
    const spread = 8 + i * 2.6;
    const x = 190 + (seeded(i + 55) - 0.5) * spread * 2 + Math.sin(t * 2 + i) * 4;
    ctx.globalAlpha = 0.35 - i * 0.01;
    ctx.fillRect(x, y, 14 + seeded(i) * 22, 2);
  }
  ctx.globalAlpha = 1;
}

function ferry(ctx, x, y, t, won) {
  const bob = Math.sin(t * 0.9) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  poly(ctx, [[-105, 34], [105, 34], [82, 58], [-78, 58]], '#1c2438');
  ctx.fillStyle = '#2c3752';
  ctx.fillRect(-72, 6, 128, 30);
  ctx.fillStyle = '#232d47';
  ctx.fillRect(-40, -16, 66, 24);
  ctx.fillStyle = '#151c2e';
  ctx.fillRect(38, -34, 16, 40); // funnel
  ctx.fillStyle = 'rgba(200,205,220,0.35)';
  for (let i = 0; i < 4; i++) ell(ctx, 52 + i * 17 + Math.sin(t + i) * 3, -42 - i * 9, 9 + i * 4, 6 + i * 2.4, 'rgba(200,205,220,0.28)');
  ctx.fillStyle = '#ffd98a';
  for (let i = 0; i < 7; i++) ctx.fillRect(-62 + i * 18, 15, 9, 10);
  for (let i = 0; i < 3; i++) ctx.fillRect(-30 + i * 18, -9, 9, 9);
  ell(ctx, 98, 22, 5, 5, won ? '#8dffb0' : '#ff9a7a');
  ctx.restore();
}

function cottageExterior(ctx, t, open) {
  // walls and roof
  ctx.fillStyle = vgrad(ctx, 300, 525, [[0, '#8a6a52'], [1, '#5f4634']]);
  ctx.fillRect(70, 320, 300, 205);
  ctx.strokeStyle = 'rgba(40,26,18,0.35)';
  ctx.lineWidth = 2;
  for (let y = 348; y < 525; y += 26) { ctx.beginPath(); ctx.moveTo(70, y); ctx.lineTo(370, y); ctx.stroke(); }
  poly(ctx, [[44, 330], [220, 218], [396, 330], [356, 330], [220, 252], [84, 330]], '#3d2c3a');
  poly(ctx, [[44, 330], [220, 218], [396, 330], [372, 330], [220, 238], [68, 330]], '#54405a');
  ctx.fillStyle = '#6b4a3a';
  ctx.fillRect(300, 232, 34, 66); // chimney
  for (let i = 0; i < 4; i++) {
    ell(ctx, 320 + i * 14 + Math.sin(t * 0.8 + i) * 4, 218 - i * 17, 12 + i * 6, 8 + i * 3, 'rgba(220,215,225,0.30)');
  }
  // door (hotspot) with brass knob; warm light spills when open
  ctx.fillStyle = open ? '#ffca7a' : '#274b4a';
  rr(ctx, 126, 322, 96, 198, 8); ctx.fill();
  ctx.strokeStyle = '#16282a'; ctx.lineWidth = 5; rr(ctx, 126, 322, 96, 198, 8); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.30)'; ctx.lineWidth = 3;
  rr(ctx, 142, 344, 64, 62, 5); ctx.stroke();
  rr(ctx, 142, 424, 64, 74, 5); ctx.stroke();
  ell(ctx, 206, 428, 7, 7, '#e8b64c');
  if (open) poly(ctx, [[222, 330], [330, 520], [222, 520]], 'rgba(255,202,122,0.20)');
  // lit window with curtains and a plant
  ctx.fillStyle = '#ffd98a';
  rr(ctx, 258, 352, 84, 92, 6); ctx.fill();
  ctx.strokeStyle = '#3a2a20'; ctx.lineWidth = 6; rr(ctx, 258, 352, 84, 92, 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(300, 352); ctx.lineTo(300, 444); ctx.moveTo(258, 398); ctx.lineTo(342, 398); ctx.stroke();
  poly(ctx, [[258, 352], [282, 352], [270, 444], [258, 444]], 'rgba(150,60,60,0.85)');
  poly(ctx, [[342, 352], [318, 352], [330, 444], [342, 444]], 'rgba(150,60,60,0.85)');
  ell(ctx, 300, 432, 13, 16, '#3f7a4d');
}

function lighthouse(ctx, t, won) {
  const cx = 1062;
  // tapered striped tower
  const bands = ['#e8ddcb', '#b04a44', '#e8ddcb', '#b04a44', '#e8ddcb'];
  for (let i = 0; i < bands.length; i++) {
    const y0 = 218 + i * 62;
    const half0 = 58 + i * 7;
    const half1 = 58 + (i + 1) * 7;
    poly(ctx, [[cx - half0, y0], [cx + half0, y0], [cx + half1, y0 + 62], [cx - half1, y0 + 62]], bands[i]);
  }
  ctx.fillStyle = 'rgba(20,16,40,0.18)';
  poly(ctx, [[cx + 12, 218], [cx + 58, 218], [cx + 93, 528], [cx + 30, 528]], 'rgba(20,16,40,0.16)');
  // small windows up the tower
  for (const y of [300, 392]) {
    ctx.fillStyle = '#22314d'; rr(ctx, cx - 13, y, 26, 38, 10); ctx.fill();
    ctx.fillStyle = 'rgba(255,217,138,0.75)'; rr(ctx, cx - 8, y + 5, 16, 28, 7); ctx.fill();
  }
  // base door: the stairs hotspot
  ctx.fillStyle = '#274b4a'; rr(ctx, cx - 34, 428, 68, 100, 30); ctx.fill();
  ctx.strokeStyle = '#16282a'; ctx.lineWidth = 5; rr(ctx, cx - 34, 428, 68, 100, 30); ctx.stroke();
  ell(ctx, cx + 20, 484, 6, 6, '#e8b64c');
  // gallery + lamp room
  ctx.fillStyle = '#2a2f45';
  ctx.fillRect(cx - 82, 202, 164, 16);
  ctx.strokeStyle = '#1b2036'; ctx.lineWidth = 4;
  for (let x = cx - 78; x <= cx + 78; x += 16) { ctx.beginPath(); ctx.moveTo(x, 202); ctx.lineTo(x, 176); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(cx - 82, 176); ctx.lineTo(cx + 82, 176); ctx.stroke();
  ctx.fillStyle = won ? '#ffe9a8' : '#39466b';
  ctx.fillRect(cx - 52, 118, 104, 60);
  ctx.strokeStyle = '#1b2036'; ctx.lineWidth = 5;
  ctx.strokeRect(cx - 52, 118, 104, 60);
  for (const dx of [-26, 0, 26]) { ctx.beginPath(); ctx.moveTo(cx + dx, 118); ctx.lineTo(cx + dx, 178); ctx.stroke(); }
  if (won) {
    ell(ctx, cx, 148, 26, 26, '#fff6cf');
    const ang = Math.sin(t * 0.45) * 0.5;
    for (const dir of [Math.PI + ang, ang]) {
      const ex = cx + Math.cos(dir) * 900;
      const ey = 148 + Math.sin(dir) * 900;
      const px = Math.cos(dir + Math.PI / 2) * 95;
      const py = Math.sin(dir + Math.PI / 2) * 95;
      poly(ctx, [[cx, 148], [ex + px, ey + py], [ex - px, ey - py]], 'rgba(255,233,168,0.20)');
    }
    ell(ctx, cx, 148, 120, 70, 'rgba(255,233,168,0.16)');
  } else {
    ell(ctx, cx, 148, 20, 24, 'rgba(160,175,210,0.35)');
  }
  poly(ctx, [[cx - 66, 118], [cx, 66], [cx + 66, 118]], '#232a44');
  ell(ctx, cx, 62, 7, 7, '#e8b64c');
}

function rocksAndShore(ctx) {
  poly(ctx, [[0, 500], [260, 472], [560, 496], [900, 478], [1280, 506], [1280, 720], [0, 720]], '#2e3448');
  poly(ctx, [[0, 536], [340, 512], [760, 532], [1280, 544], [1280, 720], [0, 720]], '#232839');
  for (let i = 0; i < 26; i++) {
    const x = seeded(i + 201) * W;
    const y = 492 + seeded(i + 301) * 66;
    const r = 12 + seeded(i + 401) * 34;
    poly(ctx, [[x - r, y], [x - r * 0.3, y - r * 0.55], [x + r * 0.5, y - r * 0.4], [x + r, y]], i % 2 ? '#39415c' : '#313a54');
  }
  // worn path from cottage to lighthouse
  poly(ctx, [[210, 545], [520, 528], [980, 540], [1080, 560], [520, 566], [220, 566]], 'rgba(214,190,150,0.20)');
  // foam edge
  ctx.strokeStyle = 'rgba(230,245,248,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 560; x <= W; x += 20) {
    const y = 498 + Math.sin(x * 0.03) * 5;
    if (x === 560) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function rainBarrel(ctx, t) {
  ctx.fillStyle = '#5a4230';
  rr(ctx, 276, 440, 76, 84, 10); ctx.fill();
  ctx.strokeStyle = '#33241a'; ctx.lineWidth = 4;
  for (const y of [458, 486, 512]) { ctx.beginPath(); ctx.moveTo(276, y); ctx.lineTo(352, y); ctx.stroke(); }
  ell(ctx, 314, 442, 38, 10, '#7fb2c9');
  ell(ctx, 314, 442, 26, 6, 'rgba(230,245,250,0.65)');
  ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(314, 442, 10 + (t * 14) % 18, 3 + ((t * 14) % 18) * 0.25, 0, 0, Math.PI * 2); ctx.stroke();
}

function cratesAndBram(ctx, t) {
  for (const [x, y, s] of [[446, 452, 74], [512, 466, 60], [470, 392, 62]]) {
    ctx.fillStyle = '#7a5a3c'; ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = '#4a3520'; ctx.lineWidth = 4; ctx.strokeRect(x, y, s, s);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s, y + s); ctx.moveTo(x + s, y); ctx.lineTo(x, y + s); ctx.stroke();
  }
  // Bram, seated on a crate: navy coat, white beard, red scarf, cane.
  const x = 500, y = 452;
  ctx.strokeStyle = '#1d2742'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 6, y - 6); ctx.lineTo(x + 34, y + 6); ctx.lineTo(x + 38, y + 62); ctx.stroke(); // good leg
  ctx.beginPath(); ctx.moveTo(x - 22, y - 4); ctx.lineTo(x + 8, y + 14); ctx.lineTo(x + 44, y + 34); ctx.stroke(); // sore leg, stuck out
  ell(ctx, x + 40, y + 68, 15, 8, '#2a2019');
  ell(ctx, x + 50, y + 38, 15, 8, '#2a2019');
  poly(ctx, [[x - 42, y + 4], [x - 34, y - 78], [x + 30, y - 82], [x + 42, y + 4]], '#2c3a5e');
  ctx.strokeStyle = '#2c3a5e'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(x + 30, y - 66); ctx.lineTo(x + 58, y - 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 32, y - 64); ctx.lineTo(x - 52, y - 18); ctx.stroke();
  ell(ctx, x + 60, y - 12, 9, 9, '#e8b48c');
  ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x + 62, y - 34); ctx.lineTo(x + 70, y + 66); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + 56, y - 34, 9, Math.PI, Math.PI * 2.2); ctx.stroke();
  // scarf, head, beard, cap
  ctx.fillStyle = '#b04a44'; rr(ctx, x - 30, y - 96, 62, 20, 9); ctx.fill();
  ell(ctx, x, y - 116, 27, 30, '#eebd94');
  poly(ctx, [[x - 26, y - 104], [x + 26, y - 104], [x + 14, y - 48], [x, y - 40], [x - 14, y - 48]], '#e9e4da');
  ell(ctx, x - 10, y - 120, 3.4, 4.4, '#22242e');
  ell(ctx, x + 11, y - 120, 3.4, 4.4, '#22242e');
  ctx.strokeStyle = '#c9c2b4'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x - 17, y - 130); ctx.lineTo(x - 4, y - 132); ctx.moveTo(x + 5, y - 132); ctx.lineTo(x + 18, y - 130); ctx.stroke();
  poly(ctx, [[x - 30, y - 136], [x + 30, y - 136], [x + 22, y - 156], [x - 20, y - 156]], '#3a4a6b');
  ctx.fillStyle = '#2c3a5e'; ctx.fillRect(x - 34, y - 140, 72, 8);
  // speech-ready: a small wave now and then is in main's dialogue, not here
  void t;
}

function cat(ctx, x, y, t) {
  const tail = Math.sin(t * 2.2) * 8;
  ctx.strokeStyle = '#20242f'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 24, y - 8); ctx.quadraticCurveTo(x + 52, y - 22, x + 46 + tail, y - 52); ctx.stroke();
  ell(ctx, x, y - 18, 30, 24, '#262b38');
  ell(ctx, x - 16, y - 46, 19, 17, '#262b38');
  poly(ctx, [[x - 32, y - 56], [x - 28, y - 76], [x - 16, y - 60]], '#262b38');
  poly(ctx, [[x - 8, y - 62], [x - 2, y - 78], [x + 4, y - 58]], '#262b38');
  ell(ctx, x - 22, y - 47, 3, 4.4, '#ffd98a');
  ell(ctx, x - 9, y - 47, 3, 4.4, '#ffd98a');
  ctx.fillStyle = '#3f7a4d'; ctx.fillRect(x - 30, y - 34, 28, 7); // collar
  ell(ctx, x - 16, y - 24, 5, 5, '#e8b64c');
}

export function paintWren(ctx, x, feetY, facing, walking, t, lanternLit) {
  const bob = walking ? Math.abs(Math.sin(t * 10)) * 6 : Math.sin(t * 1.8) * 1.6;
  const swing = walking ? Math.sin(t * 10) * 16 : 0;
  ctx.save();
  ctx.translate(x, feetY - bob);
  ctx.scale(facing, 1);
  ell(ctx, 0, bob + 4, 42, 9, 'rgba(0,0,0,0.35)');
  // legs and boots
  ctx.strokeStyle = '#2a3040'; ctx.lineWidth = 14; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-8, -52); ctx.lineTo(-10 + swing, -6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(10, -52); ctx.lineTo(12 - swing, -6); ctx.stroke();
  ell(ctx, -6 + swing, -4, 14, 7, '#1e1a24');
  ell(ctx, 16 - swing, -4, 14, 7, '#1e1a24');
  // yellow raincoat, A-line silhouette
  poly(ctx, [[-34, -44], [-26, -128], [24, -132], [38, -44], [20, -36], [-18, -36]], '#e9b83c');
  poly(ctx, [[8, -132], [24, -132], [38, -44], [20, -36], [8, -38]], 'rgba(160,105,20,0.45)');
  ctx.strokeStyle = '#b98a22'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(2, -126); ctx.lineTo(4, -42); ctx.stroke();
  ctx.fillStyle = '#8a6414';
  for (const y of [-112, -92, -72]) ell(ctx, 10, y, 3.4, 3.4, '#8a6414');
  // back arm, front arm holding the lantern
  ctx.strokeStyle = '#d9a82e'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(-22, -118); ctx.lineTo(-38, -70 + swing * 0.4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(22, -118); ctx.lineTo(44, -84 - swing * 0.4); ctx.stroke();
  ell(ctx, 46, -82 - swing * 0.4, 8, 8, '#eebd94');
  paintItemIcon(ctx, 'lantern', 58, -58 - swing * 0.4, 44, lanternLit);
  // teal scarf, head, hair bun, hood rim
  ctx.fillStyle = '#2e7d7b'; rr(ctx, -24, -142, 52, 18, 9); ctx.fill();
  poly(ctx, [[14, -128], [30, -128], [34, -96], [18, -100]], '#2e7d7b');
  ell(ctx, 2, -162, 25, 28, '#f0c298');
  ctx.beginPath(); ctx.arc(2, -166, 27, Math.PI * 0.95, Math.PI * 2.05); ctx.lineTo(29, -150); ctx.lineTo(-25, -150); ctx.closePath();
  ctx.fillStyle = '#3a2a22'; ctx.fill();
  ell(ctx, -20, -188, 12, 12, '#3a2a22');
  ctx.strokeStyle = '#e9b83c'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(2, -162, 30, Math.PI * 0.8, Math.PI * 2.15); ctx.stroke();
  ell(ctx, 13, -162, 3.4, 4.6, '#22242e');
  ctx.strokeStyle = '#a96a4a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(14, -148, 7, 0.15 * Math.PI, 0.75 * Math.PI); ctx.stroke();
  ell(ctx, 20, -152, 6, 4, 'rgba(232,130,110,0.55)');
  ctx.restore();
}

function rain(ctx, t) {
  ctx.strokeStyle = 'rgba(200,222,240,0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 70; i++) {
    const x = ((seeded(i + 501) * (W + 200) + t * 260) % (W + 200)) - 100;
    const y = (seeded(i + 601) * 620 + t * 520) % 620;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 7, y + 20);
  }
  ctx.stroke();
}

function paintShore(ctx, view) {
  const { t, flags, won } = view;
  ctx.fillStyle = vgrad(ctx, 0, 430, [[0, '#16224a'], [0.45, '#3c3568'], [0.78, '#8a5570'], [1, '#e08a5c']]);
  ctx.fillRect(0, 0, W, 440);
  stars(ctx, 110, 300, t);
  moon(ctx, 196, 108, 34);
  cloud(ctx, 430, 92, 1.15, 'rgba(38,42,78,0.85)');
  cloud(ctx, 860, 70, 1.4, 'rgba(34,38,72,0.9)');
  cloud(ctx, 640, 168, 0.9, 'rgba(70,58,96,0.75)');
  // distant headland
  poly(ctx, [[0, 402], [220, 356], [470, 398], [560, 402], [560, 440], [0, 440]], '#2a3358');
  sea(ctx, 398, t, false);
  ferry(ctx, 845, 318, t, won);
  rocksAndShore(ctx);
  cottageExterior(ctx, t, !!flags.cottageOpen);
  lighthouse(ctx, t, won);
  rainBarrel(ctx, t);
  // tide pool
  ell(ctx, 725, 530, 92, 27, '#7fb2c9');
  ell(ctx, 725, 527, 74, 19, '#a8d2e2');
  ell(ctx, 690, 524, 26, 7, 'rgba(255,244,214,0.75)');
  ctx.strokeStyle = '#b04a44'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(770, 532); ctx.lineTo(786, 524); ctx.moveTo(770, 538); ctx.lineTo(788, 538); ctx.stroke();
  ell(ctx, 762, 534, 11, 8, '#c95a4e');
  cratesAndBram(ctx, t);
  cat(ctx, 392, 540, t);
  // gulls
  ctx.strokeStyle = 'rgba(240,240,245,0.8)'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const gx = 560 + i * 90 + Math.sin(t * 0.6 + i * 2) * 26;
    const gy = 150 + i * 34 + Math.cos(t * 0.9 + i) * 8;
    const flap = Math.sin(t * 6 + i * 2) * 7;
    ctx.beginPath();
    ctx.moveTo(gx - 16, gy + flap); ctx.quadraticCurveTo(gx - 5, gy - 6, gx, gy);
    ctx.quadraticCurveTo(gx + 5, gy - 6, gx + 16, gy + flap);
    ctx.stroke();
  }
  paintWren(ctx, view.wrenX, 552, view.facing, view.walking, t, !!flags.lanternLit);
  if (!won) rain(ctx, t);
}

function paintCottage(ctx, view) {
  const { t, flags } = view;
  ctx.fillStyle = vgrad(ctx, 0, 720, [[0, '#5c4433'], [0.7, '#4a3527'], [1, '#38271c']]);
  ctx.fillRect(0, 0, W, H);
  // plaster panels and beams
  ctx.fillStyle = 'rgba(232,214,182,0.10)';
  for (let x = 40; x < W; x += 210) ctx.fillRect(x, 60, 170, 400);
  ctx.fillStyle = '#33241a';
  for (let x = 0; x <= W; x += 210) ctx.fillRect(x, 44, 18, 480);
  ctx.fillRect(0, 44, W, 20);
  // floorboards in perspective
  poly(ctx, [[0, 720], [0, 512], [1280, 512], [1280, 720]], '#6b4a30');
  ctx.strokeStyle = 'rgba(40,26,16,0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i <= 10; i++) { ctx.beginPath(); ctx.moveTo(i * 128, 720); ctx.lineTo(340 + i * 62, 512); ctx.stroke(); }
  for (const y of [548, 596, 656]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ell(ctx, 640, 578, 330, 52, '#7a3f42');
  ell(ctx, 640, 578, 292, 42, '#8f4c4a');
  ell(ctx, 640, 578, 210, 28, '#7a3f42');
  // door out (left edge)
  ctx.fillStyle = '#274b4a'; rr(ctx, 58, 302, 88, 214, 8); ctx.fill();
  ctx.strokeStyle = '#16282a'; ctx.lineWidth = 5; rr(ctx, 58, 302, 88, 214, 8); ctx.stroke();
  ell(ctx, 130, 416, 7, 7, '#e8b64c');
  // fireplace + mantel
  ctx.fillStyle = '#7d6a5e'; ctx.fillRect(164, 318, 196, 202);
  ctx.fillStyle = '#8d7a6c';
  for (let y = 330; y < 510; y += 30) for (let x = 172; x < 350; x += 46) ctx.fillRect(x + ((y / 30) % 2) * 20, y, 40, 24);
  poly(ctx, [[196, 520], [196, 402], [262, 366], [328, 402], [328, 520]], '#241a14');
  const flick = Math.sin(t * 9) * 5 + Math.sin(t * 23) * 3;
  for (const [dx, h, c] of [[-34, 66, '#e8734a'], [0, 92, '#f2a03c'], [34, 60, '#e8734a'], [0, 56, '#ffd98a']]) {
    poly(ctx, [[262 + dx - 22, 512], [262 + dx, 512 - h - flick], [262 + dx + 22, 512]], c);
  }
  ctx.fillStyle = '#3a2a1c';
  rr(ctx, 214, 500, 96, 18, 8); ctx.fill();
  ell(ctx, 262, 470, 130, 110, 'rgba(255,170,80,0.13)');
  ctx.fillStyle = '#4a3520'; ctx.fillRect(146, 300, 232, 20); // mantel shelf
  // clock, shell, and the matches (until taken)
  ell(ctx, 196, 272, 26, 26, '#e8ddcb');
  ctx.strokeStyle = '#4a3520'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(196, 272, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(196, 272); ctx.lineTo(196, 254); ctx.moveTo(196, 272); ctx.lineTo(210, 280); ctx.stroke();
  ell(ctx, 332, 284, 20, 14, '#e8c9b8');
  if (!flags.matchesTaken) paintItemIcon(ctx, 'matches', 272, 282, 46, false);
  // arched storm window (clipped so the sea stays outside)
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(512, 340); ctx.lineTo(512, 216); ctx.arc(610, 216, 98, Math.PI, 0); ctx.lineTo(708, 340); ctx.closePath();
  ctx.clip();
  ctx.fillStyle = '#1d2c52';
  ctx.fillRect(500, 110, 220, 240);
  stars(ctx, 26, 300, t);
  moon(ctx, 556, 196, 22);
  sea(ctx, 292, t, true);
  ctx.restore();
  ctx.strokeStyle = '#33241a'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(512, 340); ctx.lineTo(512, 216); ctx.arc(610, 216, 98, Math.PI, 0); ctx.lineTo(708, 340); ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(610, 122); ctx.lineTo(610, 340); ctx.moveTo(512, 252); ctx.lineTo(708, 252); ctx.stroke();
  ctx.strokeStyle = 'rgba(200,222,240,0.5)'; ctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const x = 524 + seeded(i + 701) * 172;
    const y = 150 + ((seeded(i + 801) * 180 + t * 90) % 180);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 14); ctx.stroke();
  }
  // desk with logbook and drawer
  ctx.fillStyle = '#5a4030'; ctx.fillRect(742, 372, 330, 24);
  ctx.fillStyle = '#4a3527'; ctx.fillRect(756, 396, 26, 124); ctx.fillRect(1030, 396, 26, 124);
  ctx.fillStyle = '#65482f'; rr(ctx, 884, 404, 186, 88, 6); ctx.fill();
  ctx.strokeStyle = '#33241a'; ctx.lineWidth = 4; rr(ctx, 884, 404, 186, 88, 6); ctx.stroke();
  ell(ctx, 977, 448, 10, 10, '#e8b64c');
  // open logbook
  poly(ctx, [[768, 372], [838, 356], [838, 316], [768, 330]], '#efe3c8');
  poly(ctx, [[838, 356], [908, 372], [908, 330], [838, 316]], '#e6d7b8');
  ctx.strokeStyle = 'rgba(90,70,50,0.7)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(780, 338 + i * 9); ctx.lineTo(826, 328 + i * 9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(850, 328 + i * 9); ctx.lineTo(896, 338 + i * 9); ctx.stroke();
  }
  paintItemIcon(ctx, 'lantern', 972, 336, 52, !!flags.lanternLit);
  // bookshelf
  ctx.fillStyle = '#43301f'; ctx.fillRect(1046, 176, 158, 344);
  const bookColours = ['#b04a44', '#2e7d7b', '#e9b83c', '#4a5a8a', '#7a4a6b', '#3f7a4d', '#c97b4a'];
  for (let shelf = 0; shelf < 4; shelf++) {
    const y = 196 + shelf * 82;
    for (let i = 0; i < 7; i++) {
      const bw = 15 + seeded(shelf * 10 + i) * 8;
      ctx.fillStyle = bookColours[(shelf * 3 + i) % bookColours.length];
      ctx.fillRect(1058 + i * 20, y + seeded(i + shelf) * 8, bw, 62 - seeded(i + shelf) * 8);
    }
    ctx.fillStyle = '#33241a'; ctx.fillRect(1046, y + 64, 158, 10);
  }
  // hanging lamp glow
  ctx.strokeStyle = '#241a12'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(640, 44); ctx.lineTo(640, 96); ctx.stroke();
  poly(ctx, [[606, 128], [674, 128], [652, 94], [628, 94]], '#2e7d7b');
  ell(ctx, 640, 136, 15, 15, '#ffd98a');
  ell(ctx, 640, 150, 190, 90, 'rgba(255,205,120,0.10)');
  paintWren(ctx, view.wrenX, 552, view.facing, view.walking, t, !!flags.lanternLit);
}

function paintLampRoom(ctx, view) {
  const { t, flags, won } = view;
  ctx.fillStyle = vgrad(ctx, 0, 720, [[0, '#141d3d'], [0.6, '#1d2c52'], [1, '#10182e']]);
  ctx.fillRect(0, 0, W, H);
  stars(ctx, 90, 330, t);
  moon(ctx, 150, 120, 28);
  sea(ctx, 360, t, true);
  ferry(ctx, 250, 330, t, won);
  // glass panes and iron mullions
  ctx.strokeStyle = 'rgba(16,20,36,0.9)'; ctx.lineWidth = 10;
  for (let x = 0; x <= W; x += 160) { ctx.beginPath(); ctx.moveTo(x, 44); ctx.lineTo(x - 40, 470); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, 250); ctx.lineTo(W, 250); ctx.stroke();
  ctx.strokeStyle = 'rgba(190,215,240,0.14)'; ctx.lineWidth = 3;
  for (let x = 80; x <= W; x += 160) { ctx.beginPath(); ctx.moveTo(x, 60); ctx.lineTo(x - 34, 440); ctx.stroke(); }
  // iron floor
  poly(ctx, [[0, 720], [0, 486], [1280, 486], [1280, 720]], '#2b3040');
  ctx.strokeStyle = 'rgba(12,14,24,0.6)'; ctx.lineWidth = 3;
  for (let i = 0; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(i * 160, 720); ctx.lineTo(220 + i * 106, 486); ctx.stroke(); }
  for (const y of [528, 592, 668]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  // gallery rail (left) and stairs down (right)
  ctx.strokeStyle = '#151a2c'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(70, 392); ctx.lineTo(330, 392); ctx.stroke();
  for (let x = 84; x <= 330; x += 34) { ctx.beginPath(); ctx.moveTo(x, 392); ctx.lineTo(x, 470); ctx.stroke(); }
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#39415c' : '#313a54';
    ctx.fillRect(1092 + i * 8, 420 + i * 24, 150 - i * 8, 20);
  }
  ctx.strokeStyle = '#151a2c'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(1084, 360); ctx.lineTo(1246, 500); ctx.stroke();
  // the great Fresnel lens on its pedestal
  const cx = 640, cy = 272;
  ctx.fillStyle = '#232a44'; poly(ctx, [[cx - 120, 540], [cx - 84, 452], [cx + 84, 452], [cx + 120, 540]], '#232a44');
  ctx.fillStyle = '#e8b64c'; ctx.fillRect(cx - 96, 444, 192, 14);
  if (won || flags.oilFlowing) ell(ctx, cx, cy, 300, 240, won ? 'rgba(255,220,140,0.20)' : 'rgba(255,200,110,0.08)');
  for (let ring = 6; ring >= 1; ring--) {
    const rx = ring * 27;
    const ry = ring * 25;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = ring % 2 ? 'rgba(240,190,110,0.30)' : 'rgba(255,220,150,0.20)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,226,160,0.75)'; ctx.lineWidth = 3; ctx.stroke();
  }
  // prism ridges
  ctx.strokeStyle = 'rgba(255,240,200,0.35)'; ctx.lineWidth = 2;
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 14) {
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 32);
    ctx.lineTo(cx + Math.cos(a) * 160, cy + Math.sin(a) * 148);
    ctx.stroke();
  }
  if (!flags.lensClean) {
    for (let i = 0; i < 9; i++) {
      ell(ctx, cx - 120 + seeded(i + 901) * 240, cy - 110 + seeded(i + 1001) * 220,
        24 + seeded(i) * 36, 16 + seeded(i + 7) * 24, 'rgba(38,32,30,0.30)');
    }
  }
  // central lamp and wick
  ctx.fillStyle = '#8a6a2a'; rr(ctx, cx - 34, 428, 68, 42, 8); ctx.fill();
  ctx.fillStyle = '#5a4620'; ctx.fillRect(cx - 8, 404, 16, 28);
  if (won) {
    const fl = Math.sin(t * 11) * 4;
    poly(ctx, [[cx - 20, 412], [cx + fl, 322], [cx + 20, 412]], '#f2a03c');
    poly(ctx, [[cx - 11, 412], [cx + fl * 0.6, 352], [cx + 11, 412]], '#ffe9a8');
    ell(ctx, cx, cy, 90, 84, 'rgba(255,246,207,0.55)');
  } else if (flags.oilFlowing) {
    ell(ctx, cx, 402, 7, 10, 'rgba(255,217,138,0.8)');
  }
  // oil pipe and valve wheel (right)
  ctx.strokeStyle = '#7a5a30'; ctx.lineWidth = 16; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(724, 470); ctx.lineTo(952, 470); ctx.lineTo(952, 428); ctx.stroke();
  ctx.strokeStyle = '#a87c3c'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(724, 464); ctx.lineTo(952, 464); ctx.stroke();
  const vx = 952, vy = 428;
  ctx.strokeStyle = flags.oilFlowing ? '#c95a4e' : '#8a4a44'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.arc(vx, vy, 52, 0, Math.PI * 2); ctx.stroke();
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 3) {
    const rot = flags.oilFlowing ? 0.7 : 0;
    ctx.beginPath(); ctx.moveTo(vx, vy);
    ctx.lineTo(vx + Math.cos(a + rot) * 52, vy + Math.sin(a + rot) * 52); ctx.stroke();
  }
  ell(ctx, vx, vy, 13, 13, '#5a4620');
  if (flags.crankFitted) paintItemIcon(ctx, 'crank', vx + 66, vy - 40, 58, false);
  else {
    ctx.fillStyle = '#e8ddcb'; rr(ctx, vx - 11, vy - 11, 22, 22, 3); ctx.fill();
  }
  // tools and oil cans on the floor
  paintItemIcon(ctx, 'cloth', 392, 512, 44, false);
  ctx.fillStyle = '#4a5a6b'; rr(ctx, 430, 486, 34, 46, 6); ctx.fill();
  ctx.fillStyle = '#39485a'; ctx.fillRect(442, 472, 10, 16);
  paintWren(ctx, view.wrenX, 552, view.facing, view.walking, t, !!flags.lanternLit);
  if (!flags.lanternLit) {
    ctx.fillStyle = 'rgba(4,6,16,0.55)';
    ctx.fillRect(0, 0, W, H);
  }
}

// Inventory icons, drawn centred at (x, y) inside a size box.
export function paintItemIcon(ctx, item, x, y, size, lit) {
  const s = size / 48;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.lineCap = 'round';
  if (item === 'lantern') {
    if (lit) ell(ctx, 0, 2, 30, 30, 'rgba(255,205,110,0.35)');
    ctx.strokeStyle = '#2a2f45'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, -20, 8, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = '#39415c'; rr(ctx, -13, -20, 26, 8, 3); ctx.fill();
    ctx.fillStyle = lit ? '#ffd98a' : '#9fb4c4'; rr(ctx, -15, -12, 30, 32, 5); ctx.fill();
    ctx.strokeStyle = '#2a2f45'; ctx.lineWidth = 3.4; rr(ctx, -15, -12, 30, 32, 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 20); ctx.stroke();
    if (lit) poly(ctx, [[-6, 12], [0, -6], [6, 12]], '#f28c3c');
    ctx.fillStyle = '#39415c'; rr(ctx, -16, 20, 32, 7, 3); ctx.fill();
  } else if (item === 'notebook') {
    ctx.fillStyle = '#7a3f42'; rr(ctx, -16, -20, 32, 42, 4); ctx.fill();
    ctx.fillStyle = '#efe3c8'; rr(ctx, -11, -15, 23, 32, 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,70,50,0.8)'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-7, -8 + i * 7); ctx.lineTo(8, -8 + i * 7); ctx.stroke(); }
    ell(ctx, 0, -15, 5, 5, '#e8b64c');
  } else if (item === 'brassKey') {
    ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(-11, -8, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, -1); ctx.lineTo(17, 17); ctx.stroke();
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(9, 10); ctx.lineTo(17, 6); ctx.moveTo(14, 15); ctx.lineTo(21, 11); ctx.stroke();
  } else if (item === 'matches') {
    ctx.fillStyle = '#b04a44'; rr(ctx, -19, -6, 38, 24, 4); ctx.fill();
    ctx.fillStyle = '#efe3c8'; rr(ctx, -19, -6, 38, 10, 4); ctx.fill();
    ctx.strokeStyle = '#d9b878'; ctx.lineWidth = 4;
    for (const dx of [-10, 0, 10]) { ctx.beginPath(); ctx.moveTo(dx, -6); ctx.lineTo(dx - 3, -20); ctx.stroke(); }
    for (const dx of [-13, -3, 7]) ell(ctx, dx, -21, 4, 5, '#8a3a34');
    ell(ctx, 0, 10, 6, 6, '#ffd98a');
  } else if (item === 'cloth') {
    poly(ctx, [[-19, -12], [4, -19], [19, -8], [14, 14], [-6, 19], [-19, 8]], '#dfe9ec');
    poly(ctx, [[-19, -12], [4, -19], [2, 2], [-12, 8], [-19, 8]], '#b9ccd4');
    ctx.strokeStyle = '#7d99a6'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-14, 2); ctx.quadraticCurveTo(0, -4, 14, 4); ctx.stroke();
  } else if (item === 'crank') {
    ctx.strokeStyle = '#a87c3c'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(-16, 16); ctx.lineTo(2, -2); ctx.lineTo(16, -2); ctx.stroke();
    ctx.strokeStyle = '#7a5a30'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(16, -2); ctx.lineTo(16, -18); ctx.stroke();
    ell(ctx, 16, -20, 7, 7, '#5a4030');
    ctx.fillStyle = '#e8ddcb'; rr(ctx, -23, 9, 15, 15, 3); ctx.fill();
    ctx.strokeStyle = '#7a5a30'; ctx.lineWidth = 3; rr(ctx, -23, 9, 15, 15, 3); ctx.stroke();
  }
  ctx.restore();
}

export function paintHotspotGlow(ctx, spot, label) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,217,138,0.95)';
  ctx.lineWidth = 3;
  ctx.setLineDash([9, 7]);
  rr(ctx, spot.x, spot.y, spot.w, spot.h, 14);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,217,138,0.10)';
  rr(ctx, spot.x, spot.y, spot.w, spot.h, 14);
  ctx.fill();
  ctx.font = '600 19px Georgia, "Times New Roman", serif';
  const tw = ctx.measureText(label).width;
  const lx = Math.min(Math.max(spot.x + spot.w / 2 - tw / 2 - 14, 10), W - tw - 38);
  const ly = Math.max(spot.y - 42, 54);
  ctx.fillStyle = 'rgba(18,22,40,0.92)';
  rr(ctx, lx, ly, tw + 28, 34, 17); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.8)'; ctx.lineWidth = 2;
  rr(ctx, lx, ly, tw + 28, 34, 17); ctx.stroke();
  ctx.fillStyle = '#ffe9b8';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, lx + 14, ly + 18);
  ctx.restore();
}

export function paintScene(ctx, view) {
  if (view.scene === 'cottage') paintCottage(ctx, view);
  else if (view.scene === 'lamp') paintLampRoom(ctx, view);
  else paintShore(ctx, view);
  // gentle vignette to seat the UI panels
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(5,8,20,0.34)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}
