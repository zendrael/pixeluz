import { describe, expect, it } from "vitest";
import { createSprite } from "../domain/factory";
import { createImage, getPixel, setPixel } from "../domain/image-buffer";
import { findCel } from "../domain/sprite";
import { EditorSession } from "./session";

describe("cel copy ops", () => {
  it("copies one layer cel to another frame and undoes", () => {
    const doc = createSprite(2, 2, "cel-ops");
    const frameA = doc.frames[0]!;
    doc.frames.push({ id: "frame-b", durationMs: 100 });
    const frameB = doc.frames[1]!;
    const bottomId = doc.layers[0]!.id;
    const topId = "top-cel";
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
    const topA = createImage(2, 2);
    setPixel(topA, 0, 0, { r: 10, g: 20, b: 30, a: 255 });
    doc.cels.push({ layerId: topId, frameId: frameA.id, image: topA, x: 0, y: 0, opacity: 255 });
    doc.cels.push({ layerId: topId, frameId: frameB.id, image: createImage(2, 2), x: 0, y: 0, opacity: 255 });
    doc.cels.push({ layerId: bottomId, frameId: frameB.id, image: createImage(2, 2), x: 0, y: 0, opacity: 255 });
    const bottomA = findCel(doc, bottomId, frameA.id)!;
    setPixel(bottomA.image, 1, 1, { r: 200, g: 0, b: 0, a: 255 });

    const session = new EditorSession(doc);
    session.activeLayerId = topId;
    session.activeFrameIndex = 0;
    session.armCelCopy();
    expect(session.celClipboard).toEqual({ layerId: topId, frameId: frameA.id });
    session.pasteCelClipboard(topId, frameB.id);
    expect(getPixel(findCel(doc, topId, frameB.id)!.image, 0, 0)).toEqual({ r: 10, g: 20, b: 30, a: 255 });
    expect(getPixel(findCel(doc, bottomId, frameA.id)!.image, 1, 1)).toEqual({ r: 200, g: 0, b: 0, a: 255 });
    expect(getPixel(findCel(doc, bottomId, frameB.id)!.image, 1, 1)?.a).toBe(0);
    session.undo();
    expect(getPixel(findCel(doc, topId, frameB.id)!.image, 0, 0)?.a).toBe(0);
    expect(session.celClipboard).toBeNull();
  });
});
