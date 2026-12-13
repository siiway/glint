export type ParsedQuickAdd = {
  title: string;
  mentions: string[];
};

const MENTION = /(^|\s)@([\p{L}\p{N}_.-]+)/gu;

/**
 * Splits `@name` mentions out of a quick-add line. The title keeps its
 * spacing as typed; mentions are returned in the order they appear,
 * de-duplicated.
 */
export function parseQuickAdd(input: string): ParsedQuickAdd {
  const mentions: string[] = [];
  let match: RegExpExecArray | null;
  MENTION.lastIndex = 0;
  while ((match = MENTION.exec(input)) !== null) {
    const name = match[2]!.toLowerCase();
    if (!mentions.includes(name)) mentions.push(name);
  }

  const title = input
    .replace(MENTION, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
  return { title, mentions };
}

export type MentionCandidate = {
  userId: string;
  name: string;
  username: string;
};

/** Members whose name or username starts with what was typed after `@`. */
export function matchMentions<T extends MentionCandidate>(
  members: T[],
  query: string,
  limit = 6,
): T[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return members.slice(0, limit);
  return members
    .filter(
      (member) =>
        member.name.toLowerCase().includes(needle) ||
        member.username.toLowerCase().includes(needle),
    )
    .slice(0, limit);
}

/** The `@partial` being typed at the caret, or null. */
export function activeMention(
  input: string,
  caret: number,
): { start: number; query: string } | null {
  const upto = input.slice(0, caret);
  const at = upto.lastIndexOf("@");
  if (at < 0) return null;
  const before = at === 0 ? "" : upto[at - 1]!;
  if (before && !/\s/.test(before)) return null;
  const query = upto.slice(at + 1);
  if (/\s/.test(query)) return null;
  return { start: at, query };
}

/** Replaces the `@partial` at `start` with the picked member's username. */
export function applyMention(
  input: string,
  start: number,
  username: string,
): string {
  const upto = input.slice(0, start);
  const rest = input.slice(start);
  const end = rest.search(/\s/);
  const tail = end < 0 ? "" : rest.slice(end);
  return `${upto}@${username}${tail ? " " + tail.trim() : ""}`;
}
