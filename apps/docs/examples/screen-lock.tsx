"use client";

import { VideoPlayer } from "react-video-kit/player";
import { screenLock } from "react-video-kit/screen-lock";

const plugins = [screenLock()];

export default function ScreenLock() {
  return <VideoPlayer src="/media/sample-720.mp4" poster="/media/poster.jpg" plugins={plugins} load="visible" />;
}
