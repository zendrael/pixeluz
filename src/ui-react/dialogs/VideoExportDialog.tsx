import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { text } from "@/ui/i18n";
import { useDialogs } from "@/ui-react/dialogs/dialog-context";
import { useWorkspaceApi } from "@/ui-react/workspace-context";

export function VideoExportDialog() {
  const { open, closeDialog } = useDialogs();
  const workspace = useWorkspaceApi();
  const [scale, setScale] = useState<1 | 2 | 4 | 8>(4);

  return (
    <Dialog open={open === "video"} onOpenChange={(next) => !next && closeDialog()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{text.videoTitle}</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void workspace.exportVideo(scale).then(() => closeDialog());
          }}
        >
          <label className="block space-y-1 text-sm">
            <span>{text.videoScale}</span>
            <select
              className="h-9 w-full rounded-md border border-input bg-background px-2"
              value={scale}
              onChange={(event) => setScale(Number(event.target.value) as 1 | 2 | 4 | 8)}
            >
              <option value={1}>1×</option>
              <option value={2}>2×</option>
              <option value={4}>4×</option>
              <option value={8}>8×</option>
            </select>
          </label>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={closeDialog}>
              {text.cancel}
            </Button>
            <Button type="submit">{text.exportMenu}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
