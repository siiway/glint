import { describe, expect, it } from "vitest";
import { getCachedUserSettings } from "./useUserSettings";
import {
  BUILTIN_SITE_DEFAULT,
  clearWorkspaceActionBar,
  getEffectiveActions,
  loadWorkspaceActionBar,
  saveWorkspaceActionBar,
} from "../utils/actionBar";

describe("getEffectiveActions", () => {
  const spaceId = "team_1";

  it("prefers the person's own choice", () => {
    expect(
      getEffectiveActions(spaceId, BUILTIN_SITE_DEFAULT, ["edit"]),
    ).toEqual(["edit"]);
  });

  it("falls back to the workspace choice", () => {
    saveWorkspaceActionBar(spaceId, ["complete", "delete"]);
    expect(getEffectiveActions(spaceId, BUILTIN_SITE_DEFAULT, null)).toEqual([
      "complete",
      "delete",
    ]);
    clearWorkspaceActionBar(spaceId);
  });

  it("falls back to the site default last", () => {
    clearWorkspaceActionBar(spaceId);
    expect(getEffectiveActions(spaceId, BUILTIN_SITE_DEFAULT, null)).toEqual(
      BUILTIN_SITE_DEFAULT,
    );
  });

  it("ignores a stored value with unknown keys", () => {
    localStorage.setItem(
      `glint_action_bar_ws_${spaceId}`,
      JSON.stringify(["edit", "nope"]),
    );
    expect(loadWorkspaceActionBar(spaceId)).toBeNull();
    localStorage.removeItem(`glint_action_bar_ws_${spaceId}`);
  });

  it("drops removed action keys from a saved preference", () => {
    expect(
      getEffectiveActions(spaceId, BUILTIN_SITE_DEFAULT, [
        "edit",
        "assign_self",
        "complete",
      ]),
    ).toEqual(["edit", "complete"]);
  });
});

describe("user settings cache", () => {
  it("reads what was written and shrugs off garbage", () => {
    localStorage.setItem(
      "glint_user_settings_cache",
      JSON.stringify({ detailed_status: true }),
    );
    expect(getCachedUserSettings().detailed_status).toBe(true);

    localStorage.setItem("glint_user_settings_cache", "not json");
    expect(getCachedUserSettings()).toEqual({});

    localStorage.setItem("glint_user_settings_cache", "[1,2]");
    expect(getCachedUserSettings()).toEqual({});
  });
});
