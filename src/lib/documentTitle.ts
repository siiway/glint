import { useSyncExternalStore } from "react";

type TitleState = { site: string; page: string | null };

let state: TitleState = { site: "Glint", page: null };
const listeners = new Set<() => void>();

function apply() {
  document.title = state.page ? `${state.page} · ${state.site}` : state.site;
}

function emit() {
  apply();
  for (const listener of listeners) listener();
}

export function setDocumentSiteName(site: string) {
  const next = site.trim() || "Glint";
  if (next === state.site) return;
  state = { ...state, site: next };
  emit();
}

export function setDocumentPageTitle(page: string | null) {
  if (page === state.page) return;
  state = { ...state, page };
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function snapshot(): TitleState {
  return state;
}

export function useDocumentTitle(): TitleState {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
