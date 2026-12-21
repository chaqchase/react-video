"use client";

import { useState } from "react";
import { AnimatedNumber } from "@/components/site/animated-number";
import { CopyButton } from "@/components/site/copy-button";
import { GeneratedCode } from "@/components/site/generated-code";
import { CodeIcon, CloseIcon } from "@/components/site/icons";
import { Install } from "@/components/site/install";
import { Segmented } from "@/components/site/segmented";
import { exportProject } from "@/lib/export-project";
import { estimateSize, generateCode, generateCss, installed } from "@/lib/builder";
import { kb, standalone, STYLES } from "@/lib/sizes";
import type { PlaygroundState } from "./url-state";

type CodeTab = "player" | "styles" | "install";

function ExportProject({ state }: { state: PlaygroundState }) {
  const { files, dependencies } = exportProject(state);
  return (
    <form action="https://stackblitz.com/run" target="_blank" rel="noopener noreferrer" method="post" className="mt-3">
      <input type="hidden" name="project[template]" value="create-react-app" />
      <input type="hidden" name="project[title]" value="React Video Kit" />
      <input type="hidden" name="project[dependencies]" value={JSON.stringify(dependencies)} />
      {Object.entries(files).map(([path, content]) => (
        <input key={path} type="hidden" name={`project[files][${path}]`} value={content} />
      ))}
      <button type="submit" className="bg-raised hover:bg-hover rounded-full px-4 py-2 text-sm">Open in StackBlitz ↗</button>
      <p className="text-dim mt-2 text-xs">Requires react-video-kit 4.1 or later. Uses public samples. Replace placeholders for embeds and ads. Private preview media stays out of the project.</p>
    </form>
  );
}

export function CodePanel({ state }: { state: PlaygroundState }) {
  const [tab, setTab] = useState<CodeTab>("player");
  const [open, setOpen] = useState(false);
  const plugins = installed(state);
  const usesHls = plugins.some(({ id }) => id === "hls");
  const usesDash = plugins.some(({ id }) => id === "dash");
  const extra = [usesHls && "hls.js", usesDash && "dashjs"].filter(Boolean).join(" ");
  const code = tab === "player" ? generateCode(state) : generateCss(state.tokens);
  const label = tab === "player" ? "Copy Player.tsx" : "Copy styles";
  const css = STYLES + (standalone[`themes/${state.theme}.css`] ?? 0);

  return (
    <aside aria-label="Generated code" className="studio-output" data-open={open}>
      <div className="flex h-14 items-center justify-between gap-2 px-4 sm:h-20 sm:px-8">
        <div
          className="text-dim flex items-center gap-2 text-xs tabular-nums sm:gap-3 sm:text-[13px]"
          aria-live="polite"
        >
          <div className="flex items-baseline gap-1.5 sm:gap-2">
            <AnimatedNumber
              value={estimateSize(state)}
              format={kb}
              className="site-numeral text-text text-sm sm:text-[24px]"
            />
            <span className="max-sm:hidden">JavaScript</span>
            <span className="sm:hidden">JS</span>
          </div>
          <span className="bg-line-strong mx-1 h-4 w-px sm:mx-2" />
          <div className="flex items-baseline gap-1.5 sm:gap-2">
            <span className="site-numeral text-text text-sm sm:text-[24px]">{kb(css)}</span>
            CSS
          </div>
        </div>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="generated-files"
          onClick={() => setOpen(!open)}
          className="press bg-button text-on-button inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm whitespace-nowrap hover:bg-[var(--site-button-hover)] sm:h-10 sm:px-5 sm:text-[15px]"
        >
          {open ? <CloseIcon className="max-sm:hidden" /> : <CodeIcon size={18} className="max-sm:hidden" />}
          {open ? "Hide code" : "View code"}
        </button>
      </div>
      <div id="generated-files" hidden={!open} className="border-line min-h-0 overflow-auto border-t px-4 pb-3 sm:px-8">
        <div className="bg-ink sticky top-0 z-10 flex items-center justify-between gap-2 py-3">
          <Segmented
            kind="tabs"
            label="Generated files"
            panelId="playground-code"
            size="sm"
            options={[
              { value: "player" as const, label: "Player.tsx" },
              { value: "styles" as const, label: "styles.css" },
              { value: "install" as const, label: "Install" },
            ]}
            value={tab}
            onChange={(next) => setTab(next)}
          />
          {tab !== "install" && <CopyButton text={code} label={label} className="bg-raised" key={tab} />}
        </div>
        <div id="playground-code" role="tabpanel">
          {tab !== "install" ? (
            <GeneratedCode key={tab} code={code} label={label} showCopy={false} />
          ) : (
            <div className="flex flex-col gap-3">
              <Install extra={extra} />
              <div className="bg-code flex items-center justify-between rounded-[20px] py-1.5 pr-1.5 pl-4">
                <code className="min-w-0 overflow-x-auto font-mono whitespace-nowrap text-[12.5px]">
                  import &quot;react-video-kit/styles.css&quot;;
                </code>
                <CopyButton text={`import "react-video-kit/styles.css";`} label="Copy the styles import" />
              </div>
            </div>
          )}
        </div>
        {open && <ExportProject state={state} />}
        <p className="text-faint mt-3 text-xs">
          Estimated with Brotli compression, excluding React. Shared code can reduce the final size.
          {usesHls && " hls.js loads separately."}
          {usesDash && " dash.js loads separately."}
        </p>
      </div>
    </aside>
  );
}
