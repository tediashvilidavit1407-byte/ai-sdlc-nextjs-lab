import { expect, test } from "@playwright/test";

test("site assistant answers the Programs quick reply with a program link", async ({ page }) => {
  await page.goto("/en");
  await page.getByRole("button", { name: "Ask a question" }).click();
  const dialog = page.getByRole("dialog", { name: "Assistant" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Programs", exact: true }).click();
  await expect(dialog.getByRole("link", { name: "All programs" })).toHaveAttribute(
    "href",
    "/en/programs",
  );
  await expect(dialog.locator('a[href^="/en/programs/"]').first()).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: "Ask a question" })).toBeFocused();
});
