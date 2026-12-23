import type { BayerSize, BrushShape, BucketFill, GradientKind, InkId, SelectMode, SymmetryMode, TileMode } from "../domain/draw-options";
import { isPaintable } from "../domain/sprite";
import type { ImageBuffer, PixelChange, Rgba, SpriteDocument } from "../domain/types";
import type { Region } from "../render/composite";

export interface EditorApi {
  readonly doc: SpriteDocument;
  readonly foreground: Rgba;
  readonly background: Rgba;
  readonly activeFrameId: string;
  readonly activeLayerId: string;
  readonly zoom: number;
  readonly panX: number;
  readonly panY: number;
  readonly brushSize: number;
  readonly brushShape: BrushShape;
  readonly brushAngle: number;
  readonly brushOpacity: number;
  readonly customBrush: ImageBuffer | null;
  readonly ink: InkId;
  readonly pixelPerfect: boolean;
  readonly symmetry: SymmetryMode;
  readonly tile: TileMode;
  readonly gradientKind: GradientKind;
  readonly bayer: BayerSize;
  readonly bucketFill: BucketFill;
  readonly selectMode: SelectMode;
  readonly floodTolerance: number;
  readonly selection: Uint8Array | null;
  readonly floating: { image: ImageBuffer; mask: Uint8Array; x: number; y: number } | null;
  composite(): ImageBuffer;
  setForeground(color: Rgba): void;
  setBackground(color: Rgba): void;
  commitPixels(layerId: string, frameId: string, changes: PixelChange[], alreadyApplied: boolean): void;
  setPreview(image: ImageBuffer | null): void;
  setSelection(mask: Uint8Array | null): void;
  liftSelection(keepSource: boolean): boolean;
  moveFloating(dx: number, dy: number): boolean;
  stampFloating(): boolean;
  invalidateCanvas(region?: Region): void;
  setView(zoom: number, panX: number, panY: number): void;
  zoomAt(canvasX: number, canvasY: number, direction: 1 | -1): void;
  panBy(dx: number, dy: number): void;
  pausePlayback(): void;
  beginStroke(): void;
  endStroke(): void;
  activeLayerIsTilemap(): boolean;
  beginTileStroke(): void;
  replayTileStroke(points: Array<[number, number]>, color: Rgba): void;
  commitTileStroke(): void;
  readonly textOpen: boolean;
  readonly textValue: string;
  textBox(): { x: number; y: number; width: number; height: number } | null;
  beginText(x: number, y: number, color: Rgba): void;
  setTextValue(value: string): void;
  moveText(x: number, y: number): void;
  commitText(): void;
  cancelText(): void;
}

export type ToolId =
  | "pencil"
  | "eraser"
  | "eyedropper"
  | "bucket"
  | "line"
  | "curve"
  | "rectangle"
  | "ellipse"
  | "contour"
  | "polygon"
  | "gradient"
  | "select-rect"
  | "select-ellipse"
  | "select-lasso"
  | "select-polygon"
  | "select-wand"
  | "move"
  | "zoom"
  | "hand"
  | "text";

export interface ToolContext {
  session: EditorApi;
  spriteX: number;
  spriteY: number;
  canvasX: number;
  canvasY: number;
  button: number;
  buttons?: number;
  shift: boolean;
  alt: boolean;
  pressure: number;
  pointerType: string;
  clicks: number;
}

export function canPaint(session: EditorApi): boolean {
  return isPaintable(session.doc, session.activeLayerId);
}

export interface Tool {
  readonly id: ToolId;
  readonly cursor: string;
  onDown(ctx: ToolContext): void;
  onMove(ctx: ToolContext): void;
  onUp(ctx: ToolContext): void;
  onCancel(): void;
  onKey?(event: KeyboardEvent): boolean;
  /** Remove one in-progress step (polygon/curve vertex). True if consumed. */
  undoStep?(): boolean;
}
