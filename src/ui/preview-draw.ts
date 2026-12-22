import type { PalettePreset } from "../domain/palettes";
import type { ImageBuffer, SpriteDocument } from "../domain/types";
import { compositeFrame } from "../render/composite";
import { text } from "./i18n";

export function previewPixels(spriteWidth: number, spriteHeight: number, boxWidth: number, boxHeight: number): { width: number; height: number } {
  if (boxWidth < 2 || boxHeight < 2 || spriteWidth < 1 || spriteHeight < 1) {
    return { width: spriteWidth, height: spriteHeight };
  }
  const fit = Math.min(boxWidth / spriteWidth, boxHeight / spriteHeight);
  const scale = fit >= 1 ? Math.max(1, Math.floor(fit)) : fit;
  return {
    width: Math.max(1, Math.round(spriteWidth * scale)),
    height: Math.max(1, Math.round(spriteHeight * scale)),
  };
}

export function drawPreview(canvas: HTMLCanvasElement, image: ImageBuffer, overlay: ImageBuffer | null): void {
  if (canvas.width !== image.width || canvas.height !== image.height) {
    canvas.width = image.width;
    canvas.height = image.height;
  }
  const context = canvas.getContext("2d");
  if (!context) return;
  const pixels = overlay ? blendOver(image, overlay) : image.data;
  context.putImageData(
    new ImageData(new Uint8ClampedArray(overChecker(canvas, pixels, image.width, image.height)), image.width, image.height),
    0,
    0,
  );
  const frame = canvas.parentElement;
  if (!frame || frame.clientWidth < 2 || frame.clientHeight < 2) return;
  const box = previewPixels(image.width, image.height, frame.clientWidth, frame.clientHeight);
  canvas.style.width = `${box.width}px`;
  canvas.style.height = `${box.height}px`;
}

function overChecker(
  canvas: HTMLCanvasElement,
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
): Uint8ClampedArray {
  const style = getComputedStyle(canvas);
  const a = parseHex(style.getPropertyValue("--pixeluz-checker-a").trim() || "#c8c8c8");
  const b = parseHex(style.getPropertyValue("--pixeluz-checker-b").trim() || "#ffffff");
  const out = new Uint8ClampedArray(pixels.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = (y * width + x) * 4;
      const checker = (x + y) % 2 === 0 ? a : b;
      const alpha = (pixels[index + 3] ?? 0) / 255;
      out[index] = Math.round((pixels[index] ?? 0) * alpha + checker.r * (1 - alpha));
      out[index + 1] = Math.round((pixels[index + 1] ?? 0) * alpha + checker.g * (1 - alpha));
      out[index + 2] = Math.round((pixels[index + 2] ?? 0) * alpha + checker.b * (1 - alpha));
      out[index + 3] = 255;
    }
  }
  return out;
}

function parseHex(value: string): { r: number; g: number; b: number } {
  const hex = value.startsWith("#") ? value.slice(1) : "";
  if (hex.length !== 6) return { r: 200, g: 200, b: 200 };
  return {
    r: Number.parseInt(hex.slice(0, 2), 16),
    g: Number.parseInt(hex.slice(2, 4), 16),
    b: Number.parseInt(hex.slice(4, 6), 16),
  };
}

function blendOver(base: ImageBuffer, overlay: ImageBuffer): Uint8ClampedArray {
  const pixels = base.data.slice();
  if (overlay.width !== base.width || overlay.height !== base.height) return pixels;
  for (let index = 0; index < pixels.length; index += 4) {
    const alpha = overlay.data[index + 3] ?? 0;
    if (alpha === 0) continue;
    const cover = alpha / 255;
    const keep = 1 - cover;
    pixels[index] = Math.round((overlay.data[index] ?? 0) * cover + (pixels[index] ?? 0) * keep);
    pixels[index + 1] = Math.round((overlay.data[index + 1] ?? 0) * cover + (pixels[index + 1] ?? 0) * keep);
    pixels[index + 2] = Math.round((overlay.data[index + 2] ?? 0) * cover + (pixels[index + 2] ?? 0) * keep);
    pixels[index + 3] = Math.min(255, Math.round(alpha + (pixels[index + 3] ?? 0) * keep));
  }
  return pixels;
}

export function drawThumb(canvas: HTMLCanvasElement, doc: SpriteDocument, frameId: string, layerId?: string): void {
  const image = compositeFrame(doc, frameId, {
    references: true,
    ...(layerId ? { layerId } : {}),
  });
  if (canvas.width !== image.width || canvas.height !== image.height) {
    canvas.width = image.width;
    canvas.height = image.height;
  }
  const context = canvas.getContext("2d");
  if (!context) return;
  context.putImageData(new ImageData(new Uint8ClampedArray(image.data), image.width, image.height), 0, 0);
}

export function paletteCredit(id: PalettePreset["id"] | ""): string {
  if (id === "db32") return text.creditDb32;
  if (id === "endesga32") return text.creditEndesga;
  if (id === "sweetie16") return text.creditSweetie;
  return "";
}
