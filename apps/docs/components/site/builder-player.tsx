"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { DEFAULT_BAR } from "@/components/playground/url-state";
import * as Video from "react-video-kit";
import type { Player } from "react-video-kit/core";
import { Transcript } from "react-video-kit/transcript";
import { VideoPlayer } from "react-video-kit/player";
import { createPlugins, playerKey, sourceInput, sourcePoster, type BuilderConfig } from "@/lib/builder";

interface BuilderPlayerProps {
  config: BuilderConfig;
  onPlayer?: (player: Player | null) => void;
  style?: CSSProperties;
  className?: string;
}

/**
 * Plugins are fixed for a player's life, so a change of plugins builds a new one. This
 * picks up from the same place, so toggling a feature feels like it just appeared.
 */
export function BuilderPlayer({ config, style, className, onPlayer }: BuilderPlayerProps) {
  const key = playerKey(config);
  const [currentPlayer, setPlayer] = useState<Player | null>(null);
  useEffect(() => {
    onPlayer?.(currentPlayer);
    return () => onPlayer?.(null);
  }, [currentPlayer, onPlayer]);
  const reading = config.plugins.includes("transcript");
  const list = reading && currentPlayer?.has("transcript") ?
    <Transcript player={currentPlayer} searchable style={{ maxHeight: "min(160px, 40cqh)", overflow: "auto" }} /> : null;
  // Snapshot the outgoing player before its effects tear down the provider.
  // Apply audio preferences before the next provider can start autoplay.
  const attached = useRef<Player | null>(null);
  const connect = useCallback((next: Player | null) => {
    if (!next) return;
    const previous = attached.current;
    if (previous && previous !== next) {
      const { muted, volume, rate } = previous.getState().media;
      next.commands.setMuted(muted);
      next.commands.setVolume(volume);
      next.commands.setRate(rate);
    }
    attached.current = next;
    setPlayer(next);
  }, []);
  const last = useRef({ time: 0, playing: false, source: config.previewUrl ?? config.source });
  const plugins = useMemo(
    () => createPlugins(config),
    // Rebuilding on anything but the key would restart playback for a colour change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key]
  );
  const src = sourceInput(config);
  const poster = config.previewUrl ? undefined : sourcePoster(config);

  useEffect(() => {
    const current = currentPlayer;
    if (!current || current.root() === null) return;
    const { time, playing, source } = last.current;
    if (source === (config.previewUrl ?? config.source) && time > 0) current.commands.reload(time);
    if (playing) void current.commands.play();
    last.current = { time: 0, playing: false, source: config.previewUrl ?? config.source };
  }, [currentPlayer, key, config.source, config.previewUrl]);

  const media = {
    onTimeUpdate: (event: React.SyntheticEvent<HTMLVideoElement>) => {
      last.current.time = event.currentTarget.currentTime;
      last.current.playing = !event.currentTarget.paused;
    },
    onPause: () => {
      last.current.playing = false;
    },
    onPlay: () => {
      last.current.playing = true;
    },
  };

  if (config.layout === "minimal") {
    return (
      <><Video.Root key={key} ref={connect} src={src} plugins={plugins} load="visible" style={style} className={className}>
        <Video.Media poster={poster} {...media} />
        <Video.Slot name="overlay" />
        <Video.BufferingIndicator />
        <Video.PlayOverlay />
        <Video.ErrorOverlay />
        <Video.Controls>
          <Video.ControlRow data-layout="minimal">
            <Video.ControlGroup>
              <Video.Slot name="transport-start" />
              {(config.bar ?? DEFAULT_BAR).map((name) => {
                const Control = Video[name];
                return <Control key={name} />;
              })}
              <Video.Slot name="transport-end" />
            </Video.ControlGroup>
            <Video.ControlGroup>
              <Video.Slot name="controls-end" />
              <Video.Slot name="top-start" />
              <Video.Slot name="top-end" />
              <Video.SettingsMenu />
            </Video.ControlGroup>
          </Video.ControlRow>
        </Video.Controls>
      </Video.Root>{list}</>
    );
  }
  return (
    <><VideoPlayer
      key={key}
      ref={connect}
      src={src}
      plugins={plugins}
      load="visible"
      poster={poster}
      media={media}
      style={style}
      className={className}
    />{list}</>
  );
}
