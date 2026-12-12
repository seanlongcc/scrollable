import { expect, test, type Page } from "@playwright/test";

async function addPlayingVideo(page: Page) {
  // Create a real, local clip without an external media fixture.
  const bytes = await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d")!;
    const stream = canvas.captureStream(10);
    const recorder = new MediaRecorder(stream, { mimeType: "video/webm" });
    const recorded = new Promise<Blob>((resolve) => {
      recorder.ondataavailable = (event) => resolve(event.data);
    });
    recorder.start();
    for (let i = 0; i < 4; i++) {
      context.fillRect(i * 10, 0, 10, 10);
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    recorder.stop();
    stream.getTracks().forEach((track) => track.stop());
    return Array.from(new Uint8Array(await (await recorded).arrayBuffer()));
  });
  await page.getByRole("button", { name: "Add source", exact: true }).click();
  await page.getByRole("button", { name: "Local" }).click();
  await page.getByLabel("Image/video files").setInputFiles({
    name: "clip.webm",
    mimeType: "video/webm",
    buffer: Buffer.from(bytes),
  });
  const video = page.locator("video");
  await expect(video).toHaveJSProperty("paused", false);
  return video;
}

test("a video tap selects its source and leaves playback controls usable", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  const video = await addPlayingVideo(page);
  const select = page.locator("[data-source-action-rail] button[aria-pressed]");
  await select.click();
  await expect(video).toHaveJSProperty("controls", false);
  const pane = page.locator("article");
  if (isMobile) await pane.tap();
  else await pane.click();
  await expect(select).toHaveAttribute("aria-pressed", "true");
  await expect(video).toHaveJSProperty("controls", true);
  await expect(video).toHaveJSProperty("paused", false);
  await expect(select).toBeInViewport({ ratio: 1 });
  if (isMobile) {
    await page.getByRole("button", { name: "More source actions" }).tap();
    await expect(page.getByTestId("mobile-source-actions-menu")).toBeInViewport(
      { ratio: 1 },
    );
  } else {
    await video.click();
    await expect(video).toHaveJSProperty("paused", true);
    await expect(select).toHaveAttribute("aria-pressed", "true");
  }
});

test("free layout stops dragging after release over an embedded frame", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Free-layout editing is desktop only");
  await page.goto("/");
  await page.getByRole("button", { name: "Free layout mode" }).click();
  await addPlayingVideo(page);
  const cell = page.locator('[data-testid^="free-cell-"]');
  const handle = cell.getByRole("button", { name: /^Move / });
  const rail = cell.locator("[data-source-action-rail]");
  const controls = (await rail.boundingBox())!;
  const video = (await cell.locator("video").boundingBox())!;
  expect(controls.y + controls.height).toBeLessThan(
    video.y + video.height - 48,
  );
  await handle.hover();
  const start = (await handle.boundingBox())!;
  const before = await cell.evaluate((element) => element.style.gridColumn);
  await page.mouse.down();
  // An embedded player would receive the move and release without pointer capture.
  await page.evaluate(() => {
    const frame = document.createElement("iframe");
    frame.id = "drop-target";
    frame.style.cssText =
      "position:fixed;inset:0;width:100%;height:100%;z-index:9999";
    document.body.append(frame);
  });
  await page.mouse.move(start.x + 150, start.y + 75);
  await page.mouse.up();
  await page.locator("#drop-target").evaluate((frame) => frame.remove());
  await expect
    .poll(() => cell.evaluate((element) => element.style.gridColumn))
    .not.toBe(before);
  const dropped = await cell.evaluate((element) => element.style.gridColumn);
  await page.mouse.move(start.x + 280, start.y + 180);
  await expect(cell).toHaveCSS("grid-column", dropped);
});
