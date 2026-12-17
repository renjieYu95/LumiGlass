import { CatmullRomCurve3, Vector3 as V } from "three";
import type { Dot } from "./patterns";
export const poses = ["功夫亮掌", "双手摸肚", "捧腹大笑", "抱头惊讶"];
type XYZ = [number, number, number];
const gold = 0xffc21a,
  ivory = 0xffdfb3,
  brown = 0x805328;
const { sin, cos, PI, sqrt } = Math;
// Profile in local coordinates, +Z toward the face. Each patch receives a
// regular staggered sampling grid so even small features survive rotation.
export function naiwa(pose: number, count: number, monochrome = false) {
  const dots: Dot[] = [];
  const density = sqrt(count / 46000);
  const kung = pose === 0,
    laugh = pose === 2,
    shock = pose === 3;
  const yaw = kung ? 0.88 : 0.42;
  const up = new V(0, 1, 0);
  function point(p: V, n: V, color: number) {
    p.applyAxisAngle(up, yaw);
    n.applyAxisAngle(up, yaw);
    dots.push([p.x, p.y, p.z, 0.5, n, color]);
  }
  function ring(
    rows: number,
    cols: number,
    fn: (t: number, a: number) => void,
  ) {
    const m = Math.ceil(rows * density),
      k = Math.ceil(cols * density);
    for (let i = 0; i < m; i++)
      for (let j = 0; j < k; j++)
        fn((i + 0.5) / m, (2 * PI * (j + (i % 2) * 0.5)) / k);
  }
  function oval([x, y, z]: XYZ, [w, h, d]: XYZ, color: number) {
    ring(
      Math.max(9, 105 * Math.max(w, h, d)),
      Math.max(17, 205 * Math.max(w, h, d)),
      (t, a) => {
        const b = 2 * t - 1,
          r = sqrt(1 - b * b),
          u = r * sin(a),
          v = r * cos(a);
        point(
          new V(x + w * u, y + h * b, z + d * v),
          new V(u / w, b / h, v / d).normalize(),
          color,
        );
      },
    );
  }
  function limb(path: XYZ[], radii: number[], color: number) {
    const curve = new CatmullRomCurve3(path.map((p) => new V(...p)));
    const rows = Math.max(9, curve.getLength() * 85);
    const cols = Math.max(12, Math.max(...radii) * 350);
    const axis = curve.getTangentAt(0.5);
    const ref = Math.abs(axis.z) < 0.8 ? new V(0, 0, 1) : new V(0, 1, 0);
    let last = -1,
      center = new V(),
      u = new V(),
      v = new V(),
      r = 0;
    ring(rows, cols, (t, a) => {
      if (t !== last) {
        last = t;
        center = curve.getPoint(t);
        const tangent = curve.getTangent(t);
        u.crossVectors(tangent, ref).normalize();
        v.crossVectors(tangent, u);
        const f = t * (radii.length - 1),
          i = Math.floor(f);
        r = radii[i] + (radii[i + 1] - radii[i]) * (f - i);
      }
      const n = u.clone().multiplyScalar(sin(a)).addScaledVector(v, cos(a));
      point(center.clone().addScaledVector(n, r), n, color);
    });
  }
  // Smooth continuous pear silhouette: width, height, front/back radius.
  const body = new CatmullRomCurve3(
    [
      [0, -0.78, 0],
      [0.39, -0.72, 0.4],
      [0.64, -0.54, 0.61],
      [0.715, -0.19, 0.69],
      [0.64, 0.19, 0.61],
      [0.46, 0.51, 0.43],
      [0.32, 0.77, 0.32],
      [0.29, 1, 0.285],
      [0.2, 1.16, 0.19],
      [0, 1.23, 0],
    ].map((p) => new V(...p)),
  );
  function shell(t: number, a: number) {
    const { x, y, z } = body.getPoint(t);
    return new V(
      x * sin(a),
      y,
      z * cos(a) +
        0.075 * Math.max(0, y) +
        0.047 * Math.max(0, 1 - y * y * 3) -
        (laugh ? 0.24 : 0) * Math.max(0, y - 0.45),
    );
  }
  ring(168, 238, (t, a) => {
    const p = shell(t, a),
      n = shell(t, a + 0.001)
        .sub(p)
        .cross(shell(t + 0.0001, a).sub(p))
        .normalize();
    const belly =
      p.z > 0.25 && (p.x / 0.57) ** 2 + ((p.y + 0.025) / 0.47) ** 2 < 1;
    const crown = Math.min(1, Math.max(0, (p.y - 0.86) / 0.34));
    point(
      p,
      n,
      belly
        ? ivory
        : gold + (Math.round(crown * 31) << 8) + Math.round(crown * 8),
    );
  });
  for (const s of [-1, 1]) {
    const x = s * (kung ? 0.77 : 0.36);
    limb(
      [
        [s * 0.34, -0.48, 0],
        [x, -0.77, 0.08],
        [x, -0.91, 0.055],
        [x, -1.13, 0],
      ],
      [0.23, 0.165, 0.125, 0.062],
      gold,
    );
    oval([x + s * 0.075, -1.166, 0.06], [0.18, 0.066, 0.14], brown);
    for (let i = 0; i < 4; i++) {
      const a = i * 0.36 + 0.17;
      limb(
        [
          [x, -1.15, 0.04],
          [x + s * 0.15 * sin(a), -1.18, 0.04 + 0.13 * cos(a)],
          [x + s * 0.31 * sin(a), -1.206, 0.04 + 0.265 * cos(a)],
        ],
        [0.055, 0.052, 0.025],
        0x604323,
      );
    }
    const ez = laugh ? 0.135 : 0.297;
    oval([s * 0.151, 1.046, ez], [0.085, 0.083, 0.078], 0x76e44a);
    oval([s * 0.151, 1.046, ez + 0.059], [0.046, 0.05, 0.031], 0x062318);
    oval([s * 0.137, 1.068, ez + 0.089], [0.007, 0.007, 0.005], 0xfffbee);
    if (kung && s === 1) {
      limb(
        [
          [0.39, 0.43, 0],
          [0.78, 0.42, 0.12],
          [1.01, 0.64, 0.21],
        ],
        [0.2, 0.143, 0.094],
        gold,
      );
      oval([1.045, 0.687, 0.215], [0.098, 0.11, 0.068], brown);
      for (let i = 0; i < 4; i++)
        limb(
          [
            [0.988 + i * 0.037, 0.711 - i * 0.022, 0.22],
            [1.134 + i * 0.037, 0.909 - i * 0.035, 0.22],
          ],
          [0.024, 0.015],
          0x684421,
        );
      limb(
        [
          [1, 0.68, 0.23],
          [0.952, 0.774, 0.24],
        ],
        [0.038, 0.022],
        brown,
      );
    } else if (shock) {
      limb(
        [
          [s * 0.39, 0.34, 0],
          [s * 0.64, 0.625, 0.16],
          [s * 0.29, 1.035, 0.19],
        ],
        [0.19, 0.135, 0.08],
        gold,
      );
      oval([s * 0.258, 1.102, 0.16], [0.077, 0.102, 0.079], brown);
      for (let i = 0; i < 4; i++)
        limb(
          [
            [s * 0.28, 1.1, 0.08 + i * 0.04],
            [s * 0.204, 1.18, 0.078 + i * 0.04],
            [s * 0.083, 1.216, 0.075 + i * 0.04],
          ],
          [0.026, 0.03, 0.016],
          brown,
        );
    } else {
      const h = kung ? 0.052 : -0.002;
      limb(
        [
          [s * 0.42, 0.367, 0.01],
          [s * 0.619, 0.055, 0.364],
          [s * 0.235, h, 0.72],
        ],
        [0.194, 0.159, 0.104],
        gold,
      );
      oval([s * 0.177, h, 0.724], [0.114, 0.096, 0.078], brown);
      for (let i = 0; i < 4; i++)
        limb(
          [
            [s * 0.185, h + 0.054 - i * 0.038, 0.772],
            [s * 0.065, h + 0.06 - i * 0.04, 0.766],
          ],
          [0.023, 0.019],
          0x603d20,
        );
      oval([s * 0.133, h + 0.087, 0.74], [0.055, 0.029, 0.038], brown);
    }
  }
  if (laugh || shock) {
    const z = laugh ? 0.25 : 0.36;
    // Trace the mouth for additive rendering so the two open-mouth poses
    // remain readable without pigment.
    if (monochrome) {
      for (let i = 0; i < 240; i++) {
        const a = (2 * PI * i) / 240;
        point(
          new V(
            (laugh ? 0.159 : 0.096) * cos(a),
            0.87 + (laugh ? 0.113 : 0.088) * sin(a),
            z + 0.03,
          ),
          new V(0, 0, 1),
          0x5a3517,
        );
      }
    } else
      oval(
        [0, 0.87, z],
        [laugh ? 0.159 : 0.096, laugh ? 0.113 : 0.088, 0.047],
        0x341419,
      );
    oval([0, 0.811, z + 0.04], [laugh ? 0.094 : 0.052, 0.027, 0.012], 0xdb6060);
  } else
    limb(
      [
        [-0.136, 0.911, 0.336],
        [0, 0.899, 0.372],
        [0.136, 0.911, 0.336],
      ],
      [0.004, 0.005, 0.004],
      0x5a3517,
    );
  if (!monochrome) return dots;
  // Use the same additive
  // point renderer as the animal collection for the unpainted version.
  let seed = 871;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const result: Dot[] = [];
  for (const d of dots) {
    const feature = d[5] === 0x062318 || d[5] === 0x5a3517;
    if (!feature && random() > 0.52) continue;
    d[3] =
      (feature ? 0.57 : d[5] === ivory ? 0.55 : 0.43) * (0.45 + random() ** 2);
    d.length = 5;
    result.push(d);
  }
  return result;
}
