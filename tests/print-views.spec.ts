import { expect, test } from "@playwright/test";
import { works } from "../lib/works";

const artworks = works.filter((work) => work.kind !== "object");
const caption = "45° rendered view from the 3D model, with colors from the photographed print.";

// Resolve Next image optimization URLs without tying tests to a generated width.
function source(src: string) {
  return new URL(src, "http://localhost:3100").searchParams.get("url") ?? src;
}

test("print selector switches static views and restores the untouched front", async ({ page }) => {
  const work = artworks[0];
  const models: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.endsWith(".glb")) models.push(request.url());
  });
  await page.goto(`/works/${work.slug}`);
  const group = page.getByRole("group", { name: "Print views", exact: true });
  await expect(group).toBeVisible();
  const front = group.getByRole("button", { name: "Front view", exact: true });
  const angle = group.getByRole("button", { name: "45° view", exact: true });
  const image = page.locator(".product-photo img");
  await expect(image).toHaveCount(1);
  await expect(front).toHaveAttribute("aria-pressed", "true");
  await expect(angle).toHaveAttribute("aria-pressed", "false");
  const originalStyle = await image.getAttribute("style");
  const originalCaption = await page.locator(".media-caption").textContent();
  expect(source((await image.getAttribute("src"))!)).toBe(work.image);
  await angle.click();
  await expect(angle).toHaveAttribute("aria-pressed", "true");
  await expect(front).toHaveAttribute("aria-pressed", "false");
  await expect(image).toHaveCount(1);
  expect(source((await image.getAttribute("src"))!)).toBe(`/images/${work.slug}-angle45.jpg`);
  await expect(image).toHaveAttribute("alt", /45° rendered view/);
  await expect(image).toHaveAttribute("width", "1200");
  await expect(image).toHaveAttribute("height", "1500");
  await expect(image).toHaveCSS("left", "0px");
  await expect(image).toHaveCSS("top", "0px");
  await expect(page.locator(".media-caption")).toHaveText(caption);
  await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0)).toBe(true);
  await front.click();
  expect(source((await image.getAttribute("src"))!)).toBe(work.image);
  expect(await image.getAttribute("style")).toBe(originalStyle);
  await expect(page.locator(".media-caption")).toHaveText(originalCaption!);
  expect(models).toEqual([]);
});

test("exactly ten artworks declare accurately labeled portrait renders, not object boxes", () => {
  expect(artworks).toHaveLength(10);
  for (const work of artworks) {
    // Read through an optional shape so this test also compiles before implementation.
    const photo = work.photo as typeof work.photo & {
      additionalViews?: { src: string; width: number; height: number; label: string; caption: string; alt: string }[];
    };
    expect(photo.additionalViews).toEqual([{
      src: `/images/${work.slug}-angle45.jpg`, width: 1200, height: 1500,
      label: "45° view", caption,
      alt: `45° rendered view of ${work.title}, with colors from the photographed print`,
    }]);
  }
  for (const work of works.filter((item) => item.kind === "object")) {
    expect(work.photo).not.toHaveProperty("additionalViews");
  }
});

test("3D after the angled view loads the original front texture, never the render", async ({ page }) => {
  const work = artworks[0];
  const textures: string[] = [];
  const models: string[] = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path === work.image || path === `/images/${work.slug}-angle45.jpg`) textures.push(path);
    if (path.endsWith(".glb")) models.push(path);
  });
  await page.goto(`/works/${work.slug}`);
  await page.getByRole("button", { name: "45° view", exact: true }).click();
  expect(models).toEqual([]);
  textures.length = 0;
  await page.getByRole("tab", { name: "Explore in 3D" }).click();
  await expect.poll(() => textures).toContain(work.image);
  expect(textures).not.toContain(`/images/${work.slug}-angle45.jpg`);
  await expect.poll(() => models).toContain(`/models/${work.slug}.glb`);
  await page.getByRole("tab", { name: "The print", exact: true }).click();
  await expect(page.getByRole("button", { name: "45° view", exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("client navigation to another artwork resets the static selector to front", async ({ page }) => {
  await page.goto(`/works/${artworks[0].slug}`);
  await page.getByRole("button", { name: "45° view", exact: true }).click();
  await page.getByRole("link", { name: "View the next work", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/works/${artworks[1].slug}$`));
  await expect(page.getByRole("button", { name: "Front view", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "45° view", exact: true })).toHaveAttribute("aria-pressed", "false");
  expect(source((await page.locator(".product-photo img").getAttribute("src"))!)).toBe(artworks[1].image);
});

test("all artwork product selectors fit mobile while gallery sources stay original", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const work of artworks) {
    await page.goto(`/works/${work.slug}`);
    const group = page.getByRole("group", { name: "Print views", exact: true });
    await expect(group).toBeVisible();
    await expect(group.getByRole("button", { name: "Front view", exact: true })).toHaveAttribute("aria-pressed", "true");
    const bounds = await group.boundingBox();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320);
    expect(source((await page.locator(".product-photo img").getAttribute("src"))!)).toBe(work.image);
  }
  await page.goto("/");
  await expect(page.locator(".work-card")).toHaveCount(artworks.length);
  for (const work of artworks) {
    const image = page.locator(`.work-card a[href="/works/${work.slug}"] img`);
    expect(source((await image.getAttribute("src"))!)).toBe(work.image);
  }
});

for (const work of works.filter((item) => item.kind === "object")) {
  test(`${work.slug} has no static print selector`, async ({ page }) => {
    await page.goto(`/works/${work.slug}`);
    await expect(page.getByRole("group", { name: "Print views", exact: true })).toHaveCount(0);
    await expect(page.getByRole("tab", { name: "The object", exact: true })).toBeVisible();
    expect(source((await page.locator(".product-photo img").getAttribute("src"))!)).toBe(work.image);
  });
}
