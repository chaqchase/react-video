"use client";

import { Range } from "@/components/site/range";

import type { Player } from "react-video-kit/core";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { embedSource } from "react-video-kit/embeds";
import { BuilderPlayer } from "@/components/site/builder-player";
import { CheckIcon, ChevronIcon, LinkIcon, MonitorIcon, PhoneIcon, TabletIcon } from "@/components/site/icons";
import { Segmented } from "@/components/site/segmented";
import { ThemePicker } from "@/components/site/theme-picker";
import { hasPlaylist, playerKey, SOURCES, tokenStyle } from "@/lib/builder";
import { isVerticalTheme, themeClass, THEMES, type ThemeId } from "@/lib/themes";
import { CodePanel } from "./code-panel";
import { PluginOptions } from "./plugin-options";
import { BAR, DEFAULT_BAR, DEFAULTS, serializeConfig, type Aspect, type PlaygroundState, type StageWidth } from "./url-state";
import "./playground.css";

const ACCENTS = ["#ffffff", "#0a84ff", "#ff9f0a", "#30d158", "#ff375f", "#bf5af2"];
const WIDTHS: Record<StageWidth, string> = { phone: "360px", tablet: "640px", full: "100%" };
const ASPECTS: Aspect[] = ["16/9", "4/3", "1/1", "9/16"];

const DEVICES = [
  { value: "phone", title: "Phone", label: <PhoneIcon /> },
  { value: "tablet", title: "Tablet", label: <TabletIcon /> },
  { value: "full", title: "Wide", label: <MonitorIcon /> },
] as const;

function TokenSlider({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange(value: number): void;
}) {
  return (
    <label className="ios-row flex-wrap !gap-x-3 !gap-y-0">
      <span>{label}</span>
      <Range
        min={min}
        max={max}
        value={value}
        aria-label={label}
        aria-valuetext={`${value} pixels`}
        onChange={(event) => onChange(Number(event.target.value))}
        className="order-last min-w-0 w-full"
      />
      <span className="text-dim ml-auto text-sm tabular-nums">{value} px</span>
    </label>
  );
}

