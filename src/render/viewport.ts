import { MIN_ZOOM, gridCell, gridLines } from "../domain/limits";
import { palmBlocksTouch, pointerSamples } from "./pen";
import { consumeWheelPinch, wheelDeltaPixels, wheelPanDelta, zoomFromPinch } from "./zoom-gesture";
import { sliceKeyAt } from "../domain/slices";
import { placePixel } from "../domain/symmetry";
import { cloneImage } from "../domain/image-buffer";
import { tintOnionImage, type OnionLayer } from "./composite";
import { asImageData } from "./image-data";
import { maskBounds } from "../domain/selection";
import { hitTransformHandle, transformHandlePoints, type TransformHandle } from "../domain/transform-handles";
import { textHandlePoints } from "../domain/text-handles";
import type { ImageBuffer } from "../domain/types";
import type { FloatingSelection } from "../app/selection-clipboard";
import type { EditorSession } from "../app/session";
import type { Tool, ToolContext } from "../tools/tool";

export interface SpritePoint {
  x: number;
  y: number;
}

type Gesture =
  | { kind: "none" }
  | { kind: "tool"; pointerId: number }
  | { kind: "pan"; pointerId: number; lastX: number; lastY: number }
  | { kind: "pinch"; dist: number; zoom: number; spriteX: number; spriteY: number }
  | {
      kind: "transform";
      pointerId: number;
      handle: TransformHandle;
      baseline: FloatingSelection;
      originX: number;
      originY: number;
      startDist: number;
      startAngle: number;
    };

type SelectionOverlay = {
  mask: Uint8Array;
  width: number;
  height: number;
  fill: HTMLCanvasElement;
  /** Border cells as [x, y, sides] where sides is a top|bottom|left|right bitmask. */
  edges: Int32Array;
  bounds: ReturnType<typeof maskBounds>;
};

const TOP = 1;
const BOTTOM = 2;
const LEFT = 4;
const RIGHT = 8;

export class Viewport {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly spriteCanvas = document.createElement("canvas");
  private readonly previewCanvas = document.createElement("canvas");
  private readonly floatCanvas = document.createElement("canvas");
  private readonly checker = document.createElement("canvas");
  private readonly observer: ResizeObserver;
  private pointers = new Map<number, { x: number; y: number; type: string }>();
  private penSeenAt: number | null = null;
  private gesture: Gesture = { kind: "none" };
  private spaceHeld = false;
  private fittedId: string | null = null;
  private cssWidth = 1;
  private cssHeight = 1;
  private wheelPinch = 0;
  private zoomSlack = 0;
  private rect: DOMRect | null = null;
  private dpr = 1;
  private uploaded: ImageBuffer | null = null;
  private readonly themeColors = new Map<string, string>();
  private onionSource: readonly OnionLayer[] | null = null;
  private onionCanvases: Array<{ canvas: HTMLCanvasElement; alpha: number }> = [];
  private selectionCache: SelectionOverlay | null = null;

  constructor(
    host: HTMLElement,
    private readonly sessionOf: () => EditorSession,
    private readonly tools: () => Tool,
    private readonly onHover: (point: SpritePoint | null) => void,
  ) {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "sprite-canvas pixel-art";
    this.canvas.setAttribute("aria-label", "Editor de sprite");
    host.append(this.canvas);
    const context = this.canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D indisponível");
    this.ctx = context;
    this.observer = new ResizeObserver(() => this.onResize());
    this.observer.observe(host);
    this.canvas.addEventListener("pointerdown", (event) => this.onPointerDown(event));
    this.canvas.addEventListener("pointermove", (event) => this.onPointerMove(event));
    this.canvas.addEventListener("pointerup", (event) => this.onPointerUp(event));
    this.canvas.addEventListener("pointercancel", (event) => this.onPointerUp(event));
    this.canvas.addEventListener("lostpointercapture", (event) => this.onPointerUp(event));
    this.canvas.addEventListener("pointerenter", () => {
      this.rect = this.canvas.getBoundingClientRect();
    });
    this.canvas.addEventListener("pointerleave", () => this.onHover(null));
    this.resizeBackingStore();
    this.canvas.addEventListener("contextmenu", (event) => event.preventDefault());
    this.canvas.addEventListener("wheel", (event) => this.onWheel(event), { passive: false });
  }

