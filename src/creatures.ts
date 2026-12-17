import type { Sculpt, Joint } from "./sculpt";
const { sin, cos, PI } = Math;
export function creature(id: string, { oval, tube, eye, leaf }: Sculpt) {
  const sides = [-1, 1];
  if (id === "frog") {
    oval(0, 0, 0, 0.59, 0.362, 0.439);
    oval(0.39, 0.239, 0, 0.439, 0.27, 0.491);
    for (const s of sides) {
      oval(0.51, 0.433, s * 0.281, 0.157);
      eye(0.62, 0.508, s * 0.33, 0.075);
      leaf([-0.41, 0, s * 0.224], [0.14, 0.07, s * 0.74], 0.203);
      tube(
        [0.047, 0.063, s * 0.64, 0.122],
        [-0.71, -0.249, s * 0.733, 0.075],
        [-0.14, -0.382, s * 0.861, 0.037],
      );
      tube(
        [0.32, 0.12, s * 0.331, 0.093],
        [0.29, -0.14, s * 0.539, 0.071],
        [0.61, -0.38, s * 0.57, 0.043],
      );
      for (let j = -1; j <= 1; j++)
        tube(
          [0.61, -0.38, s * 0.57, 0.033],
          [0.85, -0.37, s * 0.57 + 0.122 * j, 0.014],
        );
    }
    return;
  }
  if (id === "snake") {
    const path: Joint[] = [];
    for (let i = 0; i <= 100; i++) {
      const t = i / 100,
        a = t * PI * 4.5,
        r = 0.98 - 0.66 * t;
      path.push([
        r * cos(a),
        -0.6 + 0.57 * t,
        r * sin(a),
        0.014 + 0.131 * Math.min(1, 4 * t),
      ]);
    }
    tube(
      ...path,
      [-0.311, 0.26, 0.19, 0.145],
      [-0.32, 0.714, 0, 0.134],
      [0.02, 0.92, 0, 0.114],
    );
    oval(0.198, 0.923, 0, 0.277, 0.141, 0.172);
    for (const s of sides) {
      eye(0.29, 0.98, s * 0.15);
      tube(
        [0.44, 0.9, 0, 0.013],
        [0.58, 0.85, 0, 0.012],
        [0.71, 0.862, s * 0.053, 0.002],
      );
    }
    return;
  }
  if (id === "snail") {
    oval(0, -0.348, 0, 1.13, 0.213, 0.29);
    oval(-0.2, 0.244, 0, 0.602, 0.624, 0.368);
    tube([0.67, -0.33, 0, 0.18], [0.93, 0.151, 0, 0.145]);
    for (const s of sides) {
      tube([0.91, 0.09, 0, 0.042], [1.029, 0.652, s * 0.241, 0.023]);
      eye(1.029, 0.652, s * 0.241, 0.068);
      const spiral: Joint[] = [];
      for (let i = 0; i <= 56; i++) {
        const t = i / 56,
          r = 0.58 * t,
          a = t * 13;
        spiral.push([
          -0.2 + r * cos(a),
          0.244 + r * sin(a),
          s * 0.385 * Math.sqrt(1 - (r * r) / 0.365),
          0.023,
        ]);
      }
      tube(...spiral);
    }
    return;
  }
  if (id === "caterpillar") {
    for (let i = 0; i < 9; i++) {
      const x = 1.17 - 0.3 * i,
        y = 0.32 * sin(i * 0.89 + 0.8) ** 2;
      oval(x, y, 0, i === 0 ? 0.298 : 0.244);
      for (const s of sides) oval(x, y - 0.213, s * 0.116, 0.073);
    }
    for (const s of sides) {
      eye(1.379, 0.224, s * 0.195);
      tube([1.17, 0.32, s * 0.084, 0.033], [1.21, 0.707, s * 0.22, 0.008]);
    }
    return;
  }
  const dragon = id === "dragonfly",
    spider = id === "spider-alt",
    ant = id === "ant",
    bee = id === "bee",
    lady = id === "ladybug";
  const radius = dragon ? 0.097 : ant ? 0.208 : bee ? 0.271 : 0.368;
  if (dragon) tube([0, 0, 0, 0.092], [-1.587, 0.029, 0, 0.043]);
  else oval(-0.36, 0, 0, lady ? 0.538 : 0.464, radius, lady ? 0.471 : radius);
  oval(0.126, 0, 0, 0.284, 0.206, 0.225);
  oval(0.447, 0.011, 0, 0.186, 0.168, 0.192);
  for (const s of sides) {
    eye(0.509, 0.081, s * 0.145, dragon ? 0.142 : 0.048);
    if (!spider && !dragon)
      tube(
        [0.519, 0.081, s * 0.091, 0.019],
        [0.694, 0.302, s * 0.176, 0.016],
        [0.834, 0.369, s * 0.296, 0.009],
      );
    for (let i = 0; i < (spider ? 4 : 3); i++) {
      const u = i - (spider ? 1.5 : 1),
        f = spider ? 1.02 : dragon ? 0.33 : 0.56;
      tube(
        [0.123 + 0.13 * u, 0, 0.113 * s, 0.039],
        [0.133 + u * f * 0.54, 0.216, s * f * 0.729, 0.028],
        [0.13 + u * f * 0.75, -0.324, s * f, 0.012],
      );
    }
    if (dragon || bee || id === "flying-beetle") {
      const span = dragon ? 1.475 : 1.02;
      for (const f of sides)
        leaf(
          [0.08, 0.08, s * 0.064],
          [-0.179 + f * 0.41, bee ? 0.82 : 0.36, s * span],
          dragon ? 0.146 : 0.21,
          0.037,
          0.32,
        );
    }
    if (lady)
      for (const x of [-0.641, -0.347, -0.05])
        oval(x, 0.259, s * 0.226, 0.064, 0.068, 0.071, 0.98);
  }
  if (bee)
    for (const x of [-0.63, -0.46, -0.279])
      oval(x, 0, 0, 0.032, 0.276, 0.276, 0.871);
  if (id === "flying-beetle")
    tube(
      [0.469, 0.045, 0, 0.073],
      [0.81, 0.114, 0, 0.038],
      [0.876, 0.479, 0, 0.006],
    );
}
