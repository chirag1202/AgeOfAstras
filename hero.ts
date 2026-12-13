import * as T from "three";
import { mantle, bindSuit } from "./fabric";
import { buildArmor } from "./armor";

export function makeHero(female: boolean) {
  const hero = new T.Group();
  const torso = new T.Bone();
  torso.name = "Spine";
  const joints = [torso];
  const fingers: { joint: T.Bone; side: number }[] = [];
  hero.add(torso);

  const cloth = 0x0a101c,
    navy = female ? 0x39152b : 0x172642,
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
  function part(parent: T.Object3D, x: number, y: number, z: number) {
    const group = new T.Bone();
    joints.push(group);
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  }
  const round = new T.SphereGeometry(1, 20, 14);
  function sculpt(
    parent: T.Object3D,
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
  function form(parent: T.Object3D, sections: number[][], color: number) {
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
    parent: T.Object3D,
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
  sculpt(torso, 0, 0.01, -0.178, 0.044, 0.029, 0.015, gold);
  sculpt(torso, 0, 0.685, -0.012, 0.098, 0.137, 0.104, cloth);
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
  const head = part(torso, 0, 0.824, -0.02);
  const legs: T.Bone[] = [],
    arms: T.Bone[] = [],
    knees: T.Bone[] = [],
    elbows: T.Bone[] = [];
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
    const leg = part(hero, s * (female ? 0.11 : 0.118), 0.975, 0);
    leg.name = "Hip" + s;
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
    knee.name = "Knee" + s;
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
    const arm = part(torso, s * (female ? 0.321 : 0.31), 0.518, 0);
    arm.name = "Shoulder" + s;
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
    elbow.name = "Elbow" + s;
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
    const glove = part(elbow, 0, -0.281, 0);
    glove.name = "Wrist" + s;
    sculpt(glove, 0, -0.048, 0, 0.044, 0.074, 0.061, cloth);
    sculpt(glove, s * 0.032, -0.05, 0, 0.017, 0.054, 0.055, navy);
    sculpt(
      glove,
      -s * 0.029,
      -0.056,
      -0.047,
      0.024,
      0.049,
      0.025,
      cloth,
    ).rotation.z = -s * 0.46;
    for (let f = 0; f < 4; f++) {
      const joint = part(glove, 0, -0.093, (f - 1.5) * 0.027);
      fingers.push({ joint, side: s });
      joint.name = "Digit" + s + "." + f;
      const length = [0.045, 0.05, 0.046, 0.037][f];
      sculpt(joint, 0, -length / 2, 0, 0.016, length * 0.72, 0.014, cloth);
      sculpt(joint, s * 0.008, -0.005, 0, 0.014, 0.016, 0.014, navy);
      sculpt(
        joint,
        -s * 0.012,
        -length - 0.009,
        0,
        0.014,
        0.027,
        0.013,
        cloth,
      ).rotation.z = -s * 0.85;
    }
  }
  sculpt(torso, 0, 0.46, -0.207, 0.027, 0.051, 0.015, 0x67f3ee);
  const parts: T.Mesh[] = [];
  hero.traverse((n) => {
    if (n instanceof T.Mesh) parts.push(n);
  });
  torso.scale.x = female ? 0.88 : 1.05;
  head.name = "Neck";
  head.scale.set(female ? 0.96 : 0.84, 0.86, 0.89);
  if (female) {
    for (const leg of legs) leg.scale.x = 0.94;
    for (const arm of arms) arm.scale.set(0.91, 1, 0.92);
  }
  bindSuit(hero, parts, joints);
  const tex = mantle(female);
  const cape = new T.Mesh(
    new T.PlaneGeometry(1, 1, 24, 22),
    new T.MeshStandardMaterial({
      map: tex,
      side: T.DoubleSide,
      roughness: 0.54,
      metalness: 0.18,
    }),
  );
  cape.frustumCulled = false;
  torso.add(cape);

  const assemble = buildArmor(female, torso, head, arms, elbows, legs, knees);
  let lean = 0,
    stride = 0,
    afloat = 0,
    cast = 0;
  function pose(
    t: number,
    running: boolean,
    fly: boolean,
    dt: number,
    hover: boolean,
    assembly = 5,
    land = 0,
    dive = 0,
    casting = false,
    carrying = false,
  ) {
    assemble(t, assembly);
    const clothDrop = T.MathUtils.smoothstep(assembly, 1.98, 2.8);
    cape.visible = clothDrop > 0;
    stride = T.MathUtils.damp(stride, running ? 1 : 0, 12, dt);
    afloat = T.MathUtils.damp(afloat, hover ? 1 : 0, 7, dt);
    cast = T.MathUtils.damp(cast, casting ? 1 : 0, 12, dt);
    const beat = Math.sin(t * 12);
    torso.rotation.y =
      -stride * beat * 0.21 + 0.025 * Math.sin(t * 1.6) - 0.3 * cast;
    torso.rotation.z = 0.028 * stride * beat;
    for (const { joint, side } of fingers)
      joint.rotation.z =
        -side * (0.35 + stride * 0.85 + lean * 0.48 - cast * 0.3);

    lean = T.MathUtils.damp(lean, fly ? 1 : 0, 7, dt);
    torso.position.y =
      1 + (0.031 * stride * Math.abs(beat) + 0.007 * Math.sin(t * 2.4));
    torso.rotation.x = -lean * 0.91 - stride * 0.17;
    head.rotation.x = lean * 0.82 - 0.052 + 0.021 * Math.cos(t * 2.4);
    head.rotation.y = 0.07 * Math.sin(t * 1.7) - torso.rotation.y * 0.66;

    legs.forEach((leg, i) => {
      const side = i * 2 - 1;
      leg.rotation.x =
        -lean * (0.85 + side * 0.115) +
        side * beat * 0.74 * stride +
        afloat * (i ? 0.45 : 0.08) +
        side * 0.075 * (1 - stride);
      leg.rotation.z = side * (0.102 + 0.033 * afloat);
      knees[i].rotation.x =
        -1.12 * Math.max(0, Math.cos(t * 12) * side) * stride -
        0.48 * afloat -
        0.09;
      arms[i].rotation.z =
        side *
        ((assembly < 3.6 ? 0.42 : 0.18) +
          0.05 * afloat +
          0.025 * Math.sin(t * 2.4) +
          lean * (i ? 0.31 : 0.52) +
          0.24 * Number(carrying && !i));
      arms[i].rotation.x =
        -side * beat * 0.87 * stride -
        0.14 +
        lean * (i ? 2.96 : -0.18) +
        0.1 * afloat;
      elbows[i].rotation.x = 0.29 + 0.88 * stride - 0.24 * lean + 0.12 * afloat;
      if (i) {
        arms[i].rotation.x += cast * 1.4 * (1 - lean);
        elbows[i].rotation.x += cast * 0.12;
      }
    });
    // Compress the hips and bend both knees as the landing shock dissipates.
    torso.position.y -= 0.36 * land;
    torso.rotation.x -= 0.57 * land + 0.46 * dive;
    head.rotation.x += 0.4 * land + 0.22 * dive;
    legs.forEach((leg, i) => {
      leg.position.y = 0.975 - 0.36 * land;
      leg.rotation.x += land * (i ? 1.18 : 0.53);
      knees[i].rotation.x -= land * 1.64;
      arms[i].rotation.x += land * (i ? 0.7 : -0.62);
      arms[i].rotation.z += (i ? 1 : -1) * 0.62 * dive;
    });
    const pos = cape.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = (i % 25) / 12 - 1,
        k = (Math.floor(i / 25) / 22) * clothDrop;
      const wave = Math.sin(u * 16 + t * 2.7 - k * 5);
      const x =
        u * (0.278 + k * (0.31 + lean * 0.67)) +
        k *
          k *
          ((female ? 0.32 : -0.32) + 0.115 * Math.sin(t * 2)) *
          (1 - lean);
      const y =
        0.595 -
        k * (1.44 - lean * 0.15 - (running ? 0.22 : 0)) +
        0.075 * k * wave +
        0.11 * k * u * u +
        0.057 * k ** 5 * Math.cos(u * 15.7);
      const z =
        0.13 +
        k * (0.51 + (running ? 0.58 : 0) + lean * 0.32) +
        (0.029 + 0.047 * k) * wave +
        0.105 * k * Math.sin(t * 4 - k * 4);
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    cape.geometry.computeVertexNormals();
  }

  return { hero, pose };
}
