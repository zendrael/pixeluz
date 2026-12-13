import { ScrollArea } from "@/components/ui/scroll-area";
import { ColorsPanel } from "@/ui-react/panels/ColorsPanel";
import { LayersPanel } from "@/ui-react/panels/LayersPanel";
import { PreviewPanel } from "@/ui-react/panels/PreviewPanel";

export function SidePanel() {
  return (
    <ScrollArea className="h-full">
      <PreviewPanel />
      <ColorsPanel />
      <LayersPanel />
    </ScrollArea>
  );
}
