import { useEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n";

/** A hairline splitter on the sidebar's edge. Drag with the pointer, or
 *  focus it and use ← → (16px), Home and End. Hidden while the sidebar is a
 *  drawer, where there is no width to change. */
export function SidebarResizer({
  width,
  min = 200,
  max = 480,
  drawerBelow = 960,
  onWidth,
}: {
  width: number;
  min?: number;
  max?: number;
  drawerBelow?: number;
  onWidth: (width: number) => void;
}) {
  const { t } = useI18n();
  const dragging = useRef(false);
  const [active, setActive] = useState(false);
  const [drawer, setDrawer] = useState(() =>
    typeof window === "undefined"
      ? false
      : window.matchMedia(`(max-width: ${drawerBelow}px)`).matches,
  );

  useEffect(() => {
    const media = window.matchMedia(`(max-width: ${drawerBelow}px)`);
    const onChange = () => setDrawer(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [drawerBelow]);

  useEffect(() => {
    if (!active) return;
    const onMove = (event: PointerEvent) => {
      if (!dragging.current) return;
      onWidth(Math.max(min, Math.min(max, event.clientX)));
    };
    const onUp = () => {
      dragging.current = false;
      setActive(false);
      document.body.classList.remove("glint-resizing");
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      document.body.classList.remove("glint-resizing");
    };
  }, [active, min, max, onWidth]);

  if (drawer) return null;

  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={t.sidebarWidthLabel}
      aria-valuenow={width}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      className={`glint-resizer${active ? " is-active" : ""}`}
      style={{ left: width }}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        dragging.current = true;
        setActive(true);
        document.body.classList.add("glint-resizing");
      }}
      onKeyDown={(event) => {
        const step = event.shiftKey ? 48 : 16;
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          onWidth(Math.max(min, width - step));
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          onWidth(Math.min(max, width + step));
        } else if (event.key === "Home") {
          event.preventDefault();
          onWidth(min);
        } else if (event.key === "End") {
          event.preventDefault();
          onWidth(max);
        }
      }}
    />
  );
}
