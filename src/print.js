// Prints the cards, labels and wall lettering on canvases. Same seed, same ink, every time.
import { CanvasTexture, SRGBColorSpace } from 'three';
import { COLS, LABELS, PRINT, ROWS } from './spec.js';
import { rng } from './util.js';
const TYPE = "'Courier Prime'",
  SLAB = "'Besley Variable'";
const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
};
const tex = (c, aniso) => {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
};
let fibre; // one tile of paper grain reused everywhere
function paperGrain() {
  if (fibre) return fibre;
  const [c, x] = canvas(512, 512),
    R = rng(5),
    d = x.createImageData(512, 512);
  for (let i = 0; i < 512 * 512; i++) {
    const v = R() < 0.5 ? 0 : 255;
    d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v;
    d.data[i * 4 + 3] = R() * 11;
  }
  x.putImageData(d, 0, 0);
  x.lineWidth = 1;
  for (let i = 0; i < 420; i++) {
    x.strokeStyle = R() < 0.5 ? 'rgba(90,70,40,.08)' : 'rgba(255,255,255,.16)';
    const a = R() * 512,
      b = R() * 512,
      t = R() * 6.3;
    x.beginPath();
    x.moveTo(a, b);
    x.quadraticCurveTo(
      a + Math.cos(t) * 8,
      b + Math.sin(t) * 8,
      a + Math.cos(t + 0.6) * 18,
      b + Math.sin(t + 0.6) * 18,
    );
    x.stroke();
  }
  return (fibre = c);
}
function stock(x, w, h, base, wear, R) {
  x.fillStyle = base;
  x.fillRect(0, 0, w, h);
  x.fillStyle = x.createPattern(paperGrain(), 'repeat');
  x.fillRect(0, 0, w, h);
  const k = h * 0.09;
  for (const [x0, y0, x1, y1] of [
    [0, 0, k, 0],
    [w, 0, w - k, 0],
    [0, 0, 0, k],
    [0, h, 0, h - k],
  ]) {
    const g = x.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, wear);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  }
  for (let i = 0; i < 14; i++) {
    const e = Math.floor(R() * 4),
      t = R(),
      r = h * (0.004 + R() * 0.011);
    x.fillStyle = R() < 0.6 ? 'rgba(120,95,60,.10)' : 'rgba(255,255,255,.35)';
    x.beginPath();
    x.arc(e < 2 ? t * w : e === 2 ? 0 : w, e === 0 ? 0 : e === 1 ? h : t * h, r, 0, 7);
    x.fill();
  }
}
// typewriter: fixed pitch, each strike a hair off the line with its own ribbon weight
function type(x, s, px, py, size, ink, R, weight = 400) {
  x.font = `${weight} ${size}px ${TYPE}`;
  x.fillStyle = ink;
  x.textBaseline = 'alphabetic';
  const adv = size * 0.6;
  for (const ch of s) {
    if (ch !== ' ') {
      x.globalAlpha = 0.9 + R() * 0.1;
      x.fillText(ch, px + (R() - 0.5) * size * 0.022, py + (R() - 0.5) * size * 0.03);
      x.globalAlpha = 0.35 + 0.3 * R();
      x.fillText(ch, px + size * 0.014, py);
    }
    px += adv;
  }
  x.globalAlpha = 1;
}
const INK = '#231d1a',
  RULE = 'rgba(70,110,150,.42)',
  RED = 'rgba(190,40,32,.75)';
