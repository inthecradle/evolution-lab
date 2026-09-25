import { expect, test } from "@playwright/test";

test("mobile landscape and playback controls fit together while the point moves", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Mobile layout check");
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 320, height: 568 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("./");
    const panel = page.locator(".landscape-panel");
    await panel.evaluate((element) =>
      element.scrollIntoView({ block: "start" }),
    );
    const chart = panel.locator("svg.ev-chart");
    const play = panel.getByRole("button", { name: "再生", exact: true });
    await expect(chart).toBeInViewport({ ratio: 1 });
    await expect(play).toBeInViewport({ ratio: 1 });
    const point = page.getByTestId("state-point");
    const before = await point.getAttribute("cx");
    await play.tap();
    await expect.poll(() => point.getAttribute("cx")).not.toBe(before);
    await expect(chart).toBeInViewport({ ratio: 1 });
    const pause = panel.getByRole("button", { name: "一時停止", exact: true });
    await expect(pause).toBeInViewport({ ratio: 1 });
    await pause.tap();
    await panel.getByRole("button", { name: "↺ 軌跡をリセット" }).tap();
    await expect(page.getByTestId("time")).toHaveText("t = 0.00");
    await panel.getByRole("button", { name: "3D", exact: true }).tap();
    await expect(page.getByTestId("landscape-3d")).toBeInViewport({ ratio: 1 });
    await expect(play).toBeInViewport({ ratio: 1 });
    await page.screenshot({
      path: test.info().outputPath(`landscape-${viewport.width}.png`),
    });
  }
});
