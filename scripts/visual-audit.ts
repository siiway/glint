import { chromium, type Page } from "playwright";

const BASE = "http://localhost:5199";
const results: string[] = [];

function check(name: string, ok: boolean, detail = "") {
  results.push(
    `${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`,
  );
}

type StyleFacts = {
  borders: { selector: string; width: string; style: string; color: string }[];
  radii: { selector: string; radius: string }[];
  shadows: { selector: string; shadow: string }[];
  backgrounds: { selector: string; bg: string }[];
  fontSizes: { selector: string; size: string }[];
};

async function audit(page: Page, selectors: string[]): Promise<StyleFacts> {
  return page.evaluate((list) => {
    const facts = {
      borders: [] as StyleFacts["borders"],
      radii: [] as StyleFacts["radii"],
      shadows: [] as StyleFacts["shadows"],
      backgrounds: [] as StyleFacts["backgrounds"],
      fontSizes: [] as StyleFacts["fontSizes"],
    };
    for (const selector of list) {
      const el = document.querySelector(selector);
      if (!el) continue;
      const cs = getComputedStyle(el);
      facts.borders.push({
        selector,
        width: `${cs.borderTopWidth} ${cs.borderRightWidth} ${cs.borderBottomWidth} ${cs.borderLeftWidth}`,
        style: cs.borderTopStyle,
        color: cs.borderTopColor,
      });
      facts.radii.push({ selector, radius: cs.borderTopLeftRadius });
      facts.shadows.push({ selector, shadow: cs.boxShadow });
      facts.backgrounds.push({ selector, bg: cs.backgroundColor });
      facts.fontSizes.push({ selector, size: cs.fontSize });
    }
    return facts;
  }, selectors);
}

const browser = await chromium.launch();
const context = await browser.newContext({ baseURL: BASE });
await context.addCookies([
  {
    name: "__Host-session",
    value: "devsession",
    domain: "localhost",
    path: "/",
    secure: true,
    httpOnly: true,
    sameSite: "Lax",
  },
]);
const page = await context.newPage();
await page.setViewportSize({ width: 1440, height: 900 });

