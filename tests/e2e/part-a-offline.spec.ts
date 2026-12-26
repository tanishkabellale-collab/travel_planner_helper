import { expect, test } from "@playwright/test";

test("Part A #2: /emergency, /helplines, and /language load offline after one visit", async ({
  context,
  page,
}) => {
  await page.goto("/emergency", { waitUntil: "load" });
  // Wait for service worker to become active controller of this client
  await page.waitForFunction(
    async () => {
      if (!("serviceWorker" in navigator)) return false;
      const reg = await navigator.serviceWorker.ready;
      return Boolean(reg.active && navigator.serviceWorker.controller);
    },
    { timeout: 15_000 }
  );
  // Wait briefly for precache writes to settle
  await page.waitForTimeout(500);

  await context.setOffline(true);

  await page.goto("/emergency", { waitUntil: "domcontentloaded" });
  await expect(page.locator('a[href="tel:112"]')).toBeVisible();

  await page.goto("/helplines", { waitUntil: "domcontentloaded" });
  await expect(page.getByText("1930")).toBeVisible();

  await page.goto("/language", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("heading", { name: /Phrase/i })).toBeVisible();

  await context.setOffline(false);
});
