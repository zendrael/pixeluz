import type { BayerSize, BrushShape, BucketFill, GradientKind, InkId, SelectMode, SymmetryMode, TileMode } from "../domain/draw-options";
import type { BlendMode, ColorMode, LoopDirection, Rgba } from "../domain/types";
import { cropImage, sliceKeyAt } from "../domain/slices";
import { TRANSPARENT, hexToRgba, hsvToRgb, rgbToHsv } from "../domain/color";
import { DEFAULT_BACKGROUND, DEFAULT_FOREGROUND, createSprite as makeSprite } from "../domain/factory";
import { downloadBlob, downloadDataUrl, filePickerAvailable, OPEN_FILE_TYPES, PALETTE_FILE_TYPES, pickFile, pngDataUrl, PROJECT_FILE_TYPES, safeFilename } from "../io/files";
import { readAse, writeAse, isAseFile } from "../io/ase";
import { isImageFile, readImageSprite } from "../io/image-file";
import { writeGif } from "../io/gif";
import { encodePng } from "../io/png";
import { atlasJson, buildSpriteSheet } from "../io/sheet";
import { zipStored } from "../io/zip";
import type { FilterKind, FilterOptions } from "../domain/filters";
import { fetchLospecPalette, lospecSlug, paletteToHex, parsePaletteFile, type PaletteFile } from "../io/palette-exchange";
import { deserializeProject, serializeProject } from "../io/project-json";
import { deleteProject, listProjects, loadProject, saveProject, saveRecovery, type ProjectSummary, type RecoveryView } from "../storage/db";
import {
  bindingOwner,
  chordFromEvent,
  isBindingId,
  loadBindings,
  resetBindings,
  saveBindings,
  type BindingId,
  type Bindings,
  type Shortcut,
} from "../input/shortcuts";
import { createTools } from "../tools/create-tools";
import type { Tool, ToolId } from "../tools/tool";
import { text } from "../ui/i18n";
import { askConfirm } from "../ui/dialog";
import { PALETTE_PRESETS, samePalette } from "../domain/palettes";
import { EditorSession, type ChangeKind } from "./session";
import { projectOf, saveBytes } from "./file-actions";

export interface WorkspaceBoot {
  sessions?: EditorSession[];
  activeIndex?: number;
  toolId?: ToolId;
  recovered?: boolean;
  reopen?: "settings" | "shortcuts";
}

export interface ViewportHandle {
  fit(): void;
  syncCursor(): void;
  setSpaceHeld(down: boolean): void;
  draw(): void;
}

/** Hidden `<input type="file">` fallback when File System Access API is unavailable. */
export interface LegacyFilePickers {
  pickOpen(): void;
  pickPalette(): void;
}

export type FlashTone = "ok" | "danger";

export type FlashState = {
  message: string;
  tone: FlashTone;
};

export type FilterParams = {
  kind: FilterKind;
} & FilterOptions;

export type WorkspaceListener = () => void;

function stronger(current: ChangeKind, next: ChangeKind): ChangeKind {
  const rank: Record<ChangeKind, number> = { canvas: 0, chrome: 1, document: 2 };
  return rank[current] >= rank[next] ? current : next;
}

export class Workspace {
  readonly sessions: EditorSession[];
  activeIndex: number;
  readonly tools: Map<ToolId, Tool>;
  tool: Tool;
  bindings: Bindings = loadBindings();
  selectedPalette = 0;
  lospecNote: { colors: Rgba[]; text: string; name: string } | null = null;
  hover: { x: number; y: number } | null = null;
  captureId: BindingId | null = null;
  revision = 0;
  viewport: ViewportHandle | null = null;
  legacyFilePickers: LegacyFilePickers | null = null;

  private readonly listeners = new Set<WorkspaceListener>();
  private readonly hoverListeners = new Set<WorkspaceListener>();
  private readonly stops: Array<() => void> = [];
  private readonly abort = new AbortController();
  private onChange: ((kind: ChangeKind) => void) | undefined;
  private pending: ChangeKind | null = null;
  private frame = 0;
  private hoverFrame = 0;
  private recoveryWritten: { key: string; jsons: string[] } | null = null;
  private readonly jsonCache = new WeakMap<EditorSession, { doc: EditorSession["doc"]; stamp: number; json: string }>();
  private autosaveTimer = 0;
  private flashTimer = 0;
  private flashState: FlashState | null = null;
  readonly reopen: WorkspaceBoot["reopen"];

