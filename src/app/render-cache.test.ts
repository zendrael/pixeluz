import { describe, expect, it } from "vitest";
import { createSprite } from "../domain/factory";
import { getPixel, setPixel } from "../domain/image-buffer";
import { findCel } from "../domain/sprite";
import { EditorSession } from "./session";

const red = { r: 255, g: 0, b: 0, a: 255 };

function twoFrames(): EditorSession {
  const doc = createSprite(4, 4, "cache");
  const session = new EditorSession(doc);
  session.addFrame(true);
  session.setActiveFrame(0);
  return session;
}

describe("session render caches", () => {
  it("exportFrame follows committed pixels", () => {
    const session = twoFrames();
    const layerId = session.activeLayerId;
    const frameId = session.activeFrameId;
    expect(getPixel(session.exportFrame(), 1, 1)?.a).toBe(0);
    session.commitPixels(layerId, frameId, [{ x: 1, y: 1, before: { r: 0, g: 0, b: 0, a: 0 }, after: red }], false);
    expect(getPixel(session.exportFrame(), 1, 1)).toEqual(red);
  });

  it("thumbStamp stays put on view and frame changes", () => {
    const session = twoFrames();
    const layerId = session.activeLayerId;
    const frames = session.doc.frames.map((frame) => frame.id);
    const before = frames.map((id) => session.thumbStamp(layerId, id));
    session.setView(4, 10, 10);
    session.setActiveFrame(1);
    session.setActiveFrame(0);
    expect(frames.map((id) => session.thumbStamp(layerId, id))).toEqual(before);
  });

  it("a stroke in progress only moves the stamp of its cel", () => {
    const session = twoFrames();
    const layerId = session.activeLayerId;
    const [first, second] = session.doc.frames.map((frame) => frame.id) as [string, string];
    const otherBefore = session.thumbStamp(layerId, second);
    const ownBefore = session.thumbStamp(layerId, first);
    setPixel(findCel(session.doc, layerId, first)!.image, 0, 0, red);
    session.invalidateCanvas();
    expect(session.thumbStamp(layerId, first)).not.toBe(ownBefore);
    expect(session.thumbStamp(layerId, second)).toBe(otherBefore);
  });

  it("onionLayers is reused until pixels change", () => {
    const session = twoFrames();
    session.setActiveFrame(1);
    session.setOnion(1, 0);
    const first = session.onionLayers();
    expect(session.onionLayers()).toBe(first);
    const layerId = session.activeLayerId;
    const frameId = session.doc.frames[0]!.id;
    session.commitPixels(layerId, frameId, [{ x: 2, y: 2, before: { r: 0, g: 0, b: 0, a: 0 }, after: red }], false);
    const next = session.onionLayers();
    expect(next).not.toBe(first);
    expect(getPixel(next[0]!.image, 2, 2)).toEqual(red);
  });
});
