import { expect, test } from "@playwright/test";

test("print invitation uses the concise requested label", async ({ page }) => {
  await page.goto("/works/pikachu-portrait");
  const invitation = page.locator(".photo-3d-invitation");
  await expect(invitation).toHaveText("View this print in 3D");
  await expect(invitation.locator("small")).toHaveCount(0);
  await invitation.click();
  await expect(page.getByRole("button", { name: "Reset view", exact: true })).toBeVisible({ timeout: 60_000 });
});

for (const slug of ["bambu-tool-head", "bambu-hotend-storage"]) {
  test(`object 3D invitations use only the requested label: ${slug}`, async ({ page }) => {
    await page.goto(`/works/${slug}`);
    await expect(page.locator(".product-layout")).not.toContainText(/A little order, from every angle/i);
    const invitation = page.getByRole("button", { name: "Turn this object into 3D", exact: true });
    await expect(invitation).toBeVisible();
    await expect(invitation.locator("small")).toHaveCount(0);
    await expect(page.locator(".relief-note h2")).toHaveText("Turn this object into 3D");
    await invitation.click();
    await expect(page.getByRole("button", { name: "Show inside", exact: true })).toBeVisible({ timeout: 60_000 });
  });
}
