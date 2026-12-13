import {
  coastStart,
  coastEnd,
  coastX,
  coastYaw,
  destinations,
  type Block,
  type Wall,
} from "./city";
type Sign = (
  words: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  bg: string,
  fg?: string,
  angle?: number,
) => void;
export const homes = [destinations.house, destinations.villa].map((d) => ({
  ...d,
  z: d.z - 17,
}));
export function interior(x: number, y: number, z: number) {
  return homes.find(
    (h) => Math.abs(x - h.x) < 10 && z > h.z - 9 && z < h.z + 9.7 && y < 4.4,
  );
}
export function promenade(
  r: Block,
  walls: Wall[],
  sign: Sign,
  palm: (x: number, z: number) => void,
  building: (x: number, z: number, w: number, d: number, h: number) => void,
) {
  // Both traffic and the deck sample the same centreline.
  for (let z = coastStart + 2.5; z < coastEnd; z += 5) {
    const x = coastX(z),
      a = coastYaw(z),
      length = 5 / Math.cos(a);
    function strip(
      offset: number,
      y: number,
      w: number,
      h: number,
      d: number,
      c: number,
      lit = false,
    ) {
      r(x + offset / Math.cos(a), y, z, w, h, d, c, lit, a);
    }
    strip(0, -0.32, 17.6, 0.76, length + 0.31, 0x333949);
    strip(0, 0.22, 0.56, 0.32, length + 0.15, 0xada397);
    for (const s of [-1, 1]) {
      strip(3.9 * s, 0.078, 0.14, 0.02, 2.9, 0xffeed3);
      strip(7.64 * s, 0.078, 0.13, 0.02, length + 0.18, 0xfce2ad);
      if (z > coastStart + 19 && z < 566) {
        strip(8.45 * s, 0.37, 0.42, 0.64, length + 0.19, 0xd1c1b3);
        strip(8.45 * s, 0.73, 0.17, 0.085, length + 0.16, 0x435264);
        strip(8.44 * s, 0.63, 0.47, 0.09, 0.52, 0xffb161, true);
      }
    }
    if ((z - coastStart - 2.5) % 20 === 0) {
      strip(0, 3, 0.14, 6, 0.14, 0x192737);
      strip(0, 6, 4, 0.12, 0.14, 0x26384a);
      for (const s of [-1, 1])
        strip(1.72 * s, 5.9, 0.73, 0.13, 0.35, 0xffe9be, true);
      strip(0, -2, 10, 3.5, 1.9, 0x677080);
    }
  }
  for (const z of [167, 334, 501]) {
    const x = coastX(z),
      a = coastYaw(z);
    for (const s of [-1, 1])
      r(x + (s * 8.1) / Math.cos(a), 3.6, z, 0.2, 7.2, 0.2, 0xaeb4b9);
    r(x, 7, z, 17, 0.2, 0.23, 0x47566b, false, a);
    sign(
      "↑  WORLI    •    SEA LINK",
      x,
      6.4,
      z + 0.19,
      12,
      1.65,
      "#07675c",
      "white",
      a,
    );
    sign(
      "↑  COASTAL ROAD",
      x,
      6.4,
      z - 0.19,
      12,
      1.65,
      "#125483",
      "white",
      a + Math.PI,
    );
  }
  r(80, -1, 493, 190, 2, 310, 0x887b79);
  r(0, 0.03, 493, 13, 0.06, 310, 0x343749);
  for (let z = 340; z < 646; z += 5) {
    r(0, 0.076, z, 0.15, 0.02, 2.6, 0xffd477);
    for (const s of [-1, 1]) r(6 * s, 0.076, z, 0.13, 0.02, 5, 0xfff3d2);
    if (z % 20 === 0) {
      palm(-11, z);
      palm(11, z);
    }
    if (z < 565 || z > 590) r(-14, 0.31, z, 0.46, 0.62, 5, 0xe6d2be);
  }
  for (const z of [95, 576]) r(-10, 0.042, z, 18, 0.028, 18, 0x353949);
  for (let z = 358; z < 640; z += 52) {
    r(89, 0.026, z, 166, 0.052, 9, 0x414354);
    for (let x = 10; x < 170; x += 6) r(x, 0.066, z, 2, 0.02, 0.12, 0xffda80);
    for (let x = 56; x < 170; x += 26)
      building(x, z + 22, 17, 20, 9 + ((x * 13 + z * 7) % 44));
  }
  for (const z of [438, 542, 606]) building(26, z, 19, 18, 14 + (z % 9));
  for (const home of homes) {
    const { x, z, name } = home;
    const villa = home === homes[1],
      accent = villa ? 0xa84c30 : 0x167b7e,
      wood = villa ? 0x824531 : 0xa46b48,
      ivory = 0xf5e4ca,
      dark = 0x222537;
    // Furnishings and partitions share coordinates with the collision system.
    function piece(
      a: number,
      b: number,
      c: number,
      w: number,
      h: number,
      d: number,
      color: number,
      solid = false,
      lit = false,
    ) {
      r(x + a, b, z + c, w, h, d, color, lit);
      if (solid) walls.push({ x: x + a, z: z + c, w, d, h: b + h / 2 });
    }
    function wall(a: number, c: number, w: number, d: number, color = ivory) {
      piece(a, 2.2, c, w, 4.4, d, color, true);
    }
    r(x, 0.028, z + 13, 6, 0.056, 9, 0xe2cbb3);
    piece(0, 0.027, 0, 20, 0.054, 18, wood);
    for (let n = -9; n <= 9; n++)
      piece(n, 0.057, 0, 0.021, 0.005, 18, 0x623c36);
    wall(0, -9, 20, 0.29);
    for (const s of [-1, 1]) {
      wall(s * 10, 0, 0.3, 18);
      wall(s * 5.8, 9, 8.4, 0.3, accent);
      piece(s * 5.88, 2.09, 9.17, 6.2, 2.72, 0.08, dark);
      for (let i = -2; i <= 2; i++)
        piece(
          s * 5.88 + i * 1.18,
          2.1,
          9.23,
          1.1,
          2.55,
          0.04,
          i % 2 ? 0xc08b60 : 0xffd595,
          false,
          true,
        );
      piece(s * 1.58, 1.83, 9.21, 0.096, 3.66, 0.1, 0x89fff2, false, true);
      piece(s * 9.3, 2.17, 9.23, 0.4, 4.34, 0.41, wood);
      palm(x + s * 6, z + 13);
    }
    piece(0, 4, 9, 3.3, 0.8, 0.35, wood);
    sign(name.toUpperCase(), x, 4.08, z + 9.26, 5.6, 0.9, "#102d38", "#9dffec");
    piece(0, 4.59, 0, 21, 0.38, 19, dark);
    walls.push({ x, z, w: 20.8, d: 18.8, h: 4.78, base: 4.4 });
    piece(0, 4.9, 0, 21.2, 0.25, 19.2, ivory);
    for (const s of [-1, 1]) {
      piece(s * 6, 4.35, 3, 3, 0.08, 0.6, 0xffedbf, false, true);
      piece(s * 5, 4.35, -5, 2, 0.08, 0.6, 0xffedbf, false, true);
    }
    // Bedroom and kitchen open off the lounge.
    wall(0, -5, 0.22, 8);
    wall(0, -1, 6, 0.22, accent);
    for (const s of [-1, 1]) wall(s * 8, -1, 4, 0.22);
    sign("BEDROOM", x - 4.5, 3.88, z - 0.93, 2.86, 0.52, "#372a30");
    sign("KITCHEN", x + 4.5, 3.88, z - 0.93, 2.86, 0.52, "#372a30");
    piece(0, 3.88, -1, 13, 1, 0.12, wood);
    piece(0, 2, -0.84, 4.5, 2.36, 0.18, dark);
    piece(0, 2, -0.74, 4.16, 2.05, 0.04, 0x315067);
    for (let i = 0; i < 16; i++)
      piece(
        -1.9 + i * 0.25,
        1.93,
        -0.71,
        0.16,
        0.2 + Math.sin(i * 4) ** 2,
        0.02,
        0x56e5cf,
        false,
        true,
      );
    piece(0, 0.064, 4.4, 7.5, 0.015, 5.4, accent);
    for (const s of [-1, 1])
      piece(3.55 * s, 0.078, 4.4, 0.07, 0.01, 5.2, ivory);
    piece(0, 0.43, 3.2, 3.2, 0.82, 1.4, wood, true);
    piece(0, 0.87, 3.2, 3.33, 0.09, 1.53, ivory);
    piece(-0.62, 0.96, 3.2, 0.68, 0.08, 0.89, accent);
    for (const s of [-1, 1]) {
      piece(6.3 * s, 0.41, 4, 1.72, 0.76, 4.7, accent, true);
      piece(7.06 * s, 1.02, 4, 0.34, 1.22, 4.7, accent, true);
      for (let i = -1; i <= 1; i++)
        piece(6.12 * s, 0.86, 4 + i * 1.48, 1.24, 0.3, 1.39, ivory);
      piece(8 * s, 0.48, 7, 0.86, 0.94, 0.86, wood, true);
      for (let i = -2; i <= 2; i++)
        piece(
          8 * s + i * 0.19,
          1.44,
          7 + Math.sin(i) * 0.24,
          0.26,
          1.7 - Math.abs(i) * 0.36,
          0.35,
          0x347856,
        );
    }
    // Fitted kitchen, range, sink, extractor and breakfast island.
    piece(4.2, 0.64, -8, 7.6, 1.18, 1.6, accent, true);
    piece(4.2, 1.27, -8, 7.78, 0.14, 1.76, ivory);
    for (let j = 0; j < 6; j++) {
      const a = 1 + j * 1.24;
      piece(a, 0.66, -7.17, 1.17, 1.04, 0.08, wood);
      piece(a, 0.97, -7.1, 0.48, 0.06, 0.07, ivory);
      piece(a, 3.39, -8.44, 1.19, 1.3, 0.79, accent);
      piece(a, 2.7, -8.13, 1.16, 0.05, 0.11, 0xffcf84, false, true);
    }
    piece(8.86, 1.57, -7.8, 1.81, 3.08, 1.91, 0xa6b4bb, true);
    piece(8.28, 1.48, -6.8, 0.08, 1.67, 0.1, dark);
    piece(8.86, 2.24, -6.82, 1.82, 0.055, 0.08, dark);
    piece(2, 1.36, -7.9, 2, 0.06, 1.3, dark);
    for (const s of [-1, 1])
      for (const t of [-1, 1])
        piece(2 + s * 0.48, 1.4, -7.9 + t * 0.3, 0.44, 0.04, 0.41, 0x667481);
    piece(2, 2.56, -8, 2.1, 0.21, 1.51, 0x576274);
    piece(6, 1.36, -7.9, 1.7, 0.08, 0.95, 0x54687a);
    piece(6, 1.66, -8.45, 0.1, 0.73, 0.1, 0xabb4b9);
    piece(6, 2, -8.23, 0.1, 0.09, 0.52, 0xabb4b9);
    piece(7.4, 0.64, -4, 3.5, 1.16, 1.46, wood, true);
    piece(7.4, 1.27, -4, 3.8, 0.13, 1.64, ivory);
    for (let i = 0; i < 4; i++)
      piece(
        7 + i * 0.22,
        1.46,
        -4 + Math.cos(i) * 0.17,
        0.21,
        0.23,
        0.21,
        i % 2 ? 0xffb62a : 0xde4932,
      );
    piece(-5, 0.42, -6, 4.4, 0.77, 4.9, wood, true);
    piece(-5, 0.92, -6, 4.5, 0.43, 4.94, ivory);
    piece(-5, 1.21, -5.25, 4.56, 0.18, 3.52, accent);
    piece(-5, 1.18, -8.51, 4.75, 2.3, 0.38, wood, true);
    for (const s of [-1, 1]) {
      piece(-5 + s * 1.06, 1.35, -7.66, 1.72, 0.36, 0.92, ivory);
      piece(-5 + s * 3.14, 0.51, -7.7, 1.26, 0.98, 1.19, wood, true);
      piece(-5 + s * 3.14, 1.29, -7.7, 0.1, 0.67, 0.1, dark);
      piece(-5 + s * 3.14, 1.79, -7.7, 0.7, 0.58, 0.7, 0xffce82, false, true);
    }
    piece(-5, 3.2, -8.78, 3.7, 1.5, 0.12, dark);
    for (let i = 0; i < 5; i++)
      piece(
        -6.33 + i * 0.66,
        3.2,
        -8.69,
        0.61,
        1.29,
        0.08,
        [accent, wood, ivory, 0xffad53, accent][i],
      );
  }
}
