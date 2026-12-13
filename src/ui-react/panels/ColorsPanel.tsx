import { useMemo, useState } from "react";
import { ArrowLeftRight } from "lucide-react";
import { rgbaToCss, rgbaToHex, rgbToHsv } from "@/domain/color";
import type { ColorMode, Rgba } from "@/domain/types";
import type { FilterKind } from "@/domain/filters";
import { PALETTE_PRESETS, presetIdFor } from "@/domain/palettes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { paletteCredit } from "@/ui/preview-draw";
import { text } from "@/ui/i18n";
import { useWorkspace } from "@/ui-react/workspace-context";
import { cn } from "@/lib/utils";

export function ColorsPanel() {
  const { workspace, session } = useWorkspace();
  const [lospec, setLospec] = useState("");
  const [filterKind, setFilterKind] = useState<FilterKind>("invert");
  const [brightness, setBrightness] = useState(0);
  const [contrast, setContrast] = useState(0);
  const [hue, setHue] = useState(0);
  const [saturation, setSaturation] = useState(0);
  const [tolerance, setTolerance] = useState(0);

  const credit = useMemo(() => {
    const preset = presetIdFor(session.doc.palette);
    if (preset) return paletteCredit(preset);
    return workspace.lospecNote && workspace.lospecNote.text ? workspace.lospecNote.text : "";
  }, [session.doc.palette, workspace.lospecNote]);

  const filterParams = () => ({
    kind: filterKind,
    brightness,
    contrast,
    hue,
    saturation,
    tolerance,
    outline: { ...session.foreground },
    from: { ...session.background },
    to: { ...session.foreground },
  });

  return (
    <div className="color-panel space-y-2 p-2 text-xs">
      <h2 className="text-sm font-medium">{text.colors}</h2>
      <div className="prop-table">
        <Row label={text.colorMode}>
          <select
            className="h-7 w-full rounded-md border border-input bg-background px-1"
            value={session.doc.colorMode}
            aria-label={text.colorMode}
            onChange={(event) => workspace.setColorMode(event.target.value as ColorMode)}
          >
            <option value="rgba">{text.modeRgba}</option>
            <option value="indexed">{text.modeIndexed}</option>
            <option value="grayscale">{text.modeGrayscale}</option>
          </select>
        </Row>
        <Row label={text.foreground}>
          <ColorEditors
            color={session.foreground}
            label={text.foreground}
            onHex={(hex) => workspace.setColorFromHex("fg", hex)}
            onChannel={(channel, value) => workspace.setColorChannel("fg", channel, value)}
          />
        </Row>
        <Row label={text.background}>
          <ColorEditors
            color={session.background}
            label={text.background}
            onHex={(hex) => workspace.setColorFromHex("bg", hex)}
            onChannel={(channel, value) => workspace.setColorChannel("bg", channel, value)}
          />
        </Row>
      </div>
      <div className="flex flex-wrap gap-1">
        <Button type="button" size="xs" variant="outline" onClick={() => workspace.swapColors()}>
          <ArrowLeftRight className="size-3" /> {text.swapColors}
        </Button>
        <Button type="button" size="xs" variant="outline" onClick={() => workspace.addPaletteColor()}>
          {text.addColor}
        </Button>
        <Button type="button" size="xs" variant="outline" onClick={() => workspace.replacePaletteColor()}>
          {text.replaceColor}
        </Button>
        <Button type="button" size="xs" variant="outline" onClick={() => workspace.removePaletteColor()}>
          {text.removeColor}
        </Button>
        <Button type="button" size="xs" variant="outline" onClick={() => workspace.clearBackground()}>
          {text.clearBackground}
        </Button>
      </div>
      <div className="flex flex-wrap gap-1">
        {session.doc.palette.map((color, index) => (
          <button
            key={index}
            type="button"
            className={cn("swatch", index === workspace.selectedPalette && "is-selected", color.a === 0 && "opacity-40")}
            style={{ background: color.a === 0 ? "transparent" : rgbaToCss(color) }}
            aria-label={rgbaToHex(color)}
            onClick={(event) => workspace.pickPalette(index, event.shiftKey ? "bg" : "fg")}
          />
        ))}
      </div>
      <div className="prop-table">
        <Row label={text.presets}>
          <select
            className="h-7 w-full rounded-md border border-input bg-background px-1"
            value={presetIdFor(session.doc.palette)}
            aria-label={text.presets}
            onChange={(event) => {
              if (event.target.value) workspace.loadPalettePreset(event.target.value);
            }}
          >
            <option value="">{text.paletteCustom}</option>
            {PALETTE_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.id === "sweetie16" ? "Sweetie 16" : preset.id === "db32" ? "DB32" : "Endesga 32"}
              </option>
            ))}
          </select>
        </Row>
      </div>
      {credit ? <p className="text-muted-foreground">{credit}</p> : null}
      <div className="prop-table">
        <Row label={text.lospec}>
          <div className="flex flex-wrap gap-1">
            <Input
              className="h-7 min-w-[8rem] flex-1 text-xs"
              value={lospec}
              placeholder={text.lospecPlaceholder}
              aria-label={text.lospecUrl}
              onChange={(event) => setLospec(event.target.value)}
            />
            <Button type="button" size="xs" variant="outline" onClick={() => void workspace.importLospec(lospec)}>
              {text.importPalette}
            </Button>
            <Button type="button" size="xs" variant="outline" onClick={() => void workspace.importPaletteFile()}>
              {text.importPaletteFile}
            </Button>
            <Button type="button" size="xs" variant="outline" onClick={() => workspace.exportPalette()}>
              {text.exportPalette}
            </Button>
          </div>
        </Row>
      </div>
      <div className="prop-table">
        <Row label={text.filters}>
          <select
            className="h-7 w-full rounded-md border border-input bg-background px-1"
            value={filterKind}
            aria-label={text.filters}
            onChange={(event) => {
              setFilterKind(event.target.value as FilterKind);
              workspace.previewFilter({ ...filterParams(), kind: event.target.value as FilterKind });
            }}
          >
            <option value="invert">{text.filterInvert}</option>
            <option value="brightness">{text.filterBrightness}</option>
            <option value="hue">{text.filterHue}</option>
            <option value="outline">{text.filterOutline}</option>
            <option value="replace">{text.filterReplace}</option>
          </select>
        </Row>
        <Row label={text.brightness}>
          <Num value={brightness} min={-100} max={100} onChange={(v) => { setBrightness(v); workspace.previewFilter({ ...filterParams(), brightness: v }); }} />
        </Row>
        <Row label={text.contrast}>
          <Num value={contrast} min={-100} max={100} onChange={(v) => { setContrast(v); workspace.previewFilter({ ...filterParams(), contrast: v }); }} />
        </Row>
        <Row label={text.hue}>
          <Num value={hue} min={-180} max={180} onChange={(v) => { setHue(v); workspace.previewFilter({ ...filterParams(), hue: v }); }} />
        </Row>
        <Row label={text.saturation}>
          <Num value={saturation} min={-100} max={100} onChange={(v) => { setSaturation(v); workspace.previewFilter({ ...filterParams(), saturation: v }); }} />
        </Row>
        <Row label={text.tolerance}>
          <Num value={tolerance} min={0} max={255} onChange={(v) => { setTolerance(v); workspace.previewFilter({ ...filterParams(), tolerance: v }); }} />
        </Row>
      </div>
      <div className="flex flex-wrap gap-1">
        <Button type="button" size="xs" variant="outline" onClick={() => workspace.applyFilter(filterParams())}>
          {text.applyFilter}
        </Button>
        <Button type="button" size="xs" variant="outline" onClick={() => workspace.clearFilterPreview()}>
          {text.cancel}
        </Button>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="prop-row">
      <span className="prop-label">{label}</span>
      <div>{children}</div>
    </div>
  );
}

