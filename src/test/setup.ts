// jsdom under Bun ships a Storage object without its methods; a plain
// in-memory map is all these tests need.
function createStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key: string) => map.get(key) ?? null,
    key: (index: number) => [...map.keys()][index] ?? null,
    removeItem: (key: string) => {
      map.delete(key);
    },
    setItem: (key: string, value: string) => {
      map.set(key, String(value));
    },
  } as Storage;
}

if (typeof globalThis.localStorage?.setItem !== "function") {
  Object.defineProperty(globalThis, "localStorage", {
    value: createStorage(),
    configurable: true,
    writable: true,
  });
}

if (typeof globalThis.sessionStorage?.setItem !== "function") {
  Object.defineProperty(globalThis, "sessionStorage", {
    value: createStorage(),
    configurable: true,
    writable: true,
  });
}
