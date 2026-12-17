import { Vector3, PerspectiveCamera } from "three";
import type { Dot } from "./patterns";
type V<T> = { value: T };
export function draw(
  canvas: HTMLCanvasElement,
  camera: PerspectiveCamera,
  points: Dot[],
  u: {
    tint: V<Vector3>;
    lamp: V<Vector3>;
    angle: V<number>;
    wave: V<number>;
    power: V<number>;
    inspect: V<number>;
  },
  rays: boolean,
) {
  const ctx = canvas.getContext("2d")!,
    W = canvas.width,
    H = canvas.height;
  camera.updateMatrixWorld();
  const v = new Vector3();
  function project(x: number, y: number, z: number) {
    v.set(x, y, z).project(camera);
    return [((1 + v.x) * W) / 2, ((1 - v.y) * H) / 2] as const;
  }
  const bg = ctx.createRadialGradient(
    W / 2,
    H * 0.62,
    0,
    W / 2,
    H * 0.62,
    Math.max(W, H) * 0.65,
  );
  bg.addColorStop(0, "#324760");
  bg.addColorStop(1, "#080d15");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const corners = Array.from({ length: 8 }, (_, i) =>
    project(i & 1 ? 2 : -2, i & 2 ? 1.5 : -1.5, i & 4 ? 0.6 : -0.6),
  );
  function path(indices: number[]) {
    ctx.beginPath();
    for (const i of indices) ctx.lineTo(...corners[i]);
    ctx.closePath();
  }
  path([0, 1, 5, 4]);
  ctx.shadowBlur = 32;
  ctx.shadowColor = "#000";
  ctx.fillStyle = "#030913ab";
  ctx.fill();
  ctx.shadowBlur = 0;
  const glass = ctx.createLinearGradient(0, 0, W, H);
  glass.addColorStop(0, "#88dfff55");
  glass.addColorStop(0.45, "#2168a01c");
  glass.addColorStop(0.68, "#a7dffa29");
  glass.addColorStop(1, "#243b5c60");
  for (const f of [
    [0, 1, 3, 2],
    [4, 5, 7, 6],
    [0, 2, 6, 4],
    [1, 3, 7, 5],
    [0, 1, 5, 4],
    [2, 3, 7, 6],
  ]) {
    path(f);
    ctx.fillStyle = glass;
    if (!u.inspect.value) ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#7ac4f326";
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#bcefff99";
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = u.inspect.value
    ? "#badeff"
    : "rgb(" +
      u.tint.value
        .toArray()
        .map((c) => Math.round(c * 255))
        .join(",") +
      ")";
  if (rays) {
    const d = u.lamp.value,
      l = Math.min(2 / Math.abs(d.x), 0.6 / d.z);
    ctx.strokeStyle = ctx.fillStyle;
    for (const y of [-0.36, 0, 0.36]) {
      ctx.beginPath();
      for (const k of [3.8, l])
        ctx.lineTo(...project(k * d.x, k * d.y + y, k * d.z));
      ctx.stroke();
    }
  }
  const size = Math.max(0.85, (H * 0.016) / camera.position.length());
  for (const [x, y, z, w] of points) {
    const a = u.angle.value - 0.12 * x - 0.08 * y,
      b = u.wave.value - 0.26 * y;
    const alpha =
      w *
      (u.inspect.value
        ? 0.8
        : u.power.value * Math.exp(-1.9 * a * a - 0.55 * b * b));
    if (alpha < 0.005) continue;
    ctx.globalAlpha = Math.min(1, alpha);
    const [px, py] = project(x, y, z);
    ctx.fillRect(px, py, size, size);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
}
