import * as T from "three";

// Woven cape with a metallic sun wheel for Veer and a lotus for Tara.
export function mantle(tara: boolean) {
  const art = document.createElement("canvas");
  art.width = 768;
  art.height = 1024;
  const c = art.getContext("2d")!;
  const silk = c.createLinearGradient(0, 0, 768, 0);
  for (let i = 0; i <= 12; i++)
    silk.addColorStop(
      i / 12,
      tara ? (i % 2 ? "#771834" : "#280b24") : i % 2 ? "#173351" : "#060f26",
    );
  c.fillStyle = silk;
  c.fillRect(0, 0, 768, 1024);
  c.fillStyle = "rgba(255,255,255,.045)";
  for (let y = 0; y < 1024; y += 4) c.fillRect(0, y, 768, 1);
  const metal = tara ? "#ffc675" : "#b1d5ea",
    neon = tara ? "#ff8052" : "#36ecff";
  c.translate(384, 333);
  for (const x of [342, 358, 368]) {
    c.lineWidth = x === 358 ? 7 : 2;
    c.strokeStyle = x === 358 ? metal : neon;
    c.strokeRect(-x, -320, x * 2, 656 + x - 340);
  }
  c.strokeStyle = metal;
  for (let i = 0; i < 24; i++) {
    c.rotate(Math.PI / 12);
    c.beginPath();
    c.moveTo(0, 107);
    c.lineTo(0, i % 3 === 0 ? 182 : 149);
    c.lineWidth = i % 3 === 0 ? 5 : 2;
    c.stroke();
  }
  for (const r of [103, 112, 153]) {
    c.beginPath();
    c.arc(0, 0, r, 0, 2 * Math.PI);
    c.lineWidth = r === 112 ? 5 : 2;
    c.stroke();
  }
  for (let i = 0; i < 8; i++) {
    c.rotate(Math.PI / 4);
    c.beginPath();
    c.moveTo(0, -38);
    if (tara) {
      c.bezierCurveTo(-63, -89, -12, -106, 0, -173);
      c.bezierCurveTo(12, -106, 63, -89, 0, -38);
    } else {
      c.lineTo(-27, -67);
      c.lineTo(0, i % 2 ? 131 * -1 : -172);
      c.lineTo(27, -67);
      c.closePath();
    }
    c.fillStyle = tara ? "#68182f" : "#153960";
    c.fill();
    c.strokeStyle = metal;
    c.lineWidth = 5;
    c.stroke();
    c.strokeStyle = neon;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(0, -50);
    c.lineTo(0, -98);
    c.stroke();
  }
  c.rotate(Math.PI / 4);
  c.fillStyle = neon;
  c.fillRect(-24, -24, 48, 48);
  const tex = new T.CanvasTexture(art);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Bind the undersuit, gloves and boots as a single draw. Rigid panels follow
// their joints separately so each can still fly into place at suit-up.
export function bindSuit(hero: T.Group, parts: T.Mesh[], bones: T.Bone[]) {
  hero.updateMatrixWorld(true);
  const positions: number[] = [],
    normals: number[] = [],
    colors: number[] = [],
    indices: number[] = [],
    joints: number[] = [],
    weights: number[] = [];
  for (const mesh of parts) {
    const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
    const offset = positions.length / 3;
    const bone = bones.indexOf(mesh.parent as T.Bone);
    if (bone < 0) throw Error("Missing suit joint");
    const color = (mesh.material as T.MeshStandardMaterial).color;
    positions.push(...geo.attributes.position.array);
    normals.push(...geo.attributes.normal.array);
    for (let i = 0; i < geo.attributes.position.count; i++) {
      colors.push(color.r, color.g, color.b);
      joints.push(bone, 0, 0, 0);
      weights.push(1, 0, 0, 0);
    }
    for (const index of geo.index!.array) indices.push(offset + index);
    mesh.removeFromParent();
    geo.dispose();
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(indices);
  for (const [attr, data] of [
    ["position", positions],
    ["normal", normals],
    ["color", colors],
  ] as const)
    geo.setAttribute(attr, new T.Float32BufferAttribute(data, 3));
  geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(joints, 4));
  geo.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  const skin = new T.SkinnedMesh(
    geo,
    new T.MeshStandardMaterial({
      vertexColors: true,
      metalness: 0.25,
      roughness: 0.49,
      side: T.DoubleSide,
    }),
  );
  skin.name = "Armoured bodysuit";
  skin.frustumCulled = false;
  hero.add(skin);
  skin.bind(new T.Skeleton(bones));
}
