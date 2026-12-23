import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react";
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
const WorkspaceApiCtx = createContext<Workspace | null>(null);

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

  return (
    <WorkspaceApiCtx.Provider value={workspace}>
      <WorkspaceCtx.Provider value={value}>{children}</WorkspaceCtx.Provider>
    </WorkspaceApiCtx.Provider>
  );
}

/** Re-renders on every workspace change. Prefer `useWorkspaceSelector` or `useWorkspaceApi` in new code. */
export function useWorkspace(): WorkspaceValue {
  const value = useContext(WorkspaceCtx);
  if (!value) throw new Error("useWorkspace outside WorkspaceProvider");
  return value;
}

/** The workspace itself, for calling actions. Never re-renders on changes. */
export function useWorkspaceApi(): Workspace {
  const workspace = useContext(WorkspaceApiCtx);
  if (!workspace) throw new Error("useWorkspaceApi outside WorkspaceProvider");
  return workspace;
}

/**
 * Re-renders only when `select` returns a different value (`Object.is`).
 * The selector must return primitives or references the workspace already holds.
 */
export function useWorkspaceSelector<T>(select: (workspace: Workspace) => T): T {
  const workspace = useWorkspaceApi();
  const subscribe = useCallback(
    (listener: () => void) => {
      const stopMain = workspace.subscribe(listener);
      const stopHover = workspace.subscribeHover(listener);
      return () => {
        stopMain();
        stopHover();
      };
    },
    [workspace],
  );
  const snapshot = () => select(workspace);
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
