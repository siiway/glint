import { useSyncExternalStore } from "react";
import { DEFAULT_ACCENT } from "../theme";

let accent = DEFAULT_ACCENT;
const listeners = new Set<() => void>();

function emitChange() {
  for (const l of listeners) l();
}

export function getAccentColor(): string {
  return accent;
}

export function setAccentColor(c: string) {
  if (c && c.trim()) {
    accent = c.trim();
  } else {
    accent = DEFAULT_ACCENT;
  }
  emitChange();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function useAccentColor(): string {
  return useSyncExternalStore(subscribe, getAccentColor, getAccentColor);
}
