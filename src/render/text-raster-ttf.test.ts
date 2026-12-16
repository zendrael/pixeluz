import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const { build } = require("esbuild") as typeof import("esbuild");
const { chromium } = require("playwright-core") as typeof import("playwright-core");
const chrome =
  process.env.CHROME_PATH ??
  (process.platform === "darwin" ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" : undefined);

type Lit = { r: number; g: number; b: number; a: number };

async function rasterInChrome(antialias: boolean): Promise<Lit[]> {
  const bundled = await build({
    entryPoints: [new URL("./text-raster.ts", import.meta.url).pathname],
    bundle: true,
    write: false,
    format: "iife",
    globalName: "TextRaster",
  });
  const source = bundled.outputFiles[0]?.text;
  if (!source) throw new Error("bundle vazio");
  const browser = await chromium.launch(chrome ? { executablePath: chrome, headless: true } : { headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent("<!doctype html><html><body></body></html>");
    await page.addScriptTag({ content: source });
    return await page.evaluate((aa) => {
      const rasterizeText = (globalThis as unknown as { TextRaster: { rasterizeText: (options: unknown) => { width: number; height: number; data: Uint8ClampedArray } } }).TextRaster.rasterizeText;
      const image = rasterizeText({
        text: "A",
        font: { kind: "truetype", family: "sans-serif" },
        size: 16,
        color: { r: 0, g: 0, b: 255, a: 255 },
        antialias: aa,
      });
      const lit: Lit[] = [];
      for (let index = 0; index < image.data.length; index += 4) {
        const a = image.data[index + 3] ?? 0;
        if (a === 0) continue;
        lit.push({
          r: image.data[index] ?? 0,
          g: image.data[index + 1] ?? 0,
          b: image.data[index + 2] ?? 0,
          a,
        });
      }
      return lit;
    }, antialias);
  } finally {
    await browser.close();
  }
}

describe("raster TrueType", () => {
  it("sem anti-alias só deixa pixels opacos da cor pedida", async () => {
    const lit = await rasterInChrome(false);
    expect(lit.length).toBeGreaterThan(0);
    expect(lit.every((pixel) => pixel.a === 255 && pixel.r === 0 && pixel.g === 0 && pixel.b === 255)).toBe(true);
  });

  it("com anti-alias pode manter alfa parcial", async () => {
    const lit = await rasterInChrome(true);
    expect(lit.length).toBeGreaterThan(0);
    expect(lit.some((pixel) => pixel.a > 0 && pixel.a < 255)).toBe(true);
    expect(lit.every((pixel) => pixel.r === 0 && pixel.g === 0 && pixel.b === 255)).toBe(true);
  });
});
