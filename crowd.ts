import { stageFlight, stageTexture } from "./warmup";
import * as T from "three";
import { loadPerson } from "./civilian";
import { streetWear } from "./wardrobe";
import { carts } from "./mumbai";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";

const variants = [
  "casual-walker",
  "hiker",
  "dog-walker",
  "cyclist",
  "road-worker",
];
const dyes = [
  0x15868a, 0xdf4b32, 0x437bad, 0xecaf44, 0x934086, 0x3c976f, 0xe7c6ae,
  0xb32248,
].map((x) => new T.Color(x));
const count = 300;
const walkFrames = 32;
// One texture row per sampled pose, shared by every instance of this rig.
// Use full mixers only for the rescue actors.
function bake(asset: GLTF) {
  let source!: T.SkinnedMesh;
  asset.scene.traverse((n) => {
    if (n instanceof T.SkinnedMesh) source = n;
  });
  const skeleton = source.skeleton;
  const width = skeleton.bones.length * 4;
  const data = new Float32Array(2 * walkFrames * width * 4);
  const mixer = new T.AnimationMixer(asset.scene);
  for (const [row, name] of ["walk", "look_around"].entries()) {
    const clip = asset.animations.find((a) => a.name === name)!;
    mixer.clipAction(clip).play();
    for (let i = 0; i < walkFrames; i++) {
      mixer.setTime((i * clip.duration) / walkFrames);
      asset.scene.updateMatrixWorld(true);
      skeleton.update();
      data.set(skeleton.boneMatrices, (row * walkFrames + i) * width * 4);
    }
    mixer.stopAllAction();
  }
  mixer.uncacheRoot(asset.scene);
  const poses = new T.DataTexture(
    data,
    width,
    2 * walkFrames,
    T.RGBAFormat,
    T.FloatType,
  );
  poses.needsUpdate = true;
  const mat = (source.material as T.MeshStandardMaterial).clone();
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.poses = { value: poses };
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <skinning_pars_vertex>",
        `
 #define USE_SKINNING
 uniform highp sampler2D poses;
 attribute vec4 skinIndex,skinWeight;
 attribute float phase;
 const mat4 bindMatrix=mat4(1.),bindMatrixInverse=mat4(1.);
 mat4 getBoneMatrix(float i){
 int x=int(i)*4,y=int(phase);
 return mat4(texelFetch(poses,ivec2(x,y),0),texelFetch(poses,ivec2(x+1,y),0),texelFetch(poses,ivec2(x+2,y),0),texelFetch(poses,ivec2(x+3,y),0));
 }
 `,
      )
      .replace(
        "#include <color_vertex>",
        `
 float bone=skinIndex.x;
 bool face=bone>=4. && bone<=8.;
 bool hands=(bone>=12. && bone<=28.) || (bone>=32. && bone<=48.);
 vColor.xyz=face||hands?vec3(.83,.62,.47):bone>48.?vec3(.91):(instanceColor*1.45+vec3(.19));
 `,
      );
  };
  return { geo: source.geometry.clone(), mat };
}
function local(sari: boolean, layer = false) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "attribute vec2 joint;attribute float phase;\n" +
      shader.vertexShader
        .replace(
          "#include <color_vertex>",
          "vColor.xyz=color*mix(vec3(1.),instanceColor,joint.y);",
        )
        .replace(
          "#include <begin_vertex>",
          `
 vec3 transformed=position;
 float stride=phase<32.?cos(phase*6.283185/32.):0.;
 float j=abs(joint.x);
 if(j>0. && j<2.5){
  float y=j==1.?.89:1.36;
  float a=stride*sign(joint.x)*(j==1.?-.43:.48);
  transformed.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*vec2(position.y-y,position.z)+vec2(y,0.);
 }else if(j==3.){
  transformed.z+=stride*position.x*.63*max(0.,1.-position.y);
  transformed.z+=abs(stride)*position.z*.77*max(0.,1.-position.y);
 }
 transformed.y+=.019*abs(stride);
 `,
        );
  };
  return { geo: streetWear(sari, layer), mat };
}

