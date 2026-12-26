// The whole film as pure functions of s (0 to T, about one unit per beat step). No state, so it runs backwards too.
import { CELL, COLS, LONG, ROWS } from './spec.js';
import { clamp, ease, hash, lerp, soft, track } from './util.js';
export const T = 14,
  OPEN = 2.35;
export const CAPTIONS = {
  hero: [-1, 0.85],
  platform: [1.45, 3.55],
  databank: [4.25, 6.35],
  outage: [6.95, 8.4],
  safety: [9.05, 11.05],
  devlens: [11.55, 12.85],
  contact: [13.3, 99],
};

// the machine's own clock: runs through the platform beat, stops dead in the outage, picks up again after
export const clock = (s) =>
  0.1 + 2.7 * clamp((s - 0.7) / 2.9) + 1.35 * (1 - (1 - clamp((s - 6.3) / 1.05)) ** 1.7) + 1.0 * ease(8.15, 9.1, s);
const amp = (s) => soft(0.75, 1.15, s) * (1 - soft(3.35, 3.75, s)) + soft(6.25, 6.6, s) * (1 - soft(8.75, 9.1, s));
const pulse = (f) => soft(0, 0.17, f) * (1 - soft(0.33, 0.5, f)),
  phase = (c, r) => c * 0.17 + r * 0.5,
  frac = (x) => x - Math.floor(x);
const bump = (a, b, c, d) => (s) => soft(a, b, s) * (1 - soft(c, d, s));
export const netT = (s) => clamp((s - 9.15) / 1.7);
const forced = [
  [CELL.hero, (s) => (s < 5 ? lerp(1.35, OPEN, soft(0.75, 1.0, s)) * (1 - soft(1.55, 1.85, s)) : 0)],
  [CELL.hop1, (s) => OPEN * bump(1.05, 1.35, 2.75, 3.05)(s)],
  [CELL.hop2, (s) => OPEN * bump(2.05, 2.35, 3.7, 3.95)(s)],
  [CELL.platform, (s) => OPEN * (bump(0.95, 1.2, 1.5, 1.8)(s) + bump(3.35, 3.6, 3.85, 4.1)(s))],
  [
    CELL.jam,
    (s) =>
      OPEN * soft(6.3, 6.6, s) -
      0.62 * soft(7.05, 7.3, s) +
      0.3 * bump(7.3, 7.42, 7.42, 7.52)(s) -
      (OPEN - 0.62) * soft(8.5, 8.8, s),
  ],
  [CELL.outage, (s) => OPEN * (bump(6.45, 6.7, 6.95, 7.2)(s) + bump(8.5, 8.7, 9.0, 9.2)(s))],
  [
    CELL.net,
    (s) => {
      const n = netT(s);
      return (
        0.22 * (bump(0.05, 0.075, 0.08, 0.1)(n) + bump(0.36, 0.385, 0.39, 0.41)(n)) +
        1.95 * bump(0.66, 0.74, 0.9, 0.97)(n) +
        1.95 * bump(10.95, 11.1, 11.35, 11.6)(s)
      );
    },
  ],
  [CELL.safety, (s) => OPEN * (bump(8.65, 8.85, 9.1, 9.35)(s) + bump(10.85, 11.0, 11.25, 11.45)(s))],
  [
    CELL.long,
    (s) => (LONG - 0.15) * ease(3.35, 4.6, s) * (1 - ease(6.0, 6.75, s)) + 2.0 * bump(6.55, 6.7, 6.95, 7.2)(s),
  ],
];
const special = new Map(forced.map(([c, f]) => [c[1] * COLS + c[0], f]));
const isSpecial = (c, r) => special.has(r * COLS + c);
export function drawers(s, out) {
  const t = clock(s),
    a = amp(s);
  for (const [i, f] of special) out[i] = Math.max(0, f(s));
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      if (special.has(i)) continue;
      let v = a * pulse(frac(t - phase(c, r))) * OPEN;
      if (!v) {
        out[i] = 0;
        continue;
      }
      for (const k of [i - COLS, i + COLS])
        if (special.has(k))
          v *= 1 - soft(0.02, 0.7, Math.max(special.get(k)(s), special.get(k)(s + 0.12), special.get(k)(s - 0.12)));
      out[i] = v;
    }
  return out;
}
// cards that change drawers by themselves; each leaves while its drawer is open and lands while the next one is
export const FLIGHTS = (() => {
  const L = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = -2; c < COLS; c++)
      for (let n = -2; n < 7; n++) {
        const h = hash(r * 97 + c * 13 + n * 7.7);
        if (h > 0.62) continue;
        const c1 = c + (h < 0.4 ? 1 : 2),
          r1 = h < 0.2 ? r + 1 : h < 0.4 ? r - 1 : r,
          odd = r1 !== r;
        if (c < 0 || c1 >= COLS || r1 < 0 || r1 >= ROWS) continue;
        if (isSpecial(c, r) || isSpecial(c1, r1) || [-1, 1].some((d) => isSpecial(c, r + d) || isSpecial(c1, r1 + d)))
          continue;
        const t0 = n + phase(c, r) + 0.2,
          t1 = n + c1 * 0.17 + r * 0.5 + (odd ? 0.5 : 0) + 0.27;
        const lives = (a, b) => t0 > a && t1 < b;
        if (lives(0.45, 2.55) || lives(2.95, 5.05))
          L.push({ c0: c, r0: r, c1, r1, t0, t1, v: Math.floor(h * 997) % 4, k: h });
      }
  return L;
})();
export function hop(x0, y0, x1, y1, t, z, o) {
  // rise, cross in front of the brass, sink in
  const u = ease(0.14, 0.84, t),
    up = soft(0, 0.3, t) - soft(0.7, 1, t);
  o.x = lerp(x0, x1, u);
  o.y = lerp(y0, y1, u) + 1.02 * up;
  o.z = z + 1.25 * (soft(0.12, 0.42, t) - soft(0.58, 0.88, t));
  o.w = Math.sin(Math.PI * t);
  return o;
}

