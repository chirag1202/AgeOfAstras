import { stageFlight, stageTexture } from "./warmup";
import * as T from "three";

// Baked with tools/bake-trees.mjs from SamG-Coder/ProcThreeTree.
// The two resolutions share the same bark and cutout leaf textures.
export function plantTrees(
  scene: T.Scene,
  spots: [number, number, number, number][],
  wind: { value: number },
) {
  const time = { value: 0 };
  const groups: { spots: T.Matrix4[]; levels: T.InstancedMesh[][] }[] = [];
  async function load(name: string, index: number) {
    const root = import.meta.env.BASE_URL + "trees/" + name;
    const loader = new T.TextureLoader();
    const [raw, bark, leaf] = await Promise.all([
      fetch(root + ".bin").then((r) => {
        if (!r.ok) throw Error("Tree load failed");
        return r.arrayBuffer();
      }),
      loader.loadAsync(root + "-bark.webp"),
      loader.loadAsync(root + "-leaf.webp"),
    ]);
    const view = new DataView(raw);
    let off = 0;
    const matrices = spots
      .filter((p) => p[3] === index)
      .map(([x, z, scale]) => {
        const matrix = new T.Matrix4().makeRotationY(z * 2.17);
        matrix.scale(new T.Vector3(scale, scale, scale));
        matrix.setPosition(x, 0, z);
        return matrix;
      });
    const materials = [bark, leaf].map((map, i) => {
      map.flipY = false;
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 4;
      if (!i) map.wrapS = map.wrapT = T.RepeatWrapping;
      const m = new T.MeshStandardMaterial({
        map,
        roughness: 0.87,
        vertexColors: true,
        side: T.DoubleSide,
        alphaTest: i ? 0.23 : 0,
      });
      if (i)
        m.onBeforeCompile = (s) => {
          s.uniforms.breeze = time;
          s.uniforms.storm = wind;
          s.vertexShader =
            "uniform float breeze,storm;\n" +
            s.vertexShader.replace(
              "#include <begin_vertex>",
              `
   vec3 transformed=position;
   float t=breeze*1.64+instanceMatrix[3].z;
   float flex=smoothstep(.35,3.6,length(position.xz));
   transformed.xz+=flex*(.14+.24*storm)*vec2(sin(t+position.z*.8),cos(t*.78+position.x*.61));
   transformed.y+=flex*.09*sin(t*1.61+position.y);
   `,
            );
        };
      return m;
    });
    function part(i: number) {
      const n = view.getUint32(off, true),
        length = view.getUint32(off + 4, true);
      off += 8;
      const p = [],
        normal = [],
        uv = [],
        colors = [];
      for (let j = 0; j < n; j++, off += 16) {
        for (let k = 0; k < 3; k++) {
          p.push(view.getInt16(off + 2 * k, true) / 2048);
          normal.push(view.getInt8(off + 6 + k) / 127);
          colors.push(view.getUint8(off + 9 + k) / 121);
        }
        uv.push(
          view.getInt16(off + 12, true) / 512,
          view.getInt16(off + 14, true) / 512,
        );
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      geo.setAttribute("normal", new T.Float32BufferAttribute(normal, 3));
      geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      geo.setIndex(new T.BufferAttribute(new Uint16Array(raw, off, length), 1));
      off += length * 2;
      const m = new T.InstancedMesh(geo, materials[i], matrices.length);
      m.name = name + (i ? " fronds" : " trunks");
      m.frustumCulled = false;
      m.count = 0;
      m.receiveShadow = true;
      scene.add(m);
      return m;
    }
    const levels = [
      [part(0), part(1)],
      [part(0), part(1)],
    ];
    for (const m of levels[0]) {
      m.castShadow = true;
      stageFlight(m);
    }
    stageTexture(bark);
    stageTexture(leaf);
    groups.push({ levels, spots: matrices });
  }
  let started = false;
  const district = new T.Box3(
    new T.Vector3(-53, 0, 90),
    new T.Vector3(38, 15, 338),
  );
  const ahead = new T.Vector3();
  const point = new T.Vector3(),
    viewVolume = new T.Frustum(),
    vp = new T.Matrix4(),
    bound = new T.Sphere(new T.Vector3(), 8);
  const cutoff = matchMedia("(pointer:coarse)").matches ? 40 : 72;
  return (t: number, camera: T.Camera) => {
    time.value = t;
    if (!started) {
      camera.getWorldDirection(ahead).multiplyScalar(125).add(camera.position);
      if (
        district.distanceToPoint(camera.position) > 365 &&
        district.distanceToPoint(ahead) > 365
      )
        return;
      started = true;
      for (const [i, id] of ["palm", "almond"].entries())
        load(id, i).catch(console.warn);
    }
    viewVolume.setFromProjectionMatrix(
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    for (const { levels, spots } of groups) {
      for (const pair of levels) for (const m of pair) m.count = 0;
      for (const pose of spots) {
        const d = point
          .setFromMatrixPosition(pose)
          .distanceToSquared(camera.position);
        if (d > 360 ** 2) continue;
        bound.center.copy(point);
        bound.center.y += 5;
        if (d > 44 ** 2 && !viewVolume.intersectsSphere(bound)) continue;
        for (const m of levels[d < cutoff ** 2 ? 0 : 1])
          m.setMatrixAt(m.count++, pose);
      }
      for (const pair of levels)
        for (const m of pair) {
          m.visible = m.count > 0;
          m.instanceMatrix.needsUpdate = true;
        }
    }
  };
}
