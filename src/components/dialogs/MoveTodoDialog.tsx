import { useMemo, useState } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Spinner,
} from "@fluentui/react-components";
import { ArrowDownRegular, ArrowUpRegular } from "@fluentui/react-icons";
import { Select } from "@siiway/ui-react";
import { useI18n } from "../../i18n";
import type { TodoSet } from "../../types";

export function MoveTodoDialog({
  open,
  onClose,
  sets,
  currentSetId,
  todoTitle,
  onMove,
}: {
  open: boolean;
  onClose: () => void;
  sets: TodoSet[];
  currentSetId: string;
  todoTitle?: string;
  onMove: (
    targetSetId: string,
    insertAt: "top" | "bottom",
  ) => Promise<{ ok: boolean; error?: string }>;
}) {
  const { t } = useI18n();

  const defaultSetId = useMemo(
    () => sets.find((set) => set.id !== currentSetId)?.id ?? sets[0]?.id ?? "",
    [sets, currentSetId],
  );

  const [targetSetId, setTargetSetId] = useState(defaultSetId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [openedFor, setOpenedFor] = useState(open);
  if (open !== openedFor) {
    setOpenedFor(open);
    if (open) {
      setTargetSetId(defaultSetId);
      setError(null);
      setBusy(false);
    }
  }

  const run = async (insertAt: "top" | "bottom") => {
    if (!targetSetId || busy) return;
    setBusy(true);
    setError(null);
    const result = await onMove(targetSetId, insertAt);
    setBusy(false);
    if (result.ok) onClose();
    else setError(result.error || t.moveFailed);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(_, data) => !data.open && !busy && onClose()}
    >
      <DialogSurface style={{ maxWidth: 460 }}>
        <DialogBody>
          <DialogTitle>{t.moveTodoTitle}</DialogTitle>
          <DialogContent>
            <div className="glint-form">
              {todoTitle && <p className="glint-ellipsis">{todoTitle}</p>}
              <label className="glint-field">
                <span className="glint-field-label">
                  {t.moveTodoSelectList}
                </span>
                <Select
                  value={targetSetId}
                  onChange={(_, data) => setTargetSetId(data.value)}
                >
                  {sets.map((set) => (
                    <option key={set.id} value={set.id}>
                      {set.id === currentSetId
                        ? `${set.name} (${t.moveCurrentList})`
                        : set.name}
                    </option>
                  ))}
                </Select>
              </label>
              {error && <p className="glint-error">{error}</p>}
            </div>
          </DialogContent>
          <DialogActions>
            <Button appearance="secondary" onClick={onClose} disabled={busy}>
              {t.cancel}
            </Button>
            <Button
              appearance="secondary"
              icon={busy ? <Spinner size="tiny" /> : <ArrowUpRegular />}
              onClick={() => void run("top")}
              disabled={busy || !targetSetId}
            >
              {t.transferInsertTop}
            </Button>
            <Button
              appearance="primary"
              icon={busy ? <Spinner size="tiny" /> : <ArrowDownRegular />}
              onClick={() => void run("bottom")}
              disabled={busy || !targetSetId}
            >
              {t.transferInsertBottom}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