export const fill = (s) => {
  const g = soft(4.0, 4.55, s);
  return 128 * g + (788 + 140 - 128) * ease(5.0, 5.75, s);
};
export const bundle = (s) => ({ on: s > 6.2 && s < 8.75, lift: ease(8.25, 8.65, s) });
export const cloud = (s) => soft(7.12, 7.4, s) * (1 - soft(8.2, 8.75, s));
export const shelf = (s) => 2.55 * soft(8.75, 9.1, s) * (1 - soft(10.95, 11.3, s));
export const shown = {
  platform: [1.05, 1.75, 3.35, 3.95],
  outage: [6.55, 7.15, 8.45, 9.05],
  safety: [8.75, 9.3, 10.85, 11.3],
};
export const stamp = (s) => {
  const n = netT(s);
  return [n > 0.115, n > 0.425, n > 0.86].map((_, i) => soft([0.115, 0.425, 0.86][i], [0.135, 0.445, 0.885][i], n));
};

// camera: s, position, target, field of view, focus blur
export const CAM = {
  wide: track([
    [0, 0.9, 14.1, 17.2, 0.8, 12.35, 0, 29, 0.0],
    [0.55, 0.9, 14.0, 16.9, 0.8, 12.35, 0, 29, 0.0],
    [1.7, 1.6, 13.6, 14.6, -4.6, 10.5, 0, 33, 0.2],
    [3.4, 0.4, 13.4, 14.8, -5.1, 10.5, 0, 33, 0.2],
    [4.5, 18.2, 22.6, 32.0, -2.0, 9.4, 9.4, 30, 0.0],
    [6.1, 17.3, 23.1, 32.6, -2.2, 9.4, 9.6, 30, 0.0],
    [7.1, 7.7, 12.6, 14.0, 9.3, 9.8, 0, 32, 0.3],
    [8.45, 7.9, 12.5, 13.7, 9.3, 9.8, 0, 32, 0.3],
    [9.2, -5.4, 11.2, 14.2, -9.0, 8.9, 0, 32, 0.3],
    [10.85, -5.7, 11.1, 13.9, -9.0, 8.9, 0, 32, 0.3],
    [11.75, 2.5, 13.7, 5.6, 2.75, 12.5, -2.4, 32, 0.4],
    [12.65, 2.7, 13.65, 5.4, 2.75, 12.5, -2.4, 32, 0.4],
    [13.5, 3.2, 13.7, 9.5, 3.2, 13.0, -2, 30, 0.7],
    [14, 3.2, 13.7, 9.3, 3.2, 13.0, -2, 30, 0.7],
  ]),
  tall: track([
    [0, 1.9, 14.0, 17.5, 1.9, 11.6, 0, 36, 0.0],
    [0.55, 1.9, 13.9, 17.2, 1.9, 11.6, 0, 36, 0.0],
    [1.7, 1.4, 13.2, 17.6, -2.6, 9.9, 0, 38, 0.2],
    [3.4, 0.6, 13.1, 17.8, -3.0, 9.9, 0, 38, 0.2],
    [4.5, 8.8, 38.4, 44.4, -2.3, 9.9, 0, 38, 0.0],
    [6.1, 8.3, 38.8, 45, -2.4, 9.9, 0, 38, 0.0],
    [7.1, 8.8, 12.8, 17.4, 7.9, 10.0, 0, 38, 0.3],
    [8.45, 8.7, 12.7, 17.1, 7.9, 10.0, 0, 38, 0.3],
    [9.2, -5.0, 12.4, 19.0, -6.7, 8.9, 0, 38, 0.3],
    [10.85, -5.2, 12.3, 18.7, -6.7, 8.9, 0, 38, 0.3],
    [11.3, -2.9, 12.9, 15.5, -4.4, 10.5, -0.6, 38, 0.3],
    [11.75, 1.85, 14.2, 9.3, 1.85, 12.7, -2.4, 38, 0.4],
    [12.65, 1.85, 14.15, 9.1, 1.85, 12.7, -2.4, 38, 0.4],
    [13.5, 3.3, 14.2, 11, 3.3, 13.2, -2, 38, 0.7],
    [14, 3.3, 14.2, 10.8, 3.3, 13.2, -2, 38, 0.7],
  ]),
};
// shadow box: centre and half size
export const SUNBOX = track([
  [0, 0.5, 11, 0, 11],
  [0.55, 0.5, 11, 0, 11],
  [1.7, -1.5, 9.5, 0, 10],
  [3.4, -1.5, 9.5, 0, 10],
  [4.5, 0, 7, 7, 20],
  [6.1, 0, 7, 7, 20],
  [7.1, 8, 9.6, 1, 9],
  [8.45, 8, 9.6, 1, 9],
  [9.2, -7, 8.8, 1, 9],
  [10.85, -7, 8.8, 1, 9],
  [11.75, 4, 12, -2.4, 7],
  [12.65, 4, 12, -2.4, 7],
  [13.5, 3.6, 12.5, -2, 8],
  [14, 3.6, 12.5, -2, 8],
]);
// where a shown card sits on screen: centre x, y (-1..1), width as a share of the screen, turn
export const SHOW = {
  wide: {
    platform: [-0.6, -0.33, 0.3, 0.1, -0.03, 0.015],
    outage: [0.6, -0.4, 0.3, -0.1, -0.03, -0.015],
    safety: [-0.6, -0.36, 0.3, 0.1, -0.03, 0.012],
    red: [0.4, 0.02, 0.5, -0.14, 0.02, -0.02],
  },
  tall: {
    platform: [0, -0.72, 0.84, 0.05, -0.05, 0.015],
    outage: [0, -0.7, 0.84, 0.05, -0.05, -0.015],
    safety: [0, -0.74, 0.8, 0.05, -0.05, 0.012],
    red: [0, -0.34, 0.9, -0.06, 0.02, -0.015],
  },
};
