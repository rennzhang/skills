import { randomUUID } from "node:crypto";
import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const usage = "node render.mjs --input poster.html --output poster.png [--width 375] [--scale 3]";

function positiveInteger(value, name) {
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 1) {
    throw new Error(`--${name} 需要正整数`);
  }
  return number;
}

function loadChromium() {
  const require = createRequire(import.meta.url);
  let entry;
  try {
    entry = require.resolve("playwright", {
      paths: [dirname(fileURLToPath(import.meta.url)), process.cwd()],
    });
  } catch (error) {
    if (error.code !== "MODULE_NOT_FOUND") throw error;
    throw new Error("找不到 playwright。请在已配好 Playwright 和 Chromium 的工作目录中运行。");
  }
  return require(entry).chromium;
}

async function render(input, width, scale) {
  const browser = await loadChromium().launch();
  try {
    // Start short so a single card doesn't inherit extra whitespace from the viewport.
    const page = await browser.newPage({
      viewport: { width, height: 1 },
      deviceScaleFactor: scale,
      javaScriptEnabled: false,
      offline: true,
    });
    const failures = new Set();
    const imageUrls = new Set();
    page.on("request", request => {
      if (request.resourceType() === "image") imageUrls.add(request.url());
    });
    page.on("requestfailed", request => failures.add(request.url()));
    const url = pathToFileURL(input).href;
    await page.goto(url);
    if (page.url() !== url) throw new Error("海报页面发生跳转，请使用静态 HTML");

    const layout = await page.evaluate(async urls => {
      await document.fonts.ready;
      const images = Array.from(document.images);
      const broken = images.filter(image => !image.naturalWidth).map(image => image.src);
      // A CSS background can load successfully but fail to decode.
      const inline = new Set(images.map(image => image.currentSrc));
      for (const url of urls) {
        if (inline.has(url)) continue;
        const image = new Image();
        image.src = url;
        await image.decode().catch(() => broken.push(url));
      }
      const clipped = Array.from(document.querySelectorAll("body, body *")).find(element => {
        if (!element.innerText?.trim() || !element.clientWidth) return false;
        const style = getComputedStyle(element);
        return (style.overflowX !== "visible" && element.scrollWidth > element.clientWidth + 1)
          || (style.overflowY !== "visible" && element.scrollHeight > element.clientHeight + 1);
      });
      return {
        width: document.documentElement.scrollWidth,
        empty: !document.body.innerText.trim() && !images.length && !document.querySelector("svg"),
        broken,
        clipped: clipped?.tagName,
      };
    }, [...imageUrls]);
    for (const image of layout.broken) failures.add(image);
    if (failures.size) throw new Error(`素材加载失败，请检查本地路径：${[...failures].join(", ")}`);
    if (layout.empty) throw new Error("海报缺少可见内容");
    if (layout.width > width) throw new Error(`内容宽度 ${layout.width}px 超出画布 ${width}px`);
    if (layout.clipped) throw new Error(`${layout.clipped} 中的文字可能被裁切，请检查尺寸和换行`);
    return await page.screenshot({ type: "png", fullPage: true, animations: "disabled" });
  } finally {
    await browser.close();
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      input: { type: "string" },
      output: { type: "string" },
      width: { type: "string", default: "375" },
      scale: { type: "string", default: "3" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help) return console.log(usage);
  if (!/\.html?$/i.test(values.input) || !/\.png$/i.test(values.output)) throw new Error(usage);
  const width = positiveInteger(values.width, "width");
  const scale = positiveInteger(values.scale, "scale");
  const output = resolve(values.output);
  const png = await render(resolve(values.input), width, scale);
  await mkdir(dirname(output), { recursive: true });
  const temporary = `${output}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, png, { flag: "wx" });
    await rename(temporary, output);
  } finally {
    await rm(temporary, { force: true });
  }
  console.log(output);
}

// A supervising process can disappear while Chromium is still rendering.
if (process.channel) {
  process.once("disconnect", () => process.kill(process.pid, "SIGTERM"));
  process.channel.unref();
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
