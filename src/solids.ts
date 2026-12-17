import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Dot } from "./patterns";

export const labels = [
  "长方体",
  "正方体",
  "正四面体",
  "正八面体",
  "正十二面体",
  "正二十面体",
  "六棱柱",
  "球体",
];
export function solid(index: number) {
  const sphere = index === 7;
  const raw = [
    () => new T.BoxGeometry(4, 3, 1.2),
    () => new T.BoxGeometry(3, 3, 3),
    () =>
      new T.TetrahedronGeometry(2.34)
        .rotateY(-Math.PI / 4)
        .rotateX(-Math.atan(Math.SQRT2))
        .rotateY(0.4)
        .translate(0, -0.78, 0),
    () => new T.OctahedronGeometry(2.04),
    () => new T.DodecahedronGeometry(1.95),
    () => new T.IcosahedronGeometry(1.98),
    () => new T.CylinderGeometry(1.8, 1.8, 3, 6),
    () => new T.SphereGeometry(1.76, 80, 64),
  ][index]();
  raw.computeBoundingBox();
  const bottom = raw.boundingBox!.min.y;
  const planes: T.Vector4[] = [];
  const faces: T.Vector3[][] = [];
  if (!sphere) {
    // Recover unique supporting planes from outward-facing triangles.
    const pos = raw.getAttribute("position");
    const at = (i: number) =>
      new T.Vector3().fromBufferAttribute(
        pos,
        raw.index ? raw.index.getX(i) : i,
      );
    for (let i = 0; i < (raw.index?.count ?? pos.count); i += 3) {
      const a = at(i),
        b = at(i + 1),
        c = at(i + 2);
      const normal = T.Triangle.getNormal(a, b, c, new T.Vector3());
      const h = normal.dot(a);
      if (
        h <= 0 ||
        planes.some(
          (p) => p.x * normal.x + p.y * normal.y + p.z * normal.z > 0.99999,
        )
      )
        continue;
      planes.push(new T.Vector4(...normal.toArray(), h));
    }
    for (const p of planes) {
      const n = new T.Vector3(p.x, p.y, p.z),
        verts: T.Vector3[] = [];
      for (let i = 0; i < pos.count; i++) {
        const v = new T.Vector3().fromBufferAttribute(pos, i);
        if (
          Math.abs(n.dot(v) - p.w) < 0.0001 &&
          !verts.some((a) => a.distanceToSquared(v) < 1e-7)
        )
          verts.push(v);
      }
      const center = verts
        .reduce((sum, v) => sum.add(v), new T.Vector3())
        .divideScalar(verts.length);
      const x = verts[0].clone().sub(center).normalize(),
        y = n.clone().cross(x);
      function angle(v: T.Vector3) {
        const d = v.clone().sub(center);
        return Math.atan2(d.dot(y), d.dot(x));
      }
      faces.push(verts.sort((a, b) => angle(a) - angle(b)));
    }
  }
  function radius(x: number, y: number, z: number, offset = 0) {
    if (sphere)
      return (
        Math.sqrt(1.76 ** 2 - offset ** 2 + (y * offset) ** 2) - y * offset
      );
    let r = Infinity;
    for (const p of planes) {
      const dot = p.x * x + p.y * y + p.z * z;
      if (dot > 0) r = Math.min(r, (p.w - p.y * offset) / dot);
    }
    return r;
  }
  function fit(points: Dot[], inset = 1) {
    const cy = index === 2 ? -0.49 : 0;
    let scale = index === 0 ? 1 : 1.13;
    for (const [x, y, z] of points) {
      const bound = sphere ? 1.76 / Math.hypot(x, y, z) : radius(x, y, z, cy);
      scale = Math.min(scale, bound * 0.925);
    }
    scale *= inset;
    return points.map(([x, y, z, w, n, pigment]): Dot => [
      x * scale,
      y * scale + cy,
      z * scale,
      w * scale,
      n,
      pigment,
    ]);
  }
  return {
    geometry:
      index < 2
        ? new RoundedBoxGeometry(index ? 3 : 4, 3, index ? 3 : 1.2, 3, 0.025)
        : raw,
    planes,
    faces,
    bottom,
    sphere,
    radius,
    fit,
  };
}
export type Solid = ReturnType<typeof solid>;
