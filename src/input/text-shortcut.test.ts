/** @vitest-environment happy-dom */
import { describe, expect, it } from "vitest";
import { matchShortcut } from "./shortcuts";

describe("atalho com campo de texto", () => {
  it("ignora o atalho enquanto o foco está no campo", () => {
    const input = document.createElement("textarea");
    document.body.append(input);
    const event = new KeyboardEvent("keydown", { key: "b", bubbles: true });
    Object.defineProperty(event, "target", { value: input });
    expect(matchShortcut(event)).toBeNull();
    input.remove();
  });
});
