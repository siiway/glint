import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  createEvent,
  fireEvent,
  render,
  renderHook,
  screen,
} from "@testing-library/react";
import { useContextMenu } from "./useContextMenu";

let frames: FrameRequestCallback[];

function mountMenu() {
  const { result } = renderHook(() => useContextMenu());
  const invoke = vi.fn(result.current.invoke);
  const bubble = vi.fn();
  const view = render(
    <div onContextMenu={bubble} onKeyDown={bubble} onClick={bubble}>
      <div ref={result.current.list} tabIndex={-1} data-testid="list">
        <div
          tabIndex={0}
          data-testid="row"
          onContextMenu={(event) => invoke(event, "todo-1")}
          onKeyDown={(event) => invoke(event, "todo-1")}
        >
          <span>Todo title</span>
          <button onClick={(event) => invoke(event, "todo-1")}>
            <span>Actions</span>
          </button>
          <input aria-label="Edit title" />
          <textarea aria-label="Description" />
          <select aria-label="Status">
            <option>Open</option>
          </select>
          <a href="#todo">Link</a>
          <div contentEditable suppressContentEditableWarning>
            Editable
          </div>
          <div contentEditable={false}>Read only</div>
          <div data-native>Native</div>
        </div>
      </div>
      <div role="menu">
        <button role="menuitem">Menu action</button>
      </div>
      <button>Outside</button>
    </div>,
  );
  return {
    result,
    invoke,
    bubble,
    view,
    row: screen.getByTestId("row"),
    list: screen.getByTestId("list"),
    button: screen.getByRole("button", { name: "Actions" }),
  };
}

function flushFrames() {
  act(() => {
    for (const callback of frames.splice(0)) callback(0);
  });
}

