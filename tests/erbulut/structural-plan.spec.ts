import { test, expect } from "@playwright/test";

for (const size of [{width:1440,height:900},{width:390,height:844}]) {
  test(`measured structural register and unit changes ${size.width}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto("/sanal-tur/proje/ihsan-erbulut");
    await page.getByRole("link",{name:/Taşıyıcı inceleme/}).click();
    await expect(page.locator("[data-kara-structural]")).toHaveAttribute("data-kara-structural","ready");
    const list=page.getByRole("combobox",{name:"Taşıyıcı eleman kodu"});
    await expect(list.locator("option")).toHaveCount(86); // one prompt, 54 beams, 10 columns, 21 walls
    await list.selectOption("K213");
    const selected=page.locator("[data-kara-structural-picked]");
    await expect(selected.locator("strong")).toHaveText("K213");
    await expect(selected).toContainText("2,40 m");
    await page.getByRole("combobox",{name:"Görünüm alanı"}).selectOption("d11");
    await expect(selected).toHaveCount(0);
    await list.selectOption("K212");
    await page.getByLabel("Kirişler").uncheck();
    await expect(list.locator('option[value="K212"]')).toHaveCount(0);
    await expect(selected).toHaveCount(0);
    await page.getByRole("button",{name:"Görünümü sıfırla"}).click();
    await expect(list.locator("option")).toHaveCount(86);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  });
}
