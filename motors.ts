import { deck } from "./surfaces";
import * as T from "three";
import { env } from "./helmet";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const ink = 0x111823,
  chrome = 0xbccbd0,
  glass = 0x203442;
const colors = [
  0xced4dc, 0x315174, 0xb4212a, 0xe8e3ce, 0x32646e, 0x141c30, 0xec592a,
];
const vec = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
// One merged geometry per finish. All cars face -Z. The coupe takes its
// design cues from BlenderCLI's studio car, with an independent Three.js body.
function model(kind: string) {
  const bus = kind === "bus",
    taxi = kind === "taxi",
    suv = kind === "suv",
    sport = kind === "coupe";
  const buckets: T.BufferGeometry[][] = [[], [], [], [], []];
  function add(g: T.BufferGeometry, c: number, b = 1) {
    const geo = g.index ? g.toNonIndexed() : g;
    geo.deleteAttribute("uv");
    geo.clearGroups();
    const rgb = new T.Color(c),
      col = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < col.length; i += 3) rgb.toArray(col, i);
    geo.setAttribute("color", new T.BufferAttribute(col, 3));
    buckets[b].push(geo);
  }
  function slab(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    b = 1,
    r = 0,
  ) {
    add(
      (r
        ? new RoundedBoxGeometry(w, h, d, 1, r)
        : new T.BoxGeometry(w, h, d)
      ).translate(x, y, z),
      c,
      b,
    );
  }
  function strip(pts: number[][], radius: number, c: number, b = 1) {
    const line = new T.CatmullRomCurve3(pts.map(([x, y, z]) => vec(x, y, z)));
    add(new T.TubeGeometry(line, pts.length * 2, radius, 5, false), c, b);
  }
  // Coachwork is lofted through transverse sections. The lower edge rises
  // around each tyre and the shoulder rolls into the sill at either corner.
  const axle = bus ? 2.78 : 1.34,
    width = bus ? 1.185 : 0.905;
  const sill = bus ? 1.1 : suv ? 1.015 : sport ? 0.831 : 0.927;
  function body(rows: number[][], c: number, b: number, arch = false) {
    const coords: number[] = [],
      indices: number[] = [];
    let stride = 0;
    for (const [i, [z, w, y, h, top]] of rows.entries()) {
      const base =
        arch && Math.abs(Math.abs(z) - axle) < 0.405
          ? Math.max(
              y,
              0.353 +
                Math.sqrt(Math.max(0, 0.401 ** 2 - (Math.abs(z) - axle) ** 2)),
            )
          : y;
      const side = [
        [w - 0.08, base],
        [w - 0.025, base + 0.032],
        [w, base + (h - base) * 0.46],
        [w - 0.013, base + (h - base) * 0.75],
        [top + 0.055, h - 0.042],
        [top, h - 0.008],
        [top * 0.58, h + 0.014],
      ];
      const profile = [
        ...side,
        ...side
          .slice()
          .reverse()
          .map(([x, v]) => [-x, v]),
      ];
      stride = profile.length;
      for (const [k, [x, v]] of profile.entries()) {
        coords.push(x, v, z);
        if (i) {
          const a = i * stride + k,
            u = i * stride + ((k + 1) % stride);
          indices.push(a - stride, u - stride, a, a, u - stride, u);
        }
      }
    }
    for (let i = 1; i < stride - 1; i++) {
      let j = (rows.length - 1) * stride;
      indices.push(0, i + 1, i, j, j + i, j + i + 1);
    }
    const g = new T.BufferGeometry();
    g.setIndex(indices);
    g.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
    g.computeVertexNormals();
    add(g, c, b);
  }
  const panels = [-2.13, -2.08, -1.88, -0.78, 0.62, 1.93, 2.08, 2.13];
  for (const s of [-1, 1])
    for (let i = 0; i <= 12; i++)
      panels.push(s * axle + 0.406 * Math.cos((i * Math.PI) / 12));
  if (bus) {
    body(
      [-4.35, -4.29, -4.14, 4.14, 4.3, 4.35].map((z) => [
        z,
        width - (Math.abs(z) > 4.28 ? 0.06 : 0),
        0.36,
        1.39,
        1.01,
      ]),
      0xffffff,
      0,
    );
    slab(0, 2.728, 0, 2.38, 0.367, 8.65, 0xffffff, 0, 0.09);
    for (const side of [-1, 1]) {
      for (let k = 0; k < 9; k++)
        slab(side * 1.137, 1.97, k * 1.01 - 4.035, 0.106, 1.24, 0.093, ink);
      for (let k = 0; k < 7; k++)
        slab(
          side * 0.714,
          1.438,
          k * 1.051 - 2.85,
          0.765,
          0.811,
          0.192,
          0x364d61,
          3,
        );
      for (const k of [-1, 1])
        slab(side * 1.128, 1.97, k * 4.18, 0.152, 1.32, 0.345, 0xffffff, 0);
    }
    slab(0, 2, -4.345, 2.17, 1.48, 0.074, glass, 4, 0.04);
    slab(0, 2.59, -4.401, 1.81, 0.29, 0.06, ink);
    slab(0, 2.61, -4.437, 1.16, 0.08, 0.01, 0xffb241, 2);
    slab(0, 2.936, 0, 2.19, 0.15, 8.36, 0xfce2b7, 1, 0.07);
    slab(0, 3.094, 0.51, 1.6, 0.21, 3.1, 0xc7ced2, 1, 0.08);
    slab(0, 1.86, 4.326, 2.02, 1.13, 0.08, glass, 1, 0.04);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 8; j++)
        slab(
          s * 1.184,
          1.97,
          j * 1.01 - 3.53,
          0.04,
          1.15,
          0.94,
          glass,
          4,
          0.018,
        );
      slab(s * 1.2, 1.235, 0, 0.021, 0.126, 8.17, 0xffdf95);
      slab(s * 1.19, 0.9, 0, 0.021, 0.074, 8.2, 0xeba63c);
      slab(s * 1.324, 1.9, -4.13, 0.19, 0.47, 0.2, ink, 1, 0.06);
      for (const end of [-1, 1])
        slab(
          s * 0.87,
          0.78,
          end * 4.362,
          0.395,
          0.237,
          0.074,
          end < 0 ? 0xffedbf : 0xff3422,
          2,
        );
    }
    for (const z of [-3.45, 1.15])
      for (const k of [-1, 1])
        slab(-1.217, 1.38, z + k * 0.266, 0.033, 2.02, 0.505, 0x192935);
  } else {
    body(
      panels
        .sort((a, b) => a - b)
        .map((z) => {
          const end = Math.max(0, (Math.abs(z) - 1.87) / 0.26),
            w =
              width -
              0.087 * end ** 2 +
              0.025 * Math.cos((Math.abs(z) - axle) * 2.8);
          return [
            z,
            w,
            0.24,
            sill - 0.086 * end - (z < 0 ? 0.031 * Math.abs(z) : 0),
            w - 0.169,
          ];
        }),
      0xffffff,
      0,
      true,
    );
    const top = suv ? 1.72 : sport ? 1.283 : taxi ? 1.555 : 1.449;
    const a = sport ? -0.37 : -0.56,
      d = sport ? 0.46 : suv ? 1.43 : taxi ? 1.17 : 0.81;
    const cabin = [
      [-1.299, 0.796, sill - 0.128, sill + 0.006, 0.679],
      [a - 0.116, 0.74, sill - 0.08, top - 0.09, 0.618],
      [a, 0.718, sill - 0.08, top - 0.023, 0.613],
      [a + 0.21, 0.712, sill - 0.08, top, 0.608],
      [d - 0.12, 0.706, sill - 0.08, top - 0.009, 0.62],
      [d, 0.73, sill - 0.08, top - 0.053, 0.631],
      [suv ? 1.78 : 1.6, 0.796, sill - 0.104, sill + 0.012, 0.686],
    ];
    body(cabin, glass, 4);
    // The dashboard and seats are visible through the tinted glass.
    slab(0, sill - 0.049, -0.84, 1.47, 0.15, 0.43, ink);
    for (const side of [-1, 1]) {
      slab(side * 0.373, sill + 0.046, 0.084, 0.53, 0.42, 0.185, 0x393638);
      slab(side * 0.373, top - 0.182, 0.106, 0.298, 0.186, 0.136, 0x4e4946);
    }
    if (!sport) slab(0, sill + 0.046, 1.014, 1.302, 0.311, 0.23, 0x3f4146);
    body(
      cabin
        .slice(1, -1)
        .map(([z, w, , h]) => [z, w - 0.039, h - 0.043, h + 0.028, w - 0.126]),
      taxi ? 0xffac10 : 0xffffff,
      taxi ? 1 : 0,
    );
    for (const s of [-1, 1]) {
      strip(
        cabin.map(([z, w, , h]) => [s * (w - 0.056), h - 0.012, z]),
        0.03,
        taxi ? 0xffbd19 : 0xffffff,
        taxi ? 1 : 0,
      );
      strip(
        [
          [s * 0.807, sill, -1.28],
          [s * 0.827, sill, 0.31],
          [s * 0.802, sill, 1.55],
        ],
        0.018,
        chrome,
      );
      for (const z of [sport ? 0.49 : 0.152, d - 0.06]) {
        strip(
          [
            [s * 0.798, sill, z + 0.111],
            [s * 0.741, top - 0.03, z],
          ],
          0.043,
          ink,
        );
      }
      for (const z of sport ? [0.57] : [0.23, 1.1]) {
        slab(
          s * 0.919,
          sill - 0.113,
          z - 0.144,
          0.032,
          0.037,
          0.185,
          chrome,
          3,
        );
        strip(
          [
            [s * 0.916, sill - 0.034, z],
            [s * 0.925, 0.57, z + 0.02],
            [s * 0.907, 0.303, z - 0.035],
          ],
          0.007,
          ink,
          3,
        );
      }
      slab(s * 0.918, 1.022, -0.77, 0.257, 0.124, 0.159, 0xffffff, 0, 0.055);
      slab(s * 0.928, 1.028, -0.69, 0.189, 0.088, 0.017, chrome, 3);
      strip(
        [
          [s * 0.69, sill - 0.036, -1.16],
          [s * 0.535, sill - 0.049, -1.66],
          [s * 0.51, sill - 0.16, -2.08],
        ],
        0.009,
        chrome,
        3,
      );
      for (const z of [-axle, axle]) {
        const arc = Array.from({ length: 13 }, (_, i) => [
          s * 0.932,
          0.354 + 0.408 * Math.sin((i * Math.PI) / 12),
          z + 0.408 * Math.cos((i * Math.PI) / 12),
        ]);
        strip(arc, suv ? 0.037 : 0.018, suv ? ink : 0xffffff, suv ? 1 : 0);
      }
      slab(s * 0.898, 0.305, 0, 0.068, 0.095, 1.86, ink);
      slab(s * 0.909, 0.334, 0, 0.065, 0.018, 1.84, chrome, 3);
      if (suv)
        strip(
          [
            [s * 0.55, top, -0.49],
            [s * 0.55, top + 0.1, -0.28],
            [s * 0.55, top + 0.1, 1.16],
            [s * 0.55, top - 0.05, 1.43],
          ],
          0.026,
          chrome,
        );
      if (sport) {
        for (let k = 0; k < 2; k++) {
          const x = s * (0.516 + 0.192 * k);
          add(
            new T.CylinderGeometry(0.1, 0.104, 0.065, 16)
              .rotateX(Math.PI / 2)
              .translate(x, 0.56, -2.141),
            chrome,
          );
          add(
            new T.CylinderGeometry(0.08, 0.08, 0.018, 16)
              .rotateX(Math.PI / 2)
              .translate(x, 0.56, -2.18),
            0xfff5d3,
            2,
          );
        }
        slab(s * 0.545, 0.986, 1.917, 0.068, 0.21, 0.098, ink);
        for (let j = 0; j < 5; j++)
          slab(
            s * 0.47,
            sill - 0.016,
            -1.38 - 0.074 * j,
            0.241,
            0.035,
            0.025,
            ink,
            3,
          );
      } else {
        strip(
          [
            [s * 0.368, sill - 0.209, -2.154],
            [s * 0.726, sill - 0.199, -2.145],
            [s * 0.852, sill - 0.15, -2.038],
          ],
          0.058,
          ink,
        );
        strip(
          [
            [s * 0.39, sill - 0.201, -2.206],
            [s * 0.707, sill - 0.191, -2.205],
            [s * 0.876, sill - 0.133, -2.041],
          ],
          0.023,
          0xfff8d4,
          2,
        );
      }
      slab(s * 0.632, sill - 0.181, 2.14, 0.402, 0.144, 0.056, 0x870d1a);
      slab(s * 0.632, sill - 0.176, 2.175, 0.334, 0.048, 0.019, 0xff2416, 2);
      slab(s * 0.689, 0.358, -2.144, 0.149, 0.045, 0.025, 0xffb147, 2);
    }
    if (sport) slab(0, 1.105, 1.944, 1.84, 0.07, 0.258, 0xffffff, 0, 0.032);
    if (taxi) {
      slab(0, top + 0.13, 0.06, 0.421, 0.167, 0.238, 0xffbd19, 2, 0.035);
      slab(0, top + 0.129, -0.064, 0.295, 0.069, 0.012, ink);
    }
    slab(0, 0.538, -2.142, 0.828, 0.246, 0.074, ink, 1, 0.034);
    for (let j = 0; j < 4; j++)
      slab(0, 0.45 + j * 0.055, -2.184, 0.773, 0.012, 0.014, chrome, 3);
    slab(0, 0.326, -2.139, 1.134, 0.087, 0.046, ink);
    slab(0, 0.28, 2.117, 1.48, 0.112, 0.09, ink);
    for (const s of [-1, 1])
      slab(
        0,
        s === 1 ? 0.559 : 0.417,
        2.193 * s,
        0.429,
        0.118,
        0.018,
        taxi ? 0xffb426 : 0xeae6db,
      );
  }
  return buckets.map((arr) => (arr.length ? mergeGeometries(arr) : null));
}

