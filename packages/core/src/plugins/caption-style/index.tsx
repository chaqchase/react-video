"use client";

import { definePlugin } from "../../core/plugin";
import { useCommands, useLabel, useVideoState } from "../../react/hooks";
import { MenuItem } from "../../react/primitives/menu-item";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useMenu } from "../../react/primitives/menu-context";

const defaults = {
  size: 100,
  color: "#ffffff",
  background: "#000000",
  opacity: 72,
  font: "inherit",
  top: false,
};
export type CaptionAppearance = typeof defaults;

export interface CaptionStyleOptions extends Partial<CaptionAppearance> {
  /** Optional storage key for this viewer's appearance preferences. */
  remember?: string;
}

function clean(
  values: Partial<CaptionAppearance>,
  base = defaults,
): CaptionAppearance {
  const hex = (value: unknown, fallback: string) =>
    typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)
      ? value
      : fallback;
  const clamp = (n: unknown, min: number, max: number, fallback: number) =>
    typeof n === "number" && Number.isFinite(n)
      ? Math.min(max, Math.max(min, n))
      : fallback;
  return {
    color: hex(values.color, base.color),
    background: hex(values.background, base.background),
    size: clamp(values.size, 75, 200, base.size),
    opacity: clamp(values.opacity, 0, 100, base.opacity),
    font:
      typeof values.font === "string" && values.font ? values.font : base.font,
    top: typeof values.top === "boolean" ? values.top : base.top,
  };
}

export const captionStyle = definePlugin(
  "caption-style",
  (initial: CaptionStyleOptions = {}) => ({
    requires: ["captions"],
    state: () => ({ open: false, appearance: clean(initial) }),
    commands: (context) => ({
      show(open: boolean) {
        if (open)
          context
            .root()
            ?.querySelector<HTMLElement>(
              '[data-part="menu-trigger"][aria-expanded="false"]',
            )
            ?.click();
        context.set({ open });
      },
      update(values: Partial<CaptionAppearance>) {
        const appearance = clean(values, context.state().appearance);
        context.set({ appearance });
        if (initial.remember) {
          try {
            localStorage.setItem(initial.remember, JSON.stringify(appearance));
          } catch {
            /* Session only. */
          }
        }
      },
      reset() {
        context.set({ appearance: clean(initial) });
        if (initial.remember) {
          try {
            localStorage.removeItem(initial.remember);
          } catch {
            /* Storage unavailable. */
          }
        }
      },
    }),
    setup(context, scope) {
      if (initial.remember) {
        try {
          const saved = JSON.parse(
            localStorage.getItem(initial.remember) ?? "null",
          );
          if (saved && typeof saved === "object")
            context.set({ appearance: clean(saved, clean(initial)) });
        } catch {
          /* Ignore malformed or unavailable preferences. */
        }
      }
      const root = context.root();
      if (!root) return;
      let previous: CaptionAppearance | undefined;
      const apply = () => {
        const value = context.state().appearance;
        if (previous === value) return;
        previous = value;
        root.style.setProperty("--rv-caption-scale", String(value.size / 100));
        root.style.setProperty("--rv-caption-ink", value.color);
        root.style.setProperty(
          "--rv-caption-box",
          value.background +
            Math.round((255 * value.opacity) / 100)
              .toString(16)
              .padStart(2, "0"),
        );
        root.style.setProperty(
          "--rv-caption-family",
          value.font === "inherit" ? "var(--rv-font)" : value.font,
        );
        root.toggleAttribute("data-caption-top", value.top);
      };
      apply();
      scope.add(context.player.subscribe(apply));
      scope.add(() => {
        for (const key of ["scale", "ink", "box", "family"])
          root.style.removeProperty("--rv-caption-" + key);
        root.removeAttribute("data-caption-top");
      });
    },
    slots: { menu: AppearanceMenu },
  }),
);

const view = "caption-style";

