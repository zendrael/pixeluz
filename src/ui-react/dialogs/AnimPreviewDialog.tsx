import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import type { ImageBuffer } from "@/domain/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { text } from "@/ui/i18n";
import { useDialogs } from "@/ui-react/dialogs/dialog-context";
import { useWorkspace } from "@/ui-react/workspace-context";

export function AnimPreviewDialog() {
  const { open, closeDialog } = useDialogs();
  const { session } = useWorkspace();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [frames, setFrames] = useState<Array<{ image: ImageBuffer; durationMs: number }>>([]);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [zoom, setZoom] = useState(8);

  useEffect(() => {
    if (open !== "anim-preview") return;
    const next = session.exportAnimation({ tagRange: true });
    setFrames(next);
    setIndex(0);
    setPlaying(true);
  }, [open, session]);

  useEffect(() => {
    if (open !== "anim-preview" || !playing || frames.length === 0) return;
    const frame = frames[index];
    if (!frame) return;
    const delay = Math.max(16, frame.durationMs / Math.max(0.25, speed));
    const timer = window.setTimeout(() => {
      setIndex((current) => (current + 1) % frames.length);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [open, playing, frames, index, speed]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const frame = frames[index];
    if (!canvas || !frame) return;
    const { image } = frame;
    if (canvas.width !== image.width || canvas.height !== image.height) {
      canvas.width = image.width;
      canvas.height = image.height;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.putImageData(new ImageData(new Uint8ClampedArray(image.data), image.width, image.height), 0, 0);
    canvas.style.width = `${image.width * zoom}px`;
    canvas.style.height = `${image.height * zoom}px`;
  }, [frames, index, zoom]);

  return (
    <Dialog open={open === "anim-preview"} onOpenChange={(next) => !next && closeDialog()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{text.animPreview}</DialogTitle>
        </DialogHeader>
        <div className="mb-3 flex items-center justify-center bg-[var(--pixeluz-letterbox)] p-4">
          <canvas ref={canvasRef} className="anim-preview-canvas" style={{ imageRendering: "pixelated" }} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="icon-sm"
            variant="outline"
            title={playing ? text.pause : text.play}
            aria-label={playing ? text.pause : text.play}
            onClick={() => setPlaying((value) => !value)}
          >
            {playing ? <Pause /> : <Play />}
          </Button>
          <label className="flex items-center gap-1 text-xs text-muted-foreground">
            {text.animSpeed}
            <Input
              type="number"
              className="h-7 w-16 text-xs"
              min={0.25}
              max={4}
              step={0.25}
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value) || 1)}
            />
            ×
          </label>
          <label className="flex items-center gap-1 text-xs text-muted-foreground">
            Zoom
            <Input
              type="number"
              className="h-7 w-16 text-xs"
              min={1}
              max={32}
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value) || 8)}
            />
            ×
          </label>
        </div>
      </DialogContent>
    </Dialog>
  );
}
