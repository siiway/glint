import { useMemo } from "react";
import {
  Toaster,
  useToastController,
  Toast,
  ToastTitle,
  ToastBody,
  ToastFooter,
  Button,
} from "@fluentui/react-components";
import type { ToastIntent } from "@fluentui/react-components";

export const TOASTER_ID = "glint-toaster";

type ToastOptions = {
  intent?: ToastIntent;
  body?: string;
  /** A single undo-style action shown at the toast's foot. */
  action?: { label: string; onClick: () => void };
  timeout?: number;
};

export function AppToaster() {
  const { dispatchToast } = useToastController();
  void dispatchToast;
  return <Toaster toasterId={TOASTER_ID} position="bottom-end" limit={3} />;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useNotify() {
  const { dispatchToast } = useToastController(TOASTER_ID);

  return useMemo(() => {
    const notify = (title: string, options: ToastOptions = {}) => {
      const { intent = "info", body, action, timeout = 5000 } = options;
      dispatchToast(
        <Toast>
          <ToastTitle>{title}</ToastTitle>
          {body && <ToastBody>{body}</ToastBody>}
          {action && (
            <ToastFooter>
              <Button
                appearance="transparent"
                size="small"
                onClick={() => {
                  action.onClick();
                }}
              >
                {action.label}
              </Button>
            </ToastFooter>
          )}
        </Toast>,
        { intent, timeout },
      );
    };

    return {
      success: (title: string, options?: Omit<ToastOptions, "intent">) =>
        notify(title, { ...options, intent: "success" }),
      error: (title: string, options?: Omit<ToastOptions, "intent">) =>
        notify(title, { ...options, intent: "error" }),
      info: (title: string, options?: Omit<ToastOptions, "intent">) =>
        notify(title, { ...options, intent: "info" }),
    };
  }, [dispatchToast]);
}
