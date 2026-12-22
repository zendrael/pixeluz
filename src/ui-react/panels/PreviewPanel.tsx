import { useEffect, useRef } from "react";
import { compositeOnionView } from "@/render/composite";
import { drawPreview } from "@/ui/preview-draw";
import { text } from "@/ui/i18n";
import { useWorkspace } from "@/ui-react/workspace-context";

export function PreviewPanel() {
  const { session, revision } = useWorkspace();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawPreview(canvas, compositeOnionView(session.composite(), session.onionLayers()), session.preview);
  }, [session, revision]);

  return (
    <section className="flex h-full min-h-0 flex-col p-2">
      <div className="preview-frame flex min-h-24 flex-1 items-center justify-center overflow-hidden rounded border bg-[var(--pixeluz-letterbox)]">
        <canvas ref={canvasRef} className="sprite-preview pixel-art max-h-full max-w-full" width={32} height={32} aria-label={text.preview} />
      </div>
    </section>
  );
}
