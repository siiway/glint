import { describe, expect, it } from "vitest";
import {
  activeMention,
  applyMention,
  matchMentions,
  parseQuickAdd,
} from "./quickAdd";

const members = [
  { userId: "1", name: "Alice Zhang", username: "alice" },
  { userId: "2", name: "Bob", username: "bobby" },
  { userId: "3", name: "Carol", username: "carol" },
];

describe("parseQuickAdd", () => {
  it("keeps the title and pulls mentions out", () => {
    expect(parseQuickAdd("Write notes @alice @bobby")).toEqual({
      title: "Write notes",
      mentions: ["alice", "bobby"],
    });
  });

  it("works with mentions in the middle and CJK text", () => {
    expect(parseQuickAdd("修复 @alice 的登录问题")).toEqual({
      title: "修复 的登录问题",
      mentions: ["alice"],
    });
  });

  it("de-duplicates mentions", () => {
    expect(parseQuickAdd("@alice ping @alice").mentions).toEqual(["alice"]);
  });

  it("leaves an email address alone", () => {
    expect(parseQuickAdd("mail me@example.com")).toEqual({
      title: "mail me@example.com",
      mentions: [],
    });
  });
});

describe("matchMentions", () => {
  it("matches on name and username, case-insensitively", () => {
    expect(matchMentions(members, "bo").map((m) => m.userId)).toEqual(["2"]);
    expect(matchMentions(members, "AL").map((m) => m.userId)).toEqual(["1"]);
  });

  it("returns everyone for an empty query, up to the limit", () => {
    expect(matchMentions(members, "").length).toBe(3);
    expect(matchMentions(members, "", 2).length).toBe(2);
  });
});

describe("activeMention", () => {
  it("finds the mention at the caret", () => {
    expect(activeMention("hi @al", 6)).toEqual({ start: 3, query: "al" });
  });

  it("ignores an @ glued to a word", () => {
    expect(activeMention("me@exa", 6)).toBeNull();
  });

  it("ends at the first space", () => {
    expect(activeMention("@alice hi", 9)).toBeNull();
  });
});

describe("applyMention", () => {
  it("replaces the partial mention and keeps the rest", () => {
    expect(applyMention("hi @al there", 3, "alice")).toBe("hi @alice there");
  });
});
