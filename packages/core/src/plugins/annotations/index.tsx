"use client";

import type { ReactNode } from "react";
import { definePlugin } from "../../core/plugin";
import { useVideoState } from "../../react/hooks";

export interface Annotation {
  start: number;
  end: number;
  content: ReactNode;
  /** Pause on entry for a question or interactive prompt. */
  pause?: boolean;
}

export const annotations = definePlugin("annotations", (options: { items: readonly Annotation[] }) => ({
  state: () => ({ current: null as Annotation | null }),
  commands: (context) => ({ replace: (items: readonly Annotation[]) => {
    options = { items };
    context.clock.sync();
  } }),
  setup(context, scope) {
    scope.add(context.clock.bind((time) => {
      const item = context.media().timeline.kind === "ad" ? null :
        options.items.find((candidate) => time >= candidate.start && time < candidate.end) ?? null;
      if (context.state().current === item) return;
      context.set({ current: item });
      if (item?.pause) context.commands.pause();
    }, () => 0.1));
  },
  slots: { overlay: AnnotationOverlay },
}));

function AnnotationOverlay(): React.ReactElement | null {
  const item = useVideoState(annotations, (state) => state.current);
  return item ? <div data-part="annotation">{item.content}</div> : null;
}
