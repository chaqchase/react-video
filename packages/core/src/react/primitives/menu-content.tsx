"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { usePlayer } from "../context";
import { mergeRefs, useNodeRef } from "./as-child";
import { useMenu } from "./menu-context";
import { usePresence } from "./use-presence";

const TYPEAHEAD_RESET_MS = 500;
/** Gap between the menu and the opposite edge of the player. */
const ROOM_MARGIN = 14;
const ITEM_SELECTOR = '[role^="menuitem"]:not([aria-disabled="true"])';

function itemsIn(panel: Element | null | undefined) {
  return panel ? [...panel.querySelectorAll<HTMLElement>(ITEM_SELECTOR)] : [];
}

export interface MenuContentProps extends HTMLAttributes<HTMLDivElement> {
  /** The rows at the top level of the menu. */
  children?: ReactNode;
}

export const MenuContent = forwardRef<HTMLDivElement, MenuContentProps>(
  function MenuContent({ children, onKeyDown, ...props }, ref) {
    const player = usePlayer();
    const menu = useMenu();
    const mounted = usePresence(menu.open);
    const content = useRef<HTMLDivElement | null>(null);
    const typed = useRef({ text: "", at: 0 });
    const { open, setOpen, view, setView, trigger, setPanelHost } = menu;
    const panelHost = useNodeRef<HTMLElement>(setPanelHost);
    /** The row to refocus when returning from a submenu. */
    const returnTo = useRef<HTMLElement | null>(null);

    const activePanel = useCallback(
      () =>
        content.current?.querySelector<HTMLElement>(
          `[data-part="menu-panel"][data-active]`,
        ) ?? null,
      [],
    );

    // Size to the active panel so drilling in and out animates, and move focus into it.
    useEffect(() => {
      if (!open) return;
      const panel = activePanel();
      const element = content.current;
      if (!panel || !element) return;
      const root = player.root();
      if (!root) return;
      const captions = root.querySelector<HTMLElement>(
        '[data-part="captions"]',
      );

      // The entrance scales about the anchored edge. Measure that edge in
      // layout pixels so a scaled preview uses the same clearance as fullscreen.
      const fit = () => {
        const frame = root.getBoundingClientRect();
        if (!frame.height) return;
        const scale = frame.height / root.offsetHeight;
        const style = element.style;
        const fromTop =
          getComputedStyle(element).getPropertyValue("--rv-menu-from-top");
        const edge = (box: DOMRect) =>
          (fromTop ? frame.bottom - box.top : box.bottom - frame.top) / scale;
        style.marginBlock = "";
        const anchor = edge(element.getBoundingClientRect());
        let room = anchor - ROOM_MARGIN;
        if (
          captions?.offsetHeight &&
          !root.matches('[data-letterbox]:not([data-fit="cover"])')
        ) {
          const cue = captions.getBoundingClientRect();
          const end = edge(cue);
          const start = end - cue.height / scale - 8;
          if (anchor - end - 8 > start - ROOM_MARGIN) {
            room = anchor - end - 8;
          } else if (start < anchor) {
            style[fromTop ? "marginBlockStart" : "marginBlockEnd"] =
              anchor - start + "px";
            room = start - ROOM_MARGIN;
          }
        }
        // Keep the options reachable when a cue leaves too little room for a heading.
        panel.toggleAttribute("data-short", room < 132);
        style.setProperty("--rv-menu-room", Math.max(44, room) + "px");
        style.height = panel.offsetHeight + "px";
      };
      fit();
      const items = itemsIn(panel);
      const row = view === null ? returnTo.current : null;
      const target =
        (row?.isConnected ? row : null) ??
        items.find((item) => item.getAttribute("aria-checked") === "true") ??
        items[0];
      target?.focus({ preventScroll: true });
      const list = target?.closest<HTMLElement>('[data-part="menu-list"]');
      if (target && list) {
        const row = target.getBoundingClientRect();
        list.scrollTop += row.top - list.getBoundingClientRect().top - (list.clientHeight - row.height) / 2;
      }
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(fit);
      observer.observe(root);
      if (captions) observer.observe(captions);
      observer.observe(panel);
      const position = new MutationObserver(fit);
      position.observe(root, {
        attributeFilter: ["data-caption-top", "data-letterbox", "data-fit"],
      });
      captions?.addEventListener("transitionend", fit);
      return () => {
        observer.disconnect();
        position.disconnect();
        captions?.removeEventListener("transitionend", fit);
      };
    }, [activePanel, open, player, view]);

    useEffect(() => {
      if (!open) return;
      const onPointerDown = (event: PointerEvent) => {
        const target = event.target as Node;
        if (content.current?.contains(target) || trigger.contains(target))
          return;
        setOpen(false, false);
      };
      document.addEventListener("pointerdown", onPointerDown);
      return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [open, setOpen, trigger]);

    const goBack = () => {
      setView(null);
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(event);
      const items = itemsIn(activePanel());
      const active = document.activeElement as HTMLElement;
      const index = items.indexOf(active);
      const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
      const back = rtl ? "ArrowRight" : "ArrowLeft";
      const forward = rtl ? "ArrowLeft" : "ArrowRight";
      let handled = true;

      if (event.key === "ArrowDown") {
        items[(index + 1) % items.length]?.focus();
      } else if (event.key === "ArrowUp") {
        items[(index - 1 + items.length) % items.length]?.focus();
      } else if (event.key === "Home") {
        items[0]?.focus();
      } else if (event.key === "End") {
        items[items.length - 1]?.focus();
      } else if (event.key === "Escape") {
        if (view !== null) goBack();
        else setOpen(false);
      } else if (event.key === back) {
        if (view !== null) goBack();
      } else if (event.key === forward) {
        if (
          active?.hasAttribute("data-sub") ||
          active?.getAttribute("aria-haspopup") === "menu"
        )
          active.click();
      } else if (event.key === "Tab") {
        // Let focus move on naturally, without pulling it back to the trigger.
        setOpen(false, false);
        return;
      } else if (
        event.key.length === 1 &&
        !event.ctrlKey &&
        !event.metaKey &&
        event.key !== " "
      ) {
        const now = Date.now();
        const text =
          now - typed.current.at > TYPEAHEAD_RESET_MS
            ? event.key
            : typed.current.text + event.key;
        typed.current = { text: text.toLowerCase(), at: now };
        items
          .find((item) =>
            item.textContent
              ?.trim()
              .toLowerCase()
              .startsWith(typed.current.text),
          )
          ?.focus();
      } else {
        handled = false;
      }
      if (handled) {
        event.preventDefault();
        // Hotkeys on the player mustn't also act on keys the menu used.
        event.stopPropagation();
      }
    };

    if (!mounted) return null;

    return (
      <div
        ref={mergeRefs(content, ref)}
        id={menu.id}
        data-part="menu-content"
        data-state={open ? "open" : "closed"}
        data-view={view ?? "root"}
        onKeyDown={handleKeyDown}
        onFocusCapture={(event) => {
          // Remember the row in the top level for when a submenu closes.
          if (view === null) returnTo.current = event.target as HTMLElement;
        }}
        {...props}
      >
        <div ref={panelHost} data-part="menu-panels">
          <div
            role="menu"
            aria-labelledby={`${menu.id}-trigger`}
            data-part="menu-panel"
            data-active={view === null ? "" : undefined}
            data-root=""
            aria-hidden={view === null ? undefined : true}
          >
            <div data-part="menu-list">{children}</div>
          </div>
        </div>
      </div>
    );
  },
);
MenuContent.displayName = "Video.MenuContent";
