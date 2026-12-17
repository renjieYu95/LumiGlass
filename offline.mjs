// Inline Vite's entry and stylesheet for local file:// use.
import { readFileSync, writeFileSync } from "node:fs";
const read = (path) => readFileSync(path, "utf8");
const html = read("dist/index.html")
  .replace(
    /<script type="module" crossorigin src="(.*?)"><\/script>/,
    (_, src) =>
      '<script type="module">' +
      read("dist/" + src).replaceAll("</script", "<\\/script") +
      "</script>",
  )
  .replace(
    /<link rel="stylesheet" crossorigin href="(.*?)">/,
    (_, href) => "<style>" + read("dist/" + href) + "</style>",
  );
const licenses = ["three", "lucide"]
  .map((name) => name + "\n" + read("node_modules/" + name + "/LICENSE"))
  .join("\n");
writeFileSync("dist/LumiGlass.html", html + "\n<!--\n" + licenses + "\n-->");
