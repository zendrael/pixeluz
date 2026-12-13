import { useEffect } from "react";
import type { Workspace } from "@/app/workspace";
import type { Locale } from "@/ui/i18n";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Header } from "@/ui-react/chrome/Header";
import { DocTabs } from "@/ui-react/chrome/DocTabs";
import { OptionsBar } from "@/ui-react/chrome/OptionsBar";
import { StatusBar } from "@/ui-react/chrome/StatusBar";
import { DialogProvider, useDialogs } from "@/ui-react/dialogs/dialog-context";
import { DialogHost } from "@/ui-react/dialogs/DialogHost";
import { NewSpriteDialog } from "@/ui-react/dialogs/NewSpriteDialog";
import { OpenDialog } from "@/ui-react/dialogs/OpenDialog";
import { SettingsDialog } from "@/ui-react/dialogs/SettingsDialog";
import { ShortcutsDialog } from "@/ui-react/dialogs/ShortcutsDialog";
import { VideoExportDialog } from "@/ui-react/dialogs/VideoExportDialog";
import { AnimPreviewDialog } from "@/ui-react/dialogs/AnimPreviewDialog";
import { useIsDesktop } from "@/ui-react/hooks/useIsDesktop";
import { useShortcuts } from "@/ui-react/hooks/useShortcuts";
import { MosaicDesktop, useMosaicLayout } from "@/ui-react/layout/MosaicDesktop";
import { MobileShell } from "@/ui-react/layout/MobileShell";
import { FilePickers } from "@/ui-react/FilePickers";
import { WorkspaceProvider } from "@/ui-react/workspace-context";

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
          <Toaster />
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
          <MosaicDesktop value={mosaic.value} onChange={mosaic.setValue} />
        ) : (
          <MobileShell />
        )}
      </div>
      <StatusBar />
      <FilePickers />
      <DialogHost />
      <NewSpriteDialog />
      <OpenDialog />
      <SettingsDialog onLocaleChange={onLocaleChange} />
      <ShortcutsDialog />
      <VideoExportDialog />
      <AnimPreviewDialog />
    </div>
  );
}
