import { useEffect, useRef } from "react";
import { Viewport } from "@/render/viewport";
import { useWorkspace } from "@/ui-react/workspace-context";

export function SpriteCanvas() {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<Viewport | null>(null);
  const { workspace, revision } = useWorkspace();

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const viewport = new Viewport(
      host,
      () => workspace.session,
      () => workspace.tool,
      (point) => workspace.setHover(point),
    );
    viewportRef.current = viewport;
    workspace.setViewport({
      fit: () => viewport.fit(),
      syncCursor: () => viewport.syncCursor(),
      setSpaceHeld: (down) => viewport.setSpaceHeld(down),
      draw: () => viewport.draw(),
    });
    viewport.fit();
    viewport.draw();
    return () => {
      workspace.setViewport(null);
      viewport.dispose();
      viewportRef.current = null;
      host.replaceChildren();
    };
  }, [workspace]);

  useEffect(() => {
    viewportRef.current?.draw();
  }, [revision]);

  return <div ref={hostRef} className="viewport-host h-full w-full min-h-0 min-w-0" />;
}
