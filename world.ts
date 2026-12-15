import { stageTexture } from "./warmup";
import { batchBoxes, splitBatch } from "./batches";
import { indexSurfaces, deck } from "./surfaces";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { seafront } from "./seafront";
import { expand, clock } from "./mumbai";
import { promenade } from "./promenade";
import { gridPower, updateWindows } from "./city";
import { buildAirport } from "./airport";
import { architecture, bridgeAngle, bridgeLength, deckPoint } from "./city";
import { cityLife } from "./life";
import * as T from "three";

export const scene = new T.Scene();
export const camera = new T.PerspectiveCamera(64, 1, 0.06, 1100);
const fog = new T.FogExp2(0xd19b95, 0.00227);
scene.fog = fog;
const ambient = new T.HemisphereLight(0xffefef, 0xb7a1cd, 1.65);
scene.add(ambient);
const sun = new T.DirectionalLight(0xffcf86, 2.3);
sun.position.set(-60, 44, -50);
sun.castShadow = true;
sun.shadow.mapSize.set(1536, 1536);
Object.assign(sun.shadow.camera, {
  left: -55,
  right: 55,
  top: 55,
  bottom: -55,
  near: 0.2,
  far: 200,
});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.normalBias = 0.035;
sun.shadow.bias = -0.00015;
scene.add(sun, sun.target);
const fill = new T.DirectionalLight(0xffdfbe, 1.12);
fill.position.set(20, 35, 60);
scene.add(fill);
let seed = 834;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
export const cube = new T.BoxGeometry();
const matte = new T.MeshStandardMaterial({ roughness: 0.82 });
export function box(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: number,
  lit = false,
) {
  const mesh = new T.Mesh(
    cube,
    lit
      ? new T.MeshBasicMaterial({ color: c })
      : new T.MeshStandardMaterial({ color: c }),
  );
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  parent.add(mesh);
  return mesh;
}
const blocks: T.InstancedMesh[] = [];
function batch(g: T.BufferGeometry, count: number, lit = false) {
  const mesh = new T.InstancedMesh(
    g,
    lit ? new T.MeshBasicMaterial() : matte,
    count,
  );
  mesh.count = 0;
  mesh.receiveShadow = !lit;
  mesh.castShadow = !lit;
  scene.add(mesh);
  blocks.push(mesh);
  return mesh;
}
const shapes = batch(cube, 45000),
  lights = batch(cube, 29000, true);
const windowCells = new T.Group();
scene.add(windowCells);
windowCells.add(lights);
const rod = batch(new T.CylinderGeometry(1, 1, 1, 7), 2300);
const helper = new T.Object3D(),
  color = new T.Color();