  constructor(boot?: WorkspaceBoot, onChange?: (kind: ChangeKind) => void) {
    this.sessions = boot?.sessions && boot.sessions.length > 0 ? boot.sessions : [new EditorSession()];
    this.activeIndex = Math.max(0, Math.min(boot?.activeIndex ?? 0, this.sessions.length - 1));
    this.tools = createTools();
    const pencil = this.tools.get("pencil");
    if (!pencil) throw new Error("Ferramenta ausente");
    this.tool = boot?.toolId ? (this.tools.get(boot.toolId) ?? pencil) : pencil;
    this.onChange = onChange;
    this.reopen = boot?.reopen;
    for (const session of this.sessions) this.watch(session);
    this.bindLifecycle();
    this.autosaveTimer = window.setInterval(() => void this.autosave(), 4000);
    if (boot?.recovered) this.flash(text.recovered);
    this.queue("document");
  }

  get session(): EditorSession {
    return this.sessions[this.activeIndex] ?? this.sessions[0]!;
  }

  setViewport(handle: ViewportHandle | null): void {
    this.viewport = handle;
  }

  setLegacyFilePickers(pickers: LegacyFilePickers | null): void {
    this.legacyFilePickers = pickers;
  }

  subscribe(listener: WorkspaceListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  bump(): void {
    this.revision += 1;
    for (const listener of this.listeners) listener();
  }

  handoff(): { sessions: EditorSession[]; activeIndex: number; toolId: ToolId } {
    return { sessions: this.sessions, activeIndex: this.activeIndex, toolId: this.tool.id };
  }

  dispose(): void {
    this.abort.abort();
    if (this.frame) cancelAnimationFrame(this.frame);
    if (this.hoverFrame) cancelAnimationFrame(this.hoverFrame);
    this.frame = 0;
    this.hoverFrame = 0;
    this.pending = null;
    for (const stop of this.stops) stop();
    this.stops.length = 0;
    window.clearInterval(this.autosaveTimer);
    window.clearTimeout(this.flashTimer);
    for (const session of this.sessions) session.pausePlayback();
    this.listeners.clear();
    this.hoverListeners.clear();
    this.viewport = null;
  }

  persistForUpdate(): Promise<void> {
    return this.autosave();
  }

  flash(message: string, tone: FlashTone = "ok"): void {
    this.flashState = { message, tone };
    window.clearTimeout(this.flashTimer);
    this.flashTimer = window.setTimeout(() => {
      this.flashState = null;
      this.bump();
    }, 2600);
    this.bump();
  }

  getFlash(): FlashState | null {
    return this.flashState;
  }

  setHover(point: { x: number; y: number } | null): void {
    if (point?.x === this.hover?.x && point?.y === this.hover?.y) return;
    this.hover = point;
    if (this.hoverFrame) return;
    this.hoverFrame = requestAnimationFrame(() => {
      this.hoverFrame = 0;
      for (const listener of this.hoverListeners) listener();
    });
  }

  /** Hover has its own channel so moving the pointer does not re-render every panel. */
  subscribeHover(listener: WorkspaceListener): () => void {
    this.hoverListeners.add(listener);
    return () => {
      this.hoverListeners.delete(listener);
    };
  }

  setTool(id: ToolId): void {
    const tool = this.tools.get(id);
    if (!tool || tool === this.tool) return;
    this.tool.onCancel();
    this.tool = tool;
    this.viewport?.syncCursor();
    this.viewport?.draw();
    this.bump();
  }

  undo(): void {
    if (!this.tool.undoStep?.()) this.session.undo();
  }

  redo(): void {
    this.session.redo();
  }

  onShortcut(action: Shortcut): void {
    switch (action.type) {
      case "tool":
        this.setTool(action.tool);
        break;
      case "undo":
        this.undo();
        break;
      case "redo":
        this.redo();
        break;
      case "save":
        void this.save();
        break;
      case "play":
        this.togglePlay();
        break;
      case "frame":
        this.session.stepFrame(action.delta);
        break;
      case "swap-colors":
        this.session.swapColors();
        break;
      case "copy":
        this.session.copySelection();
        break;
      case "cut":
        this.session.cutSelection();
        break;
      case "paste":
        this.session.pasteClipboard();
        break;
      case "select-all":
        this.session.selectAll();
        break;
      case "deselect":
        this.session.clearSelection();
        break;
      case "delete-selection":
        this.session.deleteSelectionContents();
        break;
      case "space":
        this.viewport?.setSpaceHeld(action.down);
        break;
      default:
        break;
    }
  }

  beginShortcutCapture(id: BindingId): void {
    this.captureId = id;
    this.bump();
  }

  cancelShortcutCapture(): void {
    this.captureId = null;
    this.bump();
  }

  resetShortcuts(): void {
    this.bindings = resetBindings();
    this.captureId = null;
    this.bump();
  }

  onShortcutCapture(event: KeyboardEvent): void {
    if (!this.captureId) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Escape") {
      this.captureId = null;
      this.bump();
      return;
    }
    const chord = chordFromEvent(event);
    if (!chord) return;
    if (bindingOwner(this.bindings, chord, this.captureId)) {
      this.flash(text.shortcutUsed, "danger");
      return;
    }
    this.bindings = { ...this.bindings, [this.captureId]: chord };
    saveBindings(this.bindings);
    this.captureId = null;
    this.bump();
  }

