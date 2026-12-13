import { DEFAULT_ACCENT } from "@siiway/ui-core";
import { useSyncExternalStore } from "react";

let accent = DEFAULT_ACCENT;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function getAccentColor(): string {
  return accent;
}

export function setAccentColor(next: string | undefined | null) {
  const value = next?.trim() || DEFAULT_ACCENT;
  if (value === accent) return;
  accent = value;
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAccentColor(): string {
  return useSyncExternalStore(subscribe, getAccentColor, getAccentColor);
}
