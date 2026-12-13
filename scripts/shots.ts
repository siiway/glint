import { chromium } from "playwright";

const BASE = "http://localhost:5199";
const OUT = "/tmp/opencode/glint-shots";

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

// Seed a few rows through the UI so the list is not empty.
const input = page.locator(".glint-quickadd input").first();
for (const title of [
  "Ship the migration",
  "Write the release notes",
  "Ask the team for a review",
]) {
  await input.fill(title);
  await input.press("Enter");
  await page.waitForTimeout(250);
}
await page.locator(".glint-todo").first().click();
await page.waitForTimeout(300);

await page.screenshot({ path: `${OUT}/list-light.png` });
await page.locator(".glint-todo").first().hover();
await page.screenshot({ path: `${OUT}/list-hover.png` });

await page.evaluate(() => localStorage.setItem("glint_theme_mode", "dark"));
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForSelector(".glint-todo", { timeout: 15000 });
await page.screenshot({ path: `${OUT}/list-dark.png` });

await page.keyboard.press("Control+k");
await page.waitForSelector("input[role='combobox']", { timeout: 5000 });
await page.keyboard.type("Ship");
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/palette-dark.png` });
await page.keyboard.press("Escape");
await page.locator(".glint-page-inner h1, .glint-todo").first().click();
await page.waitForTimeout(200);

await page.keyboard.press("?");
await page.waitForSelector(".glint-keys", { timeout: 5000 });
await page.screenshot({ path: `${OUT}/shortcuts-dark.png` });
await page.keyboard.press("Escape");

const spacePath = new URL(setUrl).pathname.replace(/\/set\/.*$/, "");
await page.goto(`${spacePath}/settings/preferences`, {
  waitUntil: "domcontentloaded",
});
await page.waitForSelector(".glint-settings", { timeout: 15000 });
await page.screenshot({ path: `${OUT}/settings-dark.png`, fullPage: true });

await page.goto(`${spacePath}/settings/permissions`, {
  waitUntil: "domcontentloaded",
});
await page.waitForTimeout(1200);
await page.screenshot({ path: `${OUT}/permissions-dark.png`, fullPage: true });

await page.evaluate(() => localStorage.setItem("glint_theme_mode", "light"));
await page.goto(`${spacePath}/settings/preferences`, {
  waitUntil: "domcontentloaded",
});
await page.waitForSelector(".glint-settings", { timeout: 15000 });
await page.screenshot({ path: `${OUT}/settings-light.png`, fullPage: true });

await page.setViewportSize({ width: 430, height: 900 });
await page.goto(setUrl, { waitUntil: "domcontentloaded" });
await page.waitForSelector(".glint-todo", { timeout: 15000 });
await page.screenshot({ path: `${OUT}/list-mobile.png` });
await page.locator(".glint-topbar button").first().click();
await page.waitForTimeout(500);
await page.screenshot({ path: `${OUT}/drawer-mobile.png` });

await context.clearCookies();
await page.setViewportSize({ width: 1440, height: 900 });
await page.goto("/login", { waitUntil: "domcontentloaded" });
await page.waitForSelector(".glint-auth-title", { timeout: 15000 });
await page.screenshot({ path: `${OUT}/login-light.png` });

await page.goto("/not-authorized", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(600);
await page.screenshot({ path: `${OUT}/status-light.png` });

await page.evaluate(() => localStorage.removeItem("glint_theme_mode"));
await browser.close();
console.log("shots written to", OUT);
