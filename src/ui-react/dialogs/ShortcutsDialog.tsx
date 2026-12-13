import { bindingOrder, formatChord, type BindingId } from "@/input/shortcuts";
import { TOOL_META } from "@/tools/catalog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { text } from "@/ui/i18n";
import { useDialogs } from "@/ui-react/dialogs/dialog-context";
import { useWorkspace } from "@/ui-react/workspace-context";

export function ShortcutsDialog() {
  const { open, closeDialog } = useDialogs();
  const { workspace } = useWorkspace();

  return (
    <Dialog open={open === "shortcuts"} onOpenChange={(next) => !next && closeDialog()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{text.shortcuts}</DialogTitle>
        </DialogHeader>
        <p className="text-xs text-muted-foreground">{text.shortcutHold}</p>
        <div className="mt-2 flex flex-col gap-1">
          {bindingOrder().map((id) => {
            const busy = id === workspace.captureId;
            const chord = busy ? text.shortcutBusy : formatChord(workspace.bindings[id]);
            return (
              <div key={id} className="flex items-center gap-2">
                <span className="me-auto text-sm">{bindingLabel(id)}</span>
                <kbd className="rounded border bg-muted px-1.5 py-0.5 text-xs">{chord}</kbd>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => workspace.beginShortcutCapture(id)}
                >
                  {text.shortcutCapture}
                </Button>
              </div>
            );
          })}
        </div>
        <Button type="button" size="sm" variant="outline" className="mt-3" onClick={() => workspace.resetShortcuts()}>
          {text.shortcutReset}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

function bindingLabel(id: BindingId): string {
  const tool = TOOL_META.find((item) => item.id === id);
  if (tool) return text[tool.labelKey];
  if (id === "undo") return text.undo;
  if (id === "redo") return text.redo;
  if (id === "save") return text.save;
  if (id === "new") return text.newSprite;
  if (id === "play") return text.play;
  if (id === "prev-frame") return text.prevFrame;
  if (id === "next-frame") return text.nextFrame;
  if (id === "copy") return text.copySelection;
  if (id === "cut") return text.cutSelection;
  if (id === "paste") return text.pasteSelection;
  if (id === "select-all") return text.selectAll;
  if (id === "deselect") return text.deselect;
  if (id === "delete-selection") return text.deleteSelection;
  if (id === "swap-colors") return text.swapColors;
  return id;
}