describe("useContextMenu", () => {
  beforeEach(() => {
    frames = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
      frames.push(callback);
      return frames.length;
    });
  });

  afterEach(() => {
    cleanup();
    document.getSelection()?.removeAllRanges();
    vi.restoreAllMocks();
  });

  it("anchors a right-click at its virtual pointer coordinates", () => {
    const { result, row, invoke, bubble } = mountMenu();
    const event = createEvent.contextMenu(screen.getByText("Todo title"), {
      clientX: 123,
      clientY: 456,
    });

    fireEvent(screen.getByText("Todo title"), event);

    expect(invoke).toHaveLastReturnedWith(true);
    expect(event.defaultPrevented).toBe(true);
    expect(bubble).not.toHaveBeenCalled();
    expect(result.current.active?.row).toBe("todo-1");
    expect(result.current.active?.origin).toBe(row);
    expect(result.current.active?.target).toMatchObject({
      contextElement: row,
    });
    expect(result.current.active?.target.getBoundingClientRect()).toMatchObject(
      {
        x: 123,
        y: 456,
        width: 0,
        height: 0,
      },
    );
  });

  it.each(["click", "Shift+F10", "ContextMenu"])(
    "anchors %s to the closest button rather than its child",
    (entry) => {
      const { result, button, invoke, bubble } = mountMenu();
      const child = screen.getByText("Actions");
      const event =
        entry === "click"
          ? createEvent.click(child)
          : createEvent.keyDown(child, {
              key: entry === "Shift+F10" ? "F10" : "ContextMenu",
              shiftKey: entry === "Shift+F10",
            });

      fireEvent(child, event);

      expect(invoke).toHaveLastReturnedWith(true);
      expect(event.defaultPrevented).toBe(true);
      expect(bubble).not.toHaveBeenCalled();
      expect(result.current.active).toEqual({
        row: "todo-1",
        origin: button,
        target: button,
      });
    },
  );

  it("anchors a keyboard invocation on the row to the row", () => {
    const { result, row } = mountMenu();
    fireEvent.keyDown(row, { key: "ContextMenu" });
    expect(result.current.active?.target).toBe(row);
  });

  it.each([
    { key: "F10" },
    { key: "Enter" },
    { key: "ArrowDown" },
    { key: "Escape" },
    { key: "ContextMenu", isComposing: true },
    { key: "F10", shiftKey: true, isComposing: true },
  ])("leaves unrelated or composing keys untouched: %j", (options) => {
    const { result, row, invoke, bubble } = mountMenu();
    const event = createEvent.keyDown(row, options);

    fireEvent(row, event);

    expect(invoke).toHaveLastReturnedWith(false);
    expect(result.current.active).toBeNull();
    expect(event.defaultPrevented).toBe(false);
    expect(bubble).toHaveBeenCalledOnce();
  });

  it.each([
    "Edit title",
    "Description",
    "Status",
    "Link",
    "Editable",
    "Native",
  ])("preserves native context menus for %s", (label) => {
    const { result, invoke, bubble } = mountMenu();
    const target = screen.queryByLabelText(label) ?? screen.getByText(label);
    const event = createEvent.contextMenu(target);

    fireEvent(target, event);

    expect(invoke).toHaveLastReturnedWith(false);
    expect(result.current.active).toBeNull();
    expect(event.defaultPrevented).toBe(false);
    expect(bubble).toHaveBeenCalledOnce();
  });

  it("preserves input keyboard events", () => {
    const { result, invoke } = mountMenu();
    const input = screen.getByLabelText("Edit title");
    const event = createEvent.keyDown(input, { key: "ContextMenu" });
    fireEvent(input, event);
    expect(invoke).toHaveLastReturnedWith(false);
    expect(event.defaultPrevented).toBe(false);
    expect(result.current.active).toBeNull();
  });

  it("allows a custom menu on explicitly non-editable content", () => {
    const { result } = mountMenu();
    fireEvent.contextMenu(screen.getByText("Read only"));
    expect(result.current.active?.row).toBe("todo-1");
  });

  it("ignores an already prevented event", () => {
    const { result, row, invoke, bubble } = mountMenu();
    const event = createEvent.contextMenu(row);
    event.preventDefault();
    fireEvent(row, event);
    expect(invoke).toHaveLastReturnedWith(false);
    expect(result.current.active).toBeNull();
    expect(bubble).toHaveBeenCalledOnce();
  });

  it("preserves the native menu for selected row text", () => {
    const { result, invoke } = mountMenu();
    const title = screen.getByText("Todo title");
    const range = document.createRange();
    range.selectNodeContents(title);
    document.getSelection()?.addRange(range);
    const event = createEvent.contextMenu(title);
    fireEvent(title, event);
    expect(invoke).toHaveLastReturnedWith(false);
    expect(event.defaultPrevented).toBe(false);
    expect(result.current.active).toBeNull();
  });

  it.each(["body", "menu", "origin"])(
    "restores focus to the origin after closing from %s",
    (focus) => {
      const { result, button } = mountMenu();
      fireEvent.click(button);
      if (focus === "menu") screen.getByRole("menuitem").focus();
      if (focus === "origin") button.focus();
      const restoreFocus = vi.spyOn(button, "focus");

      act(() => result.current.close());

      expect(result.current.active).toBeNull();
      expect(restoreFocus).not.toHaveBeenCalled();
      flushFrames();
      expect(document.activeElement).toBe(button);
      expect(restoreFocus).toHaveBeenCalledWith({ preventScroll: true });
    },
  );

  it("does not steal focus from another control when closing", () => {
    const { result, button } = mountMenu();
    fireEvent.click(button);
    const outside = screen.getByRole("button", { name: "Outside" });
    outside.focus();
    act(() => result.current.close());
    flushFrames();
    expect(result.current.active).toBeNull();
    expect(document.activeElement).toBe(outside);
  });

  it("falls back to the list when the origin unmounts", () => {
    const { result, button, view } = mountMenu();
    fireEvent.click(button);
    view.rerender(
      <div ref={result.current.list} tabIndex={-1} data-testid="fallback" />,
    );
    const fallback = screen.getByTestId("fallback");
    const restoreFocus = vi.spyOn(fallback, "focus");

    act(() => result.current.close());
    flushFrames();

    expect(button.isConnected).toBe(false);
    expect(document.activeElement).toBe(fallback);
    expect(restoreFocus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("does nothing when closing an inactive menu", () => {
    const { result } = mountMenu();
    act(() => result.current.close());
    expect(result.current.active).toBeNull();
    expect(requestAnimationFrame).not.toHaveBeenCalled();
  });
});
