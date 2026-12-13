import * as T from "three";
import { land } from "./city";

// Index individual static instances once. A downward probe only visits the
// current 8 m cell, even for batches containing tens of thousands of meshes.
type Surface = {
  box: T.Box3;
  geometry: T.BufferGeometry;
  matrix: T.Matrix4;
  flat: boolean;
};
const cells = new Map<number, Surface[]>();
const cell = (x: number, z: number) => x * 1024 + z;
const probe = new T.Mesh(
  new T.BufferGeometry(),
  new T.MeshBasicMaterial({ side: T.DoubleSide }),
);
const down = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0));
const hits: T.Intersection[] = [];
export function indexSurfaces(nodes: T.Object3D[]) {
  const matrix = new T.Matrix4(),
    bounds = new T.Box3();
  function register(g: T.BufferGeometry) {
    if (!g.boundingBox) g.computeBoundingBox();
    bounds.copy(g.boundingBox!).applyMatrix4(matrix);
    const { min, max } = bounds;
    if (
      max.y < 0.15 ||
      max.x - min.x < 0.21 ||
      max.z - min.z < 0.21 ||
      !Number.isFinite(max.y)
    )
      return;
    const e = matrix.elements;
    const flat =
      g.type === "BoxGeometry" &&
      Math.abs(e[1]) + Math.abs(e[9]) + Math.abs(e[4]) + Math.abs(e[6]) <
        0.0001;
    const entry = {
      box: bounds.clone(),
      geometry: g,
      matrix: matrix.clone(),
      flat,
    };
    for (let x = Math.floor(min.x / 8); x <= Math.floor(max.x / 8); x++)
      for (let z = Math.floor(min.z / 8); z <= Math.floor(max.z / 8); z++) {
        const key = cell(x, z);
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key)!.push(entry);
      }
  }
  for (const n of nodes) {
    if (!(n instanceof T.Mesh) || n.material.transparent || n.userData.moving)
      continue;
    n.updateWorldMatrix(true, false);
    if (n instanceof T.InstancedMesh) {
      for (let i = 0; i < n.count; i++) {
        n.getMatrixAt(i, matrix);
        matrix.premultiply(n.matrixWorld);
        register(n.geometry);
      }
    } else {
      matrix.copy(n.matrixWorld);
      register(n.geometry);
    }
  }
}

// Stable slots for moving roofs. Use the platform's local coordinates to
// transport the rider through turns, never across a route's wrap point.
type Deck = {
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  a: number;
  s: number;
  c: number;
};
const decks = new Map<number, Deck>();
export function deck(
  id: number,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  a = 0,
) {
  let item = decks.get(id);
  if (!item) {
    item = { x, y, z, w, d, a, s: 0, c: 1 };
    decks.set(id, item);
  }
  item.x = x;
  item.y = y;
  item.z = z;
  item.w = w;
  item.d = d;
  item.a = a;
  item.s = Math.sin(a);
  item.c = Math.cos(a);
}
let ride: Deck | undefined,
  localX = 0,
  localZ = 0;
export function followDeck(p: T.Vector3, descending = false) {
  if (!ride) return;
  const x = ride.x + localX * ride.c + localZ * ride.s,
    z = ride.z - localX * ride.s + localZ * ride.c;
  if (Math.hypot(x - p.x, z - p.z, descending ? 0 : ride.y - p.y) > 7) {
    ride = undefined;
    return false;
  }
  p.set(x, descending ? p.y : ride.y + 0.016, z);
  return true;
}
const result = { height: 0, support: undefined as Deck | undefined };
export function surface(x: number, z: number, limit: number) {
  let y = land(x, z) ? 0.09 : -Infinity;
  result.support = undefined;
  const near = cells.get(cell(Math.floor(x / 8), Math.floor(z / 8)));
  if (near)
    for (const {
      box: { min, max },
      geometry,
      matrix,
      flat,
    } of near) {
      if (
        max.y <= y ||
        min.y > limit ||
        x < min.x ||
        x > max.x ||
        z < min.z ||
        z > max.z
      )
        continue;
      if (flat) {
        if (max.y > limit) continue;
        const e = matrix.elements,
          dx = x - e[12],
          dz = z - e[14];
        if (
          Math.abs(dx * e[0] + dz * e[2]) <= 0.5 * (e[0] ** 2 + e[2] ** 2) &&
          Math.abs(dx * e[8] + dz * e[10]) <= 0.5 * (e[8] ** 2 + e[10] ** 2)
        )
          y = max.y + 0.012;
      } else {
        probe.geometry = geometry;
        probe.matrixWorld.copy(matrix);
        down.ray.origin.set(x, limit + 0.001, z);
        hits.length = 0;
        probe.raycast(down, hits);
        for (const hit of hits)
          if (hit.point.y > y && Math.abs(hit.normal?.y ?? 1) > 0.25)
            y = hit.point.y + 0.012;
      }
    }
  for (const item of decks.values()) {
    const dx = x - item.x,
      dz = z - item.z;
    if (
      item.y > limit ||
      item.y < y ||
      Math.abs(dx) > item.w + item.d ||
      Math.abs(dz) > item.d + item.w
    )
      continue;
    if (
      Math.abs(dx * item.c - dz * item.s) < item.w / 2 &&
      Math.abs(dx * item.s + dz * item.c) < item.d / 2
    ) {
      result.support = item;
      y = item.y + 0.016;
    }
  }
  result.height = y;
  return result;
}
export function board(p: T.Vector3, d?: Deck) {
  ride = d;
  if (d) {
    localX = (p.x - d.x) * d.c - (p.z - d.z) * d.s;
    localZ = (p.x - d.x) * d.s + (p.z - d.z) * d.c;
  }
}
