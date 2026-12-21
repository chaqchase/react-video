"use client";

import { forwardRef } from "react";
import type { Player } from "../core/types";
import { Media } from "../react/media";
import { ErrorOverlay } from "../react/primitives/error-overlay";
import { Timeline } from "../react/primitives/timeline";
import { PlayPause } from "../ui/parts/play-pause";
import { Root, type RootProps } from "../ui/parts/root";
import { Time } from "../ui/parts/time";
import { Mute } from "../ui/parts/mute";

/** A compact transport for browser-supported audio files. */
export const AudioPlayer = forwardRef<Player, RootProps>(function AudioPlayer(
  { children, ...props }, ref
) {
  return (
    <Root ref={ref} aria-label="Audio player" {...props} data-audio="">
      <Media disablePictureInPicture aria-hidden="true" />
      <PlayPause />
      <Timeline />
      <Time />
      <Mute />
      <ErrorOverlay />
      {children}
    </Root>
  );
});
AudioPlayer.displayName = "AudioPlayer";
