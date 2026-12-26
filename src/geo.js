// Geometry builders. Everything is plain BufferGeometry with real bevels.
import { BufferAttribute, BufferGeometry, ExtrudeGeometry, LatheGeometry, Path, Shape, Vector2 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export const merge = (list) =>
  mergeGeometries(
    list.map((g) => {
      const n = g.index ? g.toNonIndexed() : g;
      for (const k of Object.keys(n.attributes))
        if (!['position', 'normal', 'uv', 'aSeed', 'aWuv'].includes(k)) n.deleteAttribute(k);
      n.clearGroups();
      return n;
    }),
    false,
  );
export const box = (w, h, d, b = 0.03, seg = 1) =>
  new RoundedBoxGeometry(w, h, d, seg, Math.min(b, w / 2.01, h / 2.01, d / 2.01));
// wood coordinates: u runs along the grain axis of that board, v across it
export function grain(g, axis, seed) {
  const p = g.attributes.position,
    n = g.attributes.normal,
    uv = new Float32Array(p.count * 2),
    a = 'xyz'.indexOf(axis);
  for (let i = 0; i < p.count; i++) {
    const N = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))],
      P = [p.getX(i), p.getY(i), p.getZ(i)],
      m = N.indexOf(Math.max(...N));
    let u, v;
    if (m === a) {
      const o = [0, 1, 2].filter((k) => k !== a);
      u = P[o[0]] * 0.25;
      v = P[o[1]];
    } else {
      u = P[a];
      v = P[3 - a - m] + P[m] * 0.6;
    }
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  g.setAttribute('aWuv', new BufferAttribute(uv, 2));
  if (seed) {
    const s = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) s.set(seed, i * 4);
    g.setAttribute('aSeed', new BufferAttribute(s, 4));
  }
  return g;
}
export function roundRect(w, h, r, P = Shape) {
  const s = new P(),
    x = w / 2,
    y = h / 2;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r);
  s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y);
  s.quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r);
  s.quadraticCurveTo(-x, -y, -x + r, -y);
  return s;
}
export function frame(w, h, r, iw, ih, ir, depth, bevel, seg = 2) {
  const s = roundRect(w, h, r);
  s.holes.push(roundRect(iw, ih, ir, Path));
  return new ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: seg,
    curveSegments: 3,
  });
}
// index card with rounded corners and the punched hole; flat face uv 0..1, back and edges sample a blank spot
export function card(w, h, t, hole = 0.055, holeY = -0.36) {
  const s = roundRect(w, h, 0.035),
    H = new Path();
  H.absarc(0, holeY * h, hole, 0, Math.PI * 2, true);
  s.holes.push(H);
  const g = new ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -t / 2);
  const p = g.attributes.position,
    n = g.attributes.normal,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++)
    n.getZ(i) > 0.5 ? uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5) : uv.setXY(i, 0.985, 0.5);
  g.clearGroups();
  return g;
}
// bin pull: a quarter shell that opens downwards, with a rolled lip and a thin flange on the wood
export function pull(a = 0.3, b = 0.2, c = 0.17) {
  const N = 18,
    M = 8,
    pos = [],
    idx = [],
    shell = (k, flip) => {
      const o = pos.length / 3;
      for (let j = 0; j <= M; j++)
        for (let i = 0; i <= N; i++) {
          const th = (i / N) * Math.PI,
            ph = ((j / M) * Math.PI) / 2;
          pos.push(
            -(a - k) * Math.cos(th),
            (b - k) * Math.sin(th) * Math.cos(ph),
            (c - k) * Math.sin(th) ** 0.8 * Math.sin(ph),
          );
        }
      for (let j = 0; j < M; j++)
        for (let i = 0; i < N; i++) {
          const q = o + j * (N + 1) + i,
            r = q + N + 1;
          flip ? idx.push(q, q + 1, r, q + 1, r + 1, r) : idx.push(q, r, q + 1, q + 1, r, r + 1);
        }
    };
  shell(0, true);
  shell(0.022, false);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // lip: a small tube along the front edge
  const lp = [],
    li = [],
    R = 0.018,
    K = 6;
  for (let i = 0; i <= N; i++) {
    const th = (i / N) * Math.PI,
      x = -(a - 0.011) * Math.cos(th),
      z = (c - 0.011) * Math.sin(th) ** 0.8;
    for (let k = 0; k < K; k++) {
      const q = (k / K) * Math.PI * 2,
        ox = -Math.cos(th),
        oz = Math.sin(th);
      lp.push(x + ox * Math.cos(q) * R, Math.sin(q) * R, Math.max(0, z + oz * Math.cos(q) * R));
    }
  }
  for (let i = 0; i < N; i++)
    for (let k = 0; k < K; k++) {
      const A = i * K + k,
        B = i * K + ((k + 1) % K),
        C = A + K,
        D = B + K;
      li.push(A, C, B, B, C, D);
    }
  const l = new BufferGeometry();
  l.setAttribute('position', new BufferAttribute(new Float32Array(lp), 3));
  l.setIndex(li);
  l.computeVertexNormals();
  const fl = new ExtrudeGeometry(
    (() => {
      const s = new Shape();
      s.moveTo(-a - 0.035, 0);
      for (let i = 0; i <= 16; i++) {
        const th = Math.PI - (i / 16) * Math.PI;
        s.lineTo(Math.cos(th) * (a + 0.035), Math.sin(th) * (b + 0.035));
      }
      s.closePath();
      return s;
    })(),
    { depth: 0.012, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1, curveSegments: 3 },
  );
  for (const x of [g, l])
    x.setAttribute('uv', new BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2));
  return merge([g, l, fl]);
}
export function screw(r = 0.026) {
  const g = new LatheGeometry(
    [
      [0, 0.012],
      [r * 0.55, 0.0105],
      [r * 0.9, 0.006],
      [r, 0],
    ].map((p) => new Vector2(...p)),
    12,
  );
  g.rotateX(Math.PI / 2);
  return g;
}
