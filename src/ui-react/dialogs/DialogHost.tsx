import { useEffect, useRef } from "react";
import { bindDialog, resetDialogForTests } from "@/ui/dialog";
import { text } from "@/ui/i18n";
import { Button } from "@/components/ui/button";

/** Mounts the imperative confirm/alert dialog for askConfirm / askAlert. */
export function DialogHost() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    bindDialog(host, (element) => ({
      show: () => {
        element.hidden = false;
        element.classList.add("show", "flex");
        element.classList.remove("hidden");
      },
      hide: () => {
        element.classList.remove("show", "flex");
        element.classList.add("hidden");
        element.hidden = true;
        element.dispatchEvent(new Event("hidden.bs.modal"));
      },
    }));
    return () => {
      resetDialogForTests();
    };
  }, []);

  return (
    <div ref={hostRef}>
      <div
        id="modal-dialog"
        className="modal fixed inset-0 z-[100] hidden items-center justify-center bg-black/50 p-4"
        hidden
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
      >
        <div className="w-full max-w-sm rounded-lg border bg-background p-4 shadow-lg">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 id="dialog-title" className="text-sm font-semibold">
              {text.dialogTitle}
            </h2>
            <Button type="button" size="xs" variant="outline" data-dialog="close">
              {text.close}
            </Button>
          </div>
          <p id="dialog-message" className="mb-4 text-sm" />
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="outline" data-dialog="cancel">
              {text.cancel}
            </Button>
            <Button type="button" size="sm" data-dialog="confirm">
              {text.dialogConfirm}
            </Button>
            <Button type="button" size="sm" data-dialog="ok" hidden>
              {text.dialogOk}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
