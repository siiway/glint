import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import en from "./en";
import zh from "./zh";

export type Locale = "en" | "zh";
export type Translations = typeof en;

const locales: Record<Locale, Translations> = { en, zh };

const STORAGE_KEY = "glint_locale";

// eslint-disable-next-line react-refresh/only-export-components
export function detectLocale(): Locale {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "zh") return stored;
  } catch {
    // localStorage may be blocked
  }
  const nav = typeof navigator === "undefined" ? "en" : navigator.language;
  return nav.toLowerCase().startsWith("zh") ? "zh" : "en";
}

export type MessageParams = Record<string, string | number>;

/** Fills `{name}` placeholders. Unknown placeholders are left alone. */
// eslint-disable-next-line react-refresh/only-export-components
export function formatMessage(text: string, params?: MessageParams): string {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in params ? String(params[key]) : match,
  );
}

/**
 * Picks a plural form from `"one | many"` using `count`, then fills the
 * placeholders. Languages without a "one" form use the last part.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function pluralMessage(
  text: string,
  count: number,
  params?: MessageParams,
): string {
  const parts = text.split(" | ");
  const template =
    count === 1 ? (parts[0] ?? text) : (parts[parts.length - 1] ?? text);
  return formatMessage(template, { ...params, count });
}

type I18nContextType = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Translations;
  tf: (text: string, params?: MessageParams) => string;
  tp: (text: string, count: number, params?: MessageParams) => string;
};

const I18nContext = createContext<I18nContextType | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(detectLocale);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
    document.documentElement.lang = next === "zh" ? "zh-CN" : "en";
  }, []);

  const t = locales[locale];

  return (
    <I18nContext
      value={{ locale, setLocale, t, tf: formatMessage, tp: pluralMessage }}
    >
      {children}
    </I18nContext>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
