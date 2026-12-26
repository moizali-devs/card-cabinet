// The long drawer, the oversized bundle, the brass tray on its shelf, the reading glass.
import {
  BoxGeometry,
  BufferAttribute,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Path,
  PlaneGeometry,
  Shape,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { CARD, CELL, COLS, FRONT, JUNE, LABELS, LONG, NOV, PY, ROWS, STEP, TOP, X, Y } from './spec.js';
import { box, card, frame, grain, merge, pull, roundRect, screw } from './geo.js';
import { lit } from './shade.js';
import { hash } from './util.js';
const mesh = (g, m, cast = true, rec = true) => {
  const o = new Mesh(g, m);
  o.castShadow = cast;
  o.receiveShadow = rec;
  return o;
};

export function longDrawer(cab, P) {
  const G = new Group();
  G.position.set(X(CELL.long[0]), Y(CELL.long[1]), 0);
  G.add(
    mesh(
      grain(
        box(FRONT.w, FRONT.h, FRONT.d, 0.028, 2).translate(0, 0, 0.05 - FRONT.d / 2),
        'x',
        [0.31, 0.655, 0.9, 0.62],
      ),
      cab.wood,
    ),
  );
  const L = LONG + 0.6,
    b = [];
  for (const s of [-1, 1]) b.push(new BoxGeometry(0.07, 0.92, L).translate(s * 0.765, -0.09, -0.12 - L / 2));
  b.push(new BoxGeometry(1.5, 0.05, L).translate(0, -0.52, -0.12 - L / 2));
  const body = merge(b),
    uv = body.attributes.uv,
    p = body.attributes.position;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getZ(i) / 5, (p.getY(i) + p.getX(i)) / 2.5);
  G.add(mesh(body, cab.maple));
  const f = frame(1.0, 0.44, 0.03, 0.8, 0.265, 0.034, 0.012, 0.02, 2).translate(0, 0.2, 0.072),
    br = [
      f,
      pull(0.27, 0.19, 0.17).translate(0, -0.32, 0.05),
      new CylinderGeometry(0.035, 0.035, L, 10).rotateX(Math.PI / 2).translate(0, -0.42, -0.12 - L / 2),
    ];
  for (const s of [-1, 1]) br.push(screw(0.03).translate(s * 0.452, 0.2, 0.106));
  G.add(mesh(merge(br), cab.metal));
  const lg = new PlaneGeometry(0.84, 0.3).translate(0, 0.2, 0.058),
    i = LABELS.indexOf('Databank'),
    u = lg.attributes.uv;
  for (let k = 0; k < 4; k++)
    u.setXY(k, (u.getX(k) + (i % COLS)) / COLS, (u.getY(k) + ROWS - 1 - Math.floor(i / COLS)) / ROWS);
  G.add(mesh(lg, lit(new MeshStandardMaterial({ map: P.labels, roughness: 0.85 }), {}), false));
  // the cards: one instance each, dropped in by the shader so 788 cards cost one draw
  const uF = { uFill: { value: 0 } },
    g = new BoxGeometry(CARD.w - 0.04, CARD.h, 0.0135);
  g.rotateX(-0.1);
  const m = new MeshStandardMaterial({ roughness: 0.9 });
  m.userData.uniforms = uF;
  lit(m, {
    key: 'long',
    vhead: 'attribute vec4 aC; uniform float uFill; varying vec4 vC;',
    vert:
      'vC = aC; float ss = clamp((uFill - aC.x - (aC.x > 57.5 ? 70. : 0.))/70., 0., 1.); float drop = 1.-ss; transformed.y += drop*drop*1.5 + aC.w; transformed.x += aC.z; transformed.z -= .34 + aC.x*' +
      STEP +
      ' + drop*.10; if (ss <= 0.) transformed = vec3(0., -.45, -.4);',
    head: 'varying vec4 vC;',
    colour:
      'vec3 pc = mix(vec3(.80,.755,.66), vec3(.70,.63,.50), vC.y); diffuseColor.rgb = pc*mix(.16, 1., smoothstep(-.30,.40,vO.y));',
  });
  const im = new InstancedMesh(g, m, NOV),
    a = new Float32Array(NOV * 4),
    I = new Matrix4();
  for (let k = 0; k < NOV; k++) {
    im.setMatrixAt(k, I);
    a.set([k, hash(k) ** 2, (hash(k + 5) - 0.5) * 0.045, (hash(k + 9) - 0.5) * 0.04 - 0.05], k * 4);
  }
  g.setAttribute('aC', new InstancedBufferAttribute(a, 4));
  im.frustumCulled = false;
  im.receiveShadow = true;
  G.add(im);
  // plain tabbed dividers every 58 cards, plus the two dated guides
  const tab = (w, h, x, tw) => {
    const s = new Shape(),
      a = w / 2,
      y = CARD.h / 2 - 0.06;
    s.moveTo(-a, -CARD.h / 2);
    s.lineTo(a, -CARD.h / 2);
    s.lineTo(a, y);
    s.lineTo(x + tw / 2 + 0.05, y);
    s.lineTo(x + tw / 2, y + h);
    s.lineTo(x - tw / 2, y + h);
    s.lineTo(x - tw / 2 - 0.05, y);
    s.lineTo(-a, y);
    return new ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false });
  };
  const N = Math.floor(NOV / JUNE) - 1,
    dm = lit(new MeshStandardMaterial({ color: '#c9a878', roughness: 0.9 }), {
      key: 'div',
      colour: 'diffuseColor.rgb *= mix(.2,1.,smoothstep(-.3,.42,vO.y));',
    });
  const divs = [];
  for (let k = 0; k < 4; k++) {
    const o = new InstancedMesh(tab(CARD.w - 0.03, 0.17, -0.48 + k * 0.32, 0.26).rotateX(-0.1), dm, N);
    o.frustumCulled = false;
    o.castShadow = o.receiveShadow = true;
    o.count = 0;
    divs.push(o);
    G.add(o);
  }
  const guide = (t) => {
    const o = new Group(),
      c = mesh(
        card(1.45, 0.87, 0.022, 0.0001),
        lit(new MeshStandardMaterial({ map: t, roughness: 0.88 }), { key: 'guide' }),
      );
    c.position.y = 0.435;
    o.add(c);
    G.add(o);
    return o;
  };
  const jg = guide(P.june),
    ng = guide(P.nov),
    M = new Matrix4();
  return {
    group: G,
    set(open, fill) {
      G.position.z = open;
      uF.uFill.value = fill;
      const n = [0, 0, 0, 0];
      for (let k = 1; k <= N; k++) {
        const at = k * JUNE + 20,
          s = Math.min(1, Math.max(0, (fill - at - 70) / 70));
        if (s <= 0) continue;
        const j = k % 4;
        M.makeTranslation(0, (1 - s) ** 2 * 1.5, -0.35 - at * STEP);
        divs[j].setMatrixAt(n[j]++, M);
      }
      divs.forEach((d, j) => {
        d.count = n[j];
        d.instanceMatrix.needsUpdate = true;
      });
      const js = Math.min(1, fill / 128);
      jg.visible = fill > 0;
      const out = (z) => {
        const u = Math.min(1, Math.max(0, (open + z - 0.05) / 0.9));
        return -0.42 + 0.72 * u * u * (3 - 2 * u);
      };
      jg.position.set(0, out(-0.36 - JUNE * STEP) - (1 - js) * 0.9, -0.36 - JUNE * STEP);
      jg.rotation.x = -0.1;
      const ns = Math.min(1, Math.max(0, (fill - NOV - 70) / 70));
      ng.visible = ns > 0;
      ng.position.set(0, (open > NOV * STEP ? 0.3 : out(-0.36 - NOV * STEP)) + (1 - ns) ** 2 * 1.4, -0.36 - NOV * STEP);
      ng.rotation.x = -0.1;
    },
  };
}

