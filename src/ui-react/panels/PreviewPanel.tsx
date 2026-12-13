import { useEffect, useRef } from "react";
import { drawPreview } from "@/ui/preview-draw";
import { text } from "@/ui/i18n";
import { useWorkspace } from "@/ui-react/workspace-context";

export function PreviewPanel() {
  const { session, revision } = useWorkspace();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawPreview(canvas, session.exportFrame(), session.preview);
  }, [session, revision]);

  return (
    <section className="px-2 pb-2 pt-1">
      <div className="preview-frame flex h-36 items-center justify-center overflow-hidden rounded border bg-[var(--pixeluz-letterbox)]">
        <canvas ref={canvasRef} className="sprite-preview max-h-full max-w-full" width={32} height={32} aria-label={text.preview} />
      </div>
    </section>
  );
}
