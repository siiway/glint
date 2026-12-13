import { chromium } from "playwright";

const BASE = process.env.BASE_URL ?? "http://10.114.1.2:5299";
const browser = await chromium.launch();
const context = await browser.newContext({ baseURL: BASE });
const page = await context.newPage();
await page.setViewportSize({ width: 1280, height: 900 });

await page.goto("/login", { waitUntil: "networkidle" });
await page.waitForSelector(".glint-auth-card", { timeout: 15000 });

const facts = await page.evaluate(() => {
  const card = document.querySelector(".glint-auth-card")!;
  const mark = document.querySelector(".glint-auth-mark");
  const title = document.querySelector(".glint-auth-title");
  const points = document.querySelectorAll(".glint-auth-points li");
  const action = document.querySelector(".glint-auth-action");
  const cs = getComputedStyle(card);
  const markCs = mark ? getComputedStyle(mark) : null;
  return {
    titleText: title?.textContent,
    tagline: document.querySelector(".glint-auth-tagline")?.textContent,
    markHasText: mark?.textContent?.trim().length === 0,
    markBorderRadius: markCs?.borderRadius,
    pointCount: points.length,
    pointTexts: Array.from(points).map((li) => li.textContent),
    actionText: action?.textContent,
    cardRadius: cs.borderRadius,
    cardBorder: `${cs.borderTopWidth} ${cs.borderTopStyle}`,
    cardShadow: cs.boxShadow,
    canvasGrid: getComputedStyle(document.querySelector(".glint-auth")!).backgroundImage.includes("linear-gradient"),
  };
});

console.log(JSON.stringify(facts, null, 2));
await page.screenshot({ path: "/tmp/opencode/glint-shots/login-card.png", fullPage: true });
await browser.close();
console.log("ok");
