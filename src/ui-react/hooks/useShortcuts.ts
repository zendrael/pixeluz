import { useEffect } from "react";
import { matchShortcut, typingTarget } from "@/input/shortcuts";
import type { Workspace } from "@/app/workspace";
import { useDialogs } from "@/ui-react/dialogs/dialog-context";

export function useShortcuts(workspace: Workspace): void {
  const { openDialog } = useDialogs();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (workspace.captureId) {
        workspace.onShortcutCapture(event);
        return;
      }

      if (event.key === "Escape" && !typingTarget(event.target)) {
        if (workspace.session.celClipboard || workspace.session.frameSelectionBounds() || workspace.session.frameRangeMode) {
          workspace.clearCelClipboardAndFrameSelection();
          event.preventDefault();
          return;
        }
      }

      if (!typingTarget(event.target) && workspace.tool.onKey?.(event)) {
        event.preventDefault();
        return;
      }

      const action = matchShortcut(event, workspace.bindings);
      if (!action) return;
      event.preventDefault();
      if (workspace.session.strokeOpen && action.type !== "space") return;

      if (action.type === "new") {
        openDialog("new");
        return;
      }

      workspace.onShortcut(action);
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (workspace.captureId) return;
      if (event.key !== " ") return;
      const action = matchShortcut(event, workspace.bindings);
      if (!action) return;
      workspace.onShortcut(action);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [workspace, openDialog]);
}
