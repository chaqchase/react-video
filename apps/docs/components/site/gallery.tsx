"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PLUGINS, type PluginDefinition, type PluginGroup } from "@/lib/catalog";
import { kb, LAYOUT, marginal } from "@/lib/sizes";
import { AnimatedNumber } from "./animated-number";
import { CheckIcon, ChevronIcon, PlusIcon, SearchIcon } from "./icons";
import { Segmented } from "./segmented";

const GROUPS: PluginGroup[] = ["Controls", "Menus", "Timeline", "Streaming", "Viewing", "Extras", "Revenue and rights", "Casting"];
type Filter = "All" | PluginGroup;
const FILTERS = (["All", ...GROUPS] as Filter[]).map((value) => ({ value, label: value }));

const addedBy = ({ id }: PluginDefinition) => (marginal[id] ?? 0) + (id === "ads" ? (marginal["ads/vast"] ?? 0) : 0);
const formatKb = (bytes: number) => `${(bytes / 1000).toFixed(1)} KB`;

function Card({ plugin, selected, onToggle }: { plugin: PluginDefinition; selected: boolean; onToggle(): void }) {
  const added = addedBy(plugin);
  return (
    <li
      className={`link-card relative flex min-w-0 flex-col rounded-[20px] p-5 ${
        selected ? "bg-sun-soft shadow-[inset_0_0_0_1px_var(--site-sun)]" : "bg-raised"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[17px] font-semibold tracking-[-0.02em]">
          <Link href={`/docs/v4/plugins/${plugin.id}`} className="after:absolute after:inset-0 after:rounded-[20px]">
            {plugin.title}
          </Link>
        </h3>
        <button
          type="button"
          aria-pressed={selected}
          aria-label={`Add ${plugin.title} to your player`}
          onClick={onToggle}
          className={`press relative z-10 grid size-7 shrink-0 place-items-center rounded-full border ${
            selected ? "bg-sun border-sun text-[var(--site-on-sun)]" : "bg-sunken border-transparent text-dim hover:text-text"
          }`}
        >
          {!selected && <PlusIcon />}
          <CheckIcon
            width={13}
            height={13}
            strokeWidth={2.2}
            className={`absolute transition duration-200 ease-rv ${selected ? "" : "scale-75 opacity-0"}`}
          />
        </button>
      </div>
      <p className="text-dim mt-1 flex-1 text-[14px] leading-[1.38]">{plugin.blurb}</p>
      <div className="mt-4 flex items-center justify-between gap-2 text-[13px]">
        <code className="text-faint truncate font-mono text-[12px]">/{plugin.entry}</code>
        <span className={`shrink-0 tabular-nums ${selected ? "text-sun" : "text-dim"}`}>
          +{added < 1000 ? `${added} B` : kb(added)}
        </span>
      </div>
    </li>
  );
}

export function Gallery() {
  const [filter, setFilter] = useState<Filter>("All");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string[]>([]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return PLUGINS.filter(
      (plugin) =>
        (filter === "All" || plugin.group === filter) &&
        (!needle || `${plugin.title} ${plugin.blurb} ${plugin.id}`.toLowerCase().includes(needle))
    );
  }, [filter, query]);

  const total = useMemo(
    () => PLUGINS.filter(({ id }) => selected.includes(id)).reduce((sum, plugin) => sum + addedBy(plugin), LAYOUT),
    [selected]
  );

  return (
    <>
      <div className="mt-10 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <Segmented<Filter> className="gallery-filters" label="Filter by group" options={FILTERS} value={filter} size="sm" onChange={setFilter} />
        <label className="flex h-9 items-center gap-2 rounded-full bg-[var(--site-segment)] px-3.5 transition-shadow duration-150 focus-within:shadow-[0_0_0_2px_var(--site-sun)] xl:w-[240px] xl:shrink-0">
          <SearchIcon className="text-faint shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search plugins"
            aria-label="Search plugins"
            className="placeholder:text-faint min-w-0 flex-1 bg-transparent text-base outline-none sm:text-[13.5px]"
          />
        </label>
      </div>

      {visible.length === 0 ? (
        <p className="text-dim mt-16 text-center text-[15px]">Nothing matches &ldquo;{query}&rdquo;.</p>
      ) : (
        GROUPS.filter((group) => visible.some((plugin) => plugin.group === group)).map((group) => (
          <section key={group} className="mt-10">
            <h2 className="mb-4 text-[21px] font-semibold tracking-[-0.02em]">{group}</h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {visible
                .filter((plugin) => plugin.group === group)
                .map((plugin) => (
                  <Card
                    key={plugin.id}
                    plugin={plugin}
                    selected={selected.includes(plugin.id)}
                    onToggle={() =>
                      setSelected((current) =>
                        current.includes(plugin.id)
                          ? current.filter((id) => id !== plugin.id)
                          : [...current, plugin.id]
                      )
                    }
                  />
                ))}
            </ul>
          </section>
        ))
      )}

      <div
        data-open={selected.length > 0 || undefined}
        aria-hidden={selected.length === 0}
        className="selection-bar sticky bottom-[max(16px,env(safe-area-inset-bottom))] z-30 mx-auto mt-8 max-w-[560px]"
      >
        <div className="glass-bar flex items-center justify-between gap-3 rounded-full py-2 pr-2 pl-5 text-white">
          <p className="min-w-0 text-[13.5px] leading-tight" aria-live="polite">
            <span className="text-white/80">
              {selected.length} {selected.length === 1 ? "plugin" : "plugins"}<span className="max-[380px]:hidden">, about</span><span className="min-[381px]:hidden"> ·</span>{" "}
            </span>
            <AnimatedNumber value={total} format={formatKb} className="font-medium whitespace-nowrap tabular-nums" />
          </p>
          <Link
            href={`/playground?p=${selected.join(",")}`}
            tabIndex={selected.length === 0 ? -1 : undefined}
            className="press inline-flex h-10 shrink-0 items-center gap-1 rounded-full bg-white px-4 text-[14px] font-medium text-[#1d1d1f]"
          >
            Try them
            <ChevronIcon />
          </Link>
        </div>
      </div>
    </>
  );
}
