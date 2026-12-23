import type { ImageBuffer } from "../domain/types";

/** Wraps the buffer without copying; `putImageData` copies into the canvas anyway. */
export function asImageData(image: ImageBuffer): ImageData {
  return new ImageData(image.data as Uint8ClampedArray<ArrayBuffer>, image.width, image.height);
}
