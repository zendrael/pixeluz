export interface TextBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TextHandlePoint {
  id: "nw" | "ne" | "sw" | "se";
  x: number;
  y: number;
}

/** Screen-space handle centers for the open text draft. */
export function textHandlePoints(box: TextBox, panX: number, panY: number, zoom: number): TextHandlePoint[] {
  const x = panX + box.x * zoom;
  const y = panY + box.y * zoom;
  const w = Math.max(1, box.width * zoom);
  const h = Math.max(1, box.height * zoom);
  return [
    { id: "nw", x, y },
    { id: "ne", x: x + w, y },
    { id: "sw", x, y: y + h },
    { id: "se", x: x + w, y: y + h },
  ];
}

export function hitTextMoveHandle(
  box: TextBox,
  canvasX: number,
  canvasY: number,
  panX: number,
  panY: number,
  zoom: number,
  hitRadius = 12,
): boolean {
  const handles = textHandlePoints(box, panX, panY, zoom);
  if (handles.some((handle) => Math.hypot(canvasX - handle.x, canvasY - handle.y) <= hitRadius)) return true;
  const left = panX + box.x * zoom;
  const top = panY + box.y * zoom;
  const right = left + Math.max(1, box.width * zoom);
  const bottom = top + Math.max(1, box.height * zoom);
  const insideBand =
    canvasX >= left - hitRadius &&
    canvasX <= right + hitRadius &&
    canvasY >= top - hitRadius &&
    canvasY <= bottom + hitRadius;
  if (!insideBand) return false;
  return (
    canvasX <= left + hitRadius ||
    canvasX >= right - hitRadius ||
    canvasY <= top + hitRadius ||
    canvasY >= bottom - hitRadius
  );
}