function add(m: T.InstancedMesh, c: number) {
  helper.updateMatrix();
  m.setMatrixAt(m.count, helper.matrix);
  m.setColorAt(m.count++, color.setHex(c));
}
function rect(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: number,
  lit = false,
  angle = 0,
) {
  helper.position.set(x, y, z);
  helper.scale.set(w, h, d);
  helper.rotation.set(0, angle, 0);
  add(lit ? lights : shapes, c);
}
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
function line(a: T.Vector3, b: T.Vector3, r: number, c: number) {
  helper.position.lerpVectors(a, b, 0.5);
  helper.scale.set(r, a.distanceTo(b), r);
  helper.quaternion.setFromUnitVectors(
    v(0, 1, 0),
    b.clone().sub(a).normalize(),
  );
  add(rod, c);
}
const weather = {
  night: { value: 0 },
  rain: { value: 0 },
  day: { value: 0 },
  flash: { value: 0 },
};
const sky = new T.Mesh(
  new T.SphereGeometry(850, 48, 32),
  new T.ShaderMaterial({
    uniforms: weather,
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 dir;
 void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float night,day,rain,flash;varying vec3 dir;
 float hash(vec2 p){return fract(sin(dot(p,vec2(13.71,78.53)))*4375.1);}
 float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
 void main(){
 vec3 d=normalize(dir);float h=max(0.,d.y);
 float s=distance(d,normalize(vec3(-.89,.105,.46)));
 vec3 col=mix(vec3(1.,.62,.44),vec3(.58,.39,.54),smoothstep(.02,.26,h));
 col=mix(col,vec3(.055,.135,.32),smoothstep(.16,.68,h));
 vec2 p=d.xz/(h+.06)*vec2(1.1,4.);
 float clouds=noise(p)+.43*noise(p*2.7)+.19*noise(p*6.1)+.09*noise(p*15.);
 col=mix(col,vec3(.28,.23,.4)+.38*exp(-s*2.),smoothstep(.79,1.26,clouds)*smoothstep(.02,.26,h)*.79);
 col+=vec3(.55,.32,.095)*exp(-s*4.)+vec3(.3,.27,.25)*exp(-s*15.);
 col=mix(col,vec3(1.,.99,.8),1.-smoothstep(.041,.043,s));
 col=mix(col,mix(vec3(.78,.89,.98),vec3(.12,.46,.85),smoothstep(.0,.5,h))+clouds*.1,day);
 vec3 dark=mix(vec3(.13,.18,.35),vec3(.014,.025,.11),smoothstep(.0,.35,h));
 dark+=step(.9985,hash(floor(d.xz/(h+.07)*260.)))*smoothstep(.04,.6,h);
 dark+=vec3(.92,.91,.79)*(1.-smoothstep(.04,.043,distance(d,normalize(vec3(.58,.33,-1.)))));
 col=mix(col,dark,night);
 col=mix(col,vec3(.14,.21,.31)+vec3(.12,.13,.16)*clouds,rain*.93)+flash;
 gl_FragColor=vec4(col,1.);}`,
  }),
);
scene.add(sky);
const waves = `
float hash(vec2 p){
 vec3 p3=fract(vec3(p.xyx)*.1031);
 p3+=dot(p3,p3.yzx+33.33);
 return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float swell(vec2 p,float t){
 float a=noise(p*.58+vec2(-t*.7,t*.27));
 a+=.46*noise(p*vec2(1.1,3.4)+vec2(-t,.7*t)+a);
 a+=.24*noise(p*vec2(2.7,9.)-vec2(.8*t,t)+a);
 return a;
}
`;
const ocean = new T.Mesh(
  new T.PlaneGeometry(3900, 3900),
  new T.ShaderMaterial({
    uniforms: { ...weather, time: { value: 0 } },
    vertexShader: `varying vec3 pos;void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader:
      waves +
      `varying vec3 pos;uniform float time,day,night,rain;
 void main(){vec3 ray=normalize(pos-cameraPosition);float t=time*.8;
 float a=swell(pos.xz,t)*2.-1.61;
 float l=length(cameraPosition-pos);float sun=abs(dot(ray.xz,vec2(.46,.89))+.046*a);
 vec3 water=mix(vec3(.044,.215,.29),vec3(.89,.59,.54),smoothstep(0.,380.,l));
 water+=vec3(.06,.07,.085)*a+vec3(1.,.57,.24)*exp(-sun*12.)*smoothstep(-.23,.62,a);
 float theta=pos.z<184.?3.14159*(pos.z-90.)/94.:3.14159*(pos.z-184.)/154.;
 float arc=pos.z<184.?7.:31.;
 float slope=arc*3.14159*sin(2.*theta)/(pos.z<184.?94.:154.);
 float edge=-14.6*sqrt(1.+slope*slope)-arc*sin(theta)*sin(theta);
 float shore=exp(-.23*abs(pos.x+15.))*(1.-smoothstep(79.,94.,abs(pos.z)));
 float bayMask=smoothstep(90.,96.,pos.z)*(1.-smoothstep(332.,338.,pos.z));
 shore+=bayMask*exp(-.38*abs(pos.x-edge+2.8+sin(pos.z*.6-t)*.6));
 water+=vec3(.5,.65,.64)*shore*smoothstep(-.34,.56,a+sin(pos.x*1.8+t*2.)*.34);
 water+=vec3(1.,.87,.61)*smoothstep(.46,.82,a)*exp(-sun*5.);
 float gleam=pow(max(0.,dot(normalize(ray.xz),normalize(vec2(-.89,.46)))),32.);
 water+=vec3(1.,.423,.118)*gleam*smoothstep(-.45,.5,a)*.84*(1.-smoothstep(75.,258.,l))*(1.-day);
 float necklace=pow(.5+.5*cos((pos.z+1.38*a)*.69813),7.)*exp(-abs(pos.x-edge+5.)*.065);
 water+=bayMask*necklace*vec3(1.,.52,.19)*smoothstep(-.65,.6,a)*(.35+night);
 water=mix(water,vec3(1.,.648,.49),smoothstep(300.,775.,l));water=mix(water,water*vec3(.46,.75,1.28),day);water=mix(water,water*vec3(.09,.24,.39),night);water=mix(water,vec3(.045,.105,.15)+water*.13,rain);gl_FragColor=vec4(water,1.);}`,
  }),
);
ocean.rotation.x = -Math.PI / 2;
ocean.position.y = -1;
scene.add(ocean);
export const walls: {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  base?: number;
}[] = [];
function building(
  x: number,
  z: number,
  w: number,
  d: number,
  h: number,
  solid = true,
) {
  if (solid) walls.push({ x, z, w, d, h });
  const glass = rand() > 0.52;
  const body = glass
    ? 0x32455d
    : [0x826776, 0xbb887c, 0x746783, 0x657894][Math.floor(rand() * 4)];
  rect(x, h / 2, z, w, h, d, body);
  rect(x, h, z, w + 0.3, 0.32, d + 0.3, 0xa3a2a8);
  if (z !== 46 || x !== 0) {
    rect(x, h + 0.7, z, w * 0.48, 1.4, d * 0.48, 0x545975);
    if (solid) walls.push({ x, z, w: w * 0.48, d: d * 0.48, h: h + 1.4 });
  }
  if (solid && h > 10 && x > 12) {
    for (let y = 3.1; y < h - 1; y += 3.1) {
      for (const s of [-1, 1]) {
        rect(
          x + s * w * 0.29,
          y,
          z + d / 2 + 0.39,
          w * 0.31,
          0.16,
          0.95,
          0x9293a2,
        );
        rect(
          x + s * w * 0.29,
          y + 0.49,
          z + d / 2 + 0.85,
          w * 0.31,
          0.055,
          0.06,
          0x272d43,
        );
        for (let k = -1; k <= 1; k++)
          rect(
            x + s * w * 0.29 + k * w * 0.14,
            y + 0.24,
            z + d / 2 + 0.85,
            0.055,
            0.47,
            0.05,
            0x303749,
          );
      }
    }
  }
  if (x >= 35) {
    const shade = [0x268581, 0x8e4450, 0xcf792c][
      Math.abs(Math.floor(z / 16)) % 3
    ];
    for (const s of [-1, 1]) {
      rect(x, 2.84, z + s * (d / 2 + 0.43), w * 0.91, 0.3, 1.38, shade);
      rect(
        x,
        2.63,
        z + s * (d / 2 + 0.55),
        w * 0.84,
        0.09,
        0.24,
        0xffd59b,
        true,
      );
      for (let i = -4; i <= 4; i += 2)
        rect(x + i, 0.97, z + s * (d / 2 + 0.11), 1.72, 1.88, 0.16, 0x3c5765);
    }
    for (let i = -4; i <= 4; i += 2)
      rect(x + i, h + 0.57, z + 4.3, 1.82, 0.82, 1.2, 0x26684f);
    line(v(x + 3, h, z - 3), v(x + 3, h + 2.65, z - 3), 1.12, 0x292f3c);
  }
  if (h > 40) rect(x, h + 2, z, 0.16, 4, 0.16, 0x32344b);
  for (let y = 1.6; y < h - 0.9; y += 3.1) {
    for (const side of [-1, 1]) {
      rect(x, y, z + (side * d) / 2, w + 0.08, 1.8, 0.09, 0x273450);
      rect(x + (side * w) / 2, y, z, 0.09, 1.8, d, 0x273450);
      for (let k = -w / 2 + 1; k < w / 2 - 0.3; k += 2) {
        if (rand() < 0.43)
          rect(
            x + k,
            y,
            z + side * (d / 2 + 0.06),
            1.05,
            1.15,
            0.07,
            rand() > 0.35 ? 0xffce8b : 0x89cada,
            true,
          );
        if (rand() < 0.35)
          rect(
            x + side * (w / 2 + 0.06),
            y,
            z + (k * d) / w,
            0.07,
            1.1,
            1,
            0xffdc9f,
            true,
          );
      }
    }
  }
  for (let k = -w / 2; k <= w / 2; k += 3)
    rect(x + k, h / 2, z + d / 2 + 0.15, 0.22, h, 0.28, body);
}
const signFaces = new Map<string, T.MeshBasicMaterial>();
function signFace(words: string, bg: string, fg: string) {
  const key = JSON.stringify([words, bg, fg]);
  const existing = signFaces.get(key);
  if (existing) return existing;
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 128);
  ctx.fillStyle = fg;
  ctx.font = "bold 83px Arial";
  ctx.textAlign = "center";
  ctx.fillText(words, 384, 94, 735);
  const map = new T.CanvasTexture(canvas);
  map.anisotropy = 4;
  map.colorSpace = T.SRGBColorSpace;
  const material = new T.MeshBasicMaterial({ map });
  signFaces.set(key, material);
  return material;
}
function sign(
  words: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  bg: string,
  fg = "white",
  angle = 0,
) {
  const material = signFace(words, bg, fg);
  // The first turn from the roof reveals the entire southern waterfront.
  // Upload one sign per spare frame, after actor and tree programs.
  if (z >= 40) stageTexture(material.map!, true);
  const plane = new T.Mesh(new T.PlaneGeometry(w, h), material);
  plane.position.set(x, y, z);
  plane.rotation.y = angle;
  scene.add(plane);
}
function bridge() {
  function point(u: number, y: number, lane = 0) {
    const p = deckPoint(u, lane);
    return v(p.x, y, p.z);
  }
  function strip(
    u: number,
    y: number,
    lane: number,
    l: number,
    h: number,
    w: number,
    color: number,
    lit = false,
  ) {
    const p = deckPoint(u, lane);
    rect(p.x, y, p.z, l, h, w, color, lit, -bridgeAngle);
  }
  strip(bridgeLength / 2, 5.82, 0, bridgeLength, 1.2, 12.5, 0x394253);
  strip(bridgeLength / 2, 6.53, 0, bridgeLength, 0.24, 0.28, 0xada9a3);
  for (const s of [-1, 1]) {
    strip(bridgeLength / 2, 6.71, 6 * s, bridgeLength, 0.65, 0.35, 0xbdbdc2);
    strip(
      bridgeLength / 2,
      7.08,
      6 * s,
      bridgeLength,
      0.1,
      0.26,
      0xffce88,
      true,
    );
    for (let i = 0; i < bridgeLength; i += 6)
      strip(i, 6.436, s * 3, 3, 0.025, 0.09, 0xf2eada);
  }
  for (let i = 0; i < bridgeLength; i += 18) {
    for (const s of [-1, 1])
      line(point(i, -2, s * 3), point(i, 5.8, s * 3), 0.74, 0x777580);
    line(point(i, 6.3), point(i, 10.2), 0.068, 0x474960);
    strip(i, 10.2, 0, 0.24, 0.16, 2.3, 0xffe4b2, true);
  }
  for (const u of [66, 175, 286]) {
    for (const s of [-1, 1]) {
      for (const edge of [-1, 1]) {
        line(
          point(u + edge * 5, -2, s * 6.38),
          point(u, 49, s * 2.3),
          0.86,
          0xf3e3cf,
        );
      }
      for (let i = -50; i <= 50; i += 4) {
        if (Math.abs(i) < 7) continue;
        line(
          point(u, 26 + Math.abs(i) * 0.44, s * 2.3),
          point(u + i, 6.73, s * 6.04),
          0.081,
          0xffebcb,
        );
      }
      strip(u, 49.4, s * 2.3, 1, 0.48, 0.9, 0xff4933, true);
    }
    line(point(u, 45, -2.6), point(u, 45, 2.6), 0.45, 0xebe1c8);
  }
}

