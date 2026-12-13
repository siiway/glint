import { describe, expect, it } from "vitest";
import { formatMessage, pluralMessage } from "./index";
import en from "./en";
import zh from "./zh";

describe("formatMessage", () => {
  it("fills placeholders", () => {
    expect(formatMessage("{count} items", { count: 3 })).toBe("3 items");
  });

  it("leaves unknown placeholders alone", () => {
    expect(formatMessage("{a} {b}", { a: "x" })).toBe("x {b}");
  });

  it("returns the text when there are no params", () => {
    expect(formatMessage("{count}")).toBe("{count}");
  });
});

describe("pluralMessage", () => {
  it("picks the singular for one and the plural otherwise", () => {
    const text = "{count} item | {count} items";
    expect(pluralMessage(text, 1)).toBe("1 item");
    expect(pluralMessage(text, 2)).toBe("2 items");
    expect(pluralMessage(text, 0)).toBe("0 items");
  });

  it("carries extra params through", () => {
    const text = "{count} of {total}";
    expect(pluralMessage(text, 5, { total: 9 })).toBe("5 of 9");
  });

  it("uses the only part when a language has no plural form", () => {
    expect(pluralMessage("{count} 个任务", 3)).toBe("3 个任务");
  });
});

describe("translations", () => {
  it("has the same keys in both languages", () => {
    const enKeys = Object.keys(en).sort();
    const zhKeys = Object.keys(zh).sort();
    expect(zhKeys).toEqual(enKeys);
  });

  it("has no empty strings", () => {
    for (const [key, value] of Object.entries(en)) {
      expect(String(value).trim(), key).not.toBe("");
    }
    for (const [key, value] of Object.entries(zh)) {
      expect(String(value).trim(), key).not.toBe("");
    }
  });
});
