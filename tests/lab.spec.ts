import { test, expect, type Page } from "@playwright/test";

async function slider(page: Page, name: string, value: number) {
  const input = page.getByRole("slider", { name, exact: true });
  await input.fill(String(value));
  await input.dispatchEvent("input");
  await input.dispatchEvent("change");
}
const number = async (page: Page, id: string) =>
  Number((await page.getByTestId(id).textContent())?.replace(/[^\d.\-+]/g, ""));

test.beforeEach(async ({ page }) => {
  await page.goto("./");
});

test("static publication path loads without errors; curves and independent controls stay in sync", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const low = await number(page, "gap");
  expect(await number(page, "quality")).toBeGreaterThan(93);
  const regionEnd = Number(
    await page
      .getByTestId("approximation-region")
      .getAttribute("data-alpha-max"),
  );
  expect(regionEnd).toBeGreaterThan(0.05);
  expect(regionEnd).toBeLessThan(0.1);
  await slider(page, "α 抽象度・抽象能力", 0.8);
  expect(await number(page, "gap")).toBeGreaterThan(low + 1);
  await expect(
    page.getByRole("slider", { name: "ρ 臨場感生成能力", exact: true }),
  ).toHaveValue("0.35");
  await expect(
    page.getByRole("slider", { name: "σ 象徴文化生成能力", exact: true }),
  ).toHaveValue("0.35");
  expect(errors).toEqual([]);
  expect(await page.locator(".katex-error").count()).toBe(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: test.info().outputPath("lab.png"),
    fullPage: true,
  });
});

test("formula and diagrams select each other; state moves by keyboard", async ({
  page,
}) => {
  await page.locator('[data-token="symbolic"]').first().click();
  await expect(page.getByTestId("contribution-symbolic")).toHaveAttribute(
    "data-selected",
    "true",
  );
  await expect(page.getByTestId("symbol-layer")).toBeVisible();
  await page.getByTestId("contribution-cost").click();
  await expect(page.locator('[data-token="cost"]').first()).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByTestId("full-fitness-curve").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator('[data-token="fitness"]').first()).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  const point = page.getByTestId("state-point");
  await point.focus();
  const before = Number(
    await page
      .getByRole("slider", { name: "α 抽象度・抽象能力", exact: true })
      .inputValue(),
  );
  await page.keyboard.press("ArrowRight");
  expect(
    Number(
      await page
        .getByRole("slider", { name: "α 抽象度・抽象能力", exact: true })
        .inputValue(),
    ),
  ).toBeGreaterThan(before);
});

test("ascent plays and pauses; parameter changes reset the time series; reverse flow loses its guarantee", async ({
  page,
}) => {
  await page.getByRole("button", { name: "勾配流を観察", exact: true }).click();
  const start = await number(page, "full-fitness");
  await page.getByRole("button", { name: "再生", exact: true }).click();
  await expect
    .poll(() => number(page, "full-fitness"))
    .toBeGreaterThan(start + 0.03);
  await page.getByRole("button", { name: "一時停止", exact: true }).click();
  const time = await page.getByTestId("time").textContent();
  await page.waitForTimeout(180);
  await expect(page.getByTestId("time")).toHaveText(time!);
  await expect(page.getByTestId("evolution-trajectory")).toBeVisible();
  await slider(page, "mα", 1.5);
  await expect(page.getByTestId("time")).toHaveText("t = 0.00");
  await page.getByRole("button", { name: "反勾配を試す", exact: true }).click();
  await expect(
    page.getByText("GRADIENT-ASCENT ASSUMPTION LOST", { exact: true }),
  ).toBeVisible();
  expect(await number(page, "fitness-rate")).toBeLessThan(0);
  const high = await number(page, "full-fitness");
  await page.getByRole("button", { name: "再生", exact: true }).click();
  await expect
    .poll(() => number(page, "full-fitness"))
    .toBeLessThan(high - 0.03);
  await page.getByRole("button", { name: "一時停止", exact: true }).click();
});

test("weight and cost experiments expose failures and can be reset", async ({
  page,
}) => {
  const initialRegion = Number(
    await page
      .getByTestId("approximation-region")
      .getAttribute("data-alpha-max"),
  );
  await page.getByRole("button", { name: "近似を壊す", exact: true }).click();
  expect(
    Number(
      await page
        .getByTestId("approximation-region")
        .getAttribute("data-alpha-max"),
    ),
  ).toBeLessThan(initialRegion);
  await expect(page.getByTestId("approximation-status")).toHaveText(
    "APPROXIMATION FAILED IN THIS DEMO",
  );
  await page
    .getByRole("button", { name: "コストを上げる", exact: true })
    .click();
  for (let index = 0; index < 3; index++)
    await expect(page.getByTestId(`marginal-${index}`)).toHaveText(
      "NO GUARANTEED UPWARD SELECTION HERE",
    );
  await page
    .getByRole("button", { name: "すべて初期値に戻す ↺", exact: true })
    .click();
  expect(await number(page, "quality")).toBeGreaterThan(93);
});

test("proof steps, advanced view and comprehension questions work", async ({
  page,
}) => {
  await page.getByRole("button", { name: "証明", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "条件を確かめながら、一行ずつ。" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "次へ →", exact: true }).click();
  await expect(page.locator(".proof-content h3")).toHaveText("適応度を定義");
  await page.getByRole("button", { name: "▶ PROOF", exact: true }).click();
  await expect
    .poll(() => page.locator(".proof-content h3").textContent())
    .toBe("勾配流を置く");
  await page.getByRole("button", { name: "Ⅱ 証明を停止", exact: true }).click();
  expect(await number(page, "time")).toBeGreaterThan(0.1);
  await expect(page.getByTestId("evolution-trajectory")).toBeVisible();
  await page.getByRole("button", { name: "3D", exact: true }).click();
  await expect(page.getByTestId("landscape-3d")).toBeVisible();
  await expect(page.getByTestId("fitness-point-cloud")).toBeVisible();
  await page
    .getByRole("button", { name: "B. その領域では有用な近似になり得る" })
    .click();
  await expect(
    page.getByText(
      "その通りです。無視した項が十分小さい範囲で、近似が役立ちます。",
    ),
  ).toBeVisible();
  expect(await page.locator(".katex-error").count()).toBe(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: test.info().outputPath("proof.png"),
    fullPage: true,
  });
});

test("dragging a diagram point changes the shared state", async ({ page }) => {
  const point = page.getByTestId("curve-current-point");
  await point.scrollIntoViewIfNeeded();
  const box = await point.boundingBox();
  if (!box) throw new Error("Curve point has no bounds");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, {
    steps: 6,
  });
  await page.mouse.up();
  expect(
    Number(
      await page
        .getByRole("slider", { name: "α 抽象度・抽象能力", exact: true })
        .inputValue(),
    ),
  ).toBeGreaterThan(0.1);
  await expect(page.getByTestId("time")).toHaveText("t = 0.00");
});