const canopy = new Map<number, { leafVertices: number[]; leafShades: number[] }>();
function palm(x: number, z: number) {
  const key = Math.floor(x / 84) * 1024 + Math.floor(z / 84);
  if (!canopy.has(key)) canopy.set(key, { leafVertices: [], leafShades: [] });
  const { leafVertices, leafShades } = canopy.get(key)!;
  const h = 6 + rand() * 3;
  line(v(x, 0, z), v(x + 0.5, h, z), 0.15, 0x50363a);
  for (let i = 0; i < 12; i++) {
    const a = i * 0.524 + rand() * 0.34,
      reach = 2.4 + rand() * 1.4,
      tilt = rand() * 2.4 - 0.8;
    const point = (k: number, w: number) => [
      x + 0.5 + k * reach * Math.cos(a) - w * Math.sin(a),
      h +
        Math.sin(k * 2.95) * 1.06 +
        tilt * k -
        1.12 * k * k -
        Math.abs(w) * 0.79,
      z + k * reach * Math.sin(a) + w * Math.cos(a),
    ];
    const shade = new T.Color([0x0d574a, 0x123832, 0x29614b, 0x173d42][i % 4]);
    for (let j = 0; j < 24; j++) {
      const f = j / 24,
        width = 0.27 * Math.sin(Math.PI * f) ** 0.5;
      for (const side of [-1, 1]) {
        leafVertices.push(
          ...point(f, 0),
          ...point(f + 0.045, 0),
          ...point(f + 0.13, side * width),
          ...point(f, 0),
          ...point(f + 0.13, side * width),
          ...point(f + 0.082, side * width),
        );
        for (let k = 0; k < 6; k++) leafShades.push(shade.r, shade.g, shade.b);
      }
    }
  }
}
function addCanopy() {
  const material = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true });
  for (const { leafVertices, leafShades } of canopy.values()) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(leafVertices, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(leafShades, 3));
    geometry.computeVertexNormals();
    const tops = new T.Mesh(geometry, material);
    tops.castShadow = true;
    scene.add(tops);
  }
  canopy.clear();
}
function pavement(
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  roof = false,
) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  for (let i = 0; i < 512; i += 1)
    for (let j = 0; j < 512; j += 1) {
      const shade =
        (roof ? 130 : 65) +
        Math.floor(Math.random() * 36) +
        9 * Math.sin(i * 0.08) * Math.cos(j * 0.1);
      ctx.fillStyle = "rgb(" + shade + "," + shade + "," + (shade + 9) + ")";
      ctx.fillRect(i, j, 1, 1);
    }
  const tex = new T.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(w / 5, d / 5);
  tex.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshStandardMaterial({
      map: tex,
      bumpMap: tex,
      bumpScale: 0.055,
      roughness: roof ? 0.54 : 0.31,
    }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  scene.add(mesh);
}
export let updateMumbai: ReturnType<typeof expand>;
let updateBay: ReturnType<typeof seafront>;
let updateAircraft: (time: number) => void;
export function buildCity() {
  const firstStatic = scene.children.length;
  updateAircraft = buildAirport(scene, walls, rect);
  sign(
    "MUMBAI  •  T2",
    204,
    11,
    -368.55,
    34,
    4.6,
    "#142c51",
    "#fff5d5",
    Math.PI,
  );
  pavement(0, 26.164, 46, 18, 17, true);
  pavement(0, 0.056, 0, 13, 170);
  bridge();
  rect(50, -1, 0, 130, 2, 180, 0x585770);
  rect(0, 0.02, 0, 13, 0.04, 170, 0x303447);
  rect(28, 0.03, -20, 75, 0.06, 10, 0x3c3c51);
  for (let i = -80; i < 81; i += 4) {
    rect(0, 0.07, i, 0.14, 0.02, 2, 0xffda8e);
    rect(-14, 0.32, i, 0.6, 0.65, 4, 0xb5a8a6);
    for (const side of [-1, 1]) {
      rect(side * 6, 0.07, i, 0.12, 0.025, 4, 0xede4cb);
      rect(side * 6.6, 0.13, i, 0.44, 0.26, 4, i % 8 ? 0xe7bb56 : 0x222837);
    }
    if (i % 12 === 0) {
      palm(-10, i);
      palm(9, i + 3);
      line(v(-7, 0, i), v(-7, 5, i), 0.074, 0x243142);
      rect(-6.45, 5, i, 1.24, 0.13, 0.3, 0xffe09a, true);
    }
  }

  for (let z = -78; z < 80; z += 16)
    for (let x = 20; x < 102; x += 18) {
      if (
        x === 20 ||
        Math.abs(z + 20) < 10 ||
        (x === 38 && [18, -46].includes(z)) ||
        (x === 56 && [-62, 50].includes(z))
      )
        continue;
      building(x, z, 12, 11, 7 + rand() * 21);
    }
  architecture(scene, walls, rect, line, rand);
  // The launch roof bridges the road on two piers.
  for (const x of [-7.65, 7.65]) {
    rect(x, 3.5, 46, 2.7, 7, 17, 0x7f787a);
    walls.push({ x, z: 46, w: 2.7, d: 17, h: 7 });
  }
  rect(0, 16.5, 46, 18, 19, 17, 0x495468);
  rect(0, 26, 46, 18, 0.32, 17, 0x9598a3);
  for (let y = 8; y < 26; y += 3) {
    for (const s of [-1, 1]) {
      rect(0, y, 46 + s * 8.52, 18, 1.7, 0.1, 0x243652);
      for (let k = -7; k < 8; k += 2)
        if (rand() > 0.34)
          rect(k, y, 46 + s * 8.61, 1.41, 1.24, 0.1, 0xffd493, true);
    }
  }
  for (let z = 39; z < 55; z += 4)
    rect(0, 6.95, z, 9, 0.12, 0.26, 0xffeac5, true);
  walls.push({ x: 0, z: 46, w: 18, d: 17, h: 26, base: 7 });
  for (const x of [-8.7, 8.7]) rect(x, 26.35, 46, 0.4, 0.7, 17, 0x66637e);
  rect(0, 26.2, 37.6, 18, 0.18, 0.34, 0xffb658, true);
  for (let i = -8; i <= 8; i += 2)
    rect(i, 26.17, 46, 0.026, 0.01, 16, 0x534f68);
  for (let z = 39; z < 55; z += 2) rect(0, 26.17, z, 17, 0.01, 0.025, 0x534f68);
  building(9, -61, 28, 13, 14);
  sign("WORLI   +   HOSPITAL", 8, 10, -54.24, 22, 3, "#086578");
  rect(3, 3.8, -52, 14, 0.36, 5, 0xe8ded7);
  rect(3, 1.9, -54, 8, 3.8, 1, 0x194361);
  rect(8, 16, -61, 1.2, 5, 1, 0xff4548, true);
  rect(8, 16, -61, 5, 1.2, 1, 0xff4548, true);
  building(21, -35, 11, 10, 5);
  sign("PUMP YARD", 20, 4, -29.75, 9, 1.7, "#1f3440", "#ffd576");
  for (let i = 0; i < 6; i++) {
    const z = -10 + i * 5,
      c = [0xd64437, 0xeca731, 0x19958a][i % 3];
    rect(15, 1, z, 3, 2, 4.6, 0x533645);
    rect(14, 2.5, z, 5, 0.24, 4.8, c);
    for (let k = 0; k < 5; k++)
      rect(11.55, 2.27, z - 2 + k, 0.12, 0.42, 0.5, 0xffdfac);
    rect(12.4, 0.6, z, 1.6, 1.2, 4.3, 0x98684a);
    for (let k = 0; k < 7; k++)
      rect(
        12.4,
        1.35,
        z - 1.8 + k * 0.58,
        1,
        0.36,
        0.51,
        k % 2 ? 0xe47837 : 0xb8c847,
      );
    walls.push({ x: 14, z, w: 4.6, d: 4.8, h: 2.6 });
  }
  sign("WORLI MARKET", 14, 3.5, 17.6, 9, 1.45, "#872d47", "#ffdf94");
  for (let i = 0; i < 7; i++) {
    const x = i % 2 ? 5 : -5,
      z = i * 8 - 15;
    if (z > 25) continue;
    walls.push({ x, z, w: 1.93, d: 4.24, h: 1.69 });
  }
  for (let i = 0; i < 12; i++)
    rect(i - 5.5, 0.085, -47, 0.64, 0.02, 2.2, 0xbeb7ac);
  promenade(rect, walls, sign, palm, building);
  updateBay = seafront(scene, walls, sign, weather);
  updateMumbai = expand(scene, rect, walls, sign, palm);
  const staticNodes = [...blocks, ...scene.children.slice(firstStatic)];
  indexSurfaces(staticNodes);
  for (const mesh of staticNodes)
    if (mesh instanceof T.InstancedMesh && mesh.userData.cellSize)
      splitBatch(mesh, mesh.userData.cellSize);
  addCanopy();
  for (const m of blocks) {
    if (m.count > m.instanceMatrix.count)
      throw Error("City mesh capacity exceeded");
    splitBatch(m, 160);
  }
}
export const van = new T.Group();
scene.add(van);

