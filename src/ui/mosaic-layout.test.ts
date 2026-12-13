/** @vitest-environment happy-dom */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_MOSAIC,
  collectLeaves,
  missingPanels,
  readMosaicLayout,
  resetMosaicLayout,
  writeMosaicLayout,
} from "./mosaic-layout";

function installMemoryStorage(): void {
  const store = new Map<string, string>();
  const memory: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return [...store.keys()][index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: memory,
  });
}

beforeEach(() => {
  installMemoryStorage();
});

afterEach(() => {
  localStorage.clear();
});

describe("mosaic layout", () => {
  it("stacks preview, colors and layers on the side by default", () => {
    expect(DEFAULT_MOSAIC).toEqual({
      type: "split",
      direction: "column",
      splitPercentages: [78, 22],
      children: [
        {
          type: "split",
          direction: "row",
          splitPercentages: [3, 72, 25],
          children: [
            "tools",
            "canvas",
            {
              type: "split",
              direction: "column",
              splitPercentages: [22, 48, 30],
              children: ["preview", "colors", "layers"],
            },
          ],
        },
        "timeline",
      ],
    });
    expect(collectLeaves(DEFAULT_MOSAIC).sort()).toEqual([
      "canvas",
      "colors",
      "layers",
      "preview",
      "timeline",
      "tools",
    ]);
    expect(missingPanels(DEFAULT_MOSAIC)).toEqual([]);
  });

  it("round-trips through localStorage", () => {
    writeMosaicLayout(DEFAULT_MOSAIC);
    expect(readMosaicLayout()).toEqual(DEFAULT_MOSAIC);
  });

  it("falls back to default on invalid, legacy, or incomplete trees", () => {
    localStorage.setItem("pixeluz.mosaic.v2", "{not-json");
    expect(readMosaicLayout()).toEqual(DEFAULT_MOSAIC);

    localStorage.setItem("pixeluz.mosaic.v2", JSON.stringify({ type: "split", direction: "row", children: ["bogus"] }));
    expect(readMosaicLayout()).toEqual(DEFAULT_MOSAIC);

    localStorage.setItem(
      "pixeluz.mosaic",
      JSON.stringify({
        type: "split",
        direction: "row",
        children: ["tools", "canvas", "side"],
      }),
    );
    expect(readMosaicLayout()).toEqual(DEFAULT_MOSAIC);

    writeMosaicLayout("canvas");
    expect(readMosaicLayout()).toEqual(DEFAULT_MOSAIC);
  });

  it("resets stored layout to default", () => {
    writeMosaicLayout({
      type: "split",
      direction: "row",
      children: ["tools", "canvas"],
    });
    expect(resetMosaicLayout()).toEqual(DEFAULT_MOSAIC);
    expect(readMosaicLayout()).toEqual(DEFAULT_MOSAIC);
  });
});
