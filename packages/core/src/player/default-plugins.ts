import type { AnyPlugin } from "../core/types";
import { captions } from "../plugins/captions/index";
import { fullscreen } from "../plugins/fullscreen/index";
import { gestures } from "../plugins/gestures/index";
import { hotkeys } from "../plugins/hotkeys/index";
import { idle } from "../plugins/idle/index";
import { orientation } from "../plugins/orientation/index";
import { pip } from "../plugins/pip/index";
import { quality } from "../plugins/quality/index";
import { recovery } from "../plugins/recovery/index";
import { speed } from "../plugins/speed/index";

export interface DefaultPluginOptions {
  orientation?: false | Parameters<typeof orientation>[0];
  idle?: false | Parameters<typeof idle>[0];
  gestures?: false | Parameters<typeof gestures>[0];
  hotkeys?: false | Parameters<typeof hotkeys>[0];
  recovery?: false | Parameters<typeof recovery>[0];
  captions?: false | Parameters<typeof captions>[0];
  speed?: false | Parameters<typeof speed>[0];
  quality?: false | Parameters<typeof quality>[0];
  fullscreen?: false | Parameters<typeof fullscreen>[0];
  pip?: false | true;
}

/** Configure individual defaults or use false to omit them. */
export function defaultPlugins(options: DefaultPluginOptions = {}): AnyPlugin[] {
  const plugins: AnyPlugin[] = [];
  if (options.orientation !== false) plugins.push(orientation(options.orientation));
  if (options.idle !== false) plugins.push(idle(options.idle));
  if (options.gestures !== false) plugins.push(gestures(options.gestures));
  if (options.hotkeys !== false) plugins.push(hotkeys(options.hotkeys));
  if (options.recovery !== false) plugins.push(recovery(options.recovery));
  if (options.captions !== false) plugins.push(captions(options.captions));
  if (options.speed !== false) plugins.push(speed(options.speed));
  if (options.quality !== false) plugins.push(quality(options.quality));
  if (options.fullscreen !== false) plugins.push(fullscreen(options.fullscreen));
  if (options.pip !== false) plugins.push(pip());
  return plugins;
}