  setCaptureFromDataset(value: string | undefined): void {
    if (isBindingId(value)) {
      this.captureId = value;
      this.bump();
    }
  }

  async createSprite(width: number, height: number): Promise<boolean> {
    if (this.session.dirty && !(await askConfirm(text.discard))) return false;
    try {
      const sprite = makeSprite(width, height);
      this.session.replaceDocument(sprite, { ...DEFAULT_FOREGROUND }, { ...DEFAULT_BACKGROUND });
      this.selectedPalette = 0;
      this.viewport?.fit();
      return true;
    } catch (error) {
      this.flash(error instanceof Error ? error.message : text.openFailed, "danger");
      return false;
    }
  }

  async save(): Promise<void> {
    try {
      await saveProject(projectOf(this.session));
      this.session.markClean();
      await saveRecovery(this.sessions.map((session) => projectOf(session)), this.activeIndex, this.recoveryViews());
      this.flash(text.saved);
    } catch (error) {
      this.flash(error instanceof Error ? error.message : text.saveFailed, "danger");
    }
  }

  downloadProject(): void {
    const session = this.session;
    const edit = session.editStamp();
    const json = serializeProject(projectOf(session));
    void saveBytes(
      new TextEncoder().encode(json),
      `${safeFilename(session.doc.name)}.pixeluz.json`,
      "application/json",
      PROJECT_FILE_TYPES,
      (message, tone) => this.flash(message, tone),
    ).then((saved) => {
      if (!saved) return;
      session.noteProjectDownloaded(edit);
      this.bump();
    });
  }

  exportPng(): void {
    try {
      downloadDataUrl(
        pngDataUrl(this.session.exportFrame()),
        `${safeFilename(this.session.doc.name)}-${this.session.activeFrameIndex + 1}.png`,
      );
    } catch (error) {
      this.flash(error instanceof Error ? error.message : text.saveFailed, "danger");
    }
  }

  exportGif(): void {
    const name = safeFilename(this.session.doc.name);
    const bytes = writeGif(this.session.exportAnimation());
    void saveBytes(bytes, `${name}.gif`, "image/gif", [{ description: "GIF", accept: { "image/gif": [".gif"] } }], (message, tone) => this.flash(message, tone));
  }

  async exportVideo(scale: 1 | 2 | 4 | 8): Promise<void> {
    const name = safeFilename(this.session.doc.name);
    try {
      const { encodeAnimation } = await import("../io/video-encode");
      const encoded = await encodeAnimation(this.session.exportAnimation({ tagRange: true }), {
        scale,
        background: this.session.background,
      });
      if (!encoded) {
        this.flash(text.videoCodec, "danger");
        return;
      }
      const label = encoded.extension === ".mp4" ? "MP4" : "WebM";
      void saveBytes(encoded.bytes, `${name}${encoded.extension}`, encoded.mime, [{
        description: label,
        accept: { [encoded.mime]: [encoded.extension] },
      }], (message, tone) => this.flash(message, tone));
    } catch (error) {
      this.flash(error instanceof Error ? error.message : text.videoCodec, "danger");
    }
  }

  exportSequence(): void {
    const name = safeFilename(this.session.doc.name);
    const zip = zipStored(
      this.session.exportAnimation().map((frame, index) => ({
        name: `${name}-${String(index + 1).padStart(3, "0")}.png`,
        data: encodePng(frame.image),
      })),
    );
    void saveBytes(zip, `${name}-png.zip`, "application/zip", [{ description: "ZIP", accept: { "application/zip": [".zip"] } }], (message, tone) => this.flash(message, tone));
  }

