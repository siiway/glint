import { Fragment, useState, type KeyboardEvent } from "react";
import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Input,
  MessageBar,
  MessageBarBody,
  Spinner,
  type DialogOpenChangeData,
  type DialogOpenChangeEvent,
} from "@fluentui/react-components";
import { ArrowResetRegular } from "@fluentui/react-icons";
import {
  DEFAULT_KEYS,
  bindingsFor,
  isAllowedKey,
  keyConflict,
  keyLabel,
  type KeyBindings,
  type ShortcutId,
} from "../../../shared/shortcuts";
import { useUserSettings } from "../../hooks/useUserSettings";
import { useNotify } from "../../lib/toast";
import { useI18n } from "../../i18n";
import "./keyboard.css";
import {
  DEFAULT_PREFIXES,
  prefixesFor,
  scopes,
  validPrefixes,
} from "../../../shared/searchPrefixes";

type ShortcutGroupKey = "move" | "act" | "lists";

const SHORTCUT_IDS = Object.keys(DEFAULT_KEYS) as ShortcutId[];

const GROUP_IDS: Record<ShortcutGroupKey, readonly ShortcutId[]> = {
  move: ["prev", "next", "first", "last"],
  act: [
    "toggle",
    "edit",
    "create",
    "addAfter",
    "addChild",
    "assign",
    "comment",
    "move",
    "delete",
    "select",
  ],
  lists: ["prevSet", "nextSet"],
};

