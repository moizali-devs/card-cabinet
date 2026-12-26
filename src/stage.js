// Renderer, studio light, window sun, and the darkroom pass (focus, tone, grain).
import {
  BackSide,
  BoxGeometry,
  Color,
  DepthTexture,
  DirectionalLight,
  HalfFloatType,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  NoToneMapping,
  OrthographicCamera,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  UnsignedIntType,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { U } from './shade.js';
const FULL = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export function stage(canvas) {
  const r = new WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
    depth: false,
    stencil: false,
  });
  r.toneMapping = NoToneMapping;
  r.shadowMap.enabled = true;
  r.shadowMap.type = PCFShadowMap;
  r.info.autoReset = false;
  const scene = new Scene(),
    camera = new PerspectiveCamera(30, 1, 0.6, 160);
  // the studio, seen only in reflections: a paned window left, a long softbox right, a dark floor and a black flag for edge definition
  {
    const e = new Scene(),
      add = (w, h, x, y, z, k, c = '#ffffff') => {
        const m = new Mesh(
          new PlaneGeometry(w, h),
          new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k), side: 2 }),
        );
        m.position.set(x, y, z);
        m.lookAt(0, 0, 0);
        e.add(m);
        return m;
      };
    const shell = new Mesh(
      new BoxGeometry(24, 16, 24),
      [
        [0.5, 0.52, 0.54],
        [0.66, 0.68, 0.7],
        [1.0, 1.02, 1.04],
        [0.3, 0.26, 0.23],
        [0.2, 0.205, 0.215],
        [0.4, 0.41, 0.42],
      ].map((c) => new MeshBasicMaterial({ color: new Color().setRGB(...c), side: BackSide })),
    );
    e.add(shell);
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) add(1.75, 1.9, -7.6 + i * 1.5, 1.4 + j * 2.05, 6.6 + i * 1.35, 10, '#fff3df'); // paned window
    add(16, 3.2, 1, 6.6, 9, 2.6, '#f4f8ff');
    add(1.0, 12, 9.8, 2, 5.5, 6, '#eaf2ff');
    add(24, 1.6, 0, -1.4, 11.6, 0.03);
    add(24, 3, 0, -4.6, 11, 0.75, '#ffe9d2'); // overhead bank, right strip, dark horizon, floor bounce
    const g = new PMREMGenerator(r);
    scene.environment = g.fromScene(e, 0.012, 0.1, 60).texture;
    g.dispose();
  }
  const sun = new DirectionalLight('#fff0dc', 4.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.018;
  scene.add(sun, sun.target);
  const dir = new Vector3(-0.62, 0.6, 0.74).normalize(),
    up = new Vector3(0, 1, 0),
    sx = new Vector3().crossVectors(up, dir).normalize(),
    sy = new Vector3().crossVectors(dir, sx).normalize();
  U.uCkX.value.copy(sx).multiplyScalar(1 / 15);
  U.uCkY.value.copy(sy).multiplyScalar(1 / 15);
  const c = new Vector3();
  let half = 0;
  const light = (x, y, z, h) => {
    // snapped to whole texels so shadow edges do not crawl
    const t = (2 * h) / sun.shadow.mapSize.x;
    c.set(x, y, z);
    const a = Math.round(c.dot(sx) / t) * t,
      b = Math.round(c.dot(sy) / t) * t,
      d = c.dot(dir);
    c.copy(sx).multiplyScalar(a).addScaledVector(sy, b).addScaledVector(dir, d);
    sun.target.position.copy(c);
    sun.position.copy(c).addScaledVector(dir, 40);
    sun.target.updateMatrixWorld();
    sun.shadow.radius = Math.min(7, 0.075 / t);
    if (Math.abs(h - half) > 1e-4) {
      const k = sun.shadow.camera;
      k.left = k.bottom = -h;
      k.right = k.top = h;
      k.near = 2;
      k.far = 40 + h + 14;
      k.updateProjectionMatrix();
      half = h;
    }
  };
  // --- darkroom
  const rt = new WebGLRenderTarget(4, 4, {
      type: HalfFloatType,
      samples: 4,
      depthTexture: new DepthTexture(4, 4, UnsignedIntType),
    }),
    blur = new WebGLRenderTarget(2, 2, { type: HalfFloatType, depthBuffer: false, minFilter: LinearFilter });
  const com = {
    tC: { value: rt.texture },
    tD: { value: rt.depthTexture },
    tB: { value: blur.texture },
    uPx: { value: new Vector2() },
    uNF: { value: new Vector2(0.6, 160) },
    uFocus: { value: 12 },
    uAp: { value: 0 },
    uR: { value: 6 },
    uExp: { value: 1 },
    uAsp: { value: 1 },
  };
  const COC =
      'float dep(vec2 q){ float z = texture2D(tD, q).x; return uNF.x*uNF.y/(uNF.y - z*(uNF.y-uNF.x)); } float coc(vec2 q){ float z = dep(q), d = (z-uFocus)/z; return clamp((d-.04)*3.4*uAp, 0., 1.); }',
    DEC =
      'varying vec2 v; uniform sampler2D tC, tD, tB; uniform vec2 uPx, uNF; uniform float uFocus, uAp, uR, uExp, uAsp;';
  const quad = (f) =>
    new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        uniforms: com,
        vertexShader: FULL,
        fragmentShader: DEC + f,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      }),
    );
  const qB = quad(
    COC +
      `void main(){ float me = coc(v); vec3 sum = texture2D(tC, v).rgb; float w = 1.; float rad = uR; for (int i=0;i<20;i++){ float a = float(i)*2.39996, k = sqrt((float(i)+.5)/20.); vec2 q = v + vec2(cos(a),sin(a))*k*rad*uPx; float c = min(coc(q), 1.); float ww = smoothstep(k-.25, k+.05, c); ww = max(ww, .0)*step(.001,c); sum += min(texture2D(tC,q).rgb, vec3(3.))*ww; w += ww; } gl_FragColor = vec4(sum/w, me); }`,
  );
  const qC = quad(
    COC +
      `
    vec3 film(vec3 x){ // gentle shoulder, honest mids: exposure, then a filmic curve on a luminance-preserving mix
      x *= uExp; vec3 a = (x*(2.51*x*.62+.03))/(x*(2.43*x*.62+.59)+.14); float l = dot(x, vec3(.2126,.7152,.0722)), m = (l*(2.51*l*.62+.03))/(l*(2.43*l*.62+.59)+.14); vec3 b = x*(m/max(l,1e-4)); return mix(a, min(b, vec3(1.)), .35); }
    void main(){ vec3 c = texture2D(tC, v).rgb; if (uAp > .01) { float k = (coc(v)*2. + coc(v+vec2(uPx.x,0.)) + coc(v-vec2(uPx.x,0.)) + coc(v+vec2(0.,uPx.y)) + coc(v-vec2(0.,uPx.y)))/6.; vec4 b = texture2D(tB, v); c = mix(c, b.rgb, smoothstep(.03, .45, k)); }
      vec2 q = (v-.5)*vec2(min(uAsp,1.25),1.); c *= 1. - .30*smoothstep(.25, .95, length(q)*1.25); c = film(c); c = mix(c, c*c*(3.-2.*c), .28); float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898,78.233)))*43758.5453) - .5; gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb += n*.016; }`,
  );
  const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1),
    sB = new Scene(),
    sC = new Scene();
  qB.frustumCulled = qC.frustumCulled = false;
  sB.add(qB);
  sC.add(qC);
  r.outputColorSpace = SRGBColorSpace;
  return {
    r,
    scene,
    camera,
    sun,
    light,
    post: com,
    dir,
    size(w, h, d) {
      r.setPixelRatio(d);
      r.setSize(w, h, false);
      const W = Math.floor(w * d),
        H = Math.floor(h * d);
      rt.setSize(W, H);
      blur.setSize(Math.ceil(W / 2), Math.ceil(H / 2));
      com.uPx.value.set(1 / W, 1 / H);
      com.uR.value = H * 0.011;
      com.uAsp.value = w / h;
      camera.aspect = w / h;
    },
    render() {
      r.info.reset();
      r.setRenderTarget(rt);
      r.render(scene, camera);
      if (com.uAp.value > 0.01) {
        r.setRenderTarget(blur);
        r.render(sB, flat);
      }
      r.setRenderTarget(null);
      r.render(sC, flat);
    },
  };
}
