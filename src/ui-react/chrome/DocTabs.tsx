import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { text } from "@/ui/i18n";
import { useWorkspace } from "@/ui-react/workspace-context";
import { cn } from "@/lib/utils";

export function DocTabs() {
  const { workspace } = useWorkspace();

  return (
    <div className="flex h-8 shrink-0 items-center gap-1 overflow-x-auto border-b bg-background px-2">
      {workspace.sessions.map((session, index) => {
        const active = index === workspace.activeIndex;
        return (
          <div key={session.doc.id} className="flex shrink-0 items-center">
            <Button
              type="button"
              size="xs"
              variant={active ? "default" : "outline"}
              className={cn("max-w-[9rem] truncate rounded-r-none", active && "z-[1]")}
              onClick={() => workspace.switchTab(index)}
            >
              {session.doc.name}
              {session.dirty ? " •" : ""}
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="outline"
              className="rounded-l-none border-l-0"
              title={text.closeTab}
              aria-label={text.closeTab}
              onClick={() => void workspace.closeTab(index)}
            >
              <X />
            </Button>
          </div>
        );
      })}
      <Button
        type="button"
        size="icon-xs"
        variant="ghost"
        title={text.addTab}
        aria-label={text.addTab}
        onClick={() => workspace.addTab()}
      >
        <Plus />
      </Button>
    </div>
  );
}
