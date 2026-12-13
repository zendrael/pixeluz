import { describe, expect, it } from "vitest";
import { createSprite } from "../domain/factory";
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