export function fleet(scene: T.Scene, camera: T.Camera) {
  const finish = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.47,
    roughness: 0.243,
    envMap: env,
    envMapIntensity: 1.13,
    side: T.DoubleSide,
  });
  const lit = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  const batches: T.InstancedMesh[] = [];
  function batch(geo: T.BufferGeometry, mat: T.Material, n = 150) {
    const mesh = new T.InstancedMesh(geo, mat, n);
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
    batches.push(mesh);
    return mesh;
  }
  const tinted = finish.clone();
  tinted.transparent = true;
  tinted.opacity = 0.68;
  tinted.depthWrite = false;
  tinted.roughness = 0.135;
  tinted.side = T.FrontSide;
  const models = ["sedan", "coupe", "suv", "taxi", "bus"].map((id) =>
    model(id).map((g, i) =>
      g ? batch(g, i === 2 ? lit : i === 4 ? tinted : finish) : null,
    ),
  );
  const rubber = new T.MeshStandardMaterial({ color: 0x11141b });
  const distantTire = batch(
    new T.CylinderGeometry(0.356, 0.356, 0.227, 10).rotateZ(Math.PI / 2),
    rubber,
    600,
  );
  const tire = batch(
    new T.CylinderGeometry(0.356, 0.356, 0.227, 24).rotateZ(Math.PI / 2),
    rubber,
    600,
  );
  const hub = batch(
    new T.CylinderGeometry(0.229, 0.229, 0.242, 24).rotateZ(Math.PI / 2),
    new T.MeshStandardMaterial({ color: 0x444855 }),
    600,
  );
  const spokeParts = [];
  for (let j = 0; j < 6; j++)
    spokeParts.push(
      new T.BoxGeometry(0.254, 0.039, 0.21)
        .translate(0, 0, 0.106)
        .rotateX((Math.PI * j) / 3),
    );
  spokeParts.push(
    new T.CylinderGeometry(0.063, 0.063, 0.265, 12).rotateZ(Math.PI / 2),
  );
  const spokes = batch(
    mergeGeometries(spokeParts),
    new T.MeshStandardMaterial({
      color: 0xc7ced8,
      envMap: env,
      metalness: 0.7,
      roughness: 0.26,
    }),
    600,
  );
  const ground = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const mask = document.createElement("canvas");
  mask.width = 128;
  mask.height = 256;
  const context = mask.getContext("2d")!;
  context.fillStyle = "white";
  context.filter = "blur(10px)";
  context.beginPath();
  context.roundRect(18, 18, 92, 220, 21);
  context.fill();
  const shade = batch(
    ground,
    new T.MeshBasicMaterial({
      color: 0x080a18,
      transparent: true,
      map: new T.CanvasTexture(mask),
      opacity: 0.74,
      depthWrite: false,
    }),
  );
  const obj = new T.Object3D(),
    part = new T.Object3D(),
    matrix = new T.Matrix4(),
    color = new T.Color();
  const plane = new T.Frustum(),
    test = new T.Sphere();
  let time = 0;
  let slot = 0;
  function begin(t: number) {
    slot = 0;
    time = t;
    plane.setFromProjectionMatrix(
      matrix.multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse,
      ),
    );
    for (const m of batches) m.count = 0;
  }
  function car(
    id: number,
    x: number,
    y: number,
    z: number,
    yaw: number,
    speed = 0,
  ) {
    const bus = id % 11 === 3,
      kind = bus
        ? 4
        : id % 4 === 0
          ? 3
          : id % 5 === 2
            ? 1
            : id % 3 === 1
              ? 2
              : 0;
    const slotId = slot++ * 2;
    deck(
      slotId,
      x,
      y + [1.477, 1.311, 1.748, 1.583, 3.011][kind],
      z,
      bus ? 2.34 : 1.55,
      bus ? 8.55 : kind === 2 ? 3.04 : 2.02,
      yaw,
    );
    deck(
      slotId + 1,
      x,
      y + (bus ? 2.94 : kind === 1 ? 0.83 : kind === 2 ? 1.015 : 0.927),
      z,
      bus ? 2.37 : 1.8,
      bus ? 8.7 : 4.23,
      yaw,
    );
    test.center.set(x, y + 1, z);
    test.radius = bus ? 5 : 2.8;
    if (!plane.intersectsSphere(test)) return;
    const distance = test.center.distanceTo(camera.position);
    if (distance > 285) return;
    obj.position.set(x, y, z);
    obj.rotation.y = yaw;
    obj.updateMatrix();
    color.setHex(
      [colors[id % 7], 0xe4441a, colors[(id + 3) % 7], 0x131722, 0xc92322][
        kind
      ],
    );
    models[kind].forEach((m, i) => {
      if (!m || (i === 3 && distance > 45)) return;
      if (!i) m.setColorAt(m.count, color);
      m.setMatrixAt(m.count++, obj.matrix);
    });
    function attach(m: T.InstancedMesh) {
      part.updateMatrix();
      matrix.multiplyMatrices(obj.matrix, part.matrix);
      m.setMatrixAt(m.count++, matrix);
    }
    part.scale.set(bus ? 3.53 : 2.82, 1, bus ? 10 : 5.05);
    part.position.set(0, 0.035, 0);
    part.rotation.x = 0;
    attach(shade);
    part.scale.setScalar(bus ? 1.24 : 1);
    part.rotation.x = (-speed * time) / (bus ? 0.44144 : 0.356);
    for (const s of [-1, 1])
      for (const k of [-1, 1]) {
        part.position.set(
          s * (bus ? 1.147 : 0.899),
          bus ? 0.44144 : 0.356,
          k * (bus ? 2.78 : 1.34),
        );
        if (distance > 96) attach(distantTire);
        else {
          attach(tire);
          attach(hub);
        }
        if (distance < 65) attach(spokes);
      }
  }
  function finishFrame() {
    for (const m of batches) {
      m.visible = m.count > 0;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
  return { begin, car, finishFrame };
}