const rules = (x, w, y0, step, n, c = RULE, lw = 2.4) => {
  x.strokeStyle = c;
  x.lineWidth = lw;
  for (let i = 0; i < n; i++) {
    x.beginPath();
    x.moveTo(0, y0 + i * step);
    x.lineTo(w, y0 + i * step);
    x.stroke();
  }
};
export function prints(aniso) {
  const W = 1536,
    H = 922,
    out = {};
  for (const [k, seed] of [
    ['platform', 1],
    ['outage', 2],
    ['safety', 3],
  ]) {
    const P = PRINT[k],
      R = rng(seed),
      [c, x] = canvas(W, H);
    stock(x, W, H, '#f1ede3', 'rgba(150,115,60,.20)', R);
    rules(x, W, 200, 0, 1, RED, 4);
    rules(x, W, 466, 104, 4);
    x.strokeStyle = RED;
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(150, 0);
    x.lineTo(150, H);
    x.stroke();
    type(x, P.no, 70, 150, 74, INK, R, 700);
    type(x, P.head, 190, 150, 74, INK, R);
    type(x, P.big, 190, 322, Math.min(98, 1270 / (P.big.length * 0.6)), INK, R, 700);
    P.rows.forEach((s, i) => type(x, s, 190, 451 + i * 104, 70, INK, R));
    out[k] = tex(c, aniso);
  }
  {
    const P = PRINT.lens,
      R = rng(9),
      W2 = 2560,
      H2 = 1536,
      [c, x] = canvas(W2, H2);
    stock(x, W2, H2, '#f1ede3', 'rgba(150,115,60,.20)', R);
    rules(x, W2, 330, 0, 1, RED, 6);
    rules(x, W2, 690, 172, 5, RULE, 3.6);
    x.strokeStyle = RED;
    x.lineWidth = 6;
    x.beginPath();
    x.moveTo(240, 0);
    x.lineTo(240, H2);
    x.stroke();
    type(x, P.no, 110, 240, 120, INK, R, 700);
    type(x, P.head, 300, 240, 120, INK, R);
    type(x, P.ask, 300, 520, 78, INK, R, 700);
    type(x, P.code[0], 300, 664, 80, INK, R);
    type(x, P.code[1], 300, 836, 76, INK, R);
    type(x, P.foot, 300, 1008, 76, INK, R);
    out.lens = tex(c, aniso);
  }
  {
    const P = PRINT.red,
      R = rng(4),
      W2 = 2048,
      H2 = 1229,
      [c, x] = canvas(W2, H2);
    stock(x, W2, H2, '#c4261c', 'rgba(70,0,0,.22)', R);
    const w = '#fff6ec';
    rules(x, W2, 440, 0, 1, 'rgba(255,240,230,.75)', 5);
    rules(x, W2, 584, 116, 4, 'rgba(255,225,215,.32)', 3.4);
    x.fillStyle = w;
    x.font = `560 218px ${SLAB}`;
    x.fillText(P.head, 128, 252);
    type(x, P.sub, 134, 376, 90, w, R);
    P.rows.forEach(([a, b], i) => {
      type(x, a, 134, 564 + i * 116, 76, w, R);
      type(x, b, 540, 564 + i * 116, 76, w, R, 700);
    });
    out.red = tex(c, aniso);
  }
  {
    const w = 640,
      h = 384,
      [c, x] = canvas(w * 2, h * 2),
      R = rng(6);
    PRINT.small.forEach((s, i) => {
      x.save();
      x.translate((i % 2) * w, (i >> 1) * h);
      x.beginPath();
      x.rect(0, 0, w, h);
      x.clip();
      stock(x, w, h, ['#f1ede3', '#eee8da', '#f3f0e8', '#ece5d4'][i], 'rgba(150,115,60,.2)', R);
      rules(x, w, 96, 0, 1, RED, 2);
      rules(x, w, 150, 46, 5, RULE, 1.4);
      type(x, s, 44, 76, 44, INK, R, 700);
      x.restore();
    });
    out.small = tex(c, aniso);
  }
  {
    const w = 384,
      h = 137,
      [c, x] = canvas(w * COLS, h * ROWS),
      R = rng(8);
    LABELS.forEach((s, i) => {
      const X0 = (i % COLS) * w,
        Y0 = Math.floor(i / COLS) * h,
        v = 226 + R() * 16;
      x.fillStyle = `rgb(${v},${v - 8},${v - 26})`;
      x.fillRect(X0, Y0, w, h);
      const z = Math.min(56, 318 / (s.length * 0.6));
      type(x, s, X0 + w / 2 - (s.length * 0.6 * z) / 2, Y0 + h / 2 + z * 0.3, z, INK, R, 700);
    });
    x.fillStyle = x.createPattern(paperGrain(), 'repeat');
    x.fillRect(0, 0, c.width, c.height);
    out.labels = tex(c, aniso);
  }
  for (const [k, a, b] of [
    ['june', 'June 2026', '29,184'],
    ['nov', 'November 2026', '393,836'],
  ]) {
    const [c, x] = canvas(1024, 614),
      R = rng(k.length);
    stock(x, 1024, 614, '#e9dfc6', 'rgba(150,115,60,.25)', R);
    type(x, a, 90, 120, 88, INK, R);
    type(x, b, 84, 330, 190, INK, R, 700);
    type(x, 'companies', 90, 460, 88, INK, R);
    out[k] = tex(c, aniso);
  }
  {
    const [c, x] = canvas(768, 512),
      R = rng(12);
    stock(x, 768, 512, '#d8b98a', 'rgba(110,70,20,.3)', R);
    type(x, '19 GB', 150, 330, 190, INK, R, 700);
    out.tag = tex(c, aniso);
  }
  {
    const [c, x] = canvas(512, 256);
    x.translate(256, 128);
    x.rotate(-0.05);
    x.strokeStyle = x.fillStyle = '#c0261c';
    x.lineWidth = 12;
    x.strokeRect(-200, -70, 400, 140);
    x.font = `700 100px ${TYPE}`;
    x.textAlign = 'center';
    x.fillText('Filed', 0, 32);
    out.filed = tex(c, aniso);
  }
  {
    const [c, x] = canvas(256, 256);
    x.strokeStyle = '#c0261c';
    x.lineWidth = 26;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(58, 62);
    x.lineTo(200, 196);
    x.moveTo(196, 56);
    x.lineTo(60, 200);
    x.stroke();
    out.cross = tex(c, aniso);
  }
  {
    const [c, x] = canvas(3072, 700);
    x.font = `480 100px ${SLAB}`;
    x.letterSpacing = '-2px';
    const z = (100 * 3040) / x.measureText('Moiz Ali').width;
    x.font = `480 ${z}px ${SLAB}`;
    x.letterSpacing = `${-z * 0.02}px`;
    x.fillStyle = '#fff';
    x.fillText('Moiz Ali', 0, 640);
    out.name = tex(c, aniso);
  }
  return out;
}
