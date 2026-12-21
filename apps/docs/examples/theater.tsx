"use client";

import { useEffect } from "react";
import { usePlayer, useVideoState } from "react-video-kit";
import { VideoPlayer } from "react-video-kit/player";
import { theater } from "react-video-kit/theater";

const plugins = [theater()];

function CenterTheater() {
  const player = usePlayer();
  const active = useVideoState(theater, (state) => state.active);
  useEffect(() => {
    if (!active) return;
    const frame = requestAnimationFrame(() => player.root()?.scrollIntoView({ block: "center" }));
    return () => cancelAnimationFrame(frame);
  }, [active, player]);
  return null;
}

export default function Theater() {
  return (
    <VideoPlayer src="/media/sample-720.mp4" poster="/media/poster.jpg" plugins={plugins} load="visible">
      <CenterTheater />
    </VideoPlayer>
  );
}