  exportSheet(): void {
    const name = safeFilename(this.session.doc.name);
    const sheet = buildSpriteSheet(this.session.exportAnimation());
    const zip = zipStored([
      { name: `${name}.png`, data: encodePng(sheet.image) },
      { name: `${name}.json`, data: new TextEncoder().encode(atlasJson(`${name}.png`, sheet)) },
    ]);
    void saveBytes(zip, `${name}-sheet.zip`, "application/zip", [{ description: "ZIP", accept: { "application/zip": [".zip"] } }], (message, tone) => this.flash(message, tone));
  }

  exportSlices(): void {
    if (this.session.doc.slices.length === 0) {
      this.flash(text.noSlices, "danger");
      return;
    }
    const name = safeFilename(this.session.doc.name);
    const frames = this.session.exportAnimation();
    const files = this.session.doc.slices.flatMap((slice) =>
      frames.flatMap((frame, index) => {
        const key = sliceKeyAt(slice, index);
        if (!key) return [];
        return [{ name: `${name}-${safeFilename(slice.name)}-${String(index + 1).padStart(3, "0")}.png`, data: encodePng(cropImage(frame.image, key.x, key.y, key.width, key.height)) }];
      }),
    );
    void saveBytes(zipStored(files), `${name}-slices.zip`, "application/zip", [{ description: "ZIP", accept: { "application/zip": [".zip"] } }], (message, tone) => this.flash(message, tone));
  }

  exportAse(): void {
    const name = safeFilename(this.session.doc.name);
    void saveBytes(writeAse(this.session.doc), `${name}.aseprite`, "application/octet-stream", [
      { description: "Aseprite", accept: { "application/octet-stream": [".aseprite", ".ase"] } },
    ], (message, tone) => this.flash(message, tone));
  }

  applyFilter(params: FilterParams): void {
    const { kind, ...options } = params;
    this.session.applyFilter(kind, options);
    this.session.setPreview(null);
  }

  previewFilter(params: FilterParams): void {
    const { kind, ...options } = params;
    this.session.previewFilter(kind, options);
  }

  clearFilterPreview(): void {
    this.session.setPreview(null);
  }

  resizeCanvas(width: number, height: number, anchor: string, gridWidth: number, gridHeight: number): void {
    this.session.resizeCanvas(width, height, anchor);
    this.session.setGrid(gridWidth, gridHeight);
    this.viewport?.fit();
  }

  cropToSelection(): void {
    if (!this.session.cropToSelection()) this.flash(text.needsSelection, "danger");
    else this.viewport?.fit();
  }

  autocrop(): void {
    this.session.autocrop();
    this.viewport?.fit();
  }

  applyRotSprite(degrees: number): void {
    this.session.applyRotSprite(degrees);
  }

  insertText(value: string): void {
    this.session.insertText(value);
  }

  setTextFont(id: string): void {
    this.session.setTextFont(id);
  }

  setTextSize(value: number): void {
    this.session.setTextSize(value);
  }

  setTextAntialias(value: boolean): void {
    this.session.setTextAntialias(value);
  }

  async loadTextFont(file: File): Promise<void> {
    const family = `pixeluz-font-${this.session.textFonts.length + 1}`;
    const face = new FontFace(family, await file.arrayBuffer());
    await face.load();
    document.fonts.add(face);
    this.session.addTextFont(file.name.replace(/\.(ttf|otf)$/i, ""), family);
  }

  async listSystemFonts(): Promise<void> {
    const query = (window as Window & { queryLocalFonts?: () => Promise<Array<{ family: string }>> }).queryLocalFonts;
    if (!query) return;
    try {
      const fonts = await query();
      const seen = new Set(this.session.textFonts.map((font) => font.family));
      for (const font of fonts) {
        if (seen.has(font.family)) continue;
        seen.add(font.family);
        this.session.textFonts = [...this.session.textFonts, { id: `sys-${font.family}`, name: font.family, family: font.family }];
      }
      this.bump();
    } catch {
      // Permission denied or unsupported: file load remains available.
    }
  }

  async browseOpen(): Promise<void> {
    try {
      if (filePickerAvailable()) {
        const file = await pickFile(OPEN_FILE_TYPES);
        if (file) await this.openFile(file);
        return;
      }
      this.legacyFilePickers?.pickOpen();
    } catch (error) {
      this.flash(error instanceof Error ? error.message : text.openFailed, "danger");
    }
  }

