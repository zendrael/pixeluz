export type PanelId = "tools" | "canvas" | "preview" | "colors" | "layers" | "timeline";

export type MosaicTree =
  | PanelId
  | {
      type: "split";
      direction: "row" | "column";
      children: MosaicTree[];
      splitPercentages?: number[];
    };

const KEY = "pixeluz.mosaic.v2";
const LEGACY_KEYS = ["pixeluz.mosaic"] as const;

const PANEL_IDS: readonly PanelId[] = ["tools", "canvas", "preview", "colors", "layers", "timeline"];
const REQUIRED_SIDE: readonly PanelId[] = ["preview", "colors", "layers"];

/** Icon tool rail: `size-8` buttons + `p-1` (see ToolsPanel). */
export const TOOLS_PANEL_MIN_PX = 40;

/** Default: tools | canvas | (preview/colors/layers stacked) over timeline — same places as before. */
export const DEFAULT_MOSAIC: MosaicTree = {
  type: "split",
  direction: "column",
  splitPercentages: [78, 22],
  children: [
    {
      type: "split",
      direction: "row",
      splitPercentages: [3, 72, 25],
      children: [
        "tools",
        "canvas",
        {
          type: "split",
          direction: "column",
          splitPercentages: [22, 48, 30],
          children: ["preview", "colors", "layers"],
        },
      ],
    },
    "timeline",
  ],
};

export function collectLeaves(tree: MosaicTree): PanelId[] {
  if (typeof tree === "string") return [tree];
  return tree.children.flatMap((child) => collectLeaves(child));
}

export function missingPanels(tree: MosaicTree): PanelId[] {
  const present = new Set(collectLeaves(tree));
  return PANEL_IDS.filter((id) => !present.has(id));
}

export function readMosaicLayout(): MosaicTree {
  try {
    const raw = localStorage.getItem(KEY) ?? LEGACY_KEYS.map((key) => localStorage.getItem(key)).find(Boolean) ?? null;
    if (!raw) return cloneDefault();
    const parsed: unknown = JSON.parse(raw);
    if (!isValidTree(parsed)) return cloneDefault();
    // Incomplete trees (closed side panels / pre-split layouts) snap back to default.
    if (REQUIRED_SIDE.some((id) => !collectLeaves(parsed).includes(id))) return cloneDefault();
    return parsed;
  } catch {
    return cloneDefault();
  }
}

export function writeMosaicLayout(tree: MosaicTree): void {
  const next = isValidTree(tree) ? tree : cloneDefault();
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* sem armazenamento */
  }
}

export function resetMosaicLayout(): MosaicTree {
  const layout = cloneDefault();
  writeMosaicLayout(layout);
  return layout;
}

function cloneDefault(): MosaicTree {
  return structuredClone(DEFAULT_MOSAIC);
}

function isPanelId(value: unknown): value is PanelId {
  return (
    value === "tools" ||
    value === "canvas" ||
    value === "preview" ||
    value === "colors" ||
    value === "layers" ||
    value === "timeline"
  );
}

function isValidTree(value: unknown): value is MosaicTree {
  if (isPanelId(value)) return true;
  if (!value || typeof value !== "object") return false;
  const node = value as Record<string, unknown>;
  if (node.type !== "split") return false;
  if (node.direction !== "row" && node.direction !== "column") return false;
  if (!Array.isArray(node.children) || node.children.length < 2) return false;
  if (!node.children.every((child) => isValidTree(child))) return false;
  if (node.splitPercentages !== undefined) {
    if (!Array.isArray(node.splitPercentages)) return false;
    if (node.splitPercentages.length !== node.children.length) return false;
    if (!node.splitPercentages.every((n) => typeof n === "number" && Number.isFinite(n))) return false;
  }
  const leaves = collectLeaves(value as MosaicTree);
  // Reject legacy "side" trees and duplicate leaves.
  if (new Set(leaves).size !== leaves.length) return false;
  return leaves.every(isPanelId);
}
