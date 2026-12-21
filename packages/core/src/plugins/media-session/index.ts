import type { playlist } from "../playlist/index";
import { definePlugin } from "../../core/plugin";
import type { SourceObject } from "../../core/types";

export interface MediaSessionMetadata {
  /** The name the system shows for the video. */
  title?: string;
  /** The artist the system shows beside the title. */
  artist?: string;
  /** The album the system shows beside the title. */
  album?: string;
  /** The images the system can show for the video. */
  artwork?: MediaImage[];
}

export interface MediaSessionOptions {
  /** What the system shows for the video, set directly or worked out for each source. */
  metadata?: MediaSessionMetadata | ((source: SourceObject) => MediaSessionMetadata);
  /** Seconds moved by the system's skip buttons. */
  seekStep?: number;
}

/** A page has one media session, so the player that most recently played owns it. */
let owner: object | null = null;

/** Connects the lock screen, notification, and hardware media keys to the player. */
export const mediaSession = definePlugin("media-session", (options: MediaSessionOptions = {}) => {
  const { seekStep = 10 } = options;
  return {
    setup(context, scope) {
      if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
      const session = navigator.mediaSession;
      const me = context.player;

      // The system's buttons stay put on a stream that can't seek, so they do nothing.
      const seek = (time: number) => {
        if (context.media().capabilities.seek) context.commands.seek(time);
      };
      const actions: [MediaSessionAction, MediaSessionActionHandler][] = [
        ["play", () => void context.commands.play()],
        ["pause", () => context.commands.pause()],
        ["seekbackward", (details) =>
          seek(context.clock.time() - (details.seekOffset ?? seekStep))],
        ["seekforward", (details) =>
          seek(context.clock.time() + (details.seekOffset ?? seekStep))],
        ["seekto", (details) => {
          if (details.seekTime !== undefined && details.seekTime !== null) seek(details.seekTime);
        }],
      ];

      // Register both even on standalone players to clear the previous owner's actions.
      const queue = context.find<typeof playlist>("playlist");
      const setHandlers = (active: boolean) => {
        for (const [action, handler] of [
          ...actions,
          ["nexttrack", queue?.commands.next],
          ["previoustrack", queue?.commands.previous],
        ] as const) {
          // Browsers throw on actions they don't know.
          try {
            session.setActionHandler(action, active && handler ? handler : null);
          } catch {
            // That action just stays unavailable.
          }
        }
      };

      const writePosition = () => {
        if (owner !== me) return;
        const { duration, rate } = context.media();
        if (!Number.isFinite(duration) || duration <= 0) return;
        try {
          session.setPositionState({
            duration,
            playbackRate: rate,
            position: Math.min(context.clock.time(), duration),
          });
        } catch {
          // Some browsers reject a position that has drifted just past the duration.
        }
      };

      const writeMetadata = () => {
        const { source } = context.media();
        const { metadata } = options;
        const value = typeof metadata === "function" && source ? metadata(source) : metadata;
        if (typeof MediaMetadata === "undefined") return;
        // Clearing it stops a player with none showing the previous owner's.
        session.metadata = value && typeof value !== "function" ? new MediaMetadata(value) : null;
      };

      const claim = () => {
        owner = me;
        setHandlers(true);
        writeMetadata();
        writePosition();
      };

      context.watch(scope, (media) => media.paused, (paused) => {
        if (!paused && owner !== me) claim();
        if (owner === me) session.playbackState = paused ? "paused" : "playing";
      });
      context.watch(scope, (media) => media.source, () => {
        if (owner === me) writeMetadata();
      });
      context.watch(
        scope,
        ({ duration, rate, seeking }) => `${duration}|${rate}|${seeking}`,
        writePosition
      );
      scope.add(() => {
        if (owner !== me) return;
        owner = null;
        setHandlers(false);
        session.metadata = null;
        session.playbackState = "none";
      });
    },
  };
});
