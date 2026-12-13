import { setErrorText } from "../../lib/setError";
import { useMemo, useState } from "react";
import {
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Input,
  Switch,
  Textarea,
} from "@fluentui/react-components";
import { parse as parseYaml } from "yaml";
import { Select } from "@siiway/ui-react";
import { useI18n } from "../../i18n";
import { api } from "../../lib/client";
import type { TodoSet } from "../../types";
import {
  parseMarkdownChecklist,
  type MarkdownChecklistTodo,
} from "../../../shared/markdownChecklist";
import { ImportMsTodoDialog } from "./ImportMsTodoDialog";

type TransferFormat = "json" | "yaml" | "md";
type TransferTodo = MarkdownChecklistTodo;
type TransferPayload = {
  set?: { id?: string; name?: string };
  todos?: TransferTodo[];
};

function normalizeParsedTodos(raw: unknown): TransferTodo[] {
  if (Array.isArray(raw)) return raw as TransferTodo[];
  if (Array.isArray((raw as TransferPayload)?.todos)) {
    return (raw as TransferPayload).todos as TransferTodo[];
  }
  return [];
}

function collectStats(nodes: TransferTodo[]) {
  let todoCount = 0;
  let commentCount = 0;
  const walk = (list: TransferTodo[]) => {
    for (const node of list) {
      todoCount += 1;
      commentCount += node.comments?.length ?? 0;
      if (node.children?.length) walk(node.children);
    }
  };
  walk(nodes);
  return { todoCount, commentCount };
}

function previewRows(
  nodes: TransferTodo[],
  depth: number,
  render: (nodes: TransferTodo[], depth: number) => React.ReactNode,
): React.ReactNode {
  return nodes.map((node, index) => (
    <div key={`${depth}-${index}-${node.title}`}>
      <div
        className="glint-preview-row"
        style={{ paddingLeft: `${depth * 18 + 4}px` }}
      >
        <Checkbox checked={node.completed} disabled />
        <span className={node.completed ? "glint-preview-done" : undefined}>
          {node.title}
        </span>
      </div>
      {(node.comments ?? []).map((comment, commentIndex) => (
        <div
          key={`${depth}-${index}-c-${commentIndex}`}
          className="glint-preview-comment"
          style={{ paddingLeft: `${depth * 18 + 30}px` }}
        >
          {`> ${comment}`}
        </div>
      ))}
      {node.children?.length ? render(node.children, depth + 1) : null}
    </div>
  ));
}

