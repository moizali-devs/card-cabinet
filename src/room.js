// Pale plaster wall, floor, skirting, and the painted name.
import { Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';
import { box } from './geo.js';
import { lit } from './shade.js';
import { WALL_Z } from './spec.js';
export function room(tex, nameTex) {
  const wallM = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.93 });
  lit(wallM, {
    ao: 'roomAO',
    key: 'wall',
    colour:
      'float pl = texture2D(uPl, vW.xy*.031).r, pf = texture2D(uPl, vW.yx*.13).r, pg = texture2D(uPl, vW.xy*.61).r; diffuseColor.rgb = vec3(.745,.785,.790) * (.88 + .12*pl + .07*pf + .05*pg);',
  });
  const w = wallM.onBeforeCompile;
  wallM.onBeforeCompile = (s) => {
    w(s);
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      'vec2 pn = (texture2D(uPl, vW.xy*.13).gb - .5)*.20 + (texture2D(uPl, vW.yx*.47).gb-.5)*.16; normal = normalize(mat3(viewMatrix)*vec3(pn, 1.));',
    );
  };
  const wall = new Mesh(new PlaneGeometry(320, 90).translate(0, 43, WALL_Z), wallM);
  wall.receiveShadow = true;
  const floorM = new MeshStandardMaterial({ roughness: 0.55 });
  lit(floorM, {
    ao: 'roomAO',
    key: 'floor',
    colour:
      'vec2 fg2 = vW.xz*.05; float fl = texture2D(uPl, fg2).r, ff = texture2D(uPl, vW.zx*.17).r; vec2 tile = abs(fract(vec2(vW.x/9.+.5, vW.z/9.+.2))-.5); float joint = smoothstep(.4985,.4965,max(tile.x,tile.y)); diffuseColor.rgb = vec3(.62,.645,.645)*(.82+.24*fl+.1*ff)*mix(.62,1.,joint);',
    rough: 'roughnessFactor = .42 + .3*fl;',
  });
  const floor = new Mesh(new PlaneGeometry(320, 90).rotateX(-Math.PI / 2).translate(0, 0, 38), floorM);
  floor.receiveShadow = true;
  const skirt = new Mesh(
    box(320, 1.1, 0.14, 0.03, 1).translate(0, 0.55, WALL_Z + 0.07),
    lit(new MeshStandardMaterial({ color: '#dfe5e5', roughness: 0.6 }), { ao: 'roomAO', key: 'sk' }),
  );
  skirt.receiveShadow = true;
  // lettering painted on the wall: takes the same window light as the plaster
  const nm = new MeshStandardMaterial({ alphaMap: nameTex, transparent: true, roughness: 0.8, color: '#26211e' });
  lit(nm, {
    ao: 'roomAO',
    key: 'name',
    colour: 'float pw = texture2D(uPl, vW.xy*.21).r; diffuseColor.rgb *= .8+.5*pw;',
  });
  const name = new Mesh(new PlaneGeometry(1, 700 / 3072).translate(0.5, 0, 0), nm);
  name.receiveShadow = true;
  name.position.z = WALL_Z + 0.02;
  return { name, parts: [wall, floor, skirt, name] };
}
