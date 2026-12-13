import { Button, Tooltip } from "@fluentui/react-components";
import {
  CheckmarkCircleRegular,
  CircleRegular,
  DeleteRegular,
  DismissRegular,
  SelectAllOnRegular,
} from "@fluentui/react-icons";
import { useI18n } from "../../i18n";

export function SelectionBar({
  count,
  canComplete,
  canDelete,
  onSelectAll,
  onMarkCompleted,
  onMarkIncomplete,
  onDelete,
  onClear,
}: {
  count: number;
  canComplete: boolean;
  canDelete: boolean;
  onSelectAll: () => void;
  onMarkCompleted: () => void;
  onMarkIncomplete: () => void;
  onDelete: () => void;
  onClear: () => void;
}) {
  const { t, tf } = useI18n();

  return (
    <div className="glint-selection" role="status">
      <span className="glint-selection-count">
        {tf(t.selectionCount, { count })}
      </span>
      <div className="glint-selection-actions">
        <Tooltip content={t.actionSelectAll} relationship="label">
          <Button
            appearance="subtle"
            size="small"
            icon={<SelectAllOnRegular />}
            onClick={onSelectAll}
          />
        </Tooltip>
        {canComplete && (
          <>
            <Tooltip content={t.actionMarkComplete} relationship="label">
              <Button
                appearance="subtle"
                size="small"
                icon={<CheckmarkCircleRegular />}
                onClick={onMarkCompleted}
              />
            </Tooltip>
            <Tooltip content={t.actionMarkIncomplete} relationship="label">
              <Button
                appearance="subtle"
                size="small"
                icon={<CircleRegular />}
                onClick={onMarkIncomplete}
              />
            </Tooltip>
          </>
        )}
        {canDelete && (
          <Tooltip content={t.actionDeleteSelected} relationship="label">
            <Button
              appearance="subtle"
              size="small"
              icon={<DeleteRegular />}
              onClick={onDelete}
            />
          </Tooltip>
        )}
        <Tooltip content={t.actionClearSelection} relationship="label">
          <Button
            appearance="subtle"
            size="small"
            icon={<DismissRegular />}
            onClick={onClear}
          />
        </Tooltip>
      </div>
    </div>
  );
}
