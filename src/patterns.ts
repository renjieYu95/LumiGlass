import { SplineCurve, Vector2 } from "three";
export type Dot = [
  number,
  number,
  number,
  number,
  import("three").Vector3?,
  number?,
];
export function generate(kind: string, count: number) {
  let seed = 34;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const noise = () => rand() + rand() + rand() - 1.5;
  const dots: Dot[] = [];
  if (kind === "galaxy") {
    while (dots.length < count) {
      let r = rand() ** 0.8,
        a =
          6 * r +
          (Math.floor(rand() * 4) * Math.PI) / 2 +
          noise() * (rand() < 0.8 ? 0.4 : 2);
      let x = r * Math.cos(a),
        y = r * Math.sin(a),
        z = noise() * (0.1 + 0.48 * Math.exp(-r * 6));
      dots.push([
        1.66 * x - 0.34 * y,
        0.56 * x + 1.04 * y + z,
        0.47 * y - z,
        0.22 + rand() ** 3,
      ]);
    }
    return dots;
  }
  const outlines = [
    [
      [0.04, 0.12],
      [0.43, 0.65],
      [1.06, 1.06],
      [1.57, 1.21],
      [1.5, 0.78],
      [1.38, 0.51],
      [1.32, 0.32],
      [1.2, 0.18],
      [1.08, 0.04],
      [0.8, -0.12],
      [0.09, -0.04],
    ],
    [
      [0.09, -0.04],
      [0.82, -0.1],
      [1.12, -0.23],
      [1.07, -0.48],
      [0.95, -0.64],
      [0.82, -0.8],
      [0.71, -0.89],
      [0.55, -0.98],
      [0.37, -0.94],
      [0.18, -0.76],
      [0.05, -0.16],
    ],
  ].map((arr) => new SplineCurve(arr.map(([x, y]) => new Vector2(x, y))));
  while (dots.length < count) {
    let k = rand(),
      lower = rand() < 0.39,
      t = rand(),
      r = Math.sqrt(rand()),
      w = 0.13 + rand() * 0.23;
    let x, y;
    if (k < 0.045) {
      x = noise() * 0.066;
      y = rand() * 0.9 - 0.54;
      w = 0.86;
    } else if (k < 0.061) {
      x = 0.033 + 0.36 * t * t;
      y = 0.31 + 0.43 * t - 0.07 * t ** 5;
      w = 0.68;
    } else {
      if (k < 0.24) {
        r = rand() < 0.68 ? 1 : 0.94;
        w = 0.88;
      } else if (k < 0.46) {
        t = Math.round(t * 13) / 13;
        w = 0.67;
      } else if (k < 0.57) {
        let a = rand() * 6.28;
        t = (Math.floor(t * 13) + 0.5 + 0.28 * Math.cos(a)) / 13;
        r = 0.845 + 0.045 * Math.sin(a);
        w = 0.94;
      } else if (k < 0.63) {
        r = 0.73 + 0.04 * Math.cos(t * 81.68);
        w = 0.69;
      }
      const p = outlines[+lower].getPoint(t);
      x = 0.04 + (p.x - 0.04) * r;
      y = p.y * r + (lower ? -1 : 1) * 0.11 * Math.sin(r * Math.PI) * (1 - t);
    }
    let spread = rand() < 0.09 ? 0.092 : 0.009;
    let z = 0.32 * x - 0.22 + 0.105 * Math.sin(5 * y) + noise() * 0.056;
    for (let s of [-1, 1])
      dots.push([
        s * (x + noise() * spread),
        y - 0.085 + noise() * spread,
        z,
        w * (0.48 + rand() ** 3),
      ]);
  }
  return dots;
}
export async function fromImage(file: File, count: number) {
  if (
    !["image/png", "image/jpeg"].includes(file.type) ||
    file.size > 8 * 1024 ** 2
  )
    throw Error("请选择 8 MB 以内的 PNG 或 JPEG");
  const img = await createImageBitmap(file);
  const c = document.createElement("canvas");
  const scale = 360 / Math.max(img.width, img.height);
  c.width = Math.max(1, Math.round(img.width * scale));
  c.height = Math.max(1, Math.round(img.height * scale));
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  const data = ctx.getImageData(0, 0, c.width, c.height).data;
  const dots: Dot[] = [];
  for (let i = 0; i < count * 4 && dots.length < count; i++) {
    let x = Math.random() * c.width,
      y = Math.random() * c.height,
      j = 4 * (Math.floor(x) + c.width * Math.floor(y));
    let l = (data[j] * 0.3 + data[j + 1] * 0.59 + data[j + 2] * 0.11) / 255;
    if (Math.random() < (data[j + 3] / 255) * (0.035 + 0.965 * l))
      dots.push([
        (x - c.width / 2) / 150,
        (c.height / 2 - y) / 150,
        0.42 * (l - 0.5) + 0.08 * Math.random(),
        0.16 + l * 0.53,
      ]);
  }
  if (!dots.length) throw Error("图片中没有可见像素");
  return dots;
}
