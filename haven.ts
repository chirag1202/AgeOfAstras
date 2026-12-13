import * as T from "three";
import { scene, box } from "./world";
import { powers, known, hoop, v } from "./campaign";
import { save } from "./platform";

export function haven() {
  const g = new T.Group();
  scene.add(g);
  g.visible = false;
  g.position.set(-115, 52, 30);
  g.rotation.y = -Math.PI / 2;
  const teal = 0x69fbea,
    brass = 0xffbf69,
    navy = 0x12233b;
  const block = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    lit = false,
  ) => box(g, x, y, z, w, h, d, c, lit);
  function disc(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    c: number,
  ) {
    const m = new T.Mesh(
      new T.CylinderGeometry(r, r * 1.04, h, 48),
      new T.MeshStandardMaterial({
        color: c,
        metalness: 0.35,
        roughness: 0.35,
      }),
    );
    g.add(m);
    m.position.set(x, y, z);
    return m;
  }
  function trim(x: number, y: number, z: number, r: number, c: string) {
    const m = hoop(g, r, c, 0.032);
    m.position.set(x, y, z);
    m.rotation.x = Math.PI / 2;
    return m;
  }
  function sign(
    text: string,
    x: number,
    y: number,
    z: number,
    width: number,
    angle = 0,
  ) {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 96;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#07152a";
    ctx.fillRect(0, 0, 768, 96);
    ctx.fillStyle = "#93ffef";
    ctx.font = "bold 55px Arial";
    ctx.textAlign = "center";
    ctx.fillText(text, 384, 68, 730);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const p = new T.Mesh(
      new T.PlaneGeometry(width, width / 8),
      new T.MeshBasicMaterial({ map }),
    );
    p.position.set(x, y, z);
    p.rotation.y = angle;
    g.add(p);
  }
  block(0, -0.22, 0, 23, 0.44, 21, navy);
  block(0, 7.3, 0, 23, 0.5, 21, 0x091525);
  block(0, 3.5, 10.4, 23, 7, 0.3, navy);
  for (let i = -10; i <= 10; i += 2) {
    block(i, 0.005, 0, 0.018, 0.01, 21, 0x436178);
    block(0, 0.005, i, 23, 0.012, 0.014, 0x436178);
  }
  for (const s of [-1, 1]) {
    block(s * 11.35, 3.5, 0, 0.3, 7, 21, navy);
    block(s * 10.95, 1, 0, 0.35, 2, 21, 0x253754);
    block(s * 10.74, 2, 0, 0.08, 0.09, 21, teal, true);
    for (const z of [-9, -5, -1, 3, 7]) {
      block(s * 10.6, 3.55, z, 0.65, 7, 0.49, 0x23384d);
      block(s * 10.23, 4, z, 0.06, 3, 0.13, brass, true);
      block(s * 6, 6.6, z, 10, 0.32, 0.48, 0x24374d);
      block(s * 6, 6.42, z, 8, 0.046, 0.074, teal, true);
    }
    block(s * 3.5, 0.02, 5, 0.058, 0.02, 10, teal, true);
    block(s * 7, 3.55, -10, 0.48, 7.2, 0.6, navy).rotation.z = s * 0.3;
    block(s * 6.69, 3.55, -9.66, 0.085, 7.2, 0.09, brass, true).rotation.z =
      s * 0.3;
  }
  block(0, 0.37, -10.15, 23, 0.74, 0.44, 0x172039);
  block(0, 0.77, -10.15, 23, 0.05, 0.49, teal, true);
  block(0, 6.55, -10.12, 23, 1, 0.6, navy);
  sign("A S T R A   /   O B S E R V A T O R Y", 0, 5.65, -9.74, 8.3);
  sign("W O R L I     •     T R A N S I T", 0, 4, 10.21, 6, Math.PI);
  for (let j = 0; j < 3; j++)
    trim(0, 0.025, -1, 3.1 + j * 0.21, j === 1 ? "#ffcc82" : "#437785");
  disc(0, 0.37, -1, 2.63, 0.74, 0x0b1421);
  disc(0, 0.82, -1, 2.88, 0.22, 0x294159);
  trim(0, 0.94, -1, 2.77, "#6cfff3");
  trim(0, 0.53, -1, 2.64, "#fabb61");
  trim(0, 6.22, -1, 3.55, "#64ffef");
  trim(0, 6.24, -1, 3.87, "#ffeab1");
  const city = new T.Group();
  g.add(city);
  city.position.set(0, 1, -1);
  const blocks = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.78 }),
    144,
  );
  const tmp = new T.Object3D();
  city.add(blocks);
  for (let i = 0; i < 144; i++) {
    const a = i * 2.4,
      r = 0.18 * Math.sqrt(i),
      h = 0.14 + 1.55 * (1 - r / 2.4) * Math.abs(Math.sin(i * 27));
    tmp.position.set(r * Math.sin(a), h / 2, r * Math.cos(a));
    tmp.scale.set(0.16, h, 0.18);
    tmp.updateMatrix();
    blocks.setMatrixAt(i, tmp.matrix);
    blocks.setColorAt(i, new T.Color(i % 15 ? 0x3ebed2 : 0xffcd78));
  }
  const ping = trim(0, 1, -1, 1, "#b1faff");
  sign("C I T Y    D I S P A T C H", 0, 0.51, 1.94, 2.85);
  const crystals = powers.map((power, i) => {
    const x = i < 3 ? -8 : 8,
      z = -5 + (i % 3) * 5;
    disc(x, 0.54, z, 1.24, 1.08, 0x25324a);
    trim(x, 1.11, z, 1.12, power[3]);
    trim(x, 0.12, z, 1.23, power[3]);
    const orb = new T.Mesh(
      new T.OctahedronGeometry(0.71),
      new T.MeshStandardMaterial({
        color: power[3],
        emissive: power[3],
        emissiveIntensity: 0.65,
        metalness: 0.35,
      }),
    );
    orb.position.set(x, 2.24, z);
    orb.scale.y = 1.43;
    g.add(orb);
    const band = hoop(g, 1.08, power[3], 0.035);
    band.position.copy(orb.position);
    sign(power[0].toUpperCase(), x, 0.7, z + 1.28, 2.76);
    return { orb, band };
  });
  const station = v(0, 0, 0);
  function local(p: T.Vector3) {
    return station.set(p.z - 30, p.y - 52, -115 - p.x);
  }
  function blocked(x: number, z: number) {
    const a = z - 30,
      b = -115 - x;
    return (
      Math.abs(a) > 9.96 ||
      Math.abs(b) > 9.5 ||
      Math.hypot(a, b + 1) < 3.17 ||
      [-5, 0, 5].some((k) => Math.hypot(Math.abs(a) - 8, b - k) < 1.54)
    );
  }
  function tick(t: number) {
    city.rotation.y = t * 0.12;
    ping.position.y = 1.3 + 0.4 * Math.sin(t * 2);
    ping.scale.set(2.32, 2.32, 1);
    crystals.forEach(({ orb, band }, i) => {
      orb.rotation.y = t + i;
      orb.position.y = 2.36 + 0.17 * Math.sin(2 * t + i);
      orb.material.wireframe = !known(i);
      orb.material.emissiveIntensity = known(i) ? 0.86 : 0.03;
      orb.material.color.set(known(i) ? powers[i][3] : "#40506b");
      band.rotation.set(t * 0.43, i + t * 0.67, 0);
      band.visible = known(i);
      if (i === save.selected) orb.rotation.z = 0.29;
    });
  }
  return { g, blocked, local, tick };
}
