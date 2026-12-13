import { Button } from "@fluentui/react-components";
import { CopyRegular } from "@fluentui/react-icons";
import {
  CopyButton as UiCopyButton,
  useUiStrings,
  type CopyButtonProps,
} from "@siiway/ui-react";
import { useNotify } from "../lib/toast";

export function CopyButton(props: CopyButtonProps) {
  const strings = useUiStrings();
  const notify = useNotify();
  if (typeof navigator.clipboard?.writeText === "function")
    return <UiCopyButton {...props} />;

  const copy = (button: HTMLElement) => {
    const field = document.createElement("textarea");
    try {
      field.value =
        typeof props.text === "function" ? props.text() : props.text;
      field.readOnly = true;
      field.style.cssText =
        "position:fixed;inset:0 auto auto 0;opacity:0;pointer-events:none";
      (button.closest('[role="dialog"]') ?? document.body).append(field);
      field.select();
      if (document.execCommand("copy")) notify.success(strings.copied);
      else notify.error(strings.copyFailed);
    } catch {
      notify.error(strings.copyFailed);
    } finally {
      field.remove();
      button.focus({ preventScroll: true });
    }
  };
  return (
    <Button
      appearance={props.appearance ?? "subtle"}
      size={props.size ?? "small"}
      className={props.className}
      disabled={props.disabled}
      icon={props.icon ?? <CopyRegular />}
      aria-label={props.children ? undefined : (props.label ?? strings.copy)}
      onClick={(e) => copy(e.currentTarget)}
    >
      {props.children}
    </Button>
  );
}
