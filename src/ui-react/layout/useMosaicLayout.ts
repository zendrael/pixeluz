import { useCallback, useState } from "react";
import {
  collectLeaves,
  missingPanels,
  readMosaicLayout,
  resetMosaicLayout,
  writeMosaicLayout,
  type MosaicTree,
  type PanelId,
} from "@/ui/mosaic-layout";

export function useMosaicLayout() {
  const [value, setValue] = useState<MosaicTree>(() => readMosaicLayout());

  const reset = useCallback(() => {
    setValue(resetMosaicLayout());
  }, []);

  const showPanel = useCallback((id: PanelId) => {
    void import("react-mosaic-component").then(({ createBalancedTreeFromLeaves }) => {
      setValue((current) => {
        const leaves = collectLeaves(current);
        if (leaves.includes(id)) return current;
        const tree = (createBalancedTreeFromLeaves([...leaves, id]) ?? id) as MosaicTree;
        writeMosaicLayout(tree);
        return tree;
      });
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