function Num({ value, min, max, onChange }: { value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <Input
      type="number"
      className="h-7 w-20 text-xs"
      min={min}
      max={max}
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
    />
  );
}

function ColorEditors({
  color,
  label,
  onHex,
  onChannel,
}: {
  color: Rgba;
  label: string;
  onHex: (hex: string) => void;
  onChannel: (channel: "a" | "h" | "s" | "v", value: number) => void;
}) {
  const [h, s, v] = rgbToHsv(color.r, color.g, color.b);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <input
          type="color"
          className="h-7 w-10 cursor-pointer rounded border border-input bg-transparent p-0.5"
          value={rgbaToHex(color)}
          aria-label={label}
          onChange={(event) => onHex(event.target.value)}
        />
        <label className="flex items-center gap-1 whitespace-nowrap">
          {text.opacity}
          <Input
            type="number"
            className="h-7 w-[4.5rem] text-xs"
            min={0}
            max={255}
            value={color.a}
            aria-label={`${label} alpha`}
            onChange={(event) => onChannel("a", Number(event.target.value))}
          />
        </label>
      </div>
      <div className="flex flex-wrap gap-1">
        {(
          [
            ["h", h, 360],
            ["s", s, 100],
            ["v", v, 100],
          ] as const
        ).map(([channel, value, max]) => (
          <label key={channel} className="flex items-center gap-1">
            {channel.toUpperCase()}
            <Input
              type="number"
              className="h-7 w-16 text-xs"
              min={0}
              max={max}
              value={Math.round(value)}
              onChange={(event) => onChannel(channel, Number(event.target.value))}
            />
          </label>
        ))}
      </div>
    </div>
  );
}
