import { useEffect, useSyncExternalStore, type ReactNode } from "react";

export type PaletteAction = {
  id: string;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  run: () => void | Promise<void>;
};

type PaletteSources = {
  todos: PaletteAction[];
  sets: PaletteAction[];
  spaces: PaletteAction[];
  actions: PaletteAction[];
};

type PaletteState = PaletteSources & { open: boolean };

const EMPTY: PaletteAction[] = [];

let state: PaletteState = {
  open: false,
  todos: EMPTY,
  sets: EMPTY,
  spaces: EMPTY,
  actions: EMPTY,
};

const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function set(partial: Partial<PaletteState>) {
  state = { ...state, ...partial };
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getPaletteOpen(): boolean {
  return state.open;
}

export function setPaletteOpen(open: boolean) {
  set({ open });
}

export function isPaletteOpen(): boolean {
  return state.open;
}

export function usePalette(): PaletteState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
}

/** The page that owns the current view publishes what it can do, and clears
 *  the lists on unmount so a stale group never shows on another page. */
export function usePaletteSource(sources: Partial<PaletteSources>) {
  const { todos, sets, spaces, actions } = sources;
  useEffect(() => {
    set({
      todos: todos ?? EMPTY,
      sets: sets ?? EMPTY,
      spaces: spaces ?? EMPTY,
      actions: actions ?? EMPTY,
    });
  }, [todos, sets, spaces, actions]);

  useEffect(
    () => () => {
      set({ todos: EMPTY, sets: EMPTY, spaces: EMPTY, actions: EMPTY });
    },
    [],
  );
}
