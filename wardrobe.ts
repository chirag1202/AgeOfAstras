import * as T from "three";

// Shared, locally generated clothes for commuters and street-food vendors.
// Each vertex carries its own joint ID and fabric tint mask.
export function streetWear(sari: boolean, layer = false) {
  const v: number[] = [],
    idx: number[] = [],
    rgb: number[] = [],
    motion: number[] = [];
  const skin = 0xb67248,
    hair = 0x211622,
    gold = 0xffc66b;
  function loft(
    x: number,
    z: number,
    rows: number[][],
    color: number,
    limb = 0,
    tint = 0,
    n = 12,
    pleat = false,
  ) {
    if (layer && limb !== 3) return;
    const base = v.length / 3,
      c = new T.Color(color);
    rows.forEach(([y, w, d, offset = 0, tilt = 0], j) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2,
          b = Math.sin(a),
          f = Math.cos(a),
          k = base + j * n + i,
          next = base + j * n + ((i + 1) % n);
        const fold = pleat ? 0.011 * Math.sin(10 * a) : 0;
        v.push(x + (w + fold) * b, y + tilt * b, z + (d + fold) * f + offset);
        rgb.push(c.r, c.g, c.b);
        motion.push(limb, tint);
        if (j) idx.push(k - n, next - n, k, next - n, next, k);
      }
    });
  }
  function round(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    limb = 0,
  ) {
    loft(
      x,
      z,
      Array.from({ length: 7 }, (_, i) => {
        let a = (i * Math.PI) / 6;
        return [y - Math.cos(a) * h, w * Math.sin(a), d * Math.sin(a)];
      }),
      c,
      limb,
    );
  }
  for (const side of [-1, 1]) {
    const x = side * 0.09;
    loft(
      x,
      0,
      [
        [0.06, 0.054, 0.061],
        [0.16, 0.057, 0.065],
        [0.31, 0.073, 0.085],
        [0.48, 0.066, 0.076],
        [0.74, 0.1, 0.108],
        [0.98, 0.091, 0.105],
      ],
      sari ? 0x552933 : 0xe9d4b2,
      side,
    );
    round(x, 0.062, 0.043, 0.065, 0.062, 0.13, 0x38212a, side);
    const arm = 2 * side,
      ax = side * 0.225;
    loft(
      ax,
      0,
      [
        [0.84, 0.037, 0.035, 0.06],
        [1.04, 0.049, 0.055, 0.023],
        [1.32, 0.066, 0.079],
      ],
      skin,
      arm,
    );
    round(ax, 0.81, 0.063, 0.037, 0.085, 0.049, skin, arm);
    loft(
      ax,
      0,
      [
        [0.876, 0.043, 0.046, 0.057],
        [0.899, 0.043, 0.047, 0.055],
      ],
      gold,
      arm,
    );
    loft(
      side * 0.207,
      0,
      [
        [sari ? 1.19 : 0.96, 0.064, 0.075, sari ? 0 : 0.035],
        [1.3, 0.073, 0.09],
        [1.385, 0.065, 0.08],
        [1.422, 0.002, 0.001],
      ],
      0xf5e2de,
      arm,
      1,
    );
  }
  loft(
    0,
    0,
    [
      [0.89, 0.176, 0.14],
      [1.1, sari ? 0.137 : 0.17, 0.121],
      [1.28, 0.195, 0.153, 0.012],
      [1.38, 0.211, 0.126],
      [1.425, 0.144, 0.099],
      [1.44, 0.075, 0.071],
    ],
    0xffffff,
    0,
    1,
    20,
  );
  if (sari) {
    loft(
      0,
      0,
      [
        [0.12, 0.28, 0.23],
        [0.21, 0.269, 0.223],
        [0.65, 0.225, 0.174],
        [0.898, 0.203, 0.171],
        [1.09, 0.148, 0.144],
      ],
      0xf6e4dd,
      3,
      1,
      40,
      true,
    );
    for (const y of [0.131, 0.185])
      loft(
        0,
        0,
        [
          [y, 0.284, 0.235],
          [y + 0.016, 0.283, 0.234],
        ],
        gold,
        3,
        0,
        40,
        true,
      );
    loft(
      0,
      0,
      [
        [1.086, 0.185, 0.174, 0.01, 0.118],
        [1.208, 0.215, 0.167, 0.01, 0.166],
        [1.305, 0.229, 0.147, 0.013, 0.126],
      ],
      0xffae97,
      3,
      1,
      28,
    );
    loft(
      0,
      0,
      [
        [1.205, 0.221, 0.174, 0.01, 0.166],
        [1.222, 0.221, 0.174, 0.01, 0.162],
      ],
      gold,
      3,
      0,
      28,
    );
    round(0, 1.62, -0.119, 0.088, 0.091, 0.087, hair);
  } else {
    loft(
      0,
      0,
      [
        [0.633, 0.226, 0.165],
        [0.92, 0.2, 0.156],
        [1.12, 0.172, 0.124],
      ],
      0xffffff,
      3,
      1,
      20,
    );
    loft(
      0,
      0,
      [
        [0.646, 0.228, 0.168],
        [0.66, 0.228, 0.168],
      ],
      gold,
      3,
      0,
      20,
    );
    loft(
      0,
      0.144,
      [
        [1.175, 0.008, 0.01],
        [1.288, 0.011, 0.027, 0.025],
        [1.412, 0.011, 0.012, -0.03],
      ],
      gold,
    );
  }
  loft(
    0,
    0,
    [
      [1.4, 0.071, 0.067],
      [1.55, 0.067, 0.066],
    ],
    skin,
  );
  loft(
    0,
    0,
    [
      [1.468, 0.045, 0.067, 0.04],
      [1.51, 0.089, 0.096, 0.02],
      [1.575, 0.108, 0.117],
      [1.661, 0.099, 0.101],
      [1.704, 0.018, 0.025],
    ],
    skin,
    0,
    0,
    18,
  );
  round(0, 1.665, -0.017, 0.114, 0.085, 0.128, hair);
  round(0, 1.597, -0.067, 0.111, 0.097, 0.072, hair);
  round(0, 1.553, 0.113, 0.018, 0.025, 0.019, skin);
  round(0, 1.516, 0.115, 0.029, 0.006, 0.006, 0x732e2c);
  for (const s of [-1, 1]) {
    round(s * 0.043, 1.58, 0.109, 0.013, 0.008, 0.007, hair);
    round(s * 0.044, 1.601, 0.106, 0.026, 0.005, 0.009, hair);
    round(s * 0.104, 1.555, 0, 0.016, 0.031, 0.018, skin);
    if (sari) round(s * 0.11, 1.52, 0.014, 0.012, 0.016, 0.012, gold);
  }
  if (layer) {
    // Additional silk panels on the detailed rig, with room for its stride.
    if (sari) {
      loft(
        0,
        0.005,
        [
          [1.06, 0.189, 0.165, 0.005, 0.035],
          [1.166, 0.204, 0.187, 0.017, 0.094],
          [1.27, 0.238, 0.19, 0.01, 0.126],
        ],
        0xf3b991,
        3,
        1,
        30,
      );
    } else {
      loft(
        0,
        0,
        [
          [0.926, 0.201, 0.15],
          [1.1, 0.18, 0.145],
          [1.32, 0.201, 0.169],
          [1.41, 0.212, 0.145],
          [1.485, 0.104, 0.117],
        ],
        0xffffff,
        3,
        1,
        22,
      );
      loft(
        0,
        0,
        [
          [1.418, 0.2, 0.152],
          [1.437, 0.182, 0.15],
        ],
        gold,
        3,
        0,
        22,
      );
    }
    for (let k = 0; k < v.length; k += 3) {
      v[k] *= 1.05;
      v[k + 2] *= 1.12;
    }
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(idx);
  geo.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geo.setAttribute("joint", new T.Float32BufferAttribute(motion, 2));
  geo.computeVertexNormals();
  return geo;
}

// Split the same locally generated clothing into a body and two shoulder
// pivots so rescue prompts still work during an interrupted model download.
export function rescueStandIn(index: number, cloth: number) {
  const body = new T.Group(),
    arms: T.Group[] = [];
  const geo = streetWear(index !== 0);
  const tint = new T.Color(cloth);
  const { color, joint } = geo.attributes;
  for (let i = 0; i < color.count; i++)
    if (joint.getY(i))
      color.setXYZ(
        i,
        color.getX(i) * tint.r,
        color.getY(i) * tint.g,
        color.getZ(i) * tint.b,
      );
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  for (const side of [0, -1, 1]) {
    const segment = geo.clone();
    segment.setIndex(
      Array.from(geo.index!.array).filter((i) =>
        side === 0 ? Math.abs(joint.getX(i)) !== 2 : joint.getX(i) === side * 2,
      ),
    );
    const m = new T.Mesh(segment, mat);
    if (!side) {
      body.add(m);
      continue;
    }
    const arm = new T.Group();
    arm.position.set(side * 0.21, 1.36, 0);
    m.position.copy(arm.position).negate();
    arm.add(m);
    body.add(arm);
    arms.push(arm);
  }
  geo.dispose();
  return { body, arms };
}
