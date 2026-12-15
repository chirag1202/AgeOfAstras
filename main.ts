import { stageFrame } from "./warmup";
import { ambience } from "./platform";
import { bay, seaEdge } from "./bay";
import { approach, crest, landingPoint } from "./swell";
import { surface, board, followDeck } from "./surfaces";
import { carts, clock, timeLabel } from "./mumbai";
import { updateMumbai } from "./world";
import { stopPA } from "./platform";
import "./observatory.css";
import {
  createCampaign,
  cap,
  powers,
  known,
  costs,
  unlocked,
  chapters,
  relicSites,
  v,
} from "./campaign";
import { haven } from "./haven";
import { climate } from "./world";
import { createRescue, rank } from "./rescue";
import { interior, homes } from "./promenade";
import { traffic, trafficHit, type Impact } from "./life";
import { land, district, destinations, bridgeAngle } from "./city";
import "./style.css";
import "./mumbai.css";
import { Smartphone, Bird, ChevronDown, ChevronUp } from "lucide";
import {
  createIcons,
  Volume2,
  VolumeX,
  Map as MapIcon,
  ScanEye,
  Pause,
  Feather,
  Waves,
  Plus,
  X,
  LocateFixed,
  MapPin,
} from "lucide";
import * as T from "three";
import {
  scene,
  camera,
  buildCity,
  animateWorld,
  walls,
  van,
  box,
  animateCast,
} from "./world";
import { models, showHeroes, drawSelection } from "./selection";
const hero = new T.Group();
scene.add(hero);
let pose = models[0].pose;
import {
  load,
  save,
  persist,
  gameplay,
  retry,
  sound,
  toggleSound,
} from "./platform";
import { radar, setupMap } from "./map";

createIcons({
  icons: {
    Smartphone,
    Bird,
    ChevronDown,
    ChevronUp,
    Volume2,
    VolumeX,
    Map: MapIcon,
    ScanEye,
    Pause,
    Feather,
    Waves,
    Plus,
    X,
    LocateFixed,
    MapPin,
  },
});
const el = (id: string) => document.getElementById(id)!;
const world = el("world");
const mobile =
  navigator.maxTouchPoints > 0 || matchMedia("(pointer:coarse)").matches;
document.body.classList.toggle("mobile", mobile);
const renderer = new T.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance",
});
renderer.shadowMap.enabled = !mobile;
renderer.shadowMap.type = T.PCFShadowMap;
world.append(renderer.domElement);
// Scale just the WebGL buffer. Touch hit targets and HUD stay in CSS pixels.
let renderScale = 1;
function sizeBuffer() {
  const ratio = Math.min(
    Math.max(devicePixelRatio, mobile ? 1.15 : 1.35),
    mobile ? 1.6 : 2.4,
    Math.sqrt((mobile ? 1_250_000 : 5_500_000) / (innerWidth * innerHeight)),
  );
  renderer.setDrawingBufferSize(innerWidth, innerHeight, ratio * renderScale);
}
function resize() {
  sizeBuffer();
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 1 ? 82 : 63;
  camera.updateProjectionMatrix();
}
resize();
addEventListener("resize", resize);
let sampledMs = 0, samples = 0, slowWindows = 0, fastWindows = 0;
function mobileBudget(ms: number) {
  if (document.hidden || ms <= 0 || ms > 250) return;
  sampledMs += ms;
  samples++;
  if (sampledMs < 2000) return;
  // Ignore one-off stalls. Require two slow windows to step down, six
  // consistently fast ones before trying the next higher resolution.
  const average = sampledMs / samples;
  sampledMs = samples = 0;
  slowWindows = average > 22 ? slowWindows + 1 : 0;
  fastWindows = average < 17.6 ? fastWindows + 1 : 0;
  if (slowWindows < 2 && fastWindows < 6) return;
  const next = T.MathUtils.clamp(Math.round(renderScale * 10) +
    (slowWindows >= 2 ? -1 : 1), 7, 10) / 10;
  slowWindows = fastWindows = 0;
  if (next !== renderScale) {
    renderScale = next;
    sizeBuffer();
  }
}
const saveReady = load();
performance.mark("astra:city-start");
buildCity();
performance.measure("astra:city", "astra:city-start");
models.forEach((model) =>
  model.hero.traverse((object) => {
    if (object instanceof T.Mesh) object.castShadow = true;
  }),
);
// Hiding the suit must not invalidate every lit shader in first person.
const hiddenSuitLight = new T.PointLight(0, 0);
hiddenSuitLight.visible = false;
scene.add(hiddenSuitLight);
const p = hero.position;
let health = 100,
  protection = 0,
  stun = 0,
  respawn = 0;
const impulse = new T.Vector3();
function hit({ damage, dx, dz }: Impact) {
  if (protection > 0 || respawn > 0 || tour) return;
  damage = Math.round(damage * (1 - 0.15 * save.kit[0]));
  health = Math.max(0, health - damage);
  protection = 1.65;
  stun = 0.68;
  impulse.set(dx, 0, dz);
  vy = 3.6;
  grounded = false;
  sound(78);
  if (health === 0) {
    respawn = 1.6;
    say("Knocked out · Returning to checkpoint", 1.55);
  } else say("Impact  −" + damage + " HP", 1.1);
}
function updateHealth(dt: number) {
  protection = Math.max(0, protection - dt);
  stun = Math.max(0, stun - dt);
  if (respawn > 0) {
    respawn = Math.max(0, respawn - dt);
    if (respawn === 0) {
      if (mission.active) endRescue();
      spawn(save.checkpoint === "roof");
      waypoint = null;
    }
  }
  const tilt = respawn ? 1 : Math.sin((Math.PI * stun) / 0.68);
  hero.rotation.z = tilt * 1.22 * Math.sign(impulse.x || 1);
  el("impact").style.opacity = String(Math.max(0, (protection - 1.12) * 1.7));
  label("hpNumber", String(health));
  el("hpFill").style.transform = "scaleX(" + health / 100 + ")";
  el("health").classList.toggle("hurt", health <= 36);
  el("health").setAttribute("aria-valuenow", String(health));
}
let yaw = 0,
  pitch = 0.178,
  first = false,
  vy = 0,
  grounded = true,
  flying = false;
let paused = false,
  ready = false,
  done = false,
  stage = 0,
  diversion = 0,
  travel = 0,
  elapsed = 0;
let mapping = false;
let powered = false,
  intro = true;
const held = new Set<string>();

const rescue = createRescue(hero, renderer, say),
  mission = rescue.state;
let callDelay = 3,
  aimUntil = 0,
  ringTime = 0,
  boosting = false,
  zoomKick = 0,
  landingPose = 0;
const call = el("call");
let bayCall = true,
  assist = false;
function dispatch(marine = true) {
  bayCall = marine;
  call.querySelector("h3")!.textContent = marine
    ? "Caught by the tide"
    : "High-rise fire";
  call.querySelector("p")!.textContent = marine
    ? "Marine Drive · Kabir is stranded below the seawall. Bring him back to the bhel puri cart."
    : "Worli · Three people trapped on balconies. Fly them to the rescue pad.";
  call.querySelector(".reward")!.textContent = marine
    ? "SUNSET RESCUE   ·   200 XP"
    : "300 XP   ·   Bonus for finishing in 2:30";
  if (!el("phone").hidden) phone();
  ringTime = 0;
  call.hidden = false;
  callDelay = Infinity;
  sound(545);
}
function calls(dt: number) {
  if (inside || story.run.active) return;
  if (
    mission.active ||
    tour ||
    stun ||
    respawn ||
    !el("phone").hidden ||
    document.hidden
  )
    return;
  if (stage && call.hidden) return;
  if (call.hidden) {
    if (!interior(p.x, p.y, p.z) && !document.hidden) callDelay -= dt;
    if (callDelay <= 0) dispatch();
  } else {
    const previous = ringTime;
    ringTime += dt;
    if (ringTime > 20) {
      call.hidden = true;
      return;
    }
    if (Math.floor(previous * 6) !== Math.floor(ringTime * 6)) {
      const beat = Math.floor(ringTime * 6) % 16;
      if (beat < 4) sound([545, 689, 817, 689][beat]);
    }
  }
}
function endRescue() {
  assist = false;
  rescue.stop();
  callDelay = 115 + Math.random() * 95;
}
el("ignore").onclick = () => {
  call.hidden = true;
  say("Call back anytime from your phone", 2);
};
el("towerCall").onclick = () => dispatch(false);
el("callback").onclick = () => {
  if (mission.active) {
    endRescue();
    phone();
    say("Rescue cancelled · Call back to retry");
    return;
  }
  dispatch();
};
el("accept").onclick = () => {
  call.hidden = true;
  if (tour) {
    tour = null;
  }
  waypoint = null;
  intro = false;
  rescue.start(bayCall);
  assist = false;
  if (bayCall) {
    clock.minutes = 1059;
    say(mobile ? "Tap BOOST to fly to Kabir" : "Hold R to fly to Kabir", 2.6);
    return;
  }
  aimUntil = elapsed + 1.3;
  say("Hold " + (mobile ? "BOOST" : "R") + " to fly to " + rescue.name(), 2);
};
el("boost").onpointerdown = (e) => {
  el("boost").setPointerCapture(e.pointerId);
  if (mission.marine && mobile) {
    assist = !assist;
    return;
  }
  held.add("boost");
};
el("boost").onlostpointercapture = () => held.delete("boost");
const story = createCampaign(say),
  base = haven();
