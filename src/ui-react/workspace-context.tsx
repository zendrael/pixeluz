import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
import type { Workspace } from "@/app/workspace";
import type { EditorSession } from "@/app/session";
import type { Tool } from "@/tools/tool";

type WorkspaceValue = {
  workspace: Workspace;
  revision: number;
  session: EditorSession;
  tool: Tool;
};

const WorkspaceCtx = createContext<WorkspaceValue | null>(null);

export function WorkspaceProvider({
  workspace,
  children,
}: {
  workspace: Workspace;
  children: ReactNode;
}) {
  const revision = useSyncExternalStore(
    (listener) => workspace.subscribe(listener),
    () => workspace.revision,
    () => workspace.revision,
  );

  const value = useMemo<WorkspaceValue>(
    () => ({
      workspace,
      revision,
      session: workspace.session,
      tool: workspace.tool,
    }),
    [workspace, revision],
  );

  return <WorkspaceCtx.Provider value={value}>{children}</WorkspaceCtx.Provider>;
}

export function useWorkspace(): WorkspaceValue {
  const value = useContext(WorkspaceCtx);
  if (!value) throw new Error("useWorkspace outside WorkspaceProvider");
  return value;
}
