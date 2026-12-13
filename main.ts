import { interior, homes } from "./promenade";
import { traffic, trafficHit, type Impact } from "./life";
import { land, overBridge, district, destinations, bridgeAngle } from "./city";
import "./style.css";
import { Smartphone, Bird, ChevronDown, ChevronUp } from "lucide";
import {
  createIcons,
  Volume2,
  VolumeX,
  Map,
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
    Map,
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
function resize() {
  renderer.setPixelRatio(
    Math.min(
      Math.max(devicePixelRatio, mobile ? 1 : 1.2),
      mobile ? 2 : 2.25,
      Math.sqrt(4_500_000 / (innerWidth * innerHeight)),
    ),
  );
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 1 ? 82 : 63;
  camera.updateProjectionMatrix();
}
resize();
addEventListener("resize", resize);
buildCity();
models.forEach((model) =>
  model.hero.traverse((object) => {
    if (object instanceof T.Mesh) object.castShadow = true;
  }),
);
const p = hero.position;
let health = 100,
  protection = 0,
  stun = 0,
  respawn = 0;
const impulse = new T.Vector3();
function hit({ damage, dx, dz }: Impact) {
  if (protection > 0 || respawn > 0 || tour) return;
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
function toggleFlight() {
  if (paused || respawn || stun) return;
  if (interior(p.x, p.y, p.z)) {
    say("Step outside to fly");
    return;
  }
  tour = null;
  if (powered && !land(p.x, p.z)) {
    say("Fly back over land to touch down");
    return;
  }
  intro = false;
  powered = !powered;
  flying = false;
  vy = powered ? 9 : 0;
  grounded = false;
  if (powered) sound(218);
}
function phone() {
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
  paused = menu || map;
  mapping = map;
  el("menu").hidden = !menu;
  el("map").hidden = !map;
  key.clear();
  held.clear();
  stick.set(0, 0);
  knob.style.transform = "";
  lookId = stickId = -1;
  gameplay(!paused && ready);
  if (map) drawMap();
}
function openMap() {
  overlay(false, !mapping);
}
const updateRadar = mobile ? radar(p, traffic, openMap) : null;
const drawMap = setupMap(p, (x, z) => {
  tour = null;
  waypoint = new T.Vector3(x, 2, z);
  overlay(false);
  say("Waypoint set");
});
for (const [id, destination] of Object.entries(destinations)) {
  el("tour-" + id).onclick = () => {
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
  if (stun || respawn) return;
  if (powered) return;
  intro = false;
  if (paused) return;
  if (grounded) {
    vy = 9;
    grounded = false;
  } else flying = !flying;
}
function action() {
  if (stun || respawn) return;
  if (paused) return;
  if (done) {
    openMap();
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
    say("Rescue complete · Railway lead added to your map", 4);
    setTimeout(
      () => say("New alert · Brahmastra invocation scheduled", 4),
      4400,
    );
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
  spawn(true);
  waypoint = null;
  overlay(false);
};
el("replay").onclick = () => {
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
  if (e.code === "Escape") {
    overlay(!paused);
    return;
  }
  if (e.code === "KeyM") {
    openMap();
    return;
  }
  if (paused) return;
  key.add(e.code);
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
addEventListener("blur", () => {
  key.clear();
  held.clear();
  stick.set(0, 0);
  knob.style.transform = "";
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
  stickId = e.pointerId;
  pad.setPointerCapture(stickId);
  moveStick(e);
};
pad.onpointermove = moveStick;
pad.onlostpointercapture = () => {
  stickId = -1;
  stick.set(0, 0);
  knob.style.transform = "";
};
world.onpointerdown = (e) => {
  lookId = e.pointerId;
  lastX = e.clientX;
  lastY = e.clientY;
  world.setPointerCapture(lookId);
};
world.onpointermove = (e) => {
  if (lookId !== e.pointerId) return;
  yaw -= (e.clientX - lastX) * 0.005;
  pitch = T.MathUtils.clamp(pitch + (e.clientY - lastY) * 0.004, -0.65, 1.19);
  lastX = e.clientX;
  lastY = e.clientY;
};
world.onlostpointercapture = () => (lookId = -1);
const pressed = (code: string) => Number(key.has(code));
function floorAt(x: number, z: number, limit: number) {
  let ground = 0.09;
  for (const w of walls)
    if (
      w.h <= limit &&
      Math.abs(x - w.x) < w.w / 2 + 0.28 &&
      Math.abs(z - w.z) < w.d / 2 + 0.28
    )
      ground = Math.max(ground, w.h + 0.17);
  return ground;
}
function blocked(x: number, z: number, y: number) {
  return walls.some(
    (w) =>
      y < w.h - 0.02 &&
      y + 2.1 > (w.base ?? -1) &&
      Math.abs(x - w.x) < w.w / 2 + 0.26 &&
      Math.abs(z - w.z) < w.d / 2 + 0.26,
  );
}
function move(dt: number) {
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
    const height = dist > 2 ? 96 : tour.y;
    routeClimb = T.MathUtils.clamp((height - p.y) * 2.2, -19, 19);
    if (p.y > 91 && dist > 2)
      motion
        .set(dx, 0, dz)
        .normalize()
        .multiplyScalar(Math.min(1, dist / 12));
    const heading =
      dist > 3
        ? Math.atan2(-dx, -dz)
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
        ? tour === destinations.coast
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
      if (tour === destinations.house || tour === destinations.villa) {
        powered = false;
        vy = 0;
        say("Walk through the lit doorway");
      } else say(tour.name + " · Free flight");
      waypoint = null;
      tour = null;
    }
  }
  if (stun || respawn) motion.set(0, 0, 0);
  const running = motion.length() > 0.08;
  if (running) {
    intro = false;
    const angle = Math.atan2(-motion.x, -motion.z) - hero.rotation.y;
    hero.rotation.y +=
      Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 13));
  }
  const speed = tour
    ? 49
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
    -531,
    670,
  );
  impulse.multiplyScalar(Math.exp(-4.5 * dt));
  if (powered || land(x, p.z)) {
    if (!blocked(x, p.z, p.y)) p.x = x;
    else if (powered && Math.abs(motion.x * speed) > 12)
      hit({ damage: 18, dx: -Math.sign(motion.x) * 8, dz: 0 });
  }
  if (powered || land(p.x, z)) {
    if (!blocked(p.x, z, p.y)) p.z = z;
    else if (powered && Math.abs(motion.z * speed) > 12)
      hit({ damage: 18, dx: 0, dz: -Math.sign(motion.z) * 8 });
  }
  const floor = floorAt(p.x, p.z, p.y + 0.18);

  if (powered) {
    const climb =
      (key.has("Space") || held.has("rise") ? 1 : 0) -
      (key.has("ShiftLeft") || key.has("ShiftRight") || held.has("drop")
        ? 1
        : 0);
    vy = T.MathUtils.damp(vy, tour ? routeClimb : climb * 16, 6, dt);
    if (p.y >= 116 && vy > 0) vy = 0;
  } else vy = flying ? Math.max(-4.65, vy - 22 * dt) : vy - 24 * dt;
  p.y = Math.min(116, p.y + vy * dt);
  if (powered && !land(p.x, p.z)) {
    const clearance = overBridge(p.x, p.z) ? 12 : Math.max(1.8, floor + 1.5);
    if (p.y < clearance) {
      vy = Math.max(0, vy);
      p.y = clearance;
    }
  }
  for (const w of walls)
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
  grounded = p.y <= floor;
  if (grounded) {
    p.y = floor;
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
  pose(
    elapsed,
    running && grounded,
    flying || (powered && running),
    dt,
    powered && !running,
  );
  shadow.position.set(p.x, floor + 0.012, p.z);
  shadow.visible = !first && grounded;
  const look = vector.set(
    -Math.sin(yaw) * Math.cos(pitch),
    -Math.sin(pitch),
    -Math.cos(yaw) * Math.cos(pitch),
  );
  const closeView = first || !!interior(p.x, p.y, p.z);
  camera.position.copy(p);
  camera.position.y += closeView ? 1.83 : intro ? 1.43 : 1.48;
  if (!closeView) {
    const offset = camera.aspect < 1 ? 0.76 : intro ? 1.06 : 1.28;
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
  camera.rotation.set(-pitch, yaw, 0, "YXZ");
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
  const area = district(p.x, p.z);
  label("area", area);
  label("phoneArea", area);

  document.body.classList.toggle("airborne", powered);
  el("fly").setAttribute("aria-pressed", String(powered));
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
  label("flightKey", powered ? "End flight" : "Fly");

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
  const heading = (((((yaw * 4) / Math.PI + 4) % 8) + 8) % 8) - 4;
  el("ticks").style.transform = "translateX(" + heading * 74 + "px)";
  const marker = el("target");
  if (!tour && waypoint && Math.hypot(waypoint.x - p.x, waypoint.z - p.z) < 3) {
    waypoint = null;
    say("Waypoint reached");
  }
  marker.hidden =
    !!room || (!waypoint && (!!entry || (done ? !pending.length : near)));
  if (marker.hidden) return;
  const at = waypoint || (done ? pending[0].mesh.position : goal);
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
function frame(dt: number) {
  elapsed += dt;
  updateHealth(dt);
  move(dt);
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
  animateWorld(elapsed, diversion, powered || flying);
  const collision = trafficHit(p);
  if (collision) hit(collision);
  animateCast(elapsed, stage, p);
  explore();
  updateHUD();
  updateRadar?.(elapsed, yaw, waypoint ?? (done ? undefined : goal));
  renderer.render(scene, camera);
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
  await load();
  done = save.completed;
  spawn(save.checkpoint === "roof");
  showHeroes();
  el("loading").hidden = true;
  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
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
    if (!paused) frame(dt);
  });
}
start();
