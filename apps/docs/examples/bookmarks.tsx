"use client";

import { VideoPlayer } from "react-video-kit/player";
import { bookmarks } from "react-video-kit/bookmarks";

const plugins = [bookmarks()];

export default function Bookmarks() {
  return (
    <VideoPlayer
      src={{ id: "demo-bookmarks", src: "/media/sample-720.mp4" }}
      poster="/media/poster.jpg"
      plugins={plugins}
      load="visible"
    />
  );
}
