import { deck } from "./surfaces";
import { fleet } from "./motors";
import { roadX, bearing } from "./bay";
import { createCrowd } from "./crowd";
import { clock, stops } from "./mumbai";
import * as T from "three";
import {
  coastStart,
  coastEnd,
  coastX,
  coastYaw,
  deckPoint,
  bridgeAngle,
  bridgeLength,
} from "./city";

export interface Impact {
  damage: number;
  dx: number;
  dz: number;
}
export const traffic: {
  x: number;
  z: number;
  dir: number;
  bus: boolean;
  yaw?: number;
}[] = [];
export function trafficHit(p: T.Vector3): Impact | undefined {
  for (const vehicle of traffic) {
    if (p.y > (vehicle.bus ? 2.78 : 1.59)) continue;
    const a = vehicle.yaw ?? 0,
      dx = p.x - vehicle.x,
      dz = p.z - vehicle.z;
    if (
      Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) <
        (vehicle.bus ? 1.47 : 1.14) &&
      Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) <
        (vehicle.bus ? 4.56 : 2.34)
    ) {
      return {
        damage: vehicle.bus ? 50 : 32,
        dx:
          vehicle.yaw === undefined
            ? Math.sign(vehicle.x) * 8
            : vehicle.dir * 8,
        dz: vehicle.dir * 6,
      };
    }
  }
}
// Batch the moving scenery by material so crowds and traffic share draw calls.
export function cityLife(scene: T.Scene, camera: T.Camera) {
  const { begin, walk, finish } = createCrowd(scene, camera);
  const motors = fleet(scene, camera);
  const { car } = motors;
  const boats = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial(),
    44,
  );
  const lamps = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial(),
    22,
  );
  const batches = [boats, lamps];
  const dummy = new T.Object3D(),
    color = new T.Color();
  for (const m of batches) {
    scene.add(m);
    m.frustumCulled = false;
  }
  function draw(
    m: T.InstancedMesh,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
  ) {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.y = yaw;
    dummy.updateMatrix();
    m.setMatrixAt(m.count, dummy.matrix);
    m.setColorAt(m.count++, color.setHex(c));
  }
  return (time: number, renderer: T.WebGLRenderer) => {
    begin(time, renderer);
    motors.begin(time);
    for (const m of batches) m.count = 0;
    traffic.length = 0;
    for (let i = 0; i < 6; i++)
      car(i * 4, i % 2 ? 5 : -5, 0.055, i * 8 - 15, 0);
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 21; i++) {
        const d = (time * 15 + (i * bridgeLength) / 21) % bridgeLength;
        const p = deckPoint(
          dir === 1 ? d : bridgeLength - d,
          dir * (i % 3 === 0 ? 4.25 : 1.65),
        );
        car(
          i + (dir + 1) * 11,
          p.x,
          6.45,
          p.z,
          Math.PI / 2 - bridgeAngle + (dir < 0 ? Math.PI : 0),
          15,
        );
      }
      for (let i = 0; i < 20; i++) {
        const d = (time * 14 + i * 27) % (coastEnd - coastStart),
          z = dir > 0 ? coastStart + d : coastEnd - d;
        const yaw = coastYaw(z),
          x = coastX(z) + (dir * (i % 2 ? 2.1 : 5.7)) / Math.cos(yaw),
          id = i + 9;
        traffic.push({ x, z, dir, yaw, bus: id % 11 === 3 });
        car(id, x, 0.068, z, yaw + (dir > 0 ? Math.PI : 0), 14);
      }
      for (let i = 0; i < 17; i++) {
        const d = (time * 8.7 + (i * 343) / 17) % 343;
        const z = dir > 0 ? 329 - d : -14 + d;
        const id = i + (dir + 1) * 3;
        const yaw = bearing(z),
          x = roadX(
            z,
            -dir *
              T.MathUtils.lerp(
                2.23,
                i % 2 ? 1.88 : 4.67,
                T.MathUtils.smoothstep(z, 28, 82),
              ),
          );
        traffic.push({ x, z, dir: -dir, bus: id % 11 === 3, yaw });
        car(
          id,
          x,
          z >= 90 ? 0.063 : 0.055,
          z,
          yaw + (dir > 0 ? 0 : Math.PI),
          8.7,
        );
      }
    }
    const peak =
      (clock.minutes >= 420 && clock.minutes < 600) ||
      (clock.minutes >= 990 && clock.minutes < 1230);
    for (const z0 of stops)
      for (let i = 0; i < (peak ? 39 : clock.night ? 9 : 25); i++) {
        const speed = i % 4 === 0 ? 0 : 1.36;
        const f = (time * speed + i * 24.57) % 212;
        walk(
          i,
          270 + (i % 2 ? 1 : -1) * (0.72 + Math.floor((i % 6) / 2) * 0.79),
          z0 + Math.min(f, 212 - f) - 53,
          f < 106 ? 1 : -1,
          speed,
        );
      }
    for (let i = 0; i < (clock.night ? 10 : 19); i++)
      walk(
        i,
        240 + (i % 4) * 0.61,
        -679 + Math.sin(i * 31 + time * 0.17) * 8,
        Math.cos(i * 31 + time * 0.17) > 0 ? 1 : -1,
        Math.abs(Math.cos(i * 31 + time * 0.17)) * 1.36,
      );
    for (let i = 0; i < 114; i++) {
      const plaza = i >= 92,
        market = i < 21;
      const start = plaza ? 282 : market ? -12 : -20,
        len = plaza ? 42 : market ? 31 : 345;
      const cycle = (i * 41.68 + time * (1.03 + (i % 5) * 0.15)) % (len * 2);
      const z = start + Math.min(cycle, 2 * len - cycle);
      const x = plaza
        ? i % 3 === 0
          ? 87 + ((i % 5) - 2) * 1.08
          : 63 + (i % 5) * 1.13
        : market
          ? 7.12 + (i % 4) * 0.714
          : i % 3 === 0
            ? 7.5 + (i % 4) * 0.39
            : -8.1 - (i % 4) * 1.29;
      walk(
        i,
        Math.abs(x) < 14 ? roadX(z, x) : x,
        z,
        cycle < len ? 1 : -1,
        1.03 + (i % 5) * 0.15,
        false,
        false,
        x,
      );
    }
    for (let i = 0; i < 32; i++) {
      const d = (time * 1.32 + i * 18) % 576;
      walk(
        i,
        i % 2 ? -10 : 8.6,
        345 + Math.min(d, 576 - d),
        d < 288 ? 1 : -1,
        1.32,
      );
    }
    // Airport arrivals and the public frontage south of Sky City.
    for (const [cx, z, length] of [
      [201, -333, 98],
      [102, -659, 96],
    ]) {
      for (let i = 0; i < (clock.night ? 7 : peak ? 22 : 15); i++) {
        const speed = 1.1 + 0.12 * (i % 4),
          phase = (time * speed + i * 17.1) % (2 * length),
          dir = phase < length ? 1 : -1;
        walk(
          i,
          cx - length / 2 + Math.min(phase, 2 * length - phase),
          z + dir * (0.57 + 0.91 * (i % 2)),
          dir,
          speed,
          false,
          true,
          z,
        );
      }
    }
    finish();
    motors.finishFrame();
    for (let i = 0; i < 11; i++) {
      const x = -126 - i * 23,
        z = 142 - ((time * 3.6 + i * 43) % 257);
      deck(300 + i * 2, x, 0.26, z, 3.4, 8);
      deck(301 + i * 2, x, 1.35, z, 3, 5);
      draw(boats, 0xe8e0d4, x, -0.39, z, 3.4, 1.3, 8);
      draw(boats, 0x304451, x, 0.63, z, 2.65, 1.1, 4.3);
      draw(boats, 0xf9b54d, x, 1.26, z, 3, 0.18, 5);
      for (const s of [-1, 1])
        draw(
          lamps,
          0xb6e8ed,
          x + s * 2.2,
          -0.87,
          z + 5,
          0.19,
          0.08,
          7,
          s * 0.25,
        );
    }
    for (const m of batches) {
      if (m.count > m.instanceMatrix.count)
        throw Error("Traffic batch overflow");
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  };
}
