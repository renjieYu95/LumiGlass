import { Vector3, Euler, TorusKnotGeometry, Mesh } from "three";
import { MeshSurfaceSampler } from "three/addons/math/MeshSurfaceSampler.js";

// Three r187 supports a seeded generator, missing in @types/three.
declare module "three/addons/math/MeshSurfaceSampler.js" {
  interface MeshSurfaceSampler {
    setRandomGenerator(random: () => number): this;
  }
}
import type { Dot } from "./patterns";

export const models = ["水母", "蓝鲸", "蝠鲼", "环形行星", "双螺旋", "三叶结"];
const { PI, sin, cos, sqrt } = Math,
  tau = PI * 2;
type XYZ = [number, number, number];

// Sample complete surfaces and spatial curves, retaining optional surface normals.
export function volume(index: number, count: number): Dot[] {
  let seed = 71;
  const rand = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const jitter = () => rand() - 0.5;
  const dots: Dot[] = [];
  function point(x: number, y: number, z: number, w: number, n?: Vector3) {
    dots.push([x, y, z, w * (0.38 + rand() ** 2), n]);
  }
  function ellipsoid(center: XYZ, r: XYZ, w: number, rotation = new Euler()) {
    const a = rand() * tau,
      b = 2 * jitter(),
      l = sqrt(1 - b * b);
    const unit = new Vector3(l * cos(a), b, l * sin(a));
    const p = unit
      .clone()
      .multiply(new Vector3(...r))
      .applyEuler(rotation)
      .add(new Vector3(...center));
    point(
      p.x,
      p.y,
      p.z,
      w,
      unit
        .divide(new Vector3(...r))
        .applyEuler(rotation)
        .normalize(),
    );
  }
  const knot =
    index === 5 ? new TorusKnotGeometry(0.83, 0.205, 240, 32, 2, 3) : null;
  const sampler = knot
    ? new MeshSurfaceSampler(new Mesh(knot)).setRandomGenerator(rand).build()
    : null;
  for (let i = 0; i < count; i++) {
    const t = rand(),
      a = rand() * tau,
      k = rand(),
      s = rand() < 0.5 ? 1 : -1;
    switch (index) {
      case 0: {
        // Scalloped dome with radial ribs and two staggered rings of tendrils.
        if (k < 0.51) {
          const v = k < 0.1 ? PI * 0.5 - 0.025 * rand() : Math.acos(t);
          const u =
            k > 0.43
              ? (Math.round((a * 16) / tau) * tau) / 16 + 0.015 * jitter()
              : a;
          const r = 0.91 * sin(v) * (1 + 0.023 * cos(16 * u));
          point(
            r * cos(u),
            0.34 + 0.8 * cos(v) + 0.052 * sin(16 * u) * sin(v) ** 6,
            r * sin(u),
            k < 0.1 || k > 0.43 ? 0.61 : 0.28,
            new Vector3(sin(v) * cos(u), cos(v), sin(v) * sin(u)),
          );
        } else {
          const id = Math.floor(rand() * 20),
            u = (id * tau) / 20;
          const inner = id % 4 === 0,
            h = inner ? 1.52 : 1.07 + 0.32 * sin(7 * u);
          const radius =
            (inner ? 0.27 : 0.82) * (1 - 0.45 * t) +
            (0.054 + 0.05 * t) * sin(13 * t + u * 5);
          const theta =
            u + t * (inner ? 3.6 : 0.52) + jitter() * (inner ? 0.29 : 0.018);
          point(
            radius * cos(theta) + 0.22 * t * t,
            0.35 - t * h + 0.028 * jitter(),
            radius * sin(theta),
            inner ? 0.31 : 0.49,
          );
        }
        break;
      }
      case 1: {
        // Tapered body, paired flippers and horizontal tail flukes.
        if (k < 0.73) {
          const x = -1.5 + 2.87 * t,
            r = 0.55 * sqrt(1 - (2 * t - 1) ** 2) * (1.54 - 1.36 * t);
          const y = 0.06 + 0.64 * t ** 5 + r * cos(a),
            z = 0.86 * r * sin(a);
          const eye = Math.hypot(x + 0.97, y - 0.09);
          if (eye < 0.068 && Math.abs(z) > 0.38) {
            point(x, y, z, 0.025);
            break;
          }
          point(
            x,
            y,
            z,
            cos(a) < -0.2 && sin(23 * a) > 0.45 ? 0.82 : 0.39,
            new Vector3((2 * t - 1) * 0.6 + 0.2, cos(a), sin(a)).normalize(),
          );
        } else if (k < 0.84)
          ellipsoid(
            [1.29, 0.69, s * 0.315],
            [0.21, 0.05, 0.43],
            0.53,
            new Euler(-s * 0.25, s * 0.52, 0),
          );
        else if (k < 0.97)
          ellipsoid(
            [-0.31, -0.3, s * 0.62],
            [0.49, 0.064, 0.147],
            0.53,
            new Euler(0, -s * 0.66, -0.49),
          );
        else
          ellipsoid(
            [0.52, 0.43, 0],
            [0.08, 0.16, 0.045],
            0.49,
            new Euler(0, 0, -0.51),
          );
        break;
      }
      case 2: {
        if (k < 0.72) {
          const f = t ** 0.82;
          const z = (2 * rand() - 1) * (0.77 * (1 - f) + 0.035) + 0.24 * f;
          const y =
            0.37 * f * f +
            0.095 * cos(6 * f) +
            s * 0.14 * (1 - f) ** 2 * (1 - z * z);
          const side = rand() < 0.5 ? -1 : 1;
          point(
            side * 1.59 * f,
            y,
            z,
            Math.abs(z - 0.24 * f) > 0.69 * (1 - f) ? 0.65 : 0.34,
            new Vector3(-0.46 * f * side * s, s, 0.16).normalize(),
          );
        } else if (k < 0.84)
          point(
            0.09 * sin(6 * t) + 0.018 * jitter(),
            0.08 - 0.22 * t + 0.05 * sin(8 * t) + 0.02 * jitter(),
            -0.5 - 1.04 * t,
            0.52,
          );
        else if (k < 0.92)
          ellipsoid(
            [s * 0.22, 0.13, 0.78],
            [0.066, 0.065, 0.29],
            0.56,
            new Euler(-0.48, s * 0.16, 0),
          );
        else ellipsoid([0, 0.1, 0.12], [0.265, 0.19, 0.66], 0.47);
        break;
      }
      case 3: {
        const axis = new Euler(0.31, 0, 0.42);
        if (k < 0.54) {
          const r = 0.7,
            b = t * 2 - 1,
            l = sqrt(1 - b * b);
          const n = new Vector3(l * cos(a), b, l * sin(a)).applyEuler(axis);
          point(
            n.x * r,
            n.y * r,
            n.z * r,
            0.38 + 0.15 * cos(28 * b) + 0.06 * sin(44 * b),
            n,
          );
        } else {
          const r =
            k < 0.62
              ? 1.51 + 0.016 * jitter()
              : k < 0.83
                ? 0.91 + 0.24 * t
                : 1.24 + 0.18 * t;
          const p = new Vector3(
            r * cos(a),
            0.028 * jitter(),
            r * sin(a),
          ).applyEuler(axis);
          point(p.x, p.y, p.z, 0.48);
        }
        break;
      }
      case 4: {
        const v = t * 4.7 * PI;
        const dx = k < 0.64 ? s * 0.56 : 1.1 * jitter(),
          r = k < 0.64 ? 0.063 : 0.022;
        const rung = k < 0.64 ? v : Math.round(v / 0.49) * 0.49;
        point(
          dx * cos(rung) + r * cos(a),
          (rung / 14.77) * 2.42 - 1.21 + r * sin(a),
          dx * sin(rung) + r * jitter(),
          k < 0.64 ? 0.43 : 0.34,
        );
        break;
      }
      case 5: {
        const p = new Vector3(),
          n = new Vector3();
        sampler!.sample(p, n);
        point(p.x, p.y, p.z, 0.51, n);
        break;
      }
      default:
        throw Error("Unknown 3D pattern");
    }
  }
  knot?.dispose();
  // Bank the ray to expose its wings and the full span of its tail.
  if (index === 2) {
    const bank = new Euler(0.83, -0.32, -0.18);
    for (const d of dots) {
      const v = new Vector3(d[0], d[1], d[2]).applyEuler(bank);
      d[0] = v.x;
      d[1] = v.y;
      d[2] = v.z;
      d[4]?.applyEuler(bank);
    }
  }
  // Center the model before fitting to the glass.
  const lo = new Vector3(Infinity, Infinity, Infinity),
    hi = lo.clone().negate();
  for (const [x, y, z] of dots) {
    const p = new Vector3(x, y, z);
    lo.min(p);
    hi.max(p);
  }
  const center = lo.add(hi).multiplyScalar(0.5);
  for (const p of dots) {
    p[0] -= center.x;
    p[1] -= center.y;
    p[2] -= center.z;
  }
  return dots;
}
