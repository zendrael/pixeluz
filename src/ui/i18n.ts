export type Locale = "pt-BR" | "en" | "es";

const BLEND_IDS = [
  "normal",
  "darken",
  "multiply",
  "color-burn",
  "lighten",
  "screen",
  "color-dodge",
  "addition",
  "overlay",
  "soft-light",
  "hard-light",
  "difference",
  "exclusion",
  "subtract",
  "divide",
  "hue",
  "saturation",
  "color",
  "luminosity",
] as const;

export type Messages = { [K in keyof typeof en]: string };

const en = {
  appName: "Pixeluz",
  menu: "Menu",
  newSprite: "New",
  open: "Open",
  save: "Save",
  saved: "Saved in this browser",
  savedState: "Saved",
  unsaved: "Unsaved",
  browserStorage: "In this browser until you download the project.",
  updating: "A new version is available. The page will reload to update.",
  download: "Download",
  exportPng: "PNG",
  exportMenu: "Export",
  exportGif: "GIF",
  exportVideo: "Video",
  videoTitle: "Export video",
  videoScale: "Scale",
  videoCodec: "This browser cannot record video.",
  exportSequence: "PNG sequence",
  exportSheet: "Sprite sheet",
  exportAse: "ASE",
  fileSaved: "File saved",
  colorMode: "Mode",
  modeRgba: "RGBA",
  modeIndexed: "Indexed",
  modeGrayscale: "Grayscale",
  filters: "Filter",
  filterInvert: "Invert",
  filterBrightness: "Brightness and contrast",
  filterHue: "Hue and saturation",
  filterOutline: "Outline",
  filterReplace: "Replace color",
  brightness: "Brightness",
  contrast: "Contrast",
  hue: "Hue",
  saturation: "Saturation",
  tolerance: "Tolerance",
  applyFilter: "Apply filter",
  settings: "Settings",
  canvasSize: "Canvas size",
  anchor: "Anchor",
  resizeCanvas: "Resize",
  cropSelection: "Crop selection",
  autocrop: "Trim edges",
  rotsprite: "RotSprite",
  angleDeg: "Angle",
  textTool: "Text",
  insertText: "Insert text",
  slices: "Slices",
  addSlice: "New slice",
  exportSlices: "Export slices",
  noSlices: "No slices",
  deleteSlice: "Delete slice",
  addTilemap: "Tile layer",
  drawTiles: "Draw tiles",
  drawPixels: "Draw pixels",
  tileManual: "Manual",
  tileAuto: "Automatic",
  tileStack: "Stack",
  needsSelection: "Select an area",
  undo: "Undo",
  redo: "Redo",
  grid: "Grid",
  fit: "Fit",
  colors: "Colors",
  foreground: "Foreground",
  background: "Background",
  swapColors: "Swap foreground and background",
  transparent: "Transparent",
  clearBackground: "Transparent background",
  addColor: "Add",
  replaceColor: "Replace",
  removeColor: "Remove",
  layers: "Layers",
  addLayer: "New layer",
  deleteLayer: "Delete layer",
  layerUp: "Raise layer",
  layerDown: "Lower layer",
  addGroup: "New group",
  addReference: "New reference",
  layerOpacity: "Opacity",
  blend: "Blend",
  celX: "Cel X",
  celY: "Cel Y",
  celOpacity: "Cel opacity",
  linkCel: "Link cel",
  unlinkCel: "Unlink cel",
  copyCel: "Copy cel",
  pasteCelHint: "Tap destination cel",
  moveFrameBack: "Move frame backward",
  moveFrameForward: "Move frame forward",
  reverseRange: "Reverse range",
  copyCels: "Copy cels",
  onionBefore: "Before",
  onionAfter: "After",
  onionPreset: "Onion 1+1",
  onionCurrentLayer: "Onion current layer",
  onionFullFrame: "Onion full frame",
  addTag: "New tag",
  deleteTag: "Delete tag",
  useTag: "Go",
  tagToSelection: "Use selection",
  tagName: "Tag name",
  tagFrom: "From frame",
  tagTo: "To frame",
  tagDirection: "Loop",
  loopForward: "Forward",
  loopReverse: "Reverse",
  loopPing: "Ping-pong",
  noTags: "No tags.",
  selectFrameRange: "Select range",
  addTab: "New document",
  closeTab: "Close document",
  closeTabConfirm: "Close this document without saving?",
  renameLayer: "Layer name",
  layerLimit: "Limit of 32 layers",
  brush: "Brush",
  size: "Size",
  shape: "Shape",
  square: "Square",
  circle: "Circle",
  custom: "Custom",
  angle: "Angle",
  opacity: "Opacity",
  ink: "Ink",
  inkSimple: "Simple",
  inkAlpha: "Alpha",
  inkCopy: "Copy",
  inkLock: "Lock alpha",
  inkShade: "Shade",
  perfect: "Pixel perfect",
  symmetry: "Symmetry",
  symmetryOff: "None",
  symmetryH: "Horizontal",
  symmetryV: "Vertical",
  symmetryBoth: "Both",
  tile: "Tiling",
  tileOff: "Off",
  gradient: "Gradient",
  linear: "Linear",
  radial: "Radial",
  bayer: "Bayer",
  bucketFill: "Fill",
  bucketSolid: "Solid",
  bucketDither: "Dither",
  selection: "Selection",
  selectReplace: "Replace",
  selectAdd: "Add",
  selectSubtract: "Subtract",
  selectIntersect: "Intersect",
  flipH: "Flip H",
  flipV: "Flip V",
  rotate: "Rotate",
  scaleUp: "Scale up",
  scaleDown: "Scale down",
  copySelection: "Copy selection",
  cutSelection: "Cut selection",
  pasteSelection: "Paste selection",
  deleteSelection: "Delete selection",
  selectAll: "Select all",
  deselect: "Deselect",
  clearSelection: "Clear selection",
  brushFromSelection: "Brush from selection",
  brushNeedsSelection: "Select pixels to create the brush",
  expandSelection: "Expand selection",
  contractSelection: "Contract selection",
  invertSelection: "Invert selection",
  borderSelection: "Selection border",
  freeRotate: "Rotate °",
  freeScale: "Scale %",
  applyFreeRotate: "Apply rotate",
  applyFreeScale: "Apply scale",
  onionOpacity: "Opacity",
  onionTintBefore: "Tint before",
  onionTintAfter: "Tint after",
  collapseGroup: "Collapse group",
  expandGroup: "Expand group",
  animPreview: "Animation preview",
  animSpeed: "Speed",
  openAnimPreview: "Open preview",
  showLayer: "Show layer",
  hideLayer: "Hide layer",
  lockLayer: "Lock layer",
  unlockLayer: "Unlock layer",
  frames: "Frames",
  animation: "Animation",
  preview: "Preview",
  minimizePanel: "Minimize panel",
  resizePanel: "Resize panel",
  moreTools: "More tools",
  frameActions: "Frame editing",
  duration: "Duration",
  play: "Play",
  pause: "Pause",
  addFrame: "Empty frame",
  duplicateFrame: "Duplicate frame",
  deleteFrame: "Delete frame",
  firstFrame: "First frame",
  prevFrame: "Previous frame",
  nextFrame: "Next frame",
  lastFrame: "Last frame",
  frame: "Frame",
  create: "Create",
  cancel: "Cancel",
  width: "Width",
  height: "Height",
  newTitle: "New sprite",
  openTitle: "Open project",
  stored: "Saved in this browser",
  emptyProjects: "No projects saved in this browser.",
  browse: "Open file",
  deleteStored: "Delete",
  close: "Close",
  dialogTitle: "Confirm",
  dialogConfirm: "Confirm",
  dialogOk: "OK",
  discard: "Discard unsaved changes?",
  deleteConfirm: "Delete this project from the browser?",
  opened: "Project opened",
  openFailed: "Could not open the project",
  saveFailed: "Could not save the project",
  tools: "Tools",
  canvasPanel: "Canvas",
  panelsMenu: "Panels",
  panelsAllVisible: "All visible",
  resetLayout: "Reset layout",
  gridHint: "Grid cells. 1×1 shows from 4× zoom.",
  language: "Language",
  shortcuts: "Shortcuts",
  shortcutCapture: "Change",
  shortcutReset: "Reset",
  shortcutBusy: "Press a key",
  shortcutUsed: "Shortcut already used",
  shortcutHold: "Space holds the hand tool. Enter plays when no stroke is open.",
  recovered: "Work recovered in this browser",
  presets: "Palettes",
  paletteCustom: "Custom",
  creditSweetie: "Sweetie 16 by GrafxKid.",
  creditDb32: "DB32 by DawnBringer. Public domain.",
  creditEndesga: "Endesga 32 by Endesga. CC0.",
  lospec: "Lospec",
  lospecUrl: "Lospec palette link",
  lospecPlaceholder: "https://lospec.com/palette-list/…",
  importPalette: "Import",
  importPaletteFile: "Palette file",
  exportPalette: "Export palette",
  paletteFileHint: ".hex, .gpl, or .json file downloaded from Lospec",
  lospecInvalid: "Paste a Lospec palette link or name",
  lospecFailed: "Could not download that Lospec palette",
  paletteInvalid: "Could not read that palette",
  paletteSize: "The palette must have 1 to 256 colors",
  paletteImported: "Palette imported",
  lospecCredit: "{name}, by {author}.",
  kindGroup: "Group",
  kindReference: "Ref",
  kindTiles: "Tiles",
  toolPencil: "Pencil",
  toolEraser: "Eraser",
  toolEyedropper: "Eyedropper",
  toolBucket: "Bucket",
  toolLine: "Line",
  toolCurve: "Curve",
  toolRectangle: "Rectangle",
  toolEllipse: "Ellipse",
  toolContour: "Contour",
  toolPolygon: "Polygon",
  toolGradient: "Gradient",
  toolSelectRect: "Rectangular selection",
  toolSelectEllipse: "Elliptical selection",
  toolSelectLasso: "Lasso",
  toolSelectPolygon: "Polygon lasso",
  toolSelectWand: "Wand",
  toolMove: "Move selection",
  toolZoom: "Zoom",
  toolHand: "Hand",
  toolText: "Text",
  textFont: "Font",
  textFontBitmap: "Bitmap 3×5",
  loadFont: "Load font",
  antialias: "Antialias",
};

