import { TOOL_META } from "@/tools/catalog";
import { formatChord } from "@/input/shortcuts";
import { text } from "@/ui/i18n";
import { toolIcon } from "@/ui-react/icons";
import { useWorkspaceApi, useWorkspaceSelector } from "@/ui-react/workspace-context";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ToolsPanel({ horizontal = false }: { horizontal?: boolean }) {
  const workspace = useWorkspaceApi();
  const tool = useWorkspaceSelector((ws) => ws.tool);
  const bindings = useWorkspaceSelector((ws) => ws.bindings);

  return (
    <nav
      className={cn(
        "gap-0.5 p-1",
        horizontal
          ? "flex overflow-x-auto"
          : "flex h-full w-min max-w-full min-w-0 flex-col overflow-y-auto",
      )}
      aria-label={text.tools}
    >
      {TOOL_META.map((meta) => {
        const Icon = toolIcon(meta.id);
        const label = text[meta.labelKey];
        const hint = formatChord(bindings[meta.id]);
        const active = tool.id === meta.id;
        return (
          <Button
            key={meta.id}
            type="button"
            size="icon-sm"
            variant={active ? "default" : "outline"}
            className="shrink-0"
            title={`${label} (${hint})`}
            aria-label={label}
            aria-pressed={active}
            onClick={() => workspace.setTool(meta.id)}
          >
            <Icon className="size-4" />
          </Button>
        );
      })}
    </nav>
  );
}
