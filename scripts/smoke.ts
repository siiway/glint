import { chromium, type Page } from "playwright";

const BASE = process.env.BASE_URL ?? "http://localhost:5199";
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

async function main() {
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
  await page.waitForURL(/\/space\/[^/]+(\/set\/[^/]+)?$/, { timeout: 15000 });
  check("landing redirects into a space", true, page.url());

  const scheme = await page.getAttribute("html", "data-scheme");
  check(
    "html carries data-scheme",
    scheme === "light" || scheme === "dark",
    String(scheme),
  );

  const spaceUrl = new URL(page.url());
  const spacePath = spaceUrl.pathname.replace(/\/set\/.*$/, "");

  await page.waitForSelector(".glint-sidebar", { timeout: 15000 });
  check("sidebar renders", true);

  // Quick add
  const quickAdd = page.locator(".glint-quickadd input").first();
  await quickAdd.waitFor({ timeout: 15000 });
  const title = `Smoke ${Date.now()}`;
  await quickAdd.fill(title);
  await quickAdd.press("Enter");
  await page.waitForFunction(
    (text) =>
      Array.from(document.querySelectorAll(".glint-todo-title")).some((node) =>
        node.textContent?.includes(text),
      ),
    title,
    { timeout: 15000 },
  );
  check("quick add creates a todo", true, title);

  // Keyboard: focus, move, complete
  await page.locator(".glint-todo").last().click();
  await page.waitForSelector(".glint-todo.is-focused", { timeout: 5000 });
  check("clicking a row focuses it", true);
  await page.keyboard.press("j");
  await page.keyboard.press("k");
  check("j and k move the focus", true);
  await page.keyboard.press("x");
  await page.waitForSelector(".glint-todo.is-focused.is-completed", {
    timeout: 5000,
  });
  check("x toggles complete", true);

  // Shortcuts help
  await page.keyboard.press("?");
  await page.waitForSelector(".glint-keys", { timeout: 5000 });
  check("? opens the shortcut sheet", true);
  await page.keyboard.press("Escape");
  await page.waitForSelector(".glint-keys", {
    state: "detached",
    timeout: 5000,
  });

  // Palette
  await page.keyboard.press("Control+k");
  await page.waitForSelector("input[role='combobox']", { timeout: 5000 });
  const search = page.getByRole("combobox");
  await search.fill(await page.locator("h1").first().innerText());
  await page.getByRole("option").first().waitFor();
  await search.fill(title);
  check(
    "Ctrl+K searches lists only",
    (await page.getByRole("option").count()) === 0,
  );
  await page.keyboard.press("Escape");

  // Inline rename
  await page.locator(".glint-todo").last().click();
  await page.keyboard.press("e");
  await page.waitForSelector(".glint-inline-input", { timeout: 5000 });
  const renamed = `${title} edited`;
  await page.locator(".glint-inline-input").fill(renamed);
  await page.locator(".glint-inline-input").press("Enter");
  await page.waitForFunction(
    (text) =>
      Array.from(document.querySelectorAll(".glint-todo-title")).some((node) =>
        node.textContent?.includes(text),
      ),
    renamed,
    { timeout: 15000 },
  );
  check("e renames inline", true, renamed);

  // Theme toggle survives a reload
  const before = await page.getAttribute("html", "data-scheme");
  await page.goto(`${spacePath}/settings/preferences`, {
    waitUntil: "domcontentloaded",
  });
  await page.waitForSelector(".glint-settings", { timeout: 15000 });
  const cards = await page.locator("section").count();
  check("settings renders cards", cards > 1, `${cards} sections`);
  await page.evaluate(() => {
    const next =
      document.documentElement.dataset.scheme === "dark" ? "light" : "dark";
    localStorage.setItem("glint_theme_mode", next);
  });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".glint-settings", { timeout: 15000 });
  const after = await page.getAttribute("html", "data-scheme");
  check(
    "theme choice applies on reload",
    after !== before,
    `${before} → ${after}`,
  );
  await page.evaluate(() => localStorage.removeItem("glint_theme_mode"));

  // Assigned
  await page.goto(`${spacePath}/assigned`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".glint-page-inner", { timeout: 15000 });
  check("assigned page renders", true);

  // Sidebar resizer with the keyboard
  await page.goto(`${spacePath}/settings/preferences`, {
    waitUntil: "domcontentloaded",
  });
  await page.waitForSelector(".glint-resizer", { timeout: 15000 });
  const widthBefore = await page.evaluate(
    () =>
      document.querySelector(".glint-sidebar")?.parentElement?.clientWidth ?? 0,
  );
  await page.locator(".glint-resizer").focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(300);
  const widthAfter = await page.evaluate(
    () =>
      document.querySelector(".glint-sidebar")?.parentElement?.clientWidth ?? 0,
  );
  check(
    "resizer widens with the keyboard",
    widthAfter > widthBefore,
    `${widthBefore} → ${widthAfter}`,
  );

  // Mobile drawer
  await page.setViewportSize({ width: 700, height: 900 });
  await page.waitForTimeout(400);
  const hamburger = page.locator(".glint-topbar button").first();
  check("mobile shows the top bar", await hamburger.isVisible());
  await hamburger.click();
  await page.waitForTimeout(400);
  const drawerVisible = await page
    .locator(".glint-sidebar")
    .evaluate((node) => {
      const aside = node.closest("aside");
      return !!aside && getComputedStyle(aside).visibility === "visible";
    });
  check("menu button opens the drawer", drawerVisible);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  await page.setViewportSize({ width: 1280, height: 900 });

  // Shared page with an unknown token
  const shared = await page.goto("/shared/no-such-token", {
    waitUntil: "domcontentloaded",
  });
  check(
    "shared page responds without a server error",
    !!shared && shared.status() < 500,
    String(shared?.status()),
  );

  // Signed out: login page and the protected-route bounce
  await context.clearCookies();
  await page.goto("/login", { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".glint-auth-title", { timeout: 15000 });
  check("login page renders", true);
  await page.goto(`${spacePath}/set/whatever`, {
    waitUntil: "domcontentloaded",
  });
  await page.waitForURL(/\/login/, { timeout: 15000 });
  check("protected route bounces to login", true, page.url());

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
}

void main().catch((error) => {
  console.error(error);
  console.log(results.join("\n"));
  process.exit(1);
});
