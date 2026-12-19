import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { useCompletionSound } from "./useCompletionSound";
import { DEFAULT_COMPLETE_SOUND_URL } from "./useUserSettings";

const { settings } = vi.hoisted(() => ({
  settings: {
    complete_sound_enabled: true,
    complete_sound_url: "https://example.com/complete.mp3",
  },
}));

vi.mock("./useUserSettings", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./useUserSettings")>()),
  useUserSettings: () => ({ settings }),
}));

let players: HTMLAudioElement[];

describe("useCompletionSound", () => {
  beforeEach(() => {
    settings.complete_sound_enabled = true;
    settings.complete_sound_url = "https://example.com/complete.mp3";
    players = [];
    vi.spyOn(document, "readyState", "get").mockReturnValue("complete");
    vi.stubGlobal(
      "Audio",
      vi.fn(function () {
        const audio = document.createElement("audio");
        vi.spyOn(audio, "play").mockResolvedValue(undefined);
        vi.spyOn(audio, "pause").mockImplementation(() => undefined);
        vi.spyOn(audio, "load").mockImplementation(() => undefined);
        players.push(audio);
        return audio;
      }),
    );
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("defers loading and playback until the window load event", () => {
    vi.spyOn(document, "readyState", "get").mockReturnValue("loading");
    const { result } = renderHook(() => useCompletionSound());
    const audio = players[0];

    expect(audio.getAttribute("src")).toBeNull();
    act(() => result.current());
    expect(audio.play).not.toHaveBeenCalled();

    act(() => window.dispatchEvent(new Event("load")));

    expect(audio.preload).toBe("auto");
    expect(audio.src).toBe(settings.complete_sound_url);
    act(() => result.current());
    expect(audio.play).toHaveBeenCalledOnce();
  });

  it("preloads immediately after load and reuses the same player", () => {
    const { result, rerender } = renderHook(() => useCompletionSound());
    const play = result.current;
    const audio = players[0];
    expect(audio.preload).toBe("auto");
    expect(audio.src).toBe(settings.complete_sound_url);

    audio.currentTime = 3;
    act(() => result.current());
    expect(audio.currentTime).toBe(0);
    audio.currentTime = 5;
    rerender();
    act(() => result.current());

    expect(result.current).toBe(play);
    expect(Audio).toHaveBeenCalledOnce();
    expect(audio.currentTime).toBe(0);
    expect(audio.play).toHaveBeenCalledTimes(2);
  });

  it("does not create or play audio when disabled", () => {
    settings.complete_sound_enabled = false;
    const { result } = renderHook(() => useCompletionSound());
    act(() => result.current());
    act(() => window.dispatchEvent(new Event("load")));
    expect(Audio).not.toHaveBeenCalled();
  });

  it("releases the player when disabled and creates a new one when enabled", () => {
    const { result, rerender } = renderHook(() => useCompletionSound());
    const audio = players[0];
    settings.complete_sound_enabled = false;
    rerender();

    expect(audio.pause).toHaveBeenCalledOnce();
    expect(audio.getAttribute("src")).toBeNull();
    expect(audio.load).toHaveBeenCalledOnce();
    act(() => result.current());
    expect(audio.play).not.toHaveBeenCalled();

    settings.complete_sound_enabled = true;
    rerender();
    act(() => result.current());
    expect(Audio).toHaveBeenCalledTimes(2);
    expect(players[1].play).toHaveBeenCalledOnce();
  });

  it("removes a pending load listener on unmount", () => {
    vi.spyOn(document, "readyState", "get").mockReturnValue("loading");
    const { unmount } = renderHook(() => useCompletionSound());
    const audio = players[0];
    unmount();
    act(() => window.dispatchEvent(new Event("load")));
    expect(audio.getAttribute("src")).toBeNull();
    expect(audio.pause).toHaveBeenCalledOnce();
    expect(audio.load).toHaveBeenCalledOnce();
  });

  it("replaces the player when the sound URL changes", () => {
    const { result, rerender } = renderHook(() => useCompletionSound());
    const original = players[0];
    settings.complete_sound_url = " https://example.com/other.mp3 ";
    rerender();
    expect(original.pause).toHaveBeenCalledOnce();
    expect(original.getAttribute("src")).toBeNull();
    expect(players[1].src).toBe("https://example.com/other.mp3");
    act(() => result.current());
    expect(original.play).not.toHaveBeenCalled();
    expect(players[1].play).toHaveBeenCalledOnce();
  });

  it("uses the default sound for an empty custom URL", () => {
    settings.complete_sound_url = "   ";
    renderHook(() => useCompletionSound());
    expect(players[0].src).toBe(
      new URL(DEFAULT_COMPLETE_SOUND_URL, document.baseURI).href,
    );
  });

  it("handles rejected playback without an unhandled rejection", async () => {
    const { result } = renderHook(() => useCompletionSound());
    vi.mocked(players[0].play).mockRejectedValue(new Error("Playback blocked"));
    await act(async () => result.current());
    expect(players[0].play).toHaveBeenCalledOnce();
  });
});
