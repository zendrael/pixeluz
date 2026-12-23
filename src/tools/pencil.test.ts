import { describe, expect, it } from "vitest";
import { EditorSession } from "../app/session";
import { createSprite } from "../domain/factory";
import { cloneImage } from "../domain/image-buffer";
import { findCel } from "../domain/sprite";
import { linePixels } from "../render/raster";
import { paintStroke } from "../render/paint";
import { compositeFrame } from "../render/composite";
import { PencilTool } from "./pencil";
import { paintSettings } from "./paint-settings";
import type { ToolContext } from "./tool";

function ctx(session: EditorSession, x: number, y: number, pointerType = "mouse", pressure = 0.5): ToolContext {
  return { session, spriteX: x, spriteY: y, canvasX: x, canvasY: y, button: 0, buttons: 1, shift: false, alt: false, pressure, pointerType, clicks: 1 };
}

const path: Array<[number, number]> = [[2, 2], [9, 3], [4, 10], [12, 12], [3, 14], [14, 1]];

function strokeWith(session: EditorSession, tool: PencilTool, pointerType = "mouse"): void {
  const [first, ...rest] = path;
  tool.onDown(ctx(session, first![0], first![1], pointerType));
  for (const [x, y] of rest) tool.onMove(ctx(session, x, y, pointerType));
  const last = rest[rest.length - 1]!;
  tool.onUp(ctx(session, last[0], last[1], pointerType));
  session.endStroke();
}

function expected(session: EditorSession, base: ReturnType<typeof cloneImage>): Uint8ClampedArray {
  const raw: Array<[number, number]> = [path[0]!];
  for (let index = 1; index < path.length; index += 1) {
    const [x0, y0] = path[index - 1]!;
    const [x1, y1] = path[index]!;
    for (const point of linePixels(x0, y0, x1, y1)) {
      const tail = raw[raw.length - 1]!;
      if (tail[0] !== point[0] || tail[1] !== point[1]) raw.push(point);
    }
  }
  const image = cloneImage(base);
  paintStroke(image, raw, paintSettings(session, session.foreground, 0, 0.5, "mouse", session.pixelPerfect), new Map());
  return image.data;
}

describe("pencil stroke", () => {
  it("long stroke with a wide brush paints the same pixels as one pass over the whole path", () => {
    const session = new EditorSession(createSprite(16, 16));
    session.setBrushSize(3);
    const cel = findCel(session.doc, session.activeLayerId, session.activeFrameId)!;
    const base = cloneImage(cel.image);
    strokeWith(session, new PencilTool("paint"));
    expect(cel.image.data).toEqual(expected(session, base));
    session.undo();
    expect(cel.image.data).toEqual(base.data);
  });

  it("the cached composite follows the stroke while it is drawn", () => {
    const session = new EditorSession(createSprite(16, 16));
    session.setBrushSize(2);
    const tool = new PencilTool("paint");
    const [first, ...rest] = path;
    session.composite();
    tool.onDown(ctx(session, first![0], first![1]));
    for (const [x, y] of rest) {
      tool.onMove(ctx(session, x, y));
      expect(session.composite().data).toEqual(compositeFrame(session.doc, session.activeFrameId, { references: true }).data);
    }
  });

  it("pixel-perfect stroke drops the corners", () => {
    const session = new EditorSession(createSprite(16, 16));
    session.setPixelPerfect(true);
    const cel = findCel(session.doc, session.activeLayerId, session.activeFrameId)!;
    const base = cloneImage(cel.image);
    strokeWith(session, new PencilTool("paint"));
    expect(cel.image.data).toEqual(expected(session, base));
  });
});
