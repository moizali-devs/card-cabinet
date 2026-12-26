// Every moving card: the loose ones, the shown ones and the red one. Poses are functions of s.
import {
  DynamicDrawUsage,
  Euler,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from 'three';
import { CARD, CELL, COLS, PY, STEP, X, Y } from './spec.js';
import { card } from './geo.js';
import { lit } from './shade.js';
import { FLIGHTS, OPEN, SHOW, clock, hop, netT, shown, stamp } from './timeline.js';
import { clamp, ease, lerp, soft } from './util.js';
const V = (x, y, z) => new Vector3(x, y, z),
  E = new Euler(),
  Q = (x, y, z, o = new Quaternion()) => o.setFromEuler(E.set(x, y, z, 'YXZ')),
  LEAN = -0.13;
export function actors(P, board) {
  const G = new Group(),
    paper = (map, key, rough = 0.86) =>
      lit(new MeshStandardMaterial({ map, roughness: rough, envMapIntensity: 0.9 }), { key }),
    mk = (g, m) => {
      const o = new Mesh(g, m);
      o.castShadow = o.receiveShadow = true;
      G.add(o);
      return o;
    };
  const geo = card(CARD.w, CARD.h, CARD.t),
    cards = {
      platform: mk(geo, paper(P.platform, 'c')),
      outage: mk(geo, paper(P.outage, 'c')),
      safety: mk(geo, paper(P.safety, 'c')),
    },
    red = mk(geo, paper(P.red, 'c'));
  const LW = 2.9,
    LH = 1.74,
    lens = mk(card(LW, LH, 0.014, 0.1, -0.38), paper(P.lens, 'c'));
  board.updateMatrixWorld(true);
  board.add(lens);
  lens.position.set(-0.06, -0.075, 0.066);
  lens.rotation.z = 0.012;
  // stamps on the safety-net card
  const st = [0, 1, 2].map((i) => {
    const m = new MeshStandardMaterial({
        map: i === 2 ? P.filed : P.cross,
        transparent: true,
        roughness: 0.9,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
      o = new Mesh(new PlaneGeometry(i === 2 ? 0.34 : 0.1, i === 2 ? 0.17 : 0.1), m);
    o.receiveShadow = true;
    o.position.set(i === 2 ? 1.14 - 0.725 + 0.14 : 0.35, 0.435 - 0.4076 - i * 0.0981, CARD.t / 2 + 0.002);
    o.rotation.z = [0.08, -0.12, 0.03][i];
    cards.safety.add(o);
    return o;
  });
  // loose cards
  const MAX = 48,
    sg = geo.clone(),
    loose = new InstancedMesh(
      sg,
      lit(new MeshStandardMaterial({ map: P.small, roughness: 0.88 }), {
        key: 'small',
        vhead: 'attribute float aV;',
        vert: 'vMapUv = uv*.5 + vec2(mod(aV,2.)*.5, aV < 2. ? .5 : 0.);',
      }),
      MAX,
    ),
    av = new Float32Array(MAX);
  sg.setAttribute('aV', new InstancedBufferAttribute(av, 1));
  loose.instanceMatrix.setUsage(DynamicDrawUsage);
  loose.frustumCulled = false;
  loose.castShadow = loose.receiveShadow = true;
  G.add(loose);
  const o = { x: 0, y: 0, z: 0, w: 0 },
    M = new Matrix4(),
    one = V(1, 1, 1),
    p0 = V(0, 0, 0),
    q0 = new Quaternion(),
    A = { p: V(0, 0, 0), q: new Quaternion() },
    B = { p: V(0, 0, 0), q: new Quaternion() },
    tmp = V(0, 0, 0);
  let open, cam, lay;
  const cellOpen = ([c, r]) => open[r * COLS + c];
  const inDrawer = (cell, up, back, t) => {
    t.p.set(X(cell[0]), Y(cell[1]) - 0.06 + up, cellOpen(cell) - back);
    Q(LEAN, 0, 0, t.q);
    return t;
  };
  // a pose on the camera's picture plane, so a shown card is framed the same on every screen
  const onScreen = ([x, y, w, ry, rx, rz], t) => {
    const th = Math.tan((cam.fov * Math.PI) / 360),
      fit = lay === 'tall' ? Math.min(1, 0.52 / cam.aspect) : 1,
      d = CARD.w / (w * fit * 2 * th * cam.aspect);
    t.p.set(x * th * cam.aspect * d, y * th * d, -d).applyMatrix4(cam.matrixWorld);
    t.q.copy(cam.quaternion).multiply(Q(rx, ry, rz, q0));
    return t;
  };
  const move = (obj, a, b, t, rise = 1.05) => {
    const u = soft(0, 0.42, t),
      v = ease(0.2, 1, t);
    tmp.copy(a.p);
    tmp.y += rise * u;
    obj.position.lerpVectors(tmp, b.p, v);
    obj.quaternion.slerpQuaternions(a.q, b.q, ease(0.15, 0.95, t));
  };
  const fly = (obj, a, b, ax, bx, t, ya, yb, z, turn = 1) => {
    hop(ax, ya, bx, yb, t, z, o);
    obj.position.set(o.x, o.y, o.z);
    obj.quaternion.copy(Q(LEAN * (1 - 0.7 * o.w), 0.32 * o.w * turn, -0.09 * o.w * turn, q0));
  };

  // --- the red card, one continuous life
  const NX = X(CELL.net[0]),
    NY = Y(CELL.net[1]),
    TRAY = Y(CELL.net[1] + 1) - PY / 2 + 0.115,
    TZ = 2.57 - 1.32 + 0.6 - 0.0;
  const hover = (t) => {
      t.p.set(X(CELL.jam[0]) + (lay === 'tall' ? 1.75 : -1.72), Y(CELL.jam[1]) + 1.32, 2.6);
      Q(-0.1, -0.12, 0.1, t.q);
      return t;
    },
    topNet = (t) => {
      t.p.set(NX, NY + 1.0, 1.75);
      Q(-0.04, 0.05, 0, t.q);
      return t;
    },
    tray = (t) => {
      t.p.set(NX, TRAY, TZ);
      Q(-Math.PI / 2, 0, 0.04, t.q);
      return t;
    },
    under = (t) => {
      t.p.set(1.22, 0.52, 0.052).applyMatrix4(board.matrixWorld);
      t.q.copy(board.quaternion).multiply(Q(0, 0, -0.13, q0));
      return t;
    },
    slot = (t) => {
      t.p.set(X(3), Y(0) + 0.12, open[3] - 0.4 - 61 * STEP);
      Q(-0.1, 0, 0, t.q);
      return t;
    };
  const R = red;
  const put = (t) => {
      R.position.copy(t.p);
      R.quaternion.copy(t.q);
    },
    mix = (a, b, t, bow = 0, bz = 0) => {
      R.position.lerpVectors(a.p, b.p, t);
      R.position.y += bow * Math.sin(Math.PI * t);
      R.position.z += bz * Math.sin(Math.PI * t);
      R.quaternion.slerpQuaternions(a.q, b.q, t);
    };
  function redPose(s) {
    const UP = 0.44,
      z = OPEN - 0.55;
    let h = CELL.hero,
      a = CELL.hop1,
      b = CELL.hop2;
    if (s < 1.0)
      return put(
        Object.assign(inDrawer(h, UP + 0.12 - 0.12 * soft(0.5, 1, s), 0.55, A), { q: Q(-0.15, 0, 0.055, A.q) }),
      );
    if (s < 1.75)
      return fly(R, h, a, X(h[0]), X(a[0]), (s - 1.0) / 0.75, Y(h[1]) - 0.06 + UP, Y(a[1]) - 0.06 + UP, z, -1);
    if (s < 2.35) return put(inDrawer(a, UP, 0.55, A));
    if (s < 3.1)
      return fly(R, a, b, X(a[0]), X(b[0]), (s - 2.35) / 0.75, Y(a[1]) - 0.06 + UP, Y(b[1]) - 0.06 + UP, z, -1);
    if (s < 3.55) return put(inDrawer(b, UP, 0.55, A));
    if (s < 4.6) {
      inDrawer(b, UP, 0.55, A);
      slot(B);
      const t = (s - 3.55) / 1.05;
      return mix(A, B, ease(0.0, 1, t), 1.9);
    }
    if (s < 6.62) return put(slot(A));
    if (s < 7.02) {
      slot(A);
      hover(B);
      const t = (s - 6.62) / 0.4;
      return mix(A, B, ease(0, 1, t), 0.9, 0.5);
    }
    if (s < 8.6) return put(hover(A));
    if (s < 9.15) {
      hover(A);
      topNet(B);
      return mix(A, B, ease(0, 1, (s - 8.6) / 0.55), 0.1, 0.9);
    }
    if (s < 10.98) {
      const n = netT(s);
      for (const k of [0, 0.31]) {
        if (n >= k + 0.31) continue;
        const m = n - k; // knock, slip, land, lift
        if (m < 0.075) {
          topNet(A);
          B.p.set(NX, NY + 0.12, 0.42);
          Q(-0.02, 0, 0, B.q);
          return mix(A, B, ease(0, 0.07, m));
        }
        B.p.set(NX, NY + 0.12, 0.42);
        Q(-0.02, 0, 0, B.q);
        if (m < 0.09) return put(B);
        if (m < 0.155) {
          const t = (m - 0.09) / 0.065,
            g = t * t;
          tray(A);
          R.position.set(NX, lerp(B.p.y, A.p.y, g), lerp(B.p.z, A.p.z, soft(0, 1, t)));
          Q(lerp(-0.02, -Math.PI / 2, soft(0.1, 1, t)), 0, 0.04 * t + 0.16 * Math.sin(Math.PI * t), R.quaternion);
          return;
        }
        if (m < 0.205) {
          tray(A);
          const t = (m - 0.155) / 0.05;
          A.p.y += 0.05 * Math.abs(Math.sin(t * Math.PI * 1.5)) * (1 - t);
          return put(A);
        }
        tray(A);
        topNet(B);
        return mix(A, B, ease(0.205, 0.31, m), 0.1, 0.5);
      }
      if (n < 0.7) return put(topNet(A));
      const u = ease(0.7, 0.87, n);
      topNet(A);
      A.p.z = lerp(1.75, 1.45, u);
      A.p.y = lerp(NY + 1.0, NY + 0.1, u);
      Q(lerp(-0.04, LEAN, u), 0.05 * (1 - u), 0, A.q);
      if (n > 0.9) A.p.z = Math.min(1.45, cellOpen(CELL.net) - 0.5);
      return put(A);
    }
    if (s < 11.12) return put(inDrawer(CELL.net, 0.1, 0.5, A));
    if (s < 11.72) {
      inDrawer(CELL.net, 0.1, 0.5, A);
      under(B);
      const t = (s - 11.12) / 0.6;
      R.position.lerpVectors(A.p, B.p, ease(0.12, 1, t));
      R.position.y += 1.9 * soft(0, 0.45, t) * (1 - ease(0.45, 1, t));
      R.position.z += 1.0 * Math.sin(Math.PI * t);
      R.quaternion.slerpQuaternions(A.q, B.q, ease(0.3, 1, t));
      return;
    }
    if (s < 12.62) return put(under(A));
    under(A);
    onScreen(SHOW[lay].red, B);
    const t = (s - 12.62) / 0.83;
    R.position.lerpVectors(A.p, B.p, ease(0.05, 1, t));
    R.position.y += 0.9 * Math.sin(Math.PI * clamp(t));
    R.quaternion.slerpQuaternions(A.q, B.q, ease(0, 0.95, t));
  }
  return {
    group: G,
    red,
    lens,
    lensSize: [LW, LH],
    cards,
    loose,
    set(s, _open, camera, layout, time) {
      open = _open;
      cam = camera;
      lay = layout;
      const t = clock(s);
      let n = 0;
      for (const f of FLIGHTS) {
        if (t <= f.t0 || t >= f.t1 || n >= MAX) continue;
        const u = (t - f.t0) / (f.t1 - f.t0),
          sg = f.k < 0.31 ? 1 : -1;
        hop(X(f.c0), Y(f.r0) - 0.06, X(f.c1), Y(f.r1) - 0.06, u, OPEN - 0.86, o);
        p0.set(o.x, o.y, o.z);
        Q(LEAN * (1 - 0.6 * o.w), 0.34 * o.w * sg, -0.12 * o.w * sg, q0);
        M.compose(p0, q0, one);
        loose.setMatrixAt(n, M);
        av[n++] = f.v;
      }
      loose.count = n;
      loose.instanceMatrix.needsUpdate = true;
      sg.attributes.aV.needsUpdate = true;
      for (const [k, [a, b, c, d]] of Object.entries(shown)) {
        const m = cards[k];
        m.visible = s > a && s < d;
        if (!m.visible) continue;
        const w = s < c ? clamp((s - a) / (b - a)) : 1 - clamp((s - c) / (d - c));
        inDrawer(CELL[k], 0, 0.86, A);
        onScreen(SHOW[lay][k], B);
        move(m, A, B, w);
        if (w === 1) m.position.y += Math.sin(time * 0.7) * 0.006;
      }
      const z = stamp(s);
      st.forEach((m, i) => {
        m.visible = z[i] > 0.01;
        m.material.opacity = z[i] * 0.92;
        const k = 1.35 - 0.35 * z[i];
        m.scale.set(k, k, 1);
      });
      redPose(s);
    },
  };
}
