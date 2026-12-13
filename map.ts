import { bay, seaEdge } from "./bay";
import { coastStart, coastEnd, coastX, destinations } from "./city";
import type { Vector3 } from "three";
import { save, persist } from "./platform";
type Point = [string, number, number, string, number?, number?];
const atlasPoints: Point[] = [
  [
    "Sea Link",
    -53,
    48,
    "Bandra – Worli",
    destinations.bridge.x,
    destinations.bridge.z,
  ],
  [
    "Marine Drive",
    -26,
    153,
    "Back Bay",
    destinations.marine.x,
    destinations.marine.z,
  ],
  ["Worli skyline", -18, 72, "Worli", -9, 10],
  ["National Park", 52, -157, "Sanjay Gandhi National Park"],
  ["Film City", 11, -99, "Goregaon East"],
  [
    "Gateway of India",
    2,
    196,
    "Colaba",
    destinations.gateway.x,
    destinations.gateway.z,
  ],
  [
    "Antilia",
    -24,
    113,
    "Cumballa Hill",
    destinations.antilia.x,
    destinations.antilia.z,
  ],
  ["Taj Mahal Palace", -3, 194, "Colaba"],
  ["Colaba Causeway", -9, 201, "Colaba"],
  ["Kala Ghoda", -6, 183, "Fort"],
  ["CSMT", 4, 168, "Fort"],
  ["Nariman Point", -24, 184, "Back Bay"],
  ["Wankhede Stadium", -18, 163, "Churchgate"],
  ["Girgaon Chowpatty", -32, 142, "Back Bay"],
  ["Malabar Hill", -46, 149, "South Mumbai"],
  ["Racecourse", -18, 113, "Mahalaxmi"],
  ["Dhobi Ghat", -11, 107, "Mahalaxmi"],
  ["Lower Parel", -5, 93, "Central Mumbai"],
  ["Worli Sea Face", -33, 75, "Worli", -11, 30],
  ["Bandra Fort", -52, 22, "Bandra"],
  ["Bandstand", -55, 12, "Bandra"],
  ["Shivaji Park", -8, 58, "Dadar"],
  ["Carter Road", -56, 1, "Bandra"],
  ["Juhu Beach", -63, -39, "Juhu"],
  ["Versova Beach", -67, -68, "Versova"],
  [
    "Mumbai airport",
    -6,
    -35,
    "Santacruz",
    destinations.airport.x,
    destinations.airport.z,
  ],
  ["Aarey Colony", 17, -82, "Goregaon"],
  ["Kanheri Caves", 54, -167, "Borivali"],
  ["Borivali entrance", 21, -173, "National Park"],
  ["Powai Lake", 38, -68, "Powai"],
  ["Hiranandani Gardens", 49, -58, "Powai"],
  ["Vihar Lake", 49, -92, "North Mumbai"],
  ["Vikhroli mangroves", 83, -38, "Eastern suburbs"],
  ["Sewri mudflats", 26, 83, "Eastern waterfront"],
  ["Atal Setu", 53, 96, "Mumbai harbour"],
  ["Worli Hospital", -19, 63, "Worli", 2, -47],
  ["Worli Market", -14, 73, "Worli", 10, 12],
  ["Pump yard", -12, 65, "Worli", 13, -28],
  ["Starting rooftop", -19, 80, "Worli", 0, 40],
  ["Railway lead", -1, 65, "Smoke Above the Tracks"],
];
export function setupMap(
  player: Vector3,
  onPin: (x: number, z: number) => void,
) {
  const el = (name: string) => document.getElementById(name)!;
  const canvas = el("chart") as HTMLCanvasElement,
    c = canvas.getContext("2d")!;

  const live: Point[] = Object.values(destinations).map(({ name, x, z }) => [
    name,
    x,
    z,
    name === "Ocean House" || name === "Palm Villa"
      ? "Walk inside · Three rooms"
      : "Guided flight available",
    x,
    z,
  ]);
  live.push(
    ["Worli", 0, 0, "Starting district", 0, 1],
    ["Hospital", 2, -47, "Worli Hospital", 2, -47],

    ["Market", 10, 12, "Worli Market", 10, 12],
    ["Launch roof", 0, 40, "Starting rooftop", 0, 40],
  );
  let atlas = false,
    locations = live;
  const info = document.querySelector<HTMLElement>(".mapInfo")!;
  let zoom = 1,
    x = 0,
    y = 0,
    unit = 1,
    ox = 0,
    oy = 0,
    selected = 2;
  const labels: { i: number; x: number; y: number; w: number; h: number }[] =
    [];
  function markerY() {
    const z = player.z;
    if (z > 338) return 217;
    if (z < -305) return 31 - (Math.abs(z) - 305) * 0.326;
    if (z < 0) return 72 + z * 0.135;
    if (z < 90) return 72 + z * 0.2;
    return 90 + (z - 90) * 0.58;
  }
  function draw() {
    const w = innerWidth,
      h = innerHeight,
      dpr = Math.min(devicePixelRatio, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    c.scale(dpr, dpr);
    c.fillStyle = "#091d31";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#163146";
    for (let i = 0; i < w; i += 34)
      for (let j = 0; j < h; j += 34) c.fillRect(i, j, 1.5, 1.5);
    c.fillStyle = "#52718a";
    c.font = "bold 11px Barlow";
    if (w > 950 && zoom < 1.5) {
      c.fillText("A R A B I A N   S E A", w * 0.18, h * 0.49);
      c.fillText("M U M B A I   H A R B O U R", w * 0.66, h * 0.78);
    }

    if (!atlas) {
      const portrait = w < 620;
      const baseX = portrait ? w * 0.46 : w * 0.54;
      const baseY = h * 0.5;
      unit =
        Math.min(
          (h - (portrait ? 210 : 66)) / 1490,
          (w - (portrait ? 65 : 230)) / 780,
        ) * zoom;
      ox = baseX - x * unit;
      oy = baseY - (y - 93) * unit;
      c.save();
      c.translate(ox, oy);
      c.scale(unit, unit);
      drawStreets(c, unit);
      c.restore();
      labels.length = 0;
      c.font = "bold 15px Barlow,Arial";
      c.textBaseline = "middle";
      for (const [i, [name, a, b]] of live.entries()) {
        if (i > 8 && i !== 14 && zoom < 1.65) continue;
        const px = ox + a * unit,
          py = oy + b * unit,
          tw = c.measureText(name).width + 22;
        if (px < 0 || px > w || py < 0 || py > h) continue;
        const leftSide =
          ((a < 0 ||
            name === "Worli" ||
            name === "Hospital" ||
            name === "Marine Drive") &&
            px > tw + 16) ||
          px + tw + 14 > w - 50;
        const left = Math.max(5, leftSide ? px - tw - 13 : px + 13);
        let top = py - 15;
        while (
          labels.some(
            (r) =>
              r.x < left + tw &&
              r.x + r.w > left &&
              r.y < top + 32 &&
              r.y + r.h > top - 2,
          )
        )
          top += 33;
        const shade =
          i === 1 || i === 2 ? "#83ffdc" : i < 7 ? "#ffcf84" : "#c9f1ff";
        c.strokeStyle = shade;
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(px, py);
        c.lineTo(leftSide ? left + tw : left, top + 15);
        c.stroke();
        c.fillStyle = shade;
        c.beginPath();
        c.arc(px, py, 4, 0, 7);
        c.fill();
        c.beginPath();
        c.roundRect(left, top, tw, 30, 7);
        c.fillStyle = "#09192bf5";
        c.fill();
        c.strokeStyle = shade + "77";
        c.stroke();
        c.fillStyle = shade;
        c.fillText(name, left + 11, top + 15);
        labels.push({ x: left, y: top, w: tw, h: 30, i });
      }
      const a = ox + player.x * unit,
        b = oy + player.z * unit;
      c.fillStyle = "#3effeb40";
      c.beginPath();
      c.arc(a, b, 13, 0, 7);
      c.fill();
      c.fillStyle = "#31ffe0";
      c.strokeStyle = "white";
      c.lineWidth = 2;
      c.beginPath();
      c.arc(a, b, 6, 0, 7);
      c.fill();
      c.stroke();
      return;
    }
    unit = Math.min(h / 465, w / 305) * zoom;
    ox = w / 2 - x * unit;
    oy = h / 2 - y * unit;
    c.save();
    c.translate(ox, oy);
    c.scale(unit, unit);
    function path(color: string, pts: number[], width = 0) {
      c.beginPath();
      for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
      if (width) {
        c.lineWidth = width;
        c.strokeStyle = color;
        c.stroke();
      } else {
        c.fillStyle = color;
        c.fill();
      }
    }
    path(
      "#254054",
      [
        -68, -220, 75, -220, 100, -170, 86, -80, 96, -20, 56, 20, 67, 60, 33,
        58, 19, 103, 8, 152, 6, 193, -23, 222, -27, 212, -19, 181, -19, 159,
        -34, 148, -50, 155, -39, 127, -37, 76, -25, 49, -12, 30, -49, 23, -66,
        -12, -73, -88, -52, -100, -73, -136,
      ],
    );
    path("#1b615c", [20, -212, 74, -205, 94, -161, 76, -87, 30, -87, 8, -116]);
    path("#2e8274", [4, -110, 20, -112, 28, -92, 6, -87]);
    for (let i = -55; i < 80; i += 14)
      path("#345365", [i, -190, i * 0.7, -65, i * 0.5, 10], 1.4);
    for (let j = -182; j < 10; j += 13)
      path("#395563", [-48, j, -12, j - 6, 29, j + 3, 62, j - 5], 0.75);
    path(
      "#597280",
      [-9, 202, -6, 158, -19, 112, -1, 55, -26, -13, -20, -97, 0, -198],
      2.2,
    );
    path("#597280", [3, 182, 10, 92, 6, 30, 58, -20, 78, -119], 2);
    path("#658394", [18, 85, 108, 105], 1.8);
    path("#f9c179", [-52, 22, -57, 46, -45, 63, -34, 76], 2.4);
    path("#ffbf76", [-36, 145, -26, 149, -20, 160, -20, 178, -25, 185], 2.8);
    path("#218287", [-37, 76, -27, 54, -5, 53, -4, 85, -30, 88]);
    if (zoom < 3) {
      for (let i = 0; i < 5; i++)
        path("#9ed4db", [-27 + i * 4, 78, -27 + i * 4, 69 - (i % 3) * 3], 2);
    } else {
      for (let i = -30; i < -5; i += 4) path("#3f9896", [i, 59, i, 84], 0.27);
      for (let i = 62; i < 85; i += 4) path("#3f9896", [-29, i, -6, i], 0.27);
      path("#80c3b8", [-19, 56, -19, 85], 0.58);
      path("#80c3b8", [-32, 68, -6, 68], 0.58);
    }
    for (const [a, b] of [
      [38, -68],
      [49, -92],
    ]) {
      c.fillStyle = "#0f2c46";
      c.beginPath();
      c.arc(a, b, 6, 0, 7);
      c.fill();
    }
    c.restore();
    labels.length = 0;
    c.font = "bold 13px Barlow, Arial";
    c.textBaseline = "middle";
    const order = [0, 1, 2, 3, 4, ...locations.slice(5).map((_, i) => i + 5)];
    if (save.completed) order.unshift(locations.length - 1);
    for (const i of new Set(order)) {
      if (i === locations.length - 1 && !save.completed) continue;
      const [name, a, b, , wx] = locations[i],
        px = ox + a * unit,
        py = oy + b * unit;
      const highlight =
        name === "Mumbai airport" || i < 7 || i === locations.length - 1;
      if (!highlight && zoom < 1.5) continue;
      const tw = c.measureText(name).width + 14;
      const left = px > ox || name === "Antilia" ? px - tw - 7 : px + 7;
      let top = py - 11;
      const clash = () =>
        labels.some(
          (r) =>
            r.x < left + tw &&
            r.x + r.w > left &&
            r.y < top + 22 &&
            r.y + r.h > top,
        );
      if ((highlight && zoom === 1) || wx !== undefined)
        while (clash()) top += 23;
      c.fillStyle = highlight
        ? "#ffd187"
        : wx !== undefined
          ? "#6dffec"
          : "#85a3b6";
      c.beginPath();
      c.arc(px, py, highlight ? 4 : 2, 0, 7);
      c.fill();
      if (clash()) continue;
      if (top > py) {
        c.strokeStyle = "#85c7bb";
        c.beginPath();
        c.moveTo(px, py);
        c.lineTo(left + tw / 2, top + 11);
        c.stroke();
      }
      labels.push({ x: left, y: top, w: tw, h: 22, i });
      c.fillStyle = "#071326e6";
      c.fillRect(left, top, tw, 22);
      c.fillStyle = highlight ? "#ffda97" : "#dcebf0";
      c.fillText(name, left + 7, top + 11);
    }
    c.fillStyle = "#71ffff";
    c.beginPath();
    c.arc(
      ox +
        (-19 +
          player.x * (player.z < -305 ? 0.093 : player.x < 0 ? 0.206 : 0.24)) *
          unit,
      oy + markerY() * unit,
      5,
      0,
      7,
    );
    c.fill();
    c.strokeStyle = "white";
    c.lineWidth = 1.6;
    c.stroke();
  }
  function select(index: number) {
    selected = index;
    info.hidden = false;
    const flight = Object.entries(destinations).find(
      ([, d]) => d.name.toLowerCase() === locations[index][0].toLowerCase(),
    );
    el("go").hidden = !flight;
    if (flight) el("go").onclick = () => el("tour-" + flight[0]).click();

    const [name, , , district, wx] = locations[index];
    el("district").textContent = wx === undefined ? "FUTURE DISTRICT" : "OPEN";
    el("place").textContent = name;
    el("info").textContent = district;
    el("pin").hidden = wx === undefined;
  }
  el("pin").onclick = () => {
    const [name, , , , a, b] = locations[selected];
    if (a === undefined || b === undefined) return;
    if (!save.discoveries.includes(name)) {
      save.discoveries.push(name);
      persist();
    }
    onPin(a, b);
  };

  function fit() {
    x = y = 0;
    zoom = 1;
    info.hidden = true;
    draw();
  }
  el("fit").onclick = fit;
  el("atlas").onclick = () => {
    atlas = !atlas;
    locations = atlas ? atlasPoints : live;
    el("atlas").textContent = atlas ? "Live map" : "City atlas";
    fit();
  };
  const pointers = new Map<number, { x: number; y: number }>();
  function span() {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  }
  let prevX = 0,
    prevY = 0,
    moved = 0;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    prevX = e.clientX;
    prevY = e.clientY;
    pointers.set(e.pointerId, { x: prevX, y: prevY });
    moved = pointers.size > 1 ? 10 : 0;
  };
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId)) return;

    if (pointers.size === 2) {
      const before = span();
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const [a, b] = [...pointers.values()];
      if (before > 1) scale(span() / before, (a.x + b.x) / 2, (a.y + b.y) / 2);
      return;
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const dx = e.clientX - prevX,
      dy = e.clientY - prevY;
    moved += Math.hypot(dx, dy);
    x -= dx / unit;
    y -= dy / unit;
    prevX = e.clientX;
    prevY = e.clientY;
    draw();
  };

  canvas.onlostpointercapture = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size === 1) {
      const [a] = pointers.values();
      prevX = a.x;
      prevY = a.y;
    }
  };
  canvas.onpointerup = (e) => {
    if (moved > 6) return;
    const hit = labels.find(
      (r) =>
        e.clientX >= r.x - 6 &&
        e.clientX <= r.x + r.w + 6 &&
        e.clientY >= r.y - 4 &&
        e.clientY <= r.y + r.h + 4,
    );
    if (hit) select(hit.i);
    else info.hidden = true;
  };
  function scale(factor: number, px = innerWidth / 2, py = innerHeight / 2) {
    const before = zoom;
    zoom = Math.max(1, Math.min(22, zoom * factor));
    x +=
      ((px - innerWidth * (atlas ? 0.5 : innerWidth < 620 ? 0.46 : 0.54)) /
        unit) *
      (1 - before / zoom);
    y += ((py - innerHeight / 2) / unit) * (1 - before / zoom);
    if (zoom === 1) x = y = 0;
    draw();
  }
  canvas.onwheel = (e) => {
    e.preventDefault();
    scale(e.deltaY > 0 ? 0.8 : 1.25, e.clientX, e.clientY);
  };
  el("zoom").onclick = () => scale(1.7);
  el("out").onclick = () => scale(1 / 1.7);
  el("center").onclick = () => {
    if (!atlas) {
      zoom = 4;
      x = player.x;
      y = player.z + 93;
      draw();
      return;
    }
    zoom = 8;
    x =
      -19 + player.x * (player.z < -305 ? 0.093 : player.x < 0 ? 0.206 : 0.24);
    y = markerY();
    draw();
  };
  addEventListener("resize", () => {
    if (!el("map").hidden) draw();
  });
  return fit;
}

