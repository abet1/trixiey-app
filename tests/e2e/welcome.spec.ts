import { expect, test } from "@playwright/test";

for (const width of [320, 430]) {
  test(`welcome fits a ${width}px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    const response = await page.goto("/welcome");
    expect(response?.ok()).toBe(true);
    await expect(page.getByRole("heading", { name: "Bloom" })).toBeVisible();
    await expect(page.getByText("A little space to grow.")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    expect(await response!.text()).not.toMatch(/Trixiey|\bGom\b|BS Psychology/i);
  });
}
