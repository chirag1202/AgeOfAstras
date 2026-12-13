import { deck } from "./surfaces";
import { roadX } from "./bay";
import * as T from "three";
import { type Block, type Wall } from "./city";
import { announce, stopPA } from "./platform";
import services from "./timetable.json";

import { facade } from "./city";
export const carts: [number, number, string, number][] = [
  [11, 22, "VADA PAV", 0xd04128],
  [11, 29, "CUTTING CHAI", 0x168c70],
  [12, 176, "PAV BHAJI", 0xe68823],
  [12, 184, "BHEL PURI", 0x158875],
  [12, 193, "KULFI", 0xd63963],
  [243, -672, "MISAL PAV", 0xab3546],
  [243, -680, "DABELI", 0x2d947a],
  [243, 208, "BUN MASKA", 0x1e6e78],
];
type Sign = (
  words: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  bg: string,
  fg?: string,
  angle?: number,
) => void;
export const stops = [-686, 206];
export const clock = { minutes: 1045, night: false };
export function timeLabel(minutes: number) {
  const n = Math.floor(minutes) % 1440;
  return (
    String(Math.floor(n / 60)).padStart(2, "0") +
    ":" +
    String(n % 60).padStart(2, "0")
  );
}
const stations = ["Borivali", "Churchgate", "Mumbai T2"];
const schedules = services.map((rows) =>
  rows.map(([time, id, to]) => ({
    time,
    id,
    to,
    at: Number(time.slice(0, 2)) * 60 + Number(time.slice(3)),
  })),
);
function panel(
  scene: T.Scene,
  i: number,
  x: number,
  y: number,
  z: number,
  w: number,
  angle: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!,
    map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const board = new T.Mesh(
    new T.PlaneGeometry(w, w / 4),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
  );
  board.position.set(x, y, z);
  board.rotation.y = angle;
  scene.add(board);
  let last = "";
  return () => {
    const rows = schedules[i],
      idx = rows.findIndex((r) => r.at >= Math.floor(clock.minutes));
    const next = rows[Math.max(0, idx)],
      key = next.id + clock.night;
    if (last !== key) {
      last = key;
      ctx.fillStyle = "#081729";
      ctx.fillRect(0, 0, 1024, 256);
      ctx.font = "bold 38px Arial";
      ctx.fillStyle = "#73f4ec";
      ctx.fillText(
        stations[i].toUpperCase() + "   /   SCHEDULED DEPARTURES",
        30,
        49,
      );
      for (let j = 0; j < 2; j++) {
        const r = rows[(Math.max(0, idx) + j) % rows.length];
        ctx.font = "bold 53px monospace";
        ctx.fillStyle = j ? "#dfe9ed" : "#ffcf62";
        ctx.fillText(
          r.time + "   " + r.id + "   " + r.to.toUpperCase(),
          30,
          134 + j * 84,
          958,
        );
      }
      map.needsUpdate = true;
    }
    return next;
  };
}
// Rails descend into a tunnel under the airport. Each car samples its own grade.
function local(scene: T.Scene, x: number, reverse: boolean) {
  const unit = new T.Group();
  const parts: { c: number; mt: T.Matrix4 }[] = [];
  const temp = new T.Object3D();
  function part(
    a: number,
    b: number,
    d: number,
    w: number,
    h: number,
    l: number,
    c: number,
  ) {
    temp.position.set(a, b, d);
    temp.scale.set(w, h, l);
    temp.updateMatrix();
    parts.push({ c, mt: temp.matrix.clone() });
  }
  part(0, 1.57, 0, 3.46, 2.9, 10.65, 0xc7cdd1);
  part(0, 3.1, 0, 3.58, 0.24, 10.8, 0x74818b);
  part(0, 3.35, 0, 2.4, 0.35, 5.9, 0x8e99a9);
  part(0, 0.89, 0, 3.51, 0.58, 10.65, 0x92204d);
  part(0, 0.3, 0, 3.1, 0.55, 10.2, 0x182330);
  for (const s of [-1, 1]) {
    part(0, 1.4, s * 5.35, 3.44, 2.76, 0.14, 0xffc232);
    part(0, 2, s * 5.45, 3.2, 1.13, 0.13, 0x162837);
    for (const k of [-1, 1]) {
      part(k * 1.25, 0.83, s * 5.48, 0.37, 0.25, 0.12, 0xfff6cb);
      part(s * 1.75, 1.48, k * 3.45, 0.07, 2.71, 1.72, 0x465869);
      part(s * 1.79, 1.98, k * 3.45, 0.08, 1.06, 1.48, 0x152c40);
      part(s * 1.84, 1.45, k * 3.45, 0.04, 2.6, 0.066, 0xacb8bf);
    }
    for (let k = -2; k <= 2; k++)
      part(s * 1.75, 1.99, k * 1.04, 0.06, 1.03, 0.88, 0x21384d);
  }
  const cars = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ roughness: 0.48, metalness: 0.14 }),
    parts.length * 12,
  );
  cars.frustumCulled = false;
  unit.add(cars);
  scene.add(unit);
  const m = new T.Matrix4(),
    clr = new T.Color();
  for (let i = 0; i < cars.count; i++)
    cars.setColorAt(i, clr.setHex(parts[i % parts.length].c));
  function grade(z: number) {
    return (
      -9 *
      Math.min(1, Math.max(0, (z + 624) / 84), Math.max(0, (-232 - z) / 84))
    );
  }
  return (time: number) => {
    const phase = (time + (reverse ? 32 : 65)) % 88;
    const f =
      T.MathUtils.smoothstep(phase, 8, 44) -
      T.MathUtils.smoothstep(phase, 52, 88);
    const center = stops[0] + (stops[1] - stops[0]) * f;
    for (let i = 0; i < 12; i++) {
      const z = center + (i - 5.5) * 11.14;
      const slot = 400 + (reverse ? 24 : 0) + i * 2;
      deck(slot, x, grade(z) + 3.14, z, 3.58, 10.8);
      deck(slot + 1, x, grade(z) + 3.445, z, 2.4, 5.9);
      temp.position.set(x, grade(z) - 0.08, z);
      temp.rotation.x = -Math.atan((grade(z + 4) - grade(z - 4)) / 8);
      temp.scale.setScalar(1);
      temp.updateMatrix();
      parts.forEach((part, k) =>
        cars.setMatrixAt(
          i * parts.length + k,
          m.multiplyMatrices(temp.matrix, part.mt),
        ),
      );
    }
    cars.instanceMatrix.needsUpdate = true;
  };
}
export function expand(
  scene: T.Scene,
  r: Block,
  walls: Wall[],
  sign: Sign,
  palm: (x: number, z: number) => void,
) {
  const lit = 0xffe2a8,
    dark = 0x1d354b;
  const boards = [
    panel(scene, 0, 270, 4.3, -670.5, 10, 0),
    panel(scene, 1, 270, 4.3, 221.5, 10, 0),
    panel(scene, 2, 204, 6, -371, 27, Math.PI),
  ];
  const trains = [local(scene, 261, false), local(scene, 279, true)];
  // Northern district and the strip of land along the suburban line.
  r(185, -1, -686, 400, 2, 300, 0x697679);
  r(188, -1, 124, 146, 2, 428, 0x666f79);
  r(286, -1, -210, 102, 2, 240, 0x77797c);
  r(299, -1, 124, 76, 2, 428, 0x676f7b);
  for (const x of [261, 279]) {
    for (const [z, len] of [
      [-685, 290],
      [0, 650],
    ]) {
      r(x, 0.009, z, 5.8, 0.035, len, 0x30313d);
      for (let d = -len / 2; d < len / 2; d += 2.2)
        r(x, 0.032, z + d, 3.83, 0.032, 0.26, 0x956f50);
      for (const s of [-1, 1])
        r(x + s * 1.29, 0.08, z, 0.12, 0.13, len, 0xb6c6ce);
      for (let d = -len / 2 + 6; d < len / 2; d += 32) {
        r(x - 3.1, 3, z + d, 0.14, 6, 0.15, dark);
        r(x, 6, z + d, 6.4, 0.17, 0.15, dark);
      }
      r(x, 5.84, z, 0.036, 0.041, len, 0x473944);
    }
  }
  for (const [i, z] of stops.entries()) {
    r(270, 0.025, z, 12, 0.05, 150, 0xb4ac9e);
    for (const s of [-1, 1]) {
      r(270 + s * 5.68, 0.064, z, 0.28, 0.04, 150, 0xffcd48);
      for (let k = -65; k <= 65; k += 13) {
        r(270 + s * 3.85, 3.2, z + k, 0.26, 6.4, 0.32, 0x49596d);
        r(270 + s * 3.85, 1.3, z + k, 0.29, 0.49, 0.35, 0xffce48);
        r(270 + s * 2.75, 5.97, z + k, 1.3, 0.1, 5, 0xffedc0, true);
        r(270 + s * 3.2, 0.54, z + k + 4, 0.76, 0.15, 3.8, 0x6c463c);
        r(270 + s * 3.6, 0.98, z + k + 4, 0.13, 0.95, 3.78, 0x734834);
        for (const a of [-1, 1])
          r(
            270 + s * 3.2,
            0.25,
            z + k + 4 + a * 1.4,
            0.62,
            0.52,
            0.15,
            0x363848,
          );
      }
    }
    for (let k = -65; k <= 65; k += 13) {
      if (k === 26) continue;
      r(270, 6.44, z + k, 12.4, 0.27, 12.8, 0x2a5070);
      r(270, 6.2, z + k, 12, 0.25, 0.2, 0x6e8396);
    }
    walls.push(
      { x: 270, z: z - 26, w: 12.4, d: 91, h: 6.58, base: 6.15 },
      { x: 270, z: z + 52, w: 12.4, d: 39, h: 6.58, base: 6.15 },
    );
    for (const k of [-55, 0, 50]) {
      r(270, 4.82, z + k, 9.3, 1.68, 0.21, 0xefb52c);
      const text = i ? "CHURCHGATE" : "BORIVALI";
      for (const s of [-1, 1])
        sign(
          text,
          270,
          4.82,
          z + k + s * 0.12,
          8.96,
          1.37,
          "#ffcc45",
          "#151e30",
          s > 0 ? 0 : Math.PI,
        );
    }
    r(270, 4.3, z + 15, 10.25, 2.73, 0.25, 0x303b48);
    for (const s of [-1, 1]) r(270 + s * 4.6, 3, z + 15, 0.12, 6, 0.12, dark);
    sign(
      i ? "CHURCHGATE" : "BORIVALI",
      270,
      2.25,
      z + 15.44,
      9,
      1.45,
      "#ffcb48",
      "#161b2a",
    );
    sign(
      i ? "CHURCHGATE  •  WR" : "BORIVALI  •  WR",
      270,
      7.5,
      z + 71,
      12,
      2,
      "#153366",
    );
  }

  // Station halls and the footbridges above the two tracks.
  for (const z of stops) {
    for (const side of [-1, 1]) {
      const x = 270 + side * 36;
      r(x, 5.5, z - 24, 16, 11, 71, 0xb07553);
      walls.push({ x, z: z - 24, w: 16, d: 71, h: 11 });
      r(x, 11, z - 24, 17, 0.43, 72, 0xd5bc93);
      for (let j = 0; j < 15; j++) {
        r(x - side * 8.1, 5.8, z + 8 - j * 4.55, 0.21, 7.5, 3.7, dark);
        r(
          x - side * 8.23,
          4.6,
          z + 8 - j * 4.55,
          0.1,
          3.1,
          2.72,
          0xffce8c,
          true,
        );
      }
      for (let j = 0; j < 7; j++) palm(x + side * 11, z + 30 - j * 16);
    }
    r(270, 9, z - 27, 62, 0.53, 6, 0x385576);
    r(270, 12, z - 27, 62, 0.34, 6.4, 0x4b85a5);
    for (let j = 0; j < 24; j++)
      r(241 + j * 2.55, 10.6, z - 27, 0.15, 3, 6, 0x6c8297);
    walls.push({ x: 270, z: z - 27, w: 62, h: 12.2, d: 6, base: 8.7 });
    for (let j = -4; j < 5; j++) {
      const x = 232 + j * 2.9;
      r(x, 0.66, z + 51, 1.85, 0.81, 3.28, 0x151b21);
      r(x, 1.31, z + 51, 1.82, 0.66, 3, 0x33455c);
      r(x, 1.78, z + 51, 1.89, 0.33, 3.2, 0xffac20);
      r(x, 0.48, z + 52.68, 1.67, 0.2, 0.08, 0xffdb79, true);
    }
  }
  const neighbourhoods: T.InstancedMesh[] = [];
  for (let i = 0; i < 3; i++) {
    const b = new T.InstancedMesh(new T.BoxGeometry(), facade(i), 150);
    b.count = 0;
    neighbourhoods.push(b);
    scene.add(b);
  }
  const plot = new T.Object3D();
  function apartments(x: number, z: number, h: number) {
    const b = neighbourhoods[Math.abs(x + z) % 3];
    plot.position.set(x, h / 2, z);
    plot.scale.set(18, h, 16);
    plot.updateMatrix();
    b.setMatrixAt(b.count++, plot.matrix);
    r(x, h + 0.27, z, 18.8, 0.54, 16.8, 0xb9adb0);
    r(x, h + 1.51, z, 9, 2.5, 7, 0x596278);
    for (const side of [-1, 1])
      r(x + side * 8.7, h / 2, z, 0.8, h, 16.5, 0xafa7a0);
    walls.push({ x, z, w: 18, d: 16, h: h + 0.54 });
  }
  for (let x = 18; x < 376; x += 28)
    for (let z = -815; z < -540; z += 32) {
      if (
        (x < 160 && z > -790 && z < -596) ||
        (x > 215 && x < 340) ||
        Math.abs(z + 620) < 16 ||
        Math.abs(z + 782) < 16
      )
        continue;
      apartments(x, z, 16 + Math.abs((x * 29 + z * 7) % 37));
    }
  for (const x of [134, 162, 190, 216, 322])
    for (let z = -304; z < 318; z += 31) {
      if (
        (x <= 190 && z >= -5 && z <= 94) ||
        Math.abs(z - 154) < 20 ||
        Math.abs(z - 85) < 17 ||
        z > 294 ||
        (x === 322 && z > 130) ||
        (x === 216 && z > 120)
      )
        continue;
      apartments(x, z, 12 + Math.abs((x * 23 + z * 17) % 45));
    }
  // Street-facing food carts. Two service windows and a two-tone canopy per cart.
  const steam = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({
      color: 0xfff6d8,
      transparent: true,
      opacity: 0.19,
      depthWrite: false,
    }),
    carts.length * 4,
  );
  steam.frustumCulled = false;
  scene.add(steam);
  for (const [x, z, name, c] of carts) {
    r(x, 0.85, z, 1.8, 1.17, 3.9, c);
    r(x, 1.48, z, 2.24, 0.12, 4.15, 0xd9d5bf);
    for (const s of [-1, 1]) {
      r(x - 0.89, 2.05, z + s * 1.86, 0.075, 1.42, 0.09, dark);
      const tire = new T.Mesh(
        new T.CylinderGeometry(0.4, 0.4, 0.16, 14),
        new T.MeshStandardMaterial({ color: 0x202538 }),
      );
      tire.rotation.z = Math.PI / 2;
      tire.position.set(x - 0.98, 0.42, z + s * 1.37);
      scene.add(tire);
      r(x - 1.08, 0.43, z + s * 1.37, 0.05, 0.28, 0.28, 0xbabcbd);
    }
    for (let k = -4; k <= 4; k++) {
      r(x, 2.82, z + k * 0.46, 2.83, 0.16, 0.46, k % 2 ? c : 0xffedc2);
      r(x - 1.37, 2.64, z + k * 0.46, 0.1, 0.31, 0.46, k % 2 ? c : 0xffedc2);
      r(
        x - 0.63,
        1.64,
        z + k * 0.36,
        0.49,
        0.26,
        0.28,
        [0xd3481d, 0xffc55b, 0x8fbc4b][(k + 6) % 3],
      );
    }
    r(x, 2.42, z, 1.9, 0.08, 3.74, lit, true);
    sign(
      name,
      x - 1.46,
      3.14,
      z,
      4.16,
      0.75,
      "#541f2b",
      "#ffeda0",
      -Math.PI / 2,
    );
    walls.push({ x, z, w: 1.94, d: 4.1, h: 2.9 });
  }
  // Layered glass towers in Borivali and a stepped crown in Worli.
  function residence(x: number, z: number, h: number, w: number, skin: number) {
    r(x, h / 2, z, w, h, w, skin);
    walls.push({ x, z, w: w + 1, h: h + 1, d: w + 1 });
    for (let level = 2; level < h; level += 3.18) {
      r(x, level, z, w + 1.55, 0.21, w + 1.55, 0xd5cebf);
      for (const s of [-1, 1]) {
        r(x + s * (w * 0.5 + 0.2), level + 1, z, 0.14, 1.54, w - 0.3, 0x28465b);
        r(x, level + 1, z + s * (w * 0.5 + 0.2), w - 0.3, 1.54, 0.14, 0x2c455d);
        for (let k = -2; k <= 2; k++) {
          if (Math.sin(level * 31 + x + k * 3 + s) > 0.23)
            r(
              x + s * (w * 0.5 + 0.31),
              level + 1,
              z + k * w * 0.17,
              0.1,
              1.34,
              w * 0.146,
              lit,
              true,
            );
          if (Math.cos(level * 11 + z + k * 2 + s) > 0.27)
            r(
              x + k * w * 0.17,
              level + 1,
              z + s * (w * 0.5 + 0.31),
              w * 0.146,
              1.34,
              0.1,
              0xffdd9a,
              true,
            );
        }
      }
    }
    for (const s of [-1, 1])
      for (const k of [-1, 0, 1]) {
        r(
          x + s * (w * 0.5 + 0.37),
          h / 2,
          z + k * w * 0.49,
          0.67,
          h + 1,
          0.8,
          0xaca9a4,
        );
        r(
          x + k * w * 0.49,
          h / 2,
          z + s * (w * 0.5 + 0.37),
          0.76,
          h + 1,
          0.68,
          0xe1caaa,
        );
      }
    r(x, h + 0.46, z, w + 1.62, 1, w + 1.62, 0xd6cdb9);
    r(x, h + 1.36, z, w * 0.6, 1.2, w * 0.62, dark);
  }
  for (let j = 0; j < 6; j++)
    residence(
      68 + 35 * (j % 3),
      -746 + Math.floor(j / 3) * 48,
      68 + (j % 3) * 7,
      20,
      0x797777,
    );
  r(103, 2, -672, 114, 4, 16, 0x324652);
  sign(
    "SKY CITY   •   BORIVALI",
    103,
    2.6,
    -663.92,
    23,
    2.9,
    "#142d3e",
    "#ffdd9b",
  );
  walls.push({ x: 103, z: -672, w: 114, d: 16, h: 4 });
  for (let i = 0; i < 3; i++)
    residence(147 + i * 27, 16 + i * 12, 71 + i * 7, 18, 0x55536a);
  sign("WORLD TOWERS", 174, 13, 37.96, 17, 2.3, "#202837", "#ffcc7e");
  for (const z of [-620, -782, 85, 314]) {
    r(188, 0.025, z, 133, 0.05, 11, 0x343443);
    for (let j = 0; j < 11; j++) {
      const x = 125 + 12 * j;
      r(x, 0.067, z, 5, 0.028, 0.21, 0xffcd72);
      palm(x, z + 8);
    }
  }
  for (let i = 0; i < 24; i++) palm(25 + i * 9, -658);
  for (const [x, z, name, bg] of [
    [roadX(255, 26), 255, "GAYLORD", "#165445"],
    [roadX(293, 25), 293, "LEOPOLD CAFE", "#7d2020"],
    [roadX(313, 26), 313, "CAFE MONDEGAR", "#193958"],
  ] as const) {
    r(x, 4.1, z, 17, 8.2, 14, 0xb97759);
    walls.push({ x, z, w: 17.6, d: 14, h: 8.5 });
    r(x - 8.61, 3, z, 0.28, 5.8, 13, dark);
    for (let k = -2; k <= 2; k++) {
      r(x - 8.8, 2, z + 2.56 * k, 0.22, 3.23, 2.29, lit, true);
      r(x - 8.99, 1.94, z + 2.56 * k, 0.12, 3.15, 0.08, dark);
    }
    for (const side of [-1, 1]) {
      const tz = z + side * 4.5,
        tx = x - 11.2;
      r(tx, 1, tz, 1.32, 0.1, 1.32, 0xffd38a);
      r(tx, 0.5, tz, 0.16, 1, 0.16, dark);
      for (const offset of [-1, 1]) {
        r(tx, 0.55, tz + offset, 0.62, 0.11, 0.62, 0xa83b25);
        r(tx, 0.25, tz + offset, 0.28, 0.5, 0.28, dark);
      }
      walls.push({ x: tx, z: tz, w: 1.35, d: 2.6, h: 1 });
    }
    sign(name, x - 8.92, 5.05, z, 11.5, 1.96, bg, "#fff0aa", -Math.PI / 2);
    for (let j = -6; j <= 6; j++)
      r(
        x - 9.68,
        3.68,
        z + j * 1.07,
        2.4,
        0.18,
        1.07,
        j % 2 ? 0xbb4234 : 0xf7e0c1,
      );
  }
  // Clock tower inspired by Rajabai, looking out over the eastern neighbourhood.
  r(204, 21, 154, 12, 42, 12, 0xa36f50);
  walls.push({ x: 204, z: 154, w: 13, d: 13, h: 59 });
  for (let k = 0; k < 7; k++) r(204, 4 + k * 6, 154, 13, 0.48, 13, 0xf4c889);
  for (let k = 0; k < 8; k++)
    r(204, 42 + k * 1.56, 154, 13 - k * 1.47, 1.58, 13 - k * 1.47, 0xb88858);
  r(204, 56, 154, 0.26, 8, 0.26, 0xf6d5a2);
  const hands: T.Mesh[] = [];
  const dial = new T.Mesh(
    new T.CircleGeometry(4.2, 40),
    new T.MeshBasicMaterial({ color: lit }),
  );
  dial.position.set(204, 34, 160.1);
  scene.add(dial);
  for (const length of [2.28, 3.67]) {
    const hand = new T.Mesh(
      new T.BoxGeometry(0.25, length, 0.12).translate(0, length / 2, 0),
      new T.MeshBasicMaterial({ color: dark }),
    );
    hand.position.set(204, 34, 160.32);
    hands.push(hand);
    scene.add(hand);
  }
  let area = -1,
    nextPA = 0,
    lastTime = 0;
  return (time: number, p: T.Vector3, indoors: boolean) => {
    for (let i = 0; i < steam.count; i++) {
      const [x, z] = carts[i % 8],
        a = (time * 0.78 + Math.floor(i / 8) * 0.25) % 1;
      plot.position.set(
        x - 0.81 + a * 0.28,
        1.81 + a * 0.6,
        z - 0.69 + Math.sin(i + time) * 0.15,
      );
      plot.scale.setScalar(0.04 + a * 0.14);
      plot.updateMatrix();
      steam.setMatrixAt(i, plot.matrix);
    }
    steam.instanceMatrix.needsUpdate = true;
    hands[0].rotation.z = (-clock.minutes * Math.PI) / 360;
    hands[1].rotation.z = (-clock.minutes * Math.PI) / 30;
    for (const train of trains) train(time);
    const trainsAt = boards.map((update) => update());
    const station =
      indoors || p.y > 57
        ? -1
        : p.y < 25 && Math.hypot(p.x - 270, p.z + 686) < 80
          ? 0
          : p.y < 25 && Math.hypot(p.x - 270, p.z - 206) < 80
            ? 1
            : p.z < -334 && p.z > -534 && p.x > 40 && p.x < 385
              ? 2
              : -1;
    const panel = document.getElementById("pa")!;
    if (station !== area || Math.abs(lastTime - clock.minutes) > 6) {
      stopPA();
      area = station;
      nextPA = 0;
      panel.hidden = true;
    }
    lastTime = clock.minutes;
    if (area >= 0 && time >= nextPA) {
      const row = trainsAt[area];
      panel.textContent =
        stations[area] +
        "   •   " +
        row.time +
        "   " +
        row.id +
        "   →   " +
        row.to;
      panel.hidden = false;
      nextPA = time + 24;
      announce(row.id);
    }
    if (
      time > nextPA - 15 ||
      (area >= 0 && !panel.textContent?.includes(trainsAt[area].id))
    )
      panel.hidden = true;
  };
}