const packs: Partial<Record<Locale, Messages>> = { en };

const loaders: Record<Exclude<Locale, "en">, () => Promise<Messages>> = {
  "pt-BR": () => import("./locales/pt-BR").then((m) => m.ptBR),
  es: () => import("./locales/es").then((m) => m.es),
};

const blendNames: Record<Locale, string[]> = {
  "pt-BR": ["Normal", "Escurecer", "Multiplicar", "Superexposição", "Clarear", "Tela", "Subexposição", "Adição", "Sobrepor", "Luz suave", "Luz dura", "Diferença", "Exclusão", "Subtrair", "Dividir", "Matiz", "Saturação", "Cor", "Luminosidade"],
  en: ["Normal", "Darken", "Multiply", "Color burn", "Lighten", "Screen", "Color dodge", "Addition", "Overlay", "Soft light", "Hard light", "Difference", "Exclusion", "Subtract", "Divide", "Hue", "Saturation", "Color", "Luminosity"],
  es: ["Normal", "Oscurecer", "Multiplicar", "Subexposición", "Aclarar", "Trama", "Sobreexposición", "Adición", "Superponer", "Luz suave", "Luz fuerte", "Diferencia", "Exclusión", "Restar", "Dividir", "Tono", "Saturación", "Color", "Luminosidad"],
};

