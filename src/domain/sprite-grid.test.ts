import { describe, expect, it } from "vitest";
import { createSprite } from "./factory";
import { setPixel } from "./image-buffer";
import { celCellState, celGridModel, findCel } from "./sprite";

describe("celGridModel", () => {
  it("lists content layers top-first and all frames", () => {
    const doc = createSprite(2, 2);
    doc.layers.push({
      id: "layer-b",
      name: "B",
      kind: "image",
      visible: true,
      locked: false,
      opacity: 255,
      blendMode: "normal",
      parentId: null,
    });
    doc.frames.push({ id: "frame-2", durationMs: 100 });
    const grid = celGridModel(doc);
    expect(grid.layerIds[0]).toBe("layer-b");
    expect(grid.layerIds.at(-1)).toBe(doc.layers[0]?.id);
    expect(grid.frameIds).toHaveLength(2);
  });
});

describe("celCellState", () => {
  it("marks missing or blank cels empty and linked cels linked", () => {
    const doc = createSprite(2, 2);
    const frameId = doc.frames[0]!.id;
    const layerId = doc.layers[0]!.id;
    expect(celCellState(doc, "missing", frameId)).toEqual({ empty: true, linked: false });
    const cel = findCel(doc, layerId, frameId)!;
    expect(celCellState(doc, layerId, frameId)).toEqual({ empty: true, linked: false });
    setPixel(cel.image, 0, 0, { r: 10, g: 20, b: 30, a: 255 });
    expect(celCellState(doc, layerId, frameId)).toEqual({ empty: false, linked: false });
    cel.linkId = "link-1";
    expect(celCellState(doc, layerId, frameId)).toEqual({ empty: false, linked: true });
  });
});
