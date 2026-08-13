import type { Theme, BrandVariants } from "@fluentui/react-components";
import { createLightTheme, createDarkTheme } from "@fluentui/react-components";

function hexToHSL(hex: string): [number, number, number] {
  let r = 0, g = 0, b = 0;
  const h = hex.replace("#", "");
  if (h.length === 3) {
    r = parseInt(h[0] + h[0], 16) / 255;
    g = parseInt(h[1] + h[1], 16) / 255;
    b = parseInt(h[2] + h[2], 16) / 255;
  } else {
    r = parseInt(h.substring(0, 2), 16) / 255;
    g = parseInt(h.substring(2, 4), 16) / 255;
    b = parseInt(h.substring(4, 6), 16) / 255;
  }
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let hue = 0, sat = 0;
  const light = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    sat = light > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: hue = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: hue = ((b - r) / d + 2) / 6; break;
      case b: hue = ((r - g) / d + 4) / 6; break;
    }
  }
  return [hue * 360, sat * 100, light * 100];
}

function hslToHex(h: number, s: number, l: number): string {
  h /= 360;
  s /= 100;
  l /= 100;
  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  let r: number, g: number, b: number;
  if (s === 0) {
    r = g = b = l;
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = hue2rgb(p, q, h + 1 / 3);
    g = hue2rgb(p, q, h);
    b = hue2rgb(p, q, h - 1 / 3);
  }
  const toHex = (v: number) =>
    Math.round(v * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function buildBrandVariants(primary: string): BrandVariants {
  const [h, s, l] = hexToHSL(primary);
  const result = {} as Record<number, string>;
  const steps: [number, number][] = [
    [10, 0], [20, 10], [30, 20], [40, 30],
    [50, 40], [60, 50], [70, 60], [80, 70],
    [90, 80], [100, 90], [110, 100], [120, 110],
    [130, 120], [140, 130], [150, 140], [160, 150],
  ];
  for (const [shade, idx] of steps) {
    const t = idx / 150;
    const adjustedL = l + (t - 0.5) * 50;
    const clampedL = Math.max(3, Math.min(97, adjustedL));
    result[shade] = hslToHex(h, Math.max(5, s * (1 - Math.abs(t - 0.5) * 0.5)), clampedL);
  }
  return result as BrandVariants;
}

const LIGHT = {
  colorNeutralBackground1: "#ffffff",
  colorNeutralBackground2: "#ffffff",
  colorNeutralBackground3: "#f5f5f5",
  colorNeutralBackground1Hover: "#f0f0f0",
  colorNeutralBackground1Pressed: "#e8e8e8",
  colorNeutralBackground1Selected: "#ebebeb",
  colorNeutralBackground2Hover: "#f0f0f0",
  colorNeutralBackground2Pressed: "#e8e8e8",
  colorNeutralBackground2Selected: "#ebebeb",
  colorNeutralBackground3Hover: "#ebebeb",
  colorNeutralBackground3Pressed: "#e0e0e0",
  colorNeutralBackground3Selected: "#e6e6e6",
  colorNeutralStroke1: "#c8c8c8",
  colorNeutralStroke2: "#d0d0d0",
  colorNeutralStroke3: "#e0e0e0",
  colorNeutralStroke4: "#ededed",
  colorNeutralStrokeAccessible: "#000000",
  colorNeutralForeground3: "#555555",
  colorNeutralForeground4: "#888888",
};

const DARK = {
  colorNeutralBackground1: "#000000",
  colorNeutralBackground2: "#000000",
  colorNeutralBackground3: "#141414",
  colorNeutralBackground1Hover: "#1a1a1a",
  colorNeutralBackground1Pressed: "#222222",
  colorNeutralBackground1Selected: "#1e1e1e",
  colorNeutralBackground2Hover: "#1a1a1a",
  colorNeutralBackground2Pressed: "#222222",
  colorNeutralBackground2Selected: "#1e1e1e",
  colorNeutralBackground3Hover: "#222222",
  colorNeutralBackground3Pressed: "#2a2a2a",
  colorNeutralBackground3Selected: "#262626",
  colorNeutralStroke1: "#333333",
  colorNeutralStroke2: "#2a2a2a",
  colorNeutralStroke3: "#222222",
  colorNeutralStroke4: "#1a1a1a",
  colorNeutralStrokeAccessible: "#555555",
  colorNeutralForeground3: "#888888",
  colorNeutralForeground4: "#666666",
};

const SHARED = {
  shadow2: "none" as const,
  shadow4: "none" as const,
  shadow8: "none" as const,
  shadow16: "none" as const,
  shadow28: "none" as const,
  shadow64: "none" as const,
  shadow2Brand: "none" as const,
  shadow4Brand: "none" as const,
  shadow8Brand: "none" as const,
  shadow16Brand: "none" as const,
  shadow28Brand: "none" as const,
  shadow64Brand: "none" as const,
  borderRadiusLarge: "10px" as const,
  borderRadiusXLarge: "12px" as const,
  borderRadius2XLarge: "14px" as const,
};

export const DEFAULT_ACCENT = "#0078d4";

let cachedAccent = DEFAULT_ACCENT;
let cachedLightTheme: Theme | null = null;
let cachedDarkTheme: Theme | null = null;

export function patchTheme(theme: Theme, dark: boolean): Theme {
  return { ...theme, ...SHARED, ...(dark ? DARK : LIGHT) } as Theme;
}

export function getTheme(dark: boolean, accent: string): Theme {
  if (accent === cachedAccent) {
    const cached = dark ? cachedDarkTheme : cachedLightTheme;
    if (cached) return cached;
  }
  cachedAccent = accent;
  const brand = buildBrandVariants(accent);
  const base = dark ? createDarkTheme(brand) : createLightTheme(brand);
  const themed = patchTheme(base, dark);
  if (dark) cachedDarkTheme = themed;
  else cachedLightTheme = themed;
  return themed;
}
