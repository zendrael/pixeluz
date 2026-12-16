import { useEffect, useRef } from "react";
import { Viewport } from "@/render/viewport";
import { useWorkspace } from "@/ui-react/workspace-context";

export function SpriteCanvas() {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<Viewport | null>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const { workspace, revision, session, tool } = useWorkspace();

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

  useEffect(() => {
    if (tool.id === "text" && session.textOpen) fieldRef.current?.focus();
  }, [tool.id, session.textOpen, revision]);

  return (
    <div className="relative h-full w-full min-h-0 min-w-0">
      <div ref={hostRef} className="viewport-host h-full w-full min-h-0 min-w-0" />
      {tool.id === "text" && session.textOpen ? (
        <textarea
          ref={fieldRef}
          aria-label="text"
          className="absolute z-10 h-8 w-40 resize-none opacity-0"
          style={{
            left: Math.max(0, session.panX + session.textX * session.zoom),
            top: Math.max(0, session.panY + session.textY * session.zoom),
          }}
          value={session.textValue}
          onChange={(event) => {
            workspace.session.setTextValue(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              workspace.session.commitText();
            } else if (event.key === "Escape") {
              event.preventDefault();
              workspace.session.cancelText();
            }
          }}
        />
      ) : null}
    </div>
  );
}
