import type { Sculpt, Joint } from "./sculpt";
// Torso radii, head center, skull radius, snout length, ear type.
type Build = [number, number, number, number, number, number, number, string];
const builds: Record<string, Build> = {
  cat: [0.67, 0.38, 0.36, 0.61, 0.44, 0.36, 0.18, "point"],
  "sitting-dog": [0.71, 0.45, 0.38, 0.62, 0.53, 0.39, 0.33, "flop"],
  rabbit: [0.61, 0.5, 0.43, 0.53, 0.47, 0.36, 0.14, "long"],
  "seated-mouse": [0.58, 0.37, 0.35, 0.48, 0.24, 0.31, 0.26, "disk"],
  "horse-head": [0.92, 0.46, 0.39, 0.99, 1.06, 0.32, 0.46, "point"],
  cow: [0.96, 0.56, 0.49, 1, 0.39, 0.39, 0.36, "side"],
  sheep: [0.87, 0.59, 0.54, 0.82, 0.43, 0.32, 0.27, "side"],
  goat: [0.74, 0.38, 0.32, 0.82, 0.67, 0.29, 0.28, "side"],
  pig: [0.82, 0.53, 0.48, 0.7, 0.2, 0.43, 0.3, "side"],
  panda: [0.79, 0.6, 0.56, 0.68, 0.46, 0.51, 0.21, "round"],
  tiger: [0.94, 0.41, 0.38, 0.91, 0.34, 0.38, 0.26, "round"],
  lion: [0.91, 0.43, 0.4, 0.86, 0.46, 0.4, 0.26, "round"],
  elephant: [1.07, 0.76, 0.69, 1.03, 0.38, 0.6, 0.19, "fan"],
  fox: [0.75, 0.33, 0.32, 0.76, 0.44, 0.32, 0.39, "point"],
  "wolf-head": [0.86, 0.39, 0.37, 0.88, 0.54, 0.36, 0.38, "point"],
  deer: [0.79, 0.36, 0.32, 0.93, 0.9, 0.28, 0.27, "side"],
  "bear-face": [0.87, 0.6, 0.54, 0.8, 0.48, 0.43, 0.28, "round"],
  monkey: [0.48, 0.57, 0.37, 0.35, 0.75, 0.39, 0.19, "disk"],
  squirrel: [0.48, 0.53, 0.36, 0.36, 0.56, 0.33, 0.15, "point"],
  hedgehog: [0.75, 0.49, 0.46, 0.63, 0.04, 0.26, 0.28, "round"],
  "raccoon-head": [0.71, 0.42, 0.37, 0.65, 0.27, 0.33, 0.24, "round"],
  koala: [0.43, 0.59, 0.43, 0.17, 0.66, 0.48, 0.15, "disk"],
  kangaroo: [0.52, 0.74, 0.42, 0.67, 1.06, 0.31, 0.32, "long"],
  camel: [0.89, 0.41, 0.4, 1.34, 1.06, 0.29, 0.34, "round"],
  "polar-bear": [0.97, 0.52, 0.49, 1.1, 0.29, 0.35, 0.29, "round"],
};
export function mammal(id: string, { oval, leaf, tube, eye }: Sculpt) {
  const [l, h, d, x, y, r, m, ear] = builds[id];
  const is = (...names: string[]) => names.includes(id);
  const hoof = is("horse-head", "cow", "goat", "sheep", "deer", "camel");
  const sit = is(
    "monkey",
    "kangaroo",
    "koala",
    "squirrel",
    "rabbit",
    "sitting-dog",
    "seated-mouse",
  );
  const stout = is("elephant", "panda", "bear-face", "polar-bear");
  const leg = stout
    ? 0.205
    : hoof
      ? 0.089
      : is("hedgehog", "seated-mouse")
        ? 0.064
        : 0.11;
  const floor =
    -h -
    (is("horse-head", "deer", "camel")
      ? 0.83
      : sit || is("hedgehog", "pig")
        ? 0.2
        : stout
          ? 0.53
          : 0.46);
  oval(0, 0, 0, l, h, d);
  if (is("camel"))
    tube(
      [0.55, 0.06, 0, 0.33],
      [0.95, 0.31, 0, 0.24],
      [1.13, 0.9, 0, 0.17],
      [x, y, 0, 0.22],
    );
  else
    leaf(
      [l * 0.24, -h * 0.46, 0],
      [x, y + 0.12, 0],
      Math.min(h, r) * 0.92,
      Math.min(d, r) * 0.88,
    );
  oval(x, y, 0, r, r, r, 0.37);
  const down = hoof ? 0.5 : 0.22;
  const nose = x + r * 0.65 + m,
    ny = y - down * m - r * 0.18;
  if (!is("elephant", "koala")) {
    leaf([x + 0.24 * r, y - 0.04, 0], [nose + 0.04, ny, 0], r * 0.5, r * 0.56);
    oval(
      nose,
      ny,
      0,
      r * 0.19,
      r * (is("pig", "cow") ? 0.37 : 0.21),
      r * (hoof || is("pig") ? 0.45 : 0.27),
      0.7,
    );
  }
  if (is("koala")) oval(x + r, y - 0.05, 0, 0.095, 0.16, 0.1, 0.74);
  for (const s of [-1, 1]) {
    const z = s * r;
    eye(x + 0.65 * r, y + 0.16 * r, z * 0.744, r * 0.082);
    if (is("panda", "raccoon-head")) {
      oval(
        x + 0.62 * r,
        y + 0.12 * r,
        z * 0.68,
        r * 0.24,
        r * 0.34,
        r * 0.23,
        0.049,
      );
    }
    switch (ear) {
      case "long":
        leaf(
          [x - 0.09, y + r * 0.53, z * 0.34],
          [x - 0.34, y + r + 0.65 * (is("rabbit") ? 1 : 0.55), z * 0.68],
          0.118,
          0.075,
          0.63,
        );
        break;
      case "disk":
        oval(x - 0.09, y + r * 0.52, z * 0.89, r * 0.32, r * 0.55, r * 0.53);
        break;
      case "round":
        oval(
          x - r * 0.28,
          y + r * 0.74,
          z * 0.58,
          r * 0.31,
          r * 0.38,
          r * 0.29,
        );
        break;
      case "flop":
        leaf(
          [x - 0.12, y + 0.27, z * 0.7],
          [x - 0.21, y - 0.29, z * 1.14],
          0.145,
          0.095,
        );
        break;
      case "fan":
        oval(x - 0.29, y + 0.02, z * 0.91, 0.19, 0.61, 0.43);
        break;
      case "side":
        leaf(
          [x - 0.03, y + r * 0.51, z * 0.51],
          [x - 0.21, y + r * 0.71, z * 1.56],
          0.09,
          0.15,
        );
        break;
      case "point":
        tube(
          [x - 0.06, y + r * 0.59, z * 0.54, r * 0.44],
          [x - 0.13, y + r * (is("fox") ? 1.95 : 1.53), z * 0.86, 0.009],
        );
        break;
    }
    for (const front of [false, true]) {
      const sign = front ? 1 : -1,
        b = sign * l * 0.59,
        side = s * d * 0.62;
      const foot = b + (front ? 0.1 : -0.06) + s * 0.075 * sign;
      if (sit && !front) {
        oval(b, -h * 0.39, side, 0.31, h * 0.74, 0.2);
        leaf(
          [b - 0.12, floor + 0.09, side],
          [b + (is("kangaroo") ? 0.93 : 0.55), floor + 0.09, side],
          0.109,
          0.125,
        );
      } else if (
        front &&
        is("kangaroo", "squirrel", "koala", "seated-mouse", "monkey")
      ) {
        tube(
          [0.22, 0.23, side, 0.126],
          [0.41, -0.07, side, 0.09],
          [0.69, 0.12, side * 0.8, 0.055],
        );
        oval(0.69, 0.12, side * 0.8, 0.081);
      } else {
        const knee = b + (front ? -0.05 : 0.13);
        tube(
          [b, 0.03, side, leg * 1.48],
          [knee, floor * 0.56, side, leg],
          [foot, floor + 0.09, side, leg * 0.76],
        );
        oval(foot + 0.045, floor + 0.083, side, leg * 1.35, 0.102, leg);
      }
    }
    if (is("cat", "seated-mouse", "rabbit", "tiger"))
      for (let j = -1; j <= 1; j++)
        tube(
          [nose - 0.06, ny, z * 0.25, 0.009],
          [nose + 0.08, ny + j * 0.078, z * 1.33, 0.003],
        );
    if (is("elephant"))
      tube(
        [1.39, 0.18, s * 0.26, 0.079],
        [1.82, -0.2, s * 0.34, 0.05],
        [2.06, -0.12, s * 0.36, 0.004],
      );
    if (is("cow", "goat", "deer")) {
      const base = x - 0.06;
      tube(
        [base, y + 0.18, s * 0.12, 0.081],
        [base - 0.1, y + 0.42, s * 0.32, 0.063],
        [
          base - (is("cow") ? 0.04 : 0.42),
          y + (is("cow") ? 0.56 : 0.8),
          s * 0.49,
          0.006,
        ],
      );
      if (is("deer"))
        for (let i = 0; i < 3; i++)
          tube(
            [
              base - 0.09 - i * 0.1,
              y + 0.4 + i * 0.12,
              s * (0.31 + 0.05 * i),
              0.038,
            ],
            [
              base + 0.03 - i * 0.12,
              y + 0.65 + i * 0.12,
              s * (0.4 + 0.06 * i),
              0.005,
            ],
          );
    }
    if (is("tiger"))
      for (let i = -3; i <= 3; i++) {
        const u = i * 0.19,
          b = Math.sqrt(1 - u * u);
        tube(
          [u * l, h * b * 0.96, s * d * b * 0.3, 0.025],
          [u * l + 0.05, 0.09, s * d * b, 0.042],
          [u * l - 0.03, -0.17, s * d * b * 0.92, 0.004],
        );
      }
  }
  if (is("elephant"))
    tube(
      [1.49, 0.39, 0, 0.213],
      [1.74, 0.02, 0, 0.168],
      [1.77, -0.48, 0, 0.125],
      [1.61, -0.91, 0, 0.095],
      [1.78, -1.02, 0, 0.082],
      [1.94, -0.91, 0, 0.075],
    );
  if (is("camel"))
    for (const i of [-1, 1]) oval(i * 0.35, 0.35, 0, 0.34, 0.47, 0.33);
  if (is("goat"))
    tube([nose - 0.13, ny - 0.06, 0, 0.09], [nose - 0.25, ny - 0.43, 0, 0.008]);
  if (is("horse-head")) leaf([0.28, 0.23, 0], [0.83, 1.34, 0], 0.16, 0.11, 0.7);
  if (is("lion"))
    for (let i = 0; i < 20; i++) {
      const a = (i * Math.PI) / 10;
      oval(
        x - 0.12,
        y + 0.45 * Math.cos(a),
        0.45 * Math.sin(a),
        0.25,
        0.17,
        0.17,
        0.34,
      );
    }
  if (is("sheep", "hedgehog"))
    for (let i = 0; i < 102; i++) {
      const u = (i + 0.5) / 51 - 1,
        a = i * 2.39996,
        b = Math.sqrt(1 - u * u);
      const X = l * u,
        Y = h * b * Math.sin(a),
        Z = d * b * Math.cos(a);
      if (Y < -0.18) continue;
      if (is("sheep")) oval(X, Y, Z, 0.143, 0.143, 0.143, 0.28);
      else
        tube(
          [X, Y, Z, 0.086],
          [X * 1.11 - 0.17, Y * 1.29 + 0.12, Z * 1.28, 0.001],
        );
    }
  if (is("rabbit")) oval(-l, 0.05, 0, 0.195);
  else if (is("squirrel"))
    tube(
      [-0.34, -0.13, 0, 0.12],
      [-0.81, 0.14, 0, 0.23],
      [-0.99, 0.76, 0, 0.33],
      [-0.78, 1.19, 0, 0.26],
      [-0.42, 1.25, 0, 0.15],
      [-0.25, 1.06, 0, 0.015],
    );
  else if (is("kangaroo"))
    tube(
      [-0.24, -0.32, 0, 0.25],
      [-0.88, -0.72, 0, 0.137],
      [-1.84, -0.87, 0.2, 0.013],
    );
  else if (is("fox", "wolf-head", "raccoon-head", "sitting-dog")) {
    const up = is("sitting-dog") ? 0.57 : -0.26;
    tube(
      [-0.75 * l, 0.04, 0, 0.12],
      [-l - 0.36, up, 0, 0.23],
      [-l - 0.74, up + 0.08, 0.12, 0.18],
      [-l - 0.98, up + 0.35, 0.25, 0.015],
    );
    if (is("raccoon-head"))
      for (let i = 0; i < 4; i++)
        oval(
          -l - 0.38 - i * 0.122,
          up + i * 0.028,
          i * 0.04,
          0.02,
          0.21,
          0.21,
          0.9,
        );
  } else if (is("cat", "monkey", "pig", "seated-mouse", "tiger", "lion")) {
    const path: Joint[] = [];
    const scale = is("pig") ? 0.22 : is("monkey") ? 1.21 : 1;
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      path.push([
        -0.91 * l - scale * (0.38 * Math.sin(t * Math.PI) + 0.27 * t),
        0.04 + scale * (t + 0.11 * Math.sin(5 * t)),
        0.31 * Math.sin(t * 4),
        is("seated-mouse", "pig") ? 0.023 : 0.059 - 0.026 * t,
      ]);
    }
    tube(...path);
    if (is("lion"))
      oval(...(path[18].slice(0, 3) as [number, number, number]), 0.087);
  } else if (hoof || is("elephant")) {
    const length = is("horse-head") ? 0.96 : 0.68;
    leaf(
      [-l + 0.12, 0.2, 0],
      [-l - 0.25, -length, 0.11],
      is("horse-head") ? 0.141 : 0.048,
    );
  }
}