function drawStreets(c: CanvasRenderingContext2D, unit: number) {
  function block(
    a: number,
    b: number,
    width: number,
    height: number,
    color: string,
  ) {
    c.fillStyle = color;
    c.fillRect(a, b, width, height);
  }
  block(-14, -835, 398, 300, "#285757");
  block(-14, -536, 435, 211, "#27465b");
  block(-27, -325, 363, 235, "#2b5261");
  block(-15, -90, 352, 428, "#306067");
  for (let z = 90; z < 338; z += 2)
    block(seaEdge(z), z, 35 - seaEdge(z), 2.1, "#306067");
  block(-15, 338, 190, 310, "#305763");
  block(-15, 338, 29, 310, "#207368");
  for (let j = -310; j < 640; j += 24) {
    const right = j < -90 ? 223 : j < 338 ? 114 : 168;
    for (let i = 14; i < right - 12; i += 21)
      block(i, j, 17, 19, (j + i) % 3 ? "#213f53" : "#416476");
  }
  block(-10, -464, 400, 18, "#081c32");
  block(126, -375, 166, 30, "#8faabb");
  for (let i = 0; i < 380; i += 22) block(i, -456, 14, 2, "#d5e6f3");
  function road(points: number[][], color: string, width: number) {
    c.beginPath();
    for (const [a, b] of points) c.lineTo(a, b);
    c.lineWidth = Math.max(2 / unit, width);
    c.strokeStyle = color;
    c.stroke();
  }
  road(
    [
      [270, -753],
      [270, 283],
    ],
    "#bb84c7",
    6,
  );
  road(
    [
      [0, 644],
      ...Array.from({ length: 63 }, (_, i) => [bay(338 - 4 * i), 338 - i * 4]),
      [0, -90],
      [-22, -120],
      [-22, -330],
      [104, -355],
    ],
    "#9bbcc6",
    7,
  );
  road(
    [
      [-355, -292],
      [-15, -88],
    ],
    "#ffce85",
    11,
  );
  road(
    Array.from({ length: 1 + (coastEnd - coastStart) / 5 }, (_, i) => [
      coastX(coastStart + i * 5),
      coastStart + i * 5,
    ]),
    "#ffba63",
    13,
  );
  for (let j = 358; j < 640; j += 52)
    road(
      [
        [0, j],
        [168, j],
      ],
      "#628696",
      4,
    );
}
export function radar(
  player: Vector3,
  traffic: ReadonlyArray<{ x: number; z: number }>,
  open: () => void,
) {
  const button = document.getElementById("radar")!;
  button.onclick = open;
  const ctx = button.querySelector("canvas")!.getContext("2d")!;
  let next = 0;
  return (time: number, yaw: number, target: Vector3 | undefined) => {
    if (time < next || button.offsetWidth === 0) return;
    next = time + 0.08;
    ctx.fillStyle = "#092036";
    ctx.fillRect(0, 0, 240, 240);
    ctx.save();
    ctx.translate(120, 120);
    const unit = player.y > 30 ? 1 : 1.86;
    ctx.scale(unit, unit);
    ctx.translate(-player.x, -player.z);
    drawStreets(ctx, unit);
    ctx.fillStyle = "#ffe2b6";
    for (const v of traffic) ctx.fillRect(v.x - 1.6, v.z - 2.1, 3.2, 4.2);
    ctx.restore();
    ctx.save();
    ctx.translate(120, 120);
    if (target) {
      const x = (target.x - player.x) * unit,
        y = (target.z - player.z) * unit;
      const k = Math.min(1, 101 / Math.hypot(x, y));
      ctx.strokeStyle = "#ffd274";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x * k, y * k, 9, 0, 7);
      ctx.stroke();
    }
    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.font = "bold 23px Barlow";
    ctx.fillText("N", 0, -90);
    ctx.rotate(-yaw);
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.lineTo(16, 16);
    ctx.lineTo(0, 9);
    ctx.lineTo(-16, 16);
    ctx.closePath();
    ctx.strokeStyle = "#07242c";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = "#6fffea";
    ctx.fill();
    ctx.restore();
  };
}
