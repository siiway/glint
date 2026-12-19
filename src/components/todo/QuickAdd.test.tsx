import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { QuickAdd } from "./QuickAdd";
import { I18nProvider } from "../../i18n";
import { ApiError } from "../../lib/http";

const api = vi.hoisted(() => ({
  createTodo: vi.fn(),
  setAssignees: vi.fn(),
}));
const notify = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
  info: vi.fn(),
}));

vi.mock("../../lib/client", () => ({ api }));
vi.mock("../../lib/toast", () => ({ useNotify: () => notify }));
vi.mock("../dialogs/AssigneePicker", () => ({
  useTeamMembers: () => ({ data: { members: [] } }),
}));
vi.mock("@fluentui/react-icons", () => ({ AddRegular: () => null }));
vi.mock("react-router-dom", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react-router-dom")>()),
  useParams: () => ({ spaceId: "space-1", setId: "set-1" }),
}));

let queryClient: QueryClient;

function renderQuickAdd(parentId: string | null) {
  const inline = parentId !== null;
  render(
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <QuickAdd
          target={{
            parentId,
            referenceId: parentId,
            position: "after",
          }}
          inline={inline}
          onCancel={vi.fn()}
          onCreated={vi.fn()}
        />
      </I18nProvider>
    </QueryClientProvider>,
  );
  return screen.getByRole("textbox") as HTMLInputElement;
}

describe("QuickAdd duplicate title handling", () => {
  beforeEach(() => {
    localStorage.setItem("glint_locale", "zh");
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
  });

  afterEach(() => {
    cleanup();
    queryClient.clear();
    localStorage.removeItem("glint_locale");
    vi.clearAllMocks();
  });

  it.each([
    ["duplicate_title", null],
    ["duplicate_title", "parent-1"],
    ["Todo item title already exists among sibling todos", null],
    ["Todo item title already exists among sibling todos", "parent-1"],
  ] as const)(
    "notifies in Chinese and keeps the input for %s with parent %s",
    async (code, parentId) => {
      api.createTodo.mockRejectedValue(new ApiError(409, code));
      const title = parentId ? "子任务重名" : "顶级重名";
      const input = renderQuickAdd(parentId);

      expect(input.placeholder).toBe(
        parentId ? "子任务标题..." : "有什么需要做的？",
      );
      fireEvent.change(input, { target: { value: title } });
      fireEvent.click(screen.getByRole("button", { name: "添加" }));

      await waitFor(() => {
        expect(notify.error).toHaveBeenCalledWith("该层级已有同名任务。");
      });
      expect(api.createTodo).toHaveBeenCalledTimes(1);
      expect(api.createTodo).toHaveBeenCalledWith("space-1", "set-1", {
        title,
        parentId: parentId ?? undefined,
      });
      expect(input.value).toBe(title);
    },
  );

  it("uses the generic failure notice for other API errors", async () => {
    api.createTodo.mockRejectedValue(new ApiError(500, "http_500"));
    const input = renderQuickAdd(null);
    fireEvent.change(input, { target: { value: "保留输入" } });
    fireEvent.click(screen.getByRole("button", { name: "添加" }));

    await waitFor(() => {
      expect(notify.error).toHaveBeenCalledWith("保存失败。");
    });
    expect(notify.error).not.toHaveBeenCalledWith("该层级已有同名任务。");
    expect(input.value).toBe("保留输入");
  });

  it("uses the generic failure notice for non-API errors", async () => {
    api.createTodo.mockRejectedValue(new Error("network"));
    const input = renderQuickAdd("parent-1");
    fireEvent.change(input, { target: { value: "保留子任务输入" } });
    fireEvent.click(screen.getByRole("button", { name: "添加" }));

    await waitFor(() => {
      expect(notify.error).toHaveBeenCalledWith("保存失败。");
    });
    expect(notify.error).not.toHaveBeenCalledWith("该层级已有同名任务。");
    expect(input.value).toBe("保留子任务输入");
  });
});
