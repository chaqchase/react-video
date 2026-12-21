"use client";

import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { CheckIcon, ChevronIcon } from "./icons";
import { THEMES, type ThemeId } from "@/lib/themes";
// A picker's whole point is to show them all, so it brings their styles along.
import "react-video-kit/themes/disney.css";
import "react-video-kit/themes/hulu.css";
import "react-video-kit/themes/instagram.css";
import "react-video-kit/themes/max.css";
import "react-video-kit/themes/minimal.css";
import "react-video-kit/themes/netflix.css";
import "react-video-kit/themes/prime.css";
import "react-video-kit/themes/spotify.css";
import "react-video-kit/themes/tiktok.css";
import "react-video-kit/themes/twitch.css";
import "react-video-kit/themes/udemy.css";
import "react-video-kit/themes/vimeo.css";
import "react-video-kit/themes/youtube.css";

interface ThemePickerProps {
  value: ThemeId;
  onChange: (theme: ThemeId) => void;
  className?: string;
  compact?: boolean;
}

function ThemeSelect({ value, onChange }: ThemePickerProps) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLUListElement>(null);
  const selected = THEMES.findIndex((theme) => theme.id === value);
  const [active, setActive] = useState<number | null>(null);
  const open = active !== null;
  const [keyboard, setKeyboard] = useState(false);
  const search = useRef({ prefix: "", time: 0 });

  // The settings list clips its contents. Position the menu outside it, on the roomier side.
  useLayoutEffect(() => {
    const button = trigger.current;
    const list = menu.current;
    if (!open || !button || !list) return;
    const rect = button.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom;
    const above = below < 370 && rect.top > below;
    list.style.width = `${Math.min(252, rect.width)}px`;
    list.style.left = `${rect.right - list.offsetWidth}px`;
    list.style.maxHeight = `${Math.min(354, (above ? rect.top : below) - 16)}px`;
    list.style[above ? "bottom" : "top"] = `${(above ? window.innerHeight - rect.top : rect.bottom) + 6}px`;
    list.style.transformOrigin = above ? "bottom right" : "top right";

    const close = () => setActive(null);
    const outside = (event: Event) => {
      if (event.target instanceof Node && !button.contains(event.target) && !list.contains(event.target)) close();
    };
    // A scroll queued while revealing the trigger can arrive after the menu opens.
    // Only dismiss when scrolling actually moves its anchor.
    const onScroll = () => {
      const position = button.getBoundingClientRect();
      if (Math.abs(position.top - rect.top) > 1 || Math.abs(position.left - rect.left) > 1) close();
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside);
    document.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (active !== null) menu.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const choose = (theme: ThemeId) => {
    onChange(theme);
    setActive(null);
    trigger.current?.focus({ preventScroll: true });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const { key } = event;
    if (key === "ArrowDown") setActive(active === null ? selected : Math.min(active + 1, THEMES.length - 1));
    else if (key === "ArrowUp") setActive(active === null ? selected : Math.max(0, active - 1));
    else if (key === "Home") setActive(0);
    else if (key === "End") setActive(THEMES.length - 1);
    else if (key === "Escape" && open) setActive(null);
    else if (key === "Tab") {
      setActive(null);
      return;
    } else if (key === "Enter" || key === " ") {
      if (active === null) setActive(selected);
      else choose(THEMES[active]!.id);
    } else if (key.length === 1) {
      const time = performance.now();
      const prefix = (time - search.current.time < 600 ? search.current.prefix : "") + key.toLowerCase();
      search.current = { prefix, time };
      const match = THEMES.findIndex((theme) => theme.label.toLowerCase().startsWith(prefix));
      if (match >= 0) setActive(match);
    } else return;
    setKeyboard(true);
    event.preventDefault();
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        role="combobox"
        aria-label="Player theme"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        className="ios-row hover:bg-hover w-full rounded-t-[20px] focus-visible:-outline-offset-2"
        onClick={() => {
          setKeyboard(false);
          setActive(open ? null : selected);
        }}
        onKeyDown={onKeyDown}
      >
        Theme
        <span className="text-dim ml-auto inline-flex items-center gap-1.5">
          {THEMES[selected]?.label}
          <ChevronIcon
            className={`transition-transform motion-reduce:transition-none ${open ? "-rotate-90" : "rotate-90"}`}
          />
        </span>
      </button>
      {open &&
        createPortal(
          <ul
            id={id}
            ref={menu}
            data-keyboard={keyboard}
            onPointerMove={() => setKeyboard(false)}
            role="listbox"
            aria-label="Player theme"
            className="theme-menu"
          >
            {THEMES.map((theme, index) => (
              <li
                key={theme.id}
                role="option"
                id={`${id}-${index}`}
                aria-selected={theme.id === value}
                data-active={active === index}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(theme.id)}
                className="flex min-h-10 cursor-pointer items-center gap-2 rounded-[12px] px-3 text-[15px] pointer-coarse:min-h-11"
              >
                <span className="text-sun size-4">{theme.id === value && <CheckIcon />}</span>
                {theme.label}
              </li>
            ))}
          </ul>,
          document.body
        )}
    </>
  );
}

/** The home page has space to show the themes side by side. */
export function ThemePicker({ value, onChange, className = "", compact }: ThemePickerProps) {
  if (compact) return <ThemeSelect value={value} onChange={onChange} />;

  return (
    <div role="group" aria-label="Player theme" className={`flex flex-wrap gap-1.5 ${className}`}>
      {THEMES.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => onChange(id)}
          className={`press h-8 rounded-full px-3.5 text-[13px] font-medium transition-colors duration-200 ${
            value === id ? "bg-[var(--site-thumb)] text-text" : "text-dim hover:text-text bg-[var(--site-segment)]"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
