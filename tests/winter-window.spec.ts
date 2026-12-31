import { expect, test } from "@playwright/test";

for (const width of [1440, 390]) {
  test(`winter window uses original colors under Pokémon at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    const response = await page.goto("/works/winter-window");
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveText("We Can Go Out Later");
    await expect(page.locator(".product-copy > .eyebrow")).toHaveText("Pokémon");
    await expect(page.locator(".product-subject")).toHaveText("A Winter Getaway · By the Window");
    await expect(page.locator(".product-description p")).toHaveText([
      "A snowy village, a warm scarf, and the best seat by the window.",
      "Pikachu is ready to explore. Eevee has other plans. For now, the mountains can wait.",
    ]);
    await expect(page.locator(".product-photo img")).toHaveAttribute("src", /winter-window-original-[a-f0-9]+\.jpg/);
    await expect(page.locator(".media-caption")).toHaveText("Display mockup using the photographed print.");
    await expect(page.locator(".specifications")).toContainText("9.45 × 11.81″ — $40");
    await expect(page.locator(".specifications")).toContainText("6.93 × 8.66″ — $25");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goto("/");
    await page.getByRole("button", { name: "Pokémon", exact: true }).click();
    await expect(page.getByRole("link", { name: "View We Can Go Out Later", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Pet Portraits", exact: true }).click();
    await expect(page.getByRole("link", { name: "View We Can Go Out Later", exact: true })).toHaveCount(0);
  });
}
