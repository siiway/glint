import { chromium } from "playwright";

const browser = await chromium.launch();
const context = await browser.newContext({ baseURL: "http://localhost:5199" });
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

await page.locator(".glint-todo").first().click();
await page.keyboard.press("a");
await page.waitForTimeout(800);
const popover = await page.evaluate(() => {
  const panel = document.querySelector(".glint-assign-panel");
  if (!panel) return null;
  const surface = panel.closest(
    "[role], .fui-PopoverSurface",
  ) as HTMLElement | null;
  const rect = (surface ?? panel).getBoundingClientRect();
  return {
    visible: rect.width > 0 && rect.height > 0,
    rect: { x: rect.x, y: rect.y, w: rect.width, h: rect.height },
    rows: document.querySelectorAll(".glint-assign-row").length,
    focused: document.activeElement?.tagName,
  };
});
console.log("assign popover", JSON.stringify(popover));

await page.keyboard.press("Escape");
await page.waitForTimeout(300);
await page.locator(".glint-todo").first().click();
await page.keyboard.press("c");
await page.waitForTimeout(800);
const comments = await page.evaluate(() => {
  const dialog = document.querySelector("[role='dialog']");
  return {
    open: !!dialog,
    text: dialog?.textContent?.slice(0, 80) ?? null,
  };
});
console.log("comments", JSON.stringify(comments));

await browser.close();
