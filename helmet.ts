import * as T from "three";

// Broad studio reflections give the curved shells readable edges in both scenes.
const studio = document.createElement("canvas");
studio.width = 512;
studio.height = 256;
const ctx = studio.getContext("2d")!;
const light = ctx.createLinearGradient(0, 0, 0, 256);
for (const [position, color] of [
  [0, "#12142a"],
  [0.4, "#292f49"],
  [0.52, "#07091a"],
  [0.69, "#8899b2"],
  [1, "#ffffff"],
] as const)
  light.addColorStop(position, color);
ctx.fillStyle = light;
ctx.fillRect(0, 0, 512, 256);
ctx.fillStyle = "#ffffff";
for (const x of [40, 197, 316, 470]) ctx.fillRect(x, 65, 19, 156);
export const env = new T.CanvasTexture(studio);
env.mapping = T.EquirectangularReflectionMapping;
env.colorSpace = T.SRGBColorSpace;

function finish(color: number, roughness: number) {
  return new T.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0.67,
    clearcoat: 0.64,
    clearcoatRoughness: 0.21,
    envMap: env,
    envMapIntensity: 1.3,
    side: T.DoubleSide,
  });
}

export function fitHelmet(
  head: T.Object3D,
  face: T.Group,
  female: boolean,
  energy: T.Material,
  white: T.Material,
) {
  const enamel = finish(female ? 0x9f2342 : 0x15517b, 0.29);
  enamel.userData.finish = enamel.color.getHex();
  const alloy = finish(female ? 0xffaf54 : 0xb6d9ef, 0.23);
  const glass = finish(0x071022, 0.14);
  const graphite = finish(0x1e2636, 0.35);
  // Height, half-width, depth and fore/aft center along the chin-to-crown profile.
  const profile = new T.CatmullRomCurve3(
    [
      new T.Vector3(0.002, 0.003, -0.069),
      new T.Vector3(0.083, 0.092, -0.062),
      new T.Vector3(0.124, 0.143, -0.022),
      new T.Vector3(0.154, 0.175, 0),
      new T.Vector3(0.161, 0.183, 0.001),
      new T.Vector3(0.158, 0.18, 0.006),
      new T.Vector3(0.139, 0.158, 0.012),
      new T.Vector3(0.105, 0.114, 0.016),
      new T.Vector3(0, 0, 0.018),
    ],
    false,
    "catmullrom",
    0.41,
  );
  function surface(angle: number, y: number, extra: number) {
    const r = profile.getPoint(T.MathUtils.clamp((y + 0.18) / 0.4, 0, 1));
    const a = Math.sin(angle),
      b = Math.cos(angle);
    const height = y > 0.14 ? y - 6.25 * (y - 0.14) ** 2 : y;
    const radius = extra * Math.min(1, (0.22 - y) / 0.012);
    return new T.Vector3((r.x + radius) * a, height, r.z - (r.y + radius) * b);
  }
  // Wrap each panel around the underlying mask so seams follow its curvature.
  function band(
    parent: T.Object3D,
    material: T.Material,
    start: number,
    end: number,
    depth: number,
    limits: (angle: number, u: number) => number[],
    rows = 10,
  ) {
    const columns = Math.max(12, Math.ceil(Math.abs(end - start) * 24));
    const geo = new T.PlaneGeometry(1, 1, columns, rows);
    const pos = geo.attributes.position;
    for (let i = 0; i <= columns; i++) {
      const u = i / columns,
        a = start + (end - start) * u;
      const [bottom, top] = limits(a, u);
      for (let j = 0; j <= rows; j++) {
        const p = surface(a, T.MathUtils.lerp(top, bottom, j / rows), depth);
        pos.setXYZ(j * (columns + 1) + i, p.x, p.y, p.z);
      }
    }
    geo.computeVertexNormals();
    parent.add(new T.Mesh(geo, material));
  }
  const pi = Math.PI;
  band(head, graphite, -pi, pi, 0, () => [-0.18, 0.22], 64);
  const brow = (a: number) =>
    0.035 + 0.047 * Math.sin(Math.min(1.57, Math.abs(a) * 1.32)) ** 1.45;
  band(head, enamel, -pi, pi, 0.005, (a) => [brow(a), 0.22], 28);
  band(head, alloy, -pi, pi, 0.006, (a) => [brow(a), brow(a) + 0.006], 2);
  band(head, glass, -1.48, 1.48, 0.006, (a) => [
    -0.052 + 0.048 * Math.abs(a),
    brow(a) - 0.004,
  ]);
  band(head, energy, 1.54, 2 * pi - 1.54, 0.005, () => [0.042, 0.05], 2);
  band(face, enamel, -1.21, 1.21, 0.009, (a) => [
    -0.166 + 0.088 * a * a,
    -0.052 + 0.048 * Math.abs(a),
  ]);
  band(face, graphite, -0.52, 0.52, 0.013, (a) => [
    -0.17 + 0.056 * a * a,
    -0.109 + 0.077 * Math.abs(a),
  ]);
  for (const s of [-1, 1]) {
    // A tapered crown flows into the visor. Tara’s sweeps up the temples.
    band(
      face,
      alloy,
      s * 0.001,
      s * (female ? 0.56 : 0.34),
      0.012,
      (_, u) => [0.039 + u * (female ? 0.115 : 0.09), 0.185 - 0.022 * u],
      9,
    );
    band(
      face,
      enamel,
      s * 0.001,
      s * (female ? 0.53 : 0.3),
      0.015,
      (_, u) => [0.052 + u * (female ? 0.115 : 0.09), 0.19 - 0.025 * u],
      9,
    );
    band(
      face,
      energy,
      s * 0.001,
      s * 0.068,
      0.018,
      (_, u) => [0.064 + 0.025 * u, 0.128 - 0.034 * u],
      5,
    );
    const visor = (a: number, u: number) => {
      const y = 0.002 + (female ? 0.068 : 0.042) * Math.pow(u, 1.6);
      const width = 0.016 * Math.sin(pi * u) ** 0.54;
      return [y - width, y + width];
    };
    band(face, energy, s * 0.083, s * 1.07, 0.012, visor, 4);
    band(
      face,
      white,
      s * 0.115,
      s * 1.03,
      0.013,
      (a, u) => {
        const [lo, hi] = visor(a, u);
        return [lo * 0.8 + hi * 0.2, hi * 0.8 + lo * 0.2];
      },
      3,
    );
    band(
      face,
      alloy,
      s * 0.3,
      s * 1.22,
      0.014,
      (a, u) => {
        const y = -0.145 + 0.154 * u;
        return [y - 0.009, y + 0.012 * Math.sin(pi * u)];
      },
      4,
    );
    band(face, graphite, s * 0.64, s * 1.27, 0.017, (a, u) => [
      -0.12 + 0.127 * u,
      -0.088 + 0.118 * u,
    ]);
    band(head, alloy, s * 0.62, s * 0.68, 0.008, () => [0.074, 0.205], 16);
    for (const [radius, offset, mat] of [
      [0.059, 0.16, graphite],
      [0.047, 0.169, alloy],
      [0.039, 0.175, glass],
      [0.018, 0.18, energy],
    ] as const) {
      const disc = new T.Mesh(
        new T.CylinderGeometry(radius, radius, 0.012, 48),
        mat,
      );
      disc.rotation.z = pi / 2;
      disc.position.set(s * offset, 0.001, 0.014);
      head.add(disc);
    }
  }
}
