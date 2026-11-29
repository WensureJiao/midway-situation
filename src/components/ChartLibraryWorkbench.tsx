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
import {
  CHART_SUBTASK_LABEL,
  DATA_TOPOLOGY_LABEL,
  INTERACTION_LABEL,
  VISUAL_ENCODING_LABEL,
} from "@/lib/chartTemplateProfile";
import { selectChartTemplates } from "@/lib/chartTemplateSelect";
import { chartTypeLabel } from "@/lib/chartTypes";
import {
  groupLayoutLibraryTree,
  layoutLibraryByStatus,
  layoutPreviewCaption,
  type LayoutLibraryEntry,
  type LayoutLibraryTreeFamily,
} from "@/lib/layoutCatalog";
import { SystemLayoutPreview } from "@/components/SystemLayoutPreview";
import {
  AB_BALANCED_NARR_OPTIONS,
  AB_CHART_NAV_VARIANT_OPTIONS,
  abChartNavVariantOf,
  abLibraryVariantLabel,
  balancedNarrativeOf,
  balancedVariantLabel,
  matrixNarrativeOf,
} from "@/lib/layoutTemplates";
import type { SliceIndexItem, SlicePack, TaskFocus } from "@/lib/types";
import { ArrowLeftRight, ChevronDown, ChevronRight, Library, MapIcon } from "lucide-react";

function layoutLeafLabel(
  entry: LayoutLibraryEntry,
  family: LayoutLibraryTreeFamily,
  branchId: string | null,
): string {
  if (family.familyId === "ab_compare") {
    if (branchId?.startsWith("ab-balanced-")) {
      const narr = balancedNarrativeOf(entry.id);
      return (
        AB_BALANCED_NARR_OPTIONS.find((o) => o.value === narr)?.label ??
        abLibraryVariantLabel(entry.id)
      );
    }
    if (branchId === "ab-chart_nav") {
      const v = abChartNavVariantOf(entry.id);
      return (
        AB_CHART_NAV_VARIANT_OPTIONS.find((o) => o.value === v)?.label ??
        abLibraryVariantLabel(entry.id)
      );
    }
    return abLibraryVariantLabel(entry.id);
  }
  if (family.familyId === "chart_matrix" && entry.templateId) {
    return matrixNarrativeOf(entry.templateId) === "top" ? "顶结" : "底结";
  }
  if (family.familyId === "map_balanced") {
    if (branchId?.startsWith("bal-")) {
      const narr = balancedNarrativeOf(entry.templateId ?? entry.id);
      return (
        AB_BALANCED_NARR_OPTIONS.find((o) => o.value === narr)?.label ??
        balancedVariantLabel(entry.templateId ?? entry.id)
      );
    }
    return balancedVariantLabel(entry.templateId ?? entry.id);
  }
  if (family.familyId === "chart_nav") {
    const v = abChartNavVariantOf(entry.templateId ?? entry.id);
    return (
      AB_CHART_NAV_VARIANT_OPTIONS.find((o) => o.value === v)?.label ??
      entry.variantLabel
    );
  }
  if (family.familyId === "space_first") {
    return entry.id.includes("float") ? "浮图" : "默认";
  }
  return entry.variantLabel;
}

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
  if (id === "lib-action-matrix") return "关系矩阵";
  if (id === "lib-bearing-alt-heat") return "方位高度热力";
  return chartTypeLabel(type);
}

