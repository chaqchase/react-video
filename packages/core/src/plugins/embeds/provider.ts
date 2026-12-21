import type { LoadRequest, Provider, Sink } from "../../core/types";
import { embedSource } from "./index";

type Service = "youtube" | "vimeo";
interface YouTube {
  getDuration(): number;
  getCurrentTime(): number;
  playVideo(): void;
  pauseVideo(): void;
  seekTo(time: number, allow: boolean): void;
  setPlaybackRate(rate: number): void;
  setVolume(volume: number): void;
  mute(): void;
  unMute(): void;
  destroy(): void;
}
interface Vimeo {
  ready(): Promise<void>;
  getDuration(): Promise<number>;
  play(): Promise<void>;
  pause(): Promise<void>;
  setCurrentTime(time: number): Promise<number>;
  setPlaybackRate(rate: number): Promise<number>;
  setVolume(volume: number): Promise<number>;
  on(event: string, handler: (data: { seconds: number }) => void): void;
  destroy(): Promise<void>;
}
type Libraries = {
  YT?: { Player: new (element: HTMLElement, options: {
    videoId: string;
    width: string;
    height: string;
    playerVars: { playsinline: number; origin: string };
    events: { onReady(): void; onError(): void; onStateChange(event: { data: number }): void };
  }) => YouTube };
  Vimeo?: { Player: new (host: HTMLElement, options: { id: number; responsive: boolean }) => Vimeo };
};

const sdk = globalThis as Libraries;
const loading = new Map<Service, Promise<void>>();

function library(name: Service) {
  const available = () => name === "youtube" ? sdk.YT?.Player : sdk.Vimeo?.Player;
  if (available()) return Promise.resolve();
  const existing = loading.get(name);
  if (existing) return existing;
  const url = name === "youtube" ? "https://www.youtube.com/iframe_api" : "https://player.vimeo.com/api/player.js";
  const promise = new Promise<void>((resolve, reject) => {
    const found = document.querySelector<HTMLScriptElement>(`script[src="${url}"]`);
    const script = found ?? document.createElement("script");
    // YouTube loads a second script. Leave the host page's global callback alone.
    const poll = setInterval(() => { if (available()) finish(true); }, 50);
    const timeout = setTimeout(() => finish(false), 15000);
    const fail = () => finish(false);
    function finish(ok: boolean) {
      clearInterval(poll);
      clearTimeout(timeout);
      script.removeEventListener("error", fail);
      if (ok) resolve();
      else {
        if (!found) script.remove();
        reject(new Error("Unable to load " + name + " SDK"));
      }
    }
    script.addEventListener("error", fail);
    if (!found) {
      script.src = url;
      document.head.append(script);
    }
  }).finally(() => loading.delete(name));
  loading.set(name, promise);
  return promise;
}

export function providerFor(name: Service): new () => Provider {
  return class implements Provider {
    readonly name = name;
    private host = document.createElement("div");
    private sink!: Sink;
    private yt?: YouTube;
    private vimeo?: Vimeo;
    private elapsed = 0;
    private disposed = false;
    private ready = false;
    private volume = 1;
    private muted = false;
    private rate = 1;
    private pending = false;
    private position?: number;

    attach(element: HTMLVideoElement | null, sink: Sink) {
      if (!element?.parentElement) throw new Error("Missing embed container");
      this.sink = sink;
      this.host.dataset.part = "embed";
      element.after(this.host);
    }

    async load(request: LoadRequest, signal: AbortSignal) {
      const source = embedSource(request.source.src);
      if (!source) throw new Error("Invalid embed URL");
      try {
        await library(name);
        if (signal.aborted) return;
        await new Promise<void>((resolve, reject) => {
          const timeout = setTimeout(() => fail(), 15000);
          const done = () => { clearTimeout(timeout); resolve(); };
          const fail = () => {
            clearTimeout(timeout);
            if (this.disposed) return;
            if (!this.ready) reject(new Error(name + " video unavailable"));
            else {
              this.host.remove();
              this.sink.error({ code: "embed-playback", fatal: true, message: name + " playback failed" });
            }
          };
          signal.addEventListener("abort", done, { once: true });
          if (name === "youtube" && sdk.YT) {
            const target = document.createElement("div");
            this.host.append(target);
            this.yt = new sdk.YT.Player(target, {
              videoId: source.id, width: "100%", height: "100%",
              playerVars: { playsinline: 1, origin: location.origin },
              events: {
                onReady: done,
                onError: fail,
                onStateChange: ({ data }) => {
                  if (this.disposed) return;
                  const duration = this.yt?.getDuration();
                  if (duration) this.sink.update({ duration });
                  if (data === 1) this.started();
                  else if (data === 0 || data === 2) this.stopped(data === 0);
                  else this.sink.update({ waiting: data === 3 });
                },
              },
            });
          } else if (sdk.Vimeo) {
            const player = new sdk.Vimeo.Player(this.host, { id: Number(source.id), responsive: true });
            this.vimeo = player;
            player.on("timeupdate", ({ seconds }) => { this.elapsed = seconds; });
            player.on("play", () => this.started());
            player.on("pause", () => this.stopped(false));
            player.on("ended", () => this.stopped(true));
            player.on("error", fail);
            void player.ready().then(() => player.getDuration()).then((duration) => {
              this.duration = duration;
              done();
            }, fail);
          } else fail();
        });
        if (signal.aborted) return;
        this.ready = true;
        this.sink.update({ status: "ready", duration: this.yt?.getDuration() || this.duration });
        if (this.muted || this.volume !== 1) this.setVolume(this.volume, this.muted);
        if (this.rate !== 1) this.setRate(this.rate);
        const initial = this.position ?? request.startTime;
        if (initial !== undefined) this.seek(initial);
        if (this.pending) await this.play();
      } catch (error) {
        this.host.remove();
        throw error;
      }
    }
    private duration = 0;
    private started() { this.sink.update({ paused: false, started: true, ended: false, waiting: false }); }
    private stopped(ended: boolean) { this.sink.update({ paused: true, ended, waiting: false }); }
    get time() { return this.ready && this.yt ? this.yt.getCurrentTime() : this.elapsed; }
    async play() {
      if (!this.ready) { this.pending = true; return; }
      this.yt?.playVideo();
      await this.vimeo?.play();
    }
    pause() {
      this.pending = false;
      if (!this.ready) return;
      this.yt?.pauseVideo();
      void this.vimeo?.pause().catch(() => {});
    }
    seek(time: number) {
      this.position = time;
      if (!this.ready) return;
      this.elapsed = time;
      this.yt?.seekTo(time, true);
      void this.vimeo?.setCurrentTime(time).catch(() => {});
    }
    setVolume(volume: number, muted: boolean) {
      this.volume = volume;
      this.muted = muted;
      if (!this.ready) return;
      this.yt?.setVolume(volume * 100);
      if (muted) this.yt?.mute();
      else this.yt?.unMute();
      void this.vimeo?.setVolume(muted ? 0 : volume).catch(() => {});
    }
    setRate(rate: number) {
      this.rate = rate;
      if (!this.ready) return;
      this.yt?.setPlaybackRate(rate);
      void this.vimeo?.setPlaybackRate(rate).catch(() => {});
    }
    destroy() {
      this.disposed = true;
      this.yt?.destroy();
      void this.vimeo?.destroy().catch(() => {});
      this.host.remove();
    }
  };
}
