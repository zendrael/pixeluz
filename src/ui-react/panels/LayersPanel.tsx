import { useMemo } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Grid3x3,
  Image,
  Layers,
  Lock,
  LockOpen,
  Plus,
  Trash2,
} from "lucide-react";
import { findCel, findLayer } from "@/domain/sprite";
import type { BlendMode } from "@/domain/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { blendLabels, text } from "@/ui/i18n";
import { useWorkspace } from "@/ui-react/workspace-context";
import { cn } from "@/lib/utils";

export function LayersPanel() {
  const { workspace, session, revision } = useWorkspace();
  const doc = session.doc;
  const active = findLayer(doc, session.activeLayerId);
  const cel = findCel(doc, session.activeLayerId, session.activeFrameId);

  const visibleLayers = useMemo(() => {
    const hidden = new Set<string>();
    for (const layer of doc.layers) {
      let parentId = layer.parentId;
      const seen = new Set<string>();
      while (parentId && !seen.has(parentId)) {
        seen.add(parentId);
        if (session.collapsedGroups.has(parentId)) {
          hidden.add(layer.id);
          break;
        }
        parentId = doc.layers.find((item) => item.id === parentId)?.parentId ?? null;
      }
    }
    return [...doc.layers].reverse().filter((layer) => !hidden.has(layer.id));
  }, [doc.layers, session.collapsedGroups, revision]);

  const depthOf = (layerId: string): number => {
    const layer = doc.layers.find((item) => item.id === layerId);
    let depth = 0;
    let parentId = layer?.parentId ?? null;
    const seen = new Set<string>();
    while (parentId && !seen.has(parentId) && depth < 8) {
      seen.add(parentId);
      depth += 1;
      parentId = doc.layers.find((item) => item.id === parentId)?.parentId ?? null;
    }
    return depth;
  };

  return (
    <div className="space-y-2 p-2 text-xs">
      <div className="flex items-center gap-1">
        <h2 className="me-auto text-sm font-medium">{text.layers}</h2>
        <Tiny title={text.addLayer} onClick={() => workspace.addLayer("image")}><Plus /></Tiny>
        <Tiny title={text.addGroup} onClick={() => workspace.addLayer("group")}><Layers /></Tiny>
        <Tiny title={text.addReference} onClick={() => workspace.addLayer("reference")}><Image /></Tiny>
        <Tiny title={text.addTilemap} onClick={() => workspace.addLayer("tilemap")}><Grid3x3 /></Tiny>
        <Tiny title={text.deleteLayer} onClick={() => workspace.deleteActiveLayer()}><Trash2 /></Tiny>
        <Tiny title={text.layerUp} onClick={() => workspace.moveLayer(1)}><ArrowUp /></Tiny>
        <Tiny title={text.layerDown} onClick={() => workspace.moveLayer(-1)}><ArrowDown /></Tiny>
      </div>
      <div className="flex max-h-[min(40vh,18rem)] flex-col gap-0.5 overflow-y-auto">
        {visibleLayers.map((layer) => {
          const kind =
            layer.kind === "group"
              ? text.kindGroup
              : layer.kind === "reference"
                ? text.kindReference
                : layer.kind === "tilemap"
                  ? text.kindTiles
                  : "";
          const pad = depthOf(layer.id);
          return (
            <div
              key={layer.id}
              className={cn(
                "flex items-center gap-1 rounded px-1 py-0.5",
                layer.id === session.activeLayerId && "bg-accent",
              )}
              style={{ paddingLeft: `${0.25 + pad * 0.75}rem` }}
              onClick={() => workspace.setActiveLayer(layer.id)}
            >
              {layer.kind === "group" ? (
                <Tiny
                  title={session.collapsedGroups.has(layer.id) ? text.expandGroup : text.collapseGroup}
                  onClick={() => workspace.toggleGroupCollapsed(layer.id)}
                >
                  {session.collapsedGroups.has(layer.id) ? <ChevronRight /> : <ChevronDown />}
                </Tiny>
              ) : null}
              <Tiny
                title={layer.visible ? text.hideLayer : text.showLayer}
                onClick={() => workspace.toggleLayer(layer.id)}
              >
                {layer.visible ? <Eye /> : <EyeOff />}
              </Tiny>
              <Tiny
                title={layer.locked ? text.unlockLayer : text.lockLayer}
                onClick={() => workspace.toggleLayerLock(layer.id)}
              >
                {layer.locked ? <Lock /> : <LockOpen />}
              </Tiny>
              <Input
                className="h-6 flex-1 text-xs"
                value={layer.name}
                aria-label={text.renameLayer}
                onChange={(event) => workspace.renameLayer(layer.id, event.target.value)}
                onClick={(event) => event.stopPropagation()}
              />
              {kind ? <span className="text-muted-foreground">{kind}</span> : null}
            </div>
          );
        })}
      </div>
      {active?.kind === "tilemap" ? (
        <>
          <div className="prop-table">
            <div className="prop-row">
              <span className="prop-label">{text.drawTiles}</span>
              <select
                className="h-7 rounded-md border border-input bg-background px-1"
                value={session.tileDrawMode}
                onChange={(event) => workspace.setTileDrawMode(event.target.value as "tiles" | "pixels")}
              >
                <option value="tiles">{text.drawTiles}</option>
                <option value="pixels">{text.drawPixels}</option>
              </select>
            </div>
            <div className="prop-row">
              <span className="prop-label">{text.drawPixels}</span>
              <select
                className="h-7 rounded-md border border-input bg-background px-1"
                value={session.tilePixelMode}
                onChange={(event) => workspace.setTilePixelMode(event.target.value as "manual" | "auto" | "stack")}
              >
                <option value="manual">{text.tileManual}</option>
                <option value="auto">{text.tileAuto}</option>
                <option value="stack">{text.tileStack}</option>
              </select>
            </div>
          </div>
          <div className="flex flex-wrap gap-1">
            {(doc.tilesets.find((item) => item.id === active.tilesetId)?.tiles ?? []).map((tile, index) => (
              <button
                key={index}
                type="button"
                className={cn("swatch", index === session.selectedTile && "is-selected")}
                aria-label={String(index)}
                onClick={() => workspace.setSelectedTile(index)}
                style={
                  index === 0
                    ? undefined
                    : {
                        backgroundImage: `url(${tileDataUrl(tile.width, tile.height, tile.data, session.pixelVersion)})`,
                        backgroundSize: "cover",
                      }
                }
              />
            ))}
          </div>
        </>
      ) : null}
      <div className="prop-table">
        <div className="prop-row">
          <span className="prop-label">{text.layerOpacity}</span>
          <Input
            type="number"
            className="h-7 w-20 text-xs"
            min={0}
            max={255}
            value={active?.opacity ?? 255}
            onChange={(event) => workspace.setLayerOpacity(Number(event.target.value))}
          />
        </div>
        <div className="prop-row">
          <span className="prop-label">{text.blend}</span>
          <select
            className="h-7 rounded-md border border-input bg-background px-1"
            value={active?.blendMode ?? "normal"}
            onChange={(event) => workspace.setLayerBlend(event.target.value as BlendMode)}
          >
            {blendLabels().map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div className="prop-row">
          <span className="prop-label">{text.celX}</span>
          <Input
            type="number"
            className="h-7 w-20 text-xs"
            value={cel?.x ?? 0}
            onChange={(event) => workspace.setCelOffset(Number(event.target.value), cel?.y ?? 0)}
          />
        </div>
        <div className="prop-row">
          <span className="prop-label">{text.celY}</span>
          <Input
            type="number"
            className="h-7 w-20 text-xs"
            value={cel?.y ?? 0}
            onChange={(event) => workspace.setCelOffset(cel?.x ?? 0, Number(event.target.value))}
          />
        </div>
        <div className="prop-row">
          <span className="prop-label">{text.celOpacity}</span>
          <Input
            type="number"
            className="h-7 w-20 text-xs"
            min={0}
            max={255}
            value={cel?.opacity ?? 255}
            onChange={(event) => workspace.setCelOpacity(Number(event.target.value))}
          />
        </div>
      </div>
      <div className="flex flex-wrap gap-1">
        <Button type="button" size="xs" variant="outline" onClick={() => workspace.linkActiveCel()}>
          {text.linkCel}
        </Button>
        <Button type="button" size="xs" variant="outline" onClick={() => workspace.unlinkActiveCel()}>
          {text.unlinkCel}
        </Button>
      </div>
    </div>
  );
}

function Tiny({ title, onClick, children }: { title: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <Button
      type="button"
      size="icon-xs"
      variant="outline"
      title={title}
      aria-label={title}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
    >
      {children}
    </Button>
  );
}

const tileUrls = new WeakMap<Uint8ClampedArray, { version: number; url: string }>();

function tileDataUrl(width: number, height: number, data: Uint8ClampedArray, version: number): string {
  const cached = tileUrls.get(data);
  if (cached?.version === version) return cached.url;
  const url = renderTileUrl(width, height, data);
  tileUrls.set(data, { version, url });
  return url;
}

function renderTileUrl(width: number, height: number, data: Uint8ClampedArray): string {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  ctx.putImageData(new ImageData(new Uint8ClampedArray(data), width, height), 0, 0);
  return canvas.toDataURL();
}
