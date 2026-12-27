import { useMemo } from "react";
import { useToast } from "@siiway/ui-react";

/** The library's toast stack, deduplicated and capped at three.
 *  Mounted once inside `UiProvider` in `app/Providers.tsx`. */
export { ToastProvider } from "@siiway/ui-react";

/** A thin adapter over the library's `useToast`, keeping the intent helpers
 *  (`notify.success` / `notify.error` / `notify.info`) the call sites use. */
// eslint-disable-next-line react-refresh/only-export-components
export function useNotify() {
  const notify = useToast();
  return useMemo(
    () => ({
      success: (title: string) => notify(title, "success"),
      error: (title: string) => notify(title, "error"),
      info: (title: string) => notify(title, "info"),
    }),
    [notify],
  );
}