let inside = false,
  tab = 0,
  skyState = "Twilight";
const wheel = el("wheel"),
  station = el("station");
const previous = v(0, 0, 0);
let oldYaw = 0,
  oldPitch = 0,
  oldPowered = false;
function setPanel(panel?: HTMLElement) {
  overlay(!!panel);
  el("menu").hidden = true;
  if (panel) panel.hidden = false;
}
function appearance() {
  for (const m of models)
    m.hero.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return;
      for (const mat of Array.isArray(obj.material)
        ? obj.material
        : [obj.material]) {
        if (mat.userData.finish)
          mat.color.setHex(
            [mat.userData.finish, 0xae3357, 0x128977][save.finish],
          );
      }
    });
}
function enter() {
  if (paused || respawn || stun) return;
  if (mission.active || stage) {
    say("Finish the current emergency before entering HQ");
    return;
  }
  if (inside) {
    consoleTab(0);
    return;
  }
  if (!el("phone").hidden) phone();
  call.hidden = true;
  callDelay = 45;
  tour = null;
  waypoint = null;
  previous.copy(p);
  oldYaw = yaw;
  oldPitch = pitch;
  oldPowered = powered;
  say("");
  inside = base.g.visible = true;
  document.body.classList.add("inHQ");
  p.set(-123, 52.08, 30);
  yaw = -Math.PI / 2;
  pitch = 0.065;
  hero.rotation.y = yaw;
  intro = false;
  powered = flying = false;
  grounded = true;
  vy = 0;
  setPanel();
  sound(345);
}
function exitHQ() {
  if (!inside) return;
  inside = base.g.visible = false;
  document.body.classList.remove("inHQ");
  p.copy(previous);
  yaw = hero.rotation.y = oldYaw;
  pitch = oldPitch;
  powered = oldPowered;
  grounded = false;
  vy = 0;
  setPanel();
}
function launchChapter() {
  if (inside) exitHQ();
  if (!story.run.active || !story.goal()) return;
  if (
    interior(p.x, p.y, p.z) ||
    walls.some(
      (w) =>
        w.base &&
        p.y < w.base &&
        Math.abs(p.x - w.x) < w.w / 2 + 0.28 &&
        Math.abs(p.z - w.z) < w.d / 2 + 0.28,
    )
  ) {
    say("Step outside to launch");
    return;
  }
  const node = story.goal(),
    pickup = node.power === -1;
  tour = {
    x: node.pos.x - (pickup ? 0 : 7),
    z: node.pos.z,
    y: node.pos.y,
    name: node.task,
  };
  waypoint = null;
  powered = true;
  intro = false;
  flying = grounded = false;
  vy = 0;
  sound(290);
}
function consoleTab(n: number) {
  if (!inside) return;
  tab = n;
  setPanel(station);
  document
    .querySelectorAll<HTMLElement>("[data-tab]")
    .forEach((b) => b.classList.toggle("on", Number(b.dataset.tab) === tab));
  const content = el("stationContent");
  const c = chapters[save.chapter];
  if (n === 0) {
    content.innerHTML = c
      ? `<small>CHAPTER 0${save.chapter + 1} / 05 &nbsp; · &nbsp; ${c.district}</small><h3>${c.name}</h3><p>${c.brief}</p><p>Next · ${story.goal().task}</p><button class="primary" id="deploy">${story.run.active || save.step ? "Resume" : "Start"} mission ↗</button>${story.run.active ? '<button id="standDown" style="width:100%;margin-top:8px">Pause campaign</button>' : ""}`
      : `<small>CAMPAIGN COMPLETE</small><h3>Mumbai is safe</h3><p>The storm has passed. All six Astras are yours to wield. Search for the remaining relics or answer civilian calls.</p>`;
    if (c)
      el("deploy").onclick = () => {
        story.start();
        exitHQ();
        launchChapter();
      };
    if (story.run.active)
      el("standDown").onclick = () => {
        story.run.active = false;
        consoleTab(0);
      };
  } else if (n === 1) {
    const points =
      Math.floor(save.xp / 150) - save.kit.reduce((a, b) => a + b, 0);
    content.innerHTML =
      `<small>${Math.max(0, points)} UPGRADE POINTS · ${save.xp} XP</small><p>Earn one point every 150 XP. Rank stays intact.</p>` +
      ["Armour plating", "Prana capacity", "Flight boost"]
        .map(
          (title, i) =>
            `<div class="statrow"><div><b>${title} · ${save.kit[i]}/3</b><span>${["−15% impact damage", "+25 Prana and faster recovery", "+10% boost speed"][i]}</span></div><button data-up="${i}" ${save.kit[i] === 3 || points < 1 ? "disabled" : ""}>${save.kit[i] === 3 ? "Max" : "Upgrade"}</button></div>`,
        )
        .join("") +
      `<div class="statrow"><b>Suit finish</b><button id="tint">${["Midnight", "Garnet", "Jade"][save.finish]} ↻</button></div><button class="primary" id="repair">Repair suit · ${health} HP</button>`;
    content.querySelectorAll<HTMLElement>("[data-up]").forEach(
      (b) =>
        (b.onclick = () => {
          save.kit[Number(b.dataset.up)]++;
          persist();
          sound(650);
          consoleTab(1);
        }),
    );
    el("repair").onclick = () => {
      health = 100;
      story.run.energy = cap();
      sound(520);
      consoleTab(1);
    };
    el("tint").onclick = () => {
      save.finish = (save.finish + 1) % 3;
      appearance();
      persist();
      consoleTab(1);
    };
  } else {
    const hint = relicSites.find((_, i) => !save.relics.includes(i));
    content.innerHTML = `<small>ASTRA VAULT · ${unlocked() + 1}/6</small><h3>${save.relics.length}/10 lost relics</h3><p>${hint ? "Signal near " + hint[0] + ". Look for a floating gold crystal. Each is worth 75 XP." : "All ten relics recovered."}</p><p>${powers
      .filter((_, i) => known(i))
      .map((a) => a[0])
      .join(
        " · ",
      )}</p><button id="choosePower" class="primary">Choose Astra</button><button id="training">Train with ${powers[save.selected][0]}</button>`;
    el("choosePower").onclick = () => {
      setPanel();
      openWheel();
    };
    el("training").onclick = () => {
      setPanel();
      story.run.cool = 0;
      story.cast(v(-115, 53, 30), true);
      say("Training · " + powers[save.selected][0]);
    };
  }
}
function openWheel() {
  if (!wheel.hidden) {
    setPanel();
    return;
  }
  if (paused || mission.active || stage) {
    say("Finish the current rescue to change Astras");
    return;
  }
  setPanel(wheel);
  el("wheelText").innerHTML =
    `<small>ASTRA WHEEL</small><b>${powers[save.selected][0]}</b>${powers[save.selected][4]}<br>${costs[save.selected]} Prana`;
  document.querySelectorAll<HTMLElement>("[data-ability]").forEach((b) => {
    const i = Number(b.dataset.ability);
    b.style.color = known(i) ? powers[i][3] : "#8696ab";
    b.classList.toggle("equipped", save.selected === i);
    b.innerHTML =
      "<span>" + (known(i) ? powers[i][2] : "◇") + "</span>" + powers[i][0];
  });
}
powers.forEach((a, i) => {
  const b = document.createElement("button");
  b.dataset.ability = String(i);
  b.style.left = 50 + 38 * Math.sin((i * Math.PI) / 3) + "%";
  b.style.top = 50 - 38 * Math.cos((i * Math.PI) / 3) + "%";
  b.onclick = () => {
    if (!known(i)) {
      el("wheelText").innerHTML =
        "<b>" + a[0] + "</b>Find the core in chapter " + i + " at HQ";
      return;
    }
    save.selected = i;
    persist();
    sound(460);
    setPanel();
    say(a[0] + " · " + a[4], 1.6);
  };
  el("orbit").append(b);
});
el("wheelClose").onclick = () => setPanel();
el("wheelKey").onclick = openWheel;
el("hqKey").onclick = el("phoneHQ").onclick = enter;
el("route").onclick = () => {
  if (tour) {
    tour = null;
    return;
  }
  launchChapter();
};
el("leave").onclick = exitHQ;
el("stationClose").onclick = el("exploreHQ").onclick = () => setPanel();
document
  .querySelectorAll<HTMLElement>("[data-tab]")
  .forEach((b) => (b.onclick = () => consoleTab(Number(b.dataset.tab))));
