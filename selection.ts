import * as T from "three";
import { makeHero } from "./hero";
import { aura, halo } from "./armor";
import { sound } from "./platform";

export const models = [makeHero(false), makeHero(true)];
const stage = new T.Scene();
stage.background = new T.Color(0x050a18);
const lens = new T.PerspectiveCamera(34, 1, 0.1, 30);
stage.add(new T.HemisphereLight(0xfff1e2, 0x978dbf, 1.52));
for (const [x, y, z, color, power] of [
  [-3, 5, 3, 0xffe1bb, 3.1],
  [2, 1, 4, 0xc8dfff, 1.38],
  [0, 3, -3, 0xffebbf, 3.4],
]) {
  const light = new T.DirectionalLight(color, power);
  light.position.set(x, y, z);
  stage.add(light);
}
const backgrounds = models.map((_, i) => {
  const root = new T.Group();
  stage.add(root);
  const color = i ? 0xff762c : 0x0bdfff;
  halo(root, color, 3.7, 0, 0, -0.05).material.opacity = 0.62;
  const rim = new T.PointLight(color, 5.1, 3.3);
  rim.position.set(i ? 0.72 : -0.72, 0.45, 0.72);
  root.add(rim);
  const rings = new T.Group();
  root.add(rings);
  for (const radius of [0.764, 0.81, 0.96, 0.973]) {
    const mesh = new T.Mesh(
      new T.RingGeometry(radius, radius + 0.0025, 128),
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      }),
    );
    rings.add(mesh);
  }
  const lines = [];
  for (let j = 0; j < 144; j++) {
    const a = (j / 144) * Math.PI * 2;
    for (const r of [0.824, j % 12 ? 0.846 : 0.929])
      lines.push(r * Math.cos(a), r * Math.sin(a), 0);
  }
  const ticks = new T.BufferGeometry();
  ticks.setAttribute("position", new T.Float32BufferAttribute(lines, 3));
  rings.add(
    new T.LineSegments(
      ticks,
      new T.LineBasicMaterial({ color, transparent: true, opacity: 0.57 }),
    ),
  );
  const motes = new T.BufferGeometry();
  const dots = [];
  for (let j = 0; j < 280; j++)
    dots.push(
      (Math.random() - 0.5) * 4,
      (Math.random() - 0.5) * 4,
      Math.random() * 0.45,
    );
  motes.setAttribute("position", new T.Float32BufferAttribute(dots, 3));
  const dust = new T.Points(
    motes,
    new T.PointsMaterial({
      color,
      map: aura,
      size: 0.025,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  root.add(dust);
  return { root, rings, dust };
});
const el = (id: string) => document.getElementById(id)!;
let selected = -1,
  progress = 0,
  time = 0,
  beat = 0;
export function showHeroes() {
  selected = -1;
  beat = 0;
  progress = 0;
  document.body.classList.add("choosing");
  el("selection").hidden = false;
  el("suiting").hidden = true;
  el("choices").hidden = false;
  el("titles").hidden = false;
  models.forEach(({ hero }) => {
    stage.add(hero);
    hero.visible = true;
  });
}
export function choose(i: number) {
  if (selected !== -1) return;
  selected = i;
  sound(160);
  el("choices").hidden = true;
  el("titles").hidden = true;
  el("suiting").hidden = false;
  el("suitName").textContent = (i ? "TARA" : "VEER") + "   /   ARMOR ASSEMBLY";
}
el("veer").onclick = () => choose(0);
el("tara").onclick = () => choose(1);
el("skip").onclick = () => {
  progress = 4.3;
};
export function drawSelection(renderer: T.WebGLRenderer, dt: number) {
  time += dt;
  const assembling = selected !== -1;
  if (assembling) {
    progress += dt;
    const beats = [0.69, 1.01, 1.39, 1.88, 2.32, 2.94, 3.24];
    if (progress >= beats[beat])
      sound([110, 138, 165, 220, 277, 330, 554][beat++]);
    el("bar").style.transform = "scaleX(" + Math.min(1, progress / 3.3) + ")";
  }
  const ratio = innerWidth / innerHeight;
  const center = T.MathUtils.smoothstep(progress, 0, 0.56);
  const zoom = T.MathUtils.smoothstep(progress, 2.42, 4);
  const height = T.MathUtils.lerp(
    Math.max(2.87, 1.85 / ratio),
    Math.max(2.75 - zoom * 1.09, 1.34 / ratio),
    center,
  );
  lens.aspect = ratio;
  lens.updateProjectionMatrix();
  lens.position.set(
    0,
    1.24 + zoom * 0.23,
    height / (2 * Math.tan((17 * Math.PI) / 180)),
  );
  const spacing = height * Math.min(0.245 * ratio, 0.3);
  models.forEach(({ hero, pose }, i) => {
    const side = i * 2 - 1,
      bg = backgrounds[i];
    hero.visible = bg.root.visible = !assembling || i === selected;
    if (!hero.visible) return;
    hero.position.set(side * spacing * (1 - center), 0, 0);
    hero.rotation.y =
      Math.PI -
      side * (0.18 + 0.085 * Math.sin(time * 1.3)) * (1 - center) +
      center *
        (0.23 * Math.sin(progress * 1.5) +
          Math.PI * 2 * T.MathUtils.smootherstep(progress, 0.54, 2.62));
    pose(time, false, false, dt, false, assembling ? progress : 5);
    bg.root.position.set(hero.position.x * 1.18, 1.29, -0.88);
    bg.rings.rotation.z = side * (time * 0.052 + progress * 0.4);
    bg.dust.rotation.z = time * 0.045;
  });
  renderer.render(stage, lens);
  if (progress < 4.12) return -1;
  el("selection").hidden = true;
  document.body.classList.remove("choosing");
  return selected;
}