  dispose(): void {
    this.observer.disconnect();
  }

  private get session(): EditorSession {
    return this.sessionOf();
  }

  draw(): void {
    if (this.dpr !== (window.devicePixelRatio || 1)) this.resizeBackingStore();
    const doc = this.session.doc;
    const zoom = this.session.zoom;
    const panX = this.session.panX;
    const panY = this.session.panY;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.fillStyle = this.themeColor("--pixeluz-letterbox", "#212529");
    this.ctx.fillRect(0, 0, this.cssWidth, this.cssHeight);
    const composite = this.session.composite();
    if (composite !== this.uploaded) {
      this.paintBuffer(this.spriteCanvas, composite);
      this.uploaded = composite;
    }
    const preview = this.session.preview;
    if (preview) this.paintBuffer(this.previewCanvas, preview);
    const float = this.session.floating;
    if (float) this.paintBuffer(this.floatCanvas, float.image);
    this.ensureChecker(doc.width, doc.height);
    const onions = this.onionLayers();
    const destW = doc.width * zoom;
    const destH = doc.height * zoom;
    const span = this.tileSpan(destW, destH);
    for (let tileY = span.y0; tileY <= span.y1; tileY++) {
      for (let tileX = span.x0; tileX <= span.x1; tileX++) {
        const x = panX + tileX * destW;
        const y = panY + tileY * destH;
        this.ctx.drawImage(this.checker, x, y, destW, destH);
        for (const onion of onions) {
          this.ctx.globalAlpha = onion.alpha;
          this.ctx.drawImage(onion.canvas, x, y, destW, destH);
        }
        this.ctx.globalAlpha = 1;
        this.ctx.drawImage(this.spriteCanvas, x, y, destW, destH);
        if (preview) this.ctx.drawImage(this.previewCanvas, x, y, destW, destH);
        if (float) {
          this.ctx.drawImage(
            this.floatCanvas,
            Math.round(x + float.x * zoom),
            Math.round(y + float.y * zoom),
            float.image.width * zoom,
            float.image.height * zoom,
          );
        }
      }
    }
    if (this.session.showPixelGrid) this.drawGrid(panX, panY, zoom);
    const selection = this.selectionOverlay();
    if (selection) {
      this.drawSelection(selection, panX, panY, zoom);
      this.drawTransformHandles(selection, panX, panY, zoom);
    }
    this.drawTextHandles(panX, panY, zoom);
    this.drawSlices(panX, panY, zoom);
  }

  fit(): void {
    this.resizeBackingStore();
    if (this.cssWidth < 2 || this.cssHeight < 2) return;
    this.fittedId = this.session.doc.id;
    const { width, height } = this.session.doc;
    const zoom = Math.max(
      MIN_ZOOM,
      Math.min(32, Math.floor(Math.min(this.cssWidth / width, this.cssHeight / height) * 0.85)),
    );
    this.session.setView(zoom, (this.cssWidth - width * zoom) / 2, (this.cssHeight - height * zoom) / 2);
    this.draw();
  }

  syncCursor(): void {
    if (this.gesture.kind === "pan" || this.gesture.kind === "pinch") {
      this.canvas.style.cursor = "grabbing";
      return;
    }
    if (this.gesture.kind === "transform") {
      this.canvas.style.cursor = this.gesture.handle === "rotate" ? "grabbing" : "nwse-resize";
      return;
    }
    this.canvas.style.cursor = this.spaceHeld ? "grab" : this.tools().cursor;
  }

  setSpaceHeld(held: boolean): void {
    this.spaceHeld = held;
    if (!held && this.gesture.kind === "pan" && this.tools().id !== "hand") this.gesture = { kind: "none" };
    this.syncCursor();
  }

  private onResize(): void {
    this.resizeBackingStore();
    if (this.cssWidth < 2 || this.cssHeight < 2) return;
    if (this.fittedId !== this.session.doc.id) this.fit();
    else this.draw();
  }

