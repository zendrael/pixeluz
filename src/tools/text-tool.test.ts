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
    buttons: button === 0 ? 1 : 2,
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

  it("Shift+Enter quebra a linha", () => {
    const session = new EditorSession(createSprite(24, 24));
    const tool = new TextTool();
    tool.onDown(ctx(session, 1, 1));
    tool.onUp(ctx(session, 1, 1));
    tool.onKey?.(key("A"));
    expect(tool.onKey?.(key("Enter", true))).toBe(true);
    expect(session.textValue).toBe("A\n");
  });

  it("só o handle move o rascunho, e soltar encerra o arraste", () => {
    const session = new EditorSession(createSprite(24, 24));
    const tool = new TextTool();
    tool.onDown(ctx(session, 2, 1));
    tool.onUp(ctx(session, 2, 1));
    tool.onKey?.(key("A"));
    const box = session.textBox();
    if (!box) throw new Error("caixa ausente");

    tool.onDown({ ...ctx(session, 20, 20), canvasX: 200, canvasY: 200 });
    tool.onMove({ ...ctx(session, 21, 21), canvasX: 208, canvasY: 208 });
    tool.onUp({ ...ctx(session, 21, 21), canvasX: 208, canvasY: 208 });
    expect(session.textX).toBe(2);
    expect(session.textY).toBe(1);

    const zoom = session.zoom;
    const handleX = box.x * zoom;
    const handleY = box.y * zoom;
    tool.onDown({ ...ctx(session, box.x, box.y), canvasX: handleX, canvasY: handleY, buttons: 1 });
    tool.onMove({
      ...ctx(session, box.x + 3, box.y + 2),
      canvasX: handleX + 3 * zoom,
      canvasY: handleY + 2 * zoom,
      buttons: 1,
    });
    expect(session.textX).toBe(5);
    expect(session.textY).toBe(3);

    tool.onUp(ctx(session, box.x + 3, box.y + 2));
    tool.onMove({
      ...ctx(session, box.x + 8, box.y + 6),
      canvasX: handleX + 8 * zoom,
      canvasY: handleY + 6 * zoom,
      buttons: 0,
    });
    expect(session.textX).toBe(5);
    expect(session.textY).toBe(3);
  });
});
