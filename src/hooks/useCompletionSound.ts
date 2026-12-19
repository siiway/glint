import { useCallback, useEffect, useRef } from "react";
import { DEFAULT_COMPLETE_SOUND_URL, useUserSettings } from "./useUserSettings";

export function useCompletionSound() {
  const { settings } = useUserSettings();
  const url = settings.complete_sound_enabled
    ? settings.complete_sound_url?.trim() || DEFAULT_COMPLETE_SOUND_URL
    : null;
  const player = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!url) return;
    const audio = new Audio();
    player.current = audio;
    const preload = () => {
      audio.preload = "auto";
      audio.src = url;
    };
    if (document.readyState === "complete") preload();
    else window.addEventListener("load", preload, { once: true });
    return () => {
      window.removeEventListener("load", preload);
      player.current = null;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    };
  }, [url]);

  return useCallback(() => {
    const audio = player.current;
    if (!audio?.src) return;
    audio.currentTime = 0;
    void audio.play().catch(() => undefined);
  }, []);
}
