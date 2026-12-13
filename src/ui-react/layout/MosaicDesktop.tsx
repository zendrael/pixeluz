import { useCallback, useMemo, useState } from "react";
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
import { SpriteCanvas } from "@/ui-react/canvas/SpriteCanvas";
import { SidePanel } from "@/ui-react/panels/SidePanel";
import { TimelinePanel } from "@/ui-react/panels/TimelinePanel";
import { ToolsPanel } from "@/ui-react/panels/ToolsPanel";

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
  side: () => text.colors,
  timeline: () => text.animation,
};

type MosaicDesktopProps = {
  value: MosaicTree;
  onChange: (tree: MosaicTree) => void;
};

export function MosaicDesktop({ value, onChange }: MosaicDesktopProps) {
  const node = useMemo(() => toNode(value), [value]);

  const renderTile = useCallback((id: PanelId, path: MosaicPath) => (
    <MosaicWindow<PanelId> path={path} title={TITLES[id]()} createNode={() => "canvas"}>
      {id === "tools" ? <ToolsPanel /> : null}
      {id === "canvas" ? <SpriteCanvas /> : null}
      {id === "side" ? <SidePanel /> : null}
      {id === "timeline" ? <TimelinePanel /> : null}
    </MosaicWindow>
  ), []);

  return (
    <div className="mosaic-root absolute inset-0">
      <Mosaic<PanelId>
        className="mosaic-blueprint-theme mosaic-pixeluz"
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
        resize={{ minimumPaneSizePercentage: 8 }}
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
