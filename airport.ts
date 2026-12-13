import { deck } from "./surfaces";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Block, Wall } from "./city";

// The jet's nose points along local +X. Bake the fixed pieces into a single mesh.
function airliner(livery: number, gear = true) {
  const parts: T.BufferGeometry[] = [];
  const white = 0xeff3f7,
    glass = 0x142a43;
  function add(source: T.BufferGeometry, c: number, x = 0, y = 0, z = 0) {
    const geo = source.index ? source.toNonIndexed() : source;
    geo.deleteAttribute("uv");
    geo.translate(x, y, z);
    const colors = new Float32Array(geo.attributes.position.count * 3);
    const shade = new T.Color(c);
    for (let i = 0; i < colors.length; i += 3) shade.toArray(colors, i);
    geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    parts.push(geo);
  }
  function panel(points: number[][], vertical: boolean, c: number) {
    const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
    const slab = new T.ExtrudeGeometry(shape, {
      depth: 0.18,
      bevelThickness: 0.06,
      bevelSize: 0.08,
      bevelSegments: 1,
    });
    if (!vertical) slab.rotateX(Math.PI / 2);
    add(slab, c, 0, vertical ? 0 : -0.16, vertical ? -0.09 : 0);
  }
  const profile = [
    [-15, 0.06],
    [-11, 0.97],
    [-6, 1.46],
    [8, 1.49],
    [10, 1.38],
    [11.7, 0.95],
    [13, 0.51],
    [13.4, 0.04],
  ];
  add(
    new T.LatheGeometry(
      profile.map(([x, r]) => new T.Vector2(r, x)),
      20,
    ).rotateZ(-Math.PI / 2),
    white,
  );
  add(
    new T.SphereGeometry(1, 16, 8).scale(1.27, 0.37, 1.13),
    glass,
    11.15,
    0.57,
    0,
  );
  panel(
    [
      [-14, 0.1],
      [-14.6, 5.9],
      [-12.9, 5.9],
      [-8, 0.3],
    ],
    true,
    livery,
  );
  for (const s of [-1, 1]) {
    panel(
      [
        [3, s * 0.6],
        [-4, s * 13.9],
        [-5.42, s * 14.1],
        [-2, s * 5],
        [-3.4, s * 0.6],
      ],
      false,
      white,
    );
    panel(
      [
        [-10, 0.35 * s],
        [-14, 5.4 * s],
        [-15, 5.4 * s],
        [-13, 0.4 * s],
      ],
      false,
      white,
    );
    add(
      new T.BoxGeometry(1.46, 1.38, 0.15).rotateX(s * 0.31),
      livery,
      -4.7,
      0.49,
      s * 14.15,
    );
    add(
      new T.CylinderGeometry(0.91, 0.71, 3.61, 18).rotateZ(-Math.PI / 2),
      livery,
      1.5,
      -1.14,
      4.4 * s,
    );
    add(
      new T.CylinderGeometry(0.77, 0.77, 0.08, 18).rotateZ(-Math.PI / 2),
      glass,
      3.35,
      -1.14,
      4.4 * s,
    );
    add(new T.BoxGeometry(16, 0.19, 0.09), livery, 1, -0.26, s * 1.445);
    for (let j = -7; j <= 9; j++)
      add(new T.BoxGeometry(0.36, 0.37, 0.09), glass, j, 0.31, 1.43 * s);
  }
  if (gear)
    for (const [x, z] of [
      [9, 0],
      [-2, 2],
      [-2, -2],
    ]) {
      add(new T.CylinderGeometry(0.12, 0.12, 1.94, 8), 0x738595, x, -1.19, z);
      add(
        new T.CylinderGeometry(0.37, 0.37, 0.55, 12).rotateX(Math.PI / 2),
        0x222634,
        x,
        -2.09,
        z,
      );
    }
  const geometry = mergeGeometries(parts)!;
  return new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.42,
      side: T.DoubleSide,
    }),
  );
}

