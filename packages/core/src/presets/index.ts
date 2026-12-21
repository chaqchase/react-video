"use client";

import { defaultPlugins, type DefaultPluginOptions } from "../player/default-plugins";
import { autoplay } from "../plugins/autoplay/index";
import { fit } from "../plugins/fit/index";
import { live as liveControls } from "../plugins/live/index";
import { mediaSession } from "../plugins/media-session/index";
import { persistence } from "../plugins/persistence/index";
import { transcript } from "../plugins/transcript/index";
import { loop } from "../plugins/loop/index";

export function cinema(options: DefaultPluginOptions = {}) {
  return [...defaultPlugins(options), fit(), persistence(), mediaSession()];
}

export function course(options: DefaultPluginOptions = {}) {
  return [...defaultPlugins(options), persistence(), ...(options.captions === false ? [] : [transcript()])];
}

export function reels(options: DefaultPluginOptions = {}) {
  return [...defaultPlugins({ orientation: { initial: "portrait" }, ...options }),
    autoplay({ visibility: 0.65, group: "reels" }), loop({ enabled: true })];
}

/** Add hls() or dash() separately to match your stream. */
export function live(options: DefaultPluginOptions = {}) {
  return [...defaultPlugins({ speed: false, ...options }), liveControls(), mediaSession()];
}
