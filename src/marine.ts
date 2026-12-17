import type { Sculpt, Joint } from "./sculpt";
const { cos, sin, PI } = Math;
export function marine(id: string, { oval, leaf, eye, tube }: Sculpt) {
  const sides = [-1, 1];
  switch (id) {
    case "octopus":
      oval(0, 0.56, 0, 0.49, 0.61, 0.49);
      for (const s of sides) eye(0.457, 0.36, s * 0.193, 0.074);
      for (let j = 0; j < 8; j++) {
        const path: Joint[] = [];
        for (let i = 0; i <= 24; i++) {
          const t = i / 24,
            a = (j * PI) / 4 + 0.54 * sin(5 * t),
            r = 0.21 + t * (0.95 + 0.11 * sin(j));
          path.push([
            r * cos(a),
            0.26 - 0.81 * t - 0.2 * sin(t * 5) + 0.11 * cos(j * 3) * t,
            r * sin(a),
            0.143 - 0.139 * t,
          ]);
        }
        tube(...path);
      }
      return;
    case "crab":
      oval(0, 0.1, 0, 0.47, 0.26, 0.72);
      for (const s of sides) {
        eye(0.38, 0.33, s * 0.226, 0.084);
        for (let j = 0; j < 4; j++) {
          const x = 0.26 - j * 0.18;
          tube(
            [x, 0.09, s * 0.34, 0.078],
            [x * 1.72, 0.16, s * (1.03 + 0.06 * j), 0.057],
            [x * 2.7, -0.44, s * 1.24, 0.009],
          );
        }
        tube(
          [0.19, 0, s * 0.5, 0.123],
          [0.62, 0.15, s * 0.81, 0.104],
          [0.88, 0.49, s * 0.84, 0.083],
        );
        oval(0.87, 0.58, s * 0.86, 0.206, 0.214, 0.159);
        for (const f of sides)
          tube(
            [0.87 + f * 0.106, 0.66, s * 0.84, 0.107],
            [0.87 + f * 0.074, 0.986, s * 0.8, 0.008],
          );
      }
      return;
    case "sea-turtle":
      oval(0, 0, 0, 0.84, 0.38, 0.658);
      for (let i = 0; i < 5; i++)
        oval(
          -0.56 + 0.28 * i,
          0.31 - 0.038 * (i - 2) ** 2,
          0,
          0.18,
          0.101,
          0.188,
          0.62,
        );
      oval(0.928, 0.095, 0, 0.298, 0.211, 0.224);
      for (const s of sides) {
        eye(1.026, 0.159, s * 0.196);
        leaf([0.51, 0.035, s * 0.29], [-0.03, -0.43, s * 1.29], 0.232, 0.084);
        leaf([-0.46, 0.01, s * 0.31], [-0.96, -0.19, s * 0.836], 0.173, 0.094);
      }
      tube([-0.68, 0, 0, 0.114], [-1.045, -0.106, 0, 0.003]);
      return;
    case "seahorse": {
      oval(0, 0.79, 0, 0.295, 0.302, 0.238);
      tube([0.12, 0.75, 0, 0.119], [0.625, 0.61, 0, 0.064]);
      tube(
        [-0.12, 0.83, 0, 0.184],
        [-0.28, 0.47, 0, 0.164],
        [0.014, 0.1, 0, 0.264],
        [0.088, -0.32, 0, 0.167],
        [-0.11, -0.7, 0, 0.116],
      );
      const path: Joint[] = [];
      for (let i = 0; i <= 32; i++) {
        const t = i / 32,
          a = PI / 2 + 7 * t,
          r = 0.391 - 0.352 * t;
        path.push([
          -0.11 + r * cos(a),
          -1.09 + r * sin(a),
          0,
          0.116 - 0.101 * t,
        ]);
      }
      tube(...path);
      for (const s of sides) eye(0.08, 0.86, s * 0.22);
      for (let j = 0; j < 7; j++)
        tube(
          [-0.22, 0.82 - 0.09 * j, 0, 0.063],
          [-0.52, 0.91 - 0.108 * j, 0, 0.005],
        );
      leaf([-0.13, 0.14, 0], [-0.45, -0.31, 0], 0.14, 0.048);
      return;
    }
    case "dolphin":
    case "sperm-whale": {
      const whale = id === "sperm-whale";
      const r = whale ? 0.53 : 0.37;
      oval(0.42, 0.06, 0, 0.79, r, r * 0.84);
      tube(
        [0.36, 0.064, 0, r * 0.906],
        [-0.43, 0.03, 0, r * 0.71],
        [-1.14, 0.26, 0, 0.084],
      );
      if (whale) oval(0.94, 0.057, 0, 0.45, 0.49, 0.424);
      else leaf([0.86, 0, 0], [1.54, -0.18, 0], 0.103, 0.124);
      tube([-0.113, 0.25, 0, 0.138], [-0.36, whale ? 0.57 : 0.764, 0, 0.005]);
      for (const s of sides) {
        eye(whale ? 0.59 : 0.94, -0.042, s * (whale ? 0.43 : 0.232));
        leaf(
          [0.36, -0.103, s * r * 0.56],
          [-0.24, -0.52, s * 0.688],
          0.143,
          0.071,
        );
        leaf([-0.991, 0.211, 0], [-1.44, 0.39, s * 0.589], 0.191, 0.052);
      }
      return;
    }
  }
  const puffer = id === "porcupinefish",
    clown = id === "clownfish";
  const h = puffer ? 0.67 : clown ? 0.425 : 0.66,
    d = puffer ? 0.65 : 0.251;
  oval(0, 0, 0, 0.805, h, d);
  for (const s of sides) {
    eye(0.568, 0.102, s * d * 0.678, 0.063);
    leaf(
      [0.314, -0.045, s * d * 0.77],
      [-0.158, -0.202, s * (d + 0.284)],
      0.102,
      0.066,
    );
    leaf(
      [-0.556, 0, 0],
      [-1.199, s * (clown ? 0.298 : 0.491), 0],
      0.157,
      0.061,
    );
    if (!puffer)
      leaf([0.23, s * h * 0.729, 0], [-0.71, s * h * 1.32, 0], 0.158, 0.047);
  }
  if (puffer) {
    for (let i = 0; i < 84; i++) {
      const u = i / 42 - 1,
        a = i * 2.39996,
        b = Math.sqrt(1 - u * u);
      if (u > 0.61) continue;
      const x = u * 0.8,
        y = b * h * sin(a),
        z = b * d * cos(a);
      tube([x, y, z, 0.066], [x * 1.24, y * 1.24, z * 1.24, 0.004]);
    }
  } else
    for (const x of clown
      ? [-0.51, -0.06, 0.41]
      : [-0.4, -0.22, -0.04, 0.14, 0.32]) {
      const k = Math.sqrt(1 - (x / 0.805) ** 2);
      oval(x, 0, 0, clown ? 0.045 : 0.016, h * k, d * k, 0.87);
    }
}