export function bundleProp(P) {
  const G = new Group(),
    W = 1.42,
    H = 1.95,
    D = 1.12,
    n = 46,
    sheets = [];
  const cols = [],
    cc = new Color();
  for (let i = 0; i < n; i++) {
    const g = new BoxGeometry(
      W + (hash(i) - 0.5) * 0.05,
      H + (hash(i + 3) - 0.5) * 0.06,
      (D / n) * 0.86,
    ).toNonIndexed();
    g.translate((hash(i + 8) - 0.5) * 0.03, 0, -D / 2 + ((i + 0.5) * D) / n);
    const v = 0.82 + hash(i + 21) * 0.18;
    cc.setRGB(0.8 * v, 0.75 * v, 0.64 * v);
    for (let k = 0; k < g.attributes.position.count; k++) cols.push(cc.r, cc.g, cc.b);
    sheets.push(g);
  }
  const s = merge(sheets);
  s.setAttribute('color', new BufferAttribute(new Float32Array(cols), 3));
  G.add(
    mesh(
      s,
      lit(new MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), {
        key: 'bundle',
        colour: 'diffuseColor.rgb *= mix(.55,1.,smoothstep(-.6,.3,vO.y));',
      }),
    ),
  );
  const loop = (hw, hd, ax, at) => {
    const pts = [],
      r = 0.05,
      K = 5;
    for (const [sx, sz, a0] of [
      [1, 1, 0],
      [-1, 1, 1],
      [-1, -1, 2],
      [1, -1, 3],
    ])
      for (let k = 0; k <= K; k++) {
        const a = ((a0 + k / K) * Math.PI) / 2,
          u = sx * (hw - r) + Math.cos(a) * r,
          v = sz * (hd - r) + Math.sin(a) * r;
        pts.push(ax === 'y' ? new Vector3(u, at, v) : new Vector3(at, u, v));
      }
    return new TubeGeometry(new CatmullRomCurve3(pts, true, 'centripetal'), 90, 0.022, 7, true);
  };
  const bow = (sg) => {
      const c = new CatmullRomCurve3([
        new Vector3(0, 0, 0),
        new Vector3(sg * 0.12, 0.09, 0.05),
        new Vector3(sg * 0.27, 0.05, 0.05),
        new Vector3(sg * 0.2, -0.05, 0.03),
        new Vector3(0, 0, 0.02),
      ]);
      return new TubeGeometry(c, 20, 0.02, 6);
    },
    tail = (sg) =>
      new TubeGeometry(
        new CatmullRomCurve3([
          new Vector3(0, 0, 0.02),
          new Vector3(sg * 0.08, -0.12, 0.05),
          new Vector3(sg * 0.13, -0.27, 0.02),
        ]),
        12,
        0.02,
        6,
      ),
    k = [bow(1), bow(-1), tail(-1), new TorusGeometry(0.035, 0.026, 6, 10)].map((g) =>
      g.translate(0, 0.8, D / 2 + 0.03),
    );
  G.add(
    mesh(
      merge([loop(W / 2 + 0.03, D / 2 + 0.02, 'y', 0.8), loop(H / 2 + 0.035, D / 2 + 0.03, 'x', 0), ...k]),
      lit(new MeshStandardMaterial({ color: '#b9936a', roughness: 1 }), {
        key: 'twine',
        colour: 'diffuseColor.rgb *= .72 + .34*sin((vO.x+vO.y+vO.z)*170.);',
      }),
    ),
  );
  // manila tag on the string
  const t = new Shape(),
    w = 0.92,
    h = 0.56;
  t.moveTo(-w / 2, -h / 2);
  t.lineTo(w / 2, -h / 2);
  t.lineTo(w / 2, h / 2 - 0.12);
  t.lineTo(w / 2 - 0.12, h / 2);
  t.lineTo(-w / 2 + 0.12, h / 2);
  t.lineTo(-w / 2, h / 2 - 0.12);
  const H0 = new Path();
  H0.absarc(0, h / 2 - 0.075, 0.03, 0, 6.3, true);
  t.holes.push(H0);
  const tg = new ExtrudeGeometry(t, { depth: 0.014, bevelEnabled: false }),
    uv = tg.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, tg.attributes.position.getX(i) / w + 0.5, tg.attributes.position.getY(i) / ((w * 2) / 3) + 0.5);
  const tag = mesh(tg, lit(new MeshStandardMaterial({ map: P.tag, roughness: 0.85 }), { key: 'tag' }));
  tag.position.set(0.05, 0.47, D / 2 + 0.075);
  tag.rotation.set(-0.05, 0.05, -0.07);
  G.add(tag);
  return G;
}

