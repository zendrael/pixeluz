import { rasterizeTiles } from "../domain/tiles";
import type { BlendMode, ImageBuffer, Layer, Rgba, SpriteDocument } from "../domain/types";
import { createImage } from "../domain/image-buffer";
import { blendRgb } from "./blend";

export interface CompositeOptions {
  references?: boolean;
  /** When set, only this layer contributes (still respects visibility / reference rules). */
  layerId?: string;
  /** When set, only these layers contribute (still respects visibility / reference rules). */
  layerIds?: readonly string[];
}

function blendPixel(
  dst: Uint8ClampedArray,
  dstIndex: number,
  sr: number,
  sg: number,
  sb: number,
  sa: number,
  opacity: number,
  mode: BlendMode,
): void {
  const srcA = (sa / 255) * (opacity / 255);
  if (srcA <= 0) return;
  const dr = dst[dstIndex] ?? 0;
  const dg = dst[dstIndex + 1] ?? 0;
  const db = dst[dstIndex + 2] ?? 0;
  const da = dst[dstIndex + 3] ?? 0;
  let mr = sr;
  let mg = sg;
  let mb = sb;
  if (mode !== "normal") [mr, mg, mb] = blendRgb(mode, sr, sg, sb, dr, dg, db);
  const dstA = da / 255;
  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0.0001) {
    dst[dstIndex] = 0;
    dst[dstIndex + 1] = 0;
    dst[dstIndex + 2] = 0;
    dst[dstIndex + 3] = 0;
    return;
  }
  const inv = (1 - srcA) * dstA;
  dst[dstIndex] = Math.round((mr * srcA + dr * inv) / outA);
  dst[dstIndex + 1] = Math.round((mg * srcA + dg * inv) / outA);
  dst[dstIndex + 2] = Math.round((mb * srcA + db * inv) / outA);
  dst[dstIndex + 3] = Math.round(outA * 255);
}

/** Half-open pixel rectangle: x0 ≤ x < x1, y0 ≤ y < y1. */
export type Region = { x0: number; y0: number; x1: number; y1: number };

function blit(dst: ImageBuffer, src: ImageBuffer, ox: number, oy: number, opacity: number, mode: BlendMode, region: Region): void {
  const yStart = Math.max(0, region.y0 - oy);
  const yEnd = Math.min(src.height, region.y1 - oy);
  const xStart = Math.max(0, region.x0 - ox);
  const xEnd = Math.min(src.width, region.x1 - ox);
  const source = src.data;
  for (let y = yStart; y < yEnd; y++) {
    const rowSrc = y * src.width;
    const rowDst = (y + oy) * dst.width + ox;
    for (let x = xStart; x < xEnd; x++) {
      const srcIndex = (rowSrc + x) * 4;
      const alpha = source[srcIndex + 3] ?? 0;
      if (alpha === 0) continue;
      blendPixel(dst.data, (rowDst + x) * 4, source[srcIndex] ?? 0, source[srcIndex + 1] ?? 0, source[srcIndex + 2] ?? 0, alpha, opacity, mode);
    }
  }
}

export function compositeFrame(doc: SpriteDocument, frameId: string, options: CompositeOptions = {}): ImageBuffer {
  const out = createImage(doc.width, doc.height);
  compositeInto(out, doc, frameId, options, { x0: 0, y0: 0, x1: doc.width, y1: doc.height });
  return out;
}

/** Recomposites `region` of `out` in place; pixels outside it are left untouched. */
export function compositeRegion(out: ImageBuffer, doc: SpriteDocument, frameId: string, options: CompositeOptions, region: Region): void {
  const clipped = {
    x0: Math.max(0, region.x0),
    y0: Math.max(0, region.y0),
    x1: Math.min(out.width, region.x1),
    y1: Math.min(out.height, region.y1),
  };
  if (clipped.x0 >= clipped.x1 || clipped.y0 >= clipped.y1) return;
  for (let y = clipped.y0; y < clipped.y1; y++) out.data.fill(0, (y * out.width + clipped.x0) * 4, (y * out.width + clipped.x1) * 4);
  compositeInto(out, doc, frameId, options, clipped);
}

