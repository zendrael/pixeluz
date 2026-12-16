import { createImage, setPixel } from "../domain/image-buffer";
import type { ImageBuffer, Rgba } from "../domain/types";
import { textDots } from "../domain/bitmap-font";

export type TextFont = { kind: "bitmap" } | { kind: "truetype"; family: string };

export interface TextRasterOptions {
  text: string;
  font: TextFont;
  size: number;
  color: Rgba;
  antialias: boolean;
}

const ALPHA_CUTOFF = 128;

export function rasterizeText(options: TextRasterOptions): ImageBuffer {
  if (options.font.kind === "bitmap") return rasterizeBitmap(options);
  return rasterizeTrueType(options);
}

function rasterizeBitmap(options: TextRasterOptions): ImageBuffer {
  const scale = Math.max(1, Math.min(8, Math.round(options.size)));
  const dots = textDots(options.text);
  let maxX = 0;
  let maxY = 0;
  for (const [x, y] of dots) {
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  const image = createImage(Math.max(1, (maxX + 1) * scale), Math.max(1, (maxY + 1) * scale));
  for (const [x, y] of dots) {
    for (let dy = 0; dy < scale; dy += 1) {
      for (let dx = 0; dx < scale; dx += 1) {
        setPixel(image, x * scale + dx, y * scale + dy, options.color);
      }
    }
  }
  return image;
}

function rasterizeTrueType(options: TextRasterOptions): ImageBuffer {
  const size = Math.max(5, Math.min(64, Math.round(options.size)));
  const lines = options.text.split("\n");
  const family = options.font.kind === "truetype" ? options.font.family : "sans-serif";
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return createImage(1, 1);
  context.font = `${size}px ${family}`;
  context.textBaseline = "top";
  let width = 1;
  for (const line of lines) {
    width = Math.max(width, Math.ceil(context.measureText(line).width) || 1);
  }
  const lineHeight = Math.ceil(size * 1.25);
  const height = Math.max(1, lineHeight * lines.length);
  canvas.width = width;
  canvas.height = height;
  const draw = canvas.getContext("2d");
  if (!draw) return createImage(1, 1);
  draw.font = `${size}px ${family}`;
  draw.textBaseline = "top";
  draw.fillStyle = "#ffffff";
  lines.forEach((line, index) => {
    draw.fillText(line, 0, index * lineHeight);
  });
  const pixels = draw.getImageData(0, 0, width, height).data;
  const image = createImage(width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const alpha = pixels[(y * width + x) * 4 + 3] ?? 0;
      if (alpha === 0) continue;
      if (options.antialias) {
        setPixel(image, x, y, { ...options.color, a: Math.round((options.color.a * alpha) / 255) });
      } else if (alpha >= ALPHA_CUTOFF) {
        setPixel(image, x, y, { ...options.color, a: 255 });
      }
    }
  }
  return image;
}
