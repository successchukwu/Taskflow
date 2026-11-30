import { useCallback, useState } from "react";
import type { ReactNode } from "react";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";

export interface DiscardGuard {
  requestClose: () => void;
  discardDialog: ReactNode;
}

export function useDiscardGuard(dirty: boolean, onClose: () => void): DiscardGuard {
  const [confirming, setConfirming] = useState(false);

  const requestClose = useCallback(() => {
    if (dirty) {
      setConfirming(true);
      return;
    }
    onClose();
  }, [dirty, onClose]);

  const discardDialog = (
    <ConfirmDialog
      open={confirming}
      title="Discard changes?"
      message="You have unsaved changes. If you close now, your edits will be lost."
      confirmLabel="Discard changes"
      cancelLabel="Keep editing"
      danger
      onConfirm={() => {
        setConfirming(false);
        window.setTimeout(onClose, 0);
      }}
      onCancel={() => setConfirming(false)}
    />
  );

  return { requestClose, discardDialog };
}
