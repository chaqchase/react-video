import { expect, test, type Page } from "./test";

const part = (page: Page, name: string) =>
  page.locator(`.rv-root [data-part="${name}"]`);

async function start(page: Page, path: string) {
  await page.goto(path);
  await expect(page.locator(".rv-root")).toHaveAttribute(
    "data-status",
    "ready",
  );
  await page
    .locator(".rv-root video")
    .first()
    .evaluate(async (node: HTMLVideoElement) => {
      node.muted = true;
      await node.play();
    });
  await expect(page.locator(".rv-root")).toHaveAttribute("data-started", "");
  await page.locator(".rv-root").hover();
}

for (const change of ["layout", "plugin"]) {
  test(`keeps sound and speed across a ${change} change`, async ({ page }) => {
    await start(page, "/playground");
    const video = page.locator(".rv-root video").first();
    await video.evaluate((node: HTMLVideoElement) => {
      node.volume = 0.35;
      node.playbackRate = 1.5;
    });
    await part(page, "menu-trigger").click();
    await page.keyboard.press("Escape");
    const old = await video.elementHandle();
    if (change === "layout")
      await page.getByRole("radio", { name: "Minimal" }).click();
    else await page.getByRole("switch", { name: "Loop", exact: true }).click();
    await expect
      .poll(() => old!.evaluate((node) => node.isConnected))
      .toBe(false);
    await expect
      .poll(() =>
        video.evaluate((node: HTMLVideoElement) => [
          node.paused,
          node.muted,
          Math.round(node.volume * 100),
          node.playbackRate,
        ]),
      )
      .toEqual([false, true, 35, 1.5]);
  });
}

test("a narrow reordered bar gives Play and seeking separate targets", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await start(page, "/playground?l=minimal&bar=Mute,Time,Timeline,PlayPause");
  await page
    .locator("video")
    .first()
    .evaluate((node: HTMLVideoElement) => node.pause());
  const play = part(page, "play-pause");
  for (const width of [320, 375, 390]) {
    await page.setViewportSize({ width, height: 568 });
    await expect
      .poll(async () => (await part(page, "timeline").boundingBox())?.width)
      .toBeGreaterThanOrEqual(72);
    await expect(play).toBeInViewport({ ratio: 0.999 });
    await play.click();
    await expect(page.locator(".rv-root")).toHaveAttribute("data-playing", "");
    await play.click();
    await expect(page.locator(".rv-root")).not.toHaveAttribute(
      "data-playing",
      "",
    );
  }
});

test("theater uses the entire studio and exits through Settings", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/playground?p=theater,speed,quality,captions,fullscreen");
  const settings = part(page, "menu-trigger");
  const toggle = page.getByRole("menuitemcheckbox", { name: "Theater mode" });
  await settings.click();
  await toggle.click();
  await expect(page.locator(".rv-root")).toHaveAttribute("data-theater", "");
  await expect(settings).toBeInViewport({ ratio: 0.999 });
  await expect(page.locator(".rv-root")).toBeInViewport({ ratio: 0.99 });
  await settings.click();
  await toggle.click();
  await expect(page.locator(".studio-options")).toBeVisible();
});

test("landscape keeps code and the selected frame in view together", async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  for (const ratio of ["16/9", "9/16"]) {
    await page.goto("/playground?a=" + ratio);
    await page.getByRole("button", { name: "View code" }).click();
    await expect(page.locator("#generated-files")).toBeInViewport({
      ratio: 0.99,
    });
    await expect(page.locator(".rv-root")).toBeInViewport({ ratio: 0.99 });
    await expect
      .poll(() =>
        page.locator(".rv-root").evaluate((el) => {
          const rect = el.getBoundingClientRect();
          return rect.width / rect.height;
        }),
      )
      .toBeCloseTo(ratio === "16/9" ? 16 / 9 : 9 / 16, 2);
    expect(
      await page.evaluate(() => document.documentElement.scrollHeight),
    ).toBeLessThanOrEqual(390);
  }
});

