import type { ReactElement, ReactNode } from "react";
import { X } from "lucide-react";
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
export const MOSAIC_TOOLBAR_CONTROLS: ReactElement[] = [<CloseControl key="close" />];