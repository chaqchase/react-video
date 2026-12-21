"use client";

import { definePlugin } from "../../core/plugin";
import { useCommands, useLabel, useVideoState } from "../../react/hooks";
import { MenuItem } from "../../react/primitives/menu-item";

export const theater = definePlugin("theater", () => ({
  state: () => ({ active: false }),
  attrs: { "data-theater": (state) => state.active },
  commands: (context) => ({
    toggle: () => context.set({ active: !context.state().active }),
    exit: () => context.set({ active: false }),
  }),
  setup(context, scope) {
    scope.on(document, "keydown", ((event: KeyboardEvent) => {
      if (!event.defaultPrevented && event.key === "Escape") context.set({ active: false });
    }) as EventListener);
  },
  slots: { menu: TheaterMenu },
}));

function TheaterMenu() {
  const checked = useVideoState(theater, (state) => state.active);
  const { toggle } = useCommands(theater);
  const title = useLabel("theater", "Theater mode");
  return (
    <MenuItem role="menuitemcheckbox" aria-checked={checked} data-menu="theater" onSelect={toggle}>
      <span data-part="menu-item-label">{title}</span>
    </MenuItem>
  );
}
