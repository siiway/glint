import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
} from "@fluentui/react-components";
import { useI18n } from "../i18n";
import { useAuth } from "../lib/auth";
import {
  dismissAppTokenWarning,
  setWelcomeMessage,
  useSessionFlags,
} from "../lib/session";

/** The two sign-in notices: an app-token warning, and the operator's welcome. */
export function SignInNotices() {
  const { t } = useI18n();
  const { logout } = useAuth();
  const flags = useSessionFlags();
  const welcome = flags.welcome?.trim();

  return (
    <>
      <Dialog
        open={flags.appToken}
        modalType="alert"
        onOpenChange={(_, data) => {
          if (!data.open) dismissAppTokenWarning();
        }}
      >
        <DialogSurface>
          <DialogBody>
            <DialogTitle>{t.appTokenWarningTitle}</DialogTitle>
            <DialogContent>{t.appTokenWarningBody}</DialogContent>
            <DialogActions>
              <Button appearance="secondary" onClick={dismissAppTokenWarning}>
                {t.continue}
              </Button>
              <Button appearance="primary" onClick={() => void logout()}>
                {t.signOut}
              </Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>

      <Dialog
        open={!!welcome}
        onOpenChange={(_, data) => {
          if (!data.open) setWelcomeMessage(null);
        }}
      >
        <DialogSurface>
          <DialogBody>
            <DialogTitle>{t.welcomeDialogTitle}</DialogTitle>
            <DialogContent>
              <div className="glint-dialog-text">{welcome}</div>
            </DialogContent>
            <DialogActions>
              <Button
                appearance="primary"
                onClick={() => setWelcomeMessage(null)}
              >
                {t.welcomeDialogDismiss}
              </Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </>
  );
}
