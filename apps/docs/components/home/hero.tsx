"use client";

import Link from "next/link";
import { useState } from "react";
import { VideoPlayer } from "react-video-kit/player";
import { createPlugins, SOURCES } from "@/lib/builder";

const HERO_PLUGINS = [
  "idle",
  "gestures",
  "hotkeys",
  "recovery",
  "captions",
  "chapters",
  "thumbnails",
  "speed",
  "quality",
  "fullscreen",
  "pip",
];

export function Hero({ kernel }: { kernel: string }) {
  const [plugins] = useState(() => createPlugins({ source: "mp4", plugins: HERO_PLUGINS }));
  return (
    <section id="intro" className="relative isolate overflow-x-clip pt-9 pb-14 text-center sm:pt-[clamp(32px,4.5svh,56px)] sm:pb-20">
      <div className="site-wrap flex flex-col items-center">
        <p className="text-[clamp(1.125rem,2vw,1.5rem)] font-semibold tracking-[-0.018em]">
          React Video Kit <span className="text-dim font-medium">4</span>
        </p>
        <h1 className="site-display mt-2">
          Beautiful video.
          <br />
          <span className="text-dim">Nothing extra.</span>
        </h1>
        <p className="site-lead mt-5 max-w-[30em] text-balance">
          A React video player with a {kernel} core. Add the plugins you need and keep React idle during playback.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link href="/docs/v4/getting-started" className="btn btn-primary press">
            Get started
          </Link>
          <Link href="/playground" className="btn btn-ghost press">
            Open the playground
          </Link>
        </div>
      </div>

      <div className="relative mx-auto mt-8 max-w-[1200px] px-4 sm:mt-9 sm:px-8">
        <div
          aria-hidden="true"
          className="absolute inset-x-[4%] top-[6%] bottom-[-4%] -z-10 bg-[url(/media/poster.jpg)] bg-cover bg-center opacity-35 blur-[90px] saturate-[1.6] dark:opacity-60"
        />
        <div className="hero-stage shadow-raised rounded-[20px] sm:rounded-[28px]">
          <VideoPlayer
            src={SOURCES[0]?.input}
            poster="/media/poster.jpg"
            plugins={plugins}
            title="View From A Blue Moon"
            eyebrow="Trailer"
            aria-label="Demo player"
            className="max-sm:[--rv-radius:20px] sm:[--rv-radius:28px]"
          />
        </div>
      </div>
    </section>
  );
}
