import { sculpt } from "./sculpt";
import { mammal } from "./mammals";
import { bird } from "./birds";
import { marine } from "./marine";
import { creature } from "./creatures";
import { volume } from "./volume";
import { Vector3 } from "three";

export function animal3D(animal: { id: string; group: string }, count: number) {
  const { id, group } = animal;
  if (id === "jellyfish") return volume(0, count);
  const model = sculpt();
  if (group === "鸟类" || ["chicken", "duck", "bat"].includes(id))
    bird(id, model);
  else if (group === "水生") marine(id, model);
  else if (group === "其他") creature(id, model);
  else mammal(id, model);
  const points = model.finish(count);
  // Present outstretched wings across the pane, rather than edge-on.
  const flight = [
    "bat",
    "dove",
    "eagle-head",
    "hummingbird",
    "dragonfly",
    "bee",
    "flying-beetle",
  ];
  const yaw = flight.includes(id)
    ? -1.36
    : ["crab", "frog", "spider-alt", "sea-turtle"].includes(id)
      ? -0.97
      : 0;
  const up = new Vector3(0, 1, 0);
  for (const p of points) {
    if (yaw) {
      const x = p[0],
        z = p[2];
      p[0] = Math.cos(yaw) * x + Math.sin(yaw) * z;
      p[2] = Math.cos(yaw) * z - Math.sin(yaw) * x;
      p[4]?.applyAxisAngle(up, yaw);
    }
  }
  return points;
}
