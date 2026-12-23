import { useEffect, useRef } from "react";
import { compositeOnionView, type OnionLayer } from "@/render/composite";
import type { ImageBuffer } from "@/domain/types";
import { drawPreview } from "@/ui/preview-draw";
import { text } from "@/ui/i18n";
import { useWorkspace } from "@/ui-react/workspace-context";

type Drawn = { base: ImageBuffer; onions: OnionLayer[]; overlay: ImageBuffer | null; width: number; height: number };

export function PreviewPanel() {
  const { session, revision } = useWorkspace();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawnRef = useRef<Drawn | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const base = session.composite();
    const onions = session.onionLayers();
    const overlay = session.preview;
    const frame = canvas.parentElement;
    const width = frame?.clientWidth ?? 0;
    const height = frame?.clientHeight ?? 0;
    const last = drawnRef.current;
    if (last && last.base === base && last.onions === onions && last.overlay === overlay && last.width === width && last.height === height) return;
    drawPreview(canvas, onions.length > 0 ? compositeOnionView(base, onions) : base, overlay);
    drawnRef.current = { base, onions, overlay, width, height };
  }, [session, revision]);

  return (
    <section className="flex h-full min-h-0 flex-col p-2">
      <div className="preview-frame flex min-h-24 flex-1 items-center justify-center overflow-hidden rounded border bg-[var(--pixeluz-letterbox)]">
        <canvas ref={canvasRef} className="sprite-preview pixel-art max-h-full max-w-full" width={32} height={32} aria-label={text.preview} />
      </div>
    </section>
  );
}
