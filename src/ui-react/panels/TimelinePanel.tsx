import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clipboard,
  Copy,
  Film,
  Layers,
  Link,
  Link2Off,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  SkipBack,
  SkipForward,
  SquareDashed,
  SquareStack,
  Tag,
  Trash2,
} from "lucide-react";
import { celCellState, celGridModel, tagBarModel } from "@/domain/sprite";
import type { LoopDirection } from "@/domain/types";
import { rgbaToHex } from "@/domain/color";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { drawThumb } from "@/ui/preview-draw";
import { text } from "@/ui/i18n";
import { useDialogs } from "@/ui-react/dialogs/dialog-context";
import { useWorkspace } from "@/ui-react/workspace-context";
import { cn } from "@/lib/utils";

type CelMenuState = { x: number; y: number; frameIndex: number; layerId: string };

const drawnThumbs = new WeakMap<HTMLCanvasElement, string>();

export function TimelinePanel() {
  const { workspace, session, revision } = useWorkspace();
  const { openDialog } = useDialogs();
  const [more, setMore] = useState(false);
  const [celMenu, setCelMenu] = useState<CelMenuState | null>(null);
  const hostRef = useRef<HTMLDivElement>(null);
  const longPressRef = useRef<number>(0);
  const doc = session.doc;
  const { layerIds, frameIds } = useMemo(() => celGridModel(doc), [doc, revision]);
  const tags = useMemo(() => tagBarModel(doc), [doc, revision]);
  const selection = session.frameSelectionBounds();

  useEffect(() => {
    if (!celMenu) return;
    const dismiss = (event: Event) => {
      const target = event.target;
      if (target instanceof Element && target.closest("[data-cel-menu]")) return;
      setCelMenu(null);
    };
    window.addEventListener("pointerdown", dismiss, true);
    return () => window.removeEventListener("pointerdown", dismiss, true);
  }, [celMenu]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    for (const canvas of host.querySelectorAll<HTMLCanvasElement>("canvas.frame-thumb")) {
      const frameId = canvas.dataset.frameId;
      const layerId = canvas.dataset.layerId;
      if (!frameId || !layerId) continue;
      const stamp = `${doc.id}:${doc.width}x${doc.height}:${session.thumbStamp(layerId, frameId)}`;
      if (drawnThumbs.get(canvas) === stamp) continue;
      drawThumb(canvas, doc, frameId, layerId);
      drawnThumbs.set(canvas, stamp);
    }
  }, [doc, session, revision, layerIds, frameIds]);

  const frameCount = Math.max(1, frameIds.length);

  return (
    <div className="flex h-full min-h-0 flex-col text-xs">
      <div className="flex flex-wrap items-center gap-1 border-b p-2">
        <Tiny title={text.firstFrame} onClick={() => workspace.setActiveFrame(0)}><SkipBack /></Tiny>
        <Tiny title={text.prevFrame} onClick={() => workspace.stepFrame(-1)}><ChevronLeft /></Tiny>
        <Tiny title={session.playing ? text.pause : text.play} onClick={() => workspace.togglePlay()}>
          {session.playing ? <Pause /> : <Play />}
        </Tiny>
        <Tiny title={text.nextFrame} onClick={() => workspace.stepFrame(1)}><ChevronRight /></Tiny>
        <Tiny title={text.lastFrame} onClick={() => workspace.setActiveFrame(doc.frames.length - 1)}><SkipForward /></Tiny>
        <label className="flex items-center gap-1 text-muted-foreground">
          {text.duration}
          <Input
            type="number"
            className="h-6 w-16 text-xs"
            min={20}
            max={5000}
            step={10}
            value={doc.frames[session.activeFrameIndex]?.durationMs ?? 100}
            onChange={(event) => workspace.setFrameDuration(Number(event.target.value))}
          />
          ms
        </label>
        <Tiny title={text.copyCel} onClick={() => workspace.armCelCopy()}><Copy /></Tiny>
        <Tiny title={text.linkCel} onClick={() => workspace.linkActiveCel()}><Link /></Tiny>
        <Tiny title={text.unlinkCel} onClick={() => workspace.unlinkActiveCel()}><Link2Off /></Tiny>
        <Tiny
          title={text.selectFrameRange}
          pressed={session.frameRangeMode}
          onClick={() => workspace.toggleFrameRangeMode()}
        >
          <SquareDashed />
        </Tiny>
        <Tiny title={text.addTag} onClick={() => workspace.addTag()}><Tag /></Tiny>
        <label className="flex items-center gap-1 text-muted-foreground">
          {text.onionBefore}
          <Input
            type="number"
            className="h-6 w-12 text-xs"
            min={0}
            max={8}
            value={session.onionBefore}
            onChange={(event) => workspace.setOnion(Number(event.target.value), session.onionAfter)}
          />
        </label>
        <label className="flex items-center gap-1 text-muted-foreground">
          {text.onionAfter}
          <Input
            type="number"
            className="h-6 w-12 text-xs"
            min={0}
            max={8}
            value={session.onionAfter}
            onChange={(event) => workspace.setOnion(session.onionBefore, Number(event.target.value))}
          />
        </label>
        <Tiny
          title={text.onionCurrentLayer}
          pressed={session.onionCurrentLayerOnly}
          onClick={() => workspace.toggleOnionCurrentLayerOnly()}
        >
          <SquareStack />
        </Tiny>
        <Tiny
          title={text.onionPreset}
          pressed={session.onionBefore > 0 || session.onionAfter > 0}
          onClick={() => workspace.toggleOnionPreset()}
        >
          <Layers />
        </Tiny>
        <Tiny title={text.frameActions} pressed={more} onClick={() => setMore((value) => !value)}>
          <MoreHorizontal />
        </Tiny>
        <Tiny title={text.openAnimPreview} onClick={() => openDialog("anim-preview")}><Film /></Tiny>
      </div>
      {more ? (
        <div className="flex flex-wrap items-center gap-1 border-b px-2 py-1">
          <Tiny title={text.addFrame} onClick={() => workspace.addFrame(true)}><Plus /></Tiny>
          <Tiny title={text.duplicateFrame} onClick={() => workspace.addFrame(false)}><Copy /></Tiny>
          <Tiny title={text.deleteFrame} onClick={() => workspace.deleteActiveFrame()}><Trash2 /></Tiny>
          <Tiny title={text.moveFrameBack} onClick={() => workspace.moveActiveFrame(-1)}><ArrowLeft /></Tiny>
          <Tiny title={text.moveFrameForward} onClick={() => workspace.moveActiveFrame(1)}><ArrowRight /></Tiny>
          <Tiny title={text.reverseRange} onClick={() => workspace.reversePlaybackRange()}><ArrowLeftRight /></Tiny>
          <Tiny title={text.copyCels} onClick={() => workspace.copyCelsToNext()}><Clipboard /></Tiny>
          <label className="flex items-center gap-1 text-muted-foreground">
            {text.onionOpacity}
            <Input
              type="number"
              className="h-6 w-12 text-xs"
              min={5}
              max={100}
              value={Math.round(session.onionOpacityBefore * 100)}
              title={text.onionBefore}
              onChange={(event) => workspace.setOnionOpacityBefore(Number(event.target.value))}
            />
            <Input
              type="number"
              className="h-6 w-12 text-xs"
              min={5}
              max={100}
              value={Math.round(session.onionOpacityAfter * 100)}
              title={text.onionAfter}
              onChange={(event) => workspace.setOnionOpacityAfter(Number(event.target.value))}
            />
          </label>
          <label className="flex items-center gap-1 text-muted-foreground">
            {text.onionTintBefore}
            <input
              type="color"
              className="h-6 w-8 cursor-pointer rounded border border-input bg-transparent p-0.5"
              value={rgbaToHex(session.onionTintBefore)}
              onChange={(event) => workspace.setOnionTintBefore(event.target.value)}
            />
          </label>
          <label className="flex items-center gap-1 text-muted-foreground">
            {text.onionTintAfter}
            <input
              type="color"
              className="h-6 w-8 cursor-pointer rounded border border-input bg-transparent p-0.5"
              value={rgbaToHex(session.onionTintAfter)}
              onChange={(event) => workspace.setOnionTintAfter(event.target.value)}
            />
          </label>
        </div>
      ) : null}
      <div className="space-y-1 px-2 py-1">
        {doc.tags.length === 0 ? (
          <p className="text-muted-foreground">{text.noTags}</p>
        ) : (
          doc.tags.map((tag) => (
            <div key={tag.id} className="flex flex-wrap items-center gap-1">
              <Input
                className="h-6 w-24 text-xs"
                value={tag.name}
                aria-label={text.tagName}
                onChange={(event) => workspace.updateTagName(tag.id, event.target.value)}
              />
              <Input
                type="number"
                className="h-6 w-14 text-xs"
                min={1}
                value={tag.from + 1}
                aria-label={text.tagFrom}
                onChange={(event) => workspace.updateTagFrom(tag.id, Number(event.target.value) - 1)}
              />
              <Input
                type="number"
                className="h-6 w-14 text-xs"
                min={1}
                value={tag.to + 1}
                aria-label={text.tagTo}
                onChange={(event) => workspace.updateTagTo(tag.id, Number(event.target.value) - 1)}
              />
              <select
                className="h-6 rounded-md border border-input bg-background px-1"
                value={tag.direction}
                aria-label={text.tagDirection}
                onChange={(event) => workspace.updateTagDirection(tag.id, event.target.value as LoopDirection)}
              >
                <option value="forward">{text.loopForward}</option>
                <option value="reverse">{text.loopReverse}</option>
                <option value="ping-pong">{text.loopPing}</option>
              </select>
              <Button type="button" size="xs" variant="outline" onClick={() => workspace.useTag(tag.id)}>
                {text.useTag}
              </Button>
              <Button
                type="button"
                size="xs"
                variant="outline"
                disabled={!selection}
                onClick={() => workspace.applyTagToSelection(tag.id)}
              >
                {text.tagToSelection}
              </Button>
              <Button
                type="button"
                size="icon-xs"
                variant="outline"
                title={text.deleteTag}
                aria-label={text.deleteTag}
                onClick={() => workspace.deleteTag(tag.id)}
              >
                <Trash2 />
              </Button>
            </div>
          ))
        )}
      </div>
      <div ref={hostRef} className="min-h-0 flex-1 overflow-auto px-2 pb-2">
        <div
          className="cel-grid"
          style={{
            gridTemplateColumns: `minmax(4.5rem,7rem) repeat(${frameCount}, max-content)`,
          }}
        >
          {tags.length > 0 ? (
            <>
              <div />
              <div
                className="relative"
                style={{ gridColumn: `2 / span ${frameCount}`, height: "1.25rem" }}
                data-tag-track
              >
                {tags.map((tag) => {
                  const left = (tag.from / frameCount) * 100;
                  const width = ((tag.to - tag.from + 1) / frameCount) * 100;
                  return (
                    <TagBar
                      key={tag.id}
                      id={tag.id}
                      name={tag.name}
                      from={tag.from}
                      to={tag.to}
                      left={left}
                      widthPct={width}
                      frameCount={frameCount}
                      onUse={() => workspace.useTag(tag.id)}
                      onCommit={(from, to) => workspace.updateTagRange(tag.id, from, to)}
                    />
                  );
                })}
              </div>
            </>
          ) : null}
          <div />
          {frameIds.map((frameId, index) => {
            const duration = doc.frames.find((frame) => frame.id === frameId)?.durationMs ?? 100;
            const inSelection = selection && index >= selection.from && index <= selection.to;
            return (
              <div
                key={frameId}
                className={cn(
                  "text-center",
                  index === session.activeFrameIndex && "font-semibold text-primary",
                  inSelection && "bg-accent/40",
                )}
              >
                <div>{index + 1}</div>
                <div className="text-muted-foreground">{duration}</div>
              </div>
            );
          })}
          {layerIds.map((layerId) => {
            const layer = doc.layers.find((item) => item.id === layerId);
            const name = layer?.name ?? layerId;
            return (
              <div key={`row-${layerId}`} className="contents">
                <div className="truncate pr-1" title={name}>
                  {name}
                </div>
                {frameIds.map((frameId, index) => {
                  const state = celCellState(doc, layerId, frameId);
                  const active = index === session.activeFrameIndex && layerId === session.activeLayerId;
                  return (
                    <button
                      key={`${layerId}-${frameId}`}
                      type="button"
                      className={cn("frame-cell relative", active && "is-active", state.empty && "is-empty")}
                      title={`${name} · ${index + 1}`}
                      data-frame-index={index}
                      data-layer-id={layerId}
                      onClick={(event) => {
                        if (session.celClipboard) {
                          workspace.pasteCelClipboard(layerId, frameId);
                          return;
                        }
                        workspace.setActiveLayer(layerId);
                        workspace.selectFrameIndex(index, event.shiftKey);
                      }}
                      onContextMenu={(event) => {
                        event.preventDefault();
                        workspace.setActiveFrame(index);
                        workspace.setActiveLayer(layerId);
                        setCelMenu({ x: event.clientX, y: event.clientY, frameIndex: index, layerId });
                      }}
                      onPointerDown={(event) => {
                        if (event.button > 0) return;
                        const startX = event.clientX;
                        const startY = event.clientY;
                        window.clearTimeout(longPressRef.current);
                        const clear = () => {
                          window.clearTimeout(longPressRef.current);
                          window.removeEventListener("pointermove", move);
                          window.removeEventListener("pointerup", clear);
                          window.removeEventListener("pointercancel", clear);
                        };
                        const move = (ev: PointerEvent) => {
                          if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 10) clear();
                        };
                        longPressRef.current = window.setTimeout(() => {
                          clear();
                          workspace.setActiveFrame(index);
                          workspace.setActiveLayer(layerId);
                          setCelMenu({ x: startX, y: startY + 8, frameIndex: index, layerId });
                        }, 400);
                        window.addEventListener("pointermove", move);
                        window.addEventListener("pointerup", clear);
                        window.addEventListener("pointercancel", clear);
                      }}
                    >
                      <canvas
                        className="frame-thumb pixel-art h-full w-full"
                        data-frame-id={frameId}
                        data-layer-id={layerId}
                        width={doc.width}
                        height={doc.height}
                      />
                      {state.linked ? <span className="absolute text-[9px] font-bold">L</span> : null}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      {celMenu ? (
        <div
          data-cel-menu
          role="menu"
          className="fixed z-[80] min-w-[9rem] rounded-md border bg-popover p-1 text-xs shadow-md"
          style={{
            left: Math.min(celMenu.x, window.innerWidth - 160),
            top: Math.min(celMenu.y, window.innerHeight - 120),
          }}
        >
          <button
            type="button"
            className="block w-full rounded px-2 py-1.5 text-left hover:bg-accent"
            onClick={() => {
              workspace.armCelCopy();
              setCelMenu(null);
            }}
          >
            {text.copyCel}
          </button>
          <button
            type="button"
            className="block w-full rounded px-2 py-1.5 text-left hover:bg-accent"
            onClick={() => {
              workspace.linkActiveCel();
              setCelMenu(null);
            }}
          >
            {text.linkCel}
          </button>
          <button
            type="button"
            className="block w-full rounded px-2 py-1.5 text-left hover:bg-accent"
            onClick={() => {
              workspace.unlinkActiveCel();
              setCelMenu(null);
            }}
          >
            {text.unlinkCel}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function TagBar({
  id,
  name,
  from,
  to,
  left,
  widthPct,
  frameCount,
  onUse,
  onCommit,
}: {
  id: string;
  name: string;
  from: number;
  to: number;
  left: number;
  widthPct: number;
  frameCount: number;
  onUse: () => void;
  onCommit: (from: number, to: number) => void;
}) {
  const barRef = useRef<HTMLButtonElement>(null);
  const [draft, setDraft] = useState<{ from: number; to: number } | null>(null);
  const shownFrom = draft?.from ?? from;
  const shownTo = draft?.to ?? to;
  const shownLeft = (Math.min(shownFrom, shownTo) / frameCount) * 100;
  const shownWidth = ((Math.abs(shownTo - shownFrom) + 1) / frameCount) * 100;

  const startResize = (edge: "from" | "to", event: ReactPointerEvent) => {
    if (event.button > 0 || event.pointerType === "touch") return;
    event.preventDefault();
    event.stopPropagation();
    const track = barRef.current?.parentElement;
    if (!track || frameCount < 1) return;
    let nextFrom = from;
    let nextTo = to;
    setDraft({ from, to });
    const move = (ev: PointerEvent) => {
      const trackRect = track.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(0.999, (ev.clientX - trackRect.left) / Math.max(1, trackRect.width)));
      const index = Math.max(0, Math.min(frameCount - 1, Math.floor(ratio * frameCount)));
      if (edge === "from") nextFrom = Math.min(index, nextTo);
      else nextTo = Math.max(index, nextFrom);
      setDraft({ from: nextFrom, to: nextTo });
    };
    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      setDraft(null);
      onCommit(nextFrom, nextTo);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  return (
    <button
      ref={barRef}
      type="button"
      data-tag-id={id}
      className="cel-tag-bar absolute top-0 h-full truncate rounded bg-primary/30 px-1 text-[10px]"
      style={{ left: `${draft ? shownLeft : left}%`, width: `${draft ? shownWidth : widthPct}%` }}
      title={name}
      onClick={onUse}
      onPointerDown={(event) => {
        const bar = barRef.current;
        if (!bar) return;
        const rect = bar.getBoundingClientRect();
        const edge = 10;
        if (event.clientX - rect.left <= edge) startResize("from", event);
        else if (rect.right - event.clientX <= edge) startResize("to", event);
      }}
    >
      <span className="pointer-events-none">{name}</span>
    </button>
  );
}

function Tiny({
  title,
  onClick,
  children,
  pressed,
}: {
  title: string;
  onClick: () => void;
  children: React.ReactNode;
  pressed?: boolean;
}) {
  return (
    <Button
      type="button"
      size="icon-xs"
      variant={pressed ? "default" : "outline"}
      title={title}
      aria-label={title}
      aria-pressed={pressed}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
