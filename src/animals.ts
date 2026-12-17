import type { Dot } from "./patterns";
// A two-pass distance transform gives thin features less depth than broad areas.
export function relief(path: string, count: number): Dot[] {
  const c = document.createElement("canvas"),
    N = 320;
  c.width = c.height = N;
  const ctx = c.getContext("2d")!;
  ctx.scale(N / 512, N / 512);
  ctx.fill(new Path2D(path));
  const rgba = ctx.getImageData(0, 0, N, N).data;
  const dist = new Float32Array(N * N);
  const inside: number[] = [],
    border: number[] = [];
  let left = N,
    right = 0,
    top = N,
    bottom = 0;
  for (let i = N; i < dist.length - N; i++)
    if (rgba[4 * i + 3] > 120) {
      const x = i % N,
        y = Math.floor(i / N);
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      inside.push(i);
      dist[i] = 1 + Math.min(dist[i - 1], dist[i - N]);
    }
  for (let i = dist.length - N - 1; i >= N; i--)
    if (dist[i]) {
      dist[i] = Math.min(dist[i], 1 + Math.min(dist[i + 1], dist[i + N]));
      if (dist[i] <= 2) border.push(i);
    }
  const s = Math.min(3.14 / (right - left + 1), 2.41 / (bottom - top + 1));
  let seed = 734;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  return Array.from({ length: count }, () => {
    const edge = rand() < 0.29,
      pool = edge ? border : inside;
    const i = pool[Math.floor(rand() * pool.length)];
    const x = ((i % N) - (left + right) / 2 + rand() - 0.5) * s,
      y = ((top + bottom) / 2 - Math.floor(i / N) + rand() - 0.5) * s;
    const h = 0.34 * Math.sqrt(1 - Math.exp(-dist[i] / 29));
    const z =
      h * (rand() < 0.72 ? 1 : -1) * (0.65 + 0.35 * rand()) +
      0.04 * Math.cos(3 * x + y);
    return [x, y, z, (edge ? 0.75 : 0.32) * (0.44 + rand() ** 2)];
  });
}
