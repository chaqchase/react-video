"use client";

import { useEffect, type ReactElement } from "react";
import { definePlugin } from "../../core/plugin";
import { usePlayer } from "../../react/context";
import { useCommands, useLabel, useVideoState } from "../../react/hooks";
import { Button } from "../../react/primitives/button";
import { useFocusFallback } from "../../react/primitives/focus-fallback";

const groups = new Map<string, () => void>();

export interface AutoplayOptions {
  /** Only play while at least this fraction is visible, from 0 to 1. */
  visibility?: number;
  /** Pause the previous player in this group when playback begins. */
  group?: string;
  /** Try again muted when the browser refuses sound. Defaults to true. */
  muted?: boolean;
  /** Start even for viewers who prefer reduced motion. Defaults to false. */
  ignoreReducedMotion?: boolean;
}

/**
 * Starts playback on load, with sound if allowed, then muted with a chip offering
 * sound, and otherwise leaves the viewer with the normal play button. Viewers who
 * prefer reduced motion aren't started automatically, unless told otherwise.
 */
export const autoplay = definePlugin("autoplay", (options: AutoplayOptions = {}) => ({
  state: () => ({
    /** True while playback is muted only because the browser refused sound. */
    mutedFallback: false,
  }),
  attrs: { "data-autoplay-muted": (state) => state.mutedFallback },
  commands: (context) => ({
    /** Turns the sound back on and dismisses the unmute chip. */
    unmute() {
      context.commands.setMuted(false);
      context.set({ mutedFallback: false });
    },
  }),
  setup(context, scope) {
    const group = options.group;
    if (group) {
      const pause = () => context.commands.pause();
      context.watch(scope, (media) => media.paused, (paused) => {
        if (!paused) {
          const previous = groups.get(group);
          groups.set(group, pause);
          if (previous !== pause) previous?.();
        }
      });
      scope.add(() => {
        if (groups.get(group) === pause) groups.delete(group);
      });
    }
    context.watch(scope, (media) => media.muted, (muted) => {
      if (!muted) context.set({ mutedFallback: false });
    });
  },
  source(context, _source, scope) {
    let attempted = false;
    const root = context.root();
    const observe = options.visibility !== undefined && typeof IntersectionObserver !== "undefined";
    let visible = !observe;
    let resume = false;
    let pending = false;
    const eligible = () => visible && (!observe || !document.hidden);
    const play = async () => {
      if (pending || !eligible() || context.media().status !== "ready" || attempted && !resume) return;
      pending = true;
      try {
        resume = false;
        attempted = true;
        const calm =
          !options.ignoreReducedMotion &&
          typeof matchMedia !== "undefined" &&
          matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (calm) return;
        if (await context.commands.play()) return;
        if (!eligible()) return;
        const refused = context.media().playRejected === "NotAllowedError";
        if (scope.signal.aborted || !refused || options.muted === false) return;
        const wasMuted = context.media().muted;
        // Before muting, so that anything watching can tell this isn't the viewer's mute.
        context.set({ mutedFallback: !wasMuted });
        context.commands.setMuted(true);
        if (await context.commands.play()) return;
        if (scope.signal.aborted) return;
        context.commands.setMuted(wasMuted);
        context.set({ mutedFallback: false });
      } finally {
        pending = false;
        if (!scope.signal.aborted && !eligible() && !context.media().paused) {
          resume = true;
          context.commands.pause();
        }
      }
    };
    const update = () => {
      if (eligible()) void play();
      else if (!context.media().paused && !context.media().ended) {
        resume = true;
        context.commands.pause();
      }
    };
    if (observe && root) {
      const threshold = Math.max(0, Math.min(1, options.visibility ?? 0));
      const observer = new IntersectionObserver((entries) => {
        const entry = entries.at(-1);
        if (!entry || scope.signal.aborted) return;
        visible = entry.isIntersecting && entry.intersectionRatio >= threshold;
        update();
      }, { threshold });
      observer.observe(root);
      scope.add(() => observer.disconnect());
      scope.on(document, "visibilitychange", update);
    }
    context.watch(scope, (media) => media.status, update);
  },
  slots: { overlay: UnmuteChip },
}));

/** Offers sound after a muted autoplay, until the viewer unmutes in any way. */
export function UnmuteChip(): ReactElement | null {
  const visible = useVideoState(
    autoplay,
    (state, media) => state.mutedFallback && media.muted && !media.paused
  );
  return visible ? <ActiveUnmuteChip /> : null;
}
UnmuteChip.displayName = "Video.UnmuteChip";

function ActiveUnmuteChip() {
  const { unmute } = useCommands(autoplay);
  const label = useLabel("tapToUnmute", "Tap to unmute");
  const player = usePlayer();
  const chip = useFocusFallback<HTMLButtonElement>();

  useEffect(() => player.announce(label), [label, player]);

  return (
    <Button ref={chip} data-part="unmute-chip" onClick={() => unmute()}>
      {label}
    </Button>
  );
}
