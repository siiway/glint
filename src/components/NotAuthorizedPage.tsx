import { useNavigate } from "react-router-dom";
import {
  Button,
  Title1,
  Body1,
  makeStyles,
  tokens,
} from "@fluentui/react-components";
import { LockClosed24Regular } from "@fluentui/react-icons";
import { useI18n } from "../i18n";
import { AuthShell } from "./AuthShell";

const useStyles = makeStyles({
  icon: {
    fontSize: "48px",
    color: tokens.colorPaletteRedForeground1,
    marginBottom: "16px",
    display: "flex",
    justifyContent: "center",
  },
  title: {
    marginBottom: "8px",
  },
  subtitle: {
    marginBottom: "24px",
    color: tokens.colorNeutralForeground3,
  },
});

export function NotAuthorizedPage() {
  const styles = useStyles();
  const navigate = useNavigate();
  const { t } = useI18n();

  return (
    <AuthShell>
      <div className={styles.icon}>
        <LockClosed24Regular />
      </div>
      <Title1 className={styles.title}>{t.notAuthorizedTitle}</Title1>
      <Body1 className={styles.subtitle}>{t.notAuthorizedDesc}</Body1>
      <Button appearance="primary" size="large" onClick={() => navigate("/")}>
        {t.notAuthorizedGoHome}
      </Button>
    </AuthShell>
  );
}
