import { describe, expect, it } from "vitest";
import { createSprite } from "../domain/factory";
import { getPixel, setPixel } from "../domain/image-buffer";
import { findCel } from "../domain/sprite";
import { EditorSession } from "./session";

describe("frame range selection", () => {
  it("applies duration to every selected frame and undoes in one step", () => {
    const doc = createSprite(2, 2, "range");
    doc.frames.push({ id: "f2", durationMs: 100 }, { id: "f3", durationMs: 100 });
    const session = new EditorSession(doc);
    session.selectFrameIndex(0);
    session.selectFrameIndex(2, { extend: true });
    expect(session.frameSelectionBounds()).toEqual({ from: 0, to: 2 });
    session.setFrameDuration(200);
    expect(doc.frames.map((frame) => frame.durationMs)).toEqual([200, 200, 200]);
    session.undo();
    expect(doc.frames.map((frame) => frame.durationMs)).toEqual([100, 100, 100]);
  });

  it("creates a tag from the selected frame range", () => {
    const doc = createSprite(2, 2, "tag-range");
    doc.frames.push({ id: "f2", durationMs: 100 }, { id: "f3", durationMs: 100 });
    const session = new EditorSession(doc);
    session.selectFrameIndex(1);
    session.selectFrameIndex(2, { extend: true });
    session.addTag();
    expect(session.doc.tags[0]).toMatchObject({ from: 1, to: 2 });
  });
});

describe("add frame", () => {
  it("adds a blank frame when empty is true and copies pixels when empty is false", () => {
    const doc = createSprite(2, 2, "frames");
    const session = new EditorSession(doc);
    const cel = findCel(doc, doc.layers[0]!.id, doc.frames[0]!.id)!;
    setPixel(cel.image, 0, 0, { r: 0, g: 0, b: 0, a: 255 });

    session.addFrame(true);
    expect(doc.frames).toHaveLength(2);
    expect(getPixel(findCel(doc, doc.layers[0]!.id, doc.frames[1]!.id)!.image, 0, 0)).toEqual({
      r: 0,
      g: 0,
      b: 0,
      a: 0,
    });

    session.setActiveFrame(0);
    session.addFrame(false);
    expect(doc.frames).toHaveLength(3);
    expect(getPixel(findCel(doc, doc.layers[0]!.id, doc.frames[1]!.id)!.image, 0, 0)).toEqual({
      r: 0,
      g: 0,
      b: 0,
      a: 255,
    });
  });
});
