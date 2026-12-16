import { hitTextMoveHandle } from "../domain/text-handles";
import { canPaint, type Tool, type ToolContext } from "./tool";

export class TextTool implements Tool {
  readonly id = "text" as const;
  readonly cursor = "text";
  private drag: { grabX: number; grabY: number } | null = null;
  private active: ToolContext | null = null;

  onDown(ctx: ToolContext): void {
    if (!canPaint(ctx.session) && !ctx.session.activeLayerIsTilemap()) return;
    this.active = ctx;
    ctx.session.pausePlayback();
    if (!ctx.session.textOpen) {
      const color = ctx.button === 2 ? ctx.session.background : ctx.session.foreground;
      ctx.session.beginText(ctx.spriteX, ctx.spriteY, color);
      this.drag = null;
      return;
    }
    const box = ctx.session.textBox();
    if (!box || !hitTextMoveHandle(box, ctx.canvasX, ctx.canvasY, ctx.session.panX, ctx.session.panY, ctx.session.zoom)) {
      this.drag = null;
      return;
    }
    this.drag = { grabX: ctx.spriteX - box.x, grabY: ctx.spriteY - box.y };
  }

  onMove(ctx: ToolContext): void {
    if (ctx.buttons === 0) this.drag = null;
    if (!this.drag || !ctx.session.textOpen) return;
    ctx.session.moveText(ctx.spriteX - this.drag.grabX, ctx.spriteY - this.drag.grabY);
  }

  onUp(_ctx: ToolContext): void {
    this.drag = null;
  }

  onCancel(): void {
    this.drag = null;
    this.active?.session.cancelText();
    this.active = null;
  }

  onKey(event: KeyboardEvent): boolean {
    const session = this.active?.session;
    if (!session?.textOpen) return false;
    if (event.key === "Enter" && event.shiftKey) {
      session.setTextValue(`${session.textValue}\n`);
      return true;
    }
    if (event.key === "Enter") {
      session.commitText();
      return true;
    }
    if (event.key === "Escape") {
      session.cancelText();
      return true;
    }
    if (event.key === "Backspace") {
      session.setTextValue(session.textValue.slice(0, -1));
      return true;
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return false;
    if (event.key.length === 1) {
      session.setTextValue(session.textValue + event.key);
      return true;
    }
    return false;
  }
}
