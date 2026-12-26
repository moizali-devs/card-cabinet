import './style.css';
import { Euler, Quaternion, Vector3 } from 'three';
import { stage } from './stage.js';
import { U, openData, openTex, textures } from './shade.js';
import { prints } from './print.js';
import { cabinet } from './cabinet.js';
import { room } from './room.js';
import { bundleProp, longDrawer, readingGlass, SLOPE, slope, trayProp } from './props.js';
import { actors } from './actors.js';
import { captions } from './captions.js';
import { scroller } from './scroll.js';
import { CAM, CAPTIONS, SUNBOX, T, bundle, cloud, drawers, fill, shelf } from './timeline.js';
import { CELL, TOP, X, Y, PY, WALL_Z } from './spec.js';
import { ease, lerp, soft } from './util.js';
const q = new URLSearchParams(location.search),
  root = document.documentElement;
// ?still and ?nogl show the still page, ?blank hides the painted name, ?full keeps full resolution on slow cards
const canGL = () => {
  try {
    const g = document.createElement('canvas').getContext('webgl2');
    return !!g && !!g.getExtension('EXT_color_buffer_float');
  } catch {
    return false;
  }
};
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || q.has('still') || q.has('nogl') || !canGL();
// the plain page underneath: every section with its photograph
function showStill(ready) {
  root.classList.remove('live');
  root.classList.add('still');
  document.getElementById('veil')?.remove();
  for (const el of document.querySelectorAll('.beat')) el.removeAttribute('style');
  root.dataset.ready = ready;
}
async function live() {
  root.classList.add('live');
  history.scrollRestoration = 'manual';
  const veil = document.getElementById('veil'),
    el = document.getElementById('stage');
  let raf = 0,
    lost = false;
  // the graphics context can vanish mid-visit: carry on as the still page, at the section on screen
  el.addEventListener('webglcontextlost', () => {
    const s = (scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)) * T;
    const beat = Object.keys(CAPTIONS).findLast((k) => CAPTIONS[k][0] <= s);
    lost = true;
    cancelAnimationFrame(raf);
    showStill('lost');
    document.querySelector(`[data-beat=${beat}]`).scrollIntoView();
  });
  const S = stage(el),
    { r, scene, camera } = S,
    aniso = Math.min(8, r.capabilities.getMaxAnisotropy());
  const [tex] = await Promise.all([
    textures(aniso),
    ...[
      "400 60px 'Courier Prime'",
      "700 60px 'Courier Prime'",
      "500 60px 'Besley Variable'",
      "400 18px 'Libre Franklin Variable'",
    ].map((f) => document.fonts.load(f, 'Moiz 1')),
  ]);
  const P = prints(aniso),
    cab = cabinet(tex, P.labels),
    rm = room(tex, P.name),
    long = longDrawer(cab, P),
    bun = bundleProp(P),
    tray = trayProp(cab),
    glass = readingGlass(P, cab),
    slo = slope(cab),
    act = actors(P, slo.board);
  scene.add(cab.group, ...rm.parts, long.group, bun, tray, slo.group, glass.group, act.group);
  const tmp = new Vector3(),
    qa = new Quaternion(),
    qb = new Quaternion(),
    ea = new Euler();
  const sc = scroller(0.16),
    cap = captions(),
    look = new Vector3(),
    v = new Vector3(),
    open = openData,
    ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  let lay = 'wide',
    time = 0,
    dpr = Math.min(devicePixelRatio, 1.75);
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      ptr.x = (e.clientX / innerWidth) * 2 - 1;
      ptr.y = (e.clientY / innerHeight) * 2 - 1;
    },
    { passive: true },
  );
  function pose(p) {
    const s = p * T,
      k = CAM[lay](s),
      D = lay === 'wide' ? 1.6 : 390 / 844,
      asp = camera.aspect;
    camera.position.set(k[0], k[1], k[2]);
    look.set(k[3], k[4], k[5]);
    let t = Math.tan((k[6] * Math.PI) / 360);
    t *= asp < D ? D / asp : (D / asp) ** 0.35;
    camera.fov = (Math.atan(t) * 360) / Math.PI;
    camera.updateProjectionMatrix();
    const focus = camera.position.distanceTo(look),
      ap = k[7];
    camera.lookAt(look);
    camera.translateX(ptr.sx * focus * 0.016);
    camera.translateY(-ptr.sy * focus * 0.009);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    drawers(s, open);
    openTex.needsUpdate = true;
    const lo = open[CELL.long[0]];
    cab.set(open);
    cab.im.array.fill(0, CELL.long[0] * 16, CELL.long[0] * 16 + 15);
    long.set(lo, fill(s));
    slo.group.position.x = lay === 'wide' ? 0 : -2.2;
    slo.group.updateMatrixWorld(true);
    const b = bundle(s);
    bun.visible = b.on;
    if (b.on) {
      bun.position.set(
        X(CELL.jam[0]),
        Y(CELL.jam[1]) + 0.44 + b.lift * 4.6,
        open[CELL.jam[1] * 10 + CELL.jam[0]] - 0.8 + b.lift * 0.8,
      );
      bun.rotation.set(-0.05 + b.lift * 0.05, b.lift * 0.35, 0.025);
    }
    const sh = shelf(s);
    tray.visible = sh > 0.001;
    tray.position.z = sh;
    U.uShelf.value = sh;
    U.uShelfAt.value.set(X(CELL.net[0]), Y(CELL.net[1] + 1) - PY / 2);
    // the glass rests beside the card, then travels along the line that holds the answer
    const g = ease(11.45, 11.95, s),
      g2 = ease(12.0, 12.5, s),
      gl = glass.group;
    act.lens.updateMatrixWorld();
    v.set(lerp(-0.62, 0.684, g2), 0.137, 0).applyMatrix4(act.lens.matrixWorld);
    v.addScaledVector(tmp.copy(camera.position).sub(v).normalize(), 0.48);
    const rest = tmp.set(slo.group.position.x + SLOPE.x - 2.9, TOP + 0.075, -1.6);
    gl.position.lerpVectors(rest, v, g);
    gl.position.y += 0.9 * Math.sin(Math.PI * g);
    gl.quaternion.setFromEuler(ea.set(0, 0.5, 0));
    act.lens
      .getWorldQuaternion(qa)
      .multiply(qb.setFromEuler(ea.set(Math.PI / 2, 0, 0, 'XYZ')))
      .multiply(qb.setFromEuler(ea.set(0, -0.78, 0, 'XYZ')));
    gl.quaternion.slerp(qa, g);
    act.set(s, open, camera, lay, time);
    glass.set(act.lens, act.lensSize[0], act.lensSize[1], 1.5);
    rm.name.visible = s < 1.5 && !q.has('blank');
    rm.name.material.opacity = 1 - soft(0.75, 1.35, s);
    const n = lay === 'wide' ? [-7.3, 15.05, 15.9] : [-1.12, 14.55, 6.15];
    rm.name.position.set(n[0], n[1], WALL_Z + 0.02);
    rm.name.scale.set(n[2], n[2], 1);
    const cl = cloud(s),
      idle = Math.sin(time * 0.11) * 0.012;
    S.sun.intensity = lerp(5.4, 0.0, cl);
    scene.environmentIntensity = lerp(0.72, 0.52, cl);
    S.post.uExp.value = lerp(1.18, 1.08, cl);
    U.uCkO.value.set(0.13 + s * 0.012 + idle, 0.2 + s * 0.004);
    U.uLeaf.value.set(0.1 + Math.sin(time * 0.35) * 0.006 + s * 0.02, 0.05 + Math.sin(time * 0.27 + 1) * 0.005);
    const sb = SUNBOX(s);
    S.light(sb[0], sb[1], sb[2], sb[3]);
    const red = act.red.position.distanceTo(camera.position);
    S.post.uFocus.value = lerp(focus, red, ease(12.75, 13.35, s));
    S.post.uAp.value = lay === 'wide' ? ap : ap * 0.8;
  }
  const draw = (p) => {
    pose(p);
    S.render();
  };
  const size = () => {
    lay = innerWidth / innerHeight > 1 ? 'wide' : 'tall';
    S.size(innerWidth, el.clientHeight, dpr);
    sc.measure();
  };
  size();
  const heroText = document.querySelector('[data-beat=hero]'),
    anchor = () => {
      const px = ptr.sx,
        py = ptr.sy;
      ptr.sx = ptr.sy = 0;
      pose(0);
      ptr.sx = px;
      ptr.sy = py;
      const n = rm.name;
      v.set(n.position.x, n.position.y - n.scale.x * 0.112, WALL_Z).project(camera);
      if (lay === 'tall') return void heroText.removeAttribute('style');
      heroText.style.left = `${(((v.x + 1) / 2) * innerWidth).toFixed(1)}px`;
      heroText.style.top = `${(((1 - v.y) / 2) * innerHeight).toFixed(1)}px`;
    };
  anchor();
  {
    // compile every program and touch every buffer and texture before the first scroll, then settle resolution once
    pose(0.5);
    scene.traverse((o) => {
      o.visible = true;
    });
    await r.compileAsync(scene, camera);
    for (const t of Object.values(P)) r.initTexture(t);
    for (const p of [0.5, 0.86, 0.36, 0]) {
      pose(p);
      scene.traverse((o) => {
        o.visible = true;
        if (o.isInstancedMesh && !o.count) o.count = 1;
      });
      S.render();
    }
    const gl = r.getContext(),
      px = new Uint8Array(4),
      ms = () => {
        const t = [];
        for (let i = 0; i < 5; i++) {
          const a = performance.now();
          draw(0.17 + i * 0.001);
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          t.push(performance.now() - a);
        }
        return t.sort((a, b) => a - b)[2];
      };
    ms();
    const cost = ms();
    root.dataset.cost = cost.toFixed(1);
    if (!q.has('full') && cost > 12) {
      dpr = Math.min(dpr, cost > 24 ? 1 : 1.3);
      if (cost > 24) {
        S.sun.shadow.mapSize.set(1024, 1024);
        S.sun.shadow.map?.dispose();
        S.sun.shadow.map = null;
      }
      size();
    }
  }
  const frames = [];
  let last = 0,
    forced = null;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const raw = now - last;
    last = now;
    const dt = Math.min(raw, 50) / 1000;
    if (frames.on) frames.push(raw);
    if (forced !== null) return;
    time += dt;
    const e = 1 - Math.exp(-dt * 4);
    ptr.sx += (ptr.x - ptr.sx) * e;
    ptr.sy += (ptr.y - ptr.sy) * e;
    const p = sc.step(dt);
    draw(p);
    cap(p * T);
  };
  const run = () => {
    cancelAnimationFrame(raf);
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || lost) cancelAnimationFrame(raf);
    else run();
  });
  let rt;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      if (lost) return;
      size();
      anchor();
    }, 100);
  });
  if (lost) return showStill('lost');
  run();
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (lost) return;
      veil.style.opacity = 0;
      setTimeout(() => veil.remove(), 900);
      root.dataset.ready = '1';
    }),
  );
  // test hook for the scripts in tools/: draw one exact progress with the clock frozen
  window.__proto = {
    at(p, t = 0) {
      forced = p;
      time = t;
      draw(p);
      cap(p * T);
    },
    free() {
      forced = null;
    },
    frames,
    get p() {
      return sc.p;
    },
    info: r.info,
  };
}
if (still) showStill('1');
else
  live().catch((e) => {
    console.error(e);
    showStill('failed');
  });
