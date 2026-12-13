import {
  useId,
  useRef,
  useState,
  type MouseEvent,
  type KeyboardEvent,
} from "react";

type Anchor<T> = {
  row: T;
  origin: HTMLElement;
  target:
    | HTMLElement
    | { contextElement: HTMLElement; getBoundingClientRect: () => DOMRect };
};

export function useContextMenu<T = string>() {
  const [active, setActive] = useState<Anchor<T> | null>(null);
  const menuId = useId();
  const list = useRef<HTMLDivElement>(null);
  function invoke(
    event: MouseEvent<HTMLElement> | KeyboardEvent<HTMLElement>,
    row: T,
  ) {
    if (
      event.defaultPrevented ||
      !(event.target instanceof Element) ||
      event.target.closest(
        "input,textarea,select,a,[contenteditable]:not([contenteditable=false]),[data-native]",
      )
    )
      return false;
    const keyboard = "key" in event;
    if (
      keyboard &&
      (event.nativeEvent.isComposing ||
        !(
          event.key === "ContextMenu" ||
          (event.shiftKey && event.key === "F10")
        ))
    )
      return false;
    const pointer = !keyboard && event.type === "contextmenu";
    const selection = event.currentTarget.ownerDocument.getSelection();
    if (
      pointer &&
      selection?.toString() &&
      event.currentTarget.contains(selection.anchorNode)
    )
      return false;
    event.preventDefault();
    event.stopPropagation();
    const origin =
      event.target.closest<HTMLElement>("button") ?? event.currentTarget;
    const rect = pointer
      ? new DOMRect(event.clientX, event.clientY, 0, 0)
      : null;
    setActive({
      row,
      origin,
      target: rect
        ? { contextElement: origin, getBoundingClientRect: () => rect }
        : origin,
    });
    return true;
  }
  function close() {
    if (!active) return;
    setActive(null);
    const { origin } = active;
    requestAnimationFrame(() => {
      const doc = origin.ownerDocument;
      if (
        doc.activeElement !== doc.body &&
        !doc.activeElement?.closest("[role=menu]") &&
        doc.activeElement !== origin
      )
        return;
      const target = origin.isConnected ? origin : list.current;
      target?.focus({ preventScroll: true });
    });
  }
  return { active, setActive, menuId, list, invoke, close };
}
