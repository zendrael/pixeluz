import { describe, expect, it } from "vitest";
import { createSprite } from "../domain/factory";
import { getPixel } from "../domain/image-buffer";
import { findCel } from "../domain/sprite";
import { compositeFrame } from "../render/composite";
import { EditorSession } from "./session";

const black = { r: 0, g: 0, b: 0, a: 255 };

function celOf(session: EditorSession) {
  const cel = findCel(session.doc, session.activeLayerId, session.activeFrameId);
  if (!cel) throw new Error("cel ausente");
  return cel;
}

describe("carimbo de texto", () => {
  it("carimba a letra A na origem pedida e desfaz", () => {
    const session = new EditorSession(createSprite(16, 16));
    session.insertText("A", { x: 2, y: 1 });
    const cel = celOf(session);
    // Glyph A: first lit pixel is the top-middle of the 3×5 grid.
    expect(getPixel(cel.image, 3, 1)).toEqual(black);
    expect(getPixel(cel.image, 2, 1)?.a ?? 0).toBe(0);
    session.undo();
    expect(getPixel(cel.image, 3, 1)?.a ?? 0).toBe(0);
  });

  it("recusa o carimbo em camada travada ou oculta", () => {
    const session = new EditorSession(createSprite(16, 16));
    session.toggleLayerLock(session.activeLayerId);
    session.insertText("A", { x: 0, y: 0 });
    expect(getPixel(celOf(session).image, 1, 0)?.a ?? 0).toBe(0);

    session.toggleLayerLock(session.activeLayerId);
    session.toggleLayer(session.activeLayerId);
    session.insertText("A", { x: 0, y: 0 });
    expect(getPixel(celOf(session).image, 1, 0)?.a ?? 0).toBe(0);
  });

  it("pinta só os pixels da seleção", () => {
    const session = new EditorSession(createSprite(8, 8));
    const mask = new Uint8Array(8 * 8);
    mask[1] = 1; // only (1, 0)
    session.setSelection(mask);
    session.insertText("A", { x: 0, y: 0 });
    const cel = celOf(session);
    expect(getPixel(cel.image, 1, 0)).toEqual(black);
    expect(getPixel(cel.image, 0, 1)?.a ?? 0).toBe(0);
    expect(getPixel(cel.image, 2, 1)?.a ?? 0).toBe(0);
  });

  it("a caixa do rascunho cobre o glifo A e o cursor", () => {
    const session = new EditorSession(createSprite(16, 16));
    session.beginText(2, 1, black);
    session.setTextValue("A");
    expect(session.textBox()).toEqual({ x: 2, y: 1, width: 4, height: 5 });
    session.cancelText();
    expect(session.textBox()).toBeNull();
  });

  it("carimba texto numa camada de tiles", () => {
    const session = new EditorSession(createSprite(16, 16));
    session.addLayer("tilemap");
    session.insertText("A", { x: 0, y: 0 });
    const pixel = getPixel(compositeFrame(session.doc, session.activeFrameId), 1, 0);
    expect(pixel?.a ?? 0).toBeGreaterThan(0);
  });
});