function specialHUD() {
  el("precision").hidden = true;
  const active = story.run.active,
    skill = powers[save.selected];
  label("prana", String(Math.floor(story.run.energy)));
  label("sigil", skill[2]);
  el("sigil").style.color = skill[3];
  el("route").hidden = !active || inside;
  el("callback").hidden = active;
  el("towerCall").hidden = active || mission.active || inside;
  if (inside) {
    label("area", "SECRET HQ");
    label("chapter", "OBSERVATORY   /   " + skyState.toUpperCase());
    const spot = base.local(p);
    label(
      "goal",
      Math.abs(spot.x) > 5
        ? "Astra vault"
        : spot.z < 3
          ? "City dispatch"
          : "Astra headquarters",
    );
    label(
      "detail",
      mobile
        ? "Tap waves for missions, upgrades and training"
        : "E · Mission console    Q · Astra wheel    H · HQ controls",
    );
    label("ability", "Console");
    label("state", "ONLINE");
    el("cast").setAttribute("aria-label", "Open mission console");
    return;
  }
  if (
    !mission.active &&
    !stage &&
    (active || done || distance() > 23 || p.y > 6)
  ) {
    label("ability", skill[0]);
    label(
      "state",
      story.run.energy < costs[save.selected]
        ? "CHARGING"
        : costs[save.selected] + " PRANA",
    );
    el("cast").setAttribute("aria-label", "Cast " + skill[0]);
  }
  if (!active) return;
  const node = story.goal(),
    pickup = node.power < 0,
    near = p.distanceTo(node.pos) < 11;
  const target = pickup ? "Core" : powers[node.power][0];
  label(
    "chapter",
    "0" +
      (save.chapter + 1) +
      "   /   " +
      chapters[save.chapter].district.toUpperCase() +
      " · " +
      skyState,
  );
  label("goal", node.task);
  label(
    "detail",
    tour
      ? "Move to take manual control"
      : !near
        ? (mobile ? "Tap Fly to signal" : "G · Fly to signal") +
          " · " +
          Math.round(p.distanceTo(node.pos)) +
          " m"
        : pickup
          ? "Move into the crystal"
          : save.selected !== node.power
            ? (mobile ? "Tap Prana" : "Q · Astra wheel") + " · Select " + target
            : (mobile ? "Tap waves" : "Press E") + " · " + target,
  );
  if (near && !pickup && !tour && save.selected === node.power) {
    el("precision").hidden = false;
    el("needle").style.left = 50 + story.run.beat * 48 + "%";
  }
  label("route", tour ? "Stop flight" : "Fly to signal");
  label("dispatch", chapters[save.chapter].name);
  label("brief", node.task);
  label(
    "progress",
    "Stage " + (save.step + 1) + " / " + chapters[save.chapter].steps.length,
  );
}

function toggleFlight() {
  if (inside) return;
  assist = false;
  if (paused || respawn || stun || mission.casting) return;
  if (interior(p.x, p.y, p.z)) {
    say("Step outside to fly");
    return;
  }
  tour = null;
  if (powered && !Number.isFinite(surface(p.x, p.z, p.y + 0.21).height)) {
    say("Move over a deck or rooftop to land");
    return;
  }
  intro = false;
  powered = !powered;
  flying = false;
  vy = powered ? 9 : -3;
  landing = !powered;
  board(p, landing ? surface(p.x, p.z, p.y + 0.21).support : undefined);
  grounded = false;
  if (powered) sound(218);
}
function phone() {
  call.hidden = true;
  const panel = el("phone");
  panel.hidden = !panel.hidden;
  el("phoneBtn").setAttribute("aria-expanded", String(!panel.hidden));
}
el("phoneBtn").onclick = phone;
el("dismiss").onclick = phone;
el("dispatchMap").onclick = () => {
  phone();
  openMap();
};
el("fly").onclick = toggleFlight;
for (const id of ["rise", "drop"]) {
  const btn = el(id);
  btn.onpointerdown = (e) => {
    btn.setPointerCapture(e.pointerId);
    held.add(id);
  };
  btn.onlostpointercapture = () => held.delete(id);
}

const shards = [
  { name: "Pump yard", x: 13, z: -28 },
  { name: "Worli Market", x: 10, z: 12 },
  { name: "Worli Sea Face", x: -11, z: 30 },
].map(({ name, x, z }) => {
  const mesh = new T.Group();
  const gem = new T.Mesh(
    new T.OctahedronGeometry(0.54),
    new T.MeshBasicMaterial({ color: 0x7cfff1 }),
  );
  gem.scale.y = 1.5;
  mesh.add(gem);
  for (const r of [0.87, 1.06]) {
    const ring = new T.Mesh(
      new T.TorusGeometry(r, 0.027, 6, 48),
      new T.MeshBasicMaterial({ color: 0xffda85 }),
    );
    ring.rotation.x = r > 0.9 ? Math.PI / 2 : 0;
    mesh.add(ring);
  }
  mesh.position.set(x, 1.5, z);
  scene.add(mesh);
  return { name, mesh };
});
function remaining() {
  return shards.filter((s) => !save.discoveries.includes("Shard · " + s.name));
}
function explore() {
  for (const { name, mesh } of shards) {
    const id = "Shard · " + name;
    mesh.visible = done && !save.discoveries.includes(id);
    if (!mesh.visible) continue;
    mesh.position.y = 1.6 + 0.2 * Math.sin(elapsed * 3);
    mesh.rotation.y = elapsed * 1.8;
    if (p.distanceTo(mesh.position) < 2.6) {
      save.discoveries.push(id);
      persist();
      sound(750);
      say(
        remaining().length
          ? "Astra fragment found · " + name
          : "All three fragments found · Worli complete",
      );
    }
  }
}
let tour: typeof destinations.bridge | null = null;
let waypoint: T.Vector3 | null = null;
const key = new Set<string>(),
  stick = new T.Vector2();
const goal = new T.Vector3(0, 3, -31),
  vector = new T.Vector3();
