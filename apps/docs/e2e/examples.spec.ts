import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "./test";

// Registry import stays out of the browser bundle; only the slugs matter here.
const SLUGS = [
  "basic",
  "bookmarks",
  "annotations",
  "screen-lock",
  "theater",
  "embeds",
  "compat",
  "audio",
  "lesson",
  "player",
  "fallback",
  "failed-source",
  "failed-player",
  "source-change",
  "features",
  "hls",
  "hls-engine",
  "dash",
  "dash-captions",
  "engine-unused",
  "live",
  "live-dvr",
  "hls-tracks",
  "compose-ready",
  "compose-parts",
  "compose-headless",
  "speed",
  "quality",
  "captions",
  "chapters",
  "thumbnails",
  "idle",
  "gestures",
  "hotkeys",
  "fullscreen",
  "pip",
  "recovery",
  "autoplay",
  "persistence",
  "media-session",
  "analytics",
  "google-analytics",
  "errors",
  "i18n",
  "airplay",
  "chromecast",
  "custom-plugin",
  "playlist",
  "ads",
  "ads-wrapper",
  "ads-empty",
  "drm",
  "drm-missing",
  "episodes",
  "skip",
  "info",
  "player-title",
  "vertical",
  "themes",
  "ambient",
  "mini-player",
  "screenshot",
  "loop",
  "shortcuts",
  "stats",
  "share",
  "fit",
  "transcript",
];

for (const slug of SLUGS) {
  test.describe(`example: ${slug}`, () => {
    test("renders without console or hydration errors", async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });

      await page.goto(`/examples/${slug}`);
      await expect(page.locator('[data-part="root"]')).toBeVisible();
      expect(errors).toEqual([]);
    });

    test("has no detectable accessibility violations", async ({ page }) => {
      await page.goto(`/examples/${slug}`);
      await expect(page.locator('[data-part="root"]')).toBeVisible();
      // Legacy mode runs in this page. The default also opens a blank one to report
      // from, and that's what occasionally hangs when many pages are busy at once.
      const { violations } = await new AxeBuilder({ page })
        .setLegacyMode(true)
        .include('[data-part="root"]')
        .analyze();
      expect(violations.map(({ id }) => id)).toEqual([]);
    });
  });
}

test("the Bookmarks guide lets a reader save and revisit a moment", async ({ page }) => {
  await page.goto("/docs/v4/plugins/bookmarks");
  const demo = page.locator("#demo-bookmarks");
  await demo.scrollIntoViewIfNeeded();
  await expect(demo.locator(".rv-root")).toHaveAttribute("data-status", "ready");
  const video = demo.locator("video");
  await video.evaluate((v: HTMLVideoElement) => {
    v.currentTime = 6;
  });
  const open = async () => {
    await demo.hover();
    await demo.locator('[data-part="menu-trigger"]').click();
    await demo.getByRole("menuitem", { name: /^Bookmarks/ }).click();
  };
  await open();
  await demo.getByText("Save current time", { exact: true }).click();
  await video.evaluate((v: HTMLVideoElement) => {
    v.currentTime = 12;
  });
  await open();
  await demo.getByRole("menuitem", { name: "0:06", exact: true }).click();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeCloseTo(6);
});

test("the Theater guide expands beyond the card and returns on Escape", async ({ page }) => {
  await page.goto("/docs/v4/plugins/theater");
  const demo = page.locator("#demo-theater");
  const player = demo.locator(".rv-root");
  await player.hover();
  await demo.locator('[data-part="menu-trigger"]').click();
  await demo.getByRole("menuitemcheckbox", { name: "Theater mode" }).click();
  await expect(player).toHaveAttribute("data-theater", "");
  await expect
    .poll(() =>
      player.evaluate((element) => {
        const rect = element.getBoundingClientRect();
        return (
          rect.top >= 0 &&
          rect.bottom <= innerHeight + 1 &&
          Math.abs(rect.left) < 1 &&
          Math.abs(rect.right - innerWidth) < 1 &&
          getComputedStyle(element.closest("figure")!).overflow === "visible"
        );
      })
    )
    .toBe(true);
  await page.keyboard.press("Escape");
  await expect(player).not.toHaveAttribute("data-theater");
});

test("the embed guide validates URLs before contacting a provider", async ({ page }) => {
  const requests: string[] = [];
  await page.route(/https:\/\/.*(youtube|vimeo)\.com\//, async (route) => {
    requests.push(route.request().url());
    await route.abort();
  });
  await page.goto("/docs/v4/plugins/embeds");
  const demo = page.locator("#demo-embeds");
  const input = demo.getByRole("textbox");
  await input.fill("https://example.org/video");
  await demo.getByRole("button", { name: "Load video" }).click();
  await expect(demo.getByRole("alert")).toContainText("public HTTPS");
  expect(requests).toEqual([]);
  await input.fill("https://vimeo.com/1234");
  await demo.getByRole("button", { name: "Load video" }).click();
  await expect.poll(() => requests).toContain("https://player.vimeo.com/api/player.js");
  await demo.getByRole("button", { name: "Local sample" }).click();
  await expect(demo.locator(".rv-root")).toHaveAttribute("data-status", "ready");
});

test("a timed annotation clears the seek controls in a small docs card", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("/docs/v4/plugins/annotations");
  const demo = page.locator("#demo-annotations");
  await demo.scrollIntoViewIfNeeded();
  await expect(demo.locator(".rv-root")).toHaveAttribute("data-status", "ready");
  await demo.locator("video").evaluate(async (v: HTMLVideoElement) => {
    v.muted = true;
    await v.play();
    v.pause();
    v.currentTime = 4;
  });
  await demo.hover();
  const note = demo.locator('[data-part="annotation"]');
  await expect(note).toHaveText("Chapter one");
  const box = (await note.boundingBox())!;
  const transport = (await demo.locator('[data-part="transport"]').boundingBox())!;
  expect(box.y + box.height).toBeLessThan(transport.y);
});
