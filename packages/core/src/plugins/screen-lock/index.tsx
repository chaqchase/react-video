"use client";

import { useEffect, useRef } from "react";
import { definePlugin } from "../../core/plugin";
import { useCommands, useLabel, useVideoState } from "../../react/hooks";
import { MenuItem } from "../../react/primitives/menu-item";

export const screenLock = definePlugin("screen-lock", () => ({
  state: () => ({ locked: false }),
  attrs: { "data-screen-locked": (state) => state.locked },
  commands: (context) => ({
    lock: () => context.set({ locked: true }),
    unlock: () => context.set({ locked: false }),
  }),
  setup(context, scope) {
    const unlock = () => context.set({ locked: false });
    scope.on(document, "keydown", ((event: KeyboardEvent) => {
      if (event.key === "Escape") unlock();
    }) as EventListener);
    context.watch(scope, (media) => media.paused || media.ended || !!media.error, (inactive) => {
      if (inactive) unlock();
    });
  },
  source: (context) => context.set({ locked: false }),
  slots: { menu: LockAction, overlay: UnlockAction },
}));

function LockAction() {
  const { lock } = useCommands(screenLock);
  const title = useLabel("lockScreen", "Lock screen");
  return <MenuItem onSelect={lock}>{title}</MenuItem>;
}

function UnlockAction(): React.ReactElement | null {
  const locked = useVideoState(screenLock, (state) => state.locked);
  const { unlock } = useCommands(screenLock);
  const title = useLabel("unlockScreen", "Unlock screen");
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!locked) return;
    const root = button.current?.closest('[data-part="root"]');
    button.current?.focus();
    return () => {
      if (document.activeElement === document.body) {
        root?.querySelector<HTMLElement>('[data-part="menu-trigger"]')?.focus();
      }
    };
  }, [locked]);
  return locked ? <div data-part="touch-shield"><button ref={button} type="button" onClick={unlock}>{title}</button></div> : null;
}