export function ImportSetDialog({
  open,
  onClose,
  teamId,
  sets,
  initialSetId,
  onImported,
}: {
  open: boolean;
  onClose: () => void;
  teamId: string;
  sets: TodoSet[];
  /** Opened from a set's menu: that set's name seeds the name field. */
  initialSetId?: string;
  onImported: (set: TodoSet) => void;
}) {
  const { t, tf } = useI18n();

  const [msTodoOpen, setMsTodoOpen] = useState(false);
  const [format, setFormat] = useState<TransferFormat>("json");
  const [includeComments, setIncludeComments] = useState(false);
  const [content, setContent] = useState("");
  const [setName, setSetName] = useState(
    () => sets.find((set) => set.id === initialSetId)?.name ?? "",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedSetId] = useState(() => crypto.randomUUID?.() ?? "");

  const parsed = useMemo(() => {
    if (!content.trim()) {
      return {
        parseError: null as string | null,
        todos: [] as TransferTodo[],
        parsedSetId: "",
        parsedSetName: "",
      };
    }
    try {
      if (format === "md") {
        return {
          parseError: null as string | null,
          todos: parseMarkdownChecklist(content),
          parsedSetId: generatedSetId,
          parsedSetName: "",
        };
      }
      if (format === "json") {
        const payload = JSON.parse(content) as TransferPayload;
        return {
          parseError: null as string | null,
          todos: normalizeParsedTodos(payload),
          parsedSetId: payload.set?.id ?? "",
          parsedSetName: payload.set?.name ?? "",
        };
      }
      const payload = parseYaml(content) as TransferPayload;
      return {
        parseError: null as string | null,
        todos: normalizeParsedTodos(payload),
        parsedSetId: payload.set?.id ?? "",
        parsedSetName: payload.set?.name ?? "",
      };
    } catch {
      return {
        parseError: t.transferParseError,
        todos: [] as TransferTodo[],
        parsedSetId: "",
        parsedSetName: "",
      };
    }
  }, [content, format, generatedSetId, t.transferParseError]);

  const stats = useMemo(() => collectStats(parsed.todos), [parsed.todos]);
  const setId = parsed.parsedSetId || generatedSetId;
  const effectiveName = setName || parsed.parsedSetName;

  const runImport = async () => {
    if (!content.trim() || !effectiveName.trim()) {
      setError(t.transferSetNameRequired);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const data = await api.importNewSet(teamId, {
        format,
        content,
        includeComments,
        setId,
        setName: effectiveName.trim(),
      });
      setContent("");
      if (data.set) onImported(data.set);
      onClose();
    } catch (importError) {
      setError(setErrorText(importError, t, t.transferImportFailed));
    } finally {
      setBusy(false);
    }
  };

  const preview = (nodes: TransferTodo[], depth = 0): React.ReactNode =>
    previewRows(nodes, depth, preview);

  return (
    <>
      <Dialog open={open} onOpenChange={(_, data) => !data.open && onClose()}>
        <DialogSurface style={{ maxWidth: 700 }}>
          <DialogBody>
            <DialogTitle>{t.sidebarImportSet}</DialogTitle>
            <DialogContent>
              <div className="glint-toolbar">
                <Select
                  value={format}
                  aria-label={t.transferFormat}
                  style={{ flex: "0 0 160px" }}
                  onChange={(_, data) =>
                    setFormat(data.value as TransferFormat)
                  }
                >
                  <option value="json">JSON</option>
                  <option value="yaml">YAML</option>
                  <option value="md">Markdown</option>
                </Select>
                <Switch
                  label={t.transferIncludeComments}
                  style={{ flex: "0 0 auto" }}
                  checked={includeComments}
                  onChange={(_, data) => setIncludeComments(data.checked)}
                />
              </div>

              {(error || parsed.parseError) && (
                <p className="glint-error">{error ?? parsed.parseError}</p>
              )}

              <Textarea
                className="glint-textarea"
                resize="vertical"
                rows={8}
                value={content}
                disabled={busy}
                placeholder={t.transferImportPlaceholder}
                onChange={(_, data) => setContent(data.value)}
              />

              <div className="glint-toolbar">
                <Input
                  className="glint-grow"
                  value={effectiveName}
                  placeholder={t.transferSetName}
                  onChange={(_, data) => setSetName(data.value)}
                />
                <Input
                  className="glint-grow"
                  value={setId}
                  disabled
                  placeholder={t.transferSetId}
                />
              </div>

              <div className="glint-stats">
                <span>
                  {tf(t.transferTodosCount, { count: stats.todoCount })}
                </span>
                <span>
                  {tf(t.transferCommentsCount, { count: stats.commentCount })}
                </span>
              </div>

              <div className="glint-preview">
                {stats.todoCount > 0
                  ? preview(parsed.todos)
                  : t.transferPreviewPlaceholder}
              </div>
            </DialogContent>
            <DialogActions className="glint-import-actions">
              <Button
                appearance="secondary"
                className="glint-spacer-end"
                style={{ minWidth: 160, whiteSpace: "nowrap" }}
                onClick={() => setMsTodoOpen(true)}
              >
                {t.msTodoImport}
              </Button>
              <Button appearance="secondary" onClick={onClose}>
                {t.close}
              </Button>
              <Button
                appearance="primary"
                disabled={
                  busy ||
                  !content.trim() ||
                  !!parsed.parseError ||
                  stats.todoCount === 0 ||
                  !effectiveName.trim()
                }
                onClick={() => void runImport()}
              >
                {busy ? t.saving : t.todoImport}
              </Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>

      <ImportMsTodoDialog
        open={msTodoOpen}
        onClose={() => setMsTodoOpen(false)}
        teamId={teamId}
        sets={sets}
        onImported={onImported}
      />
    </>
  );
}
