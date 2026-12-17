import { Vector3 as V, Quaternion } from "three";
import type { Dot } from "./patterns";
export type XYZ = [number, number, number];
export type Joint = [number, number, number, number];
const up = new V(0, 1, 0);
const { cos, sin, sqrt, PI } = Math;
// Draw from a mixture of surface patches. Thin features get extra samples.
export function sculpt() {
  const parts: {
    end: number;
    sample: (u: number, a: number) => [V, V];
    weight: number;
  }[] = [];
  let total = 0;
  function add(
    area: number,
    weight: number,
    sample: (u: number, a: number) => [V, V],
  ) {
    total += area ** 0.84;
    parts.push({ end: total, sample, weight });
  }
  function oval(
    x: number,
    y: number,
    z: number,
    rx: number,
    ry = rx,
    rz = rx,
    weight = 0.43,
    axis?: V,
  ) {
    const rot = new Quaternion();
    if (axis) rot.setFromUnitVectors(up, axis.normalize());
    const size = new V(rx, ry, rz);
    add((4 * PI * (rx * ry + ry * rz + rx * rz)) / 3, weight, (u, a) => {
      const b = 2 * u - 1,
        l = sqrt(1 - b * b),
        n = new V(l * cos(a), b, l * sin(a));
      return [
        n
          .clone()
          .multiply(size)
          .applyQuaternion(rot)
          .add(new V(x, y, z)),
        n.divide(size).applyQuaternion(rot).normalize(),
      ];
    });
  }
  function leaf(a: XYZ, b: XYZ, width: number, depth = width, w = 0.49) {
    const axis = new V(...b).sub(new V(...a));
    oval(
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      width,
      axis.length() / 2,
      depth,
      w,
      axis,
    );
  }
  // Tapered segments with circular cross sections, for limbs, tails and antennae.
  function tube(...nodes: Joint[]) {
    for (let i = 1; i < nodes.length; i++) {
      const [x, y, z, r] = nodes[i - 1],
        [X, Y, Z, R] = nodes[i];
      const dir = new V(X - x, Y - y, Z - z),
        h = dir.length();
      if (!h) continue;
      const rot = new Quaternion().setFromUnitVectors(up, dir.normalize());
      add(PI * (r + R) * Math.hypot(h, R - r), 0.51, (u, a) => {
        const t =
          Math.abs(R - r) < 1e-6
            ? u
            : (sqrt(r * r + u * (R * R - r * r)) - r) / (R - r);
        const rad = r + (R - r) * t;
        return [
          new V(rad * cos(a), t * h, rad * sin(a))
            .applyQuaternion(rot)
            .add(new V(x, y, z)),
          new V(cos(a), (r - R) / h, sin(a)).normalize().applyQuaternion(rot),
        ];
      });
    }
  }
  function eye(x: number, y: number, z: number, r = 0.046) {
    oval(x, y, z, r, r, r, 0.9);
  }
  function finish(count: number): Dot[] {
    let seed = 241;
    const rand = () =>
      (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    const low = new V(Infinity, Infinity, Infinity),
      high = low.clone().negate();
    let j = 0;
    const points: Dot[] = Array.from({ length: count }, (_, i) => {
      while (parts[j].end < ((i + 0.5) * total) / count) j++;
      const { sample, weight } = parts[j],
        [p, n] = sample(rand(), rand() * 2 * PI);
      low.min(p);
      high.max(p);
      return [p.x, p.y, p.z, weight * (0.46 + rand() ** 2), n];
    });
    const center = low.clone().add(high).multiplyScalar(0.5);
    const size = high.sub(low);
    const k = Math.min(3.08 / size.x, 2.46 / size.y, 2.62 / size.z);
    for (const d of points) {
      d[0] = (d[0] - center.x) * k;
      d[1] = (d[1] - center.y) * k;
      d[2] = (d[2] - center.z) * k;
    }
    return points;
  }
  return { oval, leaf, tube, eye, finish };
}
export type Sculpt = ReturnType<typeof sculpt>;
