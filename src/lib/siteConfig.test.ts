import { beforeAll, describe, expect, it, vi } from "vitest";

type TeamRole = "owner" | "co-owner" | "admin" | "member";
type AppConfig = {
  site_name?: string;
  site_logo_url?: string;
  prism_base_url: string;
  prism_client_id: string;
  prism_client_secret: string;
  prism_redirect_uri: string;
  use_pkce: boolean;
  allowed_team_id: string;
  owner_team_id: string;
  session_ttl: number;
  welcome_message: string;
  action_bar_defaults?: string[];
  user_profile_cache_ttl?: number;
  allowed_team_id_from_env?: boolean;
};
type Kv = {
  get: (key: string, type?: string) => unknown;
};
type ConfigModule = {
  canManageAppConfig: (
    config: AppConfig,
    session: { teams: Array<{ id: string; name: string; role: TeamRole }> },
    spaceId?: string,
  ) => boolean;
  getBranding: (
    kv: Kv,
    config: AppConfig,
  ) => Promise<{ site_name: string; site_logo_url: string }>;
  getAppConfig: (
    kv: Kv,
    env?: { ALLOWED_TEAM_ID?: string },
  ) => Promise<AppConfig>;
};

let configModule!: ConfigModule;
beforeAll(async () => {
  configModule = (await vi.importActual("../../worker/config")) as ConfigModule;
});

function session(teams: Array<{ id: string; role: TeamRole }>) {
  return {
    teams: teams.map((team) => ({ ...team, name: team.id })),
  };
}

function makeKv(values: Record<string, unknown> = {}) {
  const get = vi.fn(async (key: string) => values[key] ?? null);
  return {
    kv: { get },
    get,
  };
}

const defaultConfig: AppConfig = {
  prism_base_url: "",
  prism_client_id: "",
  prism_client_secret: "",
  prism_redirect_uri: "",
  use_pkce: true,
  allowed_team_id: "",
  owner_team_id: "",
  session_ttl: 0,
  welcome_message: "",
};

const baseConfig: AppConfig = {
  ...defaultConfig,
  owner_team_id: "team_a, team_b; team_c",
  allowed_team_id: "team_legacy, team_other",
};

describe("canManageAppConfig", () => {
  it("allows only owners of configured owner teams", () => {
    expect(
      configModule.canManageAppConfig(
        baseConfig,
        session([
          { id: "team_a", role: "member" },
          { id: "team_b", role: "owner" },
          { id: "team_other", role: "owner" },
        ]),
      ),
    ).toBe(true);
    expect(
      configModule.canManageAppConfig(
        baseConfig,
        session([{ id: "team_a", role: "co-owner" }]),
      ),
    ).toBe(false);
    expect(
      configModule.canManageAppConfig(
        baseConfig,
        session([{ id: "team_a", role: "admin" }]),
      ),
    ).toBe(false);
    expect(
      configModule.canManageAppConfig(
        baseConfig,
        session([{ id: "team_a", role: "member" }]),
      ),
    ).toBe(false);
    expect(
      configModule.canManageAppConfig(
        baseConfig,
        session([{ id: "team_other", role: "owner" }]),
      ),
    ).toBe(false);
    expect(configModule.canManageAppConfig(baseConfig, session([]))).toBe(
      false,
    );
  });

  it("requires the requested space to be a configured owner team", () => {
    const teams = session([
      { id: "team_a", role: "member" },
      { id: "team_b", role: "owner" },
      { id: "team_c", role: "owner" },
      { id: "team_d", role: "owner" },
    ]);
    expect(configModule.canManageAppConfig(baseConfig, teams, "team_a")).toBe(
      false,
    );
    expect(configModule.canManageAppConfig(baseConfig, teams, "team_b")).toBe(
      true,
    );
    expect(configModule.canManageAppConfig(baseConfig, teams, "team_c")).toBe(
      true,
    );
    expect(configModule.canManageAppConfig(baseConfig, teams, "team_d")).toBe(
      false,
    );
    expect(
      configModule.canManageAppConfig(baseConfig, teams, "team_missing"),
    ).toBe(false);
  });

  it("disables global administration when owner_team_id is empty", () => {
    for (const ownerTeamId of ["", "  ", " , ; "]) {
      const config = {
        ...baseConfig,
        owner_team_id: ownerTeamId,
        allowed_team_id: "team_a",
      };
      const teams = session([{ id: "team_a", role: "owner" }]);
      expect(configModule.canManageAppConfig(config, teams)).toBe(false);
      expect(configModule.canManageAppConfig(config, teams, "team_a")).toBe(
        false,
      );
    }
  });
});

