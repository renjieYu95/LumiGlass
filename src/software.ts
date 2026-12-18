import type { Solid } from "./solids";
import { Vector3, PerspectiveCamera } from "three";
import type { Dot } from "./patterns";
type V<T> = { value: T };
// Fitted point arrays are immutable. Keep the camera-independent response
// with each array so switching models releases the previous cache.
const lighting = new WeakMap<Dot[], {
  angle: number;
  wave: number;
  lamp: Vector3;
  response: Float64Array;
  diffuse: Float64Array;
}>();

function pointLighting(points: Dot[], angle: number, wave: number, lamp: Vector3) {
  const cached = lighting.get(points);
  if (cached && cached.angle === angle && cached.wave === wave && cached.lamp.equals(lamp)) {
    return cached;
  }
  const response = cached?.response ?? new Float64Array(points.length);
  const diffuse = cached?.diffuse ?? new Float64Array(points.length);
  for (let i = 0; i < points.length; i++) {
    const [x, y, , , normal] = points[i];
    const a = angle - 0.12 * x - 0.08 * y;
    const b = wave - 0.26 * y;
    response[i] = Math.exp(-1.9 * a * a - 0.55 * b * b);
    if (normal) diffuse[i] = 0.72 + 0.55 * Math.max(0, normal.dot(lamp));
  }
  const result = { angle, wave, lamp: lamp.clone(), response, diffuse };
  lighting.set(points, result);
  return result;
}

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
  model: Solid,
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
  const base = project(0, model.bottom, 0);
  ctx.beginPath();
  ctx.ellipse(...base, H * 0.22, H * 0.045, 0, 0, Math.PI * 2);
  ctx.shadowBlur = 30;
  ctx.shadowColor = "#000";
  ctx.fillStyle = "#02081166";
  ctx.fill();
  ctx.shadowBlur = 0;
  const glass = ctx.createLinearGradient(0, 0, W, H);
  glass.addColorStop(0, "#88dfff55");
  glass.addColorStop(0.45, "#2168a01c");
  glass.addColorStop(0.68, "#a7dffa29");
  glass.addColorStop(1, "#243b5c60");
  if (model.sphere) {
    const r =
      ((H / 2 / Math.tan((camera.fov * Math.PI) / 360)) * 1.76) /
      Math.sqrt(camera.position.lengthSq() - 1.76 ** 2);
    ctx.beginPath();
    ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2);
    const glow = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, r);
    glow.addColorStop(0, "#23425733");
    glow.addColorStop(0.91, "#83c6e538");
    glow.addColorStop(1, "#c1faffbb");
    ctx.fillStyle = glow;
    ctx.fill();
    ctx.strokeStyle = "#e5ffff";
    ctx.stroke();
  }
  for (const f of model.faces) {
    ctx.beginPath();
    for (const v of f) ctx.lineTo(...project(v.x, v.y, v.z));
    ctx.closePath();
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
    const d = u.lamp.value;
    ctx.strokeStyle = ctx.fillStyle;
    for (const y of [-0.36, 0, 0.36]) {
      ctx.beginPath();
      for (const k of [3.8, model.radius(d.x, d.y, d.z, y)])
        ctx.lineTo(...project(k * d.x, k * d.y + y, k * d.z));
      ctx.stroke();
    }
  }
  const size = Math.max(0.85, (H * 0.016) / camera.position.length());
  // Keep the closest colored sample per pixel, as in the WebGL depth pass.
  if (points[0]?.[5] !== undefined) {
    ctx.globalCompositeOperation = "source-over";
    if (!u.inspect.value && !u.power.value) return;
    const frame = ctx.createImageData(W, H);
    const depth = new Float32Array(W * H).fill(Infinity);
    const shift = Math.min(1, Math.abs(u.wave.value));
    const cast = u.tint.value.toArray().map((c) => 1 - 0.75 * shift * (1 - c));
    for (const [x, y, z, , normal, color] of points) {
      const [px, py] = project(x, y, z);
      const distance = v.z;
      const a = u.angle.value - 0.12 * x - 0.08 * y,
        b = u.wave.value - 0.26 * y;
      const opacity = u.inspect.value
        ? 0.85
        : Math.min(
            1,
            u.power.value * 1.12 * Math.exp(-1.9 * a * a - 0.55 * b * b),
          );
      if (opacity < 0.004) continue;
      const shade =
        0.66 +
        0.36 * Math.max(0, normal!.dot(u.lamp.value)) +
        0.075 * normal!.y;
      const r = u.inspect.value ? 166 : (color! >> 16) * shade * cast[0],
        g = u.inspect.value ? 222 : ((color! >> 8) & 255) * shade * cast[1],
        blue = u.inspect.value ? 255 : (color! & 255) * shade * cast[2];
      const radius = Math.max(1, Math.ceil(size * 1.45));
      for (
        let j = Math.max(0, Math.floor(py) - radius);
        j <= Math.min(H - 1, Math.floor(py) + radius);
        j++
      )
        for (
          let i = Math.max(0, Math.floor(px) - radius);
          i <= Math.min(W - 1, Math.floor(px) + radius);
          i++
        ) {
          const k = j * W + i;
          if (
            distance >= depth[k] ||
            (i - px) ** 2 + (j - py) ** 2 > radius ** 2
          )
            continue;
          depth[k] = distance;
          frame.data[4 * k] = r;
          frame.data[4 * k + 1] = g;
          frame.data[4 * k + 2] = blue;
          frame.data[4 * k + 3] = 255 * opacity;
        }
    }
    const layer = document.createElement("canvas");
    layer.width = W;
    layer.height = H;
    layer.getContext("2d")!.putImageData(frame, 0, 0);
    ctx.globalAlpha = u.inspect.value ? 1 : 0.84;
    ctx.drawImage(layer, 0, 0);
    ctx.globalAlpha = 1;
    if (u.inspect.value) return;
    // Restore only the faces between the viewer and the interior.
    if (model.sphere) {
      const r =
        (H * 0.88) /
        Math.tan((camera.fov * Math.PI) / 360) /
        Math.sqrt(camera.position.lengthSq() - 1.76 ** 2);
      ctx.beginPath();
      ctx.ellipse(
        W * 0.5,
        H * 0.5 - r * 0.48,
        r * 0.67,
        r * 0.33,
        0,
        0,
        Math.PI * 2,
      );
      const shine = ctx.createLinearGradient(
        0,
        H * 0.5 - 0.81 * r,
        0,
        H * 0.5 - 0.15 * r,
      );
      shine.addColorStop(0, "#bcefff07");
      shine.addColorStop(1, "#bcefff36");
      ctx.fillStyle = shine;
      ctx.fill();
    } else {
      model.faces.forEach((face, i) => {
        const { x, y, z, w } = model.planes[i];
        const eye = camera.position;
        if (x * eye.x + y * eye.y + z * eye.z <= w) return;
        ctx.beginPath();
        for (const vertex of face)
          ctx.lineTo(...project(vertex.x, vertex.y, vertex.z));
        ctx.closePath();
        ctx.fillStyle = glass;
        ctx.globalAlpha = 0.48;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = "#c8f4ffba";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });
    }
    return;
  }
  const sight = new Vector3();
  const light = u.inspect.value
    ? null
    : pointLighting(points, u.angle.value, u.wave.value, u.lamp.value);
  for (let i = 0; i < points.length; i++) {
    const point = points[i];
    const x = point[0], y = point[1], z = point[2], n = point[4];
    let alpha = point[3] * (light ? u.power.value * light.response[i] : 0.8);
    if (n && light) {
      const facing = n.dot(
        sight.set(-x, -y, -z).add(camera.position).normalize(),
      );
      const f = Math.min(1, Math.max(0, (facing + 0.18) / 0.38));
      alpha *= (0.15 + 0.85 * f * f * (3 - 2 * f)) * light.diffuse[i];
    }
    if (alpha < 0.005) continue;
    ctx.globalAlpha = Math.min(1, alpha);
    v.set(x, y, z).project(camera);
    ctx.fillRect(((1 + v.x) * W) / 2, ((1 - v.y) * H) / 2, size, size);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
}