export function buildAirport(scene: T.Scene, walls: Wall[], rect: Block) {
  const runway = -455;
  rect(210, -1.05, -432, 450, 2, 208, 0x485b45);
  rect(210, 0.014, runway, 416, 0.11, 30, 0x282f40);
  rect(210, 0.014, -383, 405, 0.095, 96, 0x6c7380);
  for (const s of [-1, 1]) {
    rect(210, 0.086, runway + s * 13, 411, 0.02, 0.2, 0xf0ead7);
    for (let x = 7; x <= 415; x += 6) {
      rect(x, 0.15, runway + s * 14, 0.45, 0.18, 0.33, 0xffedc4, true);
      rect(x, 0.12, -419 + s * 6, 0.33, 0.19, 0.32, 0x65bfff, true);
    }
    for (let j = 0; j < 9; j++)
      rect(
        210 + s * 192,
        0.09,
        runway - 10 + j * 2.5,
        14,
        0.025,
        1.15,
        0xfff7df,
      );
    rect(210 + s * 160, 0.05, -438, 14, 0.05, 23, 0x474d58);
  }
  for (let x = 30; x < 397; x += 10)
    rect(x, 0.098, runway, 5, 0.02, 0.36, 0xf6ecdc);
  rect(210, 0.09, -419, 379, 0.022, 0.23, 0xf4b42c);
  const silver = new T.MeshStandardMaterial({
    color: 0xebe7d9,
    side: T.DoubleSide,
  });
  const blue = new T.MeshStandardMaterial({ color: 0x235173, roughness: 0.29 });
  const cylinder = (
    x: number,
    y: number,
    z: number,
    r: number,
    base: number,
    h: number,
    m: T.Material,
  ) => {
    const mesh = new T.Mesh(new T.CylinderGeometry(r, base, h, 24), m);
    mesh.position.set(x, y, z);
    scene.add(mesh);
  };
  rect(204, 7, -354, 126, 14, 28, 0x244766);
  walls.push({ x: 204, z: -354, w: 132, d: 34, h: 19 });
  for (let j = -61; j <= 61; j += 3) {
    rect(204 + j, 7, -368.1, 0.23, 14, 0.42, 0xdedbd3);
    rect(204 + j, 7, -339.9, 0.23, 14, 0.42, 0xdedbd3);
  }
  for (const y of [3, 8, 13]) rect(204, y, -354, 127, 0.35, 29, 0xffd590, true);
  for (let j = -3; j <= 3; j++) {
    const x = 204 + j * 19;
    cylinder(x, 14, -354, 12, 2, 8, silver);
    const dome = new T.Mesh(
      new T.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      silver,
    );
    dome.scale.set(14, 3.25, 19);
    dome.position.set(x, 17, -354);
    scene.add(dome);
  }
  for (let j = 0; j < 4; j++) {
    const x = 150 + j * 36;
    rect(x, 3.6, -373, 3, 2.4, 11, 0xb0b7c4);
    rect(x, 0.095, -394, 0.21, 0.022, 39, 0xffc74c);
    const parked = airliner([0xe44c35, 0x2441ac, 0xec962b, 0x138880][j]);
    parked.position.set(x, 2.45, -391);
    parked.rotation.y = -Math.PI / 2;
    scene.add(parked);
  }
  cylinder(102, 17, -363, 3.5, 5, 34, silver);
  cylinder(102, 33, -363, 8, 3.5, 5, silver);
  cylinder(102, 37, -363, 8.7, 7.7, 4, blue);
  cylinder(102, 39.4, -363, 9, 9, 0.8, silver);
  cylinder(102, 42, -363, 0.29, 0.29, 6, silver);
  rect(102, 45, -363, 0.85, 0.85, 0.85, 0xff3a20, true);
  walls.push({ x: 102, z: -363, w: 15, d: 15, h: 39.8 });
  for (let i = 0; i < 5; i++) {
    const x = 310 + i * 21;
    rect(x, 5, -363, 18, 10, 25, 0xb6bbc2);
    rect(x, 4, -375.6, 15, 8, 0.15, 0x324051);
    walls.push({ x, z: -363, w: 18, d: 25, h: 10 });
  }
  const jets = [0x208888, 0xda4430, 0xe7a742, 0x3863ce, 0xc74625].map(
    (c, i) => {
      const mesh = airliner(c, i < 2);
      mesh.userData.moving = true;
      scene.add(mesh);
      return mesh;
    },
  );
  // Two offset circuits keep one departure or arrival visible over the field.
  const route = new T.CatmullRomCurve3(
    [
      [-280, 121],
      [-94, 41],
      [46, 3],
      [135, 2.6],
      [220, 2.6],
      [295, 5],
      [392, 40],
      [540, 112],
      [820, 174],
    ].map(([x, y]) => new T.Vector3(x, y, runway)),
    false,
    "catmullrom",
    0.22,
  );
  return (t: number) => {
    for (let i = 0; i < 2; i++) {
      const phase = (0.41 + t / 37 + i * 0.5) % 1;
      const jet = jets[i];
      const point = route.getPointAt(phase),
        direction = route.getTangentAt(phase);
      jet.position.copy(point);
      jet.position.y = Math.max(point.y, 2.57);
      jet.rotation.z = Math.atan2(direction.y, direction.x);
    }
    for (let i = 2; i < jets.length; i++) {
      const angle = t * 0.074 + i * 2.04,
        radius = 230 + (i - 2) * 98;
      const jet = jets[i];
      jet.position.set(
        33 + Math.sin(angle) * radius,
        101 + i * 8,
        -86 + Math.cos(angle) * radius,
      );
      jet.rotation.set(0, angle, -0.015, "YXZ");
      jet.rotateX(-0.18);
    }
    jets.forEach((jet, i) => {
      const { x, y, z } = jet.position;
      deck(500 + i, x, y + 1.48, z, 17, 2.13, jet.rotation.y);
      deck(510 + i, x, y, z, 4, 21, jet.rotation.y);
    });
  };
}
