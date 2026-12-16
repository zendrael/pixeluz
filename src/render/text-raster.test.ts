import { describe, expect, it } from "vitest";
import { getPixel } from "../domain/image-buffer";
import { rasterizeText } from "./text-raster";

const black = { r: 0, g: 0, b: 0, a: 255 };
const red = { r: 255, g: 0, b: 0, a: 255 };

describe("raster de texto", () => {
  it("desenha o glifo bitmap A em pixels opacos da cor pedida", () => {
    const image = rasterizeText({
      text: "A",
      font: { kind: "bitmap" },
      size: 1,
      color: red,
      antialias: false,
    });
    expect(image.width).toBe(3);
    expect(image.height).toBe(5);
    expect(getPixel(image, 1, 0)).toEqual(red);
    expect(getPixel(image, 0, 0)?.a ?? 0).toBe(0);
    expect(getPixel(image, 0, 1)).toEqual(red);
    expect(getPixel(image, 2, 1)).toEqual(red);
  });

  it("dobra cada pixel do glifo quando a escala é 2", () => {
    const image = rasterizeText({
      text: "A",
      font: { kind: "bitmap" },
      size: 2,
      color: black,
      antialias: false,
    });
    expect(image.width).toBe(6);
    expect(image.height).toBe(10);
    expect(getPixel(image, 2, 0)).toEqual(black);
    expect(getPixel(image, 3, 0)).toEqual(black);
    expect(getPixel(image, 2, 1)).toEqual(black);
    expect(getPixel(image, 0, 0)?.a ?? 0).toBe(0);
  });
});
