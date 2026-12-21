"use client";

import { useState, type RefObject } from "react";
import { SearchIcon } from "@/components/site/icons";
import { Switch } from "@/components/site/switch";
import { installed, SOURCES, PLUGINS, type PluginGroup, type SourceId } from "@/lib/builder";
import { bytesLabel, marginal } from "@/lib/sizes";

const GROUPS: PluginGroup[] = [
  "Controls",
  "Menus",
  "Timeline",
  "Streaming",
  "Viewing",
  "Revenue and rights",
  "Casting",
  "Extras",
];

interface PluginOptionsProps {
  ref: RefObject<HTMLElement | null>;
  source: SourceId;
  plugins: string[];
  onChange(plugins: string[]): void;
}

export function PluginOptions({ ref, source, plugins, onChange }: PluginOptionsProps) {
  const [query, setQuery] = useState("");
  const [onlyActive, setOnlyActive] = useState(false);
  const showResults = () => {
    const section = ref.current;
    if (section) section.parentElement?.scrollTo(0, section.offsetTop);
  };
  const active = installed({ source, plugins });
  const needed = SOURCES.find(({ id }) => id === source)?.needs ?? [];
  const matches = (onlyActive ? active : PLUGINS).filter(({ title, id, blurb, group }) =>
    `${title} ${id} ${blurb} ${group}`.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <section ref={ref} className="min-h-full px-5 pb-6">
      <div className="studio-panel sticky top-0 z-20 pt-3 pb-3">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-[15px] font-semibold">Plugins</h2>
          <button
            type="button"
            aria-pressed={onlyActive}
            onClick={() => {
              showResults();
              setOnlyActive(!onlyActive);
            }}
            className="press text-dim bg-raised hover:text-text aria-pressed:bg-sun-soft aria-pressed:text-sun rounded-full px-3 py-1 text-[13px] font-medium"
          >
            {active.length} enabled
          </button>
        </div>
        <label className="border-line bg-raised flex h-10 items-center gap-2 rounded-[14px] px-2.5 focus-within:ring-2 focus-within:ring-sun">
          <SearchIcon className="text-dim" />
          <input
            type="search"
            aria-label="Search plugins"
            placeholder="Search plugins"
            value={query}
            onChange={(event) => {
              showResults();
              setQuery(event.target.value);
            }}
            className="placeholder:text-faint min-w-0 flex-1 text-[13px] outline-none"
          />
        </label>
      </div>
      {matches.length === 0 && (
        <p role="status" className="text-dim py-4 text-center text-sm">
          No matching plugins
        </p>
      )}
      {GROUPS.map((group) => {
        const items = matches.filter((plugin) => plugin.group === group);
        if (!items.length) return null;
        return (
          <section key={group} className="mt-4">
            <h3 className="text-dim mb-2 pl-3 text-[13px] font-medium">{group}</h3>
            <ul className="ios-list">
              {items.map((plugin) => {
                const dependency = active.find((item) => item.needs?.includes(plugin.id));
                const reason = needed.includes(plugin.id)
                  ? "Required by source"
                  : dependency
                    ? `Required by ${dependency.title}`
                    : undefined;
                const added = (marginal[plugin.id] ?? 0) + (plugin.id === "ads" ? (marginal["ads/vast"] ?? 0) : 0);
                return (
                  <li key={plugin.id}>
                    <label className={`ios-row ${reason ? "" : "hover:bg-hover cursor-pointer"}`}>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px]">{plugin.title}</span>
                        <span className="text-dim mt-0.5 block text-[13px] leading-tight">
                          {reason ?? plugin.blurb}
                        </span>
                      </span>
                      <span className="text-faint text-xs tabular-nums">+{bytesLabel(added)}</span>
                      <Switch
                        checked={active.includes(plugin)}
                        disabled={!!reason}
                        label={plugin.title}
                        onChange={(on) =>
                          onChange(on ? [...plugins, plugin.id] : plugins.filter((id) => id !== plugin.id))
                        }
                      />
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </section>
  );
}
