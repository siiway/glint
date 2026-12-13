import { chromium, type Page } from "playwright";

const BASE = "http://localhost:5199";
const results: string[] = [];

function check(name: string, ok: boolean, detail = "") {
  results.push(
    `${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`,
  );
}

async function signIn(page: Page) {
  await page.context().addCookies([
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
}

const browser = await chromium.launch();
const context = await browser.newContext({ baseURL: BASE });
const page = await context.newPage();
const errors: string[] = [];
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));

await signIn(page);
await page.goto("/", { waitUntil: "domcontentloaded" });
await page.waitForSelector(".glint-todo", { timeout: 15000 });
const setUrl = page.url();

// Drag a row onto the row below it, using the real drag events.
const rows = page.locator(".glint-todo");
const count = await rows.count();
check("list has rows to drag", count >= 2, `${count} rows`);
const orderBefore = await page.$$eval(".glint-todo-title", (nodes) =>
  nodes.map((node) => node.textContent ?? ""),
);

const source = rows.nth(0);
const target = rows.nth(1);
const box = await target.boundingBox();
if (box) {
  await source.dragTo(target, {
    targetPosition: { x: 40, y: Math.round(box.height * 0.92) },
  });
  await page.waitForTimeout(900);
}
const orderAfter = await page.$$eval(".glint-todo-title", (nodes) =>
  nodes.map((node) => node.textContent ?? ""),
);
check(
  "drag below reorders the list",
  JSON.stringify(orderBefore) !== JSON.stringify(orderAfter),
  `${orderBefore[0]} → ${orderAfter[0]}`,
);

// dd deletes the focused row, and focus lands on a surviving row.
await rows.first().click();
await page.keyboard.press("d");
await page.keyboard.press("d");
await page.waitForTimeout(500);
// The library's confirm dialog renders Cancel then the confirm label; Fluent v9
// has no `--primary` class to hook, so pick it by position.
const confirmButton = page.locator("[role='dialog'] button").last();
check("dd asks before deleting", await confirmButton.isVisible());
await confirmButton.click();
await page.waitForTimeout(1200);
const focusedAfter = await page.locator(".glint-todo.is-focused").count();
check("focus survives the deletion", focusedAfter === 1);

// A quick-add with an unknown @mention still creates the todo.
const quickAdd = page.locator(".glint-quickadd input").first();
const mentionTitle = `Mention ${Date.now()}`;
await quickAdd.fill(`${mentionTitle} @nobody-here`);
await quickAdd.press("Enter");
await page.waitForFunction(
  (text) =>
    Array.from(document.querySelectorAll(".glint-todo-title")).some((node) =>
      node.textContent?.includes(text),
    ),
  mentionTitle,
  { timeout: 15000 },
);
check("quick add survives an unknown mention", true);

// The command palette closes on Escape and stays closed.
await page.keyboard.press("Control+k");
await page.waitForSelector("input[role='combobox']", { timeout: 5000 });
await page.keyboard.press("Escape");
await page.waitForSelector("input[role='combobox']", {
  state: "detached",
  timeout: 5000,
});
await page.waitForTimeout(400);
check(
  "palette stays closed after Escape",
  (await page.locator("input[role='combobox']").count()) === 0,
);

// Settings tabs keep their URL on reload.
const spacePath = new URL(setUrl).pathname.replace(/\/set\/.*$/, "");
await page.goto(`${spacePath}/settings/permissions`, {
  waitUntil: "domcontentloaded",
});
await page.waitForSelector(".glint-table", { timeout: 15000 });
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForSelector(".glint-table", { timeout: 15000 });
check(
  "permissions section survives a reload",
  page.url().endsWith("/permissions"),
);
const permRows = await page.locator(".glint-table tbody tr").count();
check(
  "permission matrix lists every permission",
  permRows >= 10,
  `${permRows} rows`,
);

const fatal = errors.filter(
  (error) =>
    !error.includes("Download the React DevTools") &&
    !error.includes("Failed to load resource"),
);
check("no console errors", fatal.length === 0, fatal.slice(0, 2).join(" | "));

await browser.close();
console.log(results.join("\n"));
const failed = results.filter((line) => line.startsWith("FAIL"));
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length > 0) process.exit(1);
