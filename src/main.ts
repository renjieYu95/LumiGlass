import { naiwa, poses } from "./naiwa";
import { animal3D } from "./fauna";
import { models, volume } from "./volume";
import animals from "./animals.json";
import { labels } from "./solids";
import { relief } from "./animals";
import "./style.css";
import {
  createIcons,
  CircleHelp,
  RotateCcw,
  Maximize,
  Orbit,
  Mouse,
  Scan,
  Layers,
  ImagePlus,
  Sun,
  Box,
  Diamond,
  ScanLine,
  Info,
  X,
} from "lucide";
import { setup } from "./scene";
import { generate, fromImage } from "./patterns";
createIcons({
  icons: {
    CircleHelp,
    RotateCcw,
    Maximize,
    Orbit,
    Mouse,
    Scan,
    Layers,
    ImagePlus,
    Sun,
    Box,
    Diamond,
    ScanLine,
    Info,
    X,
  },
});
const $ = (id: string) => document.getElementById(id)!;
const input = (id: string) => $(id) as HTMLInputElement;
const dialog = document.querySelector("dialog")!;
$("help").onclick = () => dialog.showModal();
$("close").onclick = () => dialog.close();
$("expand").onclick = () => document.body.classList.toggle("wide");
const canvas = $("view") as HTMLCanvasElement;
const scene = setup(canvas);
$("home").onclick = scene.reset;
const count = innerWidth < 700 ? 26000 : 46000;
const patterns = [generate("butterfly", count), generate("galaxy", count)];
const tiles = document.querySelectorAll<HTMLButtonElement>(
  "#classic .tiles button",
);
let inspect = false,
  token = 0;
const shape = $("shape") as HTMLSelectElement;
labels.forEach((name, i) => shape.add(new Option(name, String(i))));
let current = 0,
  spatial = false,
  modelIndex = 0;
let selectedAnimal = -1;
let animalDots: ReturnType<typeof animal3D> | undefined;
let spatialDots: ReturnType<typeof volume> | undefined;
const pose = $("pose") as HTMLSelectElement;
poses.forEach((name) => pose.add(new Option(name)));
let monochrome = false;
function finish(mono: boolean) {
  monochrome = mono;
  for (const [id, on] of [
    ["painted", !mono],
    ["mono", mono],
  ] as const) {
    $(id).classList.toggle("selected", on);
    $(id).setAttribute("aria-pressed", String(on));
  }
  $("restore").hidden = mono;
}
$("painted").onclick = () => {
  finish(false);
  frog();
};
$("mono").onclick = () => {
  finish(true);
  frog();
};
function frog() {
  selectedAnimal = -1;
  animalDots = undefined;
  if (current === 3) current = 0;
  modelIndex = -1;
  spatialDots = naiwa(pose.selectedIndex, count, monochrome);
  mode(true);
}
$("naiwa").onclick = frog;
pose.onchange = frog;
$("restore").onclick = () => {
  input("light").checked = true;
  input("strength").value = "80";
  input("angle").value = "30";
  input("wave").value = "490";
  inspect = false;
  update();
};
// Keep only a few recent full-size models. The source dots are immutable
// during fitting, so a shape change can safely reuse them.
const recentVolumes = new Map<number, ReturnType<typeof volume>>();
function getVolume(index: number) {
  const dots = recentVolumes.get(index) ?? volume(index, count);
  recentVolumes.delete(index);
  recentVolumes.set(index, dots);
  if (recentVolumes.size > 3) {
    const oldest = recentVolumes.keys().next().value!;
    recentVolumes.delete(oldest);
  }
  return dots;
}

function drawPreview(c: HTMLCanvasElement, i: number) {
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#70e7ff";
  for (const [x, y, z, w] of volume(i, 6500)) {
    ctx.globalAlpha = Math.min(1, w * 1.52);
    ctx.fillRect(
      90 + (x * 0.93 - z * 0.36) * 42,
      66 - (y * 0.93 - z * 0.34) * 42,
      1.45,
      1.45,
    );
  }
}