test("unlock and caption editing return keyboard focus to Settings", async ({
  page,
}) => {
  await start(page, "/playground?p=screen-lock,speed,captions,caption-style");
  const settings = part(page, "menu-trigger");
  await settings.click();
  await page.getByRole("menuitem", { name: "Lock screen" }).press("Enter");
  await expect(
    page.getByRole("button", { name: "Unlock screen" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(settings).toBeFocused();
  await settings.press("Enter");
  await page
    .getByRole("menuitem", { name: "Caption appearance" })
    .press("Enter");
  await expect(page.getByRole("slider", { name: /Size/ })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menuitem", { name: "Caption appearance" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(settings).toBeFocused();
});

test("changing a theme preserves a private file, including vertical themes", async ({
  page,
}) => {
  await page.goto("/playground");
  await page.getByText("Try your own video").click();
  await page
    .locator('input[type="file"]')
    .setInputFiles("public/media/sample-360.webm");
  const src = () =>
    page
      .locator("video")
      .first()
      .evaluate((el: HTMLVideoElement) => el.currentSrc);
  await expect.poll(src).toMatch(/^blob:/);
  const original = await src();
  for (const name of ["Netflix", "TikTok"]) {
    await page.getByRole("combobox", { name: "Player theme" }).click();
    await page.getByRole("option", { name, exact: true }).click();
    await expect.poll(src).toBe(original);
  }
});

test("speed grid is opt-in and survives shared links and code export", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/playground?p=speed");
  const toggle = page.getByRole("checkbox", { name: "Speed grid on small screens" });
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await expect(page).toHaveURL(/speedGrid=1/);
  await page.reload();
  await expect(toggle).toBeChecked();
  await part(page, "menu-trigger").click();
  await page.locator('[data-menu="speed"]').click();
  const rates = page.getByRole("menuitemradio");
  await expect(rates).toHaveCount(6);
  await expect.poll(() => rates.evaluateAll((items) =>
    new Set(items.map((item) => item.getBoundingClientRect().top)).size
  )).toBe(2);
  await rates.last().click();
  await expect(page.locator('[data-menu="speed"]')).toContainText("2×");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "View code" }).click();
  await expect(page.locator("#playground-code pre")).toContainText('speed({ layout: "grid" })');
});

test("playlist replaces source selection and includes navigation in Minimal exports", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page, "/playground?s=dvr&l=minimal&p=episodes,speed");
  await expect(page.getByRole("radiogroup", { name: "Source" })).toHaveCount(0);
  await expect(
    page.getByText(/Playlist controls the video source/),
  ).toBeVisible();
  await part(page, "playlist-next").click();
  await expect
    .poll(() =>
      page
        .locator("video")
        .first()
        .evaluate((v: HTMLVideoElement) => v.currentSrc),
    )
    .toContain("/episodes/2.mp4");
  await part(page, "playlist-previous").click();
  await page.getByRole("button", { name: "View code" }).click();
  const code = page.locator("#playground-code pre");
  await expect(code).toContainText("transport-start");
  await expect(code).toContainText("transport-end");
  await expect(code).not.toContainText("react-video-kit/hls");
});

test("transcript is excluded from frame size and caption settings stay inside it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(
    "/playground?p=transcript,speed,caption-style,captions,fullscreen",
  );
  await expect(part(page, "menu-trigger")).toBeVisible();
  await expect(
    page.locator('[data-part="transcript-cue"]').first(),
  ).toBeVisible();
  await expect
    .poll(async () => {
      const box = (await page.locator(".rv-root").boundingBox())!;
      return (
        (await page
          .locator(".studio-canvas .tabular-nums")
          .last()
          .textContent()) ===
        Math.round(box.width) + " × " + Math.round(box.height)
      );
    })
    .toBe(true);
  await part(page, "menu-trigger").click();
  await page.getByRole("menuitem", { name: "Caption appearance" }).click();
  const editor = part(page, "menu-content").getByRole("group", { name: "Caption appearance" });
  await expect(editor).toBeInViewport({ ratio: 0.99 });
  await editor.getByRole("button", { name: "Reset" }).click();
  await editor.getByRole("button", { name: /Back/ }).click();
  await expect(page.getByRole("menuitem", { name: "Caption appearance" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(part(page, "menu-trigger")).toBeFocused();
});

for (const name of ["episodes", "playlist"]) {
  test(`${name} navigation clears Settings on narrow screens`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await start(page, "/examples/" + name);
    const next = (await part(page, "playlist-next").boundingBox())!;
    const settings = (await part(page, "menu-trigger").boundingBox())!;
    const frame = (await page.locator(".rv-root").boundingBox())!;
    expect(next.x + next.width).toBeLessThanOrEqual(frame.x + frame.width);
    expect(next.x + next.width).toBeLessThanOrEqual(settings.x);
    await part(page, "playlist-next").click();
  });
}

