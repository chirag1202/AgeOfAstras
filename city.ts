import { seaEdge, roadX } from "./bay";
import * as T from "three";

export const destinations = {
  coast: { x: -81, z: 366, y: 21, name: "Coastal Road" },
  house: { x: 26, z: 403, y: 2.2, name: "Ocean House" },
  villa: { x: 26, z: 507, y: 2.2, name: "Palm Villa" },
  airport: { x: 140, z: -507, y: 44, name: "Mumbai Airport" },
  bridge: { x: -165, z: -178, y: 58, name: "Sea Link" },
  antilia: { x: -24, z: 93, y: 49, name: "Antilia" },
  gateway: { x: 80, z: 261, y: 16, name: "Gateway of India" },
  borivali: { x: 270, z: -660, y: 2.4, name: "Borivali station" },
  churchgate: { x: 270, z: 232, y: 2.4, name: "Churchgate" },
  skycity: { x: 102, z: -605, y: 37, name: "Sky City" },
  necklace: { x: -36, z: 138, y: 17, name: "Queen’s Necklace" },
  marine: { x: 8, z: 183, y: 2.3, name: "Marine Drive" },
  cafes: { x: roadX(293, 7), z: 293, y: 3.3, name: "Colaba cafés" },
  worli: { x: 165, z: 89, y: 39, name: "World Towers" },
  rajabai: { x: 204, z: 211, y: 32, name: "Rajabai Clock Tower" },
};
export const bridgeAngle = Math.atan(0.6);
export const bridgeLength = 340 * Math.hypot(1, 0.6);
export function deckPoint(distance: number, lane: number) {
  const cos = Math.cos(bridgeAngle),
    sin = Math.sin(bridgeAngle);
  return {
    x: -15 - distance * cos - lane * sin,
    z: -88 - distance * sin + lane * cos,
  };
}
export function overBridge(x: number, z: number) {
  const a = -x - 15,
    b = -z - 88;
  const u = (a + 0.6 * b) / 1.36;
  return u >= -6 && u <= 341 && Math.abs(b - 0.6 * a) < 8;
}

export const coastStart = 45,
  coastEnd = 585;
export function coastX(z: number) {
  const t = z - coastStart;
  return (
    -10 -
    74 * Math.sin((t * Math.PI) / (coastEnd - coastStart)) -
    32 * Math.sin(Math.PI * Math.min(1, t / 300)) ** 2
  );
}
export function coastYaw(z: number) {
  return Math.atan((coastX(z + 0.1) - coastX(z - 0.1)) * 5);
}
export function coastal(z: number, x: number) {
  return (
    z >= coastStart &&
    z <= coastEnd &&
    Math.abs(x - coastX(z)) * Math.cos(coastYaw(z)) < 8.5
  );
}
export function land(x: number, z: number) {
  return (
    coastal(z, x) ||
    (x >= seaEdge(z) &&
      z >= -835 &&
      z <= 648 &&
      x <= (z > 338 ? 174 : z < -536 ? 384 : z < -328 ? 420 : 336))
  );
}
export function district(x: number, z: number) {
  if (coastal(z, x)) return "COASTAL ROAD";
  if (z < -536 && x >= -14) return x < 186 ? "BORIVALI · SKY CITY" : "BORIVALI";
  if (x > 185 && z > 110 && z < 320) return "CHURCHGATE";
  if (z <= -325 && x >= -14) return "MUMBAI AIRPORT";
  if (z < -90 && x >= -14) return "SANTACRUZ";
  if (overBridge(x, z)) return "SEA LINK";
  if (z > 105 && z < 300 && x < seaEdge(z) && x > coastX(z) + 10)
    return "BACK BAY";
  if (!land(x, z)) return "ARABIAN SEA";
  if (z > 338) return "OCEAN PROMENADE";
  if (z > 98 && z < 277 && x < roadX(z, 38)) return "MARINE DRIVE";
  if (z > 246) return "COLABA";
  if (z > 170) return "MARINE DRIVE";
  if (z > 89) return "CUMBALLA HILL";
  return "WORLI";
}

