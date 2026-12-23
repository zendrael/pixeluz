import { findCel } from "../domain/sprite";
import type { PixelChange, Rgba, SpriteDocument } from "../domain/types";
import type { Command } from "./command";

/** Packs RGBA into one uint32 so a stroke costs 16 bytes per pixel in history instead of three objects. */
function pack(color: Rgba): number {
  return ((color.r & 255) | ((color.g & 255) << 8) | ((color.b & 255) << 16) | ((color.a & 255) << 24)) >>> 0;
}

export class PaintStrokeCommand implements Command {
  readonly label = "Pintar";
  private readonly xs: Int32Array;
  private readonly ys: Int32Array;
  private readonly before: Uint32Array;
  private readonly after: Uint32Array;

  constructor(private readonly layerId: string, private readonly frameId: string, changes: PixelChange[]) {
    const count = changes.length;
    this.xs = new Int32Array(count);
    this.ys = new Int32Array(count);
    this.before = new Uint32Array(count);
    this.after = new Uint32Array(count);
    changes.forEach((change, index) => {
      this.xs[index] = change.x;
      this.ys[index] = change.y;
      this.before[index] = pack(change.before);
      this.after[index] = pack(change.after);
    });
  }

  execute(doc: SpriteDocument): void {
    this.apply(doc, this.after);
  }

  undo(doc: SpriteDocument): void {
    this.apply(doc, this.before);
  }

  private apply(doc: SpriteDocument, colors: Uint32Array): void {
    const cel = findCel(doc, this.layerId, this.frameId);
    if (!cel) return;
    const { width, height, data } = cel.image;
    for (let index = 0; index < colors.length; index += 1) {
      const x = this.xs[index]!;
      const y = this.ys[index]!;
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      const color = colors[index]!;
      const offset = (y * width + x) * 4;
      data[offset] = color & 255;
      data[offset + 1] = (color >>> 8) & 255;
      data[offset + 2] = (color >>> 16) & 255;
      data[offset + 3] = color >>> 24;
    }
  }
}
