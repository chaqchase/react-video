"use client";

import type { playlist } from "../playlist/index";
import { forwardRef } from "react";
import { definePlugin } from "../../core/plugin";
import { createNotice } from "../../lib/notice";
import { useCommands, useLabel, useVideoState } from "../../react/hooks";
import { Button, type ButtonProps } from "../../react/primitives/button";

export interface ShareOptions {
  /** The query parameter that holds the time. */
  param?: string;
  /** Playlist item query parameter. Defaults to item. */
  itemParam?: string;
  /** Query parameter for a clip's stopping time. */
  endParam?: string;
  /** The page to link to, instead of the current one. */
  url?: string;
}

/** Reads `90`, `1:30`, or `1m30s` as seconds, or null when it's none of those. */
export function parseShareTime(value: string): number | null {
  if (/^\d+(\.\d+)?$/.test(value)) return Number(value);
  if (/^\d+(:\d{1,2}){1,2}$/.test(value)) {
    return value.split(":").reduce((total, part) => total * 60 + Number(part), 0);
  }
  const units = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(value);
  if (!units || !value) return null;
  return Number(units[1] ?? 0) * 3600 + Number(units[2] ?? 0) * 60 + Number(units[3] ?? 0);
}

/** Links to a moment in the video: it opens links at their time, and makes new ones. */
export const share = definePlugin("share", (options: ShareOptions = {}) => {
  const { param = "t", itemParam = "item", endParam = "clipEnd", url } = options;
  let stopNotice = () => {};
  return {
    after: ["persistence", "playlist"],
    state: () => ({
      /** The message on show, or null. */
      notice: null as "copied" | "failed" | null,
      /** True until that message starts to fade. */
      noticeVisible: false,
    }),
    commands(context) {
      const notice = createNotice<"copied" | "failed">((state) => context.set(state));
      stopNotice = notice.stop;
      const link = (time = context.clock.time(), end?: number) => {
        const target = new URL(url ?? window.location.href, window.location.href);
        const queue = context.find<typeof playlist>("playlist")?.state();
        if (queue && queue.items[queue.index]) {
          target.searchParams.set(itemParam, queue.items[queue.index]?.id ?? String(queue.index));
        }
        const whole = Math.floor(time);
        target.searchParams.delete(endParam);
        if (end !== undefined && Number.isFinite(end) && time >= 0 && end > time && !context.media().live) {
          target.searchParams.set(param, String(time));
          target.searchParams.set(endParam, String(end));
          return target.href;
        }
        // A live stream has no fixed moments, and the start needs no time at all.
        if (whole > 0 && !context.media().live) target.searchParams.set(param, String(whole));
        else target.searchParams.delete(param);
        return target.href;
      };
      return {
        /** The link to a moment, by default the current one. */
        link,
        /** Opens the system's share sheet on touch devices, and otherwise copies the link. */
        async share(): Promise<"shared" | "copied" | "failed"> {
          const href = link();
          if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
            try {
              await navigator.share({ url: href });
              return "shared";
            } catch (error) {
              // Dismissing the sheet isn't a failure, so it leaves nothing to report.
              if ((error as Error).name === "AbortError") return "shared";
            }
          }
          try {
            await navigator.clipboard.writeText(href);
            notice.show("copied");
            return "copied";
          } catch {
            notice.show("failed");
            return "failed";
          }
        },
      };
    },
    setup(context, scope) {
      scope.add(() => stopNotice());
      const params = new URLSearchParams(window.location.search);
      const queue = context.find<typeof playlist>("playlist");
      const item = params.get(itemParam);
      if (queue && item !== null) {
        const { items, index } = queue.state();
        const selected = items.findIndex((entry, i) => (entry.id ?? String(i)) === item);
        if (selected < 0) return;
        if (selected !== index) queue.commands.select(selected, false);
      }
      const value = params.get(param);
      const time = value === null ? null : parseShareTime(value);
      if (time === null) return;
      let done = false;
      const apply = (duration: number) => {
        if (done || !(duration > 0)) return;
        done = true;
        // A link can outlive a longer cut of the video, and shouldn't open on its last frame.
        if (time >= duration || !Number.isFinite(duration)) return;
        context.commands.seek(time);
        const end = Number(params.get(endParam));
        if (end <= time || end > duration || !Number.isFinite(end)) return;
        const source = context.media().source;
        let active = true;
        const stop = context.clock.bind((position) => {
          if (!active || position < end || context.media().timeline.kind !== "vod") return;
          active = false;
          context.commands.pause();
          queueMicrotask(() => stop());
        }, () => 0.05);
        scope.add(stop);
        context.watch(scope, (media) => media.source, (current) => {
          if (current !== source) stop();
        });
      };
      context.watch(scope, (media) => media.duration, apply);
      apply(context.media().duration);
    },
    slots: { "controls-end": ShareButton, overlay: ShareNotice },
  };
});

export type ShareButtonProps = ButtonProps;

/** Shares a link to the current moment. */
export const ShareButton = forwardRef<HTMLButtonElement, ShareButtonProps>(function ShareButton(
  { onClick, children, ...props },
  ref
) {
  const { share: run } = useCommands(share);
  const label = useLabel("share", "Share");
  return (
    <Button
      ref={ref}
      data-part="share"
      aria-label={label}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) void run();
      }}
      {...props}
    >
      {children ?? (
        <svg
          viewBox="0 0 24 24"
          width="1em"
          height="1em"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M12 14.500V3M7.800 6.800 12 2.800l4.200 4" />
          <path d="M8 10.500H6.800a2.300 2.300 0 0 0-2.300 2.300v6.400c0 1.300 1 2.300 2.300 2.300h10.400c1.300 0 2.300-1 2.300-2.300v-6.400c0-1.300-1-2.300-2.300-2.300H16" />
        </svg>
      )}
    </Button>
  );
});
ShareButton.displayName = "Video.ShareButton";

/** Says whether the link was copied, also announced to screen readers. */
export function ShareNotice() {
  const notice = useVideoState(share, (state) => state.notice);
  const visible = useVideoState(share, (state) => state.noticeVisible);
  const copied = useLabel("linkCopied", "Link copied");
  const failed = useLabel("linkFailed", "Couldn't copy the link");
  return (
    <div data-part="toast" role="status" data-visible={visible ? "" : undefined}>
      {notice === null ? null : notice === "copied" ? copied : failed}
    </div>
  );
}
ShareNotice.displayName = "Video.ShareNotice";
