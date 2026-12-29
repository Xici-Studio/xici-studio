import { expect, test } from "@playwright/test";

for (const width of [1440, 390]) {
  test(`Pikachu Bakery joins Pokémon with both sizes at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    const response = await page.goto("/works/ghost-bakery");
    expect(response?.status()).toBe(200);
    await expect(page.locator("h1")).toHaveText("I Said Rise, Not Levitate");
    await expect(page.locator(".product-copy > .eyebrow")).toHaveText("Pokémon");
    await expect(page.locator(".product-subject")).toHaveText("Pikachu Bakery · The Ghost Shift");
    await expect(page.locator(".product-description p")).toHaveText([
      "The oven is warm. The dough is floating. The new assistants are all ghosts.",
      "Pikachu is starting to think ‘extra hands’ was a poor choice of words.",
    ]);
    await expect(page.locator(".specifications")).toContainText("9.45 × 11.81″ — $40");
    await expect(page.locator(".specifications")).toContainText("6.93 × 8.66″ — $25");
    await expect(page.locator(".product-photo img")).toBeVisible();
    await expect(page.locator(".product-photo img")).toHaveAttribute("src", /ghost-bakery-3cf0681eb957\.jpg/);
    await expect(page.locator(".media-caption")).toHaveText("Display mockup using the photographed print.");
    await page.goto("/");
    await page.getByRole("button", { name: "Pokémon", exact: true }).click();
    await expect(page.getByRole("link", { name: "View I Said Rise, Not Levitate", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Pet Portraits", exact: true }).click();
    await expect(page.getByRole("link", { name: "View I Said Rise, Not Levitate", exact: true })).toHaveCount(0);
  });
}
