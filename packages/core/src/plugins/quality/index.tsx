"use client";

import { definePlugin } from "../../core/plugin";
import { renditionProviderEntry } from "../../providers/native/renditions";
import { useCommands, useLabel, useVideoState } from "../../react/hooks";
import { MenuRadioGroup } from "../../react/primitives/menu-radio-group";
import { MenuRadioItem } from "../../react/primitives/menu-radio-item";
import { MenuSub } from "../../react/primitives/menu-sub";

/**
 * Quality levels from whichever provider is playing: an engine's adaptive levels,
 * or `{ renditions: [...] }` for progressive files.
 */
export const quality = definePlugin("quality", (options: {
  /** Prefer the highest known level at or below this height on load. */
  maxHeight?: number;
  /** Alternative label for time-aligned camera angles. */
  label?: string;
  /** Remember manual height choices under this local storage key. */
  remember?: string;
} = {}) => {
  let hasRenditions = false;
  return {
    commands: (context) => ({
      /** Switches to this level, or to automatic choice with `auto` if the provider offers it. */
      select(id: string | "auto") {
        const height = context.media().qualities.find((level) => level.id === id)?.height;
        if (options.remember) {
          try {
            if (id === "auto") localStorage.removeItem(options.remember);
            else if (height) localStorage.setItem(options.remember, String(height));
          } catch { /* Playback works without storage. */ }
        }
        context.commands.setQuality(id);
      },
    }),
    setup(context) {
      context.registerProvider(renditionProviderEntry(() => hasRenditions));
    },
    source(context, _source, scope) {
      let height = options.maxHeight ?? Infinity;
      if (options.remember) {
        try {
          const saved = Number(localStorage.getItem(options.remember));
          if (saved > 0) height = Math.min(saved, height);
        } catch { /* Use the configured height. */ }
      }
      if (!Number.isFinite(height)) return;
      let applied = false;
      context.watch(scope, (media) => media.status === "ready" ? media.qualities : null, (levels) => {
        if (applied || !levels?.length) return;
        const sorted = levels.filter((item) => item.height).sort((a, b) => (a.height ?? 0) - (b.height ?? 0));
        const level = sorted.filter((item) => (item.height ?? 0) <= height).at(-1) ?? sorted[0];
        if (!level) return;
        applied = true;
        context.commands.setQuality(level.id);
      });
    },
    gates: {
      load(request, next) {
        hasRenditions = Boolean(request.renditions?.length);
        return next(request);
      },
    },
    slots: { menu: options.label ? () => <QualityMenu label={options.label} /> : QualityMenu },
  };
});

/** Renders nothing unless there's more than one level to choose from. */
export function QualityMenu({ label }: { label?: string } = {}) {
  const few = useVideoState((media) => media.qualities.length < 2);
  const title = useLabel("quality", "Quality");
  if (few) return null;

  return (
    <MenuSub title={label ?? title} value={<ActiveQuality />} data-menu="quality">
      <QualityList />
    </MenuSub>
  );
}
QualityMenu.displayName = "Video.QualityMenu";

// Adaptive streams switch level during playback, so only an open menu reads it.
function ActiveQuality() {
  const levels = useVideoState((media) => media.qualities);
  const current = useVideoState((media) => media.quality);
  const auto = useLabel("auto", "Auto");
  const level = levels.find((candidate) => candidate.id === current.active);
  const name = level?.label ?? level?.id ?? "";
  return current.mode === "auto" ? `${auto} ${name}`.trim() : name;
}

function QualityList() {
  const levels = useVideoState((media) => media.qualities);
  const current = useVideoState((media) => media.quality);
  const { select } = useCommands(quality);
  const auto = useLabel("auto", "Auto");
  const sorted = [...levels].sort((a, b) => (b.height ?? 0) - (a.height ?? 0));

  return (
    <MenuRadioGroup
      value={current.mode === "auto" ? "auto" : current.active}
      onValueChange={select}
    >
      {current.canAuto ? <MenuRadioItem value="auto">{auto}</MenuRadioItem> : null}
      {sorted.map((level) => (
        <MenuRadioItem key={level.id} value={level.id}>
          {level.label ?? level.id}
        </MenuRadioItem>
      ))}
    </MenuRadioGroup>
  );
}
