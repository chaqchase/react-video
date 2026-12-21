"use client";

import { useVideoContext } from "react-video-kit/compat";
import { VideoPlayer } from "react-video-kit/player";

function LegacyClock() {
  const { currentTime, duration, isLoaded } = useVideoContext();
  if (!isLoaded) return null;
  return (
    <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-black/80 px-3 py-1 text-xs text-white tabular-nums">
      {Math.floor(currentTime)} of {Math.floor(duration)} seconds
    </span>
  );
}

export default function Compat() {
  return (
    <VideoPlayer src="/media/sample-720.mp4" poster="/media/poster.jpg" plugins={[]} load="visible">
      <LegacyClock />
    </VideoPlayer>
  );
}