test("portrait frame offers an explicit sample switch", async ({ page }) => {
  await page.goto("/playground?a=9/16");
  await expect(
    page.getByRole("radiogroup", { name: "Frame aspect" }),
  ).toBeVisible();
  await expect(page.getByRole("radio", { name: "MP4" })).toBeChecked();
  await page.getByRole("button", { name: "Use vertical sample" }).click();
  await expect(page.getByRole("radio", { name: "Vertical" })).toBeChecked();
});

test("small controls and dense theme layouts keep their center hit targets", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const dense = "playlist,episodes,info,captions,speed,pip,fullscreen,share";
  for (const query of [
    "c=28",
    "c=28&t=netflix&l=minimal",
    "c=28&t=spotify&l=minimal",
    "c=48&t=prime&p=" + dense,
    "c=48&t=tiktok&p=" + dense,
    "c=48&t=instagram&l=minimal&p=" + dense,
    "c=48&l=minimal&bar=PlayPause,Time,Mute,Timeline&p=" + dense,
  ]) {
    await page.setViewportSize({
      width: query.includes("t=") ? 390 : 320,
      height: 844,
    });
    await start(page, "/playground?" + query);
    await page
      .locator("video")
      .first()
      .evaluate((video: HTMLVideoElement) => video.pause());
    await page.locator(".rv-root").hover();
    await expect
      .poll(
        () =>
          page.locator(".rv-root").evaluate((root) => {
            const frame = root.getBoundingClientRect();
            return Array.from(
              root.querySelectorAll<HTMLElement>(
                '[data-part="controls"] button',
              ),
            ).flatMap((button) => {
              const box = button.getBoundingClientRect();
              if (
                !box.width ||
                !button.checkVisibility({
                  visibilityProperty: true,
                  opacityProperty: true,
                })
              )
                return [];
              const hit = document.elementFromPoint(
                box.left + box.width / 2,
                box.top + box.height / 2,
              );
              const inside =
                box.left >= frame.left - 1 &&
                box.top >= frame.top - 1 &&
                box.right <= frame.right + 1 &&
                box.bottom <= frame.bottom + 1;
              return inside && button.contains(hit)
                ? []
                : [button.dataset.part];
            });
          }),
        { message: query },
      )
      .toEqual([]);
    if (query.includes("bar=")) {
      const previous = (await part(page, "playlist-previous").boundingBox())!;
      const next = (await part(page, "playlist-next").boundingBox())!;
      expect(Math.abs(previous.y - next.y)).toBeLessThan(1);
    }
  }
});

test("a portrait frame anchors the cue to the visible picture as Settings changes", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await start(page, "/playground?a=9/16");
  const frame = page.locator(".rv-root");
  await frame.locator("video").evaluate((v: HTMLVideoElement) => v.pause());
  await part(page, "captions-toggle").click();
  const cue = part(page, "caption-line").first();
  await expect(cue).toBeVisible();
  const check = async (menuOpen: boolean) => {
    await expect.poll(() => cue.evaluate((line, open) => {
      const root = line.closest(".rv-root")!;
      const video = root.querySelector("video")!;
      const box = root.getBoundingClientRect();
      const pictureHeight = box.width * video.videoHeight / video.videoWidth;
      const bottom = box.y + (box.height + pictureHeight) / 2;
      const rect = line.getBoundingClientRect();
      const menu = root.querySelector('[data-part="menu-content"]')?.getBoundingClientRect();
      return rect.top >= bottom - pictureHeight && rect.bottom <= bottom && bottom - rect.bottom <= 10 &&
        (!open || (menu && menu.top >= bottom && menu.bottom <= box.bottom));
    }, menuOpen)).toBe(true);
  };
  await check(false);
  const before = (await cue.boundingBox())!;
  await part(page, "menu-trigger").click();
  await check(true);
  await frame.locator('[data-menu="captions"]').click();
  await expect(frame.getByRole("menuitemradio", { name: "English" })).toBeVisible();
  await check(true);
  expect((await cue.boundingBox())!.y).toBeCloseTo(before.y, 0);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 844 });
  await check(false);
  await part(page, "menu-trigger").click();
  await check(true);
});