export const gridPower = { value: 1 };
const lightClock = { value: 0 };
export function updateWindows(seconds: number) {
  lightClock.value = seconds;
}
// Each changing light belongs to one window. Fade through a short transition every few seconds.
function windows(material: T.MeshStandardMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uClock = lightClock;
    shader.uniforms.uPower = gridPower;
    shader.fragmentShader =
      "uniform float uClock,uPower;\n" +
      shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `
 #include <emissivemap_fragment>
 vec2 bay=floor(vMapUv*32.);
 float phase=fract(sin(dot(bay,vec2(39.234,67.62)))*117.77);
 float on=smoothstep(.91,.96,sin(phase*154.+uClock*(.13+.18*phase)));
 totalEmissiveRadiance+=vec3(.68,.35,.125)*on*step(.23,fract(vMapUv.y*32.))*step(.10,fract(vMapUv.x*32.));
 float live=step(phase,uPower);totalEmissiveRadiance*=live;diffuseColor.rgb*=mix(.13,1.,live);
 `,
      );
  };
  return material;
}
// Window bays share a facade atlas. Each floor has its own lighting pattern.
export function facade(variant: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1024;
  const g = canvas.getContext("2d")!;
  const sky = g.createLinearGradient(0, 0, 0, 1024);
  sky.addColorStop(0, ["#366584", "#676a8c", "#3a7782"][variant]);
  sky.addColorStop(0.48, ["#cb938c", "#7184a2", "#75989b"][variant]);
  sky.addColorStop(1, "#162640");
  g.fillStyle = sky;
  g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 32; i++)
    for (let j = 0; j < 32; j++) {
      const x = i * 16,
        y = j * 32;
      const n = Math.abs(Math.sin(i * 14.391 + j * 7.901 + variant) * 731) % 1;
      g.fillStyle =
        n < 0.17
          ? "#ffda96"
          : n < 0.23
            ? "#ffeec8"
            : "rgba(9,23,50," + (0.12 + n * 0.45) + ")";
      g.fillRect(x, y, 15, 29);
      g.fillStyle = "#14243e99";
      g.fillRect(x, y, 16, 4);
      g.fillRect(x, y, 1, 32);
      g.fillStyle = "#d3f1ff55";
      g.fillRect(x, y + 30, 16, 1);
      if (n < 0.11) g.fillRect(x + 2, y + 5, 3, 21);
    }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return windows(
    new T.MeshStandardMaterial({
      map,
      roughness: 0.36,
      emissiveMap: map,
      emissive: 0xffffff,
      emissiveIntensity: 0.25,
    }),
  );
}
export type Wall = {
  base?: number;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
};
export type Block = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: number,
  lit?: boolean,
  angle?: number,
) => void;
type Line = (a: T.Vector3, b: T.Vector3, r: number, c: number) => void;
export function architecture(
  scene: T.Scene,
  walls: Wall[],
  rect: Block,
  line: Line,
  rand: () => number,
) {
  const skins = [0, 1, 2].map(facade);
  const crown = new T.MeshStandardMaterial({ color: 0xc4bfc7 });
  const garden = new T.MeshStandardMaterial({ color: 0x287058 });
  const stone = new T.MeshStandardMaterial({ color: 0xd49b63 });
  const top = new T.MeshStandardMaterial({ color: 0x8e5a40 });
  const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
  function place(
    geo: T.BufferGeometry,
    m: T.Material,
    x: number,
    y: number,
    z: number,
  ) {
    const mesh = new T.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    scene.add(mesh);
    return mesh;
  }
  const foliage = new T.IcosahedronGeometry(1, 1);
  const foliageBatch = new T.InstancedMesh(foliage, garden, 1600);
  scene.add(foliageBatch);
  foliageBatch.count = 0;
  foliageBatch.castShadow = true;
  foliageBatch.userData.cellSize = 120;
  const node = new T.Object3D();
  function leaves(x: number, y: number, z: number, size: number) {
    node.position.set(x, y, z);
    node.scale.set(size, size * 0.85, size * 0.95);
    node.rotation.y = x;
    node.updateMatrix();
    foliageBatch.setMatrixAt(foliageBatch.count, node.matrix);
    foliageBatch.setColorAt(
      foliageBatch.count++,
      new T.Color().setScalar(0.45 + rand() * 0.92),
    );
  }
  function tree(x: number, z: number) {
    const h = 3 + rand() * 2;
    line(V(x, 0, z), V(x, h, z), 0.17, 0x574436);
    leaves(x, h, z, 2.1);
    leaves(x + 1, h - 0.5, z + 1, 1.7);
    leaves(x - 0.9, h + 0.6, z - 0.4, 1.4);
  }
  // Sweep a rounded facade along offset floor plates, then follow it with balcony ribbons.
  function terraces(x: number, z: number, r: number, h: number, style: number) {
    const levels = Math.max(4, Math.round(h / 3.15)),
      n = 40;
    const surface = new T.PlaneGeometry(1, 1, n, levels * 2);
    const positions = surface.attributes.position;
    const lines: number[] = [],
      faces: number[] = [];
    for (let j = 0; j <= levels * 2; j++) {
      const k = j / (levels * 2),
        y = h * k;
      const radius = r * (0.91 + 0.071 * Math.cos(k * 7.4));
      for (let a = 0; a <= n; a++) {
        const theta = (a / n) * Math.PI * 2;
        const dx = Math.cos(theta),
          dz = Math.sin(theta);
        const px = dx * radius + Math.sin(k * 5) * r * 0.105,
          pz = dz * radius * 0.92;
        positions.setXYZ((levels * 2 - j) * (n + 1) + a, px, y, pz);
        if (j % 2) continue;
        const edge = 0.68 + 0.49 * Math.sin(theta * 3 + k * 9);
        const index = lines.length / 3;
        lines.push(
          px,
          y,
          pz,
          px + dx * edge,
          y,
          pz + dz * edge,
          px + dx * edge,
          y + 0.26,
          pz + dz * edge,
        );
        if (a < n)
          faces.push(
            index,
            index + 1,
            index + 3,
            index + 3,
            index + 1,
            index + 4,
            index + 1,
            index + 2,
            index + 4,
            index + 4,
            index + 2,
            index + 5,
          );
      }
    }
    surface.computeVertexNormals();
    const glass = skins[style].clone();
    glass.side = T.DoubleSide;
    glass.onBeforeCompile = skins[style].onBeforeCompile;
    place(surface, glass, x, 0, z);
    const balconies = new T.BufferGeometry();
    balconies.setAttribute("position", new T.Float32BufferAttribute(lines, 3));
    balconies.setIndex(faces);
    balconies.computeVertexNormals();
    place(balconies, crown, x, 0, z);
    place(
      new T.CylinderGeometry(r * 0.99, r * 0.99, 0.39, 36),
      crown,
      x - 0.096 * r,
      h,
      z,
    );
    for (let i = 0; i < 6; i++)
      leaves(
        x + r * 0.52 * Math.cos(i),
        h + 0.56,
        z + r * 0.53 * Math.sin(i),
        0.79,
      );
    rect(x, h + 0.22, z, r * 0.78, 0.09, r * 0.64, 0x3297ae, true);
    walls.push({ x, z, w: 2 * r, d: 1.87 * r, h: h + 0.15 });
  }
  crown.side = T.DoubleSide;
  // Same UVs and taper per style. Scale separate roof and wall instances
  // instead of submitting two draw calls per building on the skyline.
  const towers = new Map<number, T.Matrix4[]>();
  function tower(
    x: number,
    z: number,
    r: number,
    h: number,
    style: number,
    solid = true,
  ) {
    if ((style === 0 && z > -205) || (style === 1 && x % 3 === 1 && z > -200)) {
      terraces(x, z, r, h, style);
      return;
    }
    const sides = [40, 8, 6][style];
    const taper = style === 0 ? 0.84 : 1;
    for (const roof of [false, true]) {
      const key = style * 2 + Number(roof);
      const radius = roof ? r * taper + 0.25 : r;
      const transform = new T.Matrix4().makeRotationY(Math.PI / sides);
      transform.scale(new T.Vector3(radius, roof ? 0.85 : h, radius));
      transform.setPosition(x, roof ? h : h / 2, z);
      if (!towers.has(key)) towers.set(key, []);
      towers.get(key)!.push(transform);
    }
    if (solid) walls.push({ x, z, w: 1.89 * r, d: 1.89 * r, h: h + 0.26 });
    const step = style === 0 ? Math.PI / 8 : (2 * Math.PI) / sides;
    for (let a = Math.PI / sides; a < Math.PI * 2; a += step) {
      const dx = Math.sin(a),
        dz = Math.cos(a);
      line(
        V(x + r * dx, 0, z + r * dz),
        V(x + r * taper * dx, h, z + r * taper * dz),
        0.12,
        0xbdb6ae,
      );
    }
    if (style === 1) {
      for (let level = 4; level < h; level += 4) {
        rect(x, level, z, r * 1.95, 0.2, r * 1.93, 0xada4a3);
        rect(x, level + 0.52, z + r * 0.96, r * 1.8, 0.15, 0.09, 0x464f61);
      }
    }
    if (style === 2) {
      const tip = h + 5 + rand() * 6;
      line(V(x, h, z), V(x, tip, z), 0.13, 0xd7d3c3);
      rect(x, tip, z, 0.44, 0.45, 0.44, 0xff5030, true);
    }
  }
  // South Mumbai is compressed into a walkable waterfront south of Worli.
  for (let z = 117; z < 327; z += 22) {
    for (let x = 20; x < 110; x += 22) {
      if (
        [106, 187, 249, 276, 324].some((a) => Math.abs(a - z) < 10) ||
        x === 20 ||
        (z > 260 && x > 47)
      )
        continue;
      tower(
        x,
        z,
        6.6 + rand() * 2,
        13 + rand() * (x > 40 ? 48 : 24),
        Math.floor(rand() * 3),
      );
    }
  }
  for (let z = -75; z < 90; z += 9) {
    if (Math.abs(z + 20) > 7 && Math.abs(z - 276) > 7)
      tree(z < 90 ? 30 : 11, z);
  }
  // A layered skyline on the other shore, with tapered and octagonal towers.
  rect(104, -2, -210, 262, 4, 240, 0x635770);
  rect(-23, 0.03, -206, 7, 0.06, 231, 0x343b4c);
  for (let j = 0; j < 10; j++) {
    const z = -100 - 22 * j;
    rect(86, 0.04, z, 213, 0.08, 5, 0x3c4355);
    for (let k = 0; k < 6; k++) tree(-27, z - k * 3.5);
    for (let k = 0; k < 6; k++) {
      const x = -2 + k * 21;
      const h = 3 + rand() * 6;
      rect(x, h / 2, z - 5, 12, h, 7, 0x826b66);
      rect(x, h + 0.1, z - 5, 12.4, 0.35, 7.5, 0xb9a999);
      rect(x, h * 0.6, z - 1.44, 10, 0.73, 0.13, 0xffcc82, true);
      walls.push({ x, z: z - 5, w: 12, d: 7, h });
    }
    for (let k = 0; k < 3; k++) tree(3 + k * 18, z + 2);
  }
  for (let i = 0; i < 11; i++) {
    const z = -105 - i * 19;
    place(new T.CylinderGeometry(7, 9, 1.4, 16), garden, -28, -0.64, z);
  }
  rect(-266, -1.7, -547, 800, 3.1, 450, 0x46535a);
  for (let i = 0; i < 38; i++) {
    const x = -498 + i * 14;
    const z = -325 + Math.sin(i * 0.32) * 24;
    place(new T.CylinderGeometry(32, 37, 2.2, 28), garden, x, -1, z);
    tree(x, z + 12);
    tree(x - 6, z + 18);
    tree(x + 6, z + 19);
  }
  for (let i = 0; i < 30; i++)
    tower(
      -520 + i * 17,
      -365 - rand() * 43,
      6 + rand() * 4,
      12 + rand() * 42,
      i % 3,
      true,
    );
  for (let i = 0; i < 10; i++)
    tower(
      -398 + i * 10,
      -318 - rand() * 28,
      5 + rand() * 3,
      14 + rand() * 42,
      i % 3,
      true,
    );
  for (let i = 0; i < 32; i++)
    tower(
      -10 + (i % 10) * 22,
      -115 - Math.floor(i / 10) * 29,
      6 + rand() * 4,
      21 + rand() * 66,
      i % 3,
      true,
    );
  for (const [x, z, r, h, t] of [
    [20, 29, 7, 36, 0],
    [38, 14, 8, 48, 2],
    [38, -47, 8, 58, 0],
    [56, -66, 8, 68, 1],
    [56, 45, 8, 63, 0],
    [74, -15, 9, 74, 2],
    [20, 62, 8, 41, 1],
  ])
    tower(x, z, r, h, t);

  // Antilia's alternating cantilevers, open trusses and elevated gardens.
  const ax = 22,
    az = 150;
  walls.push({ x: ax, z: az, w: 21, d: 18, h: 84 });
  rect(ax, 41, az, 11, 82, 10, 0x424c59);
  for (let level = 0; level < 27; level++) {
    const y = level * 3,
      offset = Math.sin(Math.floor(level / 3) * 3.7) * 2.4;
    const width = level < 6 ? 23 : 17 + (level % 4);
    rect(ax + offset, y + 0.25, az, width, 0.51, 18, 0xd8c7ac);
    if ([6, 7, 13, 14, 20, 21, 25, 26].includes(level)) {
      for (const s of [-1, 1]) {
        line(
          V(ax - 8, y, az + s * 8),
          V(ax + 8, y + 3, az + s * 8),
          0.21,
          0xe3c294,
        );
        line(
          V(ax + 8, y, az + s * 8),
          V(ax - 8, y + 3, az + s * 8),
          0.21,
          0xe3c294,
        );
        line(
          V(ax + s * 8, y, az - 8),
          V(ax + s * 8, y + 3, az + 8),
          0.23,
          0xcead83,
        );
      }
    } else {
      rect(ax + offset, y + 1.6, az, width - 2, 2.6, 15.8, 0x304a5a);
      for (let k = -7; k <= 7; k += 2) {
        rect(ax + offset + k, y + 1.6, az - 8, 0.13, 2.7, 0.17, 0xebcf97);
        rect(
          ax + offset - width / 2 + 0.93,
          y + 1.6,
          az + k,
          0.14,
          2.7,
          0.17,
          0xd5c396,
        );
      }
      rect(
        ax + offset,
        y + 2.6,
        az - 8.05,
        width - 2,
        0.13,
        0.12,
        0xffd78c,
        true,
      );
    }
    if (![6, 7, 13, 14, 20, 21, 25, 26].includes(level)) {
      for (let k = -6; k <= 6; k += 2) {
        const hue = rand() < 0.42 ? 0xffcd8c : 0x65879c;
        rect(ax + offset + k, y + 1.6, az - 7.98, 1.61, 1.67, 0.07, hue, true);
        rect(
          ax + offset - width / 2 + 0.95,
          y + 1.6,
          az + k,
          0.13,
          1.67,
          1.6,
          hue,
          true,
        );
      }
    }
    if ([5, 12, 19, 24].includes(level))
      for (let k = -8; k <= 8; k += 1.25) {
        leaves(ax + k, y + 1, az - 8.6, 1.17);
        leaves(ax - 9, y + 1, az + k, 1.23);
      }
  }
  rect(ax, 82, az, 24, 0.8, 20, 0xf4ce9c);
  rect(ax, 83.8, az, 20, 0.4, 18, 0x99877c);
  for (const dx of [-8, 8])
    for (const dz of [-7, 7])
      rect(ax + dx, 82.9, az + dz, 0.6, 1.9, 0.6, 0xe5c799);

  // The Gateway sits on a paved quay. The main arch has a real opening.
  const gx = 87,
    gz = 304;
  rect(gx, 0.025, gz, 54, 0.05, 46, 0xb79e86);
  const arch = new T.Shape();
  arch.moveTo(-10, 0);
  arch.lineTo(-6, 0);
  arch.lineTo(-6, 10);
  arch.bezierCurveTo(-6, 14, -3, 16, 0, 17.6);
  arch.bezierCurveTo(3, 16, 6, 14, 6, 10);
  arch.lineTo(6, 0);
  arch.lineTo(10, 0);
  arch.lineTo(10, 22);
  arch.lineTo(-10, 22);
  arch.closePath();
  place(
    new T.ExtrudeGeometry(arch, {
      depth: 9,
      bevelSegments: 3,
      bevelSize: 0.17,
      bevelThickness: 0.17,
    }),
    stone,
    gx,
    0,
    gz - 4.5,
  );
  walls.push({ x: gx, z: gz, w: 20, d: 9, h: 22.6, base: 11 });
  for (const side of [-1, 1]) {
    walls.push({ x: gx + side * 8, z: gz, w: 4.6, d: 10, h: 22.6 });
    const border = new T.CubicBezierCurve3(
      V(gx + side * 6.38, 10, gz - 4.72),
      V(gx + side * 6.38, 14.2, gz - 4.72),
      V(gx + side * 3, 16.5, gz - 4.72),
      V(gx, 18.05, gz - 4.72),
    );
    place(new T.TubeGeometry(border, 32, 0.18, 8, false), top, 0, 0, 0);
    for (const offset of [6.38, 7.2])
      line(
        V(gx + side * offset, 0, gz - 4.7),
        V(gx + side * offset, 10, gz - 4.7),
        0.15,
        0x996843,
      );
    for (let i = 0; i < 6; i++)
      rect(gx + side * (10.6 + i * 1.3), 13.6, gz, 0.62, 1, 8, 0xcc9968);
  }
  for (let i = -5; i <= 5; i++) {
    const a = i * 1.25;
    rect(gx + a, 17.9, gz - 4.75, 0.32, 0.44, 0.14, 0xebbe89);
  }
  for (let i = 0; i < 9; i++) {
    const x = 63 + i * 6;
    line(V(x, 0, 330), V(x, 4, 330), 0.088, 0x242b37);
    rect(x, 4.04, 330, 0.38, 0.64, 0.38, 0xffcd7b, true);
  }
  for (const s of [-1, 1]) {
    const x = gx + 14 * s;
    rect(x, 6.4, gz, 8, 12.8, 8, 0xd9a570);
    walls.push({ x, z: gz, w: 8, d: 8, h: 13 });
    for (let i = -1; i <= 1; i++) {
      rect(x + i * 2.2, 6.1, gz - 4.04, 1.32, 5, 0.14, 0x623e30);
      place(
        new T.CylinderGeometry(0.7, 0.7, 0.2, 16),
        top,
        x + i * 2.2,
        8.6,
        gz - 4.06,
      ).rotation.x = Math.PI / 2;
    }
    for (const y of [1, 10.5, 12.9]) rect(x, y, gz, 8.5, 0.48, 8.5, 0x987050);
    for (const side of [-1, 1]) {
      const tx = gx + s * 9.4,
        tz = gz + side * 4.5;
      place(new T.CylinderGeometry(1.13, 1.4, 23, 12), stone, tx, 11.5, tz);
      for (const y of [1, 13, 20, 22.8, 25.2])
        place(new T.CylinderGeometry(1.68, 1.68, 0.38, 12), top, tx, y, tz);
      place(new T.CylinderGeometry(0.89, 0.89, 2.4, 10), stone, tx, 24, tz);
      place(
        new T.SphereGeometry(1.48, 20, 12, 0, 2 * Math.PI, 0, Math.PI / 2),
        top,
        tx,
        25.4,
        tz,
      );
      line(V(tx, 26, tz), V(tx, 28, tz), 0.09, 0xecc481);
    }
  }
  for (const y of [18.8, 21.7, 22.5]) rect(gx, y, gz, 21, 0.38, 10, 0x986b44);
  for (let j = -7; j <= 7; j++)
    rect(gx + j * 1.03, 20.3, gz - 4.72, 0.54, 1.34, 0.14, 0x8f6347);
  for (let j = -9; j <= 9; j++) rect(gx + j, 23, gz, 0.58, 0.87, 9.2, 0xce985e);
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI) / 20;
    rect(
      gx + 23 * Math.cos(a),
      0.4,
      gz - 20 * Math.sin(a),
      0.54,
      0.94,
      0.54,
      0x60584d,
    );
  }
  for (const [key, transforms] of towers) {
    const style = Math.floor(key / 2), roof = key % 2;
    const geometry = new T.CylinderGeometry(
      !roof && style === 0 ? 0.84 : 1, 1, 1, [40, 8, 6][style],
    );
    const batch = new T.InstancedMesh(geometry, roof ? crown : skins[style], transforms.length);
    transforms.forEach((matrix, i) => batch.setMatrixAt(i, matrix));
    batch.castShadow = batch.receiveShadow = true;
    scene.add(batch);
  }
}
