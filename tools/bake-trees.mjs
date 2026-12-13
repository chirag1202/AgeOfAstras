// Offline authoring only. Extract the ProcThreeTree 2.7.0 package into .qa/tree
// and run this with Node and ffmpeg from the project root.
import { createTree, createMeshLOD } from "../.qa/tree/package/src/index.js";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
const dir = "public/trees/";
fs.mkdirSync(dir, { recursive: true });
fs.copyFileSync(".qa/tree/package/LICENSE", dir + "ProcThreeTree-LICENSE.txt");
for (const [file, species, height, seed, near, far] of [
  ["palm", "Coconut Palm", 10, 13, 0.4, 0.095],
  ["almond", "Indian Almond", 8, 87, 0.051, 0.008],
]) {
  const tree = createTree({
    species,
    height,
    seed,
    ...(file === "palm"
      ? { leafSize: 0.48, spread: 0.366 }
      : { leafSize: 0.69 }),
    resolution: 512,
  });
  const chunks = [];
  for (const factor of [near, far]) {
    const model = createMeshLOD(tree, factor);
    console.log(file, factor, model.stats);
    for (const { geometry: g, material: m, name } of model.children) {
      if (factor === near) {
        const { data, width, height } = m.map.image;
        execFileSync(
          "ffmpeg",
          [
            "-y",
            "-loglevel",
            "error",
            "-f",
            "rawvideo",
            "-pix_fmt",
            "rgba",
            "-s",
            width + "x" + height,
            "-i",
            "pipe:0",
            "-frames:v",
            "1",
            "-quality",
            "86",
            dir + file + "-" + name + ".webp",
          ],
          { input: Buffer.from(data) },
        );
      }
      const { position, normal, color, uv } = g.attributes;
      const n = position.count;
      if (n > 65535) throw Error("16 bit index overflow");
      const bytes = Buffer.alloc(8 + n * 16 + g.index.count * 2);
      bytes.writeUInt32LE(n);
      bytes.writeUInt32LE(g.index.count, 4);
      for (let i = 0; i < n; i++) {
        const p = 8 + i * 16;
        for (let j = 0; j < 3; j++) {
          bytes.writeInt16LE(
            Math.round(2048 * position.array[i * 3 + j]),
            p + 2 * j,
          );
          bytes.writeInt8(Math.round(127 * normal.array[i * 3 + j]), p + 6 + j);
          bytes.writeUInt8(
            Math.min(255, Math.round(160 * color.array[i * 3 + j])),
            p + 9 + j,
          );
        }
        for (let j = 0; j < 2; j++)
          bytes.writeInt16LE(Math.round(512 * uv.array[i * 2 + j]), p + 12 + j);
      }
      for (let i = 0; i < g.index.count; i++)
        bytes.writeUInt16LE(g.index.array[i], 8 + n * 16 + 2 * i);
      chunks.push(bytes);
    }
  }
  fs.writeFileSync(dir + file + ".bin", Buffer.concat(chunks));
}
