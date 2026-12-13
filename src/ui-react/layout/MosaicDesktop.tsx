import { useCallback, useMemo, useState, type ReactNode } from "react";
import {
  Mosaic,
  MosaicWindow,
  createBalancedTreeFromLeaves,
  getLeaves,
  type MosaicNode,
  type MosaicPath,
} from "react-mosaic-component";
import {
  missingPanels,
  readMosaicLayout,
  resetMosaicLayout,
  writeMosaicLayout,
  type MosaicTree,
  type PanelId,
} from "@/ui/mosaic-layout";
import { text } from "@/ui/i18n";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SpriteCanvas } from "@/ui-react/canvas/SpriteCanvas";
import { ColorsPanel } from "@/ui-react/panels/ColorsPanel";
import { LayersPanel } from "@/ui-react/panels/LayersPanel";
import { PreviewPanel } from "@/ui-react/panels/PreviewPanel";
import { TimelinePanel } from "@/ui-react/panels/TimelinePanel";
import { ToolsPanel } from "@/ui-react/panels/ToolsPanel";
import { MOSAIC_TOOLBAR_CONTROLS } from "@/ui-react/layout/MosaicToolbar";
import { TOOLS_PANEL_MIN_PX } from "@/ui/mosaic-layout";

function toNode(tree: MosaicTree): MosaicNode<PanelId> {
  return tree as MosaicNode<PanelId>;
}

function fromNode(node: MosaicNode<PanelId> | null): MosaicTree {
  if (!node) return resetMosaicLayout();
  return node as MosaicTree;
}

const TITLES: Record<PanelId, () => string> = {
  tools: () => text.tools,
  canvas: () => text.canvasPanel,
  preview: () => text.preview,
  colors: () => text.colors,
  layers: () => text.layers,
  timeline: () => text.animation,
};

function PanelBody({ children }: { children: ReactNode }) {
  return <ScrollArea className="h-full min-h-0">{children}</ScrollArea>;
}

type MosaicDesktopProps = {
  value: MosaicTree;
  onChange: (tree: MosaicTree) => void;
};

export function MosaicDesktop({ value, onChange }: MosaicDesktopProps) {
  const node = useMemo(() => toNode(value), [value]);

  const renderTile = useCallback((id: PanelId, path: MosaicPath) => (
    <MosaicWindow<PanelId>
      path={path}
      title={TITLES[id]()}
      {...(id === "tools" ? { className: "mosaic-panel-tools" } : {})}
      createNode={() => "canvas"}
      toolbarControls={MOSAIC_TOOLBAR_CONTROLS}
    >
      {id === "tools" ? <ToolsPanel /> : null}
      {id === "canvas" ? <SpriteCanvas /> : null}
      {id === "preview" ? (
        <PanelBody>
          <PreviewPanel />
        </PanelBody>
      ) : null}
      {id === "colors" ? (
        <PanelBody>
          <ColorsPanel />
        </PanelBody>
      ) : null}
      {id === "layers" ? (
        <PanelBody>
          <LayersPanel />
        </PanelBody>
      ) : null}
      {id === "timeline" ? <TimelinePanel /> : null}
    </MosaicWindow>
  ), []);

  return (
    <div className="pixeluz-mosaic-host">
      <Mosaic<PanelId>
        className="mosaic-pixeluz"
        value={node}
        onChange={(next) => {
          if (!next) return;
          onChange(fromNode(next));
        }}
        onRelease={(next) => {
          if (!next) return;
          const tree = fromNode(next);
          writeMosaicLayout(tree);
          onChange(tree);
        }}
        renderTile={renderTile}
        resize={{
          minimumPaneSizePercentage: { row: 2, column: 6 },
          minimumPaneSizePx: { row: TOOLS_PANEL_MIN_PX },
        }}
      />
    </div>
  );
}

export function useMosaicLayout() {
  const [value, setValue] = useState<MosaicTree>(() => readMosaicLayout());

  const reset = useCallback(() => {
    setValue(resetMosaicLayout());
  }, []);

  const showPanel = useCallback((id: PanelId) => {
    setValue((current) => {
      const leaves = getLeaves(toNode(current));
      if (leaves.includes(id)) return current;
      const next = createBalancedTreeFromLeaves([...leaves, id]) ?? id;
      const tree = fromNode(next);
      writeMosaicLayout(tree);
      return tree;
    });
  }, []);

  return {
    value,
    setValue,
    reset,
    showPanel,
    missing: missingPanels(value),
  };
}