function coach(
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: number,
  r: number,
) {
  const panel = new T.Mesh(
    new RoundedBoxGeometry(w, h, d, 2, r),
    new T.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.24 }),
  );
  panel.position.set(0, y, z);
  panel.castShadow = true;
  van.add(panel);
  return panel;
}
coach(0.864, 0, 2.45, 1.078, 4.89, 0xfcf4e8, 0.18);
coach(1.76, 0.36, 2.42, 1.4, 4.11, 0xfcf4e8, 0.21);
coach(1.754, -1.716, 2.229, 1.011, 0.488, 0x223948, 0.144).rotation.x = 0.364;
coach(1.685, 0.33, 2.46, 0.719, 3.998, 0x223948, 0.128);
coach(0.94, 0, 2.485, 0.2, 4.92, 0xea3a38, 0.086);
coach(0.52, -2.41, 2.36, 0.218, 0.21, 0x232937, 0.066);
box(van, 0, 0.883, -2.477, 1.193, 0.426, 0.085, 0x181e28);
for (let j = 0; j < 4; j++)
  box(van, 0, 0.73 + j * 0.097, -2.526, 1.126, 0.032, 0.021, 0x808897);
for (const side of [-1, 1]) {
  box(van, 0.863 * side, 1.102, -2.433, 0.418, 0.183, 0.082, 0xffffda, true);
  box(van, 1.242 * side, 1.706, -0.641, 0.061, 0.798, 0.142, 0xfdf3eb);
  box(van, 1.242 * side, 1.706, 0.851, 0.061, 0.798, 0.142, 0xfdf3eb);
  box(van, 1.246 * side, 1.239, -0.95, 0.065, 0.067, 0.31, 0x243746);
  box(van, 1.288 * side, 1.495, -1.551, 0.312, 0.06, 0.066, 0x232738);
  box(van, 1.423 * side, 1.63, -1.551, 0.125, 0.342, 0.197, 0x232738);
}
box(van, 0, 2.54, 0, 1.5, 0.21, 0.51, 0xff3535, true);
box(van, 0, 1.68, 2.45, 2.24, 1.64, 0.08, 0xf5f4ea);
box(van, 0, 1.64, 2.51, 0.22, 0.87, 0.04, 0xe64139, true);
box(van, 0, 1.64, 2.51, 0.87, 0.22, 0.04, 0xe64139, true);

