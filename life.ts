import * as T from "three";
import { coastX, coastYaw, deckPoint, bridgeAngle, bridgeLength } from "./city";

// Loft a rounded cross-section along the hood, cabin and boot.
function bodywork(sections: number[][]) {
  const geo = new T.BufferGeometry(),
    points: number[] = [],
    faces: number[] = [];
  const count = 16;
  sections.forEach(([z, width, base, height], index) => {
    for (let j = 0; j < count; j++) {
      const a = (2 * Math.PI * j) / count;
      const rounded = (n: number) => Math.sign(n) * Math.abs(n) ** 0.48;
      const v = rounded(Math.sin(a));
      points.push(
        width * rounded(Math.cos(a)) * (1 - 0.052 * v),
        base + ((height - base) * (1 + v)) / 2,
        z,
      );
      const i = index * count + j,
        next = index * count + ((j + 1) % count);
      if (index) faces.push(i - count, next - count, i, i, next - count, next);
    }
  });
  for (let j = 1; j < count - 1; j++) {
    const end = (sections.length - 1) * count;
    faces.push(0, j + 1, j, end, end + j, end + j + 1);
  }
  geo.setIndex(faces);
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.computeVertexNormals();
  return new T.InstancedMesh(
    geo,
    new T.MeshStandardMaterial({
      roughness: 0.28,
      metalness: 0.24,
      side: T.DoubleSide,
    }),
    150,
  );
}
export interface Impact {
  damage: number;
  dx: number;
  dz: number;
}
export const traffic: {
  x: number;
  z: number;
  dir: number;
  bus: boolean;
  yaw?: number;
}[] = [];
export function trafficHit(p: T.Vector3): Impact | undefined {
  for (const vehicle of traffic) {
    if (p.y > (vehicle.bus ? 2.78 : 1.59)) continue;
    const a = vehicle.yaw ?? 0,
      dx = p.x - vehicle.x,
      dz = p.z - vehicle.z;
    if (
      Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) <
        (vehicle.bus ? 1.47 : 1.14) &&
      Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) <
        (vehicle.bus ? 4.56 : 2.34)
    ) {
      return {
        damage: vehicle.bus ? 50 : 32,
        dx:
          vehicle.yaw === undefined
            ? Math.sign(vehicle.x) * 8
            : vehicle.dir * 8,
        dz: vehicle.dir * 6,
      };
    }
  }
}
// Batch the moving scenery by material so crowds and traffic share draw calls.
export function cityLife(scene: T.Scene) {
  const matrix = new T.Object3D(),
    color = new T.Color();
  const basic = new T.MeshBasicMaterial();
  const paint = new T.MeshStandardMaterial({ roughness: 0.48 });
  const cars = new T.InstancedMesh(new T.BoxGeometry(), paint, 2600);
  const lamps = new T.InstancedMesh(new T.BoxGeometry(), basic, 880);
  const people = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    paint,
    1900,
  );
  const wheels = new T.InstancedMesh(
    new T.CylinderGeometry(0.5, 0.5, 1, 18).rotateZ(Math.PI / 2),
    paint,
    150 * 12,
  );
  const shell = bodywork([
    [-2.14, 0.69, 0.38, 0.76],
    [-2, 0.86, 0.27, 0.89],
    [-1.55, 0.93, 0.26, 0.98],
    [-0.91, 0.94, 0.27, 1.02],
    [0.9, 0.93, 0.27, 1.06],
    [1.61, 0.94, 0.26, 1.07],
    [2.07, 0.84, 0.33, 0.99],
    [2.13, 0.71, 0.42, 0.89],
  ]);
  const glass = bodywork([
    [-1.23, 0.75, 0.89, 1.01],
    [-0.55, 0.74, 0.92, 1.45],
    [-0.32, 0.75, 0.94, 1.51],
    [0.71, 0.76, 0.93, 1.52],
    [1.53, 0.78, 0.92, 1.03],
  ]);
  const roof = bodywork([
    [-0.59, 0.59, 1.435, 1.46],
    [-0.31, 0.71, 1.46, 1.56],
    [0.7, 0.7, 1.47, 1.56],
    [0.88, 0.59, 1.425, 1.46],
  ]);
  const batches = [cars, lamps, people, wheels, shell, glass, roof];
  for (const m of batches) {
    m.frustumCulled = false;
    scene.add(m);
    m.castShadow = m === cars || m === people || m === shell;
  }
  function draw(
    m: T.InstancedMesh,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    tilt = 0,
  ) {
    matrix.position.set(x, y, z);
    matrix.scale.set(w, h, d);
    matrix.rotation.set(tilt, yaw, 0, "YXZ");
    matrix.updateMatrix();
    m.setMatrixAt(m.count, matrix.matrix);
    m.setColorAt(m.count++, color.setHex(c));
  }
  const paintwork = [
    0x191e2a, 0xdedfe4, 0xd14538, 0x1b2633, 0x31939b, 0xe8e1d9, 0x313f68,
  ];
  function car(id: number, x: number, y: number, z: number, yaw: number) {
    const bus = id % 11 === 3,
      taxi = id % 4 === 0;
    const l = bus ? 8.7 : 4.24,
      w = bus ? 2.42 : 1.82;
    const c = bus ? 0xc32f32 : taxi ? 0x1b1e27 : paintwork[id % 7];
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw);
    function part(
      m: T.InstancedMesh,
      color: number,
      a: number,
      b: number,
      d: number,
      width: number,
      height: number,
      length: number,
    ) {
      draw(
        m,
        color,
        x + a * cos + d * sin,
        y + b,
        z - a * sin + d * cos,
        width,
        height,
        length,
        yaw,
      );
    }
    if (!bus) {
      const suv = id % 3 === 1;
      const lift = suv ? 1.13 : 1;
      part(shell, c, 0, 0, 0, 1, lift, 1);
      part(glass, 0x20394b, 0, 0, 0, 1, lift, suv ? 1.16 : 1);
      part(roof, taxi ? 0xffb525 : c, 0, 0, 0, 1, lift, suv ? 1.16 : 1);
      part(cars, 0x121925, 0, 0.59, -2.145, 0.86, 0.23, 0.055);
      part(cars, 0xb9c1c6, 0, 0.43, -2.13, 1.34, 0.038, 0.04);
      part(cars, 0xffffdf, 0, 0.62, 2.139, 0.46, 0.116, 0.022);
      part(cars, 0x121925, 0, 0.36, 2.09, 1.41, 0.12, 0.08);
      for (const side of [-1, 1]) {
        part(
          cars,
          0x192335,
          0.76 * side,
          1.23 * lift,
          0.095,
          0.055,
          0.51 * lift,
          0.082,
        );
        part(cars, c, side * 0.953, 1.12 * lift, -0.74, 0.235, 0.115, 0.17);
        part(cars, 0x9ca6ad, side * 0.94, 0.462, 0, 0.032, 0.054, 1.96);
        for (const end of [-1, 1]) {
          part(
            wheels,
            0x9199a3,
            side * 1.037,
            0.38,
            end * l * 0.32,
            0.035,
            0.46,
            0.46,
          );
          part(
            wheels,
            0x353a41,
            side * 1.06,
            0.38,
            end * l * 0.32,
            0.035,
            0.266,
            0.266,
          );
          part(
            cars,
            0xb3bacc,
            side * 0.894,
            0.94 * lift,
            0.51 + end * 0.48,
            0.044,
            0.043,
            0.18,
          );
        }
      }
      if (taxi) part(lamps, 0xffc451, 0, 1.625 * lift, 0, 0.43, 0.13, 0.22);
    } else {
      part(cars, c, 0, 0.77, 0, w, 0.92, l);
      part(cars, 0x1b3647, 0, 1.89, 0, w - 0.14, 1.4, l - 0.12);
      part(cars, 0xf9d0a3, 0, 2.69, 0, w - 0.09, 0.15, l);
      for (let i = -3; i <= 3; i++) part(cars, c, 0, 1.92, i, w, 1.43, 0.095);
      part(lamps, 0xffc075, 0, 2.41, -l / 2, 1.5, 0.28, 0.1);
    }
    for (const s of [-1, 1]) {
      part(lamps, 0xffe5ab, s * w * 0.33, 0.728, -l / 2, 0.45, 0.118, 0.08);
      part(lamps, 0xff3523, s * w * 0.33, 0.813, l / 2, 0.43, 0.118, 0.08);
      for (const e of [-1, 1])
        part(
          wheels,
          0x121826,
          s * (bus ? 1.14 : 0.91),
          0.38,
          e * l * 0.32,
          0.26,
          0.74,
          0.74,
        );
    }
  }
  const shirts = [
    0xe77139, 0x3ea3ba, 0xd5e0df, 0x923d71, 0x207862, 0xf1bd34, 0x674a92,
  ];
  function walk(i: number, x: number, z: number, dir: number, t: number) {
    const swing = Math.sin(t * 6 + i) * 0.52,
      bob = 0.047 * Math.abs(Math.cos(t * 6 + i));
    const cloth = shirts[i % 7],
      skin = i % 3 ? 0x9b5d3e : 0xca8050;
    function limb(
      c: number,
      a: number,
      b: number,
      d: number,
      w: number,
      h: number,
      r: number,
      tilt = 0,
    ) {
      draw(people, c, x + a, b + bob, z + d, w, h, r, 0, tilt);
    }
    limb(skin, 0, 1.595, 0, 0.127, 0.167, 0.137);
    limb(0x251e28, 0, 1.682, -dir * 0.025, 0.14, 0.115, 0.15);
    limb(cloth, 0, 1.14, 0, 0.217, 0.36, 0.149);
    if (i % 4 === 0) limb(cloth, 0, 0.84, 0, 0.23, 0.29, 0.184);
    for (const s of [-1, 1]) {
      limb(
        0x29354a,
        s * 0.099,
        0.48,
        s * swing * 0.34,
        0.097,
        0.455,
        0.099,
        -s * swing,
      );
      limb(
        0x191c26,
        s * 0.099,
        0.1,
        s * swing * 0.76 + dir * 0.044,
        0.089,
        0.067,
        0.152,
      );
      limb(
        cloth,
        s * 0.226,
        1.17,
        -s * swing * 0.18,
        0.073,
        0.219,
        0.075,
        s * swing,
      );
      limb(
        skin,
        s * 0.237,
        0.88,
        -s * swing * 0.52,
        0.057,
        0.158,
        0.058,
        s * swing,
      );
    }
  }
  return (time: number) => {
    for (const m of batches) m.count = 0;
    traffic.length = 0;
    for (let i = 0; i < 6; i++)
      car(i * 4, i % 2 ? 5 : -5, 0.055, i * 8 - 15, 0);
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 21; i++) {
        const d = (time * 15 + (i * bridgeLength) / 21) % bridgeLength;
        const p = deckPoint(
          dir === 1 ? d : bridgeLength - d,
          dir * (i % 3 === 0 ? 4.25 : 1.65),
        );
        car(
          i + (dir + 1) * 11,
          p.x,
          6.45,
          p.z,
          Math.PI / 2 - bridgeAngle + (dir < 0 ? Math.PI : 0),
        );
      }
      for (let i = 0; i < 20; i++) {
        const d = (time * 14 + i * 25) % 500,
          z = dir > 0 ? 85 + d : 585 - d;
        const yaw = coastYaw(z),
          x = coastX(z) + dir * (i % 2 ? 2.1 : 5.7),
          id = i + 9;
        traffic.push({ x, z, dir, yaw, bus: id % 11 === 3 });
        car(id, x, 0.068, z, yaw + (dir > 0 ? Math.PI : 0));
      }
      for (let i = 0; i < 17; i++) {
        const d = (time * 8.7 + (i * 343) / 17) % 343;
        const z = dir > 0 ? 329 - d : -14 + d;
        const id = i + (dir + 1) * 3;
        traffic.push({ x: -dir * 2.53, z, dir: -dir, bus: id % 11 === 3 });
        car(id, -dir * 2.53, 0.055, z, dir > 0 ? 0 : Math.PI);
      }
    }
    for (let i = 0; i < 114; i++) {
      const plaza = i >= 92,
        market = i < 21;
      const start = plaza ? 282 : market ? -12 : -20,
        len = plaza ? 42 : market ? 31 : 345;
      const cycle = (i * 41.68 + time * (1.03 + (i % 5) * 0.15)) % (len * 2);
      const z = start + Math.min(cycle, 2 * len - cycle);
      const x = plaza
        ? i % 3 === 0
          ? 87 + ((i % 5) - 2) * 1.08
          : 63 + (i % 5) * 1.13
        : market
          ? 7.4 + (i % 3) * 0.52
          : i % 3 === 0
            ? 7.5 + (i % 4) * 0.39
            : -8.1 - (i % 4) * 1.29;
      walk(i, x, z, cycle < len ? 1 : -1, time);
    }
    for (let i = 0; i < 32; i++) {
      const d = (time * 1.32 + i * 18) % 576;
      walk(
        i,
        i % 2 ? -10 : 8.6,
        345 + Math.min(d, 576 - d),
        d < 288 ? 1 : -1,
        time,
      );
    }
    for (let i = 0; i < 11; i++) {
      const x = -65 - i * 24,
        z = 142 - ((time * 3.6 + i * 43) % 257);
      draw(cars, 0xe8e0d4, x, -0.39, z, 3.4, 1.3, 8);
      draw(cars, 0x304451, x, 0.63, z, 2.65, 1.1, 4.3);
      draw(cars, 0xf9b54d, x, 1.26, z, 3, 0.18, 5);
      for (const s of [-1, 1])
        draw(
          lamps,
          0xb6e8ed,
          x + s * 2.2,
          -0.87,
          z + 5,
          0.19,
          0.08,
          7,
          s * 0.25,
        );
    }
    for (const m of batches) {
      if (m.count > m.instanceMatrix.count)
        throw Error("Traffic batch overflow");
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  };
}
