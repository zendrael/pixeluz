import type { ReactNode } from "react";
import {
  Download,
  FileImage,
  FilePlus,
  FileType,
  Film,
  FolderOpen,
  Grid3x3,
  Images,
  Keyboard,
  LayoutGrid,
  LayoutTemplate,
  Maximize2,
  Menu,
  Redo2,
  Save,
  Settings,
  Undo2,
  Upload,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { text } from "@/ui/i18n";
import { missingPanels, type PanelId } from "@/ui/mosaic-layout";
import { useDialogs } from "@/ui-react/dialogs/dialog-context";
import { useWorkspace } from "@/ui-react/workspace-context";
import { cn } from "@/lib/utils";

const PANEL_LABEL: Record<PanelId, () => string> = {
  tools: () => text.tools,
  canvas: () => text.canvasPanel,
  preview: () => text.preview,
  colors: () => text.colors,
  layers: () => text.layers,
  timeline: () => text.animation,
};

type HeaderProps = {
  mosaicValue: import("@/ui/mosaic-layout").MosaicTree | null;
  onResetLayout: () => void;
  onShowPanel: (id: PanelId) => void;
};

export function Header({ mosaicValue, onResetLayout, onShowPanel }: HeaderProps) {
  const { workspace, session } = useWorkspace();
  const { openDialog } = useDialogs();
  const flash = workspace.getFlash();
  const missing = mosaicValue ? missingPanels(mosaicValue) : [];

  return (
    <header className="flex h-9 shrink-0 items-center gap-2 border-b bg-background px-2">
      <span className="text-sm font-semibold tracking-tight">{text.appName}</span>
      <Input
        className="h-7 max-w-[10rem] text-xs"
        value={session.doc.name}
        aria-label={text.appName}
        onChange={(event) => workspace.setDocName(event.target.value)}
      />
      <div
        id="flash"
        className={cn(
          "min-w-0 flex-1 truncate text-xs",
          flash?.tone === "danger" ? "text-destructive" : "text-muted-foreground",
        )}
        role="status"
      >
        {flash?.message ?? ""}
      </div>
      <div className="ms-auto hidden shrink-0 items-center gap-0.5 overflow-x-auto lg:flex">
        <IconBtn title={text.newSprite} onClick={() => openDialog("new")}>
          <FilePlus />
        </IconBtn>
        <IconBtn title={text.open} onClick={() => openDialog("open")}>
          <FolderOpen />
        </IconBtn>
        <IconBtn title={text.save} onClick={() => void workspace.save()}>
          <Save />
        </IconBtn>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="outline" size="icon-xs" title={text.exportMenu} aria-label={text.exportMenu}>
              <Upload className="size-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => workspace.exportPng()}>{text.exportPng}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => workspace.exportGif()}>{text.exportGif}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => openDialog("video")}>{text.exportVideo}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => workspace.exportSequence()}>{text.exportSequence}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => workspace.exportSheet()}>{text.exportSheet}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => workspace.exportAse()}>{text.exportAse}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <IconBtn title={text.download} onClick={() => workspace.downloadProject()}>
          <Download />
        </IconBtn>
        <IconBtn title={text.undo} disabled={!session.canUndo} onClick={() => workspace.undo()}>
          <Undo2 />
        </IconBtn>
        <IconBtn title={text.redo} disabled={!session.canRedo} onClick={() => workspace.redo()}>
          <Redo2 />
        </IconBtn>
        <IconBtn title={text.shortcuts} onClick={() => openDialog("shortcuts")}>
          <Keyboard />
        </IconBtn>
        <IconBtn title={text.grid} onClick={() => workspace.togglePixelGrid()}>
          <Grid3x3 />
        </IconBtn>
        <IconBtn title={text.fit} onClick={() => workspace.fitView()}>
          <Maximize2 />
        </IconBtn>
        <IconBtn title={text.settings} onClick={() => openDialog("settings")}>
          <Settings />
        </IconBtn>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon-xs"
              title={text.panelsMenu}
              aria-label={text.panelsMenu}
            >
              <LayoutTemplate className="size-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{text.panelsMenu}</DropdownMenuLabel>
            {missing.length === 0 ? (
              <DropdownMenuItem disabled>{text.panelsAllVisible}</DropdownMenuItem>
            ) : (
              missing.map((id) => (
                <DropdownMenuItem key={id} onClick={() => onShowPanel(id)}>
                  {PANEL_LABEL[id]()}
                </DropdownMenuItem>
              ))
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onResetLayout}>{text.resetLayout}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon-xs"
            className="lg:hidden"
            title={text.menu}
            aria-label={text.menu}
          >
            <Menu className="size-3.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-[12rem]">
          <MenuItem icon={<FilePlus />} label={text.newSprite} onClick={() => openDialog("new")} />
          <MenuItem icon={<FolderOpen />} label={text.open} onClick={() => openDialog("open")} />
          <MenuItem icon={<Save />} label={text.save} onClick={() => void workspace.save()} />
          <DropdownMenuSeparator />
          <DropdownMenuLabel>{text.exportMenu}</DropdownMenuLabel>
          <MenuItem icon={<FileImage />} label={text.exportPng} onClick={() => workspace.exportPng()} />
          <MenuItem icon={<Film />} label={text.exportGif} onClick={() => workspace.exportGif()} />
          <MenuItem icon={<Video />} label={text.exportVideo} onClick={() => openDialog("video")} />
          <MenuItem icon={<Images />} label={text.exportSequence} onClick={() => workspace.exportSequence()} />
          <MenuItem icon={<LayoutGrid />} label={text.exportSheet} onClick={() => workspace.exportSheet()} />
          <MenuItem icon={<FileType />} label={text.exportAse} onClick={() => workspace.exportAse()} />
          <MenuItem icon={<Download />} label={text.download} onClick={() => workspace.downloadProject()} />
          <DropdownMenuSeparator />
          <MenuItem
            icon={<Undo2 />}
            label={text.undo}
            disabled={!session.canUndo}
            onClick={() => workspace.undo()}
          />
          <MenuItem
            icon={<Redo2 />}
            label={text.redo}
            disabled={!session.canRedo}
            onClick={() => workspace.redo()}
          />
          <DropdownMenuSeparator />
          <MenuItem icon={<Keyboard />} label={text.shortcuts} onClick={() => openDialog("shortcuts")} />
          <MenuItem icon={<Grid3x3 />} label={text.grid} onClick={() => workspace.togglePixelGrid()} />
          <MenuItem icon={<Maximize2 />} label={text.fit} onClick={() => workspace.fitView()} />
          <MenuItem icon={<Settings />} label={text.settings} onClick={() => openDialog("settings")} />
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}

function IconBtn({
  title,
  onClick,
  disabled,
  children,
}: {
  title: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon-xs"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

function MenuItem({
  icon,
  label,
  onClick,
  disabled,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <DropdownMenuItem className="py-2" disabled={disabled} onClick={onClick}>
      {icon}
      {label}
    </DropdownMenuItem>
  );
}
