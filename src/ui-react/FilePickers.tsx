import { useEffect, useRef } from "react";
import { fileInputAccept, OPEN_FILE_TYPES, PALETTE_FILE_TYPES } from "@/io/files";
import { useWorkspaceApi } from "@/ui-react/workspace-context";

/** Hidden file inputs for browsers without File System Access API. */
export function FilePickers() {
  const workspace = useWorkspaceApi();
  const openRef = useRef<HTMLInputElement>(null);
  const paletteRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    workspace.setLegacyFilePickers({
      pickOpen: () => openRef.current?.click(),
      pickPalette: () => paletteRef.current?.click(),
    });
    return () => workspace.setLegacyFilePickers(null);
  }, [workspace]);

  return (
    <>
      <input
        ref={openRef}
        id="file-input"
        type="file"
        className="sr-only"
        accept={fileInputAccept(OPEN_FILE_TYPES)}
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void workspace.openFile(file);
        }}
      />
      <input
        ref={paletteRef}
        id="palette-file"
        type="file"
        className="sr-only"
        accept={fileInputAccept(PALETTE_FILE_TYPES)}
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void workspace.readPaletteFile(file);
        }}
      />
    </>
  );
}
