import { expect, test } from "./test";

test("the player and exported code include transcript, mobile controls and quality", async ({ page }) => {
  await page.goto("/playground?p=quality,transcript,gestures,caption-style");
  await expect(page.locator('[data-part="transcript-cue"]').first()).toBeVisible();
  await page.getByRole("checkbox", { name: /Swipe to seek/ }).check();
  await page.getByRole("button", { name: "View code" }).click();
  const code = page.locator("#playground-code pre");
  await expect(code).toContainText("renditions");
  await expect(code).toContainText("<Transcript player={player} searchable");
  await expect(code).toContainText("holdRate");
  await expect(code).toContainText("captionStyle()");
});

test("custom media is absent from shareable configuration and generated files", async ({ page }) => {
  await page.route("https://media.example.test/**", (route) => route.abort());
  await page.goto("/playground");
  await page.getByText("Try your own video").click();
  await page.getByLabel("Video URL").fill("https://media.example.test/example.m3u8?token=private");
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(page).toHaveURL(/s=hls/);
  await expect(page).not.toHaveURL(/private/);
  await page.getByRole("button", { name: "View code" }).click();
  await expect(page.locator("#playground-code pre")).toContainText("/stream.m3u8");
  await expect(page.locator("#playground-code pre")).not.toContainText("private");
});

test("caption settings change the preview and reset", async ({ page }) => {
  await page.goto("/playground?p=captions,caption-style");
  await page.locator('[data-part="menu-trigger"]').click();
  await page.getByRole("menuitem", { name: "Caption appearance" }).click();
  const editor = page.getByRole("group", { name: "Caption appearance" });
  const size = editor.getByRole("slider", { name: /Size/ });
  await size.press("ArrowRight");
  await expect(size).toHaveValue("105");
  await size.press("Tab");
  await expect(editor.getByRole("combobox")).toBeFocused();
  await expect(editor).toBeVisible();
  await editor.getByRole("checkbox").check();
  await expect(page.locator(".rv-root")).toHaveAttribute("data-caption-top", "");
  await editor.getByRole("button", { name: "Reset" }).click();
  await expect(editor.getByRole("checkbox")).not.toBeChecked();
  await expect(size).toHaveValue("100");
  await page.keyboard.press("Escape");
  await expect(editor).not.toBeVisible();
});

test("a local file stays in the browser", async ({ page }) => {
  await page.goto("/playground");
  await page.getByText("Try your own video").click();
  await page.locator('input[type="file"]').setInputFiles("public/media/sample-360.webm");
  await expect.poll(() => page.locator("video").first().evaluate((video) => (video as HTMLVideoElement).currentSrc)).toMatch(/^blob:/);
  await expect(page).not.toHaveURL(/blob|sample-360/);
  await page.getByRole("button", { name: "Use sample video" }).click();
  await expect.poll(() => page.locator("video").first().evaluate((video) => (video as HTMLVideoElement).currentSrc)).toContain("/media/sample-720.mp4");
});

test("minimal controls stay ordered in the preview, URL and project", async ({ page }) => {
  await page.goto("/playground?l=minimal");
  await page.getByRole("button", { name: "Move Time left" }).click();
  await expect(page).toHaveURL(/bar=PlayPause%2CTime%2CTimeline/);
  await page.reload();
  const group = page.locator('.rv-root [data-part="control-group"]').first();
  await expect(group.locator(':scope > [data-part]').nth(1)).toHaveAttribute("data-part", "time");
  await page.getByRole("button", { name: "View code" }).click();
  const file = await page.locator('input[name="project[files][src/Player.tsx]"]').inputValue();
  expect(file.indexOf("<Video.Time")).toBeLessThan(file.indexOf("<Video.Timeline"));
});

test("templates and diagnostics stay connected when changing player", async ({ page }) => {
  await page.goto("/playground?l=minimal&bar=Mute,Unknown");
  await expect(page.getByRole("checkbox", { name: "Play / Pause" })).toBeChecked();
  await page.getByText("Starter templates").click();
  await page.getByRole("button", { name: "Course", exact: true }).click();
  await expect(page.locator('[data-part="transcript-cue"]').first()).toBeVisible();
  await page.getByText("Playback diagnostics").click();
  await page.getByRole("button", { name: "setMuted(true)" }).click();
  await expect(page.getByRole("button", { name: "setMuted(false)" })).toBeVisible();
  await page.getByRole("button", { name: "Shorts", exact: true }).click();
  await expect(page).toHaveURL(/s=vertical/);
  await expect(page.getByRole("checkbox", { name: /Autoplay at/ })).toBeChecked();
  await page.getByRole("button", { name: "View code" }).click();
  await expect(page.locator("#playground-code pre")).toContainText("aspectRatio");
  await expect(page.locator("#playground-code pre")).toContainText("maxZoom: 3");
});

test("lesson search jumps to a cue, clears and keeps the active line", async ({ page }) => {
  let release = () => {};
  const hold = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/media/sample-720.mp4", async route => {
    await hold;
    await route.continue();
  });
  await page.goto("/examples/lesson", { waitUntil: "domcontentloaded" });
  const search = page.getByRole("searchbox", { name: "Search transcript" });
  const cues = page.locator('[data-part="transcript-cue"]');
  await expect(cues).toHaveCount(7);
  await search.fill("forest");
  await expect(cues).toHaveCount(1);
  await expect(page.locator(".rv-root")).toHaveAttribute("data-status", "loading");
  await search.press("Enter");
  release();
  await expect.poll(() => page.locator("video").evaluate((video: HTMLVideoElement) => video.currentTime)).toBeCloseTo(16, 0);
  await search.press("Escape");
  await expect(cues).toHaveCount(7);
  await expect(page.locator('[data-part="transcript-cue"][aria-current="true"]')).toHaveText(/forest/);
});

test("touch preview commits a swipe only on release and cancels hold speed", async ({ page }) => {
  await page.goto("/playground?p=gestures,fit&touch=1");
  const video = page.locator("video").first();
  const root = page.locator(".rv-root");
  await expect(root).toHaveAttribute("data-status", "ready");
  const touch = { pointerType: "touch", button: 0, clientX: 40, clientY: 80 };
  await video.dispatchEvent("pointerdown", touch);
  await video.dispatchEvent("pointermove", { ...touch, clientX: 190 });
  await expect(root).toHaveAttribute("data-gesture", /\+\d+s/);
  expect(await video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBe(0);
  await video.dispatchEvent("pointerup", { ...touch, clientX: 190 });
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBeGreaterThan(0);
  await video.evaluate(async (element: HTMLVideoElement) => {
    element.muted = true;
    element.playbackRate = 1.5;
    await element.play();
  });
  await video.dispatchEvent("pointerdown", touch);
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.playbackRate)).toBe(2);
  await video.dispatchEvent("pointercancel", touch);
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.playbackRate)).toBe(1.5);
});

test("screen lock leaves an accessible escape route", async ({ page }) => {
  await page.goto("/playground?p=screen-lock");
  const root = page.locator(".rv-root");
  await expect(root).toHaveAttribute("data-status", "ready");
  await root.locator('[data-part="menu-trigger"]').click();
  await page.getByRole("menuitem", { name: "Lock screen" }).click();
  await expect(root).toHaveAttribute("data-screen-locked", "");
  await page.getByRole("button", { name: "Unlock screen" }).click();
  await expect(root).not.toHaveAttribute("data-screen-locked");
  await expect(root.locator('[data-part="controls"]')).toBeVisible();
});