export function trayProp(cab) {
  const G = new Group(),
    y = Y(CELL.net[1] + 1) - PY / 2;
  G.position.set(X(CELL.net[0]), y, 0);
  G.add(mesh(grain(box(1.68, 0.11, 2.6, 0.02, 1).translate(0, 0, -1.3 + 0.02), 'x', [0.12, 0.77, 0.8, 0.7]), cab.wood));
  G.add(mesh(new CylinderGeometry(0.035, 0.05, 0.08, 14).rotateX(Math.PI / 2).translate(0, 0, 0.06), cab.metal));
  const w = 1.6,
    d = 1.18,
    ring = frame(w, d, 0.12, w - 0.07, d - 0.07, 0.1, 0.17, 0.014, 2).rotateX(-Math.PI / 2),
    base = new ExtrudeGeometry(roundRect(w - 0.04, d - 0.04, 0.1), {
      depth: 0.02,
      bevelEnabled: false,
      curveSegments: 4,
    }).rotateX(-Math.PI / 2),
    lip = frame(w + 0.05, d + 0.05, 0.14, w - 0.06, d - 0.06, 0.1, 0.012, 0.012, 2)
      .rotateX(-Math.PI / 2)
      .translate(0, 0.18, 0);
  const tray = mesh(merge([ring, base, lip]).translate(0, 0.07, -0.72), cab.metal);
  G.add(tray);
  return G;
}