function compositeInto(out: ImageBuffer, doc: SpriteDocument, frameId: string, options: CompositeOptions, region: Region): void {
  const cels = new Map<string, SpriteDocument["cels"][number]>();
  for (const cel of doc.cels) if (cel.frameId === frameId && !cels.has(cel.layerId)) cels.set(cel.layerId, cel);
  const layers = new Map<string, Layer>();
  for (const layer of doc.layers) layers.set(layer.id, layer);
  for (const layer of doc.layers) {
    if (options.layerId && layer.id !== options.layerId) continue;
    if (options.layerIds && !options.layerIds.includes(layer.id)) continue;
    const cel = cels.get(layer.id);
    if (!cel || cel.opacity <= 0) continue;
    if (!layerContributes(layers, layer, options.references === true)) continue;
    const opacity = Math.round((stackOpacity(layers, layer) * cel.opacity) / 255);
    if (layer.kind === "tilemap") {
      const tileset = doc.tilesets.find((item) => item.id === layer.tilesetId);
      if (!tileset || !cel.tiles) continue;
      blit(out, rasterizeTiles(doc, tileset, cel.tiles), cel.x, cel.y, opacity, layer.blendMode, region);
      continue;
    }
    blit(out, cel.image, cel.x, cel.y, opacity, layer.blendMode, region);
  }
}

function layerContributes(layers: ReadonlyMap<string, Layer>, layer: Layer, references: boolean): boolean {
  if (layer.kind === "group") return false;
  if (layer.kind === "tilemap" && !layer.tilesetId) return false;
  if (layer.kind === "reference" && !references) return false;
  let current: Layer | undefined = layer;
  for (let depth = 0; current; depth++) {
    if (depth > layers.size || !current.visible || current.opacity <= 0) return false;
    current = current.parentId ? layers.get(current.parentId) : undefined;
  }
  return true;
}

function stackOpacity(layers: ReadonlyMap<string, Layer>, layer: Layer): number {
  let value = 255;
  let current: Layer | undefined = layer;
  for (let depth = 0; current && depth <= layers.size; depth++) {
    value = Math.round((value * current.opacity) / 255);
    current = current.parentId ? layers.get(current.parentId) : undefined;
  }
  return value;
}

export type OnionLayer = { image: ImageBuffer; alpha: number; tint: Rgba };

/** Editor view: onion ghosts under the current frame. Export stays `compositeFrame`. */
export function compositeOnionView(current: ImageBuffer, onions: readonly OnionLayer[]): ImageBuffer {
  const out = createImage(current.width, current.height);
  for (const onion of onions) {
    blitOnion(out, tintOnionImage(onion.image, onion.tint), onion.alpha);
  }
  blitOnion(out, current, 1);
  return out;
}

export function tintOnionImage(image: ImageBuffer, tint: Rgba): ImageBuffer {
  const data = new Uint8ClampedArray(image.data);
  const mix = 0.2;
  for (let index = 0; index < data.length; index += 4) {
    const alpha = data[index + 3] ?? 0;
    if (alpha === 0) continue;
    data[index] = Math.round((data[index] ?? 0) * (1 - mix) + tint.r * mix);
    data[index + 1] = Math.round((data[index + 1] ?? 0) * (1 - mix) + tint.g * mix);
    data[index + 2] = Math.round((data[index + 2] ?? 0) * (1 - mix) + tint.b * mix);
  }
  return { width: image.width, height: image.height, data };
}

function blitOnion(dst: ImageBuffer, src: ImageBuffer, alpha: number): void {
  if (src.width !== dst.width || src.height !== dst.height) return;
  const cover = Math.max(0, Math.min(1, alpha));
  for (let index = 0; index < dst.data.length; index += 4) {
    const srcA = ((src.data[index + 3] ?? 0) / 255) * cover;
    if (srcA <= 0) continue;
    const dstA = (dst.data[index + 3] ?? 0) / 255;
    const outA = srcA + dstA * (1 - srcA);
    if (outA <= 0) continue;
    const inv = (1 - srcA) * dstA;
    dst.data[index] = Math.round(((src.data[index] ?? 0) * srcA + (dst.data[index] ?? 0) * inv) / outA);
    dst.data[index + 1] = Math.round(((src.data[index + 1] ?? 0) * srcA + (dst.data[index + 1] ?? 0) * inv) / outA);
    dst.data[index + 2] = Math.round(((src.data[index + 2] ?? 0) * srcA + (dst.data[index + 2] ?? 0) * inv) / outA);
    dst.data[index + 3] = Math.round(outA * 255);
  }
}

export function readPixel(image: ImageBuffer, x: number, y: number): Rgba | null {
  if (x < 0 || y < 0 || x >= image.width || y >= image.height) return null;
  const index = (y * image.width + x) * 4;
  return {
    r: image.data[index] ?? 0,
    g: image.data[index + 1] ?? 0,
    b: image.data[index + 2] ?? 0,
    a: image.data[index + 3] ?? 0,
  };
}