const emergencyLight = new T.PointLight(0xff2020, 36, 9, 1.45);
emergencyLight.position.set(0, 2.6, 2.7);
van.add(emergencyLight);
for (const side of [-1, 1]) {
  box(van, side * 0.97, 0.75, 2.45, 0.26, 0.17, 0.09, 0xff3524, true);
  box(van, side * 1.26, 1.75, 0, 0.045, 0.65, 0.19, 0xee3421, true);
  box(van, side * 1.26, 1.75, 0, 0.045, 0.19, 0.65, 0xee3421, true);
  box(van, side * 0.89, 1.93, 2.5, 0.26, 0.41, 0.025, 0x273650);
}
box(van, 0, 0.38, 2.46, 2.52, 0.18, 0.19, 0x142434);
box(van, 0, 0.65, 2.465, 0.65, 0.175, 0.03, 0xf9bd46);
const beacon = box(van, 0, 2.6, 1.7, 1.86, 0.28, 0.45, 0xff3232, true);
for (const [radius, width, tone] of [
  [0.409, 0.31, 0x10131c],
  [0.258, 0.336, 0x8e98a2],
  [0.135, 0.352, 0x343e48],
]) {
  const geometry = new T.CylinderGeometry(radius, radius, width, 24).rotateZ(
    Math.PI / 2,
  );
  const material = new T.MeshStandardMaterial({ color: tone });
  for (const x of [-1.155, 1.155])
    for (const z of [-1.55, 1.55]) {
      const wheel = new T.Mesh(geometry, material);
      wheel.position.set(x, 0.464, z);
      van.add(wheel);
    }
}
batchBoxes(van, cube, beacon);
export const flood = new T.Mesh(
  new T.PlaneGeometry(1, 1, 64, 32),
  new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, divert: { value: 0 } },
    transparent: true,
    vertexShader: `varying vec3 pos;varying vec2 flowUV;
 void main(){flowUV=uv;pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader:
      waves +
      `varying vec3 pos;varying vec2 flowUV;uniform float time;uniform float divert;
 void main(){
 vec2 p=pos.xz*vec2(.48,1.22)-vec2(time*(.75+divert),0.);
 float a=swell(p,time);
 float b=swell(p+vec2(.08,.09),time);
 float edge=min(flowUV.y,1.-flowUV.y);
 float foam=smoothstep(1.06,1.4,a)+.68*(1.-smoothstep(.0,.082,edge))*(.2+a);
 vec3 col=mix(vec3(.023,.185,.255),vec3(.17,.59,.65),a*.65);
 col+=vec3(.55,.32,.24)*smoothstep(.034,.19,a-b);
 col=mix(col,vec3(.79,.98,1.),clamp(foam,0.,1.));
 gl_FragColor=vec4(col,.92*smoothstep(0.,.03,edge));}`,
  }),
);
flood.rotation.x = -Math.PI / 2;
scene.add(flood);

const spell = new T.Group();
scene.add(spell);
const magic = new T.MeshBasicMaterial({
  color: 0x5ffaff,
  transparent: true,
  opacity: 0.85,
  blending: T.AdditiveBlending,
  side: T.DoubleSide,
});
for (const radius of [1.45, 1.9, 2.04]) {
  const ring = new T.Mesh(new T.RingGeometry(radius - 0.04, radius, 80), magic);
  ring.rotation.x = -Math.PI / 2;
  spell.add(ring);
}
for (let i = 0; i < 12; i++) {
  const a = (i * Math.PI) / 6;
  const glyph = new T.Mesh(new T.OctahedronGeometry(0.1), magic);
  glyph.position.set(Math.sin(a) * 1.67, 0.04, Math.cos(a) * 1.67);
  glyph.scale.z = 2;
  glyph.rotation.y = a;
  spell.add(glyph);
}
const ribbons = new T.Group();
scene.add(ribbons);
for (let i = 0; i < 7; i++) {
  const path = new T.CatmullRomCurve3([
    v(-9, 0.6, -35 + i),
    v(-3, 1.1, -36 + i),
    v(4, 2 + i * 0.27, -36 + i),
    v(10, 1, -34 + i),
    v(14, 0.56, -34 + i),
  ]);
  const stream = new T.Mesh(
    new T.TubeGeometry(path, 30, 0.04 + i * 0.009, 5, false),
    magic,
  );
  ribbons.add(stream);
}
export function animateCast(t: number, stage: number, player: T.Vector3) {
  spell.visible = stage > 0;
  spell.position.copy(player);
  spell.position.y += 0.46;
  spell.rotation.y = t * 0.85;
  spell.scale.setScalar(1 + Math.sin(t * 3) * 0.05);
  ribbons.visible = stage >= 2;
  ribbons.scale.y = 0.77 + 0.19 * Math.sin(t * 3);
  magic.opacity = 0.78 + 0.18 * Math.sin(t * 6);
  emergencyLight.color.copy(beacon.material.color);
  emergencyLight.intensity = 21 + Math.sin(t * 20) * 15;
  beacon.material.color.setHex(Math.sin(t * 10) > 0 ? 0xff3030 : 0x459eff);
}
const windGeometry = new T.BufferGeometry();
const streaks = new T.BufferAttribute(new Float32Array(65 * 6), 3);
windGeometry.setAttribute("position", streaks);
const gusts = new T.LineSegments(
  windGeometry,
  new T.LineBasicMaterial({
    color: 0xe6faff,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  }),
);
gusts.frustumCulled = false;
scene.add(gusts);
const birds = new T.BufferGeometry();
const wings = new T.BufferAttribute(new Float32Array(14 * 18), 3);
birds.setAttribute("position", wings);
const flock = new T.Mesh(
  birds,
  new T.MeshBasicMaterial({ color: 0x242239, side: T.DoubleSide }),
);
flock.frustumCulled = false;
scene.add(flock);
const animateCity = cityLife(scene, camera);
export function animateWorld(
  time: number,
  divert: number,
  airborne: boolean,
  renderer: T.WebGLRenderer,
) {
  updateWindows(time);
  updateBay(time, camera);
  animateCity(time, renderer);
  updateAircraft(time);
  deck(990, van.position.x, 2.46, van.position.z + 0.36, 2.35, 4);
  for (let i = 0; i < 14; i++) {
    const x = -52 + Math.sin(time * 0.12 + i * 0.27) * 29;
    const y = 32 + Math.sin(i * 55) * 4 + Math.sin(time + i) * 0.47,
      z = -45 + Math.cos(time * 0.12 + i * 0.27) * 15;
    const flap = Math.sin(time * 5 + i * 2) * 0.44;
    for (let s = 0; s < 2; s++) {
      const k = i * 6 + s * 3;
      wings.setXYZ(k, x, y, z);
      wings.setXYZ(k + 1, x + 0.77 * (s ? 1 : -1), y + flap, z - 0.14);
      wings.setXYZ(k + 2, x, y, z + 0.27);
    }
  }
  wings.needsUpdate = true;
  gusts.position.copy(camera.position);
  gusts.quaternion.copy(camera.quaternion);
  gusts.material.opacity = airborne ? 0.27 : 0.125;
  for (let i = 0; i < 65; i++) {
    const x = ((i * 9.43 + time * 4.4) % 38) - 19,
      y = Math.sin(i * 67.14 + time * 0.36) * 8;
    const z = -18 + ((i * 7.015 + time * (airborne ? 11 : 1)) % 17);
    streaks.setXYZ(i * 2, x, y, z);
    streaks.setXYZ(
      i * 2 + 1,
      x + 0.57,
      y + 0.057 * Math.sin(i + time),
      z + (airborne ? 1.12 : 0.12),
    );
  }
  streaks.needsUpdate = true;
  flood.material.uniforms.time.value = time;
  flood.material.uniforms.divert.value = divert;
  sky.position.copy(camera.position);
  ocean.material.uniforms.time.value = time;
  flood.scale.set(26, 14, 1);
  flood.position.set(1 + divert * 15, 0.38, -33);
  const points = flood.geometry.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const u = points.getX(i),
      v = points.getY(i);
    points.setZ(
      i,
      0.067 * Math.sin(31 * u + time * 3 + 6 * v) +
        0.054 * Math.sin(66 * v + u * 13 + time * 2),
    );
  }
  points.needsUpdate = true;
}

const rainLines = new T.BufferGeometry();
const drops = new T.BufferAttribute(new Float32Array(900 * 6), 3);
rainLines.setAttribute("position", drops);
const rainField = new T.LineSegments(
  rainLines,
  new T.LineBasicMaterial({
    transparent: true,
    depthWrite: false,
    color: 0xb1d8fa,
  }),
);
rainField.frustumCulled = false;
scene.add(rainField);
export function climate(
  t: number,
  dt: number,
  chapter: number,
  indoors: boolean,
  relay: number,
  sunset = false,
) {
  const angle = ((clock.minutes - 1080) * Math.PI) / 720;
  const storm = sunset
    ? 0
    : chapter === 4
      ? 1
      : Math.max(0, Math.sin(t * 0.038 - 1.8) * 4 - 3);
  const dark = chapter === 2 ? 1 : Math.max(0, Math.sin(angle) * 1.18);
  const daylight = Math.max(0, -Math.sin(angle) * 1.3);
  const smooth = (a: number, b: number) =>
    T.MathUtils.damp(a, Math.min(1, b), 1.35, dt);
  const n = (weather.night.value = smooth(weather.night.value, dark));
  const r = (weather.rain.value = smooth(weather.rain.value, storm));
  const d = (weather.day.value = smooth(weather.day.value, daylight));
  const flash = (weather.flash.value =
    r * Math.max(0, Math.cos(t * 0.73)) ** 180 * 0.32);
  const shade = Math.max(n, r * 0.7);
  lights.material.color.setScalar(0.58 + 0.42 * shade);
  sun.target.position.set(
    Math.round(camera.position.x / 4) * 4,
    Math.max(0, camera.position.y - 5),
    Math.round(camera.position.z / 4) * 4,
  );
  sun.position.set(-60, 44 + 42 * d, 31 - 82 * d).add(sun.target.position);
  ambient.intensity = 1.65 - shade * 0.78 + flash;
  sun.intensity = 2.3 - 2.02 * shade + flash * 2;
  fill.intensity = 1.12 - 0.76 * shade;
  sun.color.set(0xffcf86).lerp(new T.Color(0xe5faff), Math.max(shade, d));
  fog.color
    .set(0xd19b95)
    .lerp(new T.Color(0xace0f8), d)
    .lerp(new T.Color(0x182b51), n)
    .lerp(new T.Color(0x445468), r);
  fog.density = 0.0028 + r * 0.0019;
  gridPower.value = chapter === 2 ? Math.max(0.025, (relay - 1) / 3) : 1;
  windowCells.visible = chapter !== 2;
  rainField.visible = !indoors && r > 0.03;
  if (rainField.visible) {
    rainField.position.copy(camera.position);
    rainField.material.opacity = r * 0.52;
    for (let i = 0; i < 900; i++) {
      const x = ((i * 17.357 + t * 6) % 42) - 21,
        y = 14 - ((i * 8.613 + t * 33) % 28),
        z = ((i * 19.714) % 42) - 21;
      drops.setXYZ(i * 2, x, y, z);
      drops.setXYZ(i * 2 + 1, x + 0.13, y - 0.83, z);
    }
    drops.needsUpdate = true;
  }
  return r > 0.54
    ? "Monsoon"
    : n > 0.6
      ? "Night"
      : d > 0.6
        ? "Daylight"
        : "Twilight";
}