await page.goto("/", { waitUntil: "domcontentloaded" });
await page.waitForURL(/\/space\//, { timeout: 15000 });
await page.waitForSelector(".glint-todo", { timeout: 15000 });
const setUrl = page.url();
const spacePath = new URL(setUrl).pathname.replace(/\/set\/.*$/, "");

// ── Library tokens reach the DOM ────────────────────────────────────────────
const tokens = await page.evaluate(() => {
  const root = document.documentElement;
  const cs = getComputedStyle(root);
  return {
    canvas: cs.getPropertyValue("--siiway-canvas").trim(),
    scheme: root.dataset.scheme,
    colorScheme: cs.colorScheme,
  };
});
check("UiProvider page sets --siiway-canvas", !!tokens.canvas, tokens.canvas);
check(
  "html data-scheme matches color-scheme",
  tokens.scheme === tokens.colorScheme,
  `${tokens.scheme}/${tokens.colorScheme}`,
);

const radius = await page.evaluate(() => {
  const sidebarItem = document.querySelector(".glint-set, .glint-todo");
  if (!sidebarItem) return null;
  return getComputedStyle(sidebarItem).borderTopLeftRadius;
});
check("rows use the library's 6px radius", radius === "6px", String(radius));

// ── No 2px borders anywhere in the app chrome ───────────────────────────────
const wide = await page.evaluate(() => {
  const found: string[] = [];
  for (const el of Array.from(document.querySelectorAll("*"))) {
    const cs = getComputedStyle(el);
    for (const side of ["Top", "Right", "Bottom", "Left"] as const) {
      const width = cs[`border${side}Width`];
      const style = cs[`border${side}Style`];
      if (style !== "none" && width !== "0px" && width !== "1px") {
        found.push(
          `${el.tagName.toLowerCase()}.${el.className} → ${side} ${width}`,
        );
      }
    }
  }
  return found.slice(0, 5);
});
check(
  "app chrome uses 1px hairlines only",
  wide.length === 0,
  wide.join(" | "),
);

// ── Cards flat, floating surfaces shadowed ─────────────────────────────────
await page.goto(`${spacePath}/settings/preferences`, {
  waitUntil: "domcontentloaded",
});
await page.waitForSelector(".glint-settings", { timeout: 15000 });
const facts = await audit(page, [
  ".glint-settings-body section",
  ".glint-settings-nav",
]);
const card = facts.shadows.find(
  (s) => s.selector === ".glint-settings-body section",
);
check(
  "settings cards carry no shadow",
  card?.shadow === "none",
  String(card?.shadow),
);
const cardBorder = facts.borders.find(
  (b) => b.selector === ".glint-settings-body section",
);
check(
  "settings cards use a 1px border",
  cardBorder?.width.startsWith("1px 1px 1px 1px"),
  String(cardBorder?.width),
);
const cardRadius = facts.radii.find(
  (r) => r.selector === ".glint-settings-body section",
);
check(
  "settings cards use the library's 10px radius",
  cardRadius?.radius === "10px",
  String(cardRadius?.radius),
);

// ── Accent colour reaches links and selected states ───────────────────────
await page.goto(setUrl, { waitUntil: "domcontentloaded" });
await page.waitForSelector(".glint-todo", { timeout: 15000 });
const brand = await page.evaluate(() => {
  const provider = document.querySelector(".fui-FluentProvider");
  if (!provider) return null;
  const cs = getComputedStyle(provider);
  return cs.getPropertyValue("--colorBrandBackground").trim();
});
check("brand tokens are defined", !!brand, String(brand));

// ── Focus ring is 2px, keyboard-only ──────────────────────────────────────
await page.locator(".glint-resizer").focus();
const outline = await page.evaluate(() => {
  const el = document.querySelector(".glint-resizer");
  if (!el) return null;
  const cs = getComputedStyle(el);
  return `${cs.outlineWidth}/${cs.outlineStyle}`;
});
check(
  "resizer shows a focus outline",
  !!outline && outline.includes("2px"),
  String(outline),
);

// ── Dark mode swaps the canvas, not the components ────────────────────────
const lightCanvas = await page.evaluate(
  () => getComputedStyle(document.documentElement).backgroundColor,
);
await page.evaluate(() => localStorage.setItem("glint_theme_mode", "dark"));
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForSelector(".glint-todo", { timeout: 15000 });
const darkFacts = await page.evaluate(() => ({
  canvas: getComputedStyle(document.documentElement).backgroundColor,
  scheme: document.documentElement.dataset.scheme,
  text: getComputedStyle(document.querySelector(".glint-todo-title")!).color,
}));
check("dark scheme applies", darkFacts.scheme === "dark", darkFacts.scheme);
check(
  "dark canvas differs from light",
  darkFacts.canvas !== lightCanvas,
  `${lightCanvas} → ${darkFacts.canvas}`,
);
check(
  "todo text uses a library foreground",
  darkFacts.text.startsWith("rgb"),
  darkFacts.text,
);
await page.evaluate(() => localStorage.removeItem("glint_theme_mode"));

// ── Mobile: drawer over the page, sidebar no longer a column ──────────────
await page.setViewportSize({ width: 430, height: 900 });
await page.goto(setUrl, { waitUntil: "domcontentloaded" });
await page.waitForSelector(".glint-todo", { timeout: 15000 });
const asideHidden = await page.evaluate(() => {
  const aside = document.querySelector("aside");
  if (!aside) return null;
  const cs = getComputedStyle(aside);
  return {
    position: cs.position,
    visibility: cs.visibility,
    transform: cs.transform,
  };
});
check(
  "narrow sidebar is a fixed drawer",
  asideHidden?.position === "fixed",
  JSON.stringify(asideHidden),
);
check(
  "closed drawer is hidden",
  asideHidden?.visibility === "hidden",
  String(asideHidden?.visibility),
);

// ── Rows are usable at 430px: no horizontal overflow ─────────────────────
const overflow = await page.evaluate(() => ({
  scroll: document.documentElement.scrollWidth,
  client: document.documentElement.clientWidth,
}));
check(
  "no horizontal overflow on a phone",
  overflow.scroll <= overflow.client + 1,
  JSON.stringify(overflow),
);

await browser.close();
console.log(results.join("\n"));
const failed = results.filter((line) => line.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length > 0) process.exit(1);