const preview = new T.Group();
scene.add(preview);
for (let i = 0; i < 6; i++) {
  for (const s of [-1, 1]) {
    const mark = box(
      preview,
      2 + i * 2,
      0.62,
      -33 + s * 0.52,
      1.7,
      0.09,
      0.25,
      0x83fff8,
      true,
    );
    mark.rotation.y = s * 0.7;
  }
}
const shadow = new T.Mesh(
  new T.CircleGeometry(0.52, 24),
  new T.MeshBasicMaterial({
    color: 0x071127,
    opacity: 0.45,
    transparent: true,
  }),
);
shadow.rotation.x = -Math.PI / 2;
scene.add(shadow);
function say(msg: string, seconds = 3) {
  el("notice").textContent = msg;
  clearTimeout(messageTimer);
  messageTimer = window.setTimeout(
    () => (el("notice").textContent = ""),
    seconds * 1000,
  );
}
let messageTimer = 0;
function spawn(roof: boolean) {
  if (inside) exitHQ();
  board(p);
  landing = assist = false;
  health = 100;
  protection = stun = respawn = 0;
  impulse.set(0, 0, 0);
  hero.rotation.z = 0;
  p.set(0, roof ? 26.17 : 0.09, roof ? 40 : 1);
  vy = 0;
  grounded = true;
  flying = false;
  yaw = 0;
  pitch = roof ? 0.178 : 0.12;
  tour = null;
  intro = roof;
  powered = false;
  hero.rotation.y = roof ? -2.39 : 0;
}
function overlay(menu: boolean, map = false) {
  wheel.hidden = station.hidden = true;
  if (menu || map) {
    if (!call.hidden) {
      call.hidden = true;
      callDelay = 6;
    }
    if (!el("phone").hidden) phone();
  }
  if (menu || map) {
    stopPA();
    assist = false;
  }
  paused = menu || map;
  mapping = map;
  el("menu").hidden = !menu;
  el("map").hidden = !map;
  key.clear();
  held.clear();
  stick.set(0, 0);
  knob.style.transform = "";
  lookId = stickId = -1;
  gameplay(!paused && ready && !document.hidden);
  if (map) drawMap();
}
function openMap() {
  if (inside) {
    consoleTab(0);
    return;
  }
  overlay(false, !mapping);
}
const updateRadar = mobile ? radar(p, traffic, openMap) : null;
const drawMap = setupMap(p, (x, z) => {
  if (story.run.active) {
    overlay(false);
    say("Use Fly to signal or pause the campaign at HQ");
    return;
  }
  if (mission.active) {
    overlay(false);
    say("Rescue marker active");
    return;
  }
  tour = null;
  waypoint = new T.Vector3(x, 2, z);
  overlay(false);
  say("Waypoint set");
});
for (const [id, destination] of Object.entries(destinations)) {
  el("tour-" + id).onclick = () => {
    if (story.run.active) {
      overlay(false);
      say("Pause the campaign at HQ to use guided tours");
      return;
    }
    if (mission.active) {
      overlay(false);
      say("Finish the rescue or cancel it from your phone");
      return;
    }
    if (stun || respawn) {
      overlay(false);
      return;
    }
    if (
      walls.some(
        (w) =>
          w.base &&
          p.y < w.base &&
          Math.abs(p.x - w.x) < w.w / 2 + 0.28 &&
          Math.abs(p.z - w.z) < w.d / 2 + 0.28,
      )
    ) {
      overlay(false);
      say("Step outside into open sky to launch");
      return;
    }
    overlay(false);
    if (!powered) toggleFlight();
    tour = destination;
    waypoint = new T.Vector3(tour.x, tour.y, tour.z);
    say("Flying to " + tour.name + " · Move to steer manually");
  };
}
function jump() {
  if (inside) return;
  if (stun || respawn) return;
  if (powered) return;
  intro = false;
  if (paused) return;
  if (grounded) {
    vy = 9;
    grounded = false;
  } else flying = !flying;
}
let snackUntil = 0;
function food() {
  if (
    mission.active ||
    story.run.active ||
    stage ||
    inside ||
    p.y > 3.5 ||
    tour
  )
    return;
  let nearest: (typeof carts)[number] | undefined;
  let range = 6.9;
  for (const cart of carts) {
    const distance = Math.hypot(p.x - cart[0], p.z - cart[1]);
    if (distance < range) {
      nearest = cart;
      range = distance;
    }
  }
  return nearest;
}
let castUntil = 0;
function action() {
  if (stun || respawn) return;
  if (paused) return;
  if (mission.active) {
    if (mission.marine && mission.near) {
      assist = false;
      vy = 0;
      if (mission.carrying) {
        powered = false;
        landing = true;
      }
    }
    if (mission.near) aimUntil = elapsed + 1.3;
    rescue.interact();
    return;
  }
  const snack = food();
  if (snack) {
    if (elapsed < snackUntil) {
      say("Next serving in " + Math.ceil(snackUntil - elapsed) + " s", 1);
      return;
    }
    health = Math.min(100, health + 25);
    story.run.energy = Math.min(cap(), story.run.energy + 40);
    snackUntil = elapsed + 15;
    sound(620);
    say(snack[2] + " · Health and Prana topped up", 2);
    return;
  }
  call.hidden = true;
  if (inside) {
    consoleTab(Math.abs(base.local(p).x) > 5 ? 2 : 0);
    return;
  }
  if (story.run.active || done || (!stage && (distance() > 23 || p.y > 6))) {
    if (story.run.cool <= 0) castUntil = elapsed + 0.48;
    story.cast(p);
    return;
  }
  if (distance() > 23 || p.y > 6) {
    say("Get closer to the flooded road");
    return;
  }
  if (stage === 0) {
    stage = 1;
    sound(295);
  } else if (stage === 1) {
    stage = 2;
    sound(392);
  } else if (stage === 2) {
    say("Keep the road clear until the ambulance passes");
  } else {
    done = true;
    stage = 0;
    save.completed = true;
    save.checkpoint = "street";
    save.lead = "Smoke Above the Tracks";
    persist();
    sound(660);
    say("Rescue complete · Visit HQ for the campaign", 4);
  }
}
function distance() {
  return Math.hypot(p.x, p.z + 31);
}
function toggleView() {
  if (interior(p.x, p.y, p.z)) {
    say("First person indoors");
    return;
  }
  first = !first;
  say(first ? "First person" : "Third person", 1);
}
el("view").onclick = toggleView;
el("mapBtn").onclick = openMap;
el("close").onclick = openMap;
el("pause").onclick = () => overlay(true);
el("resume").onclick = () => overlay(false);
el("audio").onclick = () => {
  toggleSound();
  sound(390);
};
el("retry").onclick = retry;
el("jump").onpointerdown = jump;
el("cast").onclick = action;
el("roof").onclick = () => {
  if (mission.active) endRescue();
  story.run.active = false;
  spawn(true);
  waypoint = null;
  overlay(false);
};
el("replay").onclick = () => {
  story.run.active = false;
  if (mission.active) endRescue();
  done = false;
  stage = travel = diversion = 0;
  waypoint = null;
  spawn(true);
  overlay(false);
};
addEventListener("keydown", (e) => {
  if (!ready || e.ctrlKey || e.altKey || e.metaKey) return;
  if (
    ["Space", "ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(
      e.code,
    )
  )
    e.preventDefault();
  if (e.repeat) return;
  if (!wheel.hidden || !station.hidden) {
    if (!wheel.hidden && /^Digit[1-6]$/.test(e.code))
      document
        .querySelector<HTMLElement>(
          '[data-ability="' + (Number(e.code.slice(-1)) - 1) + '"]',
        )
        ?.click();
    if (e.code === "Escape" || e.code === "KeyQ" || e.code === "KeyH")
      setPanel();
    return;
  }
  if (e.code === "Escape") {
    overlay(!paused);
    return;
  }
  if (e.code === "KeyM") {
    openMap();
    return;
  }
  if (paused) return;
  if (e.code === "KeyH") {
    enter();
    return;
  }
  if (e.code === "KeyQ") {
    openWheel();
    return;
  }
  if (e.code === "KeyG" && story.run.active && !inside) {
    el("route").click();
    return;
  }
  if (inside && ["KeyP", "KeyV"].includes(e.code)) return;
  key.add(e.code);
  if (!call.hidden && e.code === "Enter") el("accept").click();
  if (!call.hidden && e.code === "KeyI") el("ignore").click();
  if (e.code === "KeyF") toggleFlight();
  if (e.code === "KeyP") phone();
  if (e.code === "KeyV") toggleView();
  if (e.code === "Space") jump();
  if (e.code === "KeyE") {
    waypoint = null;
    action();
  }
});
addEventListener("keyup", (e) => key.delete(e.code));
function resetInput() {
  lookId = stickId = -1;
  key.clear();
  held.clear();
  stick.set(0, 0);
  assist = false;
  knob.style.transform = "";
}
addEventListener("blur", resetInput);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) resetInput();
  gameplay(ready && !paused && !document.hidden);
});
let lookId = -1,
  stickId = -1,
  lastX = 0,
  lastY = 0;
const pad = el("stick"),
  knob = pad.firstElementChild as HTMLElement;
function moveStick(e: PointerEvent) {
  if (e.pointerId !== stickId) return;
  const r = pad.getBoundingClientRect();
  stick
    .set(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2)
    .divideScalar(r.width * 0.36)
    .clampLength(0, 1);
  knob.style.transform =
    "translate(" + stick.x * 28 + "px," + stick.y * 28 + "px)";
}
pad.onpointerdown = (e) => {
  if (stickId !== -1) return;
  stickId = e.pointerId;
  pad.setPointerCapture(stickId);
  moveStick(e);
};
pad.onpointermove = moveStick;
pad.onlostpointercapture = (e) => {
  if (e.pointerId !== stickId) return;
  stickId = -1;
  stick.set(0, 0);
  knob.style.transform = "";
};
world.onpointerdown = (e) => {
  if (lookId !== -1) return;
  lookId = e.pointerId;
  lastX = e.clientX;
  lastY = e.clientY;
  world.setPointerCapture(lookId);
};
world.onpointermove = (e) => {
  if (lookId !== e.pointerId) return;
  aimUntil = 0;
  yaw -= (e.clientX - lastX) * 0.005;
  pitch = T.MathUtils.clamp(pitch + (e.clientY - lastY) * 0.004, -0.65, 1.19);
  lastX = e.clientX;
  lastY = e.clientY;
};
world.onlostpointercapture = (e) => {
  if (e.pointerId === lookId) lookId = -1;
};
const pressed = (code: string) => Number(key.has(code));
const landingGuide = new T.Mesh(
  new T.RingGeometry(0.91, 1, 48),
  new T.MeshBasicMaterial({
    color: 0x75ffee,
    transparent: true,
    depthWrite: false,
  }),
);
landingGuide.rotation.x = -Math.PI / 2;
landingGuide.visible = false;
scene.add(landingGuide);
let landing = false,
  bank = 0;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const drift = new T.Vector3();
