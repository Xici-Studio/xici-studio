import { expect, test } from "@playwright/test";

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
