import { describe, expect, it } from "vitest";
import {
  DEFAULT_PREFIXES,
  parseSearch,
  prefixesFor,
  scopes,
  validPrefixes,
} from "../../shared/searchPrefixes";

describe("search prefix validation", () => {
  it("accepts empty, partial, swapped and complete custom prefixes", () => {
    expect(scopes).toEqual(["spaces", "sets", "actions"]);
    expect(validPrefixes({})).toBe(true);
    expect(validPrefixes({ spaces: "^" })).toBe(true);
    expect(validPrefixes({ spaces: "#", sets: "@" })).toBe(true);
    expect(validPrefixes({ spaces: "$", sets: "%", actions: "^" })).toBe(true);
  });

  it("rejects null, undefined, primitives and arrays", () => {
    expect(validPrefixes(null)).toBe(false);
    expect(validPrefixes(undefined)).toBe(false);
    expect(validPrefixes("")).toBe(false);
    expect(validPrefixes("prefixes")).toBe(false);
    expect(validPrefixes(1)).toBe(false);
    expect(validPrefixes([])).toBe(false);
  });

  it("rejects unknown keys and non-string values", () => {
    expect(validPrefixes({ unknown: "^" })).toBe(false);
    expect(validPrefixes({ spaces: 1 })).toBe(false);
    expect(validPrefixes({ spaces: null })).toBe(false);
    expect(validPrefixes({ spaces: ["^"] })).toBe(false);
  });

  it("rejects letters, digits, whitespace, non-ASCII and multi-character prefixes", () => {
    for (const prefix of ["a", "Z", "1", " ", "\t", "＠", "^^", ""]) {
      expect(validPrefixes({ spaces: prefix })).toBe(false);
    }
  });

  it("rejects duplicate prefixes against defaults and each other", () => {
    expect(validPrefixes({ spaces: "#" })).toBe(false);
    expect(validPrefixes({ actions: "@" })).toBe(false);
    expect(validPrefixes({ spaces: "^", sets: "^" })).toBe(false);
    expect(validPrefixes({ spaces: "^", sets: "~", actions: "^" })).toBe(false);
  });

  it("merges valid overrides and falls back to defaults on invalid ones", () => {
    const custom = prefixesFor({ spaces: "^", actions: "%" });
    expect(custom).toEqual({ spaces: "^", sets: "#", actions: "%" });
    expect(custom).not.toBe(DEFAULT_PREFIXES);
    expect(prefixesFor({ spaces: "#" })).toEqual(DEFAULT_PREFIXES);
    expect(prefixesFor({ spaces: "#" })).not.toBe(DEFAULT_PREFIXES);
    expect(prefixesFor({ spaces: "a" })).toEqual(DEFAULT_PREFIXES);
    expect(prefixesFor()).toEqual(DEFAULT_PREFIXES);
    expect(prefixesFor(undefined)).toEqual(DEFAULT_PREFIXES);
  });
});

describe("parseSearch", () => {
  it("returns a trimmed lowercase needle when no prefix matches", () => {
    expect(parseSearch("  Hello World  ", DEFAULT_PREFIXES)).toEqual({
      scope: undefined,
      needle: "hello world",
    });
    expect(parseSearch("", DEFAULT_PREFIXES)).toEqual({
      scope: undefined,
      needle: "",
    });
    expect(parseSearch("   ", DEFAULT_PREFIXES)).toEqual({
      scope: undefined,
      needle: "",
    });
  });

  it("parses the default scopes and trims space after the prefix", () => {
    expect(parseSearch("@  Team", DEFAULT_PREFIXES)).toEqual({
      scope: "spaces",
      needle: "team",
    });
    expect(parseSearch("#   Project", DEFAULT_PREFIXES)).toEqual({
      scope: "sets",
      needle: "project",
    });
    expect(parseSearch("!  Action", DEFAULT_PREFIXES)).toEqual({
      scope: "actions",
      needle: "action",
    });
    expect(parseSearch("!", DEFAULT_PREFIXES)).toEqual({
      scope: "actions",
      needle: "",
    });
    expect(parseSearch("todo @name", DEFAULT_PREFIXES)).toEqual({
      scope: undefined,
      needle: "todo @name",
    });
  });

  it("normalizes fullwidth input with NFKC before parsing", () => {
    expect(
      parseSearch("\u3000＠\u3000ＨＥＬＬＯ\u3000", DEFAULT_PREFIXES),
    ).toEqual({
      scope: "spaces",
      needle: "hello",
    });
    expect(parseSearch("＃　ＳＥＴ", DEFAULT_PREFIXES)).toEqual({
      scope: "sets",
      needle: "set",
    });
    expect(parseSearch("！ＡＣＴ", DEFAULT_PREFIXES)).toEqual({
      scope: "actions",
      needle: "act",
    });
    expect(parseSearch("　ℍ𝕖𝕝𝕝𝕠　", DEFAULT_PREFIXES)).toEqual({
      scope: undefined,
      needle: "hello",
    });
  });

  it("uses custom and swapped prefix sets", () => {
    const custom = prefixesFor({ spaces: "^", actions: "%" });
    expect(parseSearch("＾  Team", custom)).toEqual({
      scope: "spaces",
      needle: "team",
    });
    expect(parseSearch("#set", custom)).toEqual({
      scope: "sets",
      needle: "set",
    });
    expect(parseSearch("%act", custom)).toEqual({
      scope: "actions",
      needle: "act",
    });
    expect(parseSearch("@team", custom)).toEqual({
      scope: undefined,
      needle: "@team",
    });
    const swapped = prefixesFor({ spaces: "#", sets: "@" });
    expect(parseSearch("#team", swapped)).toEqual({
      scope: "spaces",
      needle: "team",
    });
    expect(parseSearch("@set", swapped)).toEqual({
      scope: "sets",
      needle: "set",
    });
  });
});
