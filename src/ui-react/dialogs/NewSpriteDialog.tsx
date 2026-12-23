import { useState } from "react";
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
import { text } from "@/ui/i18n";
import { useDialogs } from "@/ui-react/dialogs/dialog-context";
import { useWorkspaceApi } from "@/ui-react/workspace-context";

export function NewSpriteDialog() {
  const { open, closeDialog } = useDialogs();
  const workspace = useWorkspaceApi();
  const [width, setWidth] = useState(32);
  const [height, setHeight] = useState(32);

  return (
    <Dialog open={open === "new"} onOpenChange={(next) => !next && closeDialog()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{text.newTitle}</DialogTitle>
        </DialogHeader>
        <form
          className="grid grid-cols-2 gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void workspace.createSprite(width, height).then((ok) => {
              if (ok) closeDialog();
            });
          }}
        >
          <label className="space-y-1 text-sm">
            <span>{text.width}</span>
            <Input
              type="number"
              min={MIN_SPRITE_SIZE}
              max={MAX_SPRITE_SIZE}
              value={width}
              required
              onChange={(event) => setWidth(Number(event.target.value))}
            />
          </label>
          <label className="space-y-1 text-sm">
            <span>{text.height}</span>
            <Input
              type="number"
              min={MIN_SPRITE_SIZE}
              max={MAX_SPRITE_SIZE}
              value={height}
              required
              onChange={(event) => setHeight(Number(event.target.value))}
            />
          </label>
          <DialogFooter className="col-span-2">
            <Button type="button" variant="outline" onClick={closeDialog}>
              {text.cancel}
            </Button>
            <Button type="submit">{text.create}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
