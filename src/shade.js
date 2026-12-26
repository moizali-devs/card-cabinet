// One lighting patch shared by every material: window-pane sunlight, soft contact occlusion worked out
// from which drawers are open, and the wood itself.
import {
  Color,
  DataTexture,
  FloatType,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NearestFilter,
  RedFormat,
  RepeatWrapping,
  ShaderChunk,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
} from 'three';
import { BASE, COLS, HALF_W, PX, PY, ROWS, TOP, WALL_Z } from './spec.js';
export const openData = new Float32Array(COLS * ROWS),
  openTex = new DataTexture(openData, COLS, ROWS, RedFormat, FloatType);
openTex.magFilter = openTex.minFilter = NearestFilter;
export const U = {
  uOpen: { value: openTex },
  uCookie: { value: null },
  uCkX: { value: new Vector3() },
  uCkY: { value: new Vector3() },
  uCkO: { value: new Vector2() },
  uLeaf: { value: new Vector2() },
  uPane: { value: 1 },
  uWA: { value: null },
  uWB: { value: null },
  uPl: { value: null },
  uShelf: { value: 0 },
  uShelfAt: { value: new Vector2(99, 0) },
};
const f = (x) => Number(x).toFixed(4);
const HEAD = /* glsl */ `
varying vec3 vW; varying vec3 vO;
uniform sampler2D uOpen, uCookie, uWA, uWB, uPl; uniform vec3 uCkX, uCkY; uniform vec2 uCkO, uLeaf, uShelfAt; uniform float uPane, uShelf;
float windowLight(vec3 p){ vec2 q = vec2(dot(p,uCkX), dot(p,uCkY)) + uCkO; float pane = texture2D(uCookie, q).r, leaf = texture2D(uCookie, q*.83 + uLeaf).g; return mix(1., mix(.10, 1., pane) * (1. - .62*leaf), uPane); }
float boxDist(vec2 p, vec2 h){ vec2 d = max(abs(p)-h, 0.); return length(d); }
float roomAO(vec3 p, vec3 n){
  // the whole cabinet against wall and floor
  vec3 c = vec3(0., ${f((TOP + 0) / 2)}, ${f(-2.6)}), h = vec3(${f(HALF_W)}, ${f(TOP / 2)}, 2.6); float d = length(max(abs(p-c)-h, 0.)); float ao = 1. - .55*exp(-d*.75);
  return ao * (1. - .35*exp(-max(p.y,0.)*.8)*step(abs(n.y),.5)) * (1. - .35*exp(-(p.z-(${f(WALL_Z)}))*.8)*step(.5,n.y)); }
float cabinetAO(vec3 p, vec3 n){
  float ao = 1.; vec2 g = vec2(p.x/${f(PX)} + ${f((COLS - 1) / 2)}, (10.42 - p.y)/${f(PY)}), id = floor(g + .5);
  if (abs(p.x) < ${f(HALF_W)} && p.y < ${f(TOP - 0.1)} && p.y > ${f(BASE - 0.4)} && p.z > -.4) {
    for (int j=-1;j<=1;j++) for (int i=-1;i<=1;i++) { vec2 c = id + vec2(i,j); if (c.x<0.||c.y<0.||c.x>${f(COLS - 1)}||c.y>${f(ROWS - 1)}) continue;
      float o = texelFetch(uOpen, ivec2(c), 0).r - max(p.z,0.); if (o <= .02) continue;
      vec2 e = vec2((g.x-c.x)*${f(PX)}, (c.y-g.y)*${f(PY)}); float dd = boxDist(e, vec2(.80,.58)); if (dd < .01) continue; /* its own box */
      ao *= 1. - .62*(1.-exp(-o*1.5))*exp(-dd*2.3)*(e.y < 0. ? 1. : .6); }
    vec2 l = abs(vec2((g.x-id.x)*${f(PX)}, (g.y-id.y)*${f(PY)})); float gap = max(l.x-.835, l.y-.605);
    if (p.z < .05 && id.x > -.5 && id.x < 9.5 && id.y > -.5 && id.y < 6.5) ao *= mix(.38, 1., smoothstep(-.004, .03, abs(gap)));
    if (uShelf > .02) { vec2 e = p.xy - uShelfAt; float dd = boxDist(e, vec2(.85,.06)); ao *= 1. - .5*(1.-exp(-max(uShelf-p.z,0.)*1.5))*exp(-dd*2.6); }
  }
  ao *= 1. - .5*exp(-max(p.y,0.)*1.1);
  ao *= 1. - .30*exp(-max(${f(TOP - 0.12)}-p.y,0.)*5.)*step(p.y,${f(TOP - 0.1)})*step(p.z,.35); // under the top board's lip
  return ao; }
`;
const WOOD = /* glsl */ `
vec2 wg = vWuv / 5.6 + vSeed.xy; float wa = texture2D(uWA, wg).r, wb = texture2D(uWB, wg*vec2(.8,.62)+.37).r, wf = texture2D(uWA, wg*vec2(2.3,4.7)).r;
float wood = mix(wa, wb*.92+.02, smoothstep(.62,.72,vSeed.z)); wood = clamp(wood*.86 + (wf-.5)*.26 + .06, 0., 1.);
vec3 wc = mix(vec3(.020,.0082,.0040), vec3(.102,.046,.0215), smoothstep(.06,.52,wood)); wc = mix(wc, vec3(.225,.116,.058), smoothstep(.46,1.,wood)); wc *= .58 + .48*vSeed.w; wc = mix(wc, wc*vec3(1.13,.95,.80), fract(vSeed.z*7.3));
diffuseColor.rgb = wc;`;
export function lit(
  mat,
  { ao = 'none', wood = false, colour = '', rough = '', head = '', vhead = '', vert = '', key = '' } = {},
) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, mat.userData.uniforms);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vW; varying vec3 vO; ${wood ? 'attribute vec4 aSeed; attribute vec2 aWuv; varying vec4 vSeed; varying vec2 vWuv;' : ''}\n${vhead}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvO = position; ${wood ? 'vSeed = aSeed; vWuv = aWuv;' : ''}\n${vert}`,
      )
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvec4 cw = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\ncw = instanceMatrix * cw;\n#endif\nvW = (modelMatrix * cw).xyz;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\n${HEAD}${wood ? 'varying vec4 vSeed; varying vec2 vWuv;' : ''}\n${head}`,
      )
      .replace('#include <color_fragment>', `#include <color_fragment>\n${wood ? WOOD : ''}\n${colour}`)
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>\n${wood ? 'roughnessFactor = .60 - .22*wood;' : ''}\n${rough}`,
      )
      .replace('#include <lights_fragment_begin>', SHARED.begin)
      .replace(
        '#include <aomap_fragment>',
        ao === 'none'
          ? ''
          : `{ vec3 wn = inverseTransformDirection(normal, viewMatrix); float occ = ${ao}(vW, wn); reflectedLight.indirectDiffuse *= occ; reflectedLight.indirectSpecular *= occ; reflectedLight.directDiffuse *= mix(1., occ, .55); reflectedLight.directSpecular *= mix(1.,occ,.55);\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect *= occ;\n#endif\n}`,
      )
      .replace(
        '#include <opaque_fragment>',
        'outgoingLight = min(outgoingLight, vec3(6.));\n#include <opaque_fragment>',
      );
  };
  mat.customProgramCacheKey = () => ao + wood + colour + rough + head + vert + key;
  return mat;
}
const SHARED = {
  begin: ShaderChunk.lights_fragment_begin.replace(
    'getDirectionalLightInfo( directionalLight, directLight );',
    'getDirectionalLightInfo( directionalLight, directLight );\n\t\tdirectLight.color *= windowLight(vW);',
  ),
};
if (!SHARED.begin.includes('windowLight')) throw new Error('light chunk changed');