describe("getBranding", () => {
  it("reads legacy branding from the first allowed team", async () => {
    const { kv, get } = makeKv({
      "team_settings:team_legacy": {
        site_name: " Legacy Glint ",
        site_logo_url: " https://legacy.example/logo.png ",
      },
    });
    const config = {
      ...baseConfig,
      site_name: undefined,
      site_logo_url: undefined,
    };

    await expect(configModule.getBranding(kv, config)).resolves.toEqual({
      site_name: "Legacy Glint",
      site_logo_url: "https://legacy.example/logo.png",
    });
    expect(get).toHaveBeenCalledOnce();
    expect(get).toHaveBeenCalledWith("team_settings:team_legacy", "json");
  });

  it("prefers global config over legacy branding", async () => {
    const { kv, get } = makeKv({
      "team_settings:team_legacy": {
        site_name: "Legacy Glint",
        site_logo_url: "https://legacy.example/logo.png",
      },
    });
    const config = {
      ...baseConfig,
      site_name: " Global Glint ",
      site_logo_url: " https://global.example/logo.png ",
    };

    await expect(configModule.getBranding(kv, config)).resolves.toEqual({
      site_name: "Global Glint",
      site_logo_url: "https://global.example/logo.png",
    });
    expect(get).not.toHaveBeenCalled();
  });

  it("fills only missing branding fields from the legacy team", async () => {
    const { kv, get } = makeKv({
      "team_settings:team_legacy": {
        site_name: "Legacy Glint",
        site_logo_url: " https://legacy.example/logo.png ",
      },
    });
    await expect(
      configModule.getBranding(kv, {
        ...baseConfig,
        site_name: " Global Glint ",
      }),
    ).resolves.toEqual({
      site_name: "Global Glint",
      site_logo_url: "https://legacy.example/logo.png",
    });
    await expect(
      configModule.getBranding(kv, {
        ...baseConfig,
        site_logo_url: " https://global.example/logo.png ",
      }),
    ).resolves.toEqual({
      site_name: "Legacy Glint",
      site_logo_url: "https://global.example/logo.png",
    });
    expect(get).toHaveBeenCalledTimes(2);
    expect(get).toHaveBeenNthCalledWith(1, "team_settings:team_legacy", "json");
    expect(get).toHaveBeenNthCalledWith(2, "team_settings:team_legacy", "json");
  });

  it("does not read legacy branding without an allowed team", async () => {
    const { kv, get } = makeKv();
    await expect(
      configModule.getBranding(kv, { ...baseConfig, allowed_team_id: "" }),
    ).resolves.toEqual({ site_name: "Glint", site_logo_url: "" });
    expect(get).not.toHaveBeenCalled();
  });

  it("uses defaults for blank global values without falling back to legacy", async () => {
    const { kv, get } = makeKv({
      "team_settings:team_legacy": {
        site_name: "Legacy Glint",
        site_logo_url: "https://legacy.example/logo.png",
      },
    });
    await expect(
      configModule.getBranding(kv, {
        ...baseConfig,
        site_name: " ",
        site_logo_url: " ",
      }),
    ).resolves.toEqual({ site_name: "Glint", site_logo_url: "" });
    expect(get).not.toHaveBeenCalled();
  });

  it("uses defaults when legacy values are missing", async () => {
    const { kv } = makeKv({ "team_settings:team_legacy": {} });
    await expect(
      configModule.getBranding(kv, {
        ...baseConfig,
        site_name: undefined,
        site_logo_url: undefined,
      }),
    ).resolves.toEqual({ site_name: "Glint", site_logo_url: "" });
  });
});

describe("getAppConfig", () => {
  it("merges stored config over defaults", async () => {
    const stored = {
      ...defaultConfig,
      allowed_team_id: "kv-team",
      owner_team_id: "owner-team",
      prism_base_url: "https://prism.example",
      welcome_message: "Welcome",
    };
    const { kv, get } = makeKv({ "config:app": stored });
    await expect(configModule.getAppConfig(kv)).resolves.toEqual(stored);
    expect(get).toHaveBeenCalledWith("config:app", "json");
  });

  it("returns default config when KV is empty", async () => {
    const { kv } = makeKv();
    await expect(configModule.getAppConfig(kv)).resolves.toEqual(defaultConfig);
    await expect(configModule.getAppConfig(kv)).resolves.not.toBe(
      defaultConfig,
    );
  });

  it("lets the environment ALLOWED_TEAM_ID override stored config", async () => {
    const { kv } = makeKv({
      "config:app": {
        ...defaultConfig,
        allowed_team_id: "kv-team",
        owner_team_id: "owner-team",
      },
    });
    await expect(
      configModule.getAppConfig(kv, { ALLOWED_TEAM_ID: " env-team " }),
    ).resolves.toMatchObject({
      allowed_team_id: "env-team",
      allowed_team_id_from_env: true,
      owner_team_id: "owner-team",
    });
  });

  it("ignores blank or missing environment overrides", async () => {
    const { kv } = makeKv({
      "config:app": {
        ...defaultConfig,
        allowed_team_id: "kv-team",
      },
    });
    const blank = await configModule.getAppConfig(kv, {
      ALLOWED_TEAM_ID: "  ",
    });
    expect(blank.allowed_team_id).toBe("kv-team");
    expect(blank.allowed_team_id_from_env).toBeUndefined();
    const missing = await configModule.getAppConfig(kv, {});
    expect(missing.allowed_team_id).toBe("kv-team");
    expect(missing.allowed_team_id_from_env).toBeUndefined();
  });
});