function AppearanceMenu() {
  const title = useLabel("captionAppearance", "Caption appearance");
  const { open, panelHost, view: current, setView } = useMenu();
  const requested = useVideoState(captionStyle, (state) => state.open);
  const { show } = useCommands(captionStyle);
  const active = current === view;

  // The menu also renders a detached copy of each row to count available actions.
  useEffect(() => {
    if (!open) return;
    if (requested) setView(view);
    else setView(null);
  }, [open, requested, setView]);

  useEffect(() => {
    if (active) return () => show(false);
  }, [active, show]);

  return (
    <>
      <MenuItem
        data-menu={view}
        data-sub=""
        aria-expanded={active}
        keepOpen
        onSelect={() => show(true)}
      >
        <span data-part="menu-item-label">{title}</span>
      </MenuItem>
      {panelHost &&
        active &&
        createPortal(<AppearancePanel title={title} />, panelHost)}
    </>
  );
}

function AppearancePanel({ title }: { title: string }) {
  const style = useVideoState(captionStyle, (state) => state.appearance);
  const { update, reset } = useCommands(captionStyle);
  const { setView } = useMenu();
  const size = useRef<HTMLInputElement>(null);
  useEffect(() => {
    size.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div
      data-part="menu-panel"
      data-active=""
      role="group"
      aria-label={title}
      onKeyDown={(event) => {
        // Sliders, select and color pickers own their keys. Allow Escape and
        // tabbing past the ends to use the menu's normal dismissal behavior.
        if (event.key === "Escape") return;
        if (
          event.key === "Tab" &&
          event.target ===
            event.currentTarget.querySelector(
              event.shiftKey
                ? '[data-part="menu-back"]'
                : '[data-part="caption-reset"]',
            )
        )
          return;
        event.stopPropagation();
      }}
    >
      <button
        type="button"
        data-part="menu-back"
        aria-label={useLabel("back", "Back") + ": " + title}
        onClick={() => setView(null)}
      >
        <span data-part="menu-item-label">{title}</span>
      </button>
      <div data-part="menu-list">
        <div data-part="caption-options">
          <span data-part="caption-line">
            {useLabel("captions", "Captions")}
          </span>
          <label>
            {useLabel("captionSize", "Size")} · {style.size}%
            <input
              ref={size}
              type="range"
              min={75}
              max={200}
              step={5}
              value={style.size}
              onChange={(e) => update({ size: e.target.valueAsNumber })}
            />
          </label>
          <label>
            {useLabel("captionFont", "Font")}
            <select
              value={style.font}
              onChange={(e) => update({ font: e.target.value })}
            >
              <option value="inherit">{useLabel("default", "Default")}</option>
              <option value="serif">Serif</option>
              <option value="monospace">Monospace</option>
            </select>
          </label>
          <div>
            <label>
              {useLabel("captionColor", "Text color")}
              <input
                type="color"
                style={{ background: style.color, width: 22 }}
                value={style.color}
                onChange={(e) => update({ color: e.target.value })}
              />
            </label>
            <label>
              {useLabel("captionBackground", "Background")}
              <input
                type="color"
                style={{ background: style.background, width: 22 }}
                value={style.background}
                onChange={(e) => update({ background: e.target.value })}
              />
            </label>
          </div>
          <label>
            {useLabel("captionOpacity", "Opacity")} · {style.opacity}%
            <input
              type="range"
              value={style.opacity}
              onChange={(e) => update({ opacity: e.target.valueAsNumber })}
            />
          </label>
          <div>
            <label>
              {useLabel("captionTop", "Show at top")}
              <input
                type="checkbox"
                checked={style.top}
                onChange={(e) => update({ top: e.target.checked })}
              />
            </label>
            <button
              type="button"
              data-part="caption-reset"
              onClick={(event) => {
                // WebKit leaves pointer-activated buttons unfocused. Keep Escape in this menu.
                event.currentTarget.focus({ preventScroll: true });
                reset();
              }}
            >
              {useLabel("reset", "Reset")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
