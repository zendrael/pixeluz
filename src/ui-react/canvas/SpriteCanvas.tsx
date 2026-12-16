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

  useEffect(() => {
    if (tool.id !== "text" || !session.textOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (hostRef.current?.contains(target)) return;
      if (target instanceof Element && target.closest("[data-text-options], textarea[aria-label='text']")) return;
      if (workspace.session.textOpen) workspace.session.commitText();
    };
    const onPointerUp = () => {
      workspace.tool.onUp({
        session: workspace.session,
        spriteX: workspace.session.textX,
        spriteY: workspace.session.textY,
        canvasX: 0,
        canvasY: 0,
        button: 0,
        buttons: 0,
        shift: false,
        alt: false,
        pressure: 0,
        pointerType: "mouse",
        clicks: 1,
      });
    };
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
    };
  }, [session.textOpen, tool.id, workspace]);

  return (
    <div className="relative h-full w-full min-h-0 min-w-0">
      <div ref={hostRef} className="viewport-host h-full w-full min-h-0 min-w-0" />
      {tool.id === "text" && session.textOpen ? (
        <textarea
          ref={fieldRef}
          aria-label="text"
          className="pointer-events-none absolute z-10 h-8 w-40 resize-none opacity-0"
          style={{
            left: Math.max(0, session.panX + session.textX * session.zoom),
            top: Math.max(0, session.panY + session.textY * session.zoom),
          }}
          defaultValue=""
          onInput={(event) => {
            workspace.session.setTextValue(event.currentTarget.value);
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
