import { useSyncExternalStore } from "react";

type SessionFlags = {
  expired: boolean;
  appToken: boolean;
  welcome: string | null;
};

let flags: SessionFlags = { expired: false, appToken: false, welcome: null };
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function snapshot(): SessionFlags {
  return flags;
}

export function markSessionExpired() {
  if (flags.expired) return;
  flags = { ...flags, expired: true };
  emit();
}

export function clearSessionExpired() {
  if (!flags.expired) return;
  flags = { ...flags, expired: false };
  emit();
}

export function showAppTokenWarning() {
  flags = { ...flags, appToken: true };
  emit();
}

export function dismissAppTokenWarning() {
  flags = { ...flags, appToken: false };
  emit();
}

export function setWelcomeMessage(message: string | null) {
  flags = { ...flags, welcome: message };
  emit();
}

export function useSessionFlags(): SessionFlags {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
