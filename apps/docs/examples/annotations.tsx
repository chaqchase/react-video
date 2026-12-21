"use client";

import { VideoPlayer } from "react-video-kit/player";
import { annotations } from "react-video-kit/annotations";

const plugins = [annotations({ items: [{ start: 2, end: 8, content: "Chapter one" }] })];

export default function Annotations() {
  return <VideoPlayer src="/media/sample-720.mp4" poster="/media/poster.jpg" plugins={plugins} load="visible" />;
}