test("narrow players keep Play prominent and icons padded at small, default and large sizes", async ({ page }) => {
  for (const [width, height, query] of [
    [1440, 900, "s=vertical&touch=1&feed=1"],
    [390, 844, "s=vertical&c=28"],
    [320, 568, "c=48&p=playlist,captions,speed,quality,fullscreen,fit,pip"],
  ] as const) {
    await page.setViewportSize({ width, height });
    await start(page, "/playground?" + query);
    await page.locator(".rv-root video").first().evaluate((v: HTMLVideoElement) => v.pause());
    await page.mouse.move(1, 1);
    const transport = part(page, "transport");
    await expect(transport.locator('[data-part="seek-button"]')).toHaveCount(2);
    await expect.poll(() => transport.evaluate((row) => {
      const play = row.querySelector('[data-part="play-pause"]')!;
      const primary = play.getBoundingClientRect();
      return Array.from(row.querySelectorAll('[data-control]')).every((button) => {
        const rect = button.getBoundingClientRect();
        if (!rect.width) return true;
        const icon = button.querySelector('svg:not([data-show]), svg[data-show="paused"]')!.getBoundingClientRect();
        const limit = button === play ? 0.47 : 0.67;
        return (button === play || primary.width >= rect.width * 1.25) &&
          Math.max(icon.width, icon.height) <= rect.width * limit &&
          Math.abs(rect.width - rect.height) < 1;
      });
    }), { message: query }).toBe(true);
    if (query.includes("playlist")) {
      const next = (await part(page, "playlist-next").boundingBox())!;
      const cc = (await part(page, "captions-toggle").boundingBox())!;
      expect(next.y + next.height).toBeLessThan(cc.y);
    }
  }
});

test("Prime keeps both playlist buttons inside the smallest preview", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await start(page, "/playground?t=prime&c=48&p=playlist,captions,speed");
  const frame = (await page.locator(".rv-root").boundingBox())!;
  const previous = (await part(page, "playlist-previous").boundingBox())!;
  const next = (await part(page, "playlist-next").boundingBox())!;
  expect(previous.x).toBeGreaterThanOrEqual(frame.x);
  expect(next.x + next.width).toBeLessThanOrEqual(frame.x + frame.width);
});

for (const theme of ["instagram", "tiktok"]) {
  test(`${theme} Minimal opens Settings inside the portrait frame`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await start(page, `/playground?t=${theme}&l=minimal&a=9/16`);
    const trigger = part(page, "menu-trigger");
    await trigger.click();
    const menu = part(page, "menu-content");
    await expect(menu).toBeVisible();
    await expect.poll(() => menu.evaluate((element) => {
      const frame = element.closest(".rv-root")!.getBoundingClientRect();
      const rect = element.getBoundingClientRect();
      return rect.left >= frame.left && rect.right <= frame.right &&
        rect.top >= frame.top && rect.bottom <= frame.bottom;
    })).toBe(true);
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  });
}

for (const theme of ["prime", "netflix"]) {
  test(`${theme} Minimal keeps the track above the bottom buttons`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const options = theme === "prime" ? "c=48&a=16/9" : "c=28&a=4/3";
    await start(page, `/playground?t=${theme}&s=hls&l=minimal&${options}`);
    const frame = (await page.locator(".rv-root").boundingBox())!;
    const play = (await part(page, "play-pause").boundingBox())!;
    const track = (await part(page, "timeline-track").boundingBox())!;
    const menu = (await part(page, "menu-trigger").boundingBox())!;
    expect(track.y + track.height).toBeLessThan(play.y);
    expect(play.y).toBeGreaterThan(frame.y + frame.height / 2);
    expect(play.x).toBeLessThan(frame.x + frame.width / 3);
    expect(menu.x).toBeGreaterThan(frame.x + frame.width / 2);
  });
}

test("the live indicator leaves room for the Instagram menu", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page, "/playground?t=instagram&s=dvr&l=complete&a=9/16&w=tablet&c=48");
  await part(page, "menu-trigger").click();
  const menu = part(page, "menu-content");
  await expect(menu).toBeVisible();
  await expect(menu).toBeInViewport({ ratio: 0.99 });
});

