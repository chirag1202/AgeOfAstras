import * as T from "three";
import { scene, box } from "./world";
import { save, persist, sound } from "./platform";
export const powers = [
  ["Varunastra", "Water", "≋", "#58eaff", "Cool fires and absorb surges"],
  ["Agneyastra", "Fire", "♨", "#ff8650", "Thaw frozen mechanisms"],
  ["Vayuastra", "Wind", "↝", "#84ffbd", "Disperse smoke and storm clouds"],
  ["Vajrastra", "Lightning", "ϟ", "#ffda60", "Recharge the city grid"],
  ["Nagastra", "Binding", "∞", "#cf96ff", "Brace damaged structures"],
  ["Brahmastra", "Light", "✦", "#ffebce", "Seal the storm core"],
];
export const costs = [20, 25, 20, 30, 25, 60];
export const cap = () => 100 + save.kit[1] * 25;
export const unlocked = () =>
  Math.min(5, save.chapter + (save.step > 0 ? 1 : 0));
export const known = (i: number) => i <= unlocked();
export const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const point = (
  x: number,
  y: number,
  z: number,
  power: number,
  task: string,
) => ({ pos: v(x, y, z), power, task });
export const chapters = [
  {
    name: "Smoke Above the Tracks",
    district: "Worli rail line",
    brief:
      "A pulse from offshore froze the brakes of a commuter train. Find the fire core, thaw the brakes and cool the overheated motor.",
    steps: [
      point(-41, 27, -65, -1, "Recover the fire core"),
      point(-50, 18, -99, 1, "Thaw the rear brakes"),
      point(-50, 18, -135, 0, "Cool the smoking motor"),
    ],
  },
  {
    name: "No Visibility",
    district: "Mumbai Airport",
    brief:
      "The pulse has reached the airport. Guide two flights home by clearing smoke from both ends of the runway.",
    steps: [
      point(-42, 49, -319, -1, "Recover the wind core"),
      point(41, 15, -442, 2, "Clear the approach"),
      point(283, 15, -442, 2, "Clear the departure lane"),
    ],
  },
  {
    name: "The Long Night",
    district: "Marine Drive",
    brief:
      "Mumbai has gone dark. Restart three offshore relays in sequence to bring the waterfront back online.",
    steps: [
      point(-35, 39, 89, -1, "Recover the lightning core"),
      point(-30, 14, 142, 3, "Restore the north relay"),
      point(-33, 14, 192, 3, "Restore the central relay"),
      point(-33, 14, 242, 3, "Restore the south relay"),
    ],
  },
  {
    name: "Fault Lines",
    district: "Bandra–Worli Sea Link",
    brief:
      "The relays traced the pulse to a fracture under the bridge. Bind the two broken spans before the monsoon hits.",
    steps: [
      point(-75, 54, -105, -1, "Recover the binding core"),
      point(-144, 32, -148, 4, "Brace the east span"),
      point(-260, 32, -218, 4, "Brace the west span"),
    ],
  },
  {
    name: "Eye of the Monsoon",
    district: "Arabian Sea",
    brief:
      "The fracture has opened. Break the outer cyclone, calm the tidal surge and return the six powers to balance.",
    steps: [
      point(-138, 53, 265, -1, "Recover the light core"),
      point(-192, 34, 198, 2, "Break the cyclone"),
      point(-210, 18, 127, 0, "Calm the surge"),
      point(-226, 63, 65, 5, "Seal the storm core"),
    ],
  },
];
export const relicSites: [string, T.Vector3][] = [
  ["Worli launch roof", v(6, 27.6, 51)],
  ["Market stalls", v(10, 1.7, 6)],
  ["Hospital roof", v(0, 15.7, -60)],
  ["Sea Link airspace", v(-165, 58, -178)],
  ["Airport lookout", v(140, 44, -507)],
  ["Gateway approach", v(80, 16, 261)],
  ["Ocean House kitchen", v(30, 1.4, 381)],
  ["Palm Villa bedroom", v(22, 1.4, 485)],
  ["Coastal Road overlook", v(-81, 21, 366)],
  ["Antilia lookout", v(-24, 49, 93)],
];
export function hoop(g: T.Object3D, r: number, c: string, w = 0.06) {
  const m = new T.Mesh(
    new T.TorusGeometry(r, w, 7, 64),
    new T.MeshBasicMaterial({ color: c }),
  );
  g.add(m);
  return m;
}
export function createCampaign(say: (s: string, d?: number) => void) {
  const ice = new T.Group(),
    surf = new T.Group();
  scene.add(ice, surf);
  for (let i = 0; i < 22; i++) {
    const shard = new T.Mesh(
      new T.OctahedronGeometry(0.65),
      new T.MeshStandardMaterial({
        color: 0x94eaff,
        roughness: 0.2,
        metalness: 0.35,
      }),
    );
    ice.add(shard);
    shard.position.set(
      -46.25 + Math.sin(i) * 0.35,
      14 + Math.cos(i) * 1.1,
      -104 + i * 0.47,
    );
    shard.scale.y = 2.1;
    shard.rotation.z = Math.sin(i * 7);
  }
  // Wave crest faces west, with a rippling wall beneath it.
  const sea = new T.PlaneGeometry(340, 1, 90, 12);
  const wave = new T.Mesh(
    sea,
    new T.MeshStandardMaterial({
      color: 0x126c8d,
      side: T.DoubleSide,
      metalness: 0.26,
      roughness: 0.24,
    }),
  );
  surf.add(wave);
  surf.position.set(-158, 0, 126);
  surf.rotation.y = -Math.PI / 2;
  const edge = new T.BufferGeometry();
  const foam = new T.BufferAttribute(new Float32Array(91 * 3), 3);
  edge.setAttribute("position", foam);
  surf.add(new T.Line(edge, new T.LineBasicMaterial({ color: 0xbaffff })));
  const ties = chapters[3].steps.slice(1).map(({ pos }) => {
    const cables = new T.Group();
    scene.add(cables);
    for (let i = 0; i < 8; i++) {
      const x = pos.x + (i - 3.5) * 3,
        z = 0.6 * (x + 15) - 88;
      const path = new T.CatmullRomCurve3([
        v(x - 6, 6, z + 6),
        v(pos.x + 4, 28 + i * 0.42, pos.z - 6),
        v(x + 5, 6, z - 6),
      ]);
      cables.add(
        new T.Mesh(
          new T.TubeGeometry(path, 18, 0.095, 5, false),
          new T.MeshBasicMaterial({ color: 0xd8a3ff }),
        ),
      );
    }
    return cables;
  });
  const marker = new T.Group(),
    fx = new T.Group(),
    rail = new T.Group(),
    hazard = new T.Group();
  scene.add(marker, fx, rail, hazard);
  const gem = new T.Mesh(
    new T.OctahedronGeometry(1.32),
    new T.MeshStandardMaterial({
      roughness: 0.2,
      metalness: 0.25,
      emissiveIntensity: 0.7,
    }),
  );
  marker.add(gem);
  const rings = [
    hoop(marker, 2.45, "white"),
    hoop(marker, 2.75, "white"),
    hoop(marker, 3, "white", 0.035),
  ];
  const relics = relicSites.map(([, pos]) => {
    const g = new T.Group();
    g.position.copy(pos);
    const a = hoop(g, 0.62, "#ffd37a", 0.036);
    a.rotation.z = 0.6;
    const b = new T.Mesh(
      new T.OctahedronGeometry(0.39),
      new T.MeshBasicMaterial({ color: 0xffdc88, wireframe: true }),
    );
    b.scale.y = 1.6;
    g.add(b);
    scene.add(g);
    return g;
  });
  // A raised coastal commuter line, with four cars that leave once service resumes.
  box(rail, -44, 12, -169, 7, 1, 226, 0x596777);
  for (let i = 0; i < 12; i++)
    box(rail, -44, 5, -64 - i * 19, 2, 14, 3, 0x69778a);
  for (const s of [-1, 1])
    box(rail, -44 + s * 1.35, 12.62, -169, 0.16, 0.28, 226, 0xd2c3a3);
  const train = new T.Group();
  rail.add(train);
  for (let j = 0; j < 4; j++) {
    const z = -99 - j * 12;
    box(train, -44, 14.6, z, 4.35, 3.6, 11.75, 0xe1dbcf);
    box(train, -44, 14, z, 4.41, 0.69, 11.8, 0x9a2558);
    box(train, -44, 16.46, z, 4.56, 0.21, 11.95, 0x646574);
    for (let k = -2; k <= 2; k++)
      box(train, -44, 15.29, z + k * 2.13, 4.44, 0.95, 1.67, 0x18324a);
  }
  const relays = chapters[2].steps.slice(1).map(({ pos }) => {
    const g = new T.Group();
    scene.add(g);
    g.position.set(pos.x, 0, pos.z);
    box(g, 0, 4, 0, 2.4, 11, 2.4, 0x334158);
    box(g, 0, 9.5, 0, 5, 0.4, 5, 0x627b93);
    const beacon = hoop(g, 1.7, "#ff7040", 0.24);
    beacon.position.y = 10;
    beacon.rotation.x = Math.PI / 2;
    return { g, beacon };
  });
  const plumes = Array.from({ length: 18 }, () => {
    const m = new T.Mesh(
      new T.IcosahedronGeometry(1, 1),
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      }),
    );
    hazard.add(m);
    return m;
  });
  const vortex = Array.from({ length: 13 }, (_, i) => {
    const ring = hoop(hazard, 4 + i * 1.1, "#b5ccff", 0.15 + i * 0.04);
    ring.rotation.x = Math.PI / 2;
    return ring;
  });
  const sparks = Array.from({ length: 36 }, () => {
    const m = new T.Mesh(
      new T.OctahedronGeometry(0.17),
      new T.MeshBasicMaterial(),
    );
    fx.add(m);
    return m;
  });
  const waves = Array.from({ length: 5 }, () =>
    hoop(fx, 0.9, "#ffffff", 0.035),
  );
  const run = {
    beat: 0,
    active: false,
    energy: 100,
    cool: 0,
    fxTime: 0,
    kind: 0,
  };
  let departure = 0;
  function goal() {
    return chapters[save.chapter]?.steps[save.step];
  }
  function start() {
    run.active = !!goal();
    run.energy = cap();
  }
  function effect(at: T.Vector3, i: number) {
    run.kind = i;
    run.fxTime = 1.35;
    fx.position.copy(at);
    fx.visible = true;
    for (const m of [...waves, ...sparks]) m.material.color.set(powers[i][3]);
    sound([290, 165, 400, 538, 222, 740][i]);
  }
  function cast(p: T.Vector3, training = false) {
    if (run.cool > 0) return;
    const node = goal(),
      i = save.selected;
    if (run.active && node && !training) {
      if (p.distanceTo(node.pos) > 11) {
        say("Fly within 11 m of the signal");
        return;
      }
      if (node.power === -1) {
        say("Move inside the crystal to discover it");
        return;
      }
      if (node.power !== i) {
        say("Select " + powers[node.power][0] + " on the Astra wheel");
        return;
      }
    }
    if (!training && run.energy < costs[i]) {
      say("Prana recharging");
      return;
    }
    if (!training) run.energy -= costs[i];
    run.cool = 0.85;
    effect(
      run.active && node && !training ? node.pos : p.clone().add(v(0, 1.4, 0)),
      i,
    );
    if (!run.active || training) return;
    const perfect = Math.abs(run.beat) < 0.25;
    if (perfect) save.xp += 50;
    save.step++;
    if (!goal()) {
      const completed = chapters[save.chapter];
      if (save.chapter === 0) departure = 1;
      save.chapter++;
      save.step = 0;
      save.xp += 350;
      run.active = false;
      say(
        save.chapter === 5
          ? "Mumbai is safe · All six Astras restored · +350 XP"
          : completed.name + " complete · +350 XP · Next briefing at HQ",
        5,
      );
    } else
      say(
        (perfect ? "Perfect cast · +50 XP · " : "Signal restored · ") +
          goal().task,
      );
    persist();
  }
  function tick(t: number, dt: number, p: T.Vector3, hq: boolean) {
    run.beat = Math.sin(t * 2.65);
    ice.visible = run.active && save.chapter === 0 && save.step < 2;
    surf.visible = run.active && save.chapter === 4 && save.step <= 2;
    ties.forEach(
      (g, i) =>
        (g.visible =
          save.chapter > 3 || (save.chapter === 3 && save.step > i + 1)),
    );
    if (surf.visible) {
      const pos = sea.attributes.position;
      for (let i = 0; i <= 90; i++) {
        const h =
          18 +
          Math.sin(i * 0.31 + t * 1.9) * 3 +
          Math.sin(i * 0.7 + t * 4) * 1.3;
        for (let j = 0; j <= 12; j++) {
          const f = 1 - j / 12;
          const k = j * 91 + i,
            z = 12 * f * f + Math.sin(i * 0.27 + t) * 3;
          pos.setY(k, h * f - 1.6);
          pos.setZ(k, z);
          if (j === 0) foam.setXYZ(i, pos.getX(i), h - 1.5, z);
        }
      }
      pos.needsUpdate = foam.needsUpdate = true;
      sea.computeVertexNormals();
    }
    run.cool = Math.max(0, run.cool - dt);
    if (!run.cool)
      run.energy = Math.min(cap(), run.energy + dt * (7 + save.kit[1] * 2));
    rail.visible = save.chapter > 0 || run.active;
    if (departure > 0) departure += dt * 12;
    train.position.z = save.chapter > 0 ? -Math.min(123, departure || 123) : 0;
    relays.forEach(({ g, beacon: m }, i) => {
      g.visible = save.chapter === 2 && run.active;
      m.material.color.set(
        save.chapter > 2 || (save.chapter === 2 && save.step > i + 1)
          ? "#62ffde"
          : "#ff694a",
      );
    });
    relics.forEach((g, i) => {
      g.visible = !hq && !save.relics.includes(i);
      if (!g.visible) return;
      g.rotation.y = t * 2;
      g.position.y = relicSites[i][1].y + 0.2 * Math.sin(t * 3);
      if (p.distanceTo(g.position) < 2.7) {
        save.relics.push(i);
        save.xp += 75;
        persist();
        sound(760);
        say("Relic " + save.relics.length + "/" + relics.length + " · +75 XP");
      }
    });
    const node = goal();
    marker.visible = hazard.visible = run.active && !hq && !!node;
    if (node && marker.visible) {
      const pickup = node.power < 0,
        c = powers[pickup ? save.chapter + 1 : node.power][3];
      marker.position.copy(node.pos);
      gem.rotation.y = t * 1.65;
      gem.position.y = 0.4 * Math.sin(3 * t);
      gem.visible = pickup;
      gem.material.color.set(c);
      gem.material.emissive.set(c);
      rings.forEach((m, i) => {
        m.rotation.set(t * 0.6 + i * 2, t + i, 0.2);
        m.material.color.set(c);
      });
      hazard.position.copy(node.pos);
      hazard.position.x += 6;
      plumes.forEach((m, i) => {
        m.visible = !pickup && save.chapter !== 2 && save.chapter !== 3;
        const f = (i / 18 + t * 0.21) % 1;
        m.position.set(Math.sin(i) * 2 + f * 4, f * 12 - 3, Math.cos(i) * 3);
        m.scale.setScalar(1.1 + f * 3);
        m.material.color.set(
          save.chapter === 1 || node.power === 0 ? "#262d40" : c,
        );
        m.material.opacity = (1 - f) * 0.51;
      });
      vortex.forEach((m, i) => {
        m.visible = save.chapter === 4 && save.step !== 2;
        m.position.set(
          26 + Math.sin(t + i * 0.28) * 2.6,
          i * 3 - 12,
          4 * Math.cos(t + i * 0.3),
        );
        m.rotation.y = 0.18 * Math.sin(t + i * 0.45);
        m.scale.setScalar(1.15);
        m.material.transparent = true;
        m.material.opacity = 0.42;
        m.material.color.set(c);
      });
      if (pickup && p.distanceTo(node.pos) < 5) {
        save.step++;
        save.xp += 100;
        persist();
        effect(node.pos, save.chapter + 1);
        say(
          powers[save.chapter + 1][0] +
            " discovered · Open the Astra wheel · +100 XP",
          4,
        );
      }
    }
    run.fxTime = Math.max(0, run.fxTime - dt);
    fx.visible = run.fxTime > 0;
    if (fx.visible) {
      const a = 1 - run.fxTime / 1.35;
      waves.forEach((m, i) => {
        const scale = 0.35 + a * (4 + i * 1.15);
        m.scale.setScalar(scale);
        m.rotation.set(
          run.kind === 0
            ? Math.PI / 2
            : run.kind === 4
              ? a * 4 + i
              : 1.4 + i * 0.22,
          i * a * 0.6,
          a,
        );
        m.position.y = run.kind === 2 ? i * 1.4 * a : 0;
        m.material.transparent = true;
        m.material.opacity = 1 - a;
      });
      sparks.forEach((m, i) => {
        const ang = i * 2.4 + a * run.kind,
          r = 9 * a * (0.5 + (i % 5) * 0.12);
        m.position.set(
          r * Math.sin(ang),
          run.kind === 1
            ? a * (i % 12)
            : run.kind === 3
              ? ((i % 3) - 1) * 4
              : Math.sin(i) * r * 0.55,
          r * Math.cos(ang),
        );
        m.scale.set(1 - a, (run.kind === 3 ? 11 : 2) * (1 - a), 1 - a);
      });
    }
  }
  return { run, goal, start, cast, tick, effect };
}
