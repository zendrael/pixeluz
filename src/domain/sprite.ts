import { createImage } from "./image-buffer";
import type { Cel, Layer, SpriteDocument } from "./types";

export function findCel(doc: SpriteDocument, layerId: string, frameId: string): Cel | undefined {
  return doc.cels.find((cel) => cel.layerId === layerId && cel.frameId === frameId);
}

export function imageLayers(doc: SpriteDocument): Layer[] {
  return doc.layers.filter((layer) => layer.kind === "image");
}

export function contentLayers(doc: SpriteDocument): Layer[] {
  return doc.layers.filter((layer) => layer.kind !== "group");
}

/** Top layer first (same order as the layers panel). */
export function celGridModel(doc: SpriteDocument): { layerIds: string[]; frameIds: string[] } {
  return {
    layerIds: [...contentLayers(doc)].reverse().map((layer) => layer.id),
    frameIds: doc.frames.map((frame) => frame.id),
  };
}

/** Tag spans for the timeline bar row (frame indices clamped). */
export function tagBarModel(doc: SpriteDocument): Array<{ id: string; name: string; from: number; to: number; colorIndex: number }> {
  const last = Math.max(0, doc.frames.length - 1);
  return doc.tags.map((tag, index) => {
    const from = Math.max(0, Math.min(last, Math.min(tag.from, tag.to)));
    const to = Math.max(0, Math.min(last, Math.max(tag.from, tag.to)));
    return { id: tag.id, name: tag.name, from, to, colorIndex: index % 6 };
  });
}

/** Empty / linked flags for one timeline cell. */
export function celCellState(doc: SpriteDocument, layerId: string, frameId: string): { empty: boolean; linked: boolean } {
  const cel = findCel(doc, layerId, frameId);
  if (!cel) return { empty: true, linked: false };
  const linked = Boolean(cel.linkId);
  if (cel.tiles) {
    const empty = !cel.tiles.some((index) => index > 0);
    return { empty, linked };
  }
  for (let index = 3; index < cel.image.data.length; index += 4) {
    if ((cel.image.data[index] ?? 0) > 0) return { empty: false, linked };
  }
  return { empty: true, linked };
}

export function paintableLayers(doc: SpriteDocument): Layer[] {
  return doc.layers.filter((layer) => layer.kind === "image" || layer.kind === "reference");
}

export function isPaintable(doc: SpriteDocument, layerId: string): boolean {
  const layer = findLayer(doc, layerId);
  if (!layer || layer.locked || (layer.kind !== "image" && layer.kind !== "reference")) return false;
  let current: Layer | undefined = layer;
  const seen = new Set<string>();
  while (current) {
    if (seen.has(current.id) || !current.visible) return false;
    seen.add(current.id);
    current = current.parentId ? findLayer(doc, current.parentId) : undefined;
  }
  return true;
}

export function createCel(layerId: string, frameId: string, width: number, height: number): Cel {
  return {
    layerId,
    frameId,
    image: createImage(width, height),
    x: 0,
    y: 0,
    opacity: 255,
  };
}

export function findLayer(doc: SpriteDocument, layerId: string): Layer | undefined {
  return doc.layers.find((layer) => layer.id === layerId);
}

/** Layer id plus every descendant, walking `parentId`. */
export function layerAndDescendantIds(doc: SpriteDocument, layerId: string): string[] {
  const ids = [layerId];
  const visit = (parentId: string): void => {
    for (const layer of doc.layers) {
      if (layer.parentId !== parentId) continue;
      ids.push(layer.id);
      visit(layer.id);
    }
  };
  visit(layerId);
  return ids;
}