export function ChartLibraryWorkbench() {
  const [index, setIndex] = useState<SliceIndexItem[]>([]);
  const [sliceId, setSliceId] = useState("T81");
  const [pack, setPack] = useState<SlicePack | null>(null);
  const [taskFocus, setTaskFocus] = useState<TaskFocus>("threat");
  const [taskFilter, setTaskFilter] = useState<FilterTask>("all");
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [pickedLayoutId, setPickedLayoutId] = useState<string | null>(null);
  const [expandedFamilies, setExpandedFamilies] = useState<Record<string, boolean>>(
    {},
  );
  const [expandedBranches, setExpandedBranches] = useState<Record<string, boolean>>(
    {},
  );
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

  const layouts = useMemo(() => layoutLibraryByStatus(), []);
  const layoutTree = useMemo(() => groupLayoutLibraryTree(layouts), [layouts]);
  const activeLayout =
    layouts.find((L) => L.id === pickedLayoutId) ?? layouts[0] ?? null;

  useEffect(() => {
    if (!activeLayout || !layoutTree.length) return;
    setExpandedFamilies((prev) =>
      prev[activeLayout.familyId]
        ? prev
        : { ...prev, [activeLayout.familyId]: true },
    );
    const family = layoutTree.find((f) => f.familyId === activeLayout.familyId);
    const branch = family?.branches?.find((b) =>
      b.entries.some((e) => e.id === activeLayout.id),
    );
    if (branch) {
      setExpandedBranches((prev) =>
        prev[branch.id] ? prev : { ...prev, [branch.id]: true },
      );
    }
  }, [activeLayout, layoutTree]);

  const isFamilyOpen = (familyId: string) =>
    expandedFamilies[familyId] ?? familyId === layoutTree[0]?.familyId;

  const toggleFamily = (familyId: string) => {
    const open = isFamilyOpen(familyId);
    setExpandedFamilies((prev) => ({ ...prev, [familyId]: !open }));
  };

  const isBranchOpen = (branchId: string, familyId: string) => {
    if (branchId in expandedBranches) return Boolean(expandedBranches[branchId]);
    return Boolean(
      activeLayout?.familyId === familyId &&
        layoutTree
          .find((f) => f.familyId === familyId)
          ?.branches?.find((b) => b.id === branchId)
          ?.entries.some((e) => e.id === activeLayout.id),
    );
  };

  const toggleBranch = (branchId: string, familyId: string) => {
    const open = isBranchOpen(branchId, familyId);
    setExpandedBranches((prev) => ({ ...prev, [branchId]: !open }));
  };

  const pickLayout = (id: string) => setPickedLayoutId(id);

  const selectTrial = useMemo(() => {
    if (!bundle || !pack || taskFilter === "all" || taskFilter === "force") {
      return null;
    }
    return selectChartTemplates(bundle.entries, {
      taskFocus: taskFilter,
      pack,
      spec: bundle.spec,
      layoutId: "map_dominant",
      occupiedDimensions: ["unit-xy"],
      limit: 5,
    });
  }, [bundle, taskFilter, pack]);

  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden">
      <header className="z-20 shrink-0 border-b border-[var(--line)] bg-[var(--panel)]/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-2 px-4 py-1.5">
          <div className="mr-1 flex items-center gap-1.5">
            <Library className="h-3.5 w-3.5 text-[var(--accent)]" />
            <div className="font-display text-sm leading-none tracking-wide">
              {tab === "layouts" ? "布局库" : "图表库"}
            </div>
            <span className="rounded bg-[var(--panel-2)] px-1 py-px text-[9px] text-[var(--muted)] ring-1 ring-[var(--line)]">
              {tab === "layouts"
                ? "大类折叠 · 分支/子类缩进"
                : "全部待选 · 按问句 · 多图种"}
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
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 lg:grid-cols-[minmax(280px,360px)_minmax(0,1fr)]">
            <aside className="flex min-h-0 flex-col overflow-hidden rounded-lg bg-[var(--panel)] ring-1 ring-[var(--line)]">
              <div className="shrink-0 border-b border-[var(--line)] px-2.5 py-1.5">
                <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--muted)]">
                  布局目录 · 大类 / 子类
                </div>
                <p className="mt-0.5 text-[10px] text-[var(--muted)]">
                  共 {layouts.length} · 已上线{" "}
                  {layouts.filter((L) => L.status === "live").length}
                  （与顶栏族对齐）
                </p>
              </div>
              <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-1.5">
                {layoutTree.map((family) => {
                  const open = isFamilyOpen(family.familyId);
                  const familyActive =
                    activeLayout?.familyId === family.familyId;
                  const Chevron = open ? ChevronDown : ChevronRight;
                  return (
                    <div
                      key={family.familyId}
                      className={`overflow-hidden rounded-md ring-1 ${
                        familyActive
                          ? "ring-[var(--accent)]/50"
                          : "ring-[var(--line)]"
                      }`}
                    >
                      <button
                        type="button"
                        title={family.hint}
                        onClick={() => {
                          toggleFamily(family.familyId);
                          if (!open && family.entries[0]) {
                            pickLayout(family.entries[0].id);
                          }
                        }}
                        className={`flex w-full items-center gap-1.5 px-2 py-1.5 text-left ${
                          familyActive
                            ? "bg-[var(--panel-2)]"
                            : "bg-[var(--panel)] hover:bg-[var(--panel-2)]"
                        }`}
                      >
                        <Chevron className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
                        <span className="rounded bg-[var(--ink)] px-1 py-px text-[9px] font-semibold text-[var(--panel)]">
                          大类
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-[var(--ink)]">
                          {family.shortLabel}
                          <span className="ml-1 font-normal text-[var(--muted)]">
                            {family.labelZh}
                          </span>
                        </span>
                        <span className="shrink-0 text-[10px] text-[var(--muted)]">
                          {family.entries.length}
                        </span>
                      </button>

                      {open ? (
                        <div className="border-t border-[var(--line)] bg-[var(--panel-2)]/40 px-1 py-1">
                          {family.branches ? (
                            family.branches.map((branch) => {
                              const bOpen = Boolean(
                                isBranchOpen(branch.id, family.familyId),
                              );
                              const BChevron = bOpen ? ChevronDown : ChevronRight;
                              const branchActive = branch.entries.some(
                                (e) => e.id === activeLayout?.id,
                              );
                              return (
                                <div key={branch.id} className="mb-0.5 last:mb-0">
                                  <button
                                    type="button"
                                    title={branch.hint}
                                    onClick={() => {
                                      toggleBranch(branch.id, family.familyId);
                                      if (!bOpen && branch.entries[0]) {
                                        setExpandedFamilies((prev) => ({
                                          ...prev,
                                          [family.familyId]: true,
                                        }));
                                        pickLayout(branch.entries[0].id);
                                      }
                                    }}
                                    className={`flex w-full items-center gap-1 rounded px-1.5 py-1 text-left ${
                                      branchActive
                                        ? "bg-[var(--panel-3)]"
                                        : "hover:bg-[var(--panel-3)]/70"
                                    }`}
                                  >
                                    <BChevron className="h-3 w-3 shrink-0 text-[var(--muted)]" />
                                    <span className="rounded bg-[var(--panel-3)] px-1 py-px text-[9px] font-medium text-[var(--accent)] ring-1 ring-[var(--line)]">
                                      分支
                                    </span>
                                    <span className="truncate text-[11px] font-medium text-[var(--ink)]">
                                      {branch.label}
                                    </span>
                                    <span className="ml-auto text-[9px] text-[var(--muted)]">
                                      {branch.entries.length}
                                    </span>
                                  </button>
                                  {bOpen ? (
                                    <div className="ml-3 space-y-0.5 border-l border-[var(--line)] py-0.5 pl-2">
                                      {branch.entries.map((L) => {
                                        const on = activeLayout?.id === L.id;
                                        return (
                                          <button
                                            key={L.id}
                                            type="button"
                                            onClick={() => pickLayout(L.id)}
                                            className={`flex w-full items-center gap-1 rounded px-1.5 py-1 text-left text-[11px] ${
                                              on
                                                ? "bg-[var(--accent)] font-semibold text-[var(--accent-fg)]"
                                                : "text-[var(--ink)] hover:bg-[var(--panel-3)]"
                                            }`}
                                          >
                                            <span
                                              className={`rounded px-1 py-px text-[9px] ${
                                                on
                                                  ? "bg-white/20"
                                                  : "bg-[var(--panel)] text-[var(--muted)] ring-1 ring-[var(--line)]"
                                              }`}
                                            >
                                              子类
                                            </span>
                                            <span className="truncate">
                                              {layoutLeafLabel(
                                                L,
                                                family,
                                                branch.id,
                                              )}
                                            </span>
                                          </button>
                                        );
                                      })}
                                    </div>
                                  ) : null}
                                </div>
                              );
                            })
                          ) : (
                            <div className="space-y-0.5 pl-1">
                              {family.entries.map((L) => {
                                const on = activeLayout?.id === L.id;
                                return (
                                  <button
                                    key={L.id}
                                    type="button"
                                    onClick={() => pickLayout(L.id)}
                                    className={`flex w-full items-center gap-1 rounded px-1.5 py-1 text-left text-[11px] ${
                                      on
                                        ? "bg-[var(--accent)] font-semibold text-[var(--accent-fg)]"
                                        : "text-[var(--ink)] hover:bg-[var(--panel-3)]"
                                    }`}
                                  >
                                    <span
                                      className={`rounded px-1 py-px text-[9px] ${
                                        on
                                          ? "bg-white/20"
                                          : "bg-[var(--panel)] text-[var(--muted)] ring-1 ring-[var(--line)]"
                                      }`}
                                    >
                                      {family.entries.length === 1
                                        ? "唯一"
                                        : "子类"}
                                    </span>
                                    <span className="truncate">
                                      {layoutLeafLabel(L, family, null)}
                                    </span>
                                    {L.status !== "live" ? (
                                      <span
                                        className={`ml-auto shrink-0 text-[9px] ${
                                          on ? "opacity-80" : "text-[var(--muted)]"
                                        }`}
                                      >
                                        未接线
                                      </span>
                                    ) : null}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </aside>

            <section className="flex min-h-0 flex-col overflow-hidden rounded-lg bg-[var(--panel)] ring-1 ring-[var(--line)]">
              {!activeLayout ? (
                <div className="flex flex-1 items-center justify-center text-sm text-[var(--muted)]">
                  请选择布局模板
                </div>
              ) : (
                <>
                  <div className="shrink-0 space-y-1 border-b border-[var(--line)] px-3 py-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded bg-[var(--ink)] px-1.5 py-px text-[9px] font-semibold text-[var(--panel)]">
                        大类 · {activeLayout.familyLabel}
                      </span>
                      <span className="text-[10px] text-[var(--muted)]">→</span>
                      <span className="rounded bg-[var(--panel-3)] px-1.5 py-px text-[9px] font-medium text-[var(--accent)] ring-1 ring-[var(--line)]">
                        子类 · {activeLayout.variantLabel}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <h2 className="font-display text-base text-[var(--ink)]">
                        {activeLayout.labelZh}
                      </h2>
                      <span className="text-[10px] text-[var(--muted)]">
                        {activeLayout.id}
                        {activeLayout.status === "live"
                          ? ` · 工作台可切换 · ${activeLayout.templateId}`
                          : " · 系统壳风格预览（顶栏尚未可切换）"}
                      </span>
                    </div>
                    <p className="text-[12px] text-[var(--ink)]">
                      {activeLayout.hint}
                    </p>
                    <p className="text-[11px] leading-snug text-[var(--muted)]">
                      <span className="font-medium text-[var(--accent)]">
                        为何入库
                      </span>
                      {" · "}
                      {activeLayout.why}
                    </p>
                    <p className="text-[11px] leading-snug text-[var(--muted)]">
                      <span className="font-medium">文献线索</span>
                      {" · "}
                      {activeLayout.literatureNote}
                    </p>
                    <p className="text-[11px] text-[var(--muted)]">
                      任务贴合：
                      {activeLayout.taskFit
                        .map((t) =>
                          t === "both"
                            ? "威胁/意图"
                            : t === "threat"
                              ? "威胁"
                              : "意图",
                        )
                        .join("、")}
                      {" · 偏好图题："}
                      {activeLayout.preferredChartTopics.join(" / ") || "—"}
                    </p>
                    <div className="space-y-0.5 rounded-md bg-[var(--panel-2)] px-2 py-1.5 text-[10px] leading-snug text-[var(--muted)] ring-1 ring-[var(--line)]">
                      <p>
                        <span className="font-medium text-[var(--accent)]">
                          适用
                        </span>
                        {" · "}
                        {activeLayout.enableWhen.join("；")}
                      </p>
                      <p>
                        <span className="font-medium text-[#9f1239]">禁用</span>
                        {" · "}
                        {activeLayout.disableWhen.join("；")}
                      </p>
                    </div>
                  </div>
                  <div className="min-h-0 flex-1 space-y-3 overflow-auto p-3">
                    <div>
                      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
                        {activeLayout.status === "live"
                          ? "系统界面缩略（与工作台同壳）"
                          : "系统壳风格预览（入库意图；顶栏尚未接线）"}
                      </p>
                      <SystemLayoutPreview
                        layoutId={activeLayout.templateId ?? activeLayout.id}
                      />
                      <p className="mt-1.5 text-[10px] text-[var(--muted)]">
                        {activeLayout.status === "live"
                          ? layoutPreviewCaption(activeLayout.templateId)
                          : layoutPreviewCaption(null)}
                      </p>
                    </div>
                  </div>
                </>
              )}
            </section>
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
                        <div className="flex items-center gap-1.5">
                          <div className="min-w-0 flex-1 truncate text-[12px] font-semibold text-[var(--ink)]">
                            {g.shortLabel}
                          </div>
                          {g.variants.some((v) => v.dataReady === false) ? (
                            <span className="shrink-0 text-[9px] text-[var(--muted)]">
                              数据不足
                            </span>
                          ) : null}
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
                    {activeEntry.dataReady === false ? (
                      <p className="rounded bg-[var(--panel-2)] px-2 py-1 text-[11px] text-[var(--muted)] ring-1 ring-[var(--line)]">
                        模板可预览，但不参与最终选图
                        {activeEntry.dataGateReason
                          ? ` · ${activeEntry.dataGateReason}`
                          : ""}
                      </p>
                    ) : activeEntry.dataReady === true &&
                      activeEntry.dataGateReason ? (
                      <p className="text-[10px] text-[var(--muted)]">
                        数据门控通过 · {activeEntry.dataGateReason}
                      </p>
                    ) : null}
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
                    {activeEntry.profile ? (
                      <div className="mt-1 space-y-1 rounded-md bg-[var(--panel-2)] px-2 py-1.5 text-[10px] leading-snug text-[var(--muted)] ring-1 ring-[var(--line)]">
                        <p>
                          <span className="font-medium text-[var(--ink)]">子任务</span>
                          {" · "}
                          {activeEntry.profile.subTasks
                            .map((s) => CHART_SUBTASK_LABEL[s])
                            .join("、")}
                        </p>
                        <p>
                          <span className="font-medium text-[var(--ink)]">字段要求</span>
                          {" · "}
                          {activeEntry.profile.requiredFields.join("；")}
                        </p>
                        <p>
                          <span className="font-medium text-[var(--ink)]">数据拓扑</span>
                          {" · "}
                          {activeEntry.profile.dataTopology
                            .map((t) => DATA_TOPOLOGY_LABEL[t])
                            .join("、")}
                          {" · "}
                          <span className="font-medium text-[var(--ink)]">视觉编码</span>
                          {" · "}
                          {activeEntry.profile.visualEncoding
                            .map((t) => VISUAL_ENCODING_LABEL[t])
                            .join("、")}
                        </p>
                        <p>
                          <span className="font-medium text-[var(--ink)]">交互</span>
                          {" · "}
                          {activeEntry.profile.interactions
                            .map((t) => INTERACTION_LABEL[t])
                            .join("、")}
                        </p>
                        <p>
                          <span className="font-medium text-[var(--ink)]">比较编码</span>
                          {" · "}
                          {activeEntry.profile.compareMode === "superpose"
                            ? "叠加（敌我同轴双色）"
                            : "并置 / 分面"}
                        </p>
                        <p>
                          <span className="font-medium text-[var(--accent)]">适用</span>
                          {" · "}
                          {activeEntry.profile.enableWhen.join("；")}
                        </p>
                        <p>
                          <span className="font-medium text-[#9f1239]">禁用</span>
                          {" · "}
                          {activeEntry.profile.disableWhen.join("；")}
                        </p>
                      </div>
                    ) : null}
                    {selectTrial ? (
                      <div className="mt-1 rounded-md px-2 py-1.5 text-[10px] leading-snug text-[var(--muted)] ring-1 ring-[var(--line)]">
                        <p className="font-medium text-[var(--ink)]">
                          四步选图试算（{taskFilter} · 地图已占 unit-xy）
                        </p>
                        {selectTrial.trace.map((line) => (
                          <p key={line}>{line}</p>
                        ))}
                        {selectTrial.rejected
                          .filter((r) => r.id === activeEntry.id)
                          .map((r) => (
                            <p key={`${r.step}-${r.reason}`} className="text-[#9f1239]">
                              本模板被拒于步骤 {r.step}：{r.reason}
                            </p>
                          ))}
                      </div>
                    ) : null}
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
