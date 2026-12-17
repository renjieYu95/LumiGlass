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
if (!canvas.getContext("webgl2", { antialias: true })) {
  $("note").textContent = "需要 WebGL 2，请启用硬件加速或更换浏览器";
  throw Error("WebGL 2 unavailable");
}
const scene = setup(canvas);
$("home").onclick = scene.reset;
const count = innerWidth < 700 ? 26000 : 46000;
const patterns = [generate("butterfly", count), generate("galaxy", count)];
const tiles = document.querySelectorAll<HTMLButtonElement>(".tiles button");
let inspect = false,
  token = 0;
function select(index: number) {
  token++;
  tiles.forEach((b, i) => {
    b.classList.toggle("selected", i === index);
    b.setAttribute("aria-pressed", String(i === index));
  });
  $("error").textContent = "";
  scene.pattern(patterns[index]);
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
  select(0);
  scene.reset();
  update();
};
select(0);
update();
