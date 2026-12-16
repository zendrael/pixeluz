import { canPaint, type Tool, type ToolContext } from "./tool";

export class TextTool implements Tool {
  readonly id = "text" as const;
  readonly cursor = "text";
  private dragging = false;
  private active: ToolContext | null = null;

  onDown(ctx: ToolContext): void {
    if (!canPaint(ctx.session) && !ctx.session.activeLayerIsTilemap()) return;
    this.active = ctx;
    ctx.session.pausePlayback();
    const color = ctx.button === 2 ? ctx.session.background : ctx.session.foreground;
    if (!ctx.session.textOpen) ctx.session.beginText(ctx.spriteX, ctx.spriteY, color);
    else ctx.session.moveText(ctx.spriteX, ctx.spriteY);
    this.dragging = true;
  }

  onMove(ctx: ToolContext): void {
    if (!this.dragging || !ctx.session.textOpen) return;
    ctx.session.moveText(ctx.spriteX, ctx.spriteY);
  }

  onUp(): void {
    this.dragging = false;
  }

  onCancel(): void {
    this.dragging = false;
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