function ShareButton({ state }: { state: PlaygroundState }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  const share = async () => {
    const url = `${location.origin}${location.pathname}${serializeConfig(state)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      window.prompt("Copy this player link", url);
    }
  };

  return (
    <button
      type="button"
      onClick={share}
      aria-live="polite"
      aria-label={copied ? "Link copied" : "Copy link"}
      className="press bg-raised hover:bg-sunken inline-flex h-9 items-center justify-center gap-2 rounded-full px-2.5 text-sm font-medium sm:w-30"
    >
      {copied ? <CheckIcon className="text-sun" /> : <LinkIcon />}
      <span className="max-sm:hidden">{copied ? "Link copied" : "Copy link"}</span>
    </button>
  );
}

function PreviewSource({ state, update }: { state: PlaygroundState; update(change: Partial<PlaygroundState>): void }) {
  const [address, setAddress] = useState("");
  const media = state.previewUrl;
  useEffect(() => () => {
    if (media?.startsWith("blob:")) URL.revokeObjectURL(media);
  }, [media]);
  const file = (value?: File) => {
    if (!value?.type.startsWith("video/")) return;
    update({ previewId: crypto.randomUUID(), previewUrl: URL.createObjectURL(value), source: "mp4" });
    setAddress("");
  };
  const queue = hasPlaylist(state);
  return (
    <details className="bg-raised mt-3 rounded-xl px-3 py-2 text-sm">
      <summary className="cursor-pointer font-medium">Try your own video</summary>
      {queue ? <p className="py-2">Disable the playlist to try a single video.</p> : <>
        <form className="mt-3 flex gap-2" onSubmit={(event) => {
          event.preventDefault();
          const url = new URL(address);
          const source = /\.m3u8$/i.test(url.pathname) ? "hls" : /\.mpd$/i.test(url.pathname) ? "dash" : "mp4";
          const embed = embedSource(url.href);
          update({ previewId: crypto.randomUUID(), previewUrl: url.href, source,
            plugins: embed && !state.plugins.includes("embeds") ? [...state.plugins, "embeds"] : state.plugins });
        }}>
          <input className="site-field min-w-0 flex-1" type="url" pattern="https://.+" required
            aria-label="Video URL" placeholder="https://…" value={address} onChange={(event) => setAddress(event.target.value)} />
          <button type="submit" className="text-sun font-semibold">Preview</button>
        </form>
        <label className="border-line my-3 block cursor-pointer rounded-lg border border-dashed p-3 text-center focus-within:ring-2"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => { event.preventDefault(); file(event.dataTransfer.files[0]); }}>
          Choose or drop a video
          <input type="file" accept="video/*" className="sr-only" onChange={(event) => {
            file(event.target.files?.[0]);
            event.target.value = "";
          }} />
        </label>
        <p className="text-dim text-xs">Preview only. Links and code omit your media. Local files stay in your browser.</p>
        {media && <button type="button" className="text-sun mt-2" onClick={() => {
          update({ previewUrl: undefined }); setAddress("");
        }}>Use sample video</button>}
      </>}
    </details>
  );
}

function Diagnostics({ player }: { player: Player }) {
  const { media } = useSyncExternalStore(player.subscribe, player.getState, player.getInitialState);
  return (
    <div className="mt-2 flex flex-col gap-2 tabular-nums">
      <p>{media.provider ?? "Loading"} · {media.status} · {media.timeline.kind} · {media.rate}×</p>
      <p>{media.paused ? "Paused" : "Playing"} · {media.muted ? "Muted" : "Sound on"}</p>
      <div className="flex flex-wrap gap-3 font-mono text-xs">
        <button type="button" onClick={() => media.paused ? void player.commands.play() : player.commands.pause()}>
          {media.paused ? "play()" : "pause()"}
        </button>
        <button type="button" onClick={() => player.commands.setMuted(!media.muted)}>setMuted({String(!media.muted)})</button>
        <button type="button" disabled={media.timeline.kind !== "vod"} onClick={() => player.commands.seek(0)}>seek(0)</button>
      </div>
    </div>
  );
}

function PreviewCanvas({ state, onPlayer }: { state: PlaygroundState; onPlayer: (player: Player | null) => void }) {
  const key = playerKey(state);
  const box = useRef<HTMLDivElement>(null);
  const dimensions = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const frame = box.current?.querySelector(".rv-root");
    if (!frame) return;
    const stage = box.current;
    const bounds = stage?.parentElement;
    if (!stage || !bounds) return;
    const observer = new ResizeObserver(() => {
      if (!dimensions.current) return;
      // Keep the frame ratio intact when the available space is narrower
      // than the smallest playable layout. Measure only the visible frame.
      const scale = Math.min(1, bounds.clientHeight / stage.offsetHeight);
      stage.style.scale = scale < 1 ? String(scale) : "";
      const { width, height } = frame.getBoundingClientRect();
      dimensions.current.textContent = `${Math.round(width)} × ${Math.round(height)}`;
    });
    observer.observe(frame);
    observer.observe(stage);
    observer.observe(bounds);
    return () => observer.disconnect();
  }, [key]);

  const aspect = !hasPlaylist(state) && state.source === "vertical" ? "9/16" : state.aspect;
  const room = state.plugins.includes("transcript") ? "100cqh - min(160px, 40cqh)" : "100cqh";
  return (
    <div className="studio-canvas">
      <div className="studio-bounds">
        <div
          ref={box}
          className="studio-player"
          style={{ width: WIDTHS[state.width], maxWidth: `min(100cqw, max(280px, (${room}) * ${aspect}))` }}
        >
          <BuilderPlayer
            onPlayer={onPlayer}
            config={state}
            style={{ ...tokenStyle(state.tokens), aspectRatio: aspect }}
            className={`[&:not([data-ambient])]:shadow-raised ${themeClass(state.theme) ?? ""}`}
          />
        </div>
      </div>
      <div className="text-dim relative flex items-center justify-center gap-3 text-xs">
        {THEMES.find(({ id }) => id === state.theme)?.label}
        <span className="bg-line-strong size-1 rounded-full" />
        {hasPlaylist(state) ? "Playlist" : state.previewUrl ? "Custom" : SOURCES.find(({ id }) => id === state.source)?.label}
        <span className="bg-line-strong size-1 rounded-full" />
        <span ref={dimensions} className="tabular-nums" />
      </div>
    </div>
  );
}

/** Everything lives in the URL, so a link reproduces exactly this player. */
export function Playground({ initial }: { initial: PlaygroundState }) {
  const [state, setState] = useState(initial);
  const [player, setPlayer] = useState<Player | null>(null);
  const [inspect, setInspect] = useState(false);
  const queue = hasPlaylist(state);
  const bar = state.bar ?? DEFAULT_BAR;
  const scrollArea = useRef<HTMLDivElement>(null);
  const pluginList = useRef<HTMLElement>(null);
  const [atPlugins, setAtPlugins] = useState(false);
  const [resetCount, setResetCount] = useState(0);
  const update = (partial: Partial<PlaygroundState>) => setState((current) => ({ ...current, ...partial }));
  // Only swap the built-in sample when entering or leaving a vertical theme.
  const chooseTheme = (theme: ThemeId) =>
    setState((current) => ({
      ...current,
      theme,
      source: current.previewUrl || hasPlaylist(current)
        ? current.source
        : isVerticalTheme(theme) && current.source === "mp4"
          ? "vertical"
          : !isVerticalTheme(theme) && isVerticalTheme(current.theme) && current.source === "vertical"
            ? "mp4"
            : current.source,
    }));

  useEffect(() => {
    const timer = setTimeout(() => {
      history.replaceState(null, "", `${location.pathname}${serializeConfig(state)}`);
    }, 200);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <div className="studio" data-square={state.aspect === "1/1" && state.source !== "vertical"} data-portrait={(!queue && state.source === "vertical") || state.aspect === "9/16"} data-reading={state.plugins.includes("transcript")}>
      <h1 className="sr-only">Playground</h1>
      <section aria-label="Preview" className="studio-preview">
        <div className="studio-toolbar">
          <h2 className="text-[15px] font-semibold tracking-[-0.02em] sm:text-[20px]">Live preview</h2>
          <div className="flex gap-3">
            <Segmented
              label="Stage width"
              size="sm"
              className="max-sm:hidden [&>button]:px-2.5"
              options={DEVICES}
              value={state.width}
              onChange={(width) => update({ width })}
            />
            {(queue || state.source !== "vertical") && (
              <Segmented
                label="Frame aspect"
                size="sm"
                className="[&>button]:px-2 sm:[&>button]:px-3"
                options={ASPECTS.map((value) => ({ value, label: value.replace("/", ":") }))}
                value={state.aspect}
                onChange={(aspect) => update({ aspect })}
              />
            )}
          </div>
          <ShareButton state={state} />
        </div>
        <PreviewCanvas state={state} onPlayer={setPlayer} />
      </section>
      <CodePanel state={state} />
      <aside aria-label="Plugins and options" className="studio-panel studio-options">
        <div className="studio-toolbar">
          <Segmented
            label="Configuration"
            value={atPlugins ? "plugins" : "player"}
            options={[
              { value: "player" as const, label: "Player" },
              { value: "plugins" as const, label: "Plugins" },
            ]}
            className="w-52 [&>button]:flex-1"
            onChange={(section) =>
              scrollArea.current?.scrollTo(0, section === "player" ? 0 : (pluginList.current?.offsetTop ?? 0))
            }
          />
          <button
            type="button"
            onClick={() => {
              setState(DEFAULTS);
              setAtPlugins(false);
              setResetCount((count) => count + 1);
            }}
            className="press text-sun hover:underline h-10 px-1 text-sm"
          >
            Reset
          </button>
        </div>
        <div
          key={resetCount}
          className="studio-scroll"
          ref={scrollArea}
          onScroll={(event) => {
            const area = event.currentTarget;
            const end = area.scrollHeight - area.clientHeight;
            setAtPlugins(area.scrollTop >= Math.min(pluginList.current?.offsetTop ?? end, end) - 1);
          }}
        >
          <h2 className="sr-only">Player configuration</h2>
          <section className="flex flex-col gap-5 px-5 pt-3 pb-6">
            <div>
              <h3 className="mb-2.5 text-[15px] font-semibold">Source</h3>
              {queue ? (
                <p className="bg-raised rounded-xl p-3 text-sm">
                  Playlist controls the video source. Disable Playlist and Episodes to use a single video.
                </p>
              ) : <Segmented
                label="Source"
                size="sm"
                className="w-full [&>button]:h-8 [&>button]:flex-1 [&>button]:px-1"
                options={SOURCES.map(({ id, label }) => ({ value: id, label: id === "vertical" ? "Vertical" : label }))}
                value={state.source}
                onChange={(source) => update({ source, previewUrl: undefined })}
              />}
              {!queue && state.aspect === "9/16" && state.source !== "vertical" && (
                <p className="text-dim mt-2 text-xs">
                  Frame aspect keeps the whole video visible.{" "}
                  <button type="button" className="text-sun font-semibold"
                    onClick={() => update({ source: "vertical", previewUrl: undefined })}>Use vertical sample</button>
                </p>
              )}
              <PreviewSource state={state} update={update} />
              <details className="bg-raised mt-2 rounded-xl px-3 py-2 text-sm">
                <summary className="cursor-pointer font-medium">Starter templates</summary>
                <p className="text-dim my-2 text-xs">Replace the current setup with a sample player.</p>
                <div className="flex flex-wrap gap-3">
                  {[
                    { name: "Cinema", plugins: ["fit", "theater", "media-session", "persistence"] },
                    { name: "Course", plugins: ["transcript", "caption-style", "bookmarks", "persistence"] },
                    { name: "Shorts", plugins: ["autoplay", "screen-lock", "fit"], source: "vertical" as const },
                    { name: "Live", plugins: ["stats", "media-session"], source: "live" as const },
                  ].map(({ name, plugins, source }) => (
                    <button key={name} type="button" className="press text-sun bg-sun-soft rounded-full px-3 py-1.5 text-[13px] font-medium" onClick={() => setState({
                      ...DEFAULTS, source: source ?? "mp4", touch: source === "vertical", feed: source === "vertical",
                      plugins: [...DEFAULTS.plugins.filter(id => source !== "live" || id !== "speed"), ...plugins],
                    })}>{name}</button>
                  ))}
                </div>
              </details>
              <details className="bg-raised mt-2 rounded-xl px-3 py-2 text-sm" onToggle={event => setInspect(event.currentTarget.open)}>
                <summary className="cursor-pointer font-medium">Playback diagnostics</summary>
                {inspect && player && <Diagnostics player={player} />}
              </details>
              {state.plugins.some((id) => ["gestures", "autoplay", "speed"].includes(id)) && (
                <div className="ios-list mt-3">
                  {state.plugins.includes("speed") && (
                    <label className="ios-row cursor-pointer justify-between text-sm">
                      Speed grid on small screens
                      <input className="site-toggle" type="checkbox" checked={!!state.speedGrid}
                        onChange={(event) => update({ speedGrid: event.target.checked })} />
                    </label>
                  )}
                  {state.plugins.includes("gestures") && (
                    <label className="ios-row cursor-pointer justify-between text-sm">
                      <span>Swipe to seek and hold for 2×{state.plugins.includes("fit") && ", pinch to zoom"}</span>
                      <input className="site-toggle" type="checkbox" checked={!!state.touch}
                        onChange={(event) => update({ touch: event.target.checked })} />
                    </label>
                  )}
                  {state.plugins.includes("autoplay") && (
                    <label className="ios-row cursor-pointer justify-between text-sm">
                      Autoplay at 65% visibility
                      <input className="site-toggle" type="checkbox" checked={!!state.feed}
                        onChange={(event) => update({ feed: event.target.checked })} />
                    </label>
                  )}
                </div>
              )}
            </div>
            <div>
              <h3 className="mb-2.5 text-[15px] font-semibold">Layout</h3>
              <Segmented
                label="Layout"
                className="w-full [&>button]:flex-1"
                options={[
                  { value: "complete" as const, label: "Complete" },
                  { value: "minimal" as const, label: "Minimal" },
                ]}
                value={state.layout}
                onChange={(layout) => update({ layout })}
              />
              {state.layout === "minimal" && (
                <div className="ios-list mt-3" aria-label="Arrange controls" role="group">
                  {[...bar, ...BAR.filter((item) => !bar.includes(item))].map((name, index) => {
                    const visible = bar.includes(name);
                    const move = (offset: number) => {
                      const next = bar.filter((item) => item !== name);
                      next.splice(index + offset, 0, name);
                      update({ bar: next });
                    };
                    return (
                      <div className="ios-row text-sm" key={name}>
                        <label className="flex flex-1 items-center gap-2">
                          <input className="site-check" type="checkbox" checked={visible} disabled={name === "PlayPause"}
                            onChange={() => update({ bar: visible ? bar.filter((item) => item !== name) : [...bar, name] })} />
                          {name === "PlayPause" ? "Play / Pause" : name}
                        </label>
                        {visible && <>
                          <button type="button" className="press hover:bg-hover grid size-8 place-items-center rounded-full disabled:opacity-30" aria-label={`Move ${name} left`} disabled={!index} onClick={() => move(-1)}><ChevronIcon className="rotate-180" /></button>
                          <button type="button" className="press hover:bg-hover grid size-8 place-items-center rounded-full disabled:opacity-30" aria-label={`Move ${name} right`} disabled={index === bar.length - 1} onClick={() => move(1)}><ChevronIcon /></button>
                        </>}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
          <section className="px-5 pb-4">
            <h2 className="mb-2.5 text-[15px] font-semibold">Appearance</h2>
            <div className="ios-list">
              <ThemePicker compact value={state.theme} onChange={chooseTheme} />
              <div className="ios-row flex-wrap">
                Accent color
                <span className="text-dim ml-auto text-sm">
                  {state.theme !== "default" && state.tokens.accent === DEFAULTS.tokens.accent
                    ? "Theme default"
                    : state.tokens.accent.toUpperCase()}
                </span>
                <div
                  role="radiogroup"
                  aria-label="Accent"
                  className="mb-2 flex w-full items-center justify-between gap-2"
                >
                  {ACCENTS.map((accent) => (
                    <button
                      key={accent}
                      type="button"
                      role="radio"
                      aria-checked={state.tokens.accent === accent}
                      aria-label={`Accent ${accent}`}
                      onClick={() => update({ tokens: { ...state.tokens, accent } })}
                      style={{ background: accent }}
                      className={`press size-6 rounded-full ring-offset-2 ring-offset-[var(--site-raised)] ${
                        state.tokens.accent === accent ? "ring-sun ring-2" : "ring-line-strong ring-1"
                      }`}
                    />
                  ))}
                  <label className="press border-line-strong relative focus-within:ring-2 focus-within:ring-sun grid size-6 cursor-pointer place-items-center overflow-hidden rounded-full border bg-[conic-gradient(red,yellow,lime,aqua,blue,magenta,red)]">
                    <span className="sr-only">Custom accent</span>
                    <input
                      type="color"
                      value={state.tokens.accent}
                      onChange={(event) => update({ tokens: { ...state.tokens, accent: event.target.value } })}
                      className="absolute inset-0 cursor-pointer opacity-0"
                    />
                  </label>
                </div>
              </div>
              <TokenSlider
                label="Radius"
                value={state.tokens.radius}
                min={0}
                max={36}
                onChange={(radius) => update({ tokens: { ...state.tokens, radius } })}
              />
              <TokenSlider
                label="Blur"
                value={state.tokens.blur}
                min={0}
                max={48}
                onChange={(blur) => update({ tokens: { ...state.tokens, blur } })}
              />
              <TokenSlider
                label="Control size"
                value={state.tokens.control}
                min={28}
                max={48}
                onChange={(control) => update({ tokens: { ...state.tokens, control } })}
              />
            </div>
          </section>
          <PluginOptions
            ref={pluginList}
            source={queue ? "mp4" : state.source}
            plugins={state.plugins}
            onChange={(plugins) => update({ plugins })}
          />
        </div>
      </aside>
    </div>
  );
}
