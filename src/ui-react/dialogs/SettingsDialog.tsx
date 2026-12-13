import { useState } from "react";
import { APP_VERSION } from "@/app/version";
import { MAX_SPRITE_SIZE, MIN_SPRITE_SIZE } from "@/domain/limits";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { applyLocale, currentLocale, isLocale, text, type Locale } from "@/ui/i18n";
import { useDialogs } from "@/ui-react/dialogs/dialog-context";
import { useWorkspace } from "@/ui-react/workspace-context";

type SettingsDialogProps = {
  onLocaleChange: (locale: Locale, reopen?: "settings" | "shortcuts") => void;
};

export function SettingsDialog({ onLocaleChange }: SettingsDialogProps) {
  const { open, closeDialog } = useDialogs();
  const { workspace, session } = useWorkspace();
  const doc = session.doc;
  const [width, setWidth] = useState(doc.width);
  const [height, setHeight] = useState(doc.height);
  const [anchor, setAnchor] = useState("center");
  const [gridW, setGridW] = useState(doc.grid.width);
  const [gridH, setGridH] = useState(doc.grid.height);
  const [rot, setRot] = useState(90);
  const [textValue, setTextValue] = useState("");

  return (
    <Dialog
      open={open === "settings"}
      onOpenChange={(next) => {
        if (!next) {
          closeDialog();
          return;
        }
        setWidth(doc.width);
        setHeight(doc.height);
        setGridW(doc.grid.width);
        setGridH(doc.grid.height);
      }}
    >
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{text.settings}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4 text-sm">
          <label className="space-y-1">
            <span>{text.language}</span>
            <select
              className="h-9 w-full rounded-md border border-input bg-background px-2"
              value={currentLocale()}
              aria-label={text.language}
              onChange={(event) => {
                const value = event.target.value;
                if (!isLocale(value)) return;
                applyLocale(value);
                onLocaleChange(value, "settings");
              }}
            >
              <option value="pt-BR">Português (Brasil)</option>
              <option value="en">English</option>
              <option value="es">Español</option>
            </select>
          </label>
          <section className="space-y-2">
            <h3 className="font-medium">{text.canvasSize}</h3>
            <form
              id="form-canvas"
              className="grid grid-cols-2 gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                workspace.resizeCanvas(width, height, anchor, gridW, gridH);
                closeDialog();
              }}
            >
              <label className="space-y-1">
                <span>{text.width}</span>
                <Input
                  id="canvas-width"
                  type="number"
                  min={MIN_SPRITE_SIZE}
                  max={MAX_SPRITE_SIZE}
                  value={width}
                  required
                  onChange={(event) => setWidth(Number(event.target.value))}
                />
              </label>
              <label className="space-y-1">
                <span>{text.height}</span>
                <Input
                  id="canvas-height"
                  type="number"
                  min={MIN_SPRITE_SIZE}
                  max={MAX_SPRITE_SIZE}
                  value={height}
                  required
                  onChange={(event) => setHeight(Number(event.target.value))}
                />
              </label>
              <label className="col-span-2 space-y-1">
                <span>{text.anchor}</span>
                <select
                  className="h-9 w-full rounded-md border border-input bg-background px-2"
                  value={anchor}
                  onChange={(event) => setAnchor(event.target.value)}
                >
                  <option value="nw">↖</option>
                  <option value="n">↑</option>
                  <option value="ne">↗</option>
                  <option value="w">←</option>
                  <option value="center">⊙</option>
                  <option value="e">→</option>
                  <option value="sw">↙</option>
                  <option value="s">↓</option>
                  <option value="se">↘</option>
                </select>
              </label>
              <h3 className="col-span-2 mt-2 font-medium">{text.grid}</h3>
              <label className="space-y-1">
                <span>{text.width}</span>
                <Input
                  type="number"
                  min={MIN_SPRITE_SIZE}
                  max={MAX_SPRITE_SIZE}
                  value={gridW}
                  required
                  onChange={(event) => setGridW(Number(event.target.value))}
                />
              </label>
              <label className="space-y-1">
                <span>{text.height}</span>
                <Input
                  type="number"
                  min={MIN_SPRITE_SIZE}
                  max={MAX_SPRITE_SIZE}
                  value={gridH}
                  required
                  onChange={(event) => setGridH(Number(event.target.value))}
                />
              </label>
              <p className="col-span-2 text-xs text-muted-foreground">{text.gridHint}</p>
            </form>
            <div className="flex flex-wrap gap-1">
              <Button type="button" size="sm" variant="outline" onClick={() => workspace.cropToSelection()}>
                {text.cropSelection}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => workspace.autocrop()}>
                {text.autocrop}
              </Button>
            </div>
          </section>
          <details className="space-y-3">
            <summary className="cursor-pointer font-medium">{text.moreTools}</summary>
            <div className="mt-3 flex flex-col gap-3">
              <section className="space-y-2">
                <h3 className="font-medium">{text.rotsprite}</h3>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min={-360}
                    max={360}
                    value={rot}
                    aria-label={text.angleDeg}
                    onChange={(event) => setRot(Number(event.target.value))}
                  />
                  <Button type="button" variant="outline" onClick={() => workspace.applyRotSprite(rot)}>
                    {text.rotsprite}
                  </Button>
                </div>
              </section>
              <section className="space-y-2">
                <h3 className="font-medium">{text.textTool}</h3>
                <div className="flex gap-2">
                  <Input
                    type="text"
                    maxLength={64}
                    value={textValue}
                    aria-label={text.textTool}
                    onChange={(event) => setTextValue(event.target.value)}
                  />
                  <Button type="button" variant="outline" onClick={() => workspace.insertText(textValue)}>
                    {text.insertText}
                  </Button>
                </div>
              </section>
              <section className="space-y-2">
                <div className="flex items-center gap-2">
                  <h3 className="me-auto font-medium">{text.slices}</h3>
                  <Button type="button" size="sm" variant="outline" onClick={() => workspace.addSlice()}>
                    {text.addSlice}
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => workspace.exportSlices()}>
                    {text.exportSlices}
                  </Button>
                </div>
                {doc.slices.length === 0 ? (
                  <p className="text-xs text-muted-foreground">{text.noSlices}</p>
                ) : (
                  doc.slices.map((slice) => (
                    <div key={slice.id} className="flex items-center gap-2">
                      <span className="truncate text-xs">{slice.name}</span>
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        className="ms-auto"
                        onClick={() => workspace.deleteSlice(slice.id)}
                      >
                        {text.deleteSlice}
                      </Button>
                    </div>
                  ))
                )}
              </section>
            </div>
          </details>
          <p className="text-xs text-muted-foreground">
            {text.appName} {APP_VERSION}
          </p>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={closeDialog}>
            {text.cancel}
          </Button>
          <Button type="submit" form="form-canvas">
            {text.save}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
