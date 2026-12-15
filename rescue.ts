import {
  bayRescue,
  landingPoint,
  pickup,
  dropOff,
  crest,
  approach,
} from "./swell";
import { indexSurfaces } from "./surfaces";
import { rescueStandIn } from "./wardrobe";
import { createCivilian } from "./civilian";
import * as T from "three";
import { scene, walls, box, cube } from "./world";
import { batchBoxes } from "./batches";
import { save, persist, sound } from "./platform";
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const el = (id: string) => document.getElementById(id)!;
const aqua = 0x69ffeb,
  amber = 0xffbe57;
const pad = v(0, 26.2, 46);
const decks = [v(13, 45, 4), v(13, 57, -6), v(13, 69, -1)];
const names = ["Kabir", "Mira", "Tara"];
const palette = [0xf2aa31, 0x4293e8, 0xdd4f70];
function ring(parent: T.Object3D, r: number, c: number, width = 0.08) {
  const m = new T.Mesh(
    new T.TorusGeometry(r, width, 6, 56),
    new T.MeshBasicMaterial({ color: c }),
  );
  m.rotation.x = Math.PI / 2;
  parent.add(m);
  return m;
}
function tower() {
  const g = new T.Group();
  scene.add(g);
  box(g, 23, 37, -1, 14, 74, 18, 0x26394e);
  walls.push({ x: 23, z: -1, w: 14, h: 74, d: 18 });
  for (let y = 3; y <= 74; y += 3) {
    box(g, 23, y, -1, 14.45, 0.22, 18.55, 0xb5a7a0);
    for (let i = 0; i < 6; i++) {
      if ((y * 7 + i * 11) % 5 < 2)
        box(g, 15.97, y - 1.4, -8.5 + i * 3, 0.12, 1.8, 2.42, 0xffce8e, true);
      if ((y + i * 3) % 7 < 3)
        box(
          g,
          17.14 + i * 2.35,
          y - 1.4,
          8.02,
          1.95,
          1.72,
          0.1,
          0xffdeae,
          true,
        );
    }
  }
  for (const p of decks) {
    box(g, 13.6, p.y - 0.24, p.z, 5, 0.42, 7, 0xd9c9b7);
    box(g, 11.08, p.y - 0.19, p.z, 0.1, 0.18, 7, aqua, true);
    box(g, 15.83, p.y + 1.39, p.z, 0.3, 2.78, 2.4, 0x101d2f);
    for (const s of [-1, 1])
      box(g, 13.6, p.y + 0.45, p.z + s * 3.4, 5, 0.9, 0.14, 0x536078);
    walls.push({
      x: 13.6,
      z: p.z,
      w: 5,
      h: p.y - 0.03,
      d: 7,
      base: p.y - 0.45,
    });
  }
  box(g, 23, 74.6, -1, 14.7, 1.2, 18.7, 0xd7b998);
  box(g, 23, 76, -1, 8, 2, 8, 0x4e5970);
  walls.push({ x: 23, z: -1, w: 14.7, h: 75.2, d: 18.7, base: 74 });
  walls.push({ x: 23, z: -1, w: 8, h: 77, d: 8, base: 75 });
  return g;
}
function person(i: number) {
  if (
    !import.meta.env.DEV ||
    new URLSearchParams(location.search).get("civilian") !== "legacy"
  )
    return rescueStandIn(i, palette[i]);
  const body = new T.Group();
  const skin = [0xc58051, 0x99552f, 0xbb754b][i];
  const cloth = palette[i];
  function shape(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
  ) {
    const mesh = new T.Mesh(
      new T.SphereGeometry(1, 10, 8),
      new T.MeshStandardMaterial({ color: c }),
    );
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    body.add(mesh);
    return mesh;
  }
  shape(0, 1.08, 0, 0.27, 0.41, 0.18, cloth);
  shape(0, 1.61, 0, 0.17, 0.21, 0.17, skin);
  shape(0, 1.73, -0.04, 0.187, 0.14, 0.18, 0x241a21);
  const arms = [];
  for (const s of [-1, 1]) {
    shape(s * 0.067, 1.63, 0.155, 0.017, 0.02, 0.015, 0x30232b);
    shape(s * 0.12, 0.47, 0, 0.11, 0.45, 0.12, 0x202a3b);
    shape(s * 0.12, 0.08, 0.04, 0.112, 0.08, 0.17, 0xddd4bd);
    const arm = new T.Group();
    body.add(arm);
    arms.push(arm);
    arm.position.set(s * 0.23, 1.32, 0);
    box(arm, 0, -0.22, 0, 0.146, 0.51, 0.16, cloth);
    box(arm, 0, -0.53, 0, 0.14, 0.18, 0.14, skin);
  }
  return { body, arms };
}
export function createRescue(
  hero: T.Group,
  renderer: T.WebGLRenderer,
  say: (s: string, seconds?: number) => void,
) {
  const building = tower();
  indexSurfaces(building.children);
  batchBoxes(building, cube);
  const swell = bayRescue(scene);
  const group = new T.Group();
  scene.add(group);
  group.visible = false;
  const simple = person(0);
  const kabir = createCivilian(renderer, simple.body, names[0], "kabir");
  const survivors = decks.map((d, i) => {
    const placeholder = i === 0 ? simple : person(i);
    const actor =
      i === 0
        ? kabir
        : createCivilian(
            renderer,
            placeholder.body,
            names[i],
            i === 1 ? "hiker" : "cyclist",
          );
    const citizen = { body: actor.root, arms: placeholder.arms, actor };
    group.add(citizen.body);
    citizen.body.position.copy(d);
    citizen.body.rotation.y = -1;
    const beacon = ring(group, 1.55, amber);
    beacon.position.copy(d);
    beacon.position.y += 0.12;
    return { ...citizen, beacon };
  });
  scene.add(kabir.root);
  kabir.root.visible = false;
  const safe = ring(group, 4.8, aqua, 0.16);
  safe.position.copy(pad);
  safe.position.y += 0.16;
  const cross = new T.Group();
  group.add(cross);
  cross.position.copy(safe.position);
  for (const w of [1, 4]) box(cross, 0, 0, 0, w, 0.038, 4 / w, aqua, true);
  const shield = new T.Group();
  group.add(shield);
  const shell = new T.Mesh(
    new T.SphereGeometry(1.13, 24, 14),
    new T.MeshBasicMaterial({
      color: aqua,
      transparent: true,
      opacity: 0.17,
      depthWrite: false,
    }),
  );
  shield.add(shell);
  ring(shield, 1.1, aqua, 0.025).rotation.z = 0.5;
  const tile = document.createElement("canvas");
  tile.width = tile.height = 96;
  const paint = tile.getContext("2d")!;
  const gradient = paint.createRadialGradient(48, 48, 2, 48, 48, 48);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.34, "rgba(255,255,255,.64)");
  gradient.addColorStop(0.7, "rgba(255,255,255,.16)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  paint.fillStyle = gradient;
  paint.fillRect(0, 0, 96, 96);
  const glow = new T.CanvasTexture(tile);
  const heat = [0xff4b12, 0xff800e, 0xffb320, 0xff3c12].map(
    (color) =>
      new T.SpriteMaterial({
        map: glow,
        color,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
  );
  const fire = new T.Group();
  group.add(fire);
  const flames = Array.from({ length: 54 }, (_, i) => {
    const d = decks[i % 3],
      m = new T.Sprite(heat[i % 4]);
    m.position.set(
      15.45 - Math.sin(i) * 0.6,
      d.y + 1,
      d.z + Math.cos(i * 7.4) * 3.2,
    );
    fire.add(m);
    return m;
  });
  const smoke = Array.from({ length: 30 }, (_, i) => {
    const m = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: 0x291f2c,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
    );
    group.add(m);
    return m;
  });
  const jet = new T.Group();
  group.add(jet);
  const ribbons = decks.flatMap((_, i) =>
    [0, 1].map((side) => {
      const mesh = new T.Mesh(
        new T.BufferGeometry(),
        new T.MeshBasicMaterial({
          color: side ? 0xcbffff : 0x23c5ff,
          transparent: true,
          opacity: side ? 0.86 : 0.58,
          depthWrite: false,
        }),
      );
      jet.add(mesh);
      return { mesh, i, side };
    }),
  );
  function surge() {
    for (const { mesh, i, side } of ribbons) {
      const path = new T.CatmullRomCurve3(
        Array.from({ length: 19 }, (_, k) => {
          const f = k / 18,
            pt = hero.position.clone().lerp(decks[i], f);
          pt.y += 1.5 + Math.sin(f * Math.PI) * 8;
          pt.x += 0.96 + Math.sin(f * 16 + i * 3 + side) * (0.45 + f * 0.67);
          return pt;
        }),
      );
      mesh.geometry.dispose();
      mesh.geometry = new T.TubeGeometry(
        path,
        46,
        side ? 0.105 : 0.32,
        6,
        false,
      );
    }
  }
  const water = Array.from({ length: 66 }, (_, i) => {
    const m = new T.Mesh(
      new T.IcosahedronGeometry(0.14),
      new T.MeshBasicMaterial({ color: i % 3 ? 0x54eaff : 0xe3ffff }),
    );
    jet.add(m);
    return m;
  });
  const gate = ring(group, 3.35, amber, 0.12);
  const gateInner = ring(group, 3.05, 0xffefbb, 0.032);
  const streaks = new T.Group();
  hero.add(streaks);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const trail = box(
        streaks,
        side * (0.56 + i * 0.09),
        1.11 + i * 0.06,
        1.55,
        0.03,
        0.032,
        2.6 - i * 0.44,
        i === 0 ? 0xeaffff : aqua,
        true,
      );
      trail.rotation.y = 0.08 * side;
    }
  }
  streaks.visible = false;
  const pulse = ring(scene, 1, aqua, 0.055);
  pulse.visible = false;
  let shock = 0;
  function landing() {
    shock = 0.55;
    pulse.position.copy(hero.position);
    pulse.position.y += 0.14;
    sound(68);
  }
  const state = {
    marine: false,
    via: false,
    active: false,
    carrying: false,
    saved: 0,
    seconds: 0,
    gates: 0,
    casting: 0,
    near: false,
    target: v(0, 0, 0),
    current: 0,
  };
  let order = [0, 1, 2],
    bonus = false;
  function route() {
    if (state.marine) {
      state.current = 0;
      state.near = false;
      bonus = false;
      state.target.copy(state.carrying ? dropOff : pickup);
      gate.position.copy(state.carrying ? crest : approach);
      gate.lookAt(state.target);
      gateInner.position.copy(gate.position);
      gateInner.quaternion.copy(gate.quaternion);
      return;
    }
    state.current = order[Math.min(2, state.saved)];
    state.target.copy(
      state.carrying || state.saved === 3 ? pad : decks[state.current],
    );
    if (!state.carrying && state.saved < 3) state.target.x = 9.7;
    state.target.y += state.carrying || state.saved === 3 ? 0.9 : 0.6;
    state.near = false;
    bonus = false;
    gate.position.copy(state.target).lerp(pad, 0.5);
    if (state.carrying) gate.position.copy(decks[state.current]).lerp(pad, 0.5);
    gate.position.x +=
      (state.current + Number(state.carrying)) % 2 ? 4.4 : -5.4;
    gate.lookAt(state.target);
    gateInner.position.copy(gate.position);
    gateInner.quaternion.copy(gate.quaternion);
  }
  function start(marine = false) {
    Object.assign(state, {
      marine,
      via: marine && hero.position.z < 147,
      active: true,
      carrying: false,
      saved: 0,
      seconds: 0,
      gates: 0,
      casting: 0,
    });
    order = Math.random() < 0.5 ? [0, 2, 1] : [0, 1, 2];
    fire.visible = !marine;
    smoke.forEach((m) => (m.visible = !marine));
    safe.position.copy(marine ? dropOff : pad);
    safe.position.y += 0.12;
    cross.position.copy(safe.position);
    cross.scale.setScalar(marine ? 0.48 : 1);
    route();
    group.add(kabir.root);
    group.visible = true;
    sound(392);
  }
  function stop() {
    scene.add(kabir.root);
    kabir.root.visible = false;
    state.marine = false;
    state.via = false;
    state.active = false;
    group.visible = false;
    state.carrying = false;
    state.casting = 0;
  }
  function interact() {
    if (state.casting) return;
    if (!state.near) {
      say("Fly closer to the marker", 1);
      return;
    }
    if (state.marine) {
      if (!state.carrying) {
        state.carrying = true;
        state.via = true;
        sound(510);
        say("Kabir secured · Over the seawall to Bhel Puri", 2);
        route();
      } else {
        state.saved = 1;
        state.carrying = false;
        state.casting = 1.45;
        state.near = false;
        landing();
        sound(650);
      }
      return;
    }
    if (state.saved === 3) {
      surge();
      state.casting = 2.6;
      sound(246);
      return;
    }
    if (state.carrying) {
      state.saved++;
      state.carrying = false;
      landing();
      say(
        state.saved === 3
          ? "All three safe · Cast Varunastra"
          : names[state.current] + " is safe · " + state.saved + "/3",
        1.6,
      );
    } else {
      state.carrying = true;
      sound(510);
      say(names[state.current] + " secured · Return to the green cross", 1.5);
    }
    route();
  }
  function tick(t: number, dt: number, accelerating: boolean) {
    swell(t, state.marine);
    streaks.visible = accelerating;
    streaks.scale.z = 0.89 + 0.15 * Math.sin(t * 21);
    shock = Math.max(0, shock - dt);
    pulse.visible = shock > 0;
    if (shock) {
      pulse.scale.setScalar(1 + (0.55 - shock) * 14);
      pulse.material.transparent = true;
      pulse.material.opacity = shock / 0.55;
    }
    if (!state.active) {
      kabir.promenade(hero.position, dt);
      simple.arms[0].rotation.z =
        kabir.root.userData.pose === "wave"
          ? -2.55 + 0.4 * Math.sin(t * 6)
          : -0.16;
      simple.arms[1].rotation.z = 0.16;
      return;
    }
    state.seconds += dt;
    const p = hero.position;
    if (state.marine) {
      const returning = state.carrying || state.saved === 1;
      const guide = returning ? crest : approach;
      if (p.distanceTo(guide) < 4.6 || p.distanceTo(state.target) < 6)
        state.via = false;
      state.near =
        !state.casting &&
        p.distanceTo(state.target) < (returning ? 2.63 : 3.48) &&
        (!returning || p.y < 2);
      gate.visible = gateInner.visible = state.via && !state.casting;
      gateInner.scale.setScalar(0.96 + 0.045 * Math.sin(t * 4));
      safe.visible = cross.visible = returning;
      safe.scale.setScalar(0.46 + 0.025 * Math.sin(t * 4));
      shield.visible = state.carrying;
      jet.visible = false;
      survivors.forEach(({ body, beacon }, i) => {
        body.visible = i === 0;
        beacon.visible = i === 0 && !returning;
      });
      const { body, beacon, actor, arms } = survivors[0];
      beacon.position.copy(landingPoint);
      beacon.position.y += 0.1;
      beacon.scale.setScalar(1 + 0.1 * Math.sin(5 * t));
      beacon.material.color.setHex(amber);
      if (state.carrying) {
        body.position
          .set(-1.43, 0.22 + 0.07 * Math.sin(t * 5), 0.44)
          .applyAxisAngle(T.Object3D.DEFAULT_UP, hero.rotation.y)
          .add(p);
        body.rotation.y = hero.rotation.y + Math.PI;
        shield.position.copy(body.position);
        shield.position.y += 0.91;
      } else {
        body.position.copy(landingPoint);
        if (state.saved) body.position.set(10.04, 0.084, 185.1);
        body.rotation.y = Math.atan2(
          p.x - body.position.x,
          p.z - body.position.z,
        );
      }
      actor.update(state.carrying ? "carry" : "wave", dt);
      arms[0].rotation.z = state.carrying
        ? -0.6
        : -2.55 + 0.4 * Math.sin(t * 6);
      arms[1].rotation.z = state.carrying ? 0.6 : 0.23;
      if (state.casting) {
        state.casting -= dt;
        if (state.casting <= 0) {
          save.rescues++;
          save.xp += 200;
          persist();
          sound(885);
          say("Kabir is safe · +200 XP · Marine Drive", 4);
          stop();
          return true;
        }
      }
      return;
    }
    safe.visible = cross.visible = true;
    survivors.forEach(({ beacon }, i) => {
      beacon.position.copy(decks[i]);
      beacon.position.y += 0.12;
    });
    state.near = p.distanceTo(state.target) < 5.6;
    if (!bonus && state.saved < 3 && p.distanceTo(gate.position) < 3.4) {
      bonus = true;
      state.gates++;
      sound(820);
      say("Perfect line · +25 XP", 1);
    }
    gate.visible = gateInner.visible = !bonus && state.saved < 3;
    gateInner.scale.setScalar(0.96 + 0.05 * Math.sin(t * 6));
    safe.scale.setScalar(0.96 + 0.04 * Math.sin(t * 5));
    survivors.forEach(({ body, arms, beacon, actor }, i) => {
      const n = order.indexOf(i),
        rescued = n < state.saved,
        carried = state.carrying && n === state.saved;
      beacon.visible = !rescued && !carried;
      beacon.material.color.setHex(n === state.saved ? amber : 0xe46741);
      beacon.scale.setScalar(1 + 0.09 * Math.sin(6 * t));
      body.visible = true;
      if (carried) {
        body.position
          .set(-1.58, 0.25 + 0.08 * Math.sin(t * 6), 0.4)
          .applyAxisAngle(T.Object3D.DEFAULT_UP, hero.rotation.y)
          .add(p);
        body.rotation.y = hero.rotation.y + Math.PI;
        shield.position.copy(body.position);
        shield.position.y += 0.91;
      } else {
        if (rescued) body.position.set(-3 + 3 * n, 26.2, 51.6);
        else body.position.copy(decks[i]);
        body.rotation.y = rescued ? Math.PI : -1;
      }
      actor.update(carried ? "carry" : rescued ? "idle" : "wave", dt);
      arms[0].rotation.z = carried
        ? -0.6
        : rescued
          ? -0.16
          : -2.55 + 0.4 * Math.sin(t * 6 + i);
      arms[1].rotation.z = carried ? 0.6 : 0.23;
    });
    shield.visible = state.carrying;
    const scale = state.casting ? Math.min(1, state.casting / 1.95) : 1;
    flames.forEach((m, i) => {
      const f = (t * 1.2 + i * 0.317) % 1;
      m.position.y = decks[i % 3].y + 0.8 + f * 2.6;
      m.scale.set(3.9 - 2 * f, 6 - 3 * f, 1).multiplyScalar(scale);
    });
    smoke.forEach((m, i) => {
      const f = (t * 0.15 + i * 0.137) % 1,
        d = decks[i % 3];
      m.position.set(
        15 + f * 7,
        d.y + 3 + f * 29,
        d.z + f * 10 + Math.cos(i * 7) * 2,
      );
      m.scale.setScalar((8 + f * 14) * scale);
      m.material.opacity = (1 - f) * 0.88;
    });
    jet.visible = state.casting > 0;
    if (state.casting) {
      water.forEach((m, i) => {
        const f = (i / 66 + t * 1.45) % 1;
        m.position.copy(p).lerp(decks[i % 3], f);
        m.position.y += 1.5 + Math.sin(f * Math.PI) * 8;
        m.position.x += 1 + Math.cos(i) * f * 1.9;
      });
      state.casting -= dt;
      if (state.casting <= 0) {
        const xp = 300 + state.gates * 25 + (state.seconds <= 150 ? 150 : 0);
        const record = save.bestTime === 0 || state.seconds < save.bestTime;
        if (record) save.bestTime = state.seconds;
        save.xp += xp;
        save.rescues += 3;
        persist();
        stop();
        sound(890);
        landing();
        say(
          "3 rescued · +" +
            xp +
            " XP · " +
            (record ? "New best " : "") +
            state.seconds.toFixed(1) +
            "s · " +
            rank(),
          5,
        );
        return true;
      }
    }
  }
  return {
    state,
    start,
    stop,
    tick,
    interact,
    landing,
    prepare: kabir.prepare,
    name: () => names[state.current],
  };
}
export function rank() {
  return save.xp >= 1800
    ? "Mumbai Guardian"
    : save.xp >= 750
      ? "City Protector"
      : save.xp >= 300
        ? "Local Hero"
        : "Unknown Vigilante";
}