// Build after city, interiors and the rescue tower have registered their walls.
// Keep the original narrow phase and candidate order at cell boundaries.
const wallCells = new Map<number, typeof walls>();
for (const w of walls) {
  const dx = w.w / 2 + 0.28, dz = w.d / 2 + 0.28;
  for (let x = Math.floor((w.x - dx) / 8); x <= Math.floor((w.x + dx) / 8); x++)
    for (let z = Math.floor((w.z - dz) / 8); z <= Math.floor((w.z + dz) / 8); z++) {
      const key = x * 1024 + z;
      if (!wallCells.has(key)) wallCells.set(key, []);
      wallCells.get(key)!.push(w);
    }
}
const emptyWalls: typeof walls = [];
function wallsAt(x: number, z: number) {
  return wallCells.get(Math.floor(x / 8) * 1024 + Math.floor(z / 8)) ?? emptyWalls;
}
function blocked(x: number, z: number, y: number) {
  if (inside) return base.blocked(x, z);
  return wallsAt(x, z).some(
    (w) =>
      y < w.h - 0.02 &&
      y + 2.1 > (w.base ?? -1) &&
      Math.abs(x - w.x) < w.w / 2 + 0.26 &&
      Math.abs(z - w.z) < w.d / 2 + 0.26,
  );
}
// Opt-in User Timing for the development performance panel. Drop old
// frames rather than retaining an entire play session in the timeline.
const profiling = import.meta.env.DEV && new URLSearchParams(location.search).has("profile");
const timingNames = ["traffic", "movement", "animation", "camera", "mission", "hud", "render"];
let timingStart = 0, timingCount = 0;
function measurePart(index: number) {
  const now = performance.now();
  performance.measure("astra:" + timingNames[index], { start: timingStart, end: now });
  timingStart = now;
}
function move(dt: number) {
  if (!inside && (grounded || landing) && followDeck(p, landing) === false) {
    powered = true;
    grounded = false;
    vy = 0;
  }
  if (inside || powered) landing = false;
  const beforeTurn = yaw;
  yaw += (pressed("ArrowLeft") - pressed("ArrowRight")) * dt * 2;
  const side = pressed("KeyD") - pressed("KeyA") + stick.x;
  const forward =
    pressed("KeyW") -
    pressed("KeyS") +
    pressed("ArrowUp") -
    pressed("ArrowDown") -
    stick.y;
  if (
    Math.hypot(side, forward) > 0.09 ||
    held.size ||
    key.has("Space") ||
    key.has("ShiftLeft") ||
    key.has("ShiftRight")
  )
    tour = null;
  let routeClimb = 0;
  const motion = vector.set(side, 0, -forward).clampLength(0, 1);
  if (!powered && flying && motion.length() < 0.1) motion.z = -1;
  motion.applyAxisAngle(T.Object3D.DEFAULT_UP, yaw);
  if (tour) {
    const dx = tour.x - p.x,
      dz = tour.z - p.z,
      dist = Math.hypot(dx, dz);
    const localRoute =
      story.run.active &&
      save.step > 0 &&
      dist < 145 &&
      p.x < -24 &&
      tour.x < -24 &&
      p.z > -290 &&
      Math.abs(p.z - tour.z) < 100 &&
      save.chapter !== 3;
    const height = dist > 2 ? (localRoute ? Math.max(36, tour.y) : 96) : tour.y;
    const rate = story.run.active ? 44 : 19;
    routeClimb = T.MathUtils.clamp((height - p.y) * 2.2, -rate, rate);
    if ((p.y > 91 || (localRoute && p.y > 32)) && dist > 2)
      motion
        .set(dx, 0, dz)
        .normalize()
        .multiplyScalar(Math.min(1, dist / 12));
    const heading =
      dist > 3
        ? Math.atan2(-dx, -dz)
        : story.run.active
          ? -Math.PI / 2
          : tour === destinations.necklace
            ? -2.73
            : tour === destinations.cafes || tour === destinations.marine
              ? -Math.PI / 2
              : tour === destinations.skycity ||
                  tour === destinations.worli ||
                  tour === destinations.rajabai ||
                  tour === destinations.borivali ||
                  tour === destinations.churchgate
                ? 0
                : tour === destinations.coast
                  ? 0.06
                  : tour === destinations.house || tour === destinations.villa
                    ? 0
                    : tour === destinations.bridge
                      ? -Math.PI / 2 - bridgeAngle
                      : tour === destinations.antilia
                        ? -2.46
                        : tour === destinations.airport
                          ? -2.67
                          : -2.98;
    if (dist < 3) hero.rotation.y = heading;
    const turn = heading - yaw;
    yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-4 * dt));
    pitch = T.MathUtils.damp(
      pitch,
      dist < 3
        ? story.run.active
          ? 0.24
          : tour === destinations.necklace
            ? 0.245
            : tour === destinations.cafes
              ? -0.13
              : tour === destinations.coast
                ? 0.32
                : tour === destinations.airport
                  ? 0.36
                  : tour === destinations.bridge
                    ? 0.39
                    : 0.09
        : 0.48,
      3,
      dt,
    );
    if (dist <= 2 && Math.abs(height - p.y) < 0.6) {
      if (
        tour === destinations.borivali ||
        tour === destinations.churchgate ||
        tour === destinations.cafes ||
        tour === destinations.marine
      ) {
        powered = false;
        vy = 0;
        callDelay = Math.max(callDelay, 12);
        say(tour.name + " · On foot", 1.2);
      } else if (tour === destinations.house || tour === destinations.villa) {
        powered = false;
        vy = 0;
        say("Walk through the lit doorway");
      } else if (!story.run.active) say(tour.name + " · Free flight");
      waypoint = null;
      tour = null;
    }
  }

  if (
    stick.length() > 0.25 ||
    held.has("rise") ||
    held.has("drop") ||
    !mission.marine
  )
    assist = false;
  const thrust = key.has("KeyR") || held.has("boost") || assist;
  const auto =
    mission.active &&
    thrust &&
    !mission.casting &&
    !stun &&
    !respawn &&
    !interior(p.x, p.y, p.z);
  let vertical = 0;
  if (auto) {
    if (!powered) {
      powered = true;
      intro = false;
      flying = false;
      grounded = false;
    }
    if (mission.marine) {
      const d = mission.via
        ? mission.carrying
          ? crest
          : approach
        : mission.target;
      const dx = d.x - p.x,
        dz = d.z - p.z,
        dist = Math.hypot(dx, dz);
      const inland = p.x > 14 || p.z < 0 || p.z > 310;
      const overStreet = mission.carrying && (mission.via || dist > 1.62);
      const clear = inland
        ? 153
        : dist > 35
          ? Math.min(36, 12 + (dist - 35) * 0.16)
          : overStreet
            ? 8
            : 0;
      const height = Math.max(d.y, clear);
      const climbFirst =
        (inland && p.y < 148) || (mission.carrying && p.y < 7 && dist > 7);
      const rate = mission.via ? Math.min(1, dist / 5) : Math.min(1, dist / 12);
      motion
        .set(dx, 0, dz)
        .normalize()
        .multiplyScalar(climbFirst ? 0 : rate);
      vertical = T.MathUtils.damp(
        vy,
        T.MathUtils.clamp((height - p.y) * 2.92, -24, 33),
        10,
        dt,
      );
      if (
        !mission.via &&
        dist < (mission.carrying ? 0.43 : 1.49) &&
        Math.abs(d.y - p.y) < 0.44
      ) {
        motion.setScalar(0);
        vertical = 0;
        if (!mission.via) assist = false;
      }
      const focus =
        !mission.carrying && !mission.via && dist < 14 ? landingPoint : d;
      const heading =
        mission.carrying && dist < 4
          ? -Math.PI / 2
          : Math.atan2(p.x - focus.x, p.z - focus.z);
      yaw +=
        Math.atan2(Math.sin(heading - yaw), Math.cos(heading - yaw)) *
        (1 - Math.exp(-dt * (dist < 15 ? 3.3 : 4.25)));
      pitch = T.MathUtils.damp(
        pitch,
        T.MathUtils.clamp(
          Math.atan2(p.y - d.y, Math.max(9, dist)) + 0.1,
          0.06,
          0.64,
        ),
        4,
        dt,
      );
    } else {
      const d = mission.target;
      const dx = d.x - p.x,
        dz = d.z - p.z,
        dist = Math.hypot(dx, dz);
      // Clear the skyline before approaching the west side from outside Worli.
      const approach = dist > 85 || p.x > 15.5 || p.z > 57 || p.z < -32;
      const high = approach && p.y < 92;
      const under = wallsAt(p.x, p.z).some(
        (w) =>
          w.base &&
          p.y < w.base &&
          Math.abs(w.x - p.x) < w.w / 2 + 0.28 &&
          Math.abs(w.z - p.z) < w.d / 2 + 0.28,
      );
      const dy = (approach ? 97 : d.y) - p.y;
      const speed = Math.min(1, dist / 9);
      motion
        .set(dx, 0, dz)
        .normalize()
        .multiplyScalar(high ? 0 : speed);
      if (under) {
        motion.set(0, 0, -1);
        vertical = 0;
      } else {
        vertical = T.MathUtils.clamp(
          dy * Math.min(3.1, 25 / Math.max(1, dist)),
          -36,
          36,
        );
        if (dist > 7 && !high) {
          motion.x += side * (-dz / dist) * 0.66;
          motion.z += side * (dx / dist) * 0.66;
        }
      }
      if (dist > 2 || !mission.carrying) {
        const angle =
          Math.atan2(-(dx + (!mission.carrying && dist < 3 ? 3.3 : 0)), -dz) -
          yaw;
        yaw +=
          Math.atan2(Math.sin(angle), Math.cos(angle)) *
          (1 - Math.exp(-dt * 7));
      }
      pitch = T.MathUtils.damp(
        pitch,
        T.MathUtils.clamp(
          -Math.atan2(dy, Math.max(10, dist)) + 0.11,
          -0.48,
          0.84,
        ),
        5,
        dt,
      );
    }
  }
  const fast =
    powered &&
    thrust &&
    !tour &&
    !mission.casting &&
    !stun &&
    !respawn &&
    (!mission.active || auto);
  if (mobile && powered && !auto && !tour && !mission.casting) {
    if (motion.length() < 0.105 && !fast) motion.setScalar(0);
    drift.lerp(motion, 1 - Math.exp(-(motion.lengthSq() ? 9 : 15) * dt));
    if (drift.lengthSq() < 0.0003) drift.setScalar(0);
    motion.copy(drift);
  } else drift.setScalar(0);
  if (fast && !auto && motion.length() < 0.1)
    motion.set(-Math.sin(yaw), 0, -Math.cos(yaw));
  if (
    elapsed < aimUntil &&
    !auto &&
    mission.active &&
    !mission.casting &&
    motion.length() < 0.05 &&
    Math.hypot(side, forward) < 0.1 &&
    lookId === -1
  ) {
    const angle =
      Math.atan2(p.x - mission.target.x, p.z - mission.target.z) - yaw;
    if (!mission.near) {
      yaw +=
        Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 5));
      const distance = Math.hypot(
        mission.target.x - p.x,
        mission.target.z - p.z,
      );
      pitch = T.MathUtils.damp(
        pitch,
        T.MathUtils.clamp(
          -Math.atan2(mission.target.y - p.y, distance) + 0.1,
          -0.52,
          0.78,
        ),
        5,
        dt,
      );
    }
  }
  if (mission.marine && mission.casting) {
    motion.setScalar(0);
    vy = 0;
    pitch = T.MathUtils.damp(pitch, 0.05, 3, dt);
    yaw += dt * 0.215;
  } else if (mission.casting) {
    motion.set(0, 0, 0);
    vy = 0;
    const delta = Math.atan2(p.x - 13, p.z) - yaw;
    yaw +=
      Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-7 * dt));
    hero.rotation.y = yaw;
    pitch = T.MathUtils.damp(pitch, -0.41, 6, dt);
  }
  const rushing = fast && (motion.length() > 0.46 || Math.abs(vertical) > 14);
  if (rushing && !boosting) sound(107);
  boosting = rushing;
  zoomKick = T.MathUtils.damp(
    zoomKick,
    reduced.matches
      ? 0
      : boosting
        ? mission.marine
          ? 7
          : 10
        : mission.marine && mission.near
          ? -6
          : 0,
    4,
    dt,
  );
  bank = T.MathUtils.damp(
    bank,
    reduced.matches || !powered || first
      ? 0
      : T.MathUtils.clamp(
          ((yaw - beforeTurn) / Math.max(dt, 0.001)) * 0.047,
          -0.085,
          0.085,
        ),
    4.8,
    dt,
  );
  const fov = (camera.aspect < 1 ? 82 : 63) + zoomKick;
  if (Math.abs(camera.fov - fov) > 0.04) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  if (stun || respawn) motion.set(0, 0, 0);
  const running = motion.length() > 0.08;
  if (running) {
    intro = false;
    const angle = Math.atan2(-motion.x, -motion.z) - hero.rotation.y;
    hero.rotation.y +=
      Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 13));
  }
  const speed = fast
    ? auto
      ? mission.marine
        ? mission.carrying
          ? 17
          : 29
        : 25
      : 54 * (1 + save.kit[2] * 0.1)
    : inside
      ? 4
      : tour
        ? story.run.active
          ? 80
          : 49
        : interior(p.x, p.y, p.z)
          ? 4.6
          : powered
            ? p.y > 23
              ? 29
              : 18
            : flying
              ? 13
              : 9;
  const x = T.MathUtils.clamp(
    p.x + (motion.x * speed + impulse.x) * dt,
    -390,
    420,
  );
  const z = T.MathUtils.clamp(
    p.z + (motion.z * speed + impulse.z) * dt,
    -835,
    670,
  );
  impulse.multiplyScalar(Math.exp(-4.5 * dt));
  if (
    inside ||
    powered ||
    land(x, p.z) ||
    Number.isFinite(surface(x, p.z, p.y + 0.24).height)
  ) {
    if (!blocked(x, p.z, p.y)) p.x = x;
    else if (powered && Math.abs(motion.x * speed) > 12)
      hit({ damage: 18, dx: -Math.sign(motion.x) * 8, dz: 0 });
  }
  if (
    inside ||
    powered ||
    land(p.x, z) ||
    Number.isFinite(surface(p.x, z, p.y + 0.24).height)
  ) {
    if (!blocked(p.x, z, p.y)) p.z = z;
    else if (powered && Math.abs(motion.z * speed) > 12)
      hit({ damage: 18, dx: 0, dz: -Math.sign(motion.z) * 8 });
  }
  const contact = surface(p.x, p.z, p.y + 0.21);
  const floor = inside ? 52.08 : contact.height;
  if (!Number.isFinite(floor) && !powered) {
    powered = true;
    flying = false;
    vy = 0;
    landing = false;
  }

  if (powered) {
    const climb =
      (key.has("Space") || held.has("rise") ? 1 : 0) -
      (key.has("ShiftLeft") || key.has("ShiftRight") || held.has("drop")
        ? 1
        : 0);
    const sink = Number.isFinite(floor)
      ? Math.min(32, Math.max(3.5, (p.y - floor) * 3))
      : 32;
    vy = mission.casting
      ? 0
      : auto
        ? vertical
        : T.MathUtils.damp(
            vy,
            tour ? routeClimb : climb * (climb < 0 ? sink : 19),
            7,
            dt,
          );
    if (p.y >= 212 && vy > 0) vy = 0;
  } else if (landing) vy = -Math.min(29, Math.max(2, (p.y - floor) * 3.6));
  else vy = flying ? Math.max(-4.65, vy - 22 * dt) : vy - 24 * dt;
  p.y = Math.min(212, p.y + vy * dt);
  if (powered && !Number.isFinite(floor)) {
    const clearance = 1.5;
    if (p.y < clearance) {
      vy = Math.max(0, vy);
      p.y = clearance;
    }
  }
  for (const w of wallsAt(p.x, p.z))
    if (
      w.base &&
      p.y < w.base &&
      p.y > w.base - 2.22 &&
      Math.abs(p.x - w.x) < w.w / 2 + 0.28 &&
      Math.abs(p.z - w.z) < w.d / 2 + 0.28
    ) {
      p.y = w.base - 2.22;
      vy = 0;
    }
  grounded = p.y <= floor && vy <= 0;
  board(p, (grounded || landing) && !inside ? contact.support : undefined);
  if (grounded) {
    landing = false;
    p.y = floor;
    if (vy < -12 || (vy < -1.8 && powered)) {
      rescue.landing();
      landingPose = 0.62;
    }
    powered = false;
    vy = 0;
    flying = false;
  } else if (!powered && p.y - floor > 3 && vy < -8) flying = true;
  if (
    grounded &&
    p.y < 1 &&
    save.checkpoint === "roof" &&
    !save.completed &&
    distance() < 43
  ) {
    save.checkpoint = "street";
    persist();
  }
  landingPose = grounded && !running ? Math.max(0, landingPose - dt) : 0;
  if (profiling) measurePart(1);
  pose(
    elapsed,
    running && grounded,
    flying || (powered && running),
    dt,
    powered && !running,
    5,
    T.MathUtils.smoothstep(landingPose, 0, 0.45),
    powered ? T.MathUtils.smoothstep(-vy, 12, 32) : 0,
    elapsed < castUntil || mission.casting > 0,
    mission.carrying,
  );
  shadow.position.set(p.x, (grounded ? floor : p.y) + 0.012, p.z);
  shadow.visible = !first && grounded;
  landingGuide.visible =
    !inside &&
    !mission.active &&
    !tour &&
    Number.isFinite(floor) &&
    !grounded &&
    (landing || powered) &&
    p.y - floor < 38;
  if (landingGuide.visible) {
    landingGuide.position.set(p.x, floor + 0.04, p.z);
    landingGuide.scale.setScalar(0.56 + Math.min(1, (p.y - floor) * 0.034));
    landingGuide.material.opacity = landing ? 0.89 : 0.43;
  }
  ambience(
    elapsed,
    Math.hypot(p.x - seaEdge(p.z), p.y),
    Math.hypot(p.x - bay(p.z), p.y),
    Math.hypot(p.x - 12, p.z - 184, p.y),
    grounded && running,
    boosting,
    !call.hidden,
    inside,
    mission.marine,
  );
  if (profiling) measurePart(2);
  const look = vector.set(
    -Math.sin(yaw) * Math.cos(pitch),
    -Math.sin(pitch),
    -Math.cos(yaw) * Math.cos(pitch),
  );
  const closeView = inside || first || !!interior(p.x, p.y, p.z);
  camera.position.copy(p);
  camera.position.y += closeView ? 1.83 : intro ? 1.43 : 1.48;
  if (!closeView) {
    const offset =
      camera.aspect < 1 ? 0.76 : intro ? 1.06 : mission.marine ? 1.56 : 1.28;
    const sx = Math.cos(yaw) * offset,
      sz = -Math.sin(yaw) * offset;
    if (!blocked(p.x + sx, p.z + sz, camera.position.y)) {
      camera.position.x += sx;
      camera.position.z += sz;
    }
    const max = camera.aspect < 1 ? 5.5 : intro ? 3.64 : 4.45;
    for (let step = 0; step < max; step += 0.16) {
      camera.position.addScaledVector(look, -0.16);
      if (
        blocked(camera.position.x, camera.position.z, camera.position.y) ||
        camera.position.y < 0.45
      ) {
        camera.position.addScaledVector(look, 0.16);
        break;
      }
    }
  }
  hero.visible = !closeView && camera.position.distanceTo(p) > 1.9;
  hiddenSuitLight.visible = !hero.visible;
  camera.rotation.set(-pitch, yaw, bank, "YXZ");
  camera.updateMatrixWorld();
}
const directions = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
for (let i = -8; i <= 8; i++) {
  const item = document.createElement("span");
  item.textContent = directions[(i + 8) % 8];
  item.style.left = i * 74 + "px";
  el("ticks").append(item);
}
function label(id: string, value: string) {
  if (el(id).textContent !== value) el(id).textContent = value;
}
function updateHUD() {
  const area = story.run.active
    ? chapters[save.chapter].district.toUpperCase()
    : district(p.x, p.z);
  label("area", area);
  label("phoneArea", area);

  document.body.classList.toggle("airborne", powered);
  el("fly").setAttribute("aria-pressed", String(powered));
  el("fly").setAttribute("aria-label", powered ? "Land" : "Fly");
  const metres = Math.round(p.y) + " m";
  label("altitude", metres);
  label("height", metres);
  label(
    "flightMode",
    powered
      ? "Hover / flight"
      : flying
        ? "Gliding"
        : grounded
          ? "On foot"
          : "Airborne",
  );
  label("dispatch", done ? "Railway station" : "Worli Hospital");
  label(
    "brief",
    done
      ? "Smoke above the tracks. Railway district pending."
      : "Flood alert · Divert water to let the ambulance pass.",
  );
  label(
    "progress",
    done
      ? "Rescue complete · " + (3 - remaining().length) + "/3 fragments"
      : Math.round(distance()) + " m to flood",
  );
  label("controls", powered ? "Climb / descend" : "Jump / glide");
  label("spaceKey", powered ? "Space / Shift" : "Space");
  label("flightKey", powered ? "Land" : "Fly");

  const near = distance() <= 23 && p.y <= 6;
  const actionName = mobile ? "Tap waves" : "Press E";
  label(
    "chapter",
    done ? area + "   /   FREE ROAM" : "01   /   THE SECOND ALERT",
  );
  const pending = remaining();
  const roamGoal = pending.length
    ? "Astra fragments  " + (3 - pending.length) + "/3"
    : "Explore Mumbai";
  label(
    "goal",
    done
      ? roamGoal
      : stage === 3
        ? "Recall Varunastra"
        : stage === 2
          ? "Ambulance crossing"
          : stage === 1
            ? "Divert the flood"
            : near
              ? "Clear the road"
              : "Reach Worli Hospital",
  );
  label(
    "detail",
    done
      ? pending.length
        ? "Find the glowing shard · " + pending[0].name
        : "Railway lead available on the map"
      : stage === 3
        ? actionName + " to release the water"
        : stage === 2
          ? "Channel active • " + Math.round(travel * 100) + "%"
          : stage === 1
            ? actionName + " to send water into the pump yard"
            : near
              ? actionName + " to preview Varunastra"
              : powered && p.y >= 6
                ? mobile
                  ? "Hold ↓ to descend near the flood"
                  : "Hold Shift to descend near the flood"
                : p.y > 6
                  ? "Move off the roof to glide toward the marker"
                  : "Follow the coastal road to the flood",
  );
  label(
    "state",
    done ? "RECALLED" : ["READY", "PREVIEW", "ACTIVE", "RECALL"][stage],
  );
  if (!tour && distance() > 100) {
    label(
      "chapter",
      area + (powered ? "   /   FREE FLIGHT" : "   /   FREE ROAM"),
    );
    label("goal", "Explore Mumbai");
    label("detail", "Map for landmarks · Pause to return to Worli");
  }
  if (tour) {
    label("chapter", "MUMBAI   /   GUIDED FLIGHT");
    label("goal", tour.name);
    label("detail", "Move to take control");
  }
  const room = interior(p.x, p.y, p.z);
  const entry = homes.find(
    (h) =>
      Math.abs(p.x - h.x) < 8 && p.z >= h.z + 9.7 && p.z < h.z + 24 && p.y < 5,
  );
  if (!tour && room) {
    label("chapter", room.name.toUpperCase() + "   /   INTERIOR");
    label(
      "goal",
      p.z > room.z - 1 ? "Living room" : p.x > room.x ? "Kitchen" : "Bedroom",
    );
    label(
      "detail",
      p.z > room.z - 1
        ? "Bedroom on the west · Kitchen on the east"
        : "Return through the lounge to exit",
    );
  } else if (!tour && entry) {
    label("goal", entry.name);
    label("detail", "Walk through the glowing doorway");
  }

  document.body.classList.toggle("rescuing", mission.active);
  document.body.classList.toggle("inRange", mission.active && mission.near);
  label(
    "callback",
    mission.active ? "Cancel rescue" : "Marine Drive · Sunset rescue",
  );
  label(
    "reputation",
    rank() +
      " · " +
      save.xp +
      " XP · " +
      save.rescues +
      " saved" +
      (save.bestTime ? " · Best " + save.bestTime.toFixed(1) + "s" : ""),
  );
  const verb =
    mission.saved === 3
      ? "Varunastra"
      : mission.carrying
        ? "Set down"
        : "Pick up";
  label("ability", mission.active ? verb : "Varunastra");
  el("cast").setAttribute("aria-label", mission.active ? verb : "Varunastra");
  document.body.classList.toggle("sunset", mission.marine);
  el("boost").querySelector("small")!.textContent = assist ? "STOP" : "BOOST";
  if (mission.marine) {
    const instruction = mobile
      ? assist
        ? "Flying · Steer to take over"
        : "Tap BOOST for guided flight"
      : "Hold R for guided flight";
    const aim = mission.saved
      ? "Kabir is safe"
      : mission.carrying
        ? "Return to Bhel Puri"
        : "Rescue Kabir";
    label("chapter", "MARINE DRIVE   /   SUNSET RESCUE");
    label("goal", aim);
    label(
      "detail",
      mission.saved
        ? "Back on the promenade"
        : mission.near
          ? (mobile ? "Tap waves" : "Press E") + " · " + verb
          : instruction,
    );
    label(
      "state",
      mission.saved
        ? "SAFE"
        : mission.near
          ? mobile
            ? "TAP"
            : "PRESS E"
          : "APPROACH",
    );
    label("dispatch", "Marine Drive · Rising tide");
    label("brief", aim);
    label("progress", mission.carrying ? "Kabir secured" : "Lower landing");
  } else if (mission.active) {
    const secs = Math.ceil(Math.max(0, 150 - mission.seconds));
    const remaining = secs
      ? Math.floor(secs / 60) +
        ":" +
        String(secs % 60).padStart(2, "0") +
        " BONUS"
      : "OVERTIME";
    const aim =
      mission.saved === 3
        ? "Extinguish the fire"
        : mission.carrying
          ? "Return to the green cross"
          : "Rescue " + rescue.name();
    label(
      "chapter",
      "WORLI   /   " + mission.saved + " OF 3 SAFE   ·   " + remaining,
    );
    label("goal", mission.casting ? "Varunastra unleashed" : aim);
    label(
      "detail",
      mission.casting
        ? "Water surge in progress"
        : room
          ? "Step outside to fly"
          : mission.near
            ? (mobile ? "Tap waves" : "Press E") + " · " + verb
            : (mobile ? "Hold BOOST" : "Hold R") +
              " to fly · Steer through gold rings",
    );
    label(
      "state",
      mission.casting
        ? "ACTIVE"
        : mission.near
          ? mobile
            ? "TAP"
            : "PRESS E"
          : "APPROACH",
    );
    label("dispatch", "Worli · High-rise fire");
    label("brief", aim);
    label("progress", mission.saved + "/3 safe · " + mission.gates + " rings");
  }
  specialHUD();
  const snack = food();
  if (snack) {
    label("chapter", "MUMBAI STREET FOOD");
    label("goal", snack[2]);
    label(
      "detail",
      elapsed < snackUntil
        ? "Fresh batch in " + Math.ceil(snackUntil - elapsed) + " s"
        : (mobile ? "Tap waves" : "Press E") + " · +25 HP · +40 Prana",
    );
    label("ability", "Eat");
    label("state", "FOOD CART");
    el("cast").setAttribute("aria-label", "Eat " + snack[2]);
  }
  const heading = (((((yaw * 4) / Math.PI + 4) % 8) + 8) % 8) - 4;
  el("ticks").style.transform = "translateX(" + heading * 74 + "px)";
  const marker = el("target");
  if (!tour && waypoint && Math.hypot(waypoint.x - p.x, waypoint.z - p.z) < 3) {
    waypoint = null;
    say("Waypoint reached");
  }
  marker.hidden =
    !!room || (!waypoint && (!!entry || (done ? !pending.length : near)));
  if (mission.active) marker.hidden = !!mission.casting;
  if (story.run.active) marker.hidden = p.distanceTo(story.goal().pos) < 10;
  if (snack) marker.hidden = true;
  if (marker.hidden || inside) return;
  const at = story.run.active
    ? story.goal().pos
    : mission.active
      ? mission.target
      : waypoint || (done ? pending[0].mesh.position : goal);
  const pos = vector.copy(at).project(camera);
  const behind = pos.z > 1;
  const mx = behind
    ? pos.x < 0
      ? 0.94
      : 0.06
    : T.MathUtils.clamp(pos.x * 0.5 + 0.5, 0.06, 0.94);
  marker.style.left = mx * 100 + "%";
  marker.style.top =
    (behind ? 50 : T.MathUtils.clamp(50 - pos.y * 50, 24, 72)) + "%";
  marker.querySelector("strong")!.textContent =
    (waypoint ? "Pin · " : "") + Math.round(p.distanceTo(at)) + " m";
}
el("timeKey").onclick = () => {
  if (mission.marine) {
    say("Sunset rescue in progress");
    return;
  }
  if (story.run.active && save.chapter === 2) {
    say("Restore the power grid first");
    return;
  }
  clock.minutes =
    [420, 740, 1070, 1270].find((t) => t > clock.minutes + 2) ?? 420;
  say("Mumbai · " + timeLabel(clock.minutes), 1.2);
};
function frame(dt: number) {
  if (profiling) {
    if (++timingCount > 600) {
      for (const name of timingNames) performance.clearMeasures("astra:" + name);
      timingCount = 1;
    }
    timingStart = performance.now();
  }
  clock.minutes = mission.marine
    ? 1059 + Math.min(25, mission.seconds * 0.67)
    : (clock.minutes + dt * 2) % 1440;
  clock.night = clock.minutes >= 1140 || clock.minutes < 360;
  label("timeKey", (clock.night ? "☾ " : "☀ ") + timeLabel(clock.minutes));
  updateMumbai(elapsed, p, inside || !!interior(p.x, p.y, p.z));

  elapsed += dt;
  updateHealth(dt);
  animateWorld(elapsed, diversion, powered || flying, renderer);
  if (profiling) measurePart(0);
  move(dt);
  if (profiling) measurePart(3);
  diversion = T.MathUtils.damp(diversion, stage >= 2 ? 1 : 0, 4, dt);
  if (stage === 2 && diversion > 0.9) {
    travel = Math.min(1, travel + dt / 5);
    if (travel === 1) {
      stage = 3;
      sound(510);
    }
  }
  preview.visible = stage === 1;
  preview.position.x = Math.sin(elapsed * 4) * 0.52;
  van.position.set(-1.8, 0, -20 - 28 * (done ? 1 : travel));
  const collision = trafficHit(p);
  if (collision && !(grounded && surface(p.x, p.z, p.y + 0.2).support))
    hit(collision);
  animateCast(elapsed, stage, p);
  explore();
  if (rescue.tick(elapsed, dt, boosting)) endRescue();
  if (inside) base.tick(elapsed);
  const chapter = save.chapter;
  const step = save.step;
  story.tick(elapsed, dt, p, inside);
  if ((story.run.active && step !== save.step) || chapter !== save.chapter)
    tour = null;
  skyState = climate(
    elapsed,
    dt,
    story.run.active ? save.chapter : -1,
    inside || !!interior(p.x, p.y, p.z),
    save.step,
    mission.marine,
  );
  calls(dt);
  if (profiling) measurePart(4);
  updateHUD();
  updateRadar?.(
    elapsed,
    yaw,
    story.run.active
      ? story.goal().pos
      : mission.active
        ? mission.target
        : (waypoint ?? (done ? undefined : goal)),
  );
  if (profiling) measurePart(5);
  renderer.render(scene, camera);
  if (profiling) measurePart(6);
}

