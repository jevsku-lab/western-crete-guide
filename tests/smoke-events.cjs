const { chromium } = require("playwright");

const baseUrl = process.env.GUIDE_URL || "http://127.0.0.1:4173/";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => { if (message.type() === "error") errors.push(`console: ${message.text()}`); });
  page.on("requestfailed", (request) => {
    if (new URL(request.url()).origin === new URL(baseUrl).origin) errors.push(`request: ${request.url()} ${request.failure()?.errorText || "failed"}`);
  });

  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const eventData = await page.evaluate(() => window.GUIDE_DATA.events);
  assert(eventData.length === 14, "В данных должно быть 14 событий");
  assert(new Set(eventData.map((item) => item.id)).size === 14, "ID событий должны быть уникальны");
  assert(eventData.every((item) => item.dateStart >= "2026-09-16" && item.dateEnd <= "2026-09-23"), "Все события должны попадать в даты отпуска");
  assert(eventData.every((item) => item.mapUrl && item.sources?.length && item.lastVerified === "2026-08-28"), "У каждого события нужны карта, источник и дата проверки");
  assert(eventData.every((item) => ["confirmed", "details-pending", "recheck"].includes(item.confirmation)), "Статусы проверки должны быть нормализованы");
  assert(await page.locator("#eventsTabCount").textContent() === "14", "Вкладка должна показывать 14 событий");
  assert(await page.locator("#totalCount").textContent() === "73", "Общий счётчик должен включать 73 карточки");

  await page.locator('[data-view="events"]').click();
  await page.waitForFunction(() => document.querySelectorAll("#cardGrid .event-card").length === 14);
  assert(await page.locator("#resultCount").textContent() === "14 вариантов", "В афише должно быть 14 вариантов");
  assert((await page.locator("#cardGrid .event-card").first().innerText()).includes("Голубая тропа"), "События должны сортироваться по дате");
  const titles = await page.locator("#cardGrid .event-card h3").allInnerTexts();
  assert(titles.findIndex((title) => title.includes("рынок в Колимвари")) < titles.findIndex((title) => title.includes("The Gosha")), "Утреннее событие должно идти раньше дневного");
  assert(titles.findIndex((title) => title.includes("The Gosha")) < titles.findIndex((title) => title.includes("детские короткометражки")), "Дневное событие должно идти раньше вечернего");
  assert(await page.locator("#difficultyLabel").textContent() === "Статус афиши", "Фильтр должен переключаться на статус афиши");

  await page.locator("#filterToggle").click();
  await page.locator("#difficultyFilter").selectOption({ label: "перепроверить" });
  await page.waitForFunction(() => document.querySelectorAll("#cardGrid .event-card").length === 3);
  assert((await page.locator("#cardGrid").innerText()).includes("Влатос"), "Фильтр перепроверки должен включать Vlatos");
  await page.locator("#resetFilters").click();
  await page.waitForFunction(() => document.querySelectorAll("#cardGrid .event-card").length === 14);

  await page.locator("#cardGrid .event-card").first().locator('[data-action="details"]').click();
  await page.locator("#detailDialog").waitFor({ state: "visible" });
  const detailText = await page.locator("#detailContent").innerText();
  assert(detailText.includes("16 или 17 сентября"), "Детали должны показывать даты события");
  assert(detailText.includes("Статус афиши: подтверждено"), "Детали должны показывать статус проверки");
  assert(await page.locator("#detailContent .source-list a").count() >= 2, "В событии должны быть проверенные источники");
  await page.locator('#detailContent [data-set-status="planned"]').click();
  await page.locator("#closeDetail").click();
  await page.waitForFunction(() => !location.hash.startsWith("#item="));
  assert(await page.locator("#plannedCount").textContent() === "1", "Статус события должен учитываться в плане");

  await page.reload({ waitUntil: "networkidle" });
  assert(await page.locator("#plannedCount").textContent() === "1", "Статус события должен сохраняться после перезагрузки");
  await page.locator('[data-view="events"]').click();
  await page.waitForTimeout(50);
  await page.screenshot({ path: "artifacts/events-desktop.png", fullPage: true });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload({ waitUntil: "networkidle" });
  await page.locator('[data-view="events"]').click();
  assert(await page.locator("#cardGrid .event-card").count() === 14, "На мобильном экране должны остаться все события");
  assert((await page.locator("body").evaluate((node) => node.scrollWidth <= window.innerWidth + 1)), "Не должно быть горизонтальной прокрутки страницы");
  assert(await page.locator(".section-tabs").evaluate((node) => node.scrollWidth <= node.clientWidth + 1), "Все четыре вкладки должны быть видны на мобильном экране");
  await page.waitForTimeout(50);
  await page.screenshot({ path: "artifacts/events-mobile.png", fullPage: false });

  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload({ waitUntil: "networkidle" });
  await page.context().setOffline(true);
  await page.reload({ waitUntil: "domcontentloaded" });
  assert(await page.locator("#eventsTabCount").textContent() === "14", "После первого открытия афиша должна работать без сети");
  await page.context().setOffline(false);

  const unexpectedErrors = errors.filter((message) => !message.includes("ERR_INTERNET_DISCONNECTED"));
  assert(unexpectedErrors.length === 0, `Ошибки браузера:\n${unexpectedErrors.join("\n")}`);
  await browser.close();
  console.log("events smoke: ok");
})().catch((error) => {
  console.error(error.stack || error);
  process.exit(1);
});
