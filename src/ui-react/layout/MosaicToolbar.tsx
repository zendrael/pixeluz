import type { ReactElement, ReactNode } from "react";
import { Columns2, Maximize2, Replace, X } from "lucide-react";
import { useMosaic, useMosaicWindow } from "react-mosaic-component";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { text } from "@/ui/i18n";
import { cn } from "@/lib/utils";

function MosaicIconButton({
  label,
  className,
  onClick,
  children,
}: {
  label: string;
  className?: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          className={cn("mosaic-default-control mosaic-icon-control", className)}
          aria-label={label}
          onClick={onClick}
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={4}>
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

function ReplaceControl() {
  const { mosaicWindowActions } = useMosaicWindow();
  return (
    <MosaicIconButton
      label={text.panelReplace}
      className="replace-button"
      onClick={() => {
        void mosaicWindowActions.replaceWithNew().catch(() => undefined);
      }}
    >
      <Replace className="size-3.5" aria-hidden />
    </MosaicIconButton>
  );
}

function SplitControl() {
  const { mosaicWindowActions } = useMosaicWindow();
  return (
    <MosaicIconButton
      label={text.panelSplit}
      className="split-button"
      onClick={() => {
        void mosaicWindowActions.split().catch(() => undefined);
      }}
    >
      <Columns2 className="size-3.5" aria-hidden />
    </MosaicIconButton>
  );
}

function ExpandControl() {
  const { mosaicActions } = useMosaic();
  const { mosaicWindowActions } = useMosaicWindow();
  return (
    <MosaicIconButton
      label={text.expandPanel}
      className="expand-button"
      onClick={() => {
        mosaicActions.expand(mosaicWindowActions.getPath());
      }}
    >
      <Maximize2 className="size-3.5" aria-hidden />
    </MosaicIconButton>
  );
}

function CloseControl() {
  const { mosaicActions } = useMosaic();
  const { mosaicWindowActions } = useMosaicWindow();
  return (
    <MosaicIconButton
      label={text.close}
      className="close-button"
      onClick={() => {
        mosaicActions.remove(mosaicWindowActions.getPath());
      }}
    >
      <X className="size-3.5" aria-hidden />
    </MosaicIconButton>
  );
}

/** Icon toolbar for mosaic windows (replaces Blueprint text fallbacks). */
export const MOSAIC_TOOLBAR_CONTROLS: ReactElement[] = [
  <ReplaceControl key="replace" />,
  <SplitControl key="split" />,
  <ExpandControl key="expand" />,
  <CloseControl key="close" />,
];