export function KeyboardHelp({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t, tf } = useI18n();
  const notify = useNotify();
  const { settings, update } = useUserSettings();
  const saved = bindingsFor(settings.shortcuts);
  const savedPrefixes = prefixesFor(settings.search_prefixes);
  const [prefixDraft, setPrefixDraft] = useState<
    typeof DEFAULT_PREFIXES | null
  >(null);
  const prefixes = prefixDraft ?? savedPrefixes;
  const prefixLabels = {
    spaces: t.cmdGroupSpaces,
    sets: t.cmdGroupSets,
    actions: t.cmdGroupActions,
  };
  const prefixDirty = scopes.some((id) => prefixes[id] !== savedPrefixes[id]);
  const prefixesValid = validPrefixes(prefixes);
  const [draft, setDraftState] = useState<KeyBindings>(saved);
  const [lastSaved, setLastSaved] = useState<KeyBindings>(saved);
  const [wasOpen, setWasOpen] = useState(open);
  const [recording, setRecording] = useState<ShortcutId | null>(null);
  const [recordError, setRecordError] = useState<{
    id: ShortcutId;
    message: string;
  } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const savedChanged =
    !saving && SHORTCUT_IDS.some((id) => saved[id] !== lastSaved[id]);
  let bindings = draft;
  if (savedChanged) {
    bindings = saved;
    setLastSaved(saved);
    setDraftState(saved);
    setRecording(null);
    setRecordError(null);
  }
  if (open !== wasOpen) {
    setPrefixDraft(null);
    setWasOpen(open);
    bindings = saved;
    setDraftState(saved);
    setRecording(null);
    setRecordError(null);
    setSaveError(null);
  }

  const conflicts: Partial<Record<ShortcutId, ShortcutId>> = {};
  for (const id of SHORTCUT_IDS) {
    const other = keyConflict(bindings, id, bindings[id]);
    if (other) conflicts[id] = other;
  }
  const hasConflicts = !prefixesValid || Object.keys(conflicts).length > 0;
  const dirty =
    prefixDirty || SHORTCUT_IDS.some((id) => bindings[id] !== saved[id]);
  const prefixesDefault = scopes.every(
    (id) => prefixes[id] === DEFAULT_PREFIXES[id],
  );
  const allDefault =
    prefixesDefault &&
    SHORTCUT_IDS.every((id) => bindings[id] === DEFAULT_KEYS[id]);

  const labels: Record<ShortcutId, string> = {
    prev: t.keyboardMovePrev,
    next: t.keyboardMoveNext,
    first: t.keyboardMoveFirst,
    last: t.keyboardMoveLast,
    toggle: t.keyboardComplete,
    edit: t.keyboardEdit,
    create: t.keyboardCreate,
    addAfter: t.keyboardAddAfter,
    addChild: t.keyboardAddChild,
    assign: t.keyboardAssign,
    comment: t.keyboardComment,
    move: t.keyboardMoveToList,
    delete: t.keyboardDelete,
    select: t.keyboardSelect,
    prevSet: t.keyboardPrevSet,
    nextSet: t.keyboardNextSet,
  };

  const groups: Array<{
    key: ShortcutGroupKey;
    title: string;
    ids: readonly ShortcutId[];
  }> = [
    { key: "move", title: t.keyboardSectionMove, ids: GROUP_IDS.move },
    { key: "act", title: t.keyboardSectionAct, ids: GROUP_IDS.act },
    { key: "lists", title: t.keyboardSectionLists, ids: GROUP_IDS.lists },
  ];

  const fixedShortcuts: Array<{ label: string; combos: string[][] }> = [
    {
      label: t.keyboardFixedArrowsMove,
      combos: [["↑"], ["↓"]],
    },
    {
      label: t.keyboardCollapse,
      combos: [["←"], ["→"]],
    },
    {
      label: t.keyboardSearch,
      combos: [["Ctrl", "K"], ["/"]],
    },
    {
      label: t.keyboardHelp,
      combos: [["?"]],
    },
    {
      label: t.keyboardFixedEsc,
      combos: [["Esc"]],
    },
    {
      label: t.keyboardFixedMenu,
      combos: [["Shift", "F10"]],
    },
  ];

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    id: ShortcutId,
  ) => {
    if (recording !== id) return;
    if (
      event.nativeEvent.isComposing ||
      event.key === "Process" ||
      event.keyCode === 229
    ) {
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setRecording(null);
      setRecordError(null);
      return;
    }
    if (event.key === "Tab") {
      setRecording(null);
      setRecordError(null);
      return;
    }
    if (event.repeat) {
      event.preventDefault();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) {
      event.preventDefault();
      event.stopPropagation();
      setRecordError({ id, message: t.keyboardModifierBlocked });
      return;
    }
    if (
      event.key === "Shift" ||
      event.key === "Control" ||
      event.key === "Alt" ||
      event.key === "Meta" ||
      event.key === "CapsLock" ||
      event.key === "OS"
    ) {
      return;
    }
    const key = event.key;
    if (!isAllowedKey(key)) {
      event.preventDefault();
      event.stopPropagation();
      setRecordError({ id, message: t.keyboardKeyNotAllowed });
      return;
    }
    const conflict = keyConflict(bindings, id, key);
    if (conflict) {
      event.preventDefault();
      event.stopPropagation();
      setRecordError({
        id,
        message: tf(t.keyboardConflict, { action: labels[conflict] }),
      });
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const next = { ...bindings };
    next[id] = key;
    setDraftState(next);
    setRecording(null);
    setRecordError(null);
    setSaveError(null);
  };

  const resetKey = (id: ShortcutId) => {
    setRecording(null);
    setRecordError(null);
    setSaveError(null);
    const next = { ...bindings };
    next[id] = DEFAULT_KEYS[id];
    setDraftState(next);
  };

  const resetAllKeys = () => {
    setPrefixDraft({ ...DEFAULT_PREFIXES });
    setRecording(null);
    setRecordError(null);
    setSaveError(null);
    setDraftState({ ...DEFAULT_KEYS });
  };

  const handleSave = async () => {
    if (saving || !dirty || hasConflicts) return;
    const overrides: Partial<KeyBindings> = {};
    for (const id of SHORTCUT_IDS) {
      if (bindings[id] !== DEFAULT_KEYS[id]) overrides[id] = bindings[id];
    }
    setSaving(true);
    setSaveError(null);
    try {
      await update({
        shortcuts: overrides,
        ...(prefixDirty
          ? { search_prefixes: prefixesDefault ? {} : prefixes }
          : {}),
      });
      notify.success(t.keyboardSaved);
      setRecording(null);
      setRecordError(null);
      onClose();
    } catch {
      setSaveError(t.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (saving) return;
    setDraftState(saved);
    setRecording(null);
    setRecordError(null);
    setSaveError(null);
    onClose();
  };

  const handleOpenChange = (
    event: DialogOpenChangeEvent,
    data: DialogOpenChangeData,
  ) => {
    if (data.open) return;
    if (recording) {
      event.preventDefault();
      setRecording(null);
      setRecordError(null);
      return;
    }
    if (saving) {
      event.preventDefault();
      return;
    }
    handleCancel();
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogSurface className="glint-keyboard-surface">
        <DialogBody className="glint-keyboard-body">
          <DialogTitle>{t.keyboardNav}</DialogTitle>
          <DialogContent className="glint-keyboard-content">
            <p className="glint-keyboard-intro">{t.keyboardDialogHint}</p>
            {saveError && (
              <MessageBar intent="error" className="glint-keyboard-alert">
                <MessageBarBody>{saveError}</MessageBarBody>
              </MessageBar>
            )}
            {recording && (
              <div className="glint-keyboard-status" role="status">
                {t.keyboardRecordingHint}
              </div>
            )}
            <section className="glint-keyboard-group glint-prefix-group">
              <h3 className="glint-keyboard-group-title">{t.cmdPrefixes}</h3>
              <div className="glint-prefix-fields">
                {scopes.map((id) => (
                  <label key={id}>
                    {prefixLabels[id]}
                    <Input
                      size="small"
                      aria-label={`${t.cmdPrefixes}: ${prefixLabels[id]}`}
                      disabled={saving}
                      value={prefixes[id]}
                      maxLength={1}
                      onFocus={(event) => event.target.select()}
                      onChange={(_, data) => {
                        setSaveError(null);
                        setPrefixDraft({
                          ...prefixes,
                          [id]: data.value.normalize("NFKC"),
                        });
                      }}
                    />
                  </label>
                ))}
              </div>
              {prefixesValid ? (
                <span className="glint-hint">{t.cmdPrefixHint}</span>
              ) : (
                <span role="alert" className="glint-keyboard-row-error">
                  {t.cmdPrefixError}
                </span>
              )}
            </section>
            <div className="glint-keyboard-sections">
              {groups.map((group) => (
                <section
                  key={group.key}
                  className={`glint-keyboard-group glint-keyboard-group-${group.key}`}
                >
                  <h3 className="glint-keyboard-group-title">{group.title}</h3>
                  {group.ids.map((id) => {
                    const isRecording = recording === id;
                    const conflictId = conflicts[id];
                    const errorMessage =
                      recordError?.id === id
                        ? recordError.message
                        : conflictId
                          ? tf(t.keyboardConflict, {
                              action: labels[conflictId],
                            })
                          : null;
                    return (
                      <div
                        key={id}
                        className={`glint-keyboard-row${isRecording ? " is-recording" : ""}`}
                      >
                        <div className="glint-keyboard-row-text">
                          <span className="glint-keyboard-row-label">
                            {labels[id]}
                          </span>
                          {errorMessage && (
                            <span
                              className="glint-keyboard-row-error"
                              role="alert"
                            >
                              {errorMessage}
                            </span>
                          )}
                        </div>
                        <div className="glint-keyboard-row-controls">
                          <button
                            type="button"
                            className={`glint-keyboard-key${isRecording ? " is-recording" : ""}${errorMessage ? " has-error" : ""}`}
                            aria-label={tf(t.keyboardEditKey, {
                              action: labels[id],
                            })}
                            disabled={saving}
                            onClick={() => {
                              setRecording(id);
                              setRecordError(null);
                              setSaveError(null);
                            }}
                            onKeyDown={(event) => handleKeyDown(event, id)}
                            onBlur={() => {
                              if (recording === id) {
                                setRecording(null);
                                setRecordError(null);
                              }
                            }}
                          >
                            {isRecording
                              ? t.keyboardRecording
                              : keyLabel(bindings[id])}
                          </button>
                          <Button
                            className="glint-keyboard-reset"
                            appearance="subtle"
                            size="small"
                            icon={<ArrowResetRegular />}
                            aria-label={tf(t.keyboardResetKey, {
                              action: labels[id],
                            })}
                            disabled={
                              saving || bindings[id] === DEFAULT_KEYS[id]
                            }
                            onClick={() => resetKey(id)}
                          />
                        </div>
                      </div>
                    );
                  })}
                </section>
              ))}
              <section className="glint-keyboard-group glint-keyboard-fixed">
                <h3 className="glint-keyboard-group-title">
                  {t.keyboardSectionFixed}
                </h3>
                {fixedShortcuts.map((item) => (
                  <div key={item.label} className="glint-keyboard-row">
                    <span className="glint-keyboard-row-text">
                      <span className="glint-keyboard-row-label">
                        {item.label}
                      </span>
                    </span>
                    <span className="glint-keyboard-combos">
                      {item.combos.map((combo, comboIndex) => (
                        <Fragment key={combo.join("-")}>
                          {comboIndex > 0 && (
                            <span className="glint-keyboard-or">
                              {t.keyboardOr}
                            </span>
                          )}
                          <span className="glint-keyboard-combo">
                            {combo.map((key) => (
                              <kbd key={key} className="glint-keyboard-kbd">
                                {key}
                              </kbd>
                            ))}
                          </span>
                        </Fragment>
                      ))}
                    </span>
                  </div>
                ))}
              </section>
            </div>
            <p className="glint-keyboard-note">{t.keyboardHelpHint}</p>
          </DialogContent>
          <DialogActions fluid className="glint-keyboard-actions">
            <div className="glint-keyboard-actions-start">
              <Button
                appearance="subtle"
                icon={<ArrowResetRegular />}
                disabled={saving || allDefault}
                onClick={resetAllKeys}
              >
                {t.keyboardResetAll}
              </Button>
              {dirty && (
                <span className="glint-keyboard-dirty" aria-live="polite">
                  {t.keyboardDirty}
                </span>
              )}
            </div>
            <div className="glint-keyboard-actions-end">
              <Button
                appearance="secondary"
                disabled={saving}
                onClick={handleCancel}
              >
                {t.keyboardCancel}
              </Button>
              <Button
                appearance="primary"
                icon={saving ? <Spinner size="tiny" /> : undefined}
                disabled={
                  saving || !dirty || hasConflicts || recording !== null
                }
                onClick={() => void handleSave()}
              >
                {saving ? t.keyboardSaving : t.keyboardSave}
              </Button>
            </div>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
