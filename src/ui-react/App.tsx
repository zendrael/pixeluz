import { Suspense, lazy, useEffect, useState } from "react";
import type { Workspace } from "@/app/workspace";
import type { Locale } from "@/ui/i18n";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Header } from "@/ui-react/chrome/Header";
import { DocTabs } from "@/ui-react/chrome/DocTabs";
import { OptionsBar } from "@/ui-react/chrome/OptionsBar";
import { StatusBar } from "@/ui-react/chrome/StatusBar";
import { DialogProvider, useDialogs, type DialogId } from "@/ui-react/dialogs/dialog-context";
import { DialogHost } from "@/ui-react/dialogs/DialogHost";
import { useIsDesktop } from "@/ui-react/hooks/useIsDesktop";
import { useShortcuts } from "@/ui-react/hooks/useShortcuts";
import { useMosaicLayout } from "@/ui-react/layout/useMosaicLayout";
import { MobileShell } from "@/ui-react/layout/MobileShell";
import { FilePickers } from "@/ui-react/FilePickers";
import { WorkspaceProvider } from "@/ui-react/workspace-context";

const MosaicDesktop = lazy(() => import("@/ui-react/layout/MosaicDesktop"));

type AppProps = {
  workspace: Workspace;
  onLocaleChange: (locale: Locale, reopen?: "settings" | "shortcuts") => void;
};

export function App({ workspace, onLocaleChange }: AppProps) {
  const initial =
    workspace.reopen === "settings" || workspace.reopen === "shortcuts" ? workspace.reopen : null;

  return (
    <WorkspaceProvider workspace={workspace}>
      <DialogProvider initial={initial}>
        <TooltipProvider>
          <AppShell workspace={workspace} onLocaleChange={onLocaleChange} />
        </TooltipProvider>
      </DialogProvider>
    </WorkspaceProvider>
  );
}

function AppShell({
  workspace,
  onLocaleChange,
}: {
  workspace: Workspace;
  onLocaleChange: AppProps["onLocaleChange"];
}) {
  useShortcuts(workspace);
  const desktop = useIsDesktop();
  const mosaic = useMosaicLayout();
  const { openDialog } = useDialogs();

  useEffect(() => {
    if (workspace.reopen === "settings") openDialog("settings");
    if (workspace.reopen === "shortcuts") openDialog("shortcuts");
  }, [workspace.reopen, openDialog]);

  return (
    <div className="flex h-full max-h-dvh min-h-0 flex-col overflow-hidden bg-background text-foreground">
      <Header
        mosaicValue={desktop ? mosaic.value : null}
        onResetLayout={mosaic.reset}
        onShowPanel={mosaic.showPanel}
      />
      <DocTabs />
      <OptionsBar />
      <div className="relative min-h-0 min-w-0 flex-1">
        {desktop ? (
          <Suspense fallback={null}>
            <MosaicDesktop value={mosaic.value} onChange={mosaic.setValue} />
          </Suspense>
        ) : (
          <MobileShell />
        )}
      </div>
      <StatusBar />
      <FilePickers />
      <DialogHost />
      <Dialogs onLocaleChange={onLocaleChange} />
    </div>
  );
}

const NewSpriteDialog = lazy(() => import("@/ui-react/dialogs/NewSpriteDialog").then((m) => ({ default: m.NewSpriteDialog })));
const OpenDialog = lazy(() => import("@/ui-react/dialogs/OpenDialog").then((m) => ({ default: m.OpenDialog })));
const SettingsDialog = lazy(() => import("@/ui-react/dialogs/SettingsDialog").then((m) => ({ default: m.SettingsDialog })));
const ShortcutsDialog = lazy(() => import("@/ui-react/dialogs/ShortcutsDialog").then((m) => ({ default: m.ShortcutsDialog })));
const VideoExportDialog = lazy(() => import("@/ui-react/dialogs/VideoExportDialog").then((m) => ({ default: m.VideoExportDialog })));
const AnimPreviewDialog = lazy(() => import("@/ui-react/dialogs/AnimPreviewDialog").then((m) => ({ default: m.AnimPreviewDialog })));

/** Each dialog loads and mounts on first open, then stays mounted so its close animation runs. */
function Dialogs({ onLocaleChange }: { onLocaleChange: AppProps["onLocaleChange"] }) {
  const { open } = useDialogs();
  const [seen, setSeen] = useState<ReadonlySet<DialogId>>(() => new Set(open ? [open] : []));
  if (open && !seen.has(open)) setSeen(new Set([...seen, open]));
  return (
    <Suspense fallback={null}>
      {seen.has("new") ? <NewSpriteDialog /> : null}
      {seen.has("open") ? <OpenDialog /> : null}
      {seen.has("settings") ? <SettingsDialog onLocaleChange={onLocaleChange} /> : null}
      {seen.has("shortcuts") ? <ShortcutsDialog /> : null}
      {seen.has("video") ? <VideoExportDialog /> : null}
      {seen.has("anim-preview") ? <AnimPreviewDialog /> : null}
    </Suspense>
  );
}
