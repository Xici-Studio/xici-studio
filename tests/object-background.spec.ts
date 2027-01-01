import { expect, test } from "@playwright/test";

for (const width of [1440, 390]) {
  test(`box gallery backgrounds match at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/");
    await page.getByRole("button", { name: "Playful Objects", exact: true }).click();
    const images = page.locator(".work-card img");
    await expect(images).toHaveCount(2);
    // Lazy images must enter the viewport before decode(), especially on mobile.
    for (const image of await images.all()) {
      await image.scrollIntoViewIfNeeded();
      await image.evaluate((element) => (element as HTMLImageElement).decode());
    }
    const samples = await images.evaluateAll((elements) => elements.map((element) => {
      const image = element as HTMLImageElement;
      // Next's optimized sources can have different natural resolutions.
      const canvas = document.createElement("canvas");
      canvas.width = 960;
      canvas.height = 1200;
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0, 960, 1200);
      const patches = [];
      // Only clear backdrop margins: never compare products or local shadows.
      for (const x of [20, 940]) {
        for (const y of [100, 250, 550, 1000, 1140]) {
          const pixels = context.getImageData(x - 4, y - 4, 9, 9).data;
          const rgb = [0, 0, 0];
          let maxChroma = 0;
          for (let i = 0; i < pixels.length; i += 4) {
            for (let channel = 0; channel < 3; channel++) rgb[channel] += pixels[i + channel];
            maxChroma = Math.max(maxChroma,
              Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) -
              Math.min(pixels[i], pixels[i + 1], pixels[i + 2]));
          }
          patches.push({ x, y, rgb: rgb.map((value) => value / 81), maxChroma });
        }
      }
      return { src: image.currentSrc, patches };
    }));

    for (const sample of samples) {
      for (const patch of sample.patches) {
        expect.soft(patch.maxChroma, `neutral backdrop ${sample.src} at ${patch.x},${patch.y}`)
          .toBeLessThan(30);
      }
    }
    for (let index = 0; index < samples[0].patches.length; index++) {
      const first = samples[0].patches[index];
      const second = samples[1].patches[index];
      for (let channel = 0; channel < 3; channel++) {
        expect.soft(Math.abs(first.rgb[channel] - second.rgb[channel]),
          `backdrop ${first.x},${first.y} RGB[${channel}]: ${first.rgb} vs ${second.rgb}`)
          .toBeLessThan(3);
      }
    }
  });
}
