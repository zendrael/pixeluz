import type { EditorSession } from "./session";
import type { LoadedProject } from "../io/project-json";
import { bytesToBlob } from "../io/bytes";
import { downloadBlob, filePickerAvailable, pickAndSave, type FilePickerType } from "../io/files";
import { text } from "../ui/i18n";

export function projectOf(session: EditorSession): LoadedProject {
  return {
    sprite: session.doc,
    foreground: session.foreground,
    background: session.background,
  };
}

export type SaveBytesFlash = (message: string, tone?: "ok" | "danger") => void;

/** Save bytes via the file picker, falling back to a direct download. */
export async function saveBytes(
  bytes: Uint8Array,
  filename: string,
  mime: string,
  types: FilePickerType[],
  flash: SaveBytesFlash,
): Promise<boolean> {
  const blob = bytesToBlob(bytes, mime);
  try {
    if (!filePickerAvailable()) {
      downloadBlob(blob, filename);
      return true;
    }
    const result = await pickAndSave(blob, filename, types);
    if (result === "unavailable") {
      downloadBlob(blob, filename);
      return true;
    }
    if (result === "saved") {
      flash(text.fileSaved);
      return true;
    }
    return false;
  } catch (error) {
    flash(error instanceof Error ? error.message : text.saveFailed, "danger");
    return false;
  }
}
