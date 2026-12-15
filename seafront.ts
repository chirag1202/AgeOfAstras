import { stageFlight, stageTexture } from "./warmup";
import * as T from "three";
import { bay, bearing, roadX, seaEdge } from "./bay";
import { carts } from "./mumbai";
import { plantTrees } from "./trees";
import { gridPower, type Wall } from "./city";
import { aura } from "./armor";

type Sign = (
  label: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  bg: string,
  fg: string,
  a: number,
) => void;
const cream = 0xffedc5,
  bronze = 0x423832,
  teal = 0x16646c;
const corners = (r: number) => {
  const shape = new T.Shape();
  shape.moveTo(-0.5 + r, -0.5);
  for (let j = 0; j < 4; j++) {
    const a = ((j - 1) * Math.PI) / 2;
    shape.absarc(
      j === 0 || j === 1 ? 0.5 - r : r - 0.5,
      j === 0 || j === 3 ? r - 0.5 : 0.5 - r,
      r,
      a,
      a + Math.PI / 2,
      false,
    );
  }
  shape.closePath();
  const g = new T.ExtrudeGeometry(shape, {
    bevelEnabled: false,
    depth: 1,
    curveSegments: 3,
  });
  g.translate(0, 0, -0.5).rotateX(-Math.PI / 2);
  return g;
};
function pavement(road: boolean) {
  const paint = document.createElement("canvas");
  paint.width = paint.height = 512;
  const c = paint.getContext("2d")!;
  const tile = road ? 512 : 64;
  for (let i = 0; i < 512; i += tile)
    for (let j = 0; j < 512; j += tile) {
      c.fillStyle = road
        ? "#474952"
        : i === 0 || i === 448 || j % 256 === 0
          ? "#a39486"
          : "#c7b7a8";
      c.fillRect(i, j, tile, tile);
      c.strokeStyle = road ? "#41434d" : "#7c7269";
      c.lineWidth = 1.5;
      c.strokeRect(i, j, tile, tile);
    }
  const img = c.getImageData(0, 0, 512, 512);
  let seed = 1337;
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const q = (seed / 2147483647 - 0.5) * (road ? 43 : 25);
    for (let j = 0; j < 3; j++) img.data[i + j] += q;
  }
  c.putImageData(img, 0, 0);
  if (road)
    for (const x of [40, 107, 171, 234, 278, 341, 405, 472]) {
      const g = c.createLinearGradient(x - 23, 0, x + 23, 0);
      g.addColorStop(0, "#0a121d00");
      g.addColorStop(0.5, "#0a121d38");
      g.addColorStop(1, "#0a121d00");
      c.fillStyle = g;
      c.fillRect(x - 23, 0, 46, 512);
    }
  const map = new T.CanvasTexture(paint);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 8;
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({ map, roughness: road ? 0.78 : 0.94 });
}
export function seafront(
  scene: T.Scene,
  walls: Wall[],
  sign: Sign,
  weather: {
    night: { value: number };
    rain: { value: number };
    day: { value: number };
  },
) {
  let seed = 841;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const geometry = new T.Object3D(),
    ink = new T.Color();
  const plaster = new T.MeshStandardMaterial({ roughness: 0.87 });
  const amber = new T.MeshStandardMaterial({ emissive: 0xffa343 });
  const darkWindows = new T.MeshStandardMaterial({
    roughness: 0.25,
    metalness: 0.22,
  });
  function batch(
    g: T.BufferGeometry,
    max: number,
    material: T.Material = plaster,
    shadows = false,
  ) {
    const m = new T.InstancedMesh(g, material, max);
    m.count = 0;
    m.castShadow = shadows;
    if (max >= 1000) m.userData.cellSize = 96;
    m.receiveShadow = true;
    scene.add(m);
    if (material.transparent) stageFlight(m);
    return (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      c: number,
      a = 0,
      tilt = 0,
      roll = 0,
    ) => {
      if (m.count >= max) throw Error("Seafront batch capacity");
      geometry.position.set(x, y, z);
      geometry.scale.set(w, h, d);
      geometry.rotation.set(tilt, a, roll, "YXZ");
      geometry.updateMatrix();
      m.setMatrixAt(m.count, geometry.matrix);
      m.setColorAt(m.count++, ink.setHex(c));
    };
  }
  const slab = batch(corners(0.19), 1500, plaster, true),
    solid = batch(new T.BoxGeometry(), 6500, plaster, true),
    detail = batch(new T.BoxGeometry(), 8200),
    window = batch(new T.BoxGeometry(), 3600, darkWindows),
    glow = batch(new T.BoxGeometry(), 2100, amber),
    round = batch(new T.CylinderGeometry(0.5, 0.5, 1, 16), 1250, plaster, true);
  const rock = batch(new T.CylinderGeometry(0.25, 0.38, 1, 7), 4600),
    globe = batch(new T.SphereGeometry(0.5, 10, 8), 160, amber);
  const rail = batch(corners(0.188), 1100),
    road = pavement(true),
    pavers = pavement(false);
  const trees: [number, number, number, number][] = [];
  function strip(
    a: number,
    b: number,
    y: number,
    material: T.Material,
    repeat: number,
  ) {
    const vertices: number[] = [],
      uv: number[] = [],
      idx: number[] = [];
    let distance = 0;
    for (let i = 0; i <= 248; i++) {
      const z = 90 + i;
      distance += 1 / Math.cos(bearing(z));
      vertices.push(roadX(z, a), y, z, roadX(z, b), y, z);
      uv.push(0, distance / repeat, (b - a) / repeat, distance / repeat);
      const k = i * 2;
      if (i) idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
    }
    const g = new T.BufferGeometry();
    g.setIndex(idx);
    g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = new T.Mesh(g, material);
    m.receiveShadow = true;
    scene.add(m);
  }
  strip(-6.5, 6.5, 0.063, road, 13);
  strip(-14.6, -6.5, 0.079, pavers, 6.2);
  strip(6.5, 15, 0.078, pavers, 6.2);
  const bulbs: number[] = [],
    pools: number[] = [];
  for (let z = 90; z < 338; z++) {
    const f = z + 0.5,
      angle = bearing(f),
      len = 1.035 / Math.cos(angle),
      x = seaEdge(f);
    const junction = [106, 187, 249, 276, 324].some((j) => Math.abs(j - f) < 5);
    // Backfill the inland side under the curved road.
    detail((x + 115) / 2, -0.98, f, 115 - x, 1.96, 1.005, 0x978f88);
    for (const s of [-1, 1]) {
      if (s === 1 && junction) continue;
      detail(
        roadX(f, s * 6.48),
        0.146,
        f,
        0.31,
        0.18,
        len,
        z % 4 < 2 ? 0x282b31 : 0xffc144,
        angle,
      );
      detail(roadX(f, s * 6.08), 0.078, f, 0.092, 0.012, len, 0xe4e0d2, angle);
      if (z % 5 < 2)
        detail(
          roadX(f, s * 3.28),
          0.078,
          f,
          0.113,
          0.012,
          len,
          0xe3e4dc,
          angle,
        );
    }
    if (!junction) {
      detail(
        bay(f),
        0.168,
        f,
        0.43,
        0.24,
        len,
        z % 4 < 2 ? 0x32333a : 0xe4d7c7,
        angle,
      );
      if (z % 4 === 0)
        glow(bay(f), 0.316, f, 0.17, 0.08, 0.16, 0xffbd51, angle);
    }
    if (z % 9 === 0)
      for (let j = 0; j < 6; j++)
        detail(
          roadX(f, 5.76) + 0.078 * j,
          0.08,
          f,
          0.045,
          0.01,
          0.71,
          0x1c2328,
          angle,
        );
    solid(x, 0.058, f, 0.65, 1.32, len, 0x837568, angle);
    detail(x, 0.738, f, 0.81, 0.095, len, 0xd7bda0, angle);
    if (z % 3 === 0) detail(x, 0.764, f, 0.84, 0.055, 0.042, bronze, angle);
    for (let i = 0; i < 3; i++) {
      const az = rand() * 6.28,
        sz = 0.87 + 0.41 * rand(),
        rx = x - (0.53 + i * 0.88) / Math.cos(angle),
        rz = f + rand() * 0.7,
        ry = 0.051 - i * 0.325 + rand() * 0.21;
      const tone = [0x837f7b, 0x716f6b, 0x626266, 0x89857c][
        Math.floor(rand() * 4)
      ];
      for (let k = 0; k < 4; k++) {
        const dir = az + (Math.PI * 2 * k) / 3,
          lean = k === 3 ? 0.22 : 1.91;
        rock(
          rx + Math.sin(dir) * Math.sin(lean) * sz * 0.34,
          ry + Math.cos(lean) * sz * 0.34,
          rz + Math.cos(dir) * Math.sin(lean) * sz * 0.34,
          sz,
          sz,
          sz,
          tone,
          dir,
          lean,
        );
      }
    }
    if (z % 9 === 0) {
      const px = roadX(z, -13.75);
      round(px, 2.16, z, 0.098, 4.32, 0.098, bronze);
      round(px, 0.52, z, 0.225, 1.04, 0.225, bronze);
      round(px, 4.24, z, 0.39, 0.13, 0.39, bronze);
      globe(px, 4.53, z, 0.48, 0.58, 0.48, 0xffeaca);
      bulbs.push(px, 4.53, z);
      pools.push(roadX(z, -11), 0.095, z);
    }
    if (z % 18 === 0) {
      const px = roadX(z, -6.94);
      round(px, 3.22, z, 0.127, 6.44, 0.127, 0x36464c);
      detail(px + 0.93, 6.35, z, 2.05, 0.087, 0.087, 0x525860, 0, 0, 0.23);
      glow(px + 2, 6.57, z, 1.01, 0.115, 0.34, 0xffe5a5);
      bulbs.push(px + 2, 6.57, z);
    }
    if (z % 13 === 0) {
      trees.push([roadX(z, -7.64), z, 0.84 + rand() * 0.27, 0]);
      round(roadX(z, -7.64), 0.11, z, 1.38, 0.08, 1.38, 0x513d32);
    }
    if (z % 16 === 0 && !junction && (z < 170 || z > 204))
      trees.push([
        roadX(z, 11.65),
        z,
        0.76 + rand() * 0.29,
        z % 32 === 0 ? 1 : 0,
      ]);
  }
  for (const j of [106, 187, 249, 276, 324]) {
    const x = bay(j);
    const start = j === 187 ? 32 : x;
    detail((start + 110) / 2, 0.063, j, 110 - start, 0.038, 9.1, 0x464755);
    for (let s = start - x + 8; s < 109 - x; s += 5)
      detail(x + s, 0.091, j, 2, 0.015, 0.123, cream);
    for (let n = -6; n <= 6; n++)
      detail(
        roadX(j, n * 0.9),
        0.097,
        j,
        0.44,
        0.02,
        2.3,
        0xe7dfca,
        bearing(j),
      );
  }

  // Slatted benches face the water. Keep the middle of the walkway open.
  for (let z = 121; z < 335; z += 18) {
    const a = bearing(z),
      x = roadX(z, -12.69);
    for (const k of [-1, 1])
      solid(
        x + k * 0.81 * Math.sin(a),
        0.31,
        z + k * 0.81 * Math.cos(a),
        0.51,
        0.46,
        0.109,
        bronze,
        a,
      );
    for (let k = 0; k < 4; k++) {
      detail(x + (k - 1.5) * 0.137, 0.549, z, 0.121, 0.077, 2.17, 0x94502e, a);
      detail(x + 0.255, 0.68 + k * 0.124, z, 0.086, 0.104, 2.17, 0x915134, a);
    }
    walls.push({
      x,
      z,
      w: 0.58 + 1.51 * Math.abs(Math.sin(a)),
      d: 2.12 * Math.cos(a),
      h: 1.1,
    });
  }
  for (const [x, z] of carts) {
    for (let j = 0; j < 3; j++) {
      const u = z - 0.95 + j * 0.89;
      round(x + 0.28, 1.719, u, 0.65, 0.36, 0.65, 0xbcbcc2);
      round(x + 0.28, 1.9, u, 0.716, 0.053, 0.716, 0x77787a);
      round(x + 0.28, 1.948, u, 0.14, 0.081, 0.14, bronze);
      detail(x + 0.47, 1.988, u, 0.061, 0.576, 0.046, 0xc3cacd, 0, 0.58);
      for (let k = 0; k < 6; k++)
        round(
          x - 0.62 + 0.12 * Math.cos(k),
          1.8,
          u + 0.28 * Math.sin(k),
          0.121,
          0.15,
          0.121,
          [0xffca44, 0x91b738, 0xde4a31][j],
        );
    }
  }
  // Deco upper storeys and shaded side galleries above the restaurants.
  for (const [z, offset, floors, color] of [
    [255, 26, 3, 0xf3cd99],
    [293, 25, 4, 0xedac89],
    [313, 26, 3, 0xe7d9b9],
  ]) {
    const x = roadX(z, offset),
      roof = 8 + floors * 3;
    slab(x, 8 + floors * 1.5, z, 16.89, floors * 3, 14, color);
    walls.push({ x, z, w: 17.6, d: 14, h: roof + 0.42 });
    for (let j = 0; j <= floors; j++) {
      const y = 8 + 3 * j;
      slab(x, y, z, 18.77, 0.33, 15.78, cream);
      rail(x, y + 0.24, z, 18.6, 0.17, 15.7, teal);
      if (j === floors) break;
      for (let k = -2; k <= 2; k++) {
        window(x - 8.49, y + 1.68, z + k * 2.05, 0.152, 1.99, 1.63, 0x284557);
        detail(x - 8.6, y + 1.66, z + k * 2.05, 0.1, 2.13, 0.09, cream);
      }
      for (const sign of [-1, 1])
        for (let k = -2; k <= 2; k++) {
          const u = x + k * 2.58,
            v = z + sign * 7.03;
          (k === j ? glow : window)(u, y + 1.59, v, 1.93, 1.88, 0.15, 0x284557);
          detail(u, y + 1.59, v + sign * 0.1, 0.096, 1.88, 0.11, cream);
        }
    }
    for (const sign of [-1, 1]) {
      for (let k = -2; k <= 2; k++) {
        const u = x + k * 2.94,
          v = z + sign * 7.04;
        window(u, 3.07, v, 2.1, 4.1, 0.17, 0x25465c);
        detail(u, 5.37, v + sign * 0.37, 2.43, 0.23, 1.03, teal);
      }
      for (let k = -1; k <= 1; k++)
        trees.push([x + k * 6, z + sign * 9.1, 0.74, 1]);
    }
    round(x + 2, roof + 1.42, z, 3, 2.53, 3, 0x3a3832);
    slab(x - 3, roof + 1.39, z, 5, 2.63, 5, color);
  }
  for (const z of [229, 240, 259, 268, 286, 305, 317]) {
    const x = roadX(z, 42);
    slab(x, 0.19, z, 15, 0.34, 6.8, cream);
    slab(x, 0.38, z, 14.7, 0.1, 6.5, 0x648044);
    for (const k of [-1, 0, 1]) trees.push([x + 5 * k, z, 1.04, 1]);
  }
  for (const z of [146, 223, 305]) {
    const x = roadX(z, -7.2);
    round(x, 1.59, z, 0.092, 3.18, 0.092, bronze);
    sign(
      "मरीन ड्राइव्ह   •   MARINE DRIVE",
      x,
      3.16,
      z + 0.086,
      4.6,
      0.84,
      "#065652",
      "#fffcdf",
      0,
    );
    sign(
      "मरीन ड्राइव्ह   •   MARINE DRIVE",
      x,
      3.16,
      z - 0.086,
      4.6,
      0.84,
      "#065652",
      "#fffcdf",
      Math.PI,
    );
  }
  const plaza = new T.Mesh(
    new T.PlaneGeometry(18, 10).rotateX(-Math.PI / 2),
    pavers,
  );
  const uv = plaza.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 1.67);
  plaza.position.set(23, 0.089, 187);
  plaza.receiveShadow = true;
  scene.add(plaza);
  stageFlight(plaza);
  stageTexture(pavers.map!);
  stageTexture(road.map!);
  for (const z of [181, 188, 190])
    round(6.88, 0.539, z, 0.18, 0.92, 0.18, bronze);
  for (const z of [119, 163, 209, 263, 299]) {
    slab(roadX(z, -1.83), 0.068, z, 1.34, 0.006, 2.69, 0x36373d, bearing(z));
  }
  const lamps = new T.BufferGeometry();
  lamps.setAttribute("position", new T.Float32BufferAttribute(bulbs, 3));
  const lights = new T.PointsMaterial({
    map: aura,
    color: 0xffb456,
    size: 4.8,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const lanterns = new T.Points(lamps, lights);
  scene.add(lanterns);
  stageFlight(lanterns);
  stageTexture(aura);
  const spread = new T.MeshBasicMaterial({
    map: aura,
    color: 0xffb96d,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
  });
  const pool = batch(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    40,
    spread,
  );
  for (let i = 0; i < pools.length; i += 3)
    pool(pools[i], pools[i + 1], pools[i + 2], 9, 1, 13, 0xffffff);
  // Streamline Moderne apartments. Continuous balcony rails wrap the corners.
  const styles = [
    [0xffdfa3, 0x976047],
    [0xffedcf, 0x287985],
    [0xf4b397, 0x954e47],
    [0xd6e2cd, 0x347575],
    [0xffebba, 0xb25836],
  ];
  const names = [
    "SEA VIEW",
    "RIVIERA",
    "SUNSHINE",
    "OCEANIC",
    "KAPUR MAHAL",
    "KEVAL MAHAL",
    "ZAVER MAHAL",
    "SOONA MAHAL",
    "SEA GREEN",
    "BAY HOUSE",
  ];
  function block(i: number, z: number, d: number, floors: number) {
    const [wall, accent] = styles[i % styles.length],
      landmark = i === 7;
    const a = bearing(z),
      co = Math.cos(a),
      si = Math.sin(a),
      x = roadX(z, 23.9),
      w = 13.5;
    const at = (
      b: typeof slab,
      dx: number,
      y: number,
      dz: number,
      W: number,
      H: number,
      D: number,
      color: number,
      angle = 0,
      tilt = 0,
      roll = 0,
    ) =>
      b(
        x + dx * co + dz * si,
        y,
        z - dx * si + dz * co,
        W,
        H,
        D,
        color,
        a + angle,
        tilt,
        roll,
      );
    const roof = 3.76 + floors * 3.1;
    slab(x, roof / 2, z, w, roof, d, wall, a);
    // Short overlapping boxes follow the rotated footprint without blocking the footpath.
    for (let j = -2; j <= 2; j++) {
      const k = (d * j) / 5;
      walls.push({
        x: x + k * si,
        z: z + k * co,
        w: w * co + d * 0.19 * Math.abs(si),
        d: d * 0.21 * co + w * 0.38 * Math.abs(si),
        h: roof + 0.33,
      });
    }
    for (const s of [-1, 1]) {
      at(window, -6.81, 1.56, s * d * 0.236, 0.21, 2.76, d * 0.277, 0x203848);
      for (let k = 0; k < 5; k++)
        at(
          detail,
          -6.99,
          1.56,
          s * (d * 0.102 + k * d * 0.066),
          0.14,
          2.95,
          0.14,
          cream,
        );
      at(solid, -7.28, 3.09, s * d * 0.236, 2.08, 0.25, d * 0.361, accent);
      for (let k = 0; k < 14; k++)
        at(
          detail,
          -8.31,
          2.936,
          s * (d * 0.07 + d * k * 0.025),
          0.128,
          0.31,
          d * 0.025,
          k % 2 ? cream : accent,
        );
    }
    at(window, -6.79, 1.46, 0, 0.17, 2.92, 2.35, 0x132737);
    at(slab, -7.53, 0.136, 0, 2.79, 0.23, 3.14, 0xb0a28e);
    for (let f = 0; f < floors; f++) {
      const y = 3.61 + f * 3.1;
      at(slab, 0, y, 0, w + 2.45, 0.266, d + 2.35, cream);
      at(rail, 0, y + 0.237, 0, w + 2.49, 0.154, d + 2.39, accent);
      at(rail, 0, y + 0.42, 0, w + 2.13, 0.333, d + 2.08, wall);
      for (let n = 0; n < 2; n++)
        at(
          rail,
          0,
          y + 0.722 + n * 0.219,
          0,
          w + 2.2,
          0.048,
          d + 2.14,
          n ? accent : cream,
        );
      for (let k = -5; k <= 5; k++) {
        at(detail, -7.93, y + 0.69, k * d * 0.078, 0.064, 0.54, 0.074, accent);
      }
      // Recessed bays and alternating blinds.
      for (const s of [-1, 1]) {
        for (const dz of [-0.272, -0.136, 0.136, 0.272]) {
          const frame = s === -1 ? -6.79 : 6.79;
          const shade = rand() > 0.67;
          at(detail, frame, y + 1.83, dz * d, 0.18, 1.93, d * 0.125, cream);
          at(
            shade ? glow : window,
            frame + s * 0.105,
            y + 1.78,
            dz * d,
            0.108,
            1.67,
            d * 0.112,
            shade ? 0xdfb080 : 0x25465c,
          );
          at(
            detail,
            frame + s * 0.175,
            y + 1.78,
            dz * d,
            0.084,
            1.66,
            0.062,
            bronze,
          );
          if (rand() < 0.59)
            for (let k = 0; k < 4; k++)
              at(
                detail,
                frame + s * 0.153,
                y + 2.491 - k * 0.092,
                dz * d,
                0.09,
                0.076,
                d * 0.113,
                0x847c6a,
              );
          if (rand() < 0.31)
            at(
              detail,
              frame + s * 0.32,
              y + 0.531,
              dz * d,
              0.52,
              0.56,
              0.91,
              0xe1dcd1,
            );
        }
        for (let j = -2; j <= 2; j++)
          at(
            window,
            j * 1.82,
            y + 1.8,
            s * (d * 0.5 + 0.039),
            1.41,
            1.63,
            0.13,
            0x30495e,
          );
        for (let j = 0; j < 2; j++) {
          const u = (j + 0.45) * 0.58;
          const dx = -w * 0.31 - Math.cos(u) * (w * 0.19 + 0.05),
            dz = s * (d * 0.31 + Math.sin(u) * (d * 0.19 + 0.05));
          at(window, dx, y + 1.82, dz, 0.169, 1.61, 1.22, 0x284257, s * u);
        }
      }
      if ((i + f) % 3 === 1) {
        for (let j = 0; j < 3; j++)
          at(
            detail,
            -7.99,
            y + 0.62,
            d * 0.19 + j * 0.69,
            0.061,
            0.81 + 0.13 * j,
            0.635,
            [0x9f3242, 0xede2c5, 0x327a82][j],
          );
      }
      if (f % 2 === 0) {
        const pos = -d * 0.199;
        at(detail, -7.62, y + 0.96, pos, 0.52, 0.48, 1.54, 0x97593b);
        for (let v = 0; v < 4; v++)
          at(
            round,
            -7.59,
            y + 1.23,
            pos - 0.6 + v * 0.375,
            0.42,
            0.33 + rand() * 0.34,
            0.42,
            0x32603e,
          );
      }
    }
    at(slab, 0, roof, 0, w + 1.86, 0.39, d + 1.71, cream);
    at(slab, 0, roof + 0.32, 0, w + 0.71, 0.27, d + 0.63, accent);
    at(solid, -7.05, roof * 0.56, 0, 1.04, roof * 1.12, 2.52, accent);
    for (let s = -1; s <= 1; s++)
      at(
        solid,
        -7.69,
        roof * 0.59,
        s * 0.641,
        0.29,
        roof * 1.128 - Math.abs(s) * 0.91,
        0.196,
        cream,
      );
    for (let j = 0; j < floors; j++) {
      const h = 5.15 + j * 3.1;
      at(round, -7.91, h, 0, 0.99, 0.117, 0.99, cream, 0, 0, Math.PI / 2);
      at(round, -7.99, h, 0, 0.744, 0.071, 0.744, 0x233944, 0, 0, Math.PI / 2);
    }
    at(solid, -8.01, 3.51, 0, 0.5, 1.017, 6.19, accent);
    sign(
      names[i],
      x - 8.29 * co,
      3.51,
      z + 8.29 * si,
      5.91,
      0.89,
      "#153539",
      "#ffe8b3",
      a - Math.PI / 2,
    );
    walls.push({ x: x + co, z: z - si, w: 4, d: 4.4, h: roof + 2.5 });
    at(slab, 1, roof + 1.35, 0, 4, 2.3, 4.4, wall);
    for (const s of [-1, 1]) {
      at(round, 3.6, roof + 1.235, s * d * 0.245, 1.86, 1.47, 1.86, 0x39383d);
      at(round, 3.6, roof + 2.03, s * d * 0.245, 1.92, 0.14, 1.92, 0x242731);
    }
    if (landmark || i === 1) {
      walls.push({
        x: x - 3.8 * co,
        z: z + 3.8 * si,
        w: 5.8,
        d: 5.8,
        h: roof + 3.96,
      });
      at(round, -3.8, roof + 1.81, 0, 6.21, 3.55, 6.21, 0x224857);
      for (let j = 0; j < 16; j++)
        at(
          detail,
          -3.8 + 3.1 * Math.cos(j * 0.3927),
          roof + 1.81,
          3.1 * Math.sin(j * 0.3927),
          0.17,
          3.61,
          0.19,
          cream,
        );
      for (const h of [0, 3.38, 3.84])
        at(
          round,
          -3.8,
          roof + h,
          0,
          7.36,
          0.251,
          7.36,
          h === 3.38 ? accent : cream,
        );
      at(round, -3.8, roof + 5.95, 0, 0.09, 4.22, 0.09, bronze);
    }
  }
  [
    [98, 13, 4],
    [120, 15, 5],
    [137, 16, 4],
    [154, 15, 5],
    [172, 16, 5],
    [201, 16, 6],
    [218, 16, 5],
    [236, 16, 5],
  ].forEach(([z, d, h], i) => block(i, z, d, h));
  const sway = plantTrees(scene, trees, weather.rain);
  return (t: number, camera: T.Camera) => {
    const dusk =
      (0.45 + 0.55 * weather.night.value - 0.39 * weather.day.value) *
      gridPower.value;
    amber.emissiveIntensity = dusk * 1.36;
    lights.opacity = dusk;
    spread.opacity = dusk * 0.98;
    sway(t, camera);
  };
}