  async openFile(file: File): Promise<void> {
    if (this.session.dirty && !(await askConfirm(text.discard))) return;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (isAseFile(bytes)) {
        const sprite = await readAse(bytes);
        const trimmed = file.name.replace(/\.(aseprite|ase)$/i, "").trim();
        if (trimmed) sprite.name = trimmed;
        this.session.replaceDocument(sprite, { ...DEFAULT_FOREGROUND }, { ...DEFAULT_BACKGROUND });
        this.selectedPalette = 0;
        this.viewport?.fit();
        this.flash(text.opened);
        return;
      }
      if (isImageFile(bytes)) {
        const sprite = await readImageSprite(bytes, file.name);
        this.session.replaceDocument(sprite, { ...DEFAULT_FOREGROUND }, { ...DEFAULT_BACKGROUND });
        this.selectedPalette = 0;
        this.viewport?.fit();
        this.flash(text.opened);
        return;
      }
      const project = deserializeProject(new TextDecoder().decode(bytes));
      this.session.replaceDocument(project.sprite, project.foreground, project.background);
      this.selectedPalette = 0;
      this.viewport?.fit();
      this.flash(text.opened);
    } catch (error) {
      this.flash(error instanceof Error ? error.message : text.openFailed, "danger");
    }
  }

  async openStored(id: string): Promise<void> {
    if (this.session.dirty && !(await askConfirm(text.discard))) return;
    try {
      const project = await loadProject(id);
      this.session.replaceDocument(project.sprite, project.foreground, project.background);
      this.selectedPalette = 0;
      this.viewport?.fit();
      this.flash(text.opened);
    } catch (error) {
      this.flash(error instanceof Error ? error.message : text.openFailed, "danger");
    }
  }

  async removeStored(id: string): Promise<void> {
    if (!(await askConfirm(text.deleteConfirm))) return;
    try {
      await deleteProject(id);
      this.bump();
    } catch (error) {
      this.flash(error instanceof Error ? error.message : text.saveFailed, "danger");
    }
  }

  listStoredProjects(): Promise<ProjectSummary[]> {
    return listProjects();
  }

  async importLospec(slugOrUrl: string): Promise<void> {
    const slug = lospecSlug(slugOrUrl);
    if (!slug) {
      this.flash(text.lospecInvalid, "danger");
      return;
    }
    try {
      this.applyImportedPalette(await fetchLospecPalette(slug), true);
    } catch {
      this.flash(text.lospecFailed, "danger");
    }
  }

  async importPaletteFile(): Promise<void> {
    try {
      if (filePickerAvailable()) {
        const file = await pickFile(PALETTE_FILE_TYPES);
        if (file) await this.readPaletteFile(file);
        return;
      }
      this.legacyFilePickers?.pickPalette();
    } catch (error) {
      this.flash(error instanceof Error ? error.message : text.paletteInvalid, "danger");
    }
  }

  async readPaletteFile(file: File): Promise<void> {
    const parsed = parsePaletteFile(await file.text());
    if (!parsed) {
      this.flash(text.paletteInvalid, "danger");
      return;
    }
    this.applyImportedPalette(parsed, false);
  }

  applyImportedPalette(file: PaletteFile, fromLospec: boolean): void {
    if (file.colors.length < 1 || file.colors.length > 256) {
      this.flash(text.paletteSize, "danger");
      return;
    }
    const colors = file.colors.map((color) => ({ ...color }));
    this.lospecNote = { colors, name: file.name, text: this.paletteNote(file, fromLospec) };
    this.session.loadPalette(colors);
    this.selectedPalette = 0;
    this.flash(text.paletteImported);
  }

  exportPalette(): void {
    const colors = this.session.doc.palette;
    const named = this.lospecNote && samePalette(this.lospecNote.colors, colors) ? this.lospecNote.name : "";
    const filename = `${safeFilename(named || this.session.doc.name)}.hex`;
    downloadBlob(new Blob([paletteToHex(colors)], { type: "text/plain" }), filename);
  }

  addTab(): void {
    this.session.pausePlayback();
    const session = new EditorSession();
    this.sessions.push(session);
    this.watch(session);
    this.activeIndex = this.sessions.length - 1;
    this.selectedPalette = 0;
    this.flush("document");
    this.viewport?.fit();
    void this.persistWorkspace();
  }

  async closeTab(index: number = this.activeIndex): Promise<void> {
    const session = this.sessions[index];
    if (!session) return;
    if (session.dirty && !(await askConfirm(text.closeTabConfirm))) return;
    session.pausePlayback();
    this.sessions.splice(index, 1);
    if (this.sessions.length === 0) {
      const fresh = new EditorSession();
      this.sessions.push(fresh);
      this.watch(fresh);
      this.activeIndex = 0;
    } else if (index < this.activeIndex) this.activeIndex -= 1;
    else if (this.activeIndex >= this.sessions.length) this.activeIndex = this.sessions.length - 1;
    this.selectedPalette = 0;
    this.flush("document");
    this.viewport?.fit();
    void this.persistWorkspace();
  }

  switchTab(index: number): void {
    if (!this.sessions[index] || index === this.activeIndex) return;
    this.session.pausePlayback();
    this.activeIndex = index;
    this.selectedPalette = 0;
    this.flush("document");
    this.viewport?.fit();
  }

  setDocName(name: string): void {
    this.session.setName(name);
  }

  setForeground(color: Rgba): void {
    this.session.setForeground(color);
  }

  setBackground(color: Rgba): void {
    this.session.setBackground(color);
  }

  setColorFromHex(role: "fg" | "bg", hex: string): void {
    const current = role === "bg" ? this.session.background : this.session.foreground;
    const color = hexToRgba(hex, current.a);
    if (role === "bg") this.session.setBackground(color);
    else this.session.setForeground(color);
  }

  setColorChannel(role: "fg" | "bg", channel: "a" | "h" | "s" | "v", value: number): void {
    const current = role === "bg" ? this.session.background : this.session.foreground;
    let next = { ...current };
    if (channel === "a") next.a = Math.max(0, Math.min(255, Math.round(value)));
    else {
      const [h, s, v] = rgbToHsv(current.r, current.g, current.b);
      const hsv = { h, s, v, [channel]: value };
      const [r, g, b] = hsvToRgb(hsv.h, hsv.s, hsv.v);
      next = { r, g, b, a: current.a };
    }
    if (role === "bg") this.session.setBackground(next);
    else this.session.setForeground(next);
  }

  pickPalette(index: number, which: "fg" | "bg"): void {
    const color = this.session.doc.palette[index];
    if (!color) return;
    this.selectedPalette = index;
    if (which === "fg") this.session.setForeground({ ...color });
    else this.session.setBackground({ ...color });
  }

  addPaletteColor(): void {
    this.session.addPaletteColor({ ...this.session.foreground });
    this.selectedPalette = this.session.doc.palette.length - 1;
  }

  replacePaletteColor(): void {
    this.session.setPaletteColor(this.selectedPalette, { ...this.session.foreground });
  }

  removePaletteColor(): void {
    this.session.removePaletteColor(this.selectedPalette);
    this.clampPalette();
  }

  clearBackground(): void {
    this.session.setBackground({ ...TRANSPARENT });
  }

  swapColors(): void {
    this.session.swapColors();
  }

  loadPalettePreset(id: string): void {
    const preset = PALETTE_PRESETS.find((item) => item.id === id);
    if (preset) this.session.loadPalette(preset.colors.map((color) => ({ ...color })));
  }

  setBrushSize(value: number): void {
    this.session.setBrushSize(value);
  }

  setBrushAngle(value: number): void {
    this.session.setBrushAngle(value);
  }

  setBrushOpacity(value: number): void {
    this.session.setBrushOpacity(value);
  }

  setFloodTolerance(value: number): void {
    this.session.setFloodTolerance(value);
  }

  setPixelPerfect(value: boolean): void {
    this.session.setPixelPerfect(value);
  }

  setBrushShape(value: BrushShape): void {
    this.session.setBrushShape(value);
  }

  setInk(value: InkId): void {
    this.session.setInk(value);
  }

  setSymmetry(value: SymmetryMode): void {
    this.session.setSymmetry(value);
  }

  setTile(value: TileMode): void {
    this.session.setTile(value);
  }

  setGradientKind(value: GradientKind): void {
    this.session.setGradientKind(value);
  }

  setBayer(value: BayerSize): void {
    this.session.setBayer(value);
  }

  setBucketFill(value: BucketFill): void {
    this.session.setBucketFill(value);
  }

  setSelectMode(value: SelectMode): void {
    this.session.setSelectMode(value);
  }

  setLayerOpacity(value: number): void {
    this.session.setLayerOpacity(value);
  }

  setCelOpacity(value: number): void {
    this.session.setCelOpacity(value);
  }

  setCelOffset(x: number, y: number): void {
    this.session.setCelOffset(x, y);
  }

  setLayerBlend(value: BlendMode): void {
    this.session.setLayerBlend(value);
  }

  setColorMode(value: ColorMode): void {
    this.session.setColorMode(value);
  }

  setTileDrawMode(value: "tiles" | "pixels"): void {
    this.session.setTileDrawMode(value);
  }

  setTilePixelMode(value: "manual" | "auto" | "stack"): void {
    this.session.setTilePixelMode(value);
  }

  setOnion(before: number, after: number): void {
    this.session.setOnion(before, after);
  }

  setOnionOpacityBefore(percent: number): void {
    this.session.setOnionStyle({ opacityBefore: percent / 100 });
  }

  setOnionOpacityAfter(percent: number): void {
    this.session.setOnionStyle({ opacityAfter: percent / 100 });
  }

  setOnionTintBefore(hex: string): void {
    this.session.setOnionStyle({ tintBefore: hexToRgba(hex) });
  }

  setOnionTintAfter(hex: string): void {
    this.session.setOnionStyle({ tintAfter: hexToRgba(hex) });
  }

  updateTagName(id: string, name: string): void {
    this.session.updateTag(id, { name });
  }

  updateTagFrom(id: string, from: number): void {
    this.session.updateTag(id, { from });
  }

  updateTagTo(id: string, to: number): void {
    this.session.updateTag(id, { to });
  }

  updateTagRange(id: string, from: number, to: number): void {
    this.session.updateTag(id, { from, to });
  }

  updateTagDirection(id: string, direction: LoopDirection): void {
    this.session.updateTag(id, { direction });
  }

  renameLayer(id: string, name: string): void {
    this.session.renameLayer(id, name);
  }

  setFrameDuration(ms: number): void {
    this.session.setFrameDuration(ms);
  }

  togglePixelGrid(): void {
    this.session.togglePixelGrid();
  }

  fitView(): void {
    this.viewport?.fit();
  }

  togglePlay(): void {
    if (this.session.floating) this.session.stampFloating();
    else this.session.togglePlayback();
  }

  addFrame(empty: boolean): void {
    this.session.addFrame(empty);
  }

  deleteActiveFrame(): void {
    this.session.deleteActiveFrame();
  }

  setActiveFrame(index: number): void {
    this.session.setActiveFrame(index);
  }

  stepFrame(delta: number): void {
    this.session.stepFrame(delta);
  }

  selectFrameIndex(index: number, extend = false): void {
    this.session.selectFrameIndex(index, { extend });
  }

  setActiveLayer(id: string): void {
    this.session.setActiveLayer(id);
  }

  toggleLayer(id: string): void {
    this.session.setActiveLayer(id);
    this.session.toggleLayer(id);
  }

  toggleLayerLock(id: string): void {
    this.session.setActiveLayer(id);
    this.session.toggleLayerLock(id);
  }

  toggleGroupCollapsed(id: string): void {
    this.session.toggleGroupCollapsed(id);
  }

  addLayer(kind: "image" | "group" | "reference" | "tilemap"): void {
    if (!this.session.addLayer(kind)) this.flash(text.layerLimit, "danger");
  }

  deleteActiveLayer(): void {
    this.session.deleteActiveLayer();
  }

  moveLayer(delta: 1 | -1): void {
    this.session.moveLayer(delta);
  }

  transformSelection(op: "flip-h" | "flip-v" | "rotate" | "scale-up" | "scale-down"): void {
    this.session.transformSelection(op);
  }

  morphActiveSelection(op: "expand" | "contract" | "invert" | "border"): void {
    this.session.morphActiveSelection(op);
  }

  freeRotateSelection(degrees: number): void {
    this.session.freeRotateSelection(degrees);
  }

  freeScaleSelection(percent: number): void {
    this.session.freeScaleSelection(percent);
  }

  copySelection(): void {
    this.session.copySelection();
  }

  cutSelection(): void {
    this.session.cutSelection();
  }

  pasteClipboard(): void {
    this.session.pasteClipboard();
  }

  clearSelection(): void {
    this.session.clearSelection();
  }

  deleteSelectionContents(): void {
    this.session.deleteSelectionContents();
  }

  captureBrush(): void {
    if (!this.session.captureBrush()) this.flash(text.brushNeedsSelection, "danger");
  }

  linkActiveCel(): void {
    this.session.linkActiveCel();
  }

  unlinkActiveCel(): void {
    this.session.unlinkActiveCel();
  }

  moveActiveFrame(delta: 1 | -1): void {
    this.session.moveActiveFrame(delta);
  }

  reversePlaybackRange(): void {
    this.session.reversePlaybackRange();
  }

  copyCelsToNext(): void {
    this.session.copyCelsToNext();
  }

  armCelCopy(): void {
    this.session.armCelCopy();
    this.flash(text.pasteCelHint);
  }

  pasteCelClipboard(layerId: string, frameId: string): void {
    this.session.pasteCelClipboard(layerId, frameId);
  }

  toggleOnionPreset(): void {
    this.session.toggleOnionPreset();
  }

  toggleOnionCurrentLayerOnly(): void {
    this.session.setOnionCurrentLayerOnly(!this.session.onionCurrentLayerOnly);
  }

  toggleFrameRangeMode(): void {
    this.session.setFrameRangeMode(!this.session.frameRangeMode);
  }

  addTag(): void {
    this.session.addTag();
  }

  applyTagToSelection(tagId: string): void {
    this.session.applyTagToSelection(tagId);
  }

  deleteTag(tagId: string): void {
    this.session.deleteTag(tagId);
  }

  useTag(tagId: string): void {
    const tag = this.session.doc.tags.find((item) => item.id === tagId);
    if (tag) this.session.setActiveFrame(Math.min(tag.from, tag.to));
  }

  addSlice(): void {
    this.session.addSlice();
  }

  deleteSlice(sliceId: string): void {
    this.session.deleteSlice(sliceId);
  }

  setSelectedTile(index: number): void {
    this.session.setSelectedTile(index);
  }

  clearCelClipboardAndFrameSelection(): void {
    this.session.clearCelClipboard();
    this.session.clearFrameSelection();
    this.session.setFrameRangeMode(false);
  }

  async autosave(): Promise<void> {
    const dirty = this.sessions.filter((session) => session.dirty);
    try {
      for (const session of dirty) {
        await saveProject(projectOf(session), this.projectJson(session));
        session.markClean();
      }
      await this.writeRecovery();
    } catch {
      /* o próximo ciclo tenta de novo */
    }
  }

  private projectJson(session: EditorSession): string {
    const stamp = session.editStamp();
    const cached = this.jsonCache.get(session);
    if (cached?.stamp === stamp && cached.doc === session.doc) return cached.json;
    const json = serializeProject(projectOf(session));
    this.jsonCache.set(session, { doc: session.doc, stamp, json });
    return json;
  }

  private async writeRecovery(): Promise<void> {
    const views = this.recoveryViews();
    const jsons = this.sessions.map((session) => this.projectJson(session));
    const key = JSON.stringify([this.activeIndex, views]);
    const last = this.recoveryWritten;
    if (last && last.key === key && last.jsons.length === jsons.length && last.jsons.every((json, index) => json === jsons[index])) return;
    await saveRecovery(jsons, this.activeIndex, views);
    this.recoveryWritten = { key, jsons };
  }

  private recoveryViews(): RecoveryView[] {
    return this.sessions.map((session) => ({
      frameIndex: session.activeFrameIndex,
      layerId: session.activeLayerId,
      onionBefore: session.onionBefore,
      onionAfter: session.onionAfter,
      onionCurrentLayerOnly: session.onionCurrentLayerOnly,
    }));
  }

  private async persistWorkspace(): Promise<void> {
    try {
      await this.writeRecovery();
    } catch {
      /* segue sem a cópia de recuperação */
    }
  }

  private paletteNote(file: PaletteFile, fromLospec: boolean): string {
    if (file.name && file.author) {
      const line = text.lospecCredit.replaceAll("{name}", file.name).replaceAll("{author}", file.author);
      return fromLospec ? `${line} Lospec.` : line;
    }
    if (file.name) return fromLospec ? `${file.name}. Lospec.` : file.name;
    return fromLospec ? "Lospec." : "";
  }

  private clampPalette(): void {
    if (this.selectedPalette >= this.session.doc.palette.length) {
      this.selectedPalette = Math.max(0, this.session.doc.palette.length - 1);
    }
  }

  private watch(session: EditorSession): void {
    this.stops.push(session.subscribe((kind) => {
      if (session === this.session) this.queue(kind);
    }));
  }

  private queue(kind: ChangeKind): void {
    this.pending = this.pending ? stronger(this.pending, kind) : kind;
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      const next = this.pending ?? "canvas";
      this.pending = null;
      this.frame = 0;
      this.flush(next);
    });
  }

  private flush(kind: ChangeKind): void {
    this.viewport?.draw();
    this.viewport?.syncCursor();
    this.clampPalette();
    this.bump();
    this.onChange?.(kind);
  }

  private bindLifecycle(): void {
    const signal = this.abort.signal;
    window.addEventListener("beforeunload", (event) => {
      if (!this.sessions.some((item) => item.dirty)) return;
      event.preventDefault();
      event.returnValue = "";
    }, { signal });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") void this.autosave();
    }, { signal });
    window.addEventListener("keyup", (event) => {
      if (event.key === " ") this.viewport?.setSpaceHeld(false);
    }, { signal });
  }
}
