"use client";

import { AudioPlayer } from "react-video-kit/audio";

export default function AudioExample() {
  return <AudioPlayer src="/media/sample-720.mp4" aria-label="Nature soundtrack" load="visible" />;
}
