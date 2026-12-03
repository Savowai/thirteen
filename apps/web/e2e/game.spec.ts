import { expect, test, type Browser, type Page } from "@playwright/test";

const WEB = "http://localhost:3101";

async function player(browser: Browser, name: string, path: string, options: object): Promise<Page> {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  await page.goto(WEB + path);
  await page.getByLabel("Your name").fill(name);
  await page.getByRole("button", { name: "Continue" }).click();
  return page;
}

/** Everything a player needs must be on screen without scrolling. */
async function expectOnScreen(page: Page) {
  const { width, height } = page.viewportSize()!;
  const targets = [page.locator("[data-card]"), page.getByRole("navigation").getByRole("button"), page.getByRole("button", { name: /^(Play|Ready|Sort by Rank|Chat)$/ })];
  for (const locator of targets) {
    for (const element of await locator.all()) {
      const box = (await element.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(-4);
      expect(box.y).toBeGreaterThanOrEqual(-4);
      expect(box.x + box.width).toBeLessThanOrEqual(width + 4);
      expect(box.y + box.height).toBeLessThanOrEqual(height + 4);
    }
  }
}

test("four players join by link, play a full game and rematch", async ({ browser, contextOptions }, info) => {
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = info.project.use;
  const options = { ...contextOptions, viewport, userAgent, deviceScaleFactor, isMobile, hasTouch };
  const host = await player(browser, "Ann", "/", options);
  await host.getByRole("button", { name: "Create Table" }).click();
  await host.waitForURL(/\/t\/[A-Z0-9]{6}$/);
  const path = new URL(host.url()).pathname;

  const pages = [host];
  for (const name of ["Ben", "Cat", "Dee"]) pages.push(await player(browser, name, path, options));
  for (const page of pages) await page.getByRole("button", { name: "Ready", exact: true }).click();

  for (const page of pages) {
    await expect(page.locator("[data-card]")).toHaveCount(13);
    await page.getByRole("button", { name: "Sort by Rank" }).click();
  }
  await expectOnScreen(host);
  await info.attach("sorting", { body: await host.screenshot(), contentType: "image/png" });
  for (const page of pages) await page.getByRole("button", { name: "Ready", exact: true }).click();

  // The leader plays their lowest card and everyone else passes, until someone runs out.
  const winner = host.getByText(/You win!|wins$/);
  let shot = false;
  for (let turn = 0; turn < 120; turn++) {
    let current: Page | undefined;
    await expect
      .poll(async () => {
        if (await winner.isVisible()) return true;
        for (const page of pages) if (await page.getByText("Your turn", { exact: true }).isVisible()) current = page;
        return !!current;
      })
      .toBe(true);
    if (!current) break;
    const pass = current.getByRole("button", { name: "Pass", exact: true });
    if (await pass.isEnabled()) await pass.click();
    else {
      if (!shot) {
        shot = true;
        await expectOnScreen(current);
        await info.attach("playing", { body: await current.screenshot(), contentType: "image/png" });
        await current.screenshot({ path: `test-results/shots/${info.project.name}-playing.png` });
      }
      await current.locator("[data-card]").first().click({ position: { x: 10, y: 24 } });
      await current.getByRole("button", { name: "Play", exact: true }).click();
    }
    await expect(current.getByText("Your turn", { exact: true })).toBeHidden();
  }

  await expect(winner).toBeVisible();
  await host.screenshot({ path: `test-results/shots/${info.project.name}-result.png` });
  await info.attach("result", { body: await host.screenshot(), contentType: "image/png" });
  for (const page of pages) await page.getByRole("button", { name: "Rematch" }).click();
  for (const page of pages) await expect(page.locator("[data-card]")).toHaveCount(13);
  for (const page of pages) await page.context().close();
});
