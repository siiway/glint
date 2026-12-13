import type { Translations } from "../i18n";
import { ApiError } from "./http";

export function setErrorText(
  error: unknown,
  t: Translations,
  fallback = t.saveFailed,
) {
  if (
    error instanceof ApiError &&
    (error.code === "duplicate_set_name" ||
      error.code === "Todo list name already exists in this team")
  ) {
    return t.duplicateSetName;
  }
  return error instanceof Error ? error.message : fallback;
}
