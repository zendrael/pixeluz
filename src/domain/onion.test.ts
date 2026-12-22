import { describe, expect, it } from "vitest";
import { createSprite } from "./factory";
import { createImage, setPixel } from "./image-buffer";
import { onionStepAlpha } from "./onion";
import { findCel } from "./sprite";
import { EditorSession } from "../app/session";
import { readPixel } from "../render/composite";

describe("onionStepAlpha", () => {
  it("keeps base at step 1 and halves at step 2", () => {
    expect(onionStepAlpha(0.28, 1)).toBeCloseTo(0.28);
    expect(onionStepAlpha(0.28, 2)).toBeCloseTo(0.14);
  });
});

describe("onion active layer", () => {
  it("ghosts only the active layer when onionCurrentLayerOnly is true", () => {
    const doc = createSprite(1, 1, "onion");
    const frameA = doc.frames[0]!;
    doc.frames.push({ id: "frame-b", durationMs: 100 });
    const frameB = doc.frames[1]!;
    const bottomId = doc.layers[0]!.id;
    const topId = "top-onion";
    doc.layers.push({
      id: topId,
      name: "Top",
      kind: "image",
      opacity: 255,
      blendMode: "normal",
      visible: true,
      locked: false,
      parentId: null,
    });
    const bottomA = findCel(doc, bottomId, frameA.id)!;
    setPixel(bottomA.image, 0, 0, { r: 255, g: 0, b: 0, a: 255 });
    const topA = createImage(1, 1);
    setPixel(topA, 0, 0, { r: 0, g: 255, b: 0, a: 255 });
    doc.cels.push({ layerId: topId, frameId: frameA.id, image: topA, x: 0, y: 0, opacity: 255 });
    const bottomB = createImage(1, 1);
    setPixel(bottomB, 0, 0, { r: 0, g: 0, b: 255, a: 255 });
    doc.cels.push({ layerId: bottomId, frameId: frameB.id, image: bottomB, x: 0, y: 0, opacity: 255 });
    const topB = createImage(1, 1);
    setPixel(topB, 0, 0, { r: 255, g: 255, b: 0, a: 255 });
    doc.cels.push({ layerId: topId, frameId: frameB.id, image: topB, x: 0, y: 0, opacity: 255 });

    const session = new EditorSession(doc);
    session.activeFrameIndex = 1;
    session.activeLayerId = bottomId;
    session.setOnion(1, 0);
    session.setOnionCurrentLayerOnly(true);
    expect(session.onionCurrentLayerOnly).toBe(true);
    const ghosts = session.onionLayers();
    expect(ghosts).toHaveLength(1);
    expect(readPixel(ghosts[0]!.image, 0, 0)).toEqual({ r: 255, g: 0, b: 0, a: 255 });

    session.setOnionCurrentLayerOnly(false);
    const full = session.onionLayers();
    expect(readPixel(full[0]!.image, 0, 0)).toEqual({ r: 0, g: 255, b: 0, a: 255 });
  });

  it("includes the previous drawing when the active frame is empty", () => {
    const doc = createSprite(1, 1, "onion-empty");
    const session = new EditorSession(doc);
    const cel = findCel(doc, doc.layers[0]!.id, doc.frames[0]!.id)!;
    setPixel(cel.image, 0, 0, { r: 0, g: 0, b: 0, a: 255 });
    session.addFrame(true);
    session.setOnion(1, 0);
    const ghosts = session.onionLayers();
    expect(ghosts).toHaveLength(1);
    expect(readPixel(ghosts[0]!.image, 0, 0)).toEqual({ r: 0, g: 0, b: 0, a: 255 });
  });

  it("shows the previous frame after a new empty layer is selected", () => {
    const doc = createSprite(1, 1, "onion-layer");
    const session = new EditorSession(doc);
    const cel = findCel(doc, doc.layers[0]!.id, doc.frames[0]!.id)!;
    setPixel(cel.image, 0, 0, { r: 0, g: 0, b: 0, a: 255 });
    session.addFrame(true);
    session.addLayer("image");
    session.setOnion(1, 0);
    const ghosts = session.onionLayers();
    expect(ghosts).toHaveLength(1);
    expect(readPixel(ghosts[0]!.image, 0, 0)).toEqual({ r: 0, g: 0, b: 0, a: 255 });
  });

  it("shows child pixels when the active group uses current-layer onion", () => {
    const doc = createSprite(1, 1, "onion-group");
    const session = new EditorSession(doc);
    const childId = doc.layers[0]!.id;
    session.addLayer("group");
    const group = doc.layers.find((layer) => layer.kind === "group")!;
    const child = doc.layers.find((layer) => layer.id === childId)!;
    child.parentId = group.id;
    const cel = findCel(doc, childId, doc.frames[0]!.id)!;
    setPixel(cel.image, 0, 0, { r: 12, g: 34, b: 56, a: 255 });
    session.addFrame(true);
    session.setActiveLayer(group.id);
    session.setOnionCurrentLayerOnly(true);
    session.setOnion(1, 0);
    const ghosts = session.onionLayers();
    expect(ghosts).toHaveLength(1);
    expect(readPixel(ghosts[0]!.image, 0, 0)).toEqual({ r: 12, g: 34, b: 56, a: 255 });
  });
});
