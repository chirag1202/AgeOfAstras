import * as T from "three";

// Only call for stationary geometry. The surface index keeps the exact source
// triangles and transforms independently of these render batches.
export function batchBoxes(group: T.Group, cube: T.BoxGeometry, except?: T.Mesh) {
  for (const lit of [false, true]) {
    const boxes = group.children.filter(
      (m): m is T.Mesh<T.BoxGeometry, T.MeshBasicMaterial | T.MeshStandardMaterial> =>
        m instanceof T.Mesh && m.geometry === cube && m !== except &&
        (lit ? m.material.isMeshBasicMaterial : m.material.isMeshStandardMaterial),
    );
    if (boxes.length < 2) continue;
    const batch = new T.InstancedMesh(
      cube, lit ? new T.MeshBasicMaterial() : new T.MeshStandardMaterial(), boxes.length,
    );
    boxes.forEach((m, index) => {
      m.updateMatrix();
      batch.setMatrixAt(index, m.matrix);
      batch.setColorAt(index, m.material.color);
      group.remove(m);
    });
    group.add(batch);
  }
}

// A cell has its own bounds for both the view and the shadow pass. Build
// once, preserving all instances and without per-frame buffer compaction.
export function splitBatch(source: T.InstancedMesh, metres: number) {
  const parent = source.parent;
  if (!parent || source.count < 200) return;
  const indices = new Map<number, number[]>();
  const matrix = new T.Matrix4(), color = new T.Color();
  for (let i = 0; i < source.count; i++) {
    source.getMatrixAt(i, matrix);
    const x = Math.floor(matrix.elements[12] / metres);
    const z = Math.floor(matrix.elements[14] / metres);
    const key = x * 1024 + z;
    if (!indices.has(key)) indices.set(key, []);
    indices.get(key)!.push(i);
  }
  if (indices.size === 1) return;
  let remaining = indices.size;
  for (const list of indices.values()) {
    const cell = new T.InstancedMesh(source.geometry, source.material, list.length);
    cell.castShadow = source.castShadow;
    cell.receiveShadow = source.receiveShadow;
    list.forEach((index, i) => {
      source.getMatrixAt(index, matrix);
      cell.setMatrixAt(i, matrix);
      if (source.instanceColor) {
        source.getColorAt(index, color);
        cell.setColorAt(i, color);
      }
    });
    cell.computeBoundingSphere();
    if (--remaining) {
      parent.add(cell);
    } else {
      // The generator retains its original mesh (e.g. the blackout lights).
      // Reuse it for the final cell so oversized build buffers can be freed.
      source.count = cell.count;
      source.instanceMatrix = cell.instanceMatrix;
      source.instanceColor = cell.instanceColor;
      source.boundingSphere = cell.boundingSphere;
      source.boundingBox = null;
    }
  }
}
