import { Button, Spinner } from "@fluentui/react-components";
import { useUiStrings } from "@siiway/ui-react";

export function SettingsSaveFooter({
  dirty,
  saving,
  disabled,
  onDiscard,
  onSave,
}: {
  dirty: boolean;
  saving: boolean;
  disabled?: boolean;
  onDiscard: () => void;
  onSave: () => void;
}) {
  const strings = useUiStrings();
  return (
    <div className="glint-section-foot">
      {(dirty || saving) && (
        <Button
          appearance="subtle"
          disabled={saving || disabled}
          onClick={onDiscard}
        >
          {strings.discardChanges}
        </Button>
      )}
      <Button
        appearance="primary"
        aria-label={strings.saveChanges}
        aria-busy={saving}
        disabled={!dirty || saving || disabled}
        onClick={onSave}
      >
        {saving ? <Spinner size="tiny" /> : strings.saveChanges}
      </Button>
    </div>
  );
}
