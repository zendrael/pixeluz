import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Box,
  Clipboard,
  Contrast,
  Copy,
  FlipHorizontal,
  FlipVertical,
  Paintbrush,
  RotateCw,
  Scissors,
  Scaling,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { optionGroupsFor } from "@/ui/option-groups";
import { text } from "@/ui/i18n";
import type { BayerSize, BrushShape, BucketFill, GradientKind, InkId, SelectMode, SymmetryMode, TileMode } from "@/domain/draw-options";
import { useWorkspace } from "@/ui-react/workspace-context";
import { cn } from "@/lib/utils";

export function OptionsBar() {
  const { workspace, session, tool } = useWorkspace();
  const hasSelection =
    Boolean(session.floating) ||
    (session.selection !== null && session.selection.some((bit) => bit === 1));
  const groups = new Set(optionGroupsFor(tool.id, hasSelection));
  const [freeRotate, setFreeRotate] = useState(15);
  const [freeScale, setFreeScale] = useState(150);
  const fontFile = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (tool.id === "text") void workspace.listSystemFonts();
  }, [tool.id, workspace]);

  return (
    <div className="flex h-8 shrink-0 items-center gap-2 overflow-x-auto border-b bg-background px-2 text-xs">
      <Group id="size" active={groups}>
        <Num label={text.size} value={session.brushSize} min={1} max={32} onChange={(v) => workspace.setBrushSize(v)} />
      </Group>
      <Group id="shape" active={groups}>
        <Sel
          label={text.shape}
          value={session.brushShape}
          onChange={(v) => workspace.setBrushShape(v as BrushShape)}
          options={[
            ["square", text.square],
            ["circle", text.circle],
            ["custom", text.custom],
          ]}
        />
      </Group>
      <Group id="angle" active={groups}>
        <Num label={text.angle} value={session.brushAngle} min={0} max={359} onChange={(v) => workspace.setBrushAngle(v)} />
      </Group>
      <Group id="opacity" active={groups}>
        <Num label={text.opacity} value={session.brushOpacity} min={0} max={255} onChange={(v) => workspace.setBrushOpacity(v)} />
      </Group>
      <Group id="ink" active={groups}>
        <Sel
          label={text.ink}
          value={session.ink}
          onChange={(v) => workspace.setInk(v as InkId)}
          options={[
            ["simple", text.inkSimple],
            ["alpha", text.inkAlpha],
            ["copy", text.inkCopy],
            ["lock-alpha", text.inkLock],
            ["shading", text.inkShade],
          ]}
        />
      </Group>
      <Group id="perfect" active={groups}>
        <label className="flex items-center gap-1 whitespace-nowrap">
          <input
            type="checkbox"
            className="size-3.5 accent-primary"
            checked={session.pixelPerfect}
            onChange={(event) => workspace.setPixelPerfect(event.target.checked)}
          />
          {text.perfect}
        </label>
      </Group>
      <Group id="symmetry" active={groups}>
        <Sel
          label={text.symmetry}
          value={session.symmetry}
          onChange={(v) => workspace.setSymmetry(v as SymmetryMode)}
          options={[
            ["off", text.symmetryOff],
            ["horizontal", text.symmetryH],
            ["vertical", text.symmetryV],
            ["both", text.symmetryBoth],
          ]}
        />
      </Group>
      <Group id="tile" active={groups}>
        <Sel
          label={text.tile}
          value={session.tile}
          onChange={(v) => workspace.setTile(v as TileMode)}
          options={[
            ["off", text.tileOff],
            ["x", "X"],
            ["y", "Y"],
            ["both", text.symmetryBoth],
          ]}
        />
      </Group>
      <Group id="gradient" active={groups}>
        <Sel
          label={text.gradient}
          value={session.gradientKind}
          onChange={(v) => workspace.setGradientKind(v as GradientKind)}
          options={[
            ["linear", text.linear],
            ["radial", text.radial],
          ]}
        />
      </Group>
      <Group id="bucket-fill" active={groups}>
        <Sel
          label={text.bucketFill}
          value={session.bucketFill}
          onChange={(v) => workspace.setBucketFill(v as BucketFill)}
          options={[
            ["solid", text.bucketSolid],
            ["dither", text.bucketDither],
          ]}
        />
      </Group>
      <Group id="bayer" active={groups}>
        <Sel
          label={text.bayer}
          value={String(session.bayer)}
          onChange={(v) => workspace.setBayer(Number(v) as BayerSize)}
          options={[
            ["2", "2×2"],
            ["4", "4×4"],
            ["8", "8×8"],
          ]}
        />
      </Group>
      <Group id="tolerance" active={groups}>
        <Num
          label={text.tolerance}
          value={session.floodTolerance}
          min={0}
          max={255}
          onChange={(v) => workspace.setFloodTolerance(v)}
        />
      </Group>
      <Group id="select" active={groups}>
        <Sel
          label={text.selection}
          value={session.selectMode}
          onChange={(v) => workspace.setSelectMode(v as SelectMode)}
          options={[
            ["replace", text.selectReplace],
            ["add", text.selectAdd],
            ["subtract", text.selectSubtract],
            ["intersect", text.selectIntersect],
          ]}
        />
      </Group>
      <Group id="text" active={groups}>
        <Sel
          label={text.textFont}
          value={session.textFontId}
          onChange={(value) => workspace.setTextFont(value)}
          options={[
            ["bitmap", text.textFontBitmap],
            ...session.textFonts.map((font) => [font.id, font.name] as [string, string]),
          ]}
        />
        <Num
          label={text.size}
          value={session.textSize}
          min={session.textFont.kind === "bitmap" ? 1 : 5}
          max={session.textFont.kind === "bitmap" ? 8 : 64}
          onChange={(value) => workspace.setTextSize(value)}
        />
        {session.textFont.kind === "truetype" ? (
          <label className="flex items-center gap-1 whitespace-nowrap">
            <input
              type="checkbox"
              className="size-3.5 accent-primary"
              checked={session.textAntialias}
              onChange={(event) => workspace.setTextAntialias(event.target.checked)}
            />
            {text.antialias}
          </label>
        ) : null}
        <Button type="button" size="xs" variant="outline" onClick={() => fontFile.current?.click()}>
          {text.loadFont}
        </Button>
        <input
          ref={fontFile}
          type="file"
          accept=".ttf,.otf,font/ttf,font/otf"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void workspace.loadTextFont(file);
          }}
        />
      </Group>
      <Group id="transform" active={groups}>
        <div className="flex items-center gap-0.5">
          <Tiny title={text.flipH} onClick={() => workspace.transformSelection("flip-h")}><FlipHorizontal /></Tiny>
          <Tiny title={text.flipV} onClick={() => workspace.transformSelection("flip-v")}><FlipVertical /></Tiny>
          <Tiny title={text.rotate} onClick={() => workspace.transformSelection("rotate")}><RotateCw /></Tiny>
          <Tiny title={text.scaleUp} onClick={() => workspace.transformSelection("scale-up")}><ArrowUpRight /></Tiny>
          <Tiny title={text.scaleDown} onClick={() => workspace.transformSelection("scale-down")}><ArrowDownLeft /></Tiny>
          <Tiny title={text.expandSelection} onClick={() => workspace.morphActiveSelection("expand")}><Scaling /></Tiny>
          <Tiny title={text.contractSelection} onClick={() => workspace.morphActiveSelection("contract")}><Scaling className="rotate-180" /></Tiny>
          <Tiny title={text.invertSelection} onClick={() => workspace.morphActiveSelection("invert")}><Contrast /></Tiny>
          <Tiny title={text.borderSelection} onClick={() => workspace.morphActiveSelection("border")}><Box /></Tiny>
          <Num label={text.freeRotate} value={freeRotate} min={-180} max={180} onChange={setFreeRotate} width="3.5rem" />
          <Tiny title={text.applyFreeRotate} onClick={() => workspace.freeRotateSelection(freeRotate)}><RotateCw /></Tiny>
          <Num label={text.freeScale} value={freeScale} min={25} max={400} onChange={setFreeScale} width="4rem" />
          <Tiny title={text.applyFreeScale} onClick={() => workspace.freeScaleSelection(freeScale)}><Scaling /></Tiny>
          <Tiny title={text.copySelection} onClick={() => workspace.copySelection()}><Copy /></Tiny>
          <Tiny title={text.cutSelection} onClick={() => workspace.cutSelection()}><Scissors /></Tiny>
          <Tiny title={text.pasteSelection} onClick={() => workspace.pasteClipboard()}><Clipboard /></Tiny>
          <Tiny title={text.deleteSelection} onClick={() => workspace.deleteSelectionContents()}><Trash2 /></Tiny>
          <Tiny title={text.clearSelection} onClick={() => workspace.clearSelection()}><X /></Tiny>
          <Tiny title={text.brushFromSelection} onClick={() => workspace.captureBrush()}><Paintbrush /></Tiny>
        </div>
      </Group>
    </div>
  );
}

function Group({ id, active, children }: { id: string; active: Set<string>; children: ReactNode }) {
  return (
    <div
      data-text-options={id === "text" ? "" : undefined}
      className={cn("flex shrink-0 items-center gap-2", !active.has(id) && "hidden")}
    >
      {children}
    </div>
  );
}

function Num({
  label,
  value,
  min,
  max,
  onChange,
  width = "3.75rem",
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  width?: string;
}) {
  return (
    <label className="flex items-center gap-1 whitespace-nowrap">
      {label}
      <Input
        type="number"
        className="h-6 px-1 text-xs"
        style={{ width }}
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

function Sel({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<[string, string]>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex items-center gap-1 whitespace-nowrap">
      {label}
      <select
        className="h-6 rounded-md border border-input bg-background px-1 text-xs"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map(([v, name]) => (
          <option key={v} value={v}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

function Tiny({ title, onClick, children }: { title: string; onClick: () => void; children: ReactNode }) {
  return (
    <Button type="button" variant="outline" size="icon-xs" title={title} aria-label={title} onClick={onClick}>
      {children}
    </Button>
  );
}
