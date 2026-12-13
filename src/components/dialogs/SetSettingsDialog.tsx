import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Input,
  Switch,
} from "@fluentui/react-components";
import { useI18n } from "../../i18n";
import type { TodoSet } from "../../types";
import { TimezoneSelector } from "./TimezoneSelector";

export function SetSettingsDialog({
  open,
  set,
  defaultTimezone,
  canEdit,
  onClose,
  onUpdate,
}: {
  open: boolean;
  set: TodoSet;
  defaultTimezone: string;
  canEdit: boolean;
  onClose: () => void;
  onUpdate: (patch: Partial<TodoSet>) => void;
}) {
  const { t } = useI18n();

  return (
    <Dialog open={open} onOpenChange={(_, data) => !data.open && onClose()}>
      <DialogSurface style={{ maxWidth: 560 }}>
        <DialogBody>
          <DialogTitle>{t.sidebarSetSettings}</DialogTitle>
          <DialogContent>
            <div className="glint-form">
              <label className="glint-field">
                <span className="glint-field-label">{t.rename}</span>
                <Input
                  className="glint-input"
                  value={set.name}
                  disabled={!canEdit}
                  onChange={(_, data) => onUpdate({ name: data.value })}
                />
              </label>

              <Switch
                label={t.setAutoRenew}
                checked={set.autoRenew}
                disabled={!canEdit}
                onChange={(_, data) => onUpdate({ autoRenew: data.checked })}
              />
              <p className="glint-hint">{t.setAutoRenewHint}</p>

              {set.autoRenew && (
                <label className="glint-field">
                  <span className="glint-field-label">{t.setRenewTime}</span>
                  <Input
                    type="time"
                    value={set.renewTime}
                    disabled={!canEdit}
                    onChange={(_, data) => onUpdate({ renewTime: data.value })}
                  />
                </label>
              )}

              <label className="glint-field">
                <span className="glint-field-label">{t.setTimezone}</span>
                <TimezoneSelector
                  value={set.timezone}
                  placeholder={defaultTimezone || "UTC"}
                  disabled={!canEdit}
                  onChange={(timezone) => onUpdate({ timezone })}
                />
                <span className="glint-hint">{t.setTimezoneHint}</span>
              </label>

              <Switch
                label={t.setSplitCompleted}
                checked={set.splitCompleted ?? false}
                disabled={!canEdit}
                onChange={(_, data) =>
                  onUpdate({ splitCompleted: data.checked })
                }
              />
              <p className="glint-hint">{t.setSplitCompletedHint}</p>
            </div>
          </DialogContent>
          <DialogActions>
            <Button appearance="primary" onClick={onClose}>
              {t.close}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
