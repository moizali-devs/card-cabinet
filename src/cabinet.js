// The cabinet: carcass boards, seventy drawers sharing one transform buffer, brass and labels.
import {
  BoxGeometry,
  Color,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
} from 'three';
import { BASE, CARD, COLS, DEPTH, FRONT, HALF_W, PX, PY, ROWS, TOP, X, Y } from './spec.js';
import { box, frame, grain, merge, pull, screw } from './geo.js';
import { brass, lit, walnut } from './shade.js';
import { hash, rng } from './util.js';
export function cabinet(tex, labelTex) {
  const G = new Group(),
    wood = walnut(),
    metal = brass(),
    R = rng(11),
    seed = (k = 0) => [R(), R(), k || R(), 0.35 + R() * 0.55],
    N = COLS * ROWS;
  const maple = lit(new MeshStandardMaterial({ map: tex.maple, roughness: 0.55, color: '#cdb79c' }), {
    ao: 'cabinetAO',
    key: 'maple',
    // half-blind dovetails where the side meets the front, and shade deep inside
    colour: `if (abs(vO.x) > .72 && vO.z > -.30 && vO.z < -.10) { float t = fract((vO.y+.12)/.215); float edge = .5 - abs(t-.5); float tail = step(.13 + (vO.z+.30)*.62, edge); diffuseColor.rgb = mix(vec3(.075,.033,.016), diffuseColor.rgb*.9, tail); diffuseColor.rgb *= .75 + .25*smoothstep(0.,.02,abs(edge-(.13+(vO.z+.30)*.62))); }
      diffuseColor.rgb *= mix(.42, 1., smoothstep(-.52, .25, vO.y)); `,
  });
  const add = (g, m, cast = true) => {
    const o = new Mesh(g, m);
    o.castShadow = cast;
    o.receiveShadow = true;
    G.add(o);
    return o;
  };
  // --- carcass
  const boards = [],
    put = (w, h, d, x, y, z, ax, b = 0.02) => {
      const g = box(w, h, d, b, 1);
      g.translate(x, y, z);
      boards.push(grain(g, ax, seed()));
    };
  const st = PX - FRONT.w - 0.04,
    rl = PY - FRONT.h - 0.04,
    y0 = Y(ROWS - 1) - PY / 2,
    y1 = Y(0) + PY / 2,
    mid = (y0 + y1) / 2;
  for (let c = 1; c < COLS; c++) put(st, y1 - y0, 0.24, X(c) - PX / 2, mid, -0.12, 'y', 0.012);
  for (let r = 1; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) put(PX - st - 0.004, rl, 0.24, X(c), Y(r) + PY / 2, -0.12, 'x', 0.012);
  const outer = HALF_W - (COLS * PX) / 2 + st / 2;
  for (const s of [-1, 1]) put(outer, y1 - y0 + 0.36, 0.26, s * (HALF_W - outer / 2), mid, -0.12, 'y', 0.02);
  for (const [y, h] of [
    [y1 + 0.02, 0.2],
    [y0 - 0.02, 0.2],
  ])
    for (let i = 0; i < 1; i++) put(HALF_W * 2 - outer * 2, h, 0.25, 0, y, -0.12, 'x', 0.014);
  // framed side panels
  for (const s of [-1, 1]) {
    const x = s * (HALF_W - 0.07);
    put(0.14, y1 - y0 + 0.3, 0.7, x, mid, -0.6, 'y');
    put(0.14, y1 - y0 + 0.3, 0.7, x, mid, -DEPTH + 0.36, 'y');
    for (const y of [y0 + 0.2, mid, y1 - 0.2]) put(0.13, 0.7, DEPTH - 1.6, x, y, -DEPTH / 2 - 0.1, 'z');
    put(0.05, y1 - y0, DEPTH - 0.6, x - s * 0.03, mid, -DEPTH / 2, 'y');
  }
  // moulded top: a slab, a cove strip, a bead
  put(HALF_W * 2 + 0.5, 0.17, DEPTH + 0.42, 0, TOP - 0.085, -DEPTH / 2 + 0.16, 'x', 0.05);
  put(HALF_W * 2 + 0.26, 0.1, DEPTH + 0.24, 0, TOP - 0.215, -DEPTH / 2 + 0.12, 'x', 0.045);
  put(HALF_W * 2 + 0.2, 0.62, DEPTH + 0.1, 0, BASE - 0.42, -DEPTH / 2 + 0.1, 'x', 0.05);
  put(HALF_W * 2 - 0.3, 0.5, DEPTH - 0.3, 0, 0.2, -DEPTH / 2, 'x', 0.03);
  add(merge(boards), wood);
  const inside = add(
    new BoxGeometry(HALF_W * 2 - 0.3, y1 - y0, 0.02).translate(0, mid, -0.3),
    lit(new MeshStandardMaterial({ color: '#140a05', roughness: 1 }), {}),
    false,
  );
  inside.receiveShadow = false;
  // --- drawers
  const im = new InstancedBufferAttribute(new Float32Array(N * 16), 16);
  im.setUsage(DynamicDrawUsage);
  const drawer = (g, m, cast) => {
    const o = new InstancedMesh(g, m, N);
    o.instanceMatrix = im;
    o.frustumCulled = false;
    o.castShadow = cast;
    o.receiveShadow = true;
    G.add(o);
    return o;
  };
  const fg = grain(box(FRONT.w, FRONT.h, FRONT.d, 0.028, 2).translate(0, 0, 0.05 - FRONT.d / 2), 'x'),
    sd = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) sd.set(seed(), i * 4);
  fg.setAttribute('aSeed', new InstancedBufferAttribute(sd, 4));
  drawer(fg, wood, true);
  const L = 4.1,
    body = [];
  for (const s of [-1, 1]) {
    body.push(new BoxGeometry(0.07, 0.92, L).translate(s * 0.765, -0.09, -0.12 - L / 2));
  }
  body.push(
    new BoxGeometry(1.5, 0.05, L).translate(0, -0.52, -0.12 - L / 2),
    new BoxGeometry(1.5, 0.8, 0.07).translate(0, -0.12, -0.12 - L),
  );
  drawer(merge(body), maple, true);
  // brass: label frame with screws, and the pull
  const f = frame(1.0, 0.44, 0.03, 0.8, 0.265, 0.034, 0.012, 0.02, 2).translate(0, 0.2, 0.072),
    br = [f, pull(0.27, 0.19, 0.17).translate(0, -0.32, 0.05)];
  for (const s of [-1, 1]) br.push(screw(0.03).translate(s * 0.452, 0.2, 0.106));
  drawer(merge(br), metal, true);
  const lg = new PlaneGeometry(0.84, 0.3).translate(0, 0.2, 0.058),
    off = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    off[i * 2] = (i % COLS) / COLS;
    off[i * 2 + 1] = 1 - (Math.floor(i / COLS) + 1) / ROWS;
  }
  lg.setAttribute('aLab', new InstancedBufferAttribute(off, 2));
  drawer(
    lg,
    lit(new MeshStandardMaterial({ map: labelTex, roughness: 0.85 }), {
      ao: 'cabinetAO',
      vhead: 'attribute vec2 aLab;',
      vert: `vMapUv = uv*vec2(${1 / COLS}, ${(1 / ROWS).toFixed(6)}) + aLab;`,
      colour:
        'float le = min(.40-abs(vO.x), .1325-abs(vO.y-.2)); diffuseColor.rgb *= mix(.55, 1., smoothstep(-.002,.028, le));',
    }),
    false,
  );
  // cards standing in each drawer
  const one = [];
  const cc = new Color();
  for (let i = 0; i < 30; i++) {
    const g = new BoxGeometry(CARD.w - 0.05, CARD.h, 0.016);
    g.rotateX(-0.13 + (hash(i) - 0.5) * 0.05);
    g.translate((hash(i + 40) - 0.5) * 0.035, -0.06 + (hash(i + 90) - 0.5) * 0.03, -0.42 - i * 0.118);
    const n = g.attributes.position.count,
      col = new Float32Array(n * 3),
      v = 0.8 + hash(i + 7) * 0.2;
    cc.setRGB(0.8 * v, 0.76 * v, 0.67 * v);
    for (let k = 0; k < n; k++) cc.toArray(col, k * 3);
    g.setAttribute('uv', g.attributes.uv);
    one.push([g, col]);
  }
  const pk = merge(one.map((o) => (o[0].toNonIndexed ? o[0] : o[0]))),
    cols = [];
  for (const [g, col] of one)
    for (let k = 0; k < g.index.count; k++) {
      const q = g.index.getX(k);
      cols.push(col[q * 3], col[q * 3 + 1], col[q * 3 + 2]);
    }
  pk.setAttribute('color', new pk.attributes.position.constructor(new Float32Array(cols), 3));
  drawer(
    pk,
    lit(new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), {
      ao: 'cabinetAO',
      key: 'pack',
      colour: 'diffuseColor.rgb *= mix(.12, 1., smoothstep(-.35, .40, vO.y)) * mix(.55,1.,smoothstep(-.2,-.75,vO.z));',
    }),
    true,
  );
  const m = new Matrix4();
  return {
    group: G,
    wood,
    metal,
    maple,
    im,
    set(open) {
      for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++) {
          const i = r * COLS + c,
            o = open[i],
            s = 0.004;
          m.makeRotationX(o > 0.05 ? Math.min(o, 3) * s : 0);
          m.setPosition(
            X(c) + (hash(i) - 0.5) * 0.012,
            Y(r) + (hash(i + 99) - 0.5) * 0.01,
            o + (hash(i + 33) - 0.5) * 0.016,
          );
          m.toArray(im.array, i * 16);
        }
      im.needsUpdate = true;
    },
  };
}
