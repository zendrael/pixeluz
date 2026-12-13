import { useEffect, useState } from "react";
import type { ProjectSummary } from "@/storage/db";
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

export function OpenDialog() {
  const { open, closeDialog } = useDialogs();
  const { workspace, revision } = useWorkspace();
  const [projects, setProjects] = useState<ProjectSummary[]>([]);

  useEffect(() => {
    if (open !== "open") return;
    void workspace.listStoredProjects().then(setProjects).catch(() => setProjects([]));
  }, [open, workspace, revision]);

  return (
    <Dialog open={open === "open"} onOpenChange={(next) => !next && closeDialog()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{text.openTitle}</DialogTitle>
        </DialogHeader>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-medium">{text.stored}</h3>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              void workspace.browseOpen().then(() => closeDialog());
            }}
          >
            {text.browse}
          </Button>
        </div>
        <div className="flex max-h-64 flex-col gap-1 overflow-y-auto">
          {projects.length === 0 ? (
            <p className="text-sm text-muted-foreground">{text.emptyProjects}</p>
          ) : (
            projects.map((project) => (
              <div key={project.id} className="flex items-center gap-2 rounded border px-2 py-1">
                <button
                  type="button"
                  className="min-w-0 flex-1 truncate text-left text-sm hover:underline"
                  onClick={() => {
                    void workspace.openStored(project.id).then(() => closeDialog());
                  }}
                >
                  {project.name}
                </button>
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => void workspace.removeStored(project.id)}
                >
                  {text.deleteStored}
                </Button>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