export function readingGlass(P, cab) {
  const G = new Group(),
    R = 0.62,
    prof = [
      [R - 0.012, -0.05],
      [R + 0.03, -0.062],
      [R + 0.075, -0.045],
      [R + 0.088, 0],
      [R + 0.075, 0.045],
      [R + 0.03, 0.062],
      [R - 0.012, 0.05],
      [R - 0.022, 0],
      [R - 0.012, -0.05],
    ].map((p) => new Vector2(...p));
  const parts = [new LatheGeometry(prof, 72)];
  const cyl = (r0, r1, l, x) => new CylinderGeometry(r0, r1, l, 24).rotateZ(Math.PI / 2).translate(x, 0, 0);
  parts.push(
    cyl(0.05, 0.036, 0.26, R + 0.2),
    cyl(0.062, 0.062, 0.035, R + 0.13),
    cyl(0.082, 0.07, 0.16, R + 0.4),
    cyl(0.07, 0.07, 0.07, R + 1.72),
  );
  G.add(mesh(merge(parts), cab.metal));
  const h = new LatheGeometry(
    [
      [0.066, 0],
      [0.092, 0.05],
      [0.108, 0.3],
      [0.1, 0.62],
      [0.082, 0.95],
      [0.072, 1.2],
    ].map((p) => new Vector2(...p)),
    28,
  )
    .rotateZ(-Math.PI / 2)
    .translate(R + 0.48, 0, 0);
  G.add(mesh(grain(h, 'x', [0.6, 0.2, 0.3, 0.22]), cab.wood));
  // the lens really magnifies: each point looks up the card where the bent ray would land
  const u = {
      uCard: { value: P.lens },
      uInv: { value: new Matrix4() },
      uC: { value: new Vector3() },
      uMag: { value: 1.9 },
      uCardS: { value: new Vector2(1, 1) },
    },
    m = new MeshStandardMaterial({ roughness: 0.04, metalness: 0, envMapIntensity: 0.55, transparent: true });
  m.userData.uniforms = u;
  lit(m, {
    key: 'lens',
    head: 'uniform sampler2D uCard; uniform mat4 uInv; uniform vec3 uC; uniform float uMag; uniform vec2 uCardS; vec2 onCard(vec3 p){ vec3 a = (uInv*vec4(cameraPosition,1.)).xyz, b = (uInv*vec4(p,1.)).xyz; vec3 d = b-a; return (a - d*(a.z/d.z)).xy; }',
    colour: `vec2 q = onCard(vW), qc = onCard(uC); float rr = length(vO.xz)/${R.toFixed(3)}; float mg = mix(uMag, 1.05, smoothstep(.80,1.02,rr)); vec2 e = q - qc; vec2 k = qc + e/mg; vec2 uvC = k/uCardS + .5; vec2 du = dFdx(q)/uMag/uCardS, dv = dFdy(q)/uMag/uCardS; float ca = .0016*rr*rr*rr; vec2 er = normalize(e+1e-5)*ca; vec3 lc = vec3(textureGrad(uCard, uvC+er, du, dv).r, textureGrad(uCard, uvC, du, dv).g, textureGrad(uCard, uvC-er, du, dv).b); vec2 ins = step(abs(uvC-.5), vec2(.5)); lc = mix(vec3(.07,.032,.016), lc, ins.x*ins.y); diffuseColor.rgb = lc*mix(1.05,.45,smoothstep(.86,1.,rr)); vec2 ed = smoothstep(vec2(.5), vec2(.485), abs(uvC-.5)); diffuseColor.a = mix(.10 + .35*smoothstep(.8,1.,rr), 1., ed.x*ed.y);`,
  });
  const lens = mesh(new CylinderGeometry(R, R, 0.01, 72).translate(0, 0.012, 0), m, false, false);
  G.add(lens);
  const inv = u.uInv.value;
  return {
    group: G,
    set(cardObj, w, h, mag) {
      cardObj.updateMatrixWorld(true);
      inv.copy(cardObj.matrixWorld).invert();
      G.updateMatrixWorld(true);
      u.uC.value.set(0, 0.012, 0).applyMatrix4(G.matrixWorld);
      u.uCardS.value.set(w, h);
      u.uMag.value = mag;
    },
  };
}
// reading slope on top of the cabinet: a walnut board on a wedge, with a brass ledge
export const SLOPE = { x: 4.0, z: -2.5, tilt: -0.42 };
export function slope(cab) {
  const G = new Group(),
    board = grain(box(3.3, 2.0, 0.09, 0.02, 1), 'x', [0.42, 0.13, 0.9, 0.55]);
  G.add(mesh(board, cab.wood));
  G.add(
    mesh(
      merge([
        box(3.3, 0.05, 0.24, 0.015, 1).translate(0, -0.985, 0.12),
        box(3.3, 0.09, 0.03, 0.01, 1).translate(0, -0.955, 0.235),
      ]),
      cab.metal,
    ),
  );
  G.rotation.x = SLOPE.tilt;
  const H = 1.0 * Math.cos(SLOPE.tilt) + 0.035;
  G.position.set(SLOPE.x, TOP + H, SLOPE.z);
  const O = new Group();
  O.add(G);
  for (const s of [-1, 1]) {
    const w = new Shape();
    w.moveTo(0.3, 0);
    w.lineTo(-0.95, 0);
    w.lineTo(-0.46, 1.62);
    w.lineTo(-0.36, 1.62);
    w.closePath();
    const g = new ExtrudeGeometry(w, { depth: 0.08, bevelEnabled: false }).rotateY(-Math.PI / 2);
    O.add(mesh(grain(g, 'y', [0.2, 0.5, 0.2, 0.4]), cab.wood));
    O.children.at(-1).position.set(SLOPE.x + s * 1.2 + 0.04, TOP, SLOPE.z + 0.02);
  }
  return { group: O, board: G };
}
