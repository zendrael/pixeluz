/** @vitest-environment happy-dom */
import { describe, expect, it } from "vitest";
import { EditorSession } from "../app/session";
import { createSprite } from "../domain/factory";
import { getPixel } from "../domain/image-buffer";
import { findCel } from "../domain/sprite";
import { TextTool } from "./text-tool";
import type { ToolContext } from "./tool";

function ctx(session: EditorSession, x: number, y: number, button = 0): ToolContext {
  return {
    session,
    spriteX: x,
    spriteY: y,
    canvasX: x,
    canvasY: y,
    button,
    shift: false,
    alt: false,
    pressure: 1,
    pointerType: "mouse",
    clicks: 1,
  };
}

function key(name: string, shift = false): KeyboardEvent {
  return new KeyboardEvent("keydown", { key: name, shiftKey: shift });
}

describe("ferramenta de texto", () => {
  it("abre o rascunho no clique, aceita letras e carimba no Enter", () => {
    const session = new EditorSession(createSprite(16, 16));
    const tool = new TextTool();
    tool.onDown(ctx(session, 2, 1));
    expect(session.textOpen).toBe(true);
    expect(session.preview).not.toBeNull();
    expect(tool.onKey?.(key("A"))).toBe(true);
    expect(session.textValue).toBe("A");
    expect(tool.onKey?.(key("Enter"))).toBe(true);
    expect(session.textOpen).toBe(false);
    expect(session.preview).toBeNull();
    const cel = findCel(session.doc, session.activeLayerId, session.activeFrameId);
    if (!cel) throw new Error("cel ausente");
    expect(getPixel(cel.image, 3, 1)?.a ?? 0).toBe(255);
  });

  it("Esc e onCancel descartam a prévia sem gravar pixels", () => {
    const session = new EditorSession(createSprite(16, 16));
    const tool = new TextTool();
    tool.onDown(ctx(session, 0, 0));
    tool.onKey?.(key("A"));
    expect(tool.onKey?.(key("Escape"))).toBe(true);
    expect(session.textOpen).toBe(false);
    expect(session.preview).toBeNull();
    const cel = findCel(session.doc, session.activeLayerId, session.activeFrameId);
    if (!cel) throw new Error("cel ausente");
    expect(getPixel(cel.image, 1, 0)?.a ?? 0).toBe(0);

    tool.onDown(ctx(session, 0, 0));
    tool.onKey?.(key("B"));
    tool.onCancel();
    expect(session.textOpen).toBe(false);
    expect(session.preview).toBeNull();
    expect(getPixel(cel.image, 1, 0)?.a ?? 0).toBe(0);
  });

  it("Shift+Enter quebra a linha e o arraste move a origem", () => {
    const session = new EditorSession(createSprite(24, 24));
    const tool = new TextTool();
    tool.onDown(ctx(session, 1, 1));
    tool.onKey?.(key("A"));
    expect(tool.onKey?.(key("Enter", true))).toBe(true);
    expect(session.textValue).toBe("A\n");
    tool.onMove(ctx(session, 4, 3));
    expect(session.textX).toBe(4);
    expect(session.textY).toBe(3);
  });
});
