import { fitHelmet } from "./helmet";
import * as T from "three";

const glow = document.createElement("canvas");
glow.width = glow.height = 128;
const g = glow.getContext("2d")!;
const gradient = g.createRadialGradient(64, 64, 0, 64, 64, 64);
for (const [offset, alpha] of [
  [0, 1],
  [0.1, 0.82],
  [0.25, 0.39],
  [0.55, 0.12],
  [1, 0],
])
  gradient.addColorStop(offset, "rgba(255,255,255," + alpha + ")");
g.fillStyle = gradient;
g.fillRect(0, 0, 128, 128);
export const aura = new T.CanvasTexture(glow);
export function halo(
  parent: T.Object3D,
  color: number,
  size: number,
  x: number,
  y: number,
  z: number,
) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: aura,
      color,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sprite.scale.setScalar(size);
  sprite.position.set(x, y, z);
  parent.add(sprite);
  return sprite;
}

export function buildArmor(
  female: boolean,
  torso: T.Group,
  head: T.Group,
  arms: T.Group[],
  elbows: T.Group[],
  legs: T.Group[],
  knees: T.Group[],
) {
  const accent = female ? 0xff8649 : 0x22eeff;
  const alloy = (color: number, metalness = 0.61, roughness = 0.27) =>
    new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      side: T.DoubleSide,
      flatShading: false,
    });
  const primary = alloy(female ? 0x762642 : 0x135276);
  const dark = alloy(female ? 0x2b122d : 0x0e1b36);
  const trim = alloy(female ? 0xffb258 : 0x96bbd1, 0.72, 0.2);
  const gold = alloy(0xf9b962, 0.69, 0.24);
  const energy = new T.MeshBasicMaterial({ color: accent, side: T.DoubleSide });
  const white = new T.MeshBasicMaterial({
    color: female ? 0xffead0 : 0xd7ffff,
    side: T.DoubleSide,
  });
  const pieces: {
    node: T.Group;
    start: number;
    offset: T.Vector3;
    side: number;
  }[] = [];
  function piece(
    parent: T.Group,
    side: number,
    start: number,
    dx: number,
    dy: number,
    dz: number,
  ) {
    const node = new T.Group();
    parent.add(node);
    node.scale.x = side;
    pieces.push({
      node,
      start,
      offset: new T.Vector3(dx * side, dy, dz),
      side,
    });
    return node;
  }
  // Raised metal plates with a narrow polished bevel and sloping front facets.
  function plate(
    parent: T.Group,
    outline: number[][],
    mat: T.Material,
    ridge = 0.023,
    edge: T.Material = trim,
  ) {
    const center = new T.Vector3();
    const points = outline.map(([x, y, z]) => new T.Vector3(x, y, z));
    for (const p of points) center.add(p);
    center.divideScalar(points.length);
    const verts: number[] = [],
      indices: number[] = [];
    for (const depth of [0, 1]) {
      for (const p of points) {
        const q = p.clone().lerp(center, depth * 0.12);
        verts.push(q.x, q.y, q.z - depth * 0.007);
      }
    }
    const n = points.length;
    verts.push(center.x, center.y, center.z - ridge);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      indices.push(i, j, i + n, i + n, j, j + n);
    }
    for (let i = 0; i < n; i++) indices.push(n + i, n + ((i + 1) % n), n * 2);
    const geom = new T.BufferGeometry();
    geom.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    geom.setIndex(indices);
    geom.addGroup(0, 6 * n, 0);
    geom.addGroup(6 * n, 3 * n, 1);
    geom.computeVertexNormals();
    parent.add(new T.Mesh(geom, [edge, mat]));
  }
  function seam(
    parent: T.Group,
    coords: number[][],
    width = 0.006,
    mat: T.Material = energy,
  ) {
    const path = new T.CatmullRomCurve3(
      coords.map(([x, y, z]) => new T.Vector3(x, y, z)),
    );
    parent.add(new T.Mesh(new T.TubeGeometry(path, 12, width, 6, false), mat));
  }
  function shell(
    parent: T.Group,
    y: number,
    width: number,
    height: number,
    depth: number,
    mat: T.Material,
  ) {
    const hull = new T.Mesh(new T.CylinderGeometry(1, 0.81, height, 10), mat);
    hull.scale.set(width, 1, depth);
    hull.position.y = y;
    parent.add(hull);
  }
  for (let i = 0; i < 2; i++) {
    const s = i * 2 - 1;
    const shin = piece(knees[i], s, 0.07 * i, 0.71, 0.49, -0.75);
    shell(shin, -0.244, 0.093, 0.32, 0.108, dark);
    plate(
      shin,
      [
        [-0.081, -0.074, -0.092],
        [0, 0.013, -0.115],
        [0.085, -0.044, -0.092],
        [0.062, -0.39, -0.076],
        [0, -0.43, -0.108],
        [-0.048, -0.35, -0.078],
      ],
      primary,
    );
    seam(shin, [
      [0.05, -0.097, -0.122],
      [0.032, -0.2, -0.126],
      [0.024, -0.34, -0.11],
    ]);
    shell(shin, -0.438, 0.091, 0.083, 0.124, trim);
    halo(shin, accent, 0.22, 0, -0.51, 0.052);
    const thigh = piece(legs[i], s, 0.3 + i * 0.08, 0.9, -0.3, -0.52);
    plate(
      thigh,
      [
        [-0.08, -0.11, -0.1],
        [0.102, -0.035, -0.082],
        [0.132, -0.17, -0.075],
        [0.062, -0.392, -0.081],
        [-0.06, -0.32, -0.09],
      ],
      dark,
      0.06,
    );
    seam(
      thigh,
      [
        [0.095, -0.103, -0.112],
        [0.091, -0.194, -0.12],
        [0.053, -0.32, -0.116],
      ],
      0.006,
    );
    const gauntlet = piece(elbows[i], s, 0.68 + i * 0.1, 1.3, 0.53, -0.34);
    shell(gauntlet, -0.16, 0.097, 0.258, 0.096, primary);
    plate(
      gauntlet,
      [
        [-0.069, -0.09, -0.087],
        [0.081, 0.044, -0.069],
        [0.101, -0.074, -0.075],
        [0.049, -0.302, -0.064],
        [-0.052, -0.24, -0.081],
      ],
      trim,
      0.034,
      dark,
    );
    seam(
      gauntlet,
      [
        [0.058, -0.032, -0.102],
        [0.03, -0.12, -0.116],
        [0.026, -0.23, -0.105],
      ],
      0.009,
    );
    halo(gauntlet, accent, 0.22, 0.03, -0.144, -0.133);
    const shoulder = piece(arms[i], s, 1.13 + i * 0.12, 1.2, 0.8, 0.28);
    shell(shoulder, -0.056, 0.119, 0.159, 0.13, dark);
    plate(
      shoulder,
      [
        [-0.103, 0.069, -0.08],
        [0.01, 0.135, -0.049],
        [0.129, 0.057, -0.074],
        [0.151, -0.076, -0.071],
        [0.046, -0.134, -0.114],
        [-0.084, -0.056, -0.124],
      ],
      primary,
      0.066,
    );
    seam(
      shoulder,
      [
        [-0.064, 0.072, -0.108],
        [0.014, 0.103, -0.107],
        [0.111, 0.05, -0.108],
        [0.124, -0.029, -0.109],
      ],
      0.007,
    );
    const chest = piece(torso, s, 1.58 + i * 0.14, 1, 0.17, -1.25);
    plate(
      chest,
      [
        [0.002, 0.543, -0.197],
        [0.17, 0.614, -0.147],
        [0.277, 0.552, -0.114],
        [0.299, 0.455, -0.108],
        [0.197, 0.342, -0.148],
        [0.043, 0.287, -0.2],
        [0.005, 0.394, -0.22],
      ],
      primary,
      0.081,
    );
    plate(
      chest,
      [
        [0, 0.545, -0.211],
        [0.142, 0.629, -0.154],
        [0.263, 0.586, -0.131],
        [0.106, 0.54, -0.223],
        [0, 0.461, -0.24],
      ],
      trim,
      0.016,
      gold,
    );
    seam(
      chest,
      [
        [0.054, 0.392, -0.25],
        [0.153, 0.432, -0.252],
        [0.259, 0.525, -0.176],
      ],
      0.011,
    );
    seam(
      chest,
      [
        [0.071, 0.351, -0.232],
        [0.15, 0.393, -0.243],
        [0.221, 0.435, -0.215],
      ],
      0.004,
      white,
    );
  }
  for (let i = 0; i < 3; i++) {
    const abdomen = piece(torso, 1, 1 + i * 0.17, 0, -0.65, -1.16);
    const y = 0.07 + i * 0.087,
      w = 0.185 + i * 0.018;
    plate(
      abdomen,
      [
        [-w, y + 0.074, -0.076],
        [0, y + 0.044, -0.198],
        [w, y + 0.074, -0.076],
        [w * 0.88, y, -0.085],
        [0, y - 0.041, -0.187],
        [-w * 0.88, y, -0.085],
      ],
      dark,
      0.081,
      trim,
    );
  }
  fitHelmet(head, piece(head, 1, 2.21, 0, 0.45, -1.18), female, energy, white);
  const heart = piece(torso, 1, 2.57, 0, 0.37, -1.55);
  const diamond = (w: number, h: number, z: number, mat: T.Material) =>
    plate(
      heart,
      [
        [0, 0.44 + h, z],
        [w, 0.44, z],
        [0, 0.44 - h, z],
        [-w, 0.44, z],
      ],
      mat,
      0.019,
      mat,
    );
  diamond(0.096, 0.148, -0.247, gold);
  diamond(0.08, 0.127, -0.266, dark);
  diamond(0.061, 0.095, -0.29, energy);
  diamond(0.03, 0.062, -0.31, white);
  const core = halo(heart, accent, 0.62, 0, 0.44, -0.342);
  const light = new T.PointLight(accent, 0.068, 0.8, 1.65);
  light.position.set(0, 0.44, -0.39);
  heart.add(light);
  const back = piece(torso, 1, 2, 0, 0.56, 1.3);
  for (const s of [-1, 1])
    seam(
      back,
      [
        [0, 0.595, 0.218],
        [s * 0.208, 0.571, 0.211],
        [s * 0.32, 0.511, 0.19],
      ],
      0.012,
    );
  halo(back, accent, 0.32, 0, 0.584, 0.26);
  return (t: number, assembly: number) => {
    for (const { node, start, offset, side } of pieces) {
      const k = T.MathUtils.clamp((assembly - start) / 0.66, 0, 1);
      node.visible = k > 0;
      const rest = 1 - k * k * (3 - 2 * k);
      node.position.copy(offset).multiplyScalar(rest);
      node.rotation.set(rest * 0.76, side * rest * 1.6, side * rest * 0.42);
    }
    const pulse =
      1 +
      0.12 * Math.sin(t * 4) +
      0.9 * Math.exp(-((assembly - 3.22) ** 2) / 0.035);
    core.scale.setScalar(0.62 * pulse);
    light.intensity = 0.068 * pulse;
  };
}
