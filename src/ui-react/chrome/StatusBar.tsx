import { useMemo } from "react";
import { rgbaToCss, rgbaToHex } from "@/domain/color";
import { getPixel } from "@/domain/image-buffer";
import { maskBounds } from "@/domain/selection";
import { spriteStaysInBrowser } from "@/ui/browser-notice";
import { text } from "@/ui/i18n";
import { useWorkspace, useWorkspaceSelector } from "@/ui-react/workspace-context";
import { cn } from "@/lib/utils";

export function StatusBar() {
  const { session } = useWorkspace();
  const doc = session.doc;
  const state = session.dirty ? text.unsaved : text.savedState;
  const showNotice = spriteStaysInBrowser(session.projectDownloaded, session.changedSinceDownload);
  const selection = session.selection;
  const bounds = useMemo(
    () => (selection ? maskBounds(selection, doc.width, doc.height) : null),
    [selection, doc.width, doc.height],
  );

  return (
    <div className="flex h-7 shrink-0 items-center gap-2 overflow-hidden border-t bg-background px-2 text-xs">
      <span className="shrink-0 whitespace-nowrap">
        {doc.width}×{doc.height} · {text.frame} {session.activeFrameIndex + 1}/{doc.frames.length} · {state}
      </span>
      <span className={cn("min-w-0 flex-1 truncate text-muted-foreground", !showNotice && "hidden")}>
        {showNotice ? text.browserStorage : ""}
      </span>
      <HoverReadout />
      <span className="whitespace-nowrap text-muted-foreground">
        {bounds ? `${bounds.maxX - bounds.minX + 1}×${bounds.maxY - bounds.minY + 1}` : ""}
      </span>
      <span className="ms-auto shrink-0">{session.zoom}×</span>
    </div>
  );
}

function HoverReadout() {
  const hover = useWorkspaceSelector((workspace) => workspace.hover);
  const session = useWorkspaceSelector((workspace) => workspace.session);
  let pixelLabel = "";
  let swatch: string | null = null;
  let clear = false;
  if (hover) {
    const color = getPixel(session.exportFrame(), hover.x, hover.y);
    if (color) {
      pixelLabel = color.a === 0 ? "α0" : `${rgbaToHex(color)} · ${color.a}`;
      swatch = color.a === 0 ? "transparent" : rgbaToCss(color);
      clear = color.a === 0;
    }
  }
  return (
    <>
      <span className="text-muted-foreground">{hover ? `${hover.x}, ${hover.y}` : ""}</span>
      <span className="whitespace-nowrap text-muted-foreground">{pixelLabel}</span>
      <span
        className={cn("swatch shrink-0", (!swatch || clear) && "opacity-40", !swatch && "invisible")}
        style={{ background: swatch ?? "transparent" }}
        aria-hidden
      />
    </>
  );
}
