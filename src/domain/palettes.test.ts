import { describe, expect, it } from "vitest";
import { EditorSession } from "../app/session";
import { createSprite } from "./factory";
import { PALETTE_PRESETS, presetIdFor } from "./palettes";

describe("paletas prontas", () => {
  it("oferece a paleta de 1 bit em preto e branco", () => {
    const oneBit = PALETTE_PRESETS.find((preset) => preset.id === "1bit");
    expect(oneBit?.name).toBe("1-bit");
    expect(oneBit?.colors).toEqual([
      { r: 0, g: 0, b: 0, a: 255 },
      { r: 255, g: 255, b: 255, a: 255 },
    ]);
    if (!oneBit) throw new Error("1-bit ausente");
    expect(presetIdFor(oneBit.colors)).toBe("1bit");
  });

  it("carrega a paleta de 1 bit e desfaz", () => {
    const session = new EditorSession(createSprite(2, 2));
    const before = session.doc.palette.map((color) => ({ ...color }));
    const oneBit = PALETTE_PRESETS.find((preset) => preset.id === "1bit");
    if (!oneBit) throw new Error("1-bit ausente");
    session.loadPalette(oneBit.colors);
    expect(session.doc.palette).toEqual([
      { r: 0, g: 0, b: 0, a: 255 },
      { r: 255, g: 255, b: 255, a: 255 },
    ]);
    session.undo();
    expect(session.doc.palette).toEqual(before);
  });
});
