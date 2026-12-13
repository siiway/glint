import { describe, expect, it } from "vitest";
import { ApiError } from "./http";
import { setErrorText } from "./setError";
import en from "../i18n/en";
import zh from "../i18n/zh";

describe("setErrorText", () => {
  it("maps the duplicate_set_name code to the translated message", () => {
    const error = new ApiError(409, "duplicate_set_name");
    expect(setErrorText(error, en)).toBe(en.duplicateSetName);
    expect(setErrorText(error, zh)).toBe(zh.duplicateSetName);
  });

  it("maps the legacy sentence code as well", () => {
    const error = new ApiError(
      400,
      "Todo list name already exists in this team",
    );
    expect(setErrorText(error, en)).toBe(en.duplicateSetName);
    expect(setErrorText(error, zh)).toBe(zh.duplicateSetName);
  });

  it("leaves other ApiError codes to their own message", () => {
    const error = new ApiError(500, "server_exploded");
    expect(setErrorText(error, en, "fallback")).toBe("server_exploded");
  });

  it("uses the error message for a plain Error", () => {
    expect(setErrorText(new Error("boom"), en)).toBe("boom");
  });

  it("falls back to saveFailed for a non-Error value", () => {
    expect(setErrorText("nope", en)).toBe(en.saveFailed);
    expect(setErrorText(undefined, zh)).toBe(zh.saveFailed);
  });

  it("honours an explicit fallback for a non-Error value", () => {
    expect(setErrorText(null, en, "custom fallback")).toBe("custom fallback");
  });
});
