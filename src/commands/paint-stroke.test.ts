import { describe, expect, it } from "vitest";
import { createSprite } from "../domain/factory";
import { getPixel, setPixel } from "../domain/image-buffer";
import { findCel } from "../domain/sprite";
import { History } from "./history";
import { PaintStrokeCommand } from "./paint-stroke";

describe("PaintStrokeCommand", () => {
  it("round-trips full-range RGBA through undo and redo", () => {
    const doc = createSprite(3, 1, "packed");
    const cel = findCel(doc, doc.layers[0]!.id, doc.frames[0]!.id)!;
    const before = { r: 1, g: 128, b: 254, a: 255 };
    const after = { r: 255, g: 0, b: 7, a: 129 };
    setPixel(cel.image, 2, 0, before);
    const history = new History();
    const command = new PaintStrokeCommand(cel.layerId, cel.frameId, [{ x: 2, y: 0, before, after }]);
    command.execute(doc);
    history.pushApplied(command);
    expect(getPixel(cel.image, 2, 0)).toEqual(after);
    history.undo(doc);
    expect(getPixel(cel.image, 2, 0)).toEqual(before);
    history.redo(doc);
    expect(getPixel(cel.image, 2, 0)).toEqual(after);
  });
});
