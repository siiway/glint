import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { createElement } from "react";

const notify = { success: vi.fn(), error: vi.fn(), info: vi.fn() };
vi.mock("../lib/toast", () => ({ useNotify: () => notify }));

vi.mock("@fluentui/react-icons", () => ({ CopyRegular: () => null }));
vi.mock("@siiway/ui-react", () => ({
  useUiStrings: () => ({
    copy: "Copy",
    copied: "Copied",
    copyFailed: "Failed",
  }),
  CopyButton: () => createElement("button", {}, "Copy link"),
}));
import { CopyButton } from "./CopyButton";

function setClipboard(value: unknown) {
  Object.defineProperty(navigator, "clipboard", {
    value,
    configurable: true,
    writable: true,
  });
}

describe("CopyButton", () => {
  beforeEach(() => {
    notify.success.mockClear();
    notify.error.mockClear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    setClipboard(undefined);
  });

  it("reports failure, not success, when the execCommand fallback returns false", () => {
    setClipboard(undefined); // no async clipboard -> fallback path
    document.execCommand = vi.fn(() => false);

    render(createElement(CopyButton, { text: "hello", label: "Copy link" }));
    screen.getByRole("button").click();

    expect(notify.error).toHaveBeenCalledTimes(1);
    expect(notify.success).not.toHaveBeenCalled();
  });

  it("reports success only when the fallback copy actually succeeds", () => {
    setClipboard(undefined);
    document.execCommand = vi.fn(() => true);

    render(createElement(CopyButton, { text: "hello" }));
    screen.getByRole("button").click();

    expect(notify.success).toHaveBeenCalledTimes(1);
    expect(notify.error).not.toHaveBeenCalled();
  });

  it("treats a throwing execCommand as a failure, without claiming success", () => {
    setClipboard(undefined);
    document.execCommand = vi.fn(() => {
      throw new Error("denied");
    });

    render(createElement(CopyButton, { text: "hello" }));
    screen.getByRole("button").click();

    expect(notify.error).toHaveBeenCalledTimes(1);
    expect(notify.success).not.toHaveBeenCalled();
  });

  it("defers to the library button when the async clipboard exists", () => {
    setClipboard({ writeText: vi.fn(() => Promise.resolve()) });
    document.execCommand = vi.fn(() => false);

    render(createElement(CopyButton, { text: "hello", label: "Copy link" }));
    screen.getByRole("button").click();

    expect(document.execCommand).not.toHaveBeenCalled();
    expect(notify.error).not.toHaveBeenCalled();
  });
});