const previews: HTMLCanvasElement[] = [];
const choices = models.map((name, i) => {
  const b = document.createElement("button");
  const c = document.createElement("canvas");
  c.width = 180;
  c.height = 132;
  previews.push(c);
  b.append(c, name);
  b.onclick = () => {
    selectedAnimal = -1;
    animalDots = undefined;
    if (current === 3) current = 0;
    modelIndex = i;
    spatialDots = undefined;
    mode(true);
  };
  $("models").append(b);
  return b;
});
// Let the initial scene paint before generating hidden model previews.
let nextPreview = 0;
function preparePreview() {
  drawPreview(previews[nextPreview], nextPreview);
  nextPreview++;
  if (nextPreview < previews.length) queuePreview();
}
function queuePreview() {
  if (typeof requestIdleCallback === "function") {
    requestIdleCallback(preparePreview, { timeout: 120 });
  } else {
    setTimeout(preparePreview, 16);
  }
}
if (previews.length) requestAnimationFrame(() => requestAnimationFrame(queuePreview));

function mode(use3D: boolean) {
  spatial = use3D;
  token++;
  $("error").textContent = "";
  $("classic").hidden = spatial;
  $("volume").hidden = !spatial;
  function pressed(b: HTMLElement, active: boolean) {
    b.classList.toggle("selected", active);
    b.setAttribute("aria-pressed", String(active));
  }
  pressed($("flat"), !spatial);
  pressed($("spatial"), spatial);
  const isFrog = selectedAnimal < 0 && modelIndex === -1;
  pressed($("naiwa"), isFrog);
  $("frogTools").hidden = !isFrog;
  choices.forEach((b, i) => pressed(b, selectedAnimal < 0 && i === modelIndex));
  tiles.forEach((b, i) => pressed(b, i === current));
  items.forEach((b, i) => pressed(b, selectedAnimal === i));
  const active = selectedAnimal >= 0;
  pressed($("animals"), active);
  $("animals").querySelector("span")!.textContent = active
    ? animals[selectedAnimal].name
    : "动物图鉴";
  $("animals").querySelector("small")!.textContent = active
    ? "更换动物　›"
    : "56 种　›";
  scene.rotate(spatial && input("turn").checked);
  display();
}
$("flat").onclick = () => mode(false);
$("spatial").onclick = () => mode(true);
input("turn").onchange = () => scene.rotate(spatial && input("turn").checked);
$("round").onclick = () => {
  shape.selectedIndex = labels.indexOf("球体");
  display();
};
function display() {
  $("round").hidden = shape.selectedIndex !== 0;
  const dots =
    spatial && selectedAnimal >= 0
      ? (animalDots ??= animal3D(animals[selectedAnimal], count))
      : spatial
        ? (spatialDots ??= getVolume(modelIndex))
        : patterns[current];
  scene.pattern(
    dots,
    shape.selectedIndex,
    spatial && selectedAnimal < 0 && modelIndex === -1 ? 0.86 : 1,
  );
  update();
}
shape.onchange = display;
const library = $("library") as HTMLDialogElement;
$("animals").onclick = () => library.showModal();
$("dismiss").onclick = () => library.close();
const names: Record<string, string> = {
  lorc: "Lorc",
  delapouite: "Delapouite",
  skoll: "Skoll",
  "caro-asercion": "Caro Asercion",
  sparker: "Sparker",
  cathelineau: "Cathelineau",
  "carl-olsen": "Carl Olsen",
};
const items = animals.map((animal, i) => {
  const b = document.createElement("button");
  b.title = animal.name + " · " + names[animal.src.split("/")[0]];
  b.setAttribute("aria-label", animal.name);
  b.innerHTML =
    '<svg viewBox="0 0 512 512" fill="currentColor" aria-hidden="true"><path d="' +
    animal.path +
    '"/></svg>' +
    animal.name;
  b.onclick = () => {
    patterns[3] = relief(animal.path, count);
    if (modelIndex < 0) {
      modelIndex = 0;
      spatialDots = undefined;
    }
    selectedAnimal = i;
    animalDots = undefined;
    select(3);
    library.close();
  };
  $("species").append(b);
  return b;
});
for (const group of ["全部", ...new Set(animals.map((a) => a.group))]) {
  const b = document.createElement("button");
  b.textContent = group;
  b.onclick = () => {
    for (const child of $("categories").children)
      child.classList.toggle("selected", child === b);
    items.forEach(
      (item, i) =>
        (item.hidden = group !== "全部" && animals[i].group !== group),
    );
    $("species").scrollTop = 0;
  };
  $("categories").append(b);
  if (group === "全部") b.click();
}
function select(index: number) {
  current = index;
  if (index !== 3) {
    selectedAnimal = -1;
    animalDots = undefined;
  }
  mode(spatial);
}
patterns.forEach((dots, i) => {
  const c = tiles[i].querySelector("canvas")!;
  c.width = 180;
  c.height = 132;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = i ? "#b7bdfd" : "#5ce4ff";
  dots.forEach(([x, y, , w]) => {
    ctx.globalAlpha = Math.min(1, w * 0.65);
    ctx.fillRect(90 + x * 46, 66 - y * 46, 1, 1);
  });
  tiles[i].onclick = () => select(i);
});
tiles[2].onclick = () => input("file").click();
input("file").onchange = async () => {
  const f = input("file").files?.[0];
  if (!f) return;
  const request = ++token;
  input("file").value = "";
  try {
    const dots = await fromImage(f, count);
    if (request === token) {
      patterns[2] = dots;
      select(2);
    }
  } catch (e) {
    if (request === token)
      $("error").textContent = e instanceof Error ? e.message : "图片读取失败";
  }
};
function update() {
  const on = input("light").checked,
    show = input("rays").checked;
  const [strength, a, nm] = ["strength", "angle", "wave"].map((id) => {
    const el = input(id);
    el.previousElementSibling!.textContent = el.value + el.dataset.unit;
    el.style.setProperty(
      "--pct",
      ((+el.value - Number(el.min)) /
        (Number(el.max || 100) - Number(el.min))) *
        100 +
        "%",
    );
    return +el.value;
  });
  scene.update(on, strength, a, nm, inspect, show);
  const response = on
    ? strength *
      Math.exp(
        -1.9 * (((a - 30) * Math.PI) / 180) ** 2 -
          0.55 * ((nm - 490) / 93) ** 2,
      )
    : 0;
  $("badge").classList.toggle("off", !inspect && response < 3);
  $("badge").lastElementChild!.textContent = inspect
    ? "结构检查"
    : response < 3
      ? "未激活"
      : response < 25
        ? "弱响应"
        : "已激活";
  $("note").textContent =
    show && on && strength ? "入射方向示意 · 非实际光路" : "";
  for (const id of ["normal", "inspect"]) {
    const active = inspect === (id === "inspect");
    $(id).classList.toggle("selected", active);
    $(id).setAttribute("aria-pressed", String(active));
  }
}
document
  .querySelectorAll<HTMLInputElement>("aside input:not([type=file])")
  .forEach((el) => (el.oninput = update));
$("normal").onclick = () => {
  inspect = false;
  update();
};
$("inspect").onclick = () => {
  inspect = true;
  update();
};
$("reset").onclick = () => {
  document.querySelectorAll("input").forEach((el) => {
    el.value = el.defaultValue;
    el.checked = el.defaultChecked;
  });
  inspect = false;
  shape.selectedIndex = 0;
  items.forEach((b) => b.classList.remove("selected"));
  $("categories").querySelector("button")!.click();
  finish(false);
  pose.selectedIndex = 0;
  modelIndex = 0;
  spatialDots = undefined;
  spatial = false;
  select(0);
  scene.reset();
  update();
};

if (new URLSearchParams(location.search).get("model") === "naiwa") {
  shape.selectedIndex = labels.indexOf("球体");
  finish(new URLSearchParams(location.search).get("style") === "mono");
  frog();
} else mode(false);
