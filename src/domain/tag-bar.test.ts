import { describe, expect, it } from "vitest";
import { createSprite } from "./factory";
import { tagBarModel } from "./sprite";

describe("tagBarModel", () => {
  it("clamps tag ranges and assigns color indices", () => {
    const doc = createSprite(2, 2);
    doc.frames.push({ id: "f2", durationMs: 100 }, { id: "f3", durationMs: 100 });
    doc.tags.push(
      { id: "walk", name: "Walk", from: 0, to: 1, direction: "forward" },
      { id: "run", name: "Run", from: 5, to: 2, direction: "reverse" },
    );
    const bars = tagBarModel(doc);
    expect(bars).toEqual([
      { id: "walk", name: "Walk", from: 0, to: 1, colorIndex: 0 },
      { id: "run", name: "Run", from: 2, to: 2, colorIndex: 1 },
    ]);
  });
});