const LOCALE_KEY = "pixeluz.locale";

let active: Locale = "en";

export const text: Messages = { ...en };

export function currentLocale(): Locale {
  return active;
}

export function preferredLocale(saved: string | null, languages: readonly string[]): Locale {
  if (saved && isLocale(saved)) return saved;
  for (const language of languages) {
    const primary = language.toLowerCase().split("-")[0];
    if (primary === "pt") return "pt-BR";
    if (primary === "es") return "es";
  }
  return "en";
}

export function readLocale(): Locale {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(LOCALE_KEY);
  } catch {
    /* sem armazenamento */
  }
  return preferredLocale(saved, browserLanguages());
}

function browserLanguages(): readonly string[] {
  if (typeof navigator === "undefined") return [];
  const languages = navigator.languages;
  if (languages && languages.length > 0) return languages;
  return navigator.language ? [navigator.language] : [];
}

/** Fetches the pack if needed, then applies it. Falls back to English when the chunk fails to load. */
export async function loadLocale(locale: Locale): Promise<void> {
  if (!packs[locale] && locale !== "en") {
    try {
      packs[locale] = await loaders[locale]();
    } catch {
      /* fica em inglês */
    }
  }
  applyLocale(packs[locale] ? locale : "en");
}

export function applyLocale(locale: Locale): void {
  const pack = packs[locale];
  if (!pack) {
    void loadLocale(locale);
    return;
  }
  active = locale;
  Object.assign(text, pack);
  try {
    localStorage.setItem(LOCALE_KEY, locale);
  } catch {
    /* sem armazenamento */
  }
  if (typeof document !== "undefined") document.documentElement.lang = locale;
}

export function blendLabels(): Array<[string, string]> {
  return BLEND_IDS.map((id, index) => [id, blendNames[active][index] ?? id]);
}

export function isLocale(value: string): value is Locale {
  return value === "pt-BR" || value === "en" || value === "es";
}
