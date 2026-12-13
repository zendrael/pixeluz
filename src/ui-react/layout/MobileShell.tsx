import { SpriteCanvas } from "@/ui-react/canvas/SpriteCanvas";
import { ColorsPanel } from "@/ui-react/panels/ColorsPanel";
import { LayersPanel } from "@/ui-react/panels/LayersPanel";
import { PreviewPanel } from "@/ui-react/panels/PreviewPanel";
import { TimelinePanel } from "@/ui-react/panels/TimelinePanel";
import { ToolsPanel } from "@/ui-react/panels/ToolsPanel";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { text } from "@/ui/i18n";

export function MobileShell() {
  return (
    <div className="absolute inset-0 flex min-h-0 flex-col">
      <div className="relative min-h-0 min-w-0 flex-1">
        <SpriteCanvas />
      </div>
      <nav className="mobile-bar shrink-0 border-t bg-background" aria-label={text.tools}>
        <ToolsPanel horizontal />
        <div className="flex gap-1 px-1 pb-1">
          <Sheet>
            <SheetTrigger asChild>
              <Button type="button" size="sm" variant="outline" className="flex-1">
                {text.colors}
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="h-[80vh] p-0">
              <SheetHeader className="px-3 pt-3">
                <SheetTitle>{text.colors}</SheetTitle>
              </SheetHeader>
              <ScrollArea className="h-[calc(80vh-3.5rem)]">
                <PreviewPanel />
                <ColorsPanel />
              </ScrollArea>
            </SheetContent>
          </Sheet>
          <Sheet>
            <SheetTrigger asChild>
              <Button type="button" size="sm" variant="outline" className="flex-1">
                {text.layers}
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="h-[80vh] p-0">
              <SheetHeader className="px-3 pt-3">
                <SheetTitle>{text.layers}</SheetTitle>
              </SheetHeader>
              <ScrollArea className="h-[calc(80vh-3.5rem)]">
                <LayersPanel />
              </ScrollArea>
            </SheetContent>
          </Sheet>
          <Sheet>
            <SheetTrigger asChild>
              <Button type="button" size="sm" variant="outline" className="flex-1">
                {text.animation}
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="h-[85vh] p-0">
              <SheetHeader className="px-3 pt-3">
                <SheetTitle>{text.animation}</SheetTitle>
              </SheetHeader>
              <div className="h-[calc(85vh-3.5rem)]">
                <TimelinePanel />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </div>
  );
}
