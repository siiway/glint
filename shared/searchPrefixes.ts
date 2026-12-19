export const DEFAULT_PREFIXES = { spaces: "@", sets: "#", actions: "!" };
export type SearchPrefixes = typeof DEFAULT_PREFIXES;
export const scopes = Object.keys(DEFAULT_PREFIXES) as (keyof SearchPrefixes)[];

export function validPrefixes(
  value: unknown,
): value is Partial<SearchPrefixes> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  if (
    !Object.entries(value).every(
      ([key, prefix]) =>
        Object.hasOwn(DEFAULT_PREFIXES, key) &&
        typeof prefix === "string" &&
        /^[!-~]$/.test(prefix) &&
        !/[a-z0-9]/i.test(prefix),
    )
  )
    return false;
  return (
    new Set(Object.values({ ...DEFAULT_PREFIXES, ...value })).size ===
    scopes.length
  );
}

export function prefixesFor(value?: Partial<SearchPrefixes>): SearchPrefixes {
  return validPrefixes(value)
    ? { ...DEFAULT_PREFIXES, ...value }
    : { ...DEFAULT_PREFIXES };
}

export function parseSearch(query: string, prefixes: SearchPrefixes) {
  const text = query.normalize("NFKC").trim().toLowerCase();
  const scope = scopes.find((id) => text.startsWith(prefixes[id]));
  return { scope, needle: scope ? text.slice(1).trimStart() : text };
}
