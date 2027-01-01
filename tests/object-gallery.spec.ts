import { expect, test } from "@playwright/test";
import { works } from "../lib/works";

const objects = [
  {
    slug: "bambu-tool-head",
    original: "/images/bambu-tool-head-b6bb9da10cbc.jpg",
    width: 960,
    height: 1200,
    dimensions: "10.39 × 5.20 × 1.90″",
    previous: "winter-window",
  },
  {
    slug: "bambu-hotend-storage",
    original: "/images/bambu-hotend-storage.jpg",
    width: 960,
    height: 1200,
    dimensions: "2.99 × 3.07 × 1.16″",
    previous: "bambu-tool-head",
  },
];

for (const object of objects) {
  const currentWork = works.find((work) => work.slug === object.slug)!;
  const matchedGalleryPattern = new RegExp(`^/images/${object.slug}-gallery-matched-[a-f0-9]{12}\\.jpg$`);
  for (const width of [1440, 390]) {
    test(`${object.slug} gallery uses a whole native 4:5 image at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto("/");
      await page.getByRole("button", { name: "Playful Objects", exact: true }).click();
      const image = page.locator(`.work-image-link[href="/works/${object.slug}"] img`);
      await image.scrollIntoViewIfNeeded();
      await expect(image).toHaveAttribute("width", String(object.width));
      await expect(image).toHaveAttribute("height", String(object.height));
      expect(currentWork.photo.gallery?.src).toMatch(matchedGalleryPattern);
      await expect(image).toHaveAttribute("src", new RegExp(encodeURIComponent(currentWork.photo.gallery!.src)));
      await expect(image).toHaveCSS("object-fit", "contain");
      await expect.poll(() => image.evaluate((element) => {
        const image = element as HTMLImageElement;
        return image.naturalHeight ? image.naturalWidth / image.naturalHeight : 0;
      })).toBeCloseTo(4 / 5, 2);
      const frame = await image.locator("..").boundingBox();
      const bounds = await image.boundingBox();
      expect(frame!.width / frame!.height).toBeCloseTo(4 / 5, 2);
      expect(bounds!.width).toBeCloseTo(frame!.width, 0);
      expect(bounds!.height).toBeCloseTo(frame!.height, 0);
      await expect(image).toHaveCSS("left", "0px");
      await expect(image).toHaveCSS("top", "0px");
    });
  }

  test(`${object.slug} detail retains the original full 4:3 photo and clean dimensions`, async ({ page }) => {
    await page.goto(`/works/${object.slug}`);
    const dimensions = page.locator(".specifications div").filter({ has: page.getByText("Dimensions", { exact: true }) }).locator("dd");
    await expect(dimensions).toHaveText(object.dimensions);
    const image = page.locator(".product-photo img");
    await expect(image).toHaveAttribute("src", new RegExp(encodeURIComponent(object.original)));
    await expect(image).toHaveAttribute("width", "1280");
    await expect(image).toHaveAttribute("height", "960");
    await expect(image).toHaveCSS("object-fit", "contain");
    await expect.poll(() => image.evaluate((element) => {
      const image = element as HTMLImageElement;
      return image.naturalHeight ? image.naturalWidth / image.naturalHeight : 0;
    })).toBeCloseTo(4 / 3, 2);
    const bounds = await page.locator(".product-photo").boundingBox();
    expect(bounds!.width / bounds!.height).toBeCloseTo(4 / 3, 2);
  });

  test(`${object.slug} next-work thumbnail uses the gallery source`, async ({ page }) => {
    await page.goto(`/works/${object.previous}`);
    const image = page.locator(`.next-work-photo[href="/works/${object.slug}"] img`);
    expect(currentWork.photo.gallery?.src).toMatch(matchedGalleryPattern);
    await expect(image).toHaveAttribute("src", new RegExp(encodeURIComponent(currentWork.photo.gallery!.src)));
    await expect(image).toHaveAttribute("width", String(object.width));
    await expect(image).toHaveAttribute("height", String(object.height));
    await expect(image).toHaveCSS("object-fit", "contain");
  });
}
