"use client";

import { useState } from "react";
import { annotations } from "react-video-kit/annotations";
import { bookmarks } from "react-video-kit/bookmarks";
import { captionStyle } from "react-video-kit/caption-style";
import { createPlayer } from "react-video-kit/core";
import { VideoPlayer } from "react-video-kit/player";
import { course } from "react-video-kit/presets";
import { Transcript } from "react-video-kit/transcript";

export default function Lesson() {
  const [player] = useState(() =>
    createPlayer({
      src: { id: "demo-lesson", src: "/media/sample-720.mp4" },
      load: "visible",
      plugins: [
        ...course({
          gestures: { swipe: true, holdRate: 2 },
          captions: {
            tracks: [{ src: "/captions/nature.en.vtt", language: "en", label: "English" }],
          },
        }),
        captionStyle(),
        bookmarks(),
        annotations({ items: [{ start: 2, end: 5, content: "Save a bookmark in Settings" }] }),
      ],
    })
  );
  return (
    <>
      <VideoPlayer player={player} poster="/media/poster.jpg" />
      <Transcript player={player} searchable className="p-2" />
    </>
  );
}
