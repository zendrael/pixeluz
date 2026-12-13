import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

export type DialogId =
  | "new"
  | "open"
  | "settings"
  | "shortcuts"
  | "video"
  | "anim-preview"
  | null;

type DialogApi = {
  open: DialogId;
  openDialog: (id: Exclude<DialogId, null>) => void;
  closeDialog: () => void;
};

const DialogCtx = createContext<DialogApi | null>(null);

export function DialogProvider({
  initial = null,
  children,
}: {
  initial?: Exclude<DialogId, null> | null;
  children: ReactNode;
}) {
  const [open, setOpen] = useState<DialogId>(initial);
  const openDialog = useCallback((id: Exclude<DialogId, null>) => setOpen(id), []);
  const closeDialog = useCallback(() => setOpen(null), []);
  const value = useMemo(() => ({ open, openDialog, closeDialog }), [open, openDialog, closeDialog]);
  return <DialogCtx.Provider value={value}>{children}</DialogCtx.Provider>;
}

export function useDialogs(): DialogApi {
  const value = useContext(DialogCtx);
  if (!value) throw new Error("useDialogs outside DialogProvider");
  return value;
}
