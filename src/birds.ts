import type { Sculpt } from "./sculpt";
export function bird(id: string, { oval, leaf, eye, tube }: Sculpt) {
  const is = (...ids: string[]) => ids.includes(id);
  const bat = is("bat"),
    owl = is("barn-owl"),
    hummer = is("hummingbird"),
    pink = is("flamingo");
  const fly = is("eagle-head", "dove", "bat", "hummingbird"),
    upright = is("barn-owl", "penguin", "parrot-head");
  const x = headX(),
    y = pink
      ? 1.47
      : is("swan")
        ? 1.38
        : upright
          ? 0.71
          : fly
            ? 0.22
            : is("chicken")
              ? 0.7
              : 0.49;
  function headX() {
    return pink ? 0.87 : is("swan") ? 0.66 : upright ? 0.16 : bat ? 0.49 : 0.61;
  }
  const r = owl ? 0.47 : bat ? 0.22 : upright ? 0.346 : 0.257;
  if (upright) oval(0, 0, 0, 0.422, 0.76, 0.455);
  else oval(0, 0, 0, bat ? 0.52 : 0.72, fly ? 0.25 : 0.38, fly ? 0.23 : 0.41);
  if (pink || is("swan")) {
    tube(
      [0.47, 0.07, 0, 0.198],
      [0.77, 0.39, 0, 0.124],
      [0.73, 0.64, 0, 0.11],
      [0.47, 1, 0, 0.105],
      [x - 0.21, y - 0.09, 0, 0.127],
      [x, y, 0, 0.164],
    );
  } else if (!upright) leaf([0.18, -0.1, 0], [x, y, 0], 0.206, 0.213);
  oval(x, y, 0, r, r, r);
  for (const s of [-1, 1]) {
    if (owl) {
      oval(x + 0.31, y + 0.05, s * 0.19, 0.145, 0.239, 0.21, 0.29);
      eye(x + 0.46, y + 0.06, s * 0.19, 0.076);
    } else eye(x + r * 0.59, y + 0.065, s * r * 0.75);
    if (bat)
      tube(
        [x, y + 0.12, s * 0.15, 0.115],
        [x - 0.09, y + 0.49, s * 0.29, 0.01],
      );
    if (fly) {
      const lift = hummer ? 1.4 : bat ? 0.78 : is("dove") ? 0.93 : 0.42;
      const span = bat ? 1.43 : hummer ? 1.09 : is("dove") ? 1.16 : 1.7;
      const bend = bat ? 0.47 : 0.25;
      tube(
        [0.13, 0.06, s * 0.12, 0.105],
        [0.35, lift * 0.61, s * span * 0.5, 0.073],
        [0.14, lift * 0.88, s * span * 0.81, 0.043],
        [-bend, lift, s * span, 0.006],
      );
      for (let i = 0; i < 13; i++) {
        const t = i / 12;
        const offset = bat ? 0.18 * Math.abs(Math.sin(3 * Math.PI * t)) : 0;
        leaf(
          [
            0.19 + 0.16 * Math.sin(t * 3),
            0.06 + lift * t * 0.76,
            s * (0.11 + span * 0.58 * t),
          ],
          [
            -0.53 + 0.25 * t - offset,
            lift * (t + 0.03) - offset,
            s * (0.29 + (span - 0.29) * t),
          ],
          0.058,
          0.128,
          bat ? 0.28 : 0.33,
        );
      }
    } else {
      leaf(
        [0.34, 0.29, s * 0.31],
        [
          upright ? -0.22 : -0.64,
          upright ? -0.52 : 0.01,
          s * (is("penguin") ? 0.717 : 0.28),
        ],
        0.243,
        0.139,
        0.41,
      );
      if (!is("duck", "swan")) {
        const floor = pink ? -1.82 : upright ? -0.925 : -0.73;
        const k = s * 0.18;
        tube(
          [0, -0.24, k, 0.061],
          [pink && s === 1 ? 0.39 : -0.12, floor * 0.62, k, 0.042],
          [
            pink && s === 1 ? -0.24 : 0.017,
            pink && s === 1 ? -1.23 : floor,
            k,
            0.033,
          ],
        );
        if (!pink || s < 0)
          for (let j = -1; j <= 1; j++)
            tube(
              [0.017, floor, k, 0.041],
              [0.246, floor - 0.01, k + j * 0.108, 0.015],
            );
      }
    }
  }
  if (bat) return;
  if (is("chicken")) {
    for (let j = 0; j < 4; j++)
      oval(x - 0.19 + 0.101 * j, y + 0.24, 0, 0.081, 0.11, 0.054, 0.59);
    for (let i = 0; i < 6; i++)
      leaf(
        [-0.38, 0, 0],
        [-1 + 0.08 * i, 0.45 + 0.085 * i, (i - 3) * 0.1],
        0.123,
        0.091,
      );
  }
  if (is("duck")) oval(x + 0.31, y - 0.084, 0, 0.239, 0.064, 0.126);
  else if (pink || is("eagle-head", "parrot-head")) {
    tube(
      [x + r * 0.72, y, 0, 0.126],
      [x + r + 0.153, y - 0.06, 0, 0.098],
      [x + r + 0.123, y - 0.244, 0, 0.01],
    );
  } else
    tube(
      [x + r * 0.74, y - 0.026, 0, hummer ? 0.033 : 0.103],
      [x + r + (hummer ? 0.9 : 0.24), y - (owl ? 0.24 : 0.13), 0, 0.006],
    );
  if (!is("penguin", "barn-owl", "chicken")) {
    for (let i = -2; i <= 2; i++) {
      if (upright)
        leaf([-0.24, -0.24, 0], [-0.61, -1.27, i * 0.086], 0.087, 0.056);
      else
        leaf(
          [-0.34, 0, 0],
          [fly ? -1.24 : -0.88, fly ? -0.17 : 0.22, i * 0.118],
          0.084,
          0.094,
        );
    }
  }
}