el("change").onclick = () => {
  ready = false;
  el("menu").hidden = true;
  el("phone").hidden = true;
  el("phoneBtn").setAttribute("aria-expanded", "false");
  first = false;
  showHeroes();
};
async function start() {
  await saveReady;
  appearance();
  story.run.energy = cap();
  done = save.completed;
  spawn(save.checkpoint === "roof");
  showHeroes();
  el("loading").hidden = true;
  performance.mark("astra:selection");
  const view = { renderer, scene, camera };
  let firstFrame = true;
  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const delta = now - last;
    const dt = T.MathUtils.clamp(delta / 1000, 0, 0.05);
    last = now;
    if (!ready) {
      const pick = drawSelection(renderer, dt);
      if (pick === -1) return;
      const chosen = models[pick];
      hero.add(chosen.hero);
      chosen.hero.position.set(0, 0, 0);
      chosen.hero.rotation.set(0, 0, 0);
      pose = chosen.pose;
      ready = true;
      overlay(false);
    }
    if (!paused) {
      if (mobile && elapsed > 2) mobileBudget(delta);
      frame(dt);
      if (firstFrame) {
        firstFrame = false;
        performance.mark("astra:playable");
        // Let the first controllable frame and the crowd decoder settle
        // before requesting the named civilian for the incoming call.
        setTimeout(rescue.prepare, 350);
      }
      stageFrame(view);
    }
  });
}
start();
