import { expect, test } from "@playwright/test";

const biography = [
  "I’m a designer and 3D printing enthusiast based in California. I make textured 3D-printed artwork inspired by the characters I love and the little things in life that make me smile.",
  "There’s something really satisfying about watching a flat illustration come to life, layer by layer. And it’s even more special when I get to turn someone’s favorite memory, beloved pet, or something close to their heart into a piece they can enjoy every day at home.",
  "I also work with companies and teams to bring their ideas to life through custom merchandise, creative swag, and thoughtful designs that make events a little more memorable.",
  "Whether you’re interested in purchasing my artwork, commissioning a custom piece, or collaborating on something fun, I’d love to hear from you!",
  "I hope you find something here that makes you smile, too.",
];

for (const width of [1440, 390]) {
  test(`About biography matches approved copy at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/about");
    await expect(page.locator(".bio p")).toHaveText(biography);
    await expect(page.locator(".about-portrait img")).toBeVisible();
    await expect(page.locator(".draft-label")).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Connect with Xici" }).getByRole("link", { name: "xici.art.studio@gmail.com", exact: true })).toHaveAttribute("href", "mailto:xici.art.studio@gmail.com");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