test("settings switches line up at the trailing edge in both directions", async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/playground?p=theater,ambient,stats");
    await part(page, "menu-trigger").click();
    const switches = page.getByRole("menuitemcheckbox");
    await expect(switches).toHaveCount(3);
    for (const dir of ["ltr", "rtl"]) {
      await page.locator(".rv-root").evaluate((root, direction) => {
        root.setAttribute("dir", direction);
      }, dir);
      await expect.poll(() => switches.evaluateAll((rows) => rows.every((row) => {
        const label = row.querySelector('[data-part="menu-item-label"]');
        if (!label) return false;
        const style = getComputedStyle(row);
        const toggle = getComputedStyle(row, "::after");
        const item = row.getBoundingClientRect();
        const text = label.getBoundingClientRect();
        const space = style.direction === "rtl" ? text.left - item.left : item.right - text.right;
        const expected = parseFloat(style.paddingInlineEnd) + parseFloat(style.columnGap) + parseFloat(toggle.width);
        return Math.abs(space - expected) < 1 && row.scrollWidth <= row.clientWidth;
      }))).toBe(true);
    }
  }
});

for (const width of [320, 390, 1440]) {
  test(`lesson captions stay in place throughout Settings at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/docs/v4/plugins/caption-style");
    const player = page.locator("#demo-lesson .rv-root");
    await player.scrollIntoViewIfNeeded();
    await expect(player).toHaveAttribute("data-status", "ready");
    await player.locator("video").first().evaluate(async (video: HTMLVideoElement) => {
      video.muted = true;
      await video.play();
      video.pause();
      video.currentTime = 21;
    });
    const toggle = player.locator('[data-part="captions-toggle"]');
    if ((await toggle.getAttribute("aria-pressed")) !== "true") await toggle.click();
    const line = player.locator('[data-part="captions"] [data-part="caption-line"]').first();
    await expect(line).toContainText("coastline");
    const before = (await line.boundingBox())!;
    for (const item of [player.locator('[data-part="menu-trigger"]'), player.getByRole("menuitem", { name: "Caption appearance" })]) {
      await item.click();
      const menu = player.locator('[data-part="menu-content"]');
      await expect.poll(async () => {
        const box = (await menu.boundingBox())!;
        return box.height >= 44 && box.y >= (await player.boundingBox())!.y && box.y + box.height < before.y;
      }).toBe(true);
      expect(await line.boundingBox()).toEqual(before);
    }
    const editor = player.getByRole("group", { name: "Caption appearance" });
    await expect(editor.getByRole("slider", { name: /Size/ })).toBeFocused();
    await editor.getByRole("button", { name: "Reset" }).click();
    if (width === 320) {
      // Clicking a scrolled option can also scroll the docs page. Compare inside the frame.
      const cueOffset = async () => (await line.boundingBox())!.y - (await player.boundingBox())!.y;
      const offset = await cueOffset();
      await page.keyboard.press("Escape");
      const speed = player.locator('[data-menu="speed"]');
      await speed.click();
      const fastest = player.getByRole("menuitemradio", { name: "2×", exact: true });
      await fastest.click();
      await speed.click();
      await expect(fastest).toBeInViewport({ ratio: 0.99 });
      await expect(fastest).toBeFocused();
      expect(await cueOffset()).toBeCloseTo(offset, 0);
    }
  });
}

test("square preview leaves the ambient glow unclipped and the gesture switch keyboard accessible", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 986 });
  await page.goto("/playground?p=ambient,captions,gestures,speed&a=1/1");
  await expect(page.locator(".studio-bounds")).toHaveCSS("overflow", "visible");
  await expect(page.locator(".rv-root")).toHaveAttribute("data-ambient", "");
  const toggle = page.getByRole("checkbox", { name: /Swipe to seek/ });
  await expect(toggle).toHaveCSS("appearance", "none");
  await toggle.press("Space");
  await expect(toggle).toBeChecked();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1440);
});

for (const [theme, layout, partName] of [
  ["udemy", "complete", "play-overlay"],
  ["netflix", "minimal", "timeline"],
] as const) {
  test(`${theme} keeps ${partName} from showing through a compact settings sheet`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/playground?t=${theme}&l=${layout}`);
    const control = part(page, partName);
    await expect(control).toBeVisible();
    await part(page, "menu-trigger").click();
    await expect(part(page, "menu-content")).toBeVisible();
    await expect(control).toBeHidden();
    await page.keyboard.press("Escape");
    await expect(control).toBeVisible();
  });
}
