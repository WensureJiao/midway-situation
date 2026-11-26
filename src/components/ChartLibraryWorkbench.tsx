"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ChartCard } from "@/components/SituationCharts";
import {
  allChartLibraryEntries,
  buildChartLibraryBundle,
  groupChartLibraryByQuestion,
  type ChartLibraryEntry,
  type ChartQuestionGroup,
} from "@/lib/chartLibrary";
import { chartTypeLabel } from "@/lib/chartTypes";
import { layoutLibraryByStatus } from "@/lib/layoutCatalog";
import type { SliceIndexItem, SlicePack, TaskFocus } from "@/lib/types";
import { ArrowLeftRight, Library, MapIcon } from "lucide-react";

type FilterTask = "all" | TaskFocus | "force";

function typeChipLabel(type: ChartLibraryEntry["type"], id: string): string {
  if (
    type === "radar" &&
    (id.includes("heading") ||
      id.includes("force-bearing") ||
      id.includes("intent-axes") ||
      id.includes("axis-island"))
  ) {
    return "玫瑰";
  }
  return chartTypeLabel(type);
}

export function ChartLibraryWorkbench() {
  const [index, setIndex] = useState<SliceIndexItem[]>([]);
  const [sliceId, setSliceId] = useState("T81");
  const [pack, setPack] = useState<SlicePack | null>(null);
  const [taskFocus, setTaskFocus] = useState<TaskFocus>("threat");
  const [taskFilter, setTaskFilter] = useState<FilterTask>("all");
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"charts" | "layouts">("charts");

  useEffect(() => {
    fetch("/data/midway/index.json")
      .then((r) => r.json())
      .then((data: SliceIndexItem[]) => {
        setIndex([...data].sort((a, b) => a.order - b.order));
      })
      .catch((e) => setError(String(e)));
  }, []);

  useEffect(() => {
    const item = index.find((i) => i.id === sliceId);
    if (!item) return;
    setPack(null);
    fetch(item.path)
      .then((r) => r.json())
      .then((data: SlicePack) => setPack(data))
      .catch((e) => setError(String(e)));
  }, [sliceId, index]);

  const bundle = useMemo(() => {
    if (!pack) return null;
    return buildChartLibraryBundle(pack, taskFocus);
  }, [pack, taskFocus]);

  const entries = useMemo(() => {
    const list = bundle?.entries ?? allChartLibraryEntries();
    return list.filter((e) => {
      if (taskFilter === "all") return true;
      return e.tasks.includes(taskFilter);
    });
  }, [bundle, taskFilter]);

  const questionGroups = useMemo(
    () => groupChartLibraryByQuestion(entries),
    [entries],
  );

  const activeEntry: ChartLibraryEntry | null = useMemo(() => {
    if (!entries.length) return null;
    if (pickedId) {
      const hit = entries.find((e) => e.id === pickedId);
      if (hit) return hit;
    }
    return entries[0] ?? null;
  }, [entries, pickedId]);

  const activeGroup: ChartQuestionGroup | null = useMemo(() => {
    if (!activeEntry) return null;
    return (
      questionGroups.find((g) => g.family === activeEntry.family) ?? null
    );
  }, [activeEntry, questionGroups]);

  const activeChart = activeEntry
    ? (bundle?.chartsById.get(activeEntry.id) ?? null)
    : null;
  const displayType = activeChart?.type ?? activeEntry?.type;

  const layouts = layoutLibraryByStatus();

  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden">
      <header className="z-20 shrink-0 border-b border-[var(--line)] bg-[var(--panel)]/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-2 px-4 py-1.5">
          <div className="mr-1 flex items-center gap-1.5">
            <Library className="h-3.5 w-3.5 text-[var(--accent)]" />
            <div className="font-display text-sm leading-none tracking-wide">
              图表库
            </div>
            <span className="rounded bg-[var(--panel-2)] px-1 py-px text-[9px] text-[var(--muted)] ring-1 ring-[var(--line)]">
              全部待选 · 按问句 · 多图种
            </span>
          </div>

          <div className="flex overflow-hidden rounded text-[11px] ring-1 ring-[var(--line)]">
            <button
              type="button"
              className={`px-2 py-0.5 ${tab === "charts" ? "bg-[var(--accent)] font-semibold text-[var(--accent-fg)]" : "bg-[var(--panel-2)]"}`}
              onClick={() => setTab("charts")}
            >
              图表模板
            </button>
            <button
              type="button"
              className={`px-2 py-0.5 ${tab === "layouts" ? "bg-[var(--accent)] font-semibold text-[var(--accent-fg)]" : "bg-[var(--panel-2)]"}`}
              onClick={() => setTab("layouts")}
            >
              布局模板
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {index.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSliceId(s.id)}
                className={`rounded px-2 py-0.5 text-[11px] ring-1 transition ${
                  sliceId === s.id
                    ? "bg-[var(--accent)] text-[var(--accent-fg)] ring-[var(--accent)]"
                    : "bg-[var(--panel-2)] ring-[var(--line)] hover:bg-[var(--panel-3)]"
                }`}
              >
                {s.id}
              </button>
            ))}
          </div>

          {tab === "charts" ? (
            <>
              <div className="flex overflow-hidden rounded text-[11px] ring-1 ring-[var(--line)]">
                {(
                  [
                    ["all", "全部任务"],
                    ["threat", "威胁"],
                    ["intent", "意图"],
                    ["force", "兵力"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={`px-2 py-0.5 ${taskFilter === id ? "bg-[var(--panel-3)] font-semibold" : "bg-[var(--panel-2)]"}`}
                    onClick={() => setTaskFilter(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="flex overflow-hidden rounded text-[11px] ring-1 ring-[var(--line)]">
                <button
                  type="button"
                  className={`px-2 py-0.5 ${taskFocus === "threat" ? "bg-[var(--accent)] font-semibold text-[var(--accent-fg)]" : "bg-[var(--panel-2)]"}`}
                  onClick={() => setTaskFocus("threat")}
                >
                  预览·威胁槽
                </button>
                <button
                  type="button"
                  className={`px-2 py-0.5 ${taskFocus === "intent" ? "bg-[var(--accent)] font-semibold text-[var(--accent-fg)]" : "bg-[var(--panel-2)]"}`}
                  onClick={() => setTaskFocus("intent")}
                >
                  预览·意图槽
                </button>
              </div>
            </>
          ) : null}

          <div className="ml-auto flex items-center gap-1.5">
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] ring-1 ring-[var(--line)] hover:bg-[var(--panel-2)]"
            >
              <MapIcon className="h-3 w-3" />
              本地
            </Link>
            <Link
              href="/compare"
              className="inline-flex items-center gap-1 rounded bg-[var(--accent)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-fg)] hover:opacity-90"
            >
              <ArrowLeftRight className="h-3 w-3" />
              VMMP 对比
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 flex-col gap-2 overflow-hidden px-3 py-2">
        {error ? (
          <div className="rounded-lg bg-[#f8efe4] p-3 text-xs text-[#7a4b12] ring-1 ring-[#e0c4a0]">
            {error}
          </div>
        ) : null}

        {tab === "layouts" ? (
          <div className="min-h-0 flex-1 overflow-auto">
            <p className="mb-2 text-[11px] text-[var(--muted)]">
              布局模板库：live 已接入工作模式；catalog 为文献适配入库，供后续匹配选优。
            </p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {layouts.map((L) => (
                <article
                  key={L.id}
                  className="rounded-lg bg-[var(--panel)] p-3 ring-1 ring-[var(--line)]"
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm text-[var(--ink)]">
                      {L.labelZh}
                    </h3>
                    <span
                      className={`rounded px-1.5 py-px text-[9px] font-semibold ${
                        L.status === "live"
                          ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                          : "bg-[var(--panel-3)] text-[var(--muted)]"
                      }`}
                    >
                      {L.status === "live" ? "已上线" : "目录入库"}
                    </span>
                  </div>
                  <p className="text-[11px] leading-snug text-[var(--ink)]">
                    {L.hint}
                  </p>
                  <p className="mt-1.5 text-[10px] leading-snug text-[var(--muted)]">
                    <span className="font-medium text-[var(--accent)]">为何入库</span>
                    {" · "}
                    {L.why}
                  </p>
                  <p className="mt-1 text-[10px] leading-snug text-[var(--muted)]">
                    <span className="font-medium">文献适配</span>
                    {" · "}
                    {L.literatureNote}
                  </p>
                  <p className="mt-1 text-[10px] text-[var(--muted)]">
                    偏好图题：{L.preferredChartTopics.join(" / ") || "—"}
                  </p>
                </article>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 lg:grid-cols-[minmax(260px,340px)_minmax(0,1fr)]">
            <aside className="flex min-h-0 flex-col overflow-hidden rounded-lg bg-[var(--panel)] ring-1 ring-[var(--line)]">
              <div className="shrink-0 border-b border-[var(--line)] px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--muted)]">
                问句 · {questionGroups.length}
              </div>
              <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-1.5">
                {questionGroups.map((g) => {
                  const selected = activeGroup?.family === g.family;
                  const multi = g.variants.length > 1;
                  return (
                    <div
                      key={g.family}
                      className={`rounded-md px-2 py-1.5 ring-1 transition ${
                        selected
                          ? "bg-[var(--panel-2)] ring-[var(--accent)]"
                          : "ring-transparent hover:bg-[var(--panel-2)]"
                      }`}
                    >
                      <button
                        type="button"
                        className="w-full text-left"
                        onClick={() =>
                          setPickedId(
                            selected && activeEntry
                              ? activeEntry.id
                              : g.variants[0].id,
                          )
                        }
                      >
                        <div className="truncate text-[12px] font-semibold text-[var(--ink)]">
                          {g.shortLabel}
                        </div>
                        <div className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-[var(--muted)]">
                          {g.question}
                        </div>
                      </button>
                      {multi ? (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {g.variants.map((v) => {
                            const on = activeEntry?.id === v.id;
                            return (
                              <button
                                key={v.id}
                                type="button"
                                onClick={() => setPickedId(v.id)}
                                className={`rounded px-1.5 py-0.5 text-[10px] ring-1 transition ${
                                  on
                                    ? "bg-[var(--accent)] font-semibold text-[var(--accent-fg)] ring-[var(--accent)]"
                                    : "bg-[var(--panel)] text-[var(--muted)] ring-[var(--line)] hover:text-[var(--ink)]"
                                }`}
                              >
                                {typeChipLabel(v.type, v.id)}
                              </button>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
                {!questionGroups.length ? (
                  <p className="p-2 text-[11px] text-[var(--muted)]">
                    当前筛选无问句
                  </p>
                ) : null}
              </div>
            </aside>

            <section className="flex min-h-0 flex-col overflow-hidden rounded-lg bg-[var(--panel)] ring-1 ring-[var(--line)]">
              {!pack || !activeEntry ? (
                <div className="flex flex-1 items-center justify-center text-sm text-[var(--muted)]">
                  {pack ? "请选择问句" : "加载切片中…"}
                </div>
              ) : (
                <>
                  <div className="shrink-0 space-y-1 border-b border-[var(--line)] px-3 py-2">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <h2 className="font-display text-base text-[var(--ink)]">
                        {activeGroup?.shortLabel ??
                          activeChart?.title ??
                          activeEntry.title}
                      </h2>
                      <span className="text-[10px] text-[var(--muted)]">
                        {displayType
                          ? typeChipLabel(displayType, activeEntry.id)
                          : "—"}{" "}
                        · {activeEntry.id}
                      </span>
                    </div>
                    <p className="text-[12px] text-[var(--ink)]">
                      {activeEntry.question}
                    </p>
                    {activeGroup && activeGroup.variants.length > 1 ? (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {activeGroup.variants.map((v) => {
                          const on = v.id === activeEntry.id;
                          return (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => setPickedId(v.id)}
                              className={`rounded px-2 py-0.5 text-[11px] ring-1 transition ${
                                on
                                  ? "bg-[var(--accent)] font-semibold text-[var(--accent-fg)] ring-[var(--accent)]"
                                  : "bg-[var(--panel-2)] ring-[var(--line)] hover:bg-[var(--panel-3)]"
                              }`}
                            >
                              {typeChipLabel(v.type, v.id)}
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                    {activeChart?.description ? (
                      <p className="text-[11px] text-[var(--muted)]">
                        读法 · {activeChart.description}
                      </p>
                    ) : null}
                    <p className="text-[11px] leading-snug text-[var(--muted)]">
                      <span className="font-medium text-[var(--accent)]">入库理由</span>
                      {" · "}
                      {activeEntry.why}
                      {" · "}
                      <span className="font-medium text-[var(--accent)]">编码</span>
                      {" · "}
                      {activeEntry.encodingNote}
                    </p>
                    {activeChart && activeChart.type !== activeEntry.type ? (
                      <p className="text-[11px] text-[#9f1239]">
                        元数据图种与呈现不一致（条目{" "}
                        {chartTypeLabel(activeEntry.type)} / 实际{" "}
                        {chartTypeLabel(activeChart.type)}），请回报修复。
                      </p>
                    ) : null}
                  </div>
                  <div className="min-h-0 flex-1 overflow-auto p-3">
                    {activeChart ? (
                      <div className="mx-auto h-[min(420px,55vh)] max-w-3xl">
                        <ChartCard
                          chart={activeChart}
                          fill
                          hideChromeTitle
                          plotOnly
                        />
                      </div>
                    ) : (
                      <p className="text-[12px] text-[var(--muted)]">
                        本片暂无该图数据（槽位可能未激活）。可切换切片或查看元数据。
                      </p>
                    )}
                  </div>
                </>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
