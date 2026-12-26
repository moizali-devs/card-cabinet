export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t;
export const ease = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
export const soft = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const hash = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// monotone cubic through rows of [t, ...values]; flat keys stay flat, so holds really hold
export function track(rows) {
  const n = rows.length,
    t = rows.map((r) => r[0]),
    v = rows.map((r) => r.slice(1)),
    k = v[0].length,
    m = v.map(() => new Float64Array(k));
  for (let j = 0; j < k; j++) {
    const d = [];
    for (let i = 0; i < n - 1; i++) d[i] = (v[i + 1][j] - v[i][j]) / (t[i + 1] - t[i]);
    for (let i = 1; i < n - 1; i++) m[i][j] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
  }
  const out = new Float64Array(k);
  return (x) => {
    x = clamp(x, t[0], t[n - 1]);
    let i = 0;
    while (i < n - 2 && x > t[i + 1]) i++;
    const h = t[i + 1] - t[i],
      s = (x - t[i]) / h,
      s2 = s * s,
      s3 = s2 * s;
    for (let j = 0; j < k; j++)
      out[j] =
        (2 * s3 - 3 * s2 + 1) * v[i][j] +
        (s3 - 2 * s2 + s) * h * m[i][j] +
        (3 * s2 - 2 * s3) * v[i + 1][j] +
        (s3 - s2) * h * m[i + 1][j];
    return out;
  };
}