export function createCrowd(scene: T.Scene, camera: T.Camera) {
  function batch({ geo, mat }: ReturnType<typeof local>) {
    const phase = new T.InstancedBufferAttribute(new Float32Array(count), 1);
    geo.setAttribute("phase", phase);
    const mesh = new T.InstancedMesh(geo, mat, count);
    mesh.setColorAt(0, dyes[0]);
    mesh.visible = false;
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
    return { mesh, phase };
  }
  const batches = [batch(local(false)), batch(local(true))];
  batches[0].mesh.name = "Kurta";
  batches[1].mesh.name = "Sari";
  const uniform = new T.Color(0xffeed1);
  const dummy = new T.Object3D();
  const layers = [batch(local(false, true)), batch(local(true, true))];
  layers[0].mesh.name = "Embroidered kurta";
  layers[1].mesh.name = "Sari drape";
  const shadowGeo = new T.CircleGeometry(0.51, 16).rotateX(-Math.PI / 2);
  const alpha = new Float32Array(4 * shadowGeo.attributes.position.count);
  alpha[3] = 0.47;
  shadowGeo.setAttribute("color", new T.BufferAttribute(alpha, 4));
  const shadow = new T.InstancedMesh(
    shadowGeo,
    new T.MeshBasicMaterial({
      transparent: true,
      vertexColors: true,
      depthWrite: false,
    }),
    count,
  );
  shadow.frustumCulled = false;
  shadow.count = 0;
  scene.add(shadow);
  const queue = new Set<number>();
  const plane = new T.Frustum(),
    vp = new T.Matrix4(),
    bounds = new T.Sphere(new T.Vector3(), 1.18);
  const small = navigator.maxTouchPoints > 0 || matchMedia("(pointer:coarse)").matches;
  let renderer: T.WebGLRenderer;
  let time = 0;
  function begin(t: number, r: T.WebGLRenderer) {
    time = t;
    renderer = r;
    plane.setFromProjectionMatrix(
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    shadow.count = 0;
    for (const b of [...batches, ...layers]) if (b) b.mesh.count = 0;
  }
  function walk(
    i: number,
    x: number,
    z: number,
    dir: number,
    speed: number,
    vendor = false,
    across = false,
    lane = across ? z : x,
  ) {
    bounds.center.set(x, 1, z);
    if (!plane.intersectsSphere(bounds)) return;
    const dist = camera.position.distanceToSquared(bounds.center);
    if (dist > 160 ** 2) return;
    // A curved road changes the walker's world X on every step. Keep
    // wardrobe, stride and build tied to the original lane instead.
    const seed = (i * 71 + Math.round(lane * 5) * 13 + 4096) >>> 0;
    let id = 0;
    // Keep opposing lanes visually varied even when the same outfit repeats.
    if (!vendor)
      id = [0, 4, 1, 2, 0, 5, 3, 2, 4, 0, 1, 6, 4, 3, 2, 1, 0][
        (i + Math.floor((across ? 0 : lane) / 50) * 3 + 17) % 17
      ];
    const outfit = id;
    if (dist > (small ? 34 : 61) ** 2) id = id % 2;
    else if (id < 2) id += 2;
    if (id > 1 && !batches[id]) {
      if (!queue.has(id)) {
        const key = id;
        queue.add(key);
        loadPerson(renderer, variants[id - 2])
          .then((g) => {
            const model = bake(g);
            batches[key] = batch(model);
            batches[key].mesh.name = variants[key - 2];
            stageFlight(batches[key].mesh);
            for (const texture of [model.mat.map, model.mat.normalMap, model.mat.roughnessMap])
              if (texture) stageTexture(texture);
            if (key === 3) {
              // In the pinned hiker v1 LOD1 index buffer these two runs are the
              // detached pack and straps. Preserve the original for other walkers.
              const geo = model.geo.clone(),
                indices = geo.index!.array;
              geo.setIndex([
                ...indices.slice(0, 20454),
                ...indices.slice(24039, 26919),
                ...indices.slice(26988),
              ]);
              batches[7] = batch({ geo, mat: model.mat });
              batches[7].mesh.name = "Draped commuter";
            }
          })
          .catch((e) => {
            console.warn("Using local wardrobe", e);
            setTimeout(() => queue.delete(key), 30000);
          });
      }
      id %= 2;
    }

    const size = vendor ? 1.03 : 0.94 + (seed % 9) * 0.014;
    dummy.position.set(x, vendor ? 0.432 : 0.059, z);
    dummy.scale.set(size * (0.91 + (seed % 6) * 0.04), size, size);
    dummy.rotation.y = vendor
      ? -Math.PI / 2
      : across
        ? (dir * Math.PI) / 2
        : dir === 1
          ? 0
          : Math.PI;
    dummy.updateMatrix();

    const idle = speed < 0.24;
    const cycle = idle ? time * 0.2 : (time * speed) / (1.345 * size);
    const phaseIndex = Math.floor(((cycle + i * 0.315) % 1) * walkFrames);
    const row =
      (idle ? walkFrames : 0) + (dist > 36 ** 2 ? phaseIndex & ~3 : phaseIndex);
    const dye = vendor ? uniform : dyes[(seed * 3 + i) % dyes.length];
    function put({ mesh, phase }: (typeof batches)[number]) {
      const n = mesh.count++;
      mesh.setMatrixAt(n, dummy.matrix);
      mesh.setColorAt(n, dye);
      phase.setX(n, row);
    }
    put(batches[outfit === 1 && id === 3 ? 7 : id]);
    if (outfit < 2 && id > 1) put(layers[outfit]);
    if (!vendor && dist < 65 ** 2) {
      dummy.position.y = 0.082;
      dummy.scale.set(0.85, 1, 1.13);
      dummy.updateMatrix();
      shadow.setMatrixAt(shadow.count++, dummy.matrix);
    }
  }
  function finish() {
    carts.forEach(([x, z], i) => walk(i, x + 0.36, z, 1, 0, true));
    shadow.visible = shadow.count > 0;
    if (shadow.visible) {
      shadow.instanceMatrix.clearUpdateRanges();
      shadow.instanceMatrix.addUpdateRange(0, shadow.count * 16);
      shadow.instanceMatrix.needsUpdate = true;
    }
    for (const b of [...batches, ...layers]) {
      if (!b) continue;
      b.mesh.visible = b.mesh.count > 0;
      if (!b.mesh.visible) continue;
      b.mesh.instanceMatrix.clearUpdateRanges();
      b.mesh.instanceColor!.clearUpdateRanges();
      b.phase.clearUpdateRanges();
      b.mesh.instanceMatrix.addUpdateRange(0, b.mesh.count * 16);
      b.mesh.instanceColor!.addUpdateRange(0, b.mesh.count * 3);
      b.phase.addUpdateRange(0, b.mesh.count);
      b.mesh.instanceMatrix.needsUpdate = true;
      b.mesh.instanceColor!.needsUpdate = true;
      b.phase.needsUpdate = true;
    }
  }
  return { begin, walk, finish };
}