  private resizeBackingStore(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.rect = rect;
    this.themeColors.clear();
    const width = Math.max(1, Math.floor(rect.width));
    const height = Math.max(1, Math.floor(rect.height));
    const dpr = window.devicePixelRatio || 1;
    this.dpr = dpr;
    this.cssWidth = width;
    this.cssHeight = height;
    const bufferW = Math.max(1, Math.floor(width * dpr));
    const bufferH = Math.max(1, Math.floor(height * dpr));
    if (this.canvas.width !== bufferW || this.canvas.height !== bufferH) {
      this.canvas.width = bufferW;
      this.canvas.height = bufferH;
    }
  }

  private themeColor(name: string, fallback: string): string {
    const cached = this.themeColors.get(name);
    if (cached !== undefined) return cached;
    const value = getComputedStyle(this.canvas).getPropertyValue(name).trim() || fallback;
    this.themeColors.set(name, value);
    return value;
  }

  private ensureChecker(width: number, height: number): void {
    if (this.checker.width === width && this.checker.height === height) return;
    this.checker.width = width;
    this.checker.height = height;
    const context = this.checker.getContext("2d");
    if (!context) return;
    context.fillStyle = this.themeColor("--pixeluz-checker-a", "#ffffff");
    context.fillRect(0, 0, 1, 1);
    context.fillStyle = this.themeColor("--pixeluz-checker-b", "#cfd4da");
    context.fillRect(1, 0, 1, 1);
    const swatch = context.getImageData(0, 0, 2, 1).data;
    const image = context.createImageData(width, height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const from = ((x + y) % 2) * 4;
        const to = (y * width + x) * 4;
        image.data[to] = swatch[from] ?? 0;
        image.data[to + 1] = swatch[from + 1] ?? 0;
        image.data[to + 2] = swatch[from + 2] ?? 0;
        image.data[to + 3] = 255;
      }
    }
    context.putImageData(image, 0, 0);
  }

  private paintBuffer(target: HTMLCanvasElement, image: ImageBuffer): void {
    if (target.width !== image.width || target.height !== image.height) {
      target.width = image.width;
      target.height = image.height;
    }
    const context = target.getContext("2d");
    if (!context) return;
    context.putImageData(asImageData(image), 0, 0);
  }

  private drawGrid(panX: number, panY: number, zoom: number): void {
    const doc = this.session.doc;
    const cellW = gridCell(doc.grid.width);
    const cellH = gridCell(doc.grid.height);
    const drawX = cellW * zoom >= 4;
    const drawY = cellH * zoom >= 4;
    if (!drawX && !drawY) return;
    this.ctx.beginPath();
    this.ctx.strokeStyle = this.themeColor("--pixeluz-grid", "rgba(0, 0, 0, 0.35)");
    this.ctx.lineWidth = 1;
    if (drawX) {
      for (const x of gridLines(doc.width, cellW, doc.grid.x)) {
        const px = Math.round(panX + x * zoom) + 0.5;
        this.ctx.moveTo(px, panY);
        this.ctx.lineTo(px, panY + doc.height * zoom);
      }
    }
    if (drawY) {
      for (const y of gridLines(doc.height, cellH, doc.grid.y)) {
        const py = Math.round(panY + y * zoom) + 0.5;
        this.ctx.moveTo(panX, py);
        this.ctx.lineTo(panX + doc.width * zoom, py);
      }
    }
    this.ctx.stroke();
  }

  private onionLayers(): Array<{ canvas: HTMLCanvasElement; alpha: number }> {
    const layers = this.session.onionLayers();
    if (layers === this.onionSource) return this.onionCanvases;
    this.onionSource = layers;
    this.onionCanvases = layers.map((layer, index) => {
      const canvas = this.onionCanvases[index]?.canvas ?? document.createElement("canvas");
      this.paintBuffer(canvas, tintOnionImage(layer.image, layer.tint));
      return { canvas, alpha: layer.alpha };
    });
    return this.onionCanvases;
  }

  private tileSpan(destW: number, destH: number): { x0: number; x1: number; y0: number; y1: number } {
    const tile = this.session.tile;
    const tileX = tile === "x" || tile === "both";
    const tileY = tile === "y" || tile === "both";
    if (!tileX && !tileY) return { x0: 0, x1: 0, y0: 0, y1: 0 };
    const left = Math.floor((0 - this.session.panX) / Math.max(1, destW));
    const right = Math.floor((this.cssWidth - this.session.panX) / Math.max(1, destW));
    const top = Math.floor((0 - this.session.panY) / Math.max(1, destH));
    const bottom = Math.floor((this.cssHeight - this.session.panY) / Math.max(1, destH));
    return {
      x0: tileX ? Math.max(-8, left) : 0,
      x1: tileX ? Math.min(8, right) : 0,
      y0: tileY ? Math.max(-8, top) : 0,
      y1: tileY ? Math.min(8, bottom) : 0,
    };
  }

  private selectionOverlay(): SelectionOverlay | null {
    const mask = this.session.selection;
    const { width, height } = this.session.doc;
    if (!mask || mask.length !== width * height) return null;
    const cached = this.selectionCache;
    if (cached && cached.mask === mask && cached.width === width && cached.height === height) return cached;
    const fill = document.createElement("canvas");
    fill.width = width;
    fill.height = height;
    const context = fill.getContext("2d");
    const image = context?.createImageData(width, height);
    const edges: number[] = [];
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const index = y * width + x;
        if (mask[index] !== 1) continue;
        if (image) {
          image.data[index * 4] = 110;
          image.data[index * 4 + 1] = 168;
          image.data[index * 4 + 2] = 254;
          image.data[index * 4 + 3] = 115;
        }
        let sides = 0;
        if (y === 0 || mask[index - width] !== 1) sides |= TOP;
        if (y === height - 1 || mask[index + width] !== 1) sides |= BOTTOM;
        if (x === 0 || mask[index - 1] !== 1) sides |= LEFT;
        if (x === width - 1 || mask[index + 1] !== 1) sides |= RIGHT;
        if (sides !== 0) edges.push(x, y, sides);
      }
    }
    if (context && image) context.putImageData(image, 0, 0);
    this.selectionCache = { mask, width, height, fill, edges: Int32Array.from(edges), bounds: maskBounds(mask, width, height) };
    return this.selectionCache;
  }

  private drawSelection(overlay: SelectionOverlay, panX: number, panY: number, zoom: number): void {
    this.ctx.drawImage(overlay.fill, panX, panY, overlay.width * zoom, overlay.height * zoom);
    const band = Math.min(Math.max(2, Math.min(4, Math.round(zoom / 4) || 2)), zoom);
    const edges = overlay.edges;
    for (const shade of [0, 1]) {
      this.ctx.fillStyle = shade === 0 ? "#ffffff" : "#111111";
      for (let index = 0; index < edges.length; index += 3) {
        const x = edges[index]!;
        const y = edges[index + 1]!;
        if ((x + y) % 2 !== shade) continue;
        const sides = edges[index + 2]!;
        const px = Math.round(panX + x * zoom);
        const py = Math.round(panY + y * zoom);
        if (sides & TOP) this.ctx.fillRect(px, py, zoom, band);
        if (sides & BOTTOM) this.ctx.fillRect(px, py + zoom - band, zoom, band);
        if (sides & LEFT) this.ctx.fillRect(px, py, band, zoom);
        if (sides & RIGHT) this.ctx.fillRect(px + zoom - band, py, band, zoom);
      }
    }
  }

  private drawTransformHandles(overlay: SelectionOverlay, panX: number, panY: number, zoom: number): void {
    const bounds = overlay.bounds;
    if (!bounds) return;
    const handles = transformHandlePoints(bounds, panX, panY, zoom);
    const box = handles.filter((handle) => handle.id !== "rotate");
    const nw = box.find((handle) => handle.id === "nw");
    const se = box.find((handle) => handle.id === "se");
    const rotate = handles.find((handle) => handle.id === "rotate");
    if (!nw || !se || !rotate) return;
    this.ctx.save();
    this.ctx.strokeStyle = "#6ea8fe";
    this.ctx.lineWidth = 1;
    this.ctx.setLineDash([4, 3]);
    this.ctx.strokeRect(nw.x + 0.5, nw.y + 0.5, se.x - nw.x, se.y - nw.y);
    this.ctx.setLineDash([]);
    const size = 8;
    this.ctx.fillStyle = "#ffffff";
    this.ctx.strokeStyle = "#0d6efd";
    for (const handle of box) {
      this.ctx.fillRect(handle.x - size / 2, handle.y - size / 2, size, size);
      this.ctx.strokeRect(handle.x - size / 2 + 0.5, handle.y - size / 2 + 0.5, size - 1, size - 1);
    }
    this.ctx.beginPath();
    this.ctx.moveTo((nw.x + se.x) / 2, nw.y);
    this.ctx.lineTo(rotate.x, rotate.y);
    this.ctx.stroke();
    this.ctx.beginPath();
    this.ctx.arc(rotate.x, rotate.y, 5, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.stroke();
    this.ctx.restore();
  }

  private beginTransform(pointerId: number, canvasX: number, canvasY: number): boolean {
    const selection = this.session.selection;
    if (!selection) return false;
    const handle = hitTransformHandle(
      selection,
      this.session.doc.width,
      this.session.doc.height,
      canvasX,
      canvasY,
      this.session.panX,
      this.session.panY,
      this.session.zoom,
    );
    if (!handle) return false;
    if (!this.session.floating && !this.session.liftSelection(false)) return false;
    const float = this.session.floating;
    if (!float) return false;
    const bounds = maskBounds(selection, this.session.doc.width, this.session.doc.height);
    if (!bounds) return false;
    const cx = this.session.panX + ((bounds.minX + bounds.maxX + 1) / 2) * this.session.zoom;
    const cy = this.session.panY + ((bounds.minY + bounds.maxY + 1) / 2) * this.session.zoom;
    const dx = canvasX - cx;
    const dy = canvasY - cy;
    this.session.pausePlayback();
    this.gesture = {
      kind: "transform",
      pointerId,
      handle,
      baseline: {
        image: cloneImage(float.image),
        mask: float.mask.slice(),
        x: float.x,
        y: float.y,
      },
      originX: cx,
      originY: cy,
      startDist: Math.max(8, Math.hypot(dx, dy)),
      startAngle: Math.atan2(dy, dx),
    };
    return true;
  }

  private updateTransform(canvasX: number, canvasY: number): void {
    if (this.gesture.kind !== "transform") return;
    const dx = canvasX - this.gesture.originX;
    const dy = canvasY - this.gesture.originY;
    if (this.gesture.handle === "rotate") {
      const degrees = ((Math.atan2(dy, dx) - this.gesture.startAngle) * 180) / Math.PI;
      this.session.reshapeFromBaseline(this.gesture.baseline, { rotateDegrees: degrees });
      return;
    }
    const dist = Math.max(8, Math.hypot(dx, dy));
    const percent = Math.max(25, Math.min(400, (dist / this.gesture.startDist) * 100));
    this.session.reshapeFromBaseline(this.gesture.baseline, { scalePercent: percent });
  }

  private drawTextHandles(panX: number, panY: number, zoom: number): void {
    const box = this.session.textBox();
    if (!box) return;
    const handles = textHandlePoints(box, panX, panY, zoom);
    const nw = handles.find((handle) => handle.id === "nw");
    const se = handles.find((handle) => handle.id === "se");
    if (!nw || !se) return;
    this.ctx.save();
    this.ctx.strokeStyle = "#6ea8fe";
    this.ctx.lineWidth = 1;
    this.ctx.setLineDash([4, 3]);
    this.ctx.strokeRect(nw.x + 0.5, nw.y + 0.5, se.x - nw.x, se.y - nw.y);
    this.ctx.setLineDash([]);
    const size = 8;
    this.ctx.fillStyle = "#ffffff";
    this.ctx.strokeStyle = "#0d6efd";
    for (const handle of handles) {
      this.ctx.fillRect(handle.x - size / 2, handle.y - size / 2, size, size);
      this.ctx.strokeRect(handle.x - size / 2 + 0.5, handle.y - size / 2 + 0.5, size - 1, size - 1);
    }
    this.ctx.restore();
  }

  private drawSlices(panX: number, panY: number, zoom: number): void {
    const doc = this.session.doc;
    this.ctx.strokeStyle = "#ffc107";
    this.ctx.lineWidth = 1;
    for (const slice of doc.slices) {
      const key = sliceKeyAt(slice, this.session.activeFrameIndex);
      if (!key) continue;
      this.ctx.strokeRect(Math.round(panX + key.x * zoom) + 0.5, Math.round(panY + key.y * zoom) + 0.5, Math.max(1, key.width * zoom), Math.max(1, key.height * zoom));
    }
  }

  private onWheel(event: WheelEvent): void {
    event.preventDefault();
    const point = this.canvasPoint(event.clientX, event.clientY);
    if (event.ctrlKey || event.metaKey) {
      const consumed = consumeWheelPinch(
        this.wheelPinch,
        wheelDeltaPixels(event.deltaY, event.deltaMode),
        this.session.zoom,
        this.zoomSlack,
      );
      this.wheelPinch = consumed.rest;
      this.zoomSlack = consumed.slack;
      if (consumed.levels !== 0) this.session.zoomBy(point.x, point.y, -consumed.levels);
      return;
    }
    this.wheelPinch = 0;
    this.zoomSlack = 0;
    const pan = wheelPanDelta(event.deltaX, event.deltaY, event.deltaMode, event.shiftKey);
    this.session.panBy(pan.dx, pan.dy);
  }

  private onPointerDown(event: PointerEvent): void {
    if (event.button > 2) return;
    this.rect = this.canvas.getBoundingClientRect();
    this.rememberPen(event);
    if (event.pointerType === "pen") this.releaseTouch();
    if (palmBlocksTouch(event.pointerType, this.penDown(), this.penSeenAt, event.timeStamp)) {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    this.canvas.setPointerCapture(event.pointerId);
    const point = this.canvasPoint(event.clientX, event.clientY);
    this.pointers.set(event.pointerId, { ...point, type: event.pointerType });
    if (this.pointers.size >= 2) {
      this.cancelTool();
      this.startPinch();
      return;
    }
    if (this.spaceHeld || event.button === 1 || this.tools().id === "hand") {
      this.gesture = { kind: "pan", pointerId: event.pointerId, lastX: point.x, lastY: point.y };
      this.syncCursor();
      return;
    }
    if (this.beginTransform(event.pointerId, point.x, point.y)) {
      this.syncCursor();
      return;
    }
    this.gesture = { kind: "tool", pointerId: event.pointerId };
    this.tools().onDown(this.toolContext(event, point));
  }

  private onPointerMove(event: PointerEvent): void {
    this.rememberPen(event);
    if (!this.pointers.has(event.pointerId) && palmBlocksTouch(event.pointerType, this.penDown(), this.penSeenAt, event.timeStamp)) return;
    const point = this.canvasPoint(event.clientX, event.clientY);
    const tracked = this.pointers.get(event.pointerId);
    if (tracked) this.pointers.set(event.pointerId, { ...point, type: tracked.type });
    this.publishHover(point);
    if (this.gesture.kind === "pinch") {
      this.updatePinch();
      return;
    }
    if (this.gesture.kind === "transform" && this.gesture.pointerId === event.pointerId) {
      this.updateTransform(point.x, point.y);
      return;
    }
    if (this.gesture.kind === "pan" && this.gesture.pointerId === event.pointerId) {
      this.session.panBy(point.x - this.gesture.lastX, point.y - this.gesture.lastY);
      this.gesture.lastX = point.x;
      this.gesture.lastY = point.y;
      return;
    }
    if (this.gesture.kind === "tool" && this.gesture.pointerId === event.pointerId) {
      for (const sample of this.strokeSamples(event)) {
        this.tools().onMove(this.toolContext(sample, this.canvasPoint(sample.clientX, sample.clientY)));
      }
    }
  }

  private onPointerUp(event: PointerEvent): void {
    this.rememberPen(event);
    const point = this.canvasPoint(event.clientX, event.clientY);
    this.pointers.delete(event.pointerId);
    if (this.gesture.kind === "tool" && this.gesture.pointerId === event.pointerId) {
      try {
        this.tools().onUp(this.toolContext(event, point));
      } finally {
        this.session.endStroke();
        this.gesture = { kind: "none" };
      }
    } else if (this.gesture.kind === "transform" && this.gesture.pointerId === event.pointerId) {
      this.gesture = { kind: "none" };
    } else if (this.gesture.kind === "pan" && this.gesture.pointerId === event.pointerId) {
      this.gesture = { kind: "none" };
    } else if (this.gesture.kind === "pinch" && this.pointers.size < 2) {
      this.gesture = { kind: "none" };
    }
    this.syncCursor();
  }

  private cancelTool(): void {
    if (this.gesture.kind !== "tool") {
      this.gesture = { kind: "none" };
      return;
    }
    try {
      this.tools().onCancel();
    } finally {
      this.session.endStroke();
      this.gesture = { kind: "none" };
    }
  }

  private startPinch(): void {
    const points = [...this.pointers.values()];
    const first = points[0];
    const second = points[1];
    if (!first || !second) return;
    const midX = (first.x + second.x) / 2;
    const midY = (first.y + second.y) / 2;
    this.gesture = {
      kind: "pinch",
      dist: Math.max(1, Math.hypot(first.x - second.x, first.y - second.y)),
      zoom: this.session.zoom,
      spriteX: (midX - this.session.panX) / this.session.zoom,
      spriteY: (midY - this.session.panY) / this.session.zoom,
    };
    this.syncCursor();
  }

  private updatePinch(): void {
    if (this.gesture.kind !== "pinch") return;
    const points = [...this.pointers.values()];
    const first = points[0];
    const second = points[1];
    if (!first || !second) return;
    const midX = (first.x + second.x) / 2;
    const midY = (first.y + second.y) / 2;
    const dist = Math.max(1, Math.hypot(first.x - second.x, first.y - second.y));
    const next = zoomFromPinch(this.gesture.zoom, this.gesture.dist, dist);
    this.session.setView(next, midX - this.gesture.spriteX * next, midY - this.gesture.spriteY * next);
  }

  private publishHover(point: { x: number; y: number }): void {
    const zoom = this.session.zoom;
    const rawX = Math.floor((point.x - this.session.panX) / zoom);
    const rawY = Math.floor((point.y - this.session.panY) / zoom);
    const placed = placePixel(rawX, rawY, this.session.doc.width, this.session.doc.height, this.session.tile);
    if (!placed) this.onHover(null);
    else this.onHover({ x: placed[0], y: placed[1] });
  }

  private toolContext(event: PointerEvent, point: { x: number; y: number }): ToolContext {
    const zoom = this.session.zoom || 1;
    return {
      session: this.session,
      canvasX: point.x,
      canvasY: point.y,
      spriteX: Math.floor((point.x - this.session.panX) / zoom),
      spriteY: Math.floor((point.y - this.session.panY) / zoom),
      button: event.button,
      buttons: event.buttons,
      shift: event.shiftKey,
      alt: event.altKey,
      pressure: event.pressure,
      pointerType: event.pointerType,
      clicks: event.detail,
    };
  }

  private canvasPoint(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.rect ?? (this.rect = this.canvas.getBoundingClientRect());
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  private rememberPen(event: PointerEvent): void {
    if (event.pointerType === "pen") this.penSeenAt = event.timeStamp;
  }

  private penDown(): boolean {
    for (const pointer of this.pointers.values()) if (pointer.type === "pen") return true;
    return false;
  }

  private releaseTouch(): void {
    for (const [id, pointer] of this.pointers) {
      if (pointer.type === "touch") this.pointers.delete(id);
    }
    if (this.gesture.kind === "none") return;
    if (this.gesture.kind === "pinch" || !this.pointers.has(this.gesture.pointerId)) this.cancelTool();
  }

  private strokeSamples(event: PointerEvent): readonly PointerEvent[] {
    const coalesced = typeof event.getCoalescedEvents === "function" ? event.getCoalescedEvents() : [];
    return pointerSamples(coalesced, event);
  }
}

