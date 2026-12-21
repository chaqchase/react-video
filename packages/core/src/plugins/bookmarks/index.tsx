"use client";

import { definePlugin } from "../../core/plugin";
import { formatTime } from "../../lib/format-time";
import { useCommands, useLabel, useVideoState } from "../../react/hooks";
import { MenuItem } from "../../react/primitives/menu-item";
import { MenuSub } from "../../react/primitives/menu-sub";

export interface BookmarkOptions {
  /** Storage namespace, for example a profile ID. */
  key?: string;
}

export const bookmarks = definePlugin("bookmarks", (options: BookmarkOptions = {}) => {
  let key = "";
  return {
    state: () => ({ times: [] as number[] }),
    source(context, source) {
      key = (options.key ?? "rv") + ":marks:" + (source.id ?? source.src.split(/[?#]/)[0]);
      let times: number[] = [];
      try {
        const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
        if (Array.isArray(value)) times = value.filter((t) => Number.isFinite(t) && t >= 0);
      } catch { /* Storage may be unavailable. */ }
      context.set({ times });
    },
    commands(context) {
      const save = (times: number[]) => {
        context.set({ times });
        try { localStorage.setItem(key, JSON.stringify(times)); } catch { /* Keep session marks. */ }
      };
      return {
        add() {
          if (!key || context.media().timeline.kind !== "vod") return;
          const time = Math.floor(context.clock.time());
          save([...new Set([...context.state().times, time])].sort((a, b) => a - b));
        },
        remove(time: number) { save(context.state().times.filter((item) => item !== time)); },
        jump(time: number) { context.commands.seek(time); },
      };
    },
    slots: { menu: BookmarksMenu },
  };
});

function BookmarksMenu() {
  const times = useVideoState(bookmarks, (state) => state.times);
  const available = useVideoState((media) => media.timeline.kind === "vod" && media.duration > 0);
  const { add, jump, remove } = useCommands(bookmarks);
  const title = useLabel("bookmarks", "Bookmarks");
  const create = useLabel("bookmarkAdd", "Save current time");
  const erase = useLabel("bookmarkRemove", "Remove");
  if (!available) return null;
  return <MenuSub title={title} value={times.length}>
    <MenuItem onSelect={add}>{create}</MenuItem>
    {times.map((time) => <MenuItem key={time} onSelect={() => jump(time)}>{formatTime(time)}</MenuItem>)}
    {times.map((time) => <MenuItem key={"remove-" + time} onSelect={() => remove(time)}>{erase} {formatTime(time)}</MenuItem>)}
  </MenuSub>;
}
