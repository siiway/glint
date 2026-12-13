import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
} from "@fluentui/react-components";
import { useI18n } from "../../i18n";

type Shortcut = { keys: string[]; label: string };

export function KeyboardHelp({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useI18n();

  const groups: { title: string; items: Shortcut[] }[] = [
    {
      title: t.keyboardSectionMove,
      items: [
        { keys: ["j", "↑"], label: t.keyboardMovePrev },
        { keys: ["k", "↓"], label: t.keyboardMoveNext },
        { keys: ["g", "g"], label: t.keyboardMoveFirst },
        { keys: ["G"], label: t.keyboardMoveLast },
        { keys: ["←", "→"], label: t.keyboardCollapse },
      ],
    },
    {
      title: t.keyboardSectionAct,
      items: [
        { keys: ["x"], label: t.keyboardComplete },
        { keys: ["e"], label: t.keyboardEdit },
        { keys: ["o"], label: t.keyboardAddAfter },
        { keys: ["Enter"], label: t.keyboardAddChild },
        { keys: ["a"], label: t.keyboardAssign },
        { keys: ["c"], label: t.keyboardComment },
        { keys: ["m"], label: t.keyboardMoveToList },
        { keys: ["d", "d"], label: t.keyboardDelete },
        { keys: ["Space"], label: t.keyboardSelect },
      ],
    },
    {
      title: t.keyboardSectionLists,
      items: [
        { keys: ["h"], label: t.keyboardPrevSet },
        { keys: ["l"], label: t.keyboardNextSet },
        { keys: ["Ctrl", "K"], label: t.keyboardSearch },
        { keys: ["Ctrl", "K"], label: t.selectSpaceTitle },
        { keys: ["Ctrl", "K"], label: t.sidebarSettings },
        { keys: ["Ctrl", "K"], label: t.keyboardHelp },
        { keys: ["?"], label: t.keyboardHelp },
        { keys: ["Esc"], label: t.keyboardClose },
      ],
    },
  ];

  return (
    <Dialog open={open} onOpenChange={(_, data) => !data.open && onClose()}>
      <DialogSurface style={{ maxWidth: 620 }}>
        <DialogBody>
          <DialogTitle>{t.keyboardNav}</DialogTitle>
          <DialogContent>
            <p className="glint-hint">{t.keyboardNavHint}</p>
            <div className="glint-keys">
              {groups.map((group) => (
                <section key={group.title} className="glint-keys-group">
                  <h3 className="glint-keys-title">{group.title}</h3>
                  {group.items.map((item) => (
                    <div key={item.label} className="glint-keys-row">
                      <span className="glint-keys-label">{item.label}</span>
                      <span className="glint-keys-combo">
                        {item.keys.map((key, index) => (
                          <kbd key={`${key}-${index}`} className="glint-kbd">
                            {key}
                          </kbd>
                        ))}
                      </span>
                    </div>
                  ))}
                </section>
              ))}
            </div>
            <p className="glint-hint">{t.keyboardHelpHint}</p>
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
