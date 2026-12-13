import * as T from "three";
import { buildArmor } from "./armor";

export function makeHero(female: boolean) {
  const hero = new T.Group();
  const torso = new T.Group();
  hero.add(torso);

  const cloth = 0x101829,
    navy = 0x192741,
    gold = 0xf5b45c;
  const materials = new Map<number, T.MeshStandardMaterial>();
  function material(color: number) {
    if (!materials.has(color))
      materials.set(
        color,
        new T.MeshStandardMaterial({
          color,
          roughness: color === gold ? 0.31 : 0.63,
          metalness: color === gold ? 0.46 : 0.02,
          side: T.DoubleSide,
        }),
      );
    return materials.get(color)!;
  }
  function part(parent: T.Group, x: number, y: number, z: number) {
    const group = new T.Group();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  }
  const round = new T.SphereGeometry(1, 20, 14);
  function sculpt(
    parent: T.Group,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
    color: number,
  ) {
    const mesh = new T.Mesh(round, material(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(a, b, c);
    parent.add(mesh);
    return mesh;
  }
  // Each horizontal section describes height, width radius, depth radius and center offset.
  function form(parent: T.Group, sections: number[][], color: number) {
    const vertices: number[] = [],
      faces: number[] = [];
    const n = 32;
    sections.forEach(([y, xr, zr, z = 0], j) => {
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n,
          k = j * n + i,
          l = j * n + ((i + 1) % n);
        vertices.push(xr * Math.sin(a), y, z + zr * Math.cos(a));
        if (j) faces.push(k - n, l - n, k, l - n, l, k);
      }
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
    geo.setIndex(faces);
    geo.computeVertexNormals();
    parent.add(new T.Mesh(geo, material(color)));
  }
  function trim(
    parent: T.Group,
    pts: number[][],
    radius: number,
    color: number,
  ) {
    const curve = new T.CatmullRomCurve3(
      pts.map(([x, y, z]) => new T.Vector3(x, y, z)),
    );
    parent.add(
      new T.Mesh(
        new T.TubeGeometry(curve, 14, radius, 6, false),
        material(color),
      ),
    );
  }
  torso.position.y = 1;
  form(
    torso,
    [
      [-0.14, 0.14, 0.1],
      [-0.05, 0.21, 0.15],
      [0.1, 0.185, 0.133],
      [0.25, 0.209, 0.15],
      [0.43, 0.296, 0.181, -0.012],
      [0.52, 0.303, 0.162],
      [0.59, 0.25, 0.127],
      [0.65, 0.105, 0.107],
    ],
    navy,
  );
  form(
    torso,
    [
      [-0.016, 0.221, 0.16],
      [0.049, 0.215, 0.157],
    ],
    cloth,
  );
  form(
    torso,
    [
      [0.035, 0.218, 0.16],
      [0.049, 0.216, 0.157],
    ],
    gold,
  );
  sculpt(torso, 0, 0.01, -0.162, 0.049, 0.041, 0.013, gold);
  sculpt(torso, 0, 0.659, 0, 0.093, 0.124, 0.096, cloth);
  form(
    torso,
    [
      [0.565, 0.273, 0.17],
      [0.63, 0.19, 0.148],
      [0.687, 0.144, 0.124],
    ],
    cloth,
  );
  form(
    torso,
    [
      [0.655, 0.165, 0.138],
      [0.664, 0.161, 0.134],
    ],
    gold,
  );
  const head = part(torso, 0, 0.84, -0.02);
  const legs: T.Group[] = [],
    arms: T.Group[] = [],
    knees: T.Group[] = [],
    elbows: T.Group[] = [];
  for (const s of [-1, 1]) {
    trim(
      torso,
      [
        [0, 0.312, -0.18],
        [s * 0.098, 0.449, -0.198],
        [s * 0.248, 0.541, -0.115],
      ],
      0.014,
      gold,
    );
    trim(
      torso,
      [
        [0, 0.38, -0.205],
        [s * 0.072, 0.478, -0.196],
        [s * 0.185, 0.538, -0.154],
      ],
      0.006,
      0xf1c891,
    );
    const leg = part(hero, s * 0.112, 0.975, 0);
    legs.push(leg);
    form(
      leg,
      [
        [-0.475, 0.071, 0.077],
        [-0.354, 0.085, 0.094, -0.008],
        [-0.185, 0.109, 0.119],
        [-0.06, 0.111, 0.126],
        [0.07, 0.09, 0.106],
      ],
      cloth,
    );
    const knee = part(leg, 0, -0.45, 0);
    knees.push(knee);
    form(
      knee,
      [
        [-0.474, 0.059, 0.073],
        [-0.351, 0.056, 0.068],
        [-0.19, 0.085, 0.094, 0.018],
        [-0.05, 0.073, 0.079],
        [0.035, 0.073, 0.08],
      ],
      navy,
    );
    form(
      knee,
      [
        [-0.158, 0.086, 0.101, 0.016],
        [-0.141, 0.086, 0.1, 0.016],
      ],
      gold,
    );
    sculpt(knee, 0, -0.454, -0.043, 0.082, 0.072, 0.149, cloth);
    const arm = part(torso, s * 0.291, 0.518, 0);
    arms.push(arm);
    form(
      arm,
      [
        [-0.32, 0.064, 0.067],
        [-0.193, 0.087, 0.088],
        [-0.093, 0.081, 0.082],
        [0, 0.093, 0.101],
        [0.059, 0.068, 0.074],
        [0.083, 0.025, 0.028],
      ],
      navy,
    );
    sculpt(arm, 0, 0.008, 0, 0.106, 0.094, 0.113, cloth);
    const elbow = part(arm, 0, -0.303, 0);
    elbows.push(elbow);
    form(
      elbow,
      [
        [-0.29, 0.048, 0.049],
        [-0.235, 0.054, 0.062],
        [-0.094, 0.077, 0.083],
        [0.015, 0.063, 0.069],
      ],
      cloth,
    );
    for (const y of [-0.227, -0.2, -0.105])
      form(
        elbow,
        [
          [y, 0.08 + y * 0.103, 0.087 + y * 0.103],
          [y + 0.012, 0.082 + y * 0.103, 0.088 + y * 0.103],
        ],
        gold,
      );
    sculpt(elbow, 0, -0.332, 0, 0.056, 0.088, 0.061, cloth);
    sculpt(elbow, -s * 0.042, -0.317, -0.035, 0.026, 0.048, 0.029, navy);
  }
  sculpt(torso, 0, 0.46, -0.207, 0.027, 0.051, 0.015, 0x67f3ee);
  const art = document.createElement("canvas");
  art.width = 512;
  art.height = 768;
  const ctx = art.getContext("2d")!;
  ctx.fillStyle = female ? "#311131" : "#091733";
  ctx.fillRect(0, 0, 512, 768);
  ctx.strokeStyle = female ? "#ff9955" : "#37e5ff";
  function path(points: number[][], width: number) {
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.stroke();
  }
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(256, 0);
    ctx.scale(side, 1);
    path(
      [
        [0, 0],
        [234, 8],
        [234, 745],
        [0, 745],
      ],
      10,
    );
    path(
      [
        [0, 440],
        [137, 255],
        [0, 69],
      ],
      9,
    );
    path(
      [
        [0, 350],
        [72, 254],
        [0, 152],
      ],
      15,
    );
    path(
      [
        [0, 500],
        [213, 202],
        [213, 714],
        [0, 714],
      ],
      3,
    );
    path(
      [
        [0, 287],
        [24, 255],
        [0, 219],
      ],
      12,
    );
    ctx.restore();
  }
  const tex = new T.CanvasTexture(art);
  tex.colorSpace = T.SRGBColorSpace;
  const cape = new T.Mesh(
    new T.PlaneGeometry(1, 1, 24, 22),
    new T.MeshStandardMaterial({
      map: tex,
      side: T.DoubleSide,
      roughness: 0.78,
    }),
  );
  cape.frustumCulled = false;
  torso.add(cape);

  const assemble = buildArmor(female, torso, head, arms, elbows, legs, knees);
  torso.scale.x = female ? 0.86 : 1.1;
  head.scale.set(female ? 1.02 : 0.89, 0.94, 0.95);
  if (female) {
    for (const leg of legs) leg.scale.x = 0.93;
    for (const arm of arms) arm.scale.set(0.89, 0.98, 0.9);
  }
  let lean = 0;
  function pose(
    t: number,
    running: boolean,
    fly: boolean,
    dt: number,
    hover: boolean,
    assembly = 5,
  ) {
    assemble(t, assembly);
    const clothDrop = T.MathUtils.smoothstep(assembly, 1.98, 2.8);
    cape.visible = clothDrop > 0;
    const beat = Math.sin(t * 12);
    lean = T.MathUtils.damp(lean, fly ? 1 : 0, 7, dt);
    torso.position.y =
      1 + (running ? 0.038 * Math.abs(beat) : 0.008 * Math.sin(t * 3));
    torso.rotation.x = -lean * 0.91 - (running ? 0.18 : 0);
    head.rotation.x = lean * 0.8;
    head.rotation.y = 0.075 * Math.sin(t * 1.7);

    legs.forEach((leg, i) => {
      const side = i * 2 - 1;
      leg.rotation.x =
        -lean * (0.85 + side * 0.15) +
        (running ? side * beat * 0.66 : hover ? i * 0.42 : side * 0.103);
      leg.rotation.z = side * 0.103;
      knees[i].rotation.x = running
        ? -0.88 * Math.max(0, Math.cos(t * 12) * side)
        : hover
          ? -0.42
          : -0.06;
      arms[i].rotation.z =
        side * ((assembly < 3.6 ? 0.37 : 0.219) + lean * 1.12);
      arms[i].rotation.x = running ? -side * beat * 0.65 : -0.14;
      elbows[i].rotation.x = running ? 0.89 : 0.24;
    });
    const pos = cape.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = (i % 25) / 12 - 1,
        k = (Math.floor(i / 25) / 22) * clothDrop;
      const wave = Math.sin(u * 16 + t * 2.7 - k * 5);
      const x =
        u * (0.314 + k * (0.36 + lean * 0.93)) +
        k * k * (0.36 + 0.18 * Math.sin(t * 2)) * (1 - lean);
      const y =
        0.595 -
        k * (1.44 - lean * 0.15 - (running ? 0.22 : 0)) +
        0.075 * k * wave +
        0.11 * k * u * u +
        0.115 * k ** 5 * Math.cos(u * 15.7);
      const z =
        0.13 +
        k * (0.51 + (running ? 0.58 : 0) + lean * 0.32) +
        0.046 * wave +
        0.105 * k * Math.sin(t * 4 - k * 4);
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    cape.geometry.computeVertexNormals();
  }

  return { hero, pose };
}
