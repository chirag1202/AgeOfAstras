import { stageFlight } from "./warmup";
import * as T from "three";
import { seaEdge } from "./bay";
import { indexSurfaces, deck } from "./surfaces";

export const landingPoint = new T.Vector3(seaEdge(210) - 6, 0.39, 210);
export const pickup = landingPoint.clone().add(new T.Vector3(2, 1.14, -1.45));
export const dropOff = new T.Vector3(8.43, 0.23, 183.2);
export const crest = new T.Vector3(-13, 10, 196);
export const approach = new T.Vector3(-37, 15, 154);

export function bayRescue(scene: T.Scene) {
  const pier = new T.Group();
  scene.add(pier);
  pier.position.copy(landingPoint);
  function block(
    parent: T.Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
  ) {
    const m = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshStandardMaterial({ color: c }),
    );
    parent.add(m);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    return m;
  }
  block(pier, 0, -0.25, 0, 5, 0.46, 7, 0x75645d);
  for (let i = -7; i <= 7; i++)
    block(
      pier,
      0,
      -0.025,
      i * 0.46,
      5,
      0.05,
      0.444,
      i % 2 ? 0xa78265 : 0xbe9673,
    );
  for (const x of [-2.15, 2.15])
    for (const z of [-3, 3]) {
      block(pier, x, -1, z, 0.36, 2.91, 0.36, 0x364144);
      block(pier, x, 0.49, z, 0.39, 0.12, 0.39, 0xffae46);
    }
  for (const s of [-1, 1]) {
    block(pier, 0, 0.62, 3 * s, 4.43, 0.094, 0.097, 0xffae46);
    block(pier, 0, 0.31, 3 * s, 4.43, 0.044, 0.044, 0xd3c7ad);
  }
  for (let i = 0; i < 9; i++)
    block(
      pier,
      2.78 + i * 0.47,
      -0.04 + i * 0.052,
      0,
      0.48,
      0.15,
      2.26,
      0xbca997,
    );
  indexSurfaces(pier.children);
  const water = new T.Mesh(
    new T.PlaneGeometry(21, 18, 56, 44).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms: { t: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `uniform float t;varying float peak;varying vec2 p;
 void main(){p=position.xz;float a=sin(p.x*1.18+p.y*.23-t*2.48+.36*sin(p.y*1.82+t));
 peak=pow(.5+.5*a,3.);vec3 v=position;
 v.y=-1.33+peak*(1.09+.57*sin(t*1.21))+.105*sin(p.y*3.+p.x*2.+t*3.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);}`,
      fragmentShader: `uniform float t;varying float peak;varying vec2 p;
 void main(){float n=sin(p.x*12.+sin(p.y*5.+t)*3.)*sin(p.y*13.-t*3.);
 vec3 color=mix(vec3(.035,.205,.27),vec3(.95,.92,.8),smoothstep(.61,.96,peak+.14*n));
 float edge=1.-smoothstep(.55,1.,length(p/vec2(10.,9.)));
 gl_FragColor=vec4(color,edge*.91);}`,
    }),
  );
  water.frustumCulled = false;
  pier.add(water);
  stageFlight(water);
  const drops = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshBasicMaterial({
      color: 0xffedce,
      transparent: true,
      opacity: 0.69,
    }),
    104,
  );
  drops.frustumCulled = false;
  pier.add(drops);
  const pose = new T.Object3D();
  const ferry = new T.Group();
  ferry.name = "Back Bay ferry";
  scene.add(ferry);
  block(ferry, 0, -0.91, 0, 6.4, 2.51, 17, 0x25465b);
  block(ferry, 0, 0.34, 0, 6.47, 0.26, 17.2, 0xffead0);
  block(ferry, 0, 1.65, 1, 5.3, 2.4, 9, 0xd6d9d6);
  block(ferry, 0, 2, 1, 5.4, 1.18, 9.1, 0x233f51);
  block(ferry, 0, 2.92, 1, 5.92, 0.21, 10, 0xe39838);
  for (const s of [-1, 1]) {
    for (let j = -7; j <= 7; j++)
      block(ferry, s * 3.14, 0.88, j, 0.078, 0.85, 0.08, 0xe0d5c2);
    block(ferry, s * 3.14, 1.32, 0, 0.084, 0.083, 14.3, 0xffc26d);
    for (let j = -3; j <= 5; j++)
      block(ferry, s * 2.72, 2, j, 0.08, 1.3, 0.088, 0xf4f1d6);
  }
  return (t: number, active: boolean) => {
    ferry.position.set(
      -51 + 6 * Math.cos(t * 0.075),
      0.13 * Math.sin(t * 1.61),
      149 + 42 * Math.sin(t * 0.075),
    );
    const { x, y, z } = ferry.position;
    deck(951, x, y + 0.47, z, 6.47, 17.2);
    deck(952, x, y + 3.025, z + 1, 5.92, 10);
    water.visible = drops.visible = active;
    if (!active) return;
    water.material.uniforms.t.value = t;
    for (let i = 0; i < drops.count; i++) {
      const f = (t * 0.77 + i * 0.618) % 1;
      pose.position.set(
        -3.36 + f * (1.9 + Math.sin(i * 23)),
        0.05 + 4 * f * (1 - f) * (1.52 + 0.88 * Math.cos(i * 3)) - 0.68,
        Math.sin(21 * i) * 4.8,
      );
      pose.scale.setScalar(0.02 + 0.035 * Math.abs(Math.sin(i)));
      pose.scale.y *= 1.9;
      pose.updateMatrix();
      drops.setMatrixAt(i, pose.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  };
}