export async function textures(aniso) {
  const L = new TextureLoader(),
    get = (n, srgb) =>
      L.loadAsync(`${import.meta.env.BASE_URL}tex/${n}.webp`).then((t) => {
        t.wrapS = t.wrapT = RepeatWrapping;
        t.anisotropy = aniso;
        if (srgb) t.colorSpace = SRGBColorSpace;
        return t;
      });
  const [a, b, maple, plaster, win] = await Promise.all([
    get('walnut_veneer_02'),
    get('smoked_walnut_veneer'),
    get('maple', true),
    get('plaster'),
    get('window'),
  ]);
  U.uWA.value = a;
  U.uWB.value = b;
  U.uCookie.value = win;
  U.uPl.value = plaster;
  return { maple, plaster };
}
export const walnut = () =>
  lit(new MeshPhysicalMaterial({ roughness: 0.5, clearcoat: 0.42, clearcoatRoughness: 0.24, envMapIntensity: 0.85 }), {
    ao: 'cabinetAO',
    wood: true,
  });
const BRASS = `float bn = texture2D(uPl, vO.xy*.37+vO.z*.29+vW.xy*.021).r, bs = texture2D(uPl, vec2(vO.x*.35+vW.y*.013, vO.y*4.1+vO.z*4.1)).r; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33,.17,.065), .62*smoothstep(.42,.78,bn));`;
export const brass = (ao = 'cabinetAO') =>
  lit(new MeshStandardMaterial({ color: new Color().setRGB(0.76, 0.49, 0.215), metalness: 1, roughness: 0.19 }), {
    ao,
    colour: BRASS,
    rough: 'roughnessFactor += .26*bn*bn + .10*(bs-.5);',
    key: 'brass',
  });
