"use client";

import dynamic from "next/dynamic";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  ChartCard,
  chartInsight,
  chartQuestion,
} from "@/components/SituationCharts";
import { VmmpReasoningTrace } from "@/components/VmmpReasoningTrace";
import { buildTaskCompareCharts, chartAsType } from "@/lib/compareCharts";
import { chartTypeLabel } from "@/lib/chartTypes";
import { chartOrderCaption, SHARED_CHART_SLOTS } from "@/lib/vmmpChartSelect";
import { inferCampaignBeat } from "@/lib/vmmpCompare";
import type {
  ChartSpec,
  ChartType,
  CompactUnit,
  MapAxis,
  SituationViewSpec,
  ThreatZone,
  SlicePack,
  TaskFocus,
} from "@/lib/types";
import { expandBundledShipTarget } from "@/lib/splitShipTargets";
import { levelColor } from "@/lib/zoneLevel";
import {
  abCompareInnerLayout,
  evidenceGridCols,
  isAbCompareLayout,
  isMatrixLayout,
  layoutTemplate,
  matrixSplitOf,
  type LayoutTemplateId,
} from "@/lib/layoutTemplates";
import {
  BarChart3,
  ChevronUp,
  Crosshair,
  GripVertical,
  Map as MapIcon,
  MapPin,
  PanelRight,
  X,
} from "lucide-react";

type ChartNavGroup = {
  key: string;
  label: string;
  charts: ChartSpec[];
};

/** 同问句 family 下可选图种（含当前） */
function altTypesForChart(chart: ChartSpec): ChartType[] {
  const slot = SHARED_CHART_SLOTS.find(
    (s) => s.id === chart.id || s.family === chart.id,
  );
  const family = slot?.family ?? chart.id;
  const fromSlots = SHARED_CHART_SLOTS.filter((s) => s.family === family).map(
    (s) => s.type,
  );
  return [...new Set([chart.type, ...fromSlots])];
}

/** 按问句 topic 归类；无槽位时回落到图种标签 */
function groupChartsForNav(charts: ChartSpec[]): ChartNavGroup[] {
  const order: string[] = [];
  const byKey = new Map<string, ChartNavGroup>();
  for (const chart of charts) {
    const slot = SHARED_CHART_SLOTS.find(
      (s) => s.id === chart.id || s.family === chart.id,
    );
    const key = slot?.topic ?? `type:${chart.type}`;
    const label = slot?.shortLabel ?? chartTypeLabel(chart.type);
    let group = byKey.get(key);
    if (!group) {
      group = { key, label, charts: [] };
      byKey.set(key, group);
      order.push(key);
    }
    group.charts.push(chart);
  }
  return order.map((k) => byKey.get(k)!);
}

function unitCentroid(units: CompactUnit[]): [number, number] | null {
  if (!units.length) return null;
  const lat = units.reduce((s, u) => s + u.latitude, 0) / units.length;
  const lon = units.reduce((s, u) => s + u.longitude, 0) / units.length;
  return [lat, lon];
}

/** 中文舰名对到快照里的英文舰体。单舰只取这一艘，避免四艘都落到同一活动区中心。 */
const NAMED_HULLS: { mention: RegExp; unit: RegExp }[] = [
  { mention: /赤城|akagi/i, unit: /akagi/i },
  { mention: /加贺|kaga/i, unit: /kaga/i },
  { mention: /苍龙|soryu/i, unit: /soryu/i },
  { mention: /飞龙|hiryu/i, unit: /hiryu/i },
  { mention: /利根|tone/i, unit: /tone/i },
  { mention: /筑摩|chikuma/i, unit: /chikuma/i },
  { mention: /企业|enterprise/i, unit: /enterprise/i },
  { mention: /约克城|yorktown/i, unit: /yorktown/i },
  { mention: /大黄蜂|hornet/i, unit: /hornet/i },
];

function hullsNamedIn(query: string, units: CompactUnit[]): CompactUnit[] {
  const hits = NAMED_HULLS.filter((s) => s.mention.test(query));
  const found: CompactUnit[] = [];
  for (const hit of hits) {
    const matches = units.filter((u) => hit.unit.test(u.name));
    const hull =
      matches.find((u) => u.unit_type === "Ship") ??
      matches.find((u) => u.unit_type !== "Aircraft");
    if (hull && !found.some((u) => u.name === hull.name)) found.push(hull);
  }
  return found;
}

/**
 * 把威胁条目/指向/区名解析成地图坐标。
 * 研判用的是「南云四航母」这类标签，地图上是 IJN Akagi 等舰名，需做别名与区匹配。
 */
function resolveMapFocus(
  query: string,
  pack: SlicePack,
  spec: SituationViewSpec,
): [number, number] | null {
  const q = query.trim();
  if (!q) return null;
  const qLower = q.toLowerCase();
  const parts = q.split(/[/、,，\s]+/).filter((p) => p.length >= 2);
  const all = [
    ...(pack.sides.USN?.units ?? []),
    ...(pack.sides.IJN?.units ?? []),
  ];
  const zones = spec.map?.threat_zones ?? [];
  const axes = spec.map?.axes ?? [];
  const highlights = spec.map?.highlight_names ?? [];
  const mentioned = NAMED_HULLS.filter((s) => s.mention.test(q));
  const hulls = hullsNamedIn(q, all);
  if (mentioned.length === 1) {
    if (!hulls[0]) return null;
    return [hulls[0].latitude, hulls[0].longitude];
  }
  if (mentioned.length > 1 && hulls.length) {
    return unitCentroid(hulls);
  }

  const byName = all.find((u) => {
    const n = u.name.toLowerCase();
    return (
      n.includes(qLower) ||
      qLower.includes(n) ||
      parts.some((p) => n.includes(p.toLowerCase()))
    );
  });
  if (byName) return [byName.latitude, byName.longitude];

  for (const h of highlights) {
    if (
      h.toLowerCase().includes(qLower) ||
      qLower.includes(h.toLowerCase()) ||
      parts.some((p) => h.toLowerCase().includes(p.toLowerCase()))
    ) {
      const u = all.find((x) => x.name === h);
      if (u) return [u.latitude, u.longitude];
    }
  }

  const zone = zones.find(
    (z) =>
      z.label.includes(q) ||
      q.includes(z.label) ||
      parts.some((p) => z.label.includes(p)),
  );
  if (zone?.center) return zone.center;

  const axis = axes.find(
    (a) =>
      (a.label || "").includes(q) ||
      q.includes(a.label || "") ||
      parts.some((p) => (a.label || "").includes(p)),
  );
  if (axis?.to) return axis.to;

  if (/南云|四航母|机动部队|赤城|加贺|苍龙|飞龙|akagi|kaga|soryu|hiryu/i.test(q)) {
    const z = zones.find((z) => /南云|机动|航母|集结/.test(z.label));
    if (z?.center) return z.center;
    const cvs = all.filter(
      (u) => u.side === "IJN" && /航空母舰/.test(u.unit_class ?? ""),
    );
    const c = unitCentroid(cvs);
    if (c) return c;
  }

  if (/利根|筑摩|水侦|tone|chikuma/i.test(q)) {
    const z = zones.find((z) => /利根|筑摩|水侦/.test(z.label));
    if (z?.center) return z.center;
    const ships = all.filter((u) =>
      /Tone|Chikuma|利根|筑摩/i.test(u.name),
    );
    const c = unitCentroid(ships);
    if (c) return c;
  }

  if (/中途岛|midway/i.test(q)) {
    const mid = all.find((u) => /中途岛|Midway/i.test(`${u.name} ${u.group ?? ""}`));
    if (mid) return [mid.latitude, mid.longitude];
  }

  if (/零式|战斗机|战备|发现链|突击/i.test(q)) {
    const z = zones.find((z) => /南云|机动|集结/.test(z.label));
    if (z?.center) return z.center;
  }

  if (/企业|约克城|大黄蜂|enterprise|yorktown|hornet|tf16|tf17/i.test(q)) {
    const cvs = all.filter(
      (u) => u.side === "USN" && /航空母舰/.test(u.unit_class ?? ""),
    );
    const c = unitCentroid(cvs);
    if (c) return c;
  }

  if (zones[0]?.center) return zones[0].center;
  if (highlights[0]) {
    const u = all.find((x) => x.name === highlights[0]);
    if (u) return [u.latitude, u.longitude];
  }
  if (spec.map?.center) return spec.map.center;
  return null;
}

const SituationMap = dynamic(
  () => import("@/components/SituationMap").then((m) => m.SituationMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full items-center justify-center text-sm text-[var(--muted)]">
        地图加载中…
      </div>
    ),
  },
);

function levelPct(level: string): number {
  if (/紧急/.test(level)) return 95;
  if (/高/.test(level)) return 75;
  if (/中/.test(level)) return 45;
  if (/低/.test(level)) return 20;
  return 30;
}

function levelTone(level: string): string {
  if (/紧急|高|中|低/.test(level)) return levelColor(level);
  return "#9ca3af";
}

function levelBadgeClass(level: string): string {
  if (/紧急/.test(level)) return "badge-critical";
  if (/高/.test(level)) return "badge-high";
  if (/中/.test(level)) return "badge-mid";
  if (/低/.test(level)) return "badge-low";
  return "badge-mid";
}

function usnThreatRows(spec: SituationViewSpec) {
  return (spec.threat_ratings ?? [])
    .filter((r) => /红方看|美方看|USN/.test(r.perspective ?? ""))
    .filter((r) => Boolean(r.target))
    .flatMap((r, i) =>
      expandBundledShipTarget(r.target).map((target, j) => ({
        id: `${target}-${i}-${j}`,
        target,
        level: r.level,
        evidence: r.evidence,
        pct: levelPct(r.level),
        tone: levelTone(r.level),
      })),
    )
    .sort((a, b) => b.pct - a.pct);
}

function locatorTone(item: PriorityItem): string {
  if (/紧急|高|中|低/.test(item.level)) return levelTone(item.level);
  if (item.axis?.side === "USN") return "#dc2626";
  if (item.axis?.side === "IJN") return "#2563eb";
  return "#64748b";
}

function LocatorRow({
  item,
  active,
  onPick,
  dense,
}: {
  item: PriorityItem;
  active: boolean;
  onPick: () => void;
  /** 矩阵轨：更矮更窄 */
  dense?: boolean;
}) {
  const tone = locatorTone(item);
  const badge = /紧急|高|中|低/.test(item.level)
    ? item.level
    : item.axis
      ? "指向"
      : item.zone
        ? "活动区"
        : "实体";
  return (
    <button
      type="button"
      onClick={onPick}
      className={`flex w-full items-center text-left ring-1 ${
        dense
          ? "gap-1 rounded-sm px-1 py-0.5"
          : "gap-1.5 rounded px-1.5 py-1"
      } bg-[var(--panel)] ${
        active ? "" : "ring-[var(--line)] hover:ring-[var(--accent)]"
      }`}
      style={active ? { boxShadow: `0 0 0 2px ${tone}` } : undefined}
    >
      <span
        className={`shrink-0 text-left font-semibold tabular-nums leading-none ${
          dense ? "w-4 text-[10px]" : "w-5 text-[11px]"
        }`}
        style={{ color: tone }}
      >
        {String(item.rank).padStart(2, "0")}
      </span>
      <span
        className={`min-w-0 flex-1 truncate font-medium text-[var(--ink)] ${
          dense ? "text-[10px] leading-tight" : "text-xs"
        }`}
      >
        {item.title.replace(/^IJN\s+/i, "").replace(/^USS\s+/i, "")}
      </span>
      <span
        className={`shrink-0 rounded px-1 py-px font-semibold ${
          dense ? "text-[9px]" : "text-[10px]"
        } ${
          /紧急|高|中|低/.test(item.level)
            ? levelBadgeClass(item.level)
            : "bg-[var(--panel-2)] text-[var(--muted)] ring-1 ring-[var(--line)]"
        }`}
      >
        {badge}
      </span>
    </button>
  );
}

function SideChartCard({
  chart,
  active,
  onSelectName,
  highlightName,
  onOpen,
  variant = "strip",
}: {
  chart: ChartSpec;
  active?: boolean;
  onSelectName?: (name: string) => void;
  highlightName?: string | null;
  /** 空间·浮图：点标题浮出单图 */
  onOpen?: () => void;
  variant?: "strip" | "board";
}) {
  const question = chartQuestion(chart);
  const insight = chartInsight(chart);
  const sideLegend =
    chart.id === "cmp-force-landing" ||
    chart.id === "cmp-force-bearing" ||
    chart.id === "cmp-intent-axes" ||
    chart.id === "cmp-air-profile" ||
    chart.id === "cmp-zone-footprint" ||
    chart.id === "cmp-alt-bands" ||
    chart.id === "cmp-force-range" ||
    chart.id === "cmp-highlight-range" ||
    chart.id === "cmp-aim-link" ||
    chart.id === "cmp-heading" ||
    chart.id === "cmp-urgent-near";
  const levelLegend =
    chart.id === "cmp-threat-rank" || chart.id === "cmp-threat-evidence";
  const board = variant === "board";
  return (
    <div
      className={`flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-[var(--panel)] ring-1 ${
        board
          ? "rounded-md px-1.5 py-1 shadow-sm"
          : "rounded-md px-1.5 py-1"
      } ${active ? "ring-[var(--accent)]" : "ring-[var(--line)]"} ${
        onOpen ? "cursor-pointer hover:ring-[var(--accent)]" : ""
      }`}
      onClick={
        onOpen
          ? (e) => {
              e.stopPropagation();
              onOpen();
            }
          : undefined
      }
      onKeyDown={
        onOpen
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onOpen();
              }
            }
          : undefined
      }
      role={onOpen ? "button" : undefined}
      tabIndex={onOpen ? 0 : undefined}
    >
      <div className="mb-0.5 flex shrink-0 min-w-0 items-center gap-1">
        <span className="shrink-0 rounded bg-[var(--panel-3)] px-1 py-px text-[9px] font-semibold tracking-wide text-[var(--muted)]">
          Q
        </span>
        <h3 className="min-w-0 flex-1 truncate text-[11px] font-semibold leading-tight text-[var(--ink)]">
          {question}
        </h3>
        {sideLegend ? (
          <span className="flex shrink-0 items-center gap-1 text-[9px] text-[var(--muted)]">
            <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: "#c45c4a" }} />
            美
            <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: "#3b82a8" }} />
            日
          </span>
        ) : null}
        {levelLegend ? (
          <span className="flex shrink-0 items-center gap-0.5 text-[9px] text-[var(--muted)]">
            <span className="inline-block h-1.5 w-2 rounded-sm bg-[#9f1239]" />
            <span className="inline-block h-1.5 w-2 rounded-sm bg-[#ea580c]" />
            <span className="inline-block h-1.5 w-2 rounded-sm bg-[#f59e0b]" />
          </span>
        ) : null}
      </div>
      <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
        <ChartCard
          chart={chart}
          compact
          fill
          plotOnly
          onSelectName={onSelectName}
          highlightName={highlightName}
        />
      </div>
      {insight ? (
        <p
          className={`mt-0.5 shrink-0 border-t border-[var(--line)] pt-0.5 text-[9px] leading-tight text-[var(--ink)] ${
            board ? "line-clamp-2" : "truncate"
          }`}
        >
          <span className="mr-1 font-semibold text-[var(--accent)]">结论</span>
          {insight}
        </p>
      ) : null}
    </div>
  );
}

function SlotHead({
  en,
  zh,
  title,
  compact,
  dense,
}: {
  en: string;
  zh: string;
  title?: string;
  compact?: boolean;
  /** 矩阵轨：更矮标题 */
  dense?: boolean;
}) {
  return (
    <div className={dense ? "mb-0.5" : compact ? "mb-0.5" : "mb-2"}>
      <div
        className={`whitespace-nowrap font-semibold uppercase text-[var(--muted)] ${
          dense
            ? "text-[8px] tracking-[0.08em]"
            : "text-[10px] tracking-[0.12em]"
        }`}
      >
        {en} <span className="opacity-50">/</span> {zh}
      </div>
      {title ? (
        <h3
          className={`font-semibold text-[var(--ink)] ${
            dense
              ? "line-clamp-1 text-[11px] leading-tight"
              : compact
                ? "line-clamp-2 text-xs leading-tight"
                : "line-clamp-2 text-sm"
          }`}
        >
          {title}
        </h3>
      ) : null}
    </div>
  );
}

type PriorityItem = {
  id: string;
  rank: number;
  title: string;
  level: string;
  locateQuery: string;
  /** 点这条时高亮整段轴线，而不是终点一个钉 */
  axis?: MapAxis;
  /** 点活动区时高亮整圈，而不是圆心一个钉 */
  zone?: ThreatZone;
};

function buildPriorityItems(
  spec: SituationViewSpec,
  taskFocus: TaskFocus,
): PriorityItem[] {
  if (taskFocus === "threat") {
    return usnThreatRows(spec)
      .slice(0, 8)
      .map((t, i) => ({
        id: t.id,
        rank: i + 1,
        title: t.target,
        level: t.level,
        locateQuery: t.target,
      }));
  }

  const axes = [...(spec.map.axes ?? [])].sort((a, b) => {
    const rank = (side?: string) => (side === "USN" ? 0 : side === "IJN" ? 1 : 2);
    return rank(a.side) - rank(b.side);
  });
  const highlights = spec.map.highlight_names ?? [];
  const zones = [...(spec.map.threat_zones ?? [])].sort(
    (a, b) => levelPct(String(b.level ?? "")) - levelPct(String(a.level ?? "")),
  );
  const items: PriorityItem[] = [];

  axes.forEach((a, i) => {
    if (a.side === "USN") return;
    items.push({
      id: `axis-${a.id || i}`,
      rank: items.length + 1,
      title: a.label || "作战指向",
      level: "指向",
      locateQuery: a.label || highlights[0] || "",
      axis: a,
    });
  });

  zones.slice(0, 3).forEach((z) => {
    items.push({
      id: `z-${z.id}`,
      rank: items.length + 1,
      title: z.label,
      level: String(z.level || "中"),
      locateQuery: z.label,
      zone: z,
    });
  });

  highlights.slice(0, 4).forEach((name) => {
    if (items.some((x) => x.title === name)) return;
    items.push({
      id: `hl-${name}`,
      rank: items.length + 1,
      title: name,
      level: "实体",
      locateQuery: name,
    });
  });

  return items;
}

function buildCoreJudgment(
  spec: SituationViewSpec,
  taskFocus: TaskFocus,
  priorities: PriorityItem[],
) {
  const top = priorities[0];
  if (taskFocus === "threat") {
    const rows = usnThreatRows(spec);
    const topLevel = rows[0]?.level ?? "";
    const tied = topLevel
      ? rows.filter((r) => r.level === topLevel)
      : [];
    const names = tied.map((r) => r.target);
    return {
      title:
        names.length > 1
          ? `${names[0]} 等 ${names.length} 个`
          : names[0] || top?.title || "待研判",
      locateQuery: names[0] || top?.locateQuery || "",
      locateQueries: names,
      axis: undefined as MapAxis | undefined,
    };
  }
  const beat = inferCampaignBeat("", spec);
  const usnAxis = (spec.map.axes ?? []).find((a) => a.side === "USN");
  const axis = usnAxis || (spec.map.axes ?? [])[0];
  return {
    title: axis?.label || top?.title || `${beat}阶段`,
    locateQuery: axis?.label || top?.locateQuery || "",
    locateQueries: [] as string[],
    axis,
  };
}

export function SpatialStudyPanel({
  pack,
  spec,
  taskFocus = "threat",
  label,
  badge,
  reasoning,
  reasoningThreat,
  reasoningIntent,
  richCharts = true,
  mapKey,
  layoutId = "map_dominant",
  /** 底栏/侧栏图卡视口内可见张数；其余横滑。未设则按布局默认 */
  chartPeek,
}: {
  pack: SlicePack;
  spec: SituationViewSpec;
  taskFocus?: TaskFocus;
  label?: string;
  badge?: string;
  /** @deprecated 请用 reasoningThreat；保留兼容本地展开 */
  reasoning?: string;
  reasoningThreat?: string;
  reasoningIntent?: string;
  richCharts?: boolean;
  mapKey?: string;
  layoutId?: LayoutTemplateId;
  chartPeek?: number;
}) {
  const threatReason = reasoningThreat ?? reasoning;
  const intentReason = reasoningIntent;
  const [focusCenter, setFocusCenter] = useState<[number, number] | null>(
    null,
  );
  const [focusLabel, setFocusLabel] = useState("");
  const [focusColor, setFocusColor] = useState("#dc2626");
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const [focusTick, setFocusTick] = useState(0);
  const [focusAxis, setFocusAxis] = useState<MapAxis | null>(null);
  const [focusPoints, setFocusPoints] = useState<
    { at: [number, number]; label: string; unitName?: string }[]
  >([]);
  const [focusZone, setFocusZone] = useState<ThreatZone | null>(null);

  const priorities = useMemo(
    () => buildPriorityItems(spec, taskFocus),
    [spec, taskFocus],
  );
  const core = useMemo(
    () => buildCoreJudgment(spec, taskFocus, priorities),
    [spec, taskFocus, priorities],
  );
  const coreItem = core.axis
    ? priorities.find(
        (p) =>
          (core.axis?.id && p.axis?.id === core.axis.id) ||
          p.title === core.axis?.label,
      )
    : priorities[0];
  const coreLevel = /紧急|高|中|低/.test(coreItem?.level ?? "")
    ? coreItem!.level
    : taskFocus === "intent"
      ? ""
      : "紧急";
  const coreColor = coreLevel
    ? levelTone(coreLevel)
    : core.axis?.side === "USN"
      ? "#dc2626"
      : "#2563eb";

  const chartsA = useMemo(
    () =>
      buildTaskCompareCharts(spec, taskFocus, pack.phase_label, {
        rich: false,
        pack,
      }),
    [spec, taskFocus, pack],
  );
  const chartsB = useMemo(
    () =>
      buildTaskCompareCharts(spec, taskFocus, pack.phase_label, {
        rich: true,
        pack,
      }),
    [spec, taskFocus, pack],
  );
  const reasonSide: "A" | "B" | null =
    badge === "A" || badge === "B" ? badge : null;
  const viewSide: "A" | "B" = reasonSide ?? (richCharts ? "B" : "A");
  const sideCharts = viewSide === "B" ? chartsB : chartsA;
  const mainCharts = sideCharts.filter((c) => c.band !== "extend");
  const extendCharts = sideCharts.filter((c) => c.band === "extend");
  const displayMain = mainCharts.length ? mainCharts : sideCharts;
  const rowCharts = mainCharts.length
    ? [...mainCharts, ...extendCharts]
    : sideCharts;
  const chartCols = Math.max(displayMain.length, 1);
  const [activeChartId, setActiveChartId] = useState<string | null>(null);
  const [traceOpen, setTraceOpen] = useState(false);
  const [analysisOpen, setAnalysisOpen] = useState(false);
  const [evidenceOpen, setEvidenceOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [insetOpen, setInsetOpen] = useState(false);
  const traceRef = useRef<HTMLDivElement>(null);
  const layout = layoutTemplate(
    isAbCompareLayout(layoutId)
      ? abCompareInnerLayout(layoutId)
      : layoutId,
    taskFocus,
  );
  const overlay = layout.chrome === "overlay";
  const evidenceFirst = layout.chrome === "evidence";
  const balanced =
    layout.id === "map_balanced" ||
    layout.id === "map_balanced_top" ||
    layout.id === "map_balanced_core" ||
    layout.id === "map_balanced_right" ||
    layout.id === "map_balanced_top_right" ||
    layout.id === "map_balanced_core_right" ||
    layout.id === "map_balanced_map_top" ||
    layout.id === "map_balanced_top_map_top" ||
    layout.id === "map_balanced_core_map_top";
  const balancedCore =
    layout.id === "map_balanced_core" ||
    layout.id === "map_balanced_core_right" ||
    layout.id === "map_balanced_core_map_top";
  const balancedMapRight =
    layout.id === "map_balanced_right" ||
    layout.id === "map_balanced_top_right" ||
    layout.id === "map_balanced_core_right";
  const balancedMapTop =
    layout.id === "map_balanced_map_top" ||
    layout.id === "map_balanced_top_map_top" ||
    layout.id === "map_balanced_core_map_top";
  const matrixSplit = matrixSplitOf(layout.id);
  const matrix = isMatrixLayout(layout.id);
  const chartNav =
    layout.id === "chart_nav" ||
    layout.id === "chart_nav_top" ||
    layout.id === "chart_nav_left" ||
    layout.id === "chart_nav_right";
  const chartNavTop = layout.id === "chart_nav_top";
  const chartNavLeft = layout.id === "chart_nav_left";
  const chartNavRight = layout.id === "chart_nav_right";
  const chartNavColumn = chartNavLeft || chartNavRight;
  /** 总览列图：CORE/地图叠一侧，图卡竖列另一侧 */
  const overviewStack =
    layout.id === "map_dominant_stack" ||
    layout.id === "map_dominant_stack_left" ||
    layout.id === "map_dominant_stack_map_top" ||
    layout.id === "map_dominant_stack_left_map_top";
  const overviewStackLeft =
    layout.id === "map_dominant_stack_left" ||
    layout.id === "map_dominant_stack_left_map_top";
  const overviewStackMapTop =
    layout.id === "map_dominant_stack_map_top" ||
    layout.id === "map_dominant_stack_left_map_top";
  /** 总览两翼：左 CORE · 中地图 · 右 PRIORITY · 底图卡 */
  const overviewWings = layout.id === "map_dominant_wings";
  /** 总览双图列：顶 CORE|PRIORITY · 左/右图列 · 中地图 */
  const overviewDualCharts = layout.id === "map_dominant_dual_charts";
  const spaceFloat = layout.id === "space_float_chart";
  const narrativeTop = layout.footer === "narrative-top";
  const narrativeBottom = layout.footer === "narrative";
  const showNarrative = narrativeTop || narrativeBottom;
  const chartNavGroups = useMemo(
    () => (chartNav ? groupChartsForNav(rowCharts) : []),
    [chartNav, rowCharts],
  );
  const [chartNavKey, setChartNavKey] = useState<string | null>(null);
  const [floatChart, setFloatChart] = useState<ChartSpec | null>(null);
  const [floatType, setFloatType] = useState<ChartType | null>(null);
  const [floatPos, setFloatPos] = useState({ x: 72, y: 96 });
  const [floatSize, setFloatSize] = useState({ w: 440, h: 320 });
  const [chartPickerOpen, setChartPickerOpen] = useState(false);
  const floatDrag = useRef<{
    px: number;
    py: number;
    ox: number;
    oy: number;
  } | null>(null);
  const floatResize = useRef<{
    px: number;
    py: number;
    ow: number;
    oh: number;
  } | null>(null);
  useEffect(() => {
    if (!chartNav) {
      setChartNavKey(null);
      return;
    }
    if (
      chartNavKey &&
      chartNavGroups.some((g) => g.key === chartNavKey)
    ) {
      return;
    }
    setChartNavKey(chartNavGroups[0]?.key ?? null);
  }, [chartNav, chartNavGroups, chartNavKey]);
  useEffect(() => {
    if (!spaceFloat) {
      setFloatChart(null);
      setFloatType(null);
      setChartPickerOpen(false);
    }
  }, [spaceFloat]);
  const activeNavGroup =
    chartNavGroups.find((g) => g.key === chartNavKey) ??
    chartNavGroups[0] ??
    null;
  const floatTypeOptions = floatChart ? altTypesForChart(floatChart) : [];
  const floatDisplayChart =
    floatChart && floatType
      ? chartAsType(floatChart, floatType)
      : floatChart;

  const startFloatDrag = (e: ReactPointerEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    floatDrag.current = {
      px: e.clientX,
      py: e.clientY,
      ox: floatPos.x,
      oy: floatPos.y,
    };
  };
  const moveFloatDrag = (e: ReactPointerEvent<HTMLElement>) => {
    if (!floatDrag.current) return;
    const dx = e.clientX - floatDrag.current.px;
    const dy = e.clientY - floatDrag.current.py;
    setFloatPos({
      x: Math.max(8, floatDrag.current.ox + dx),
      y: Math.max(8, floatDrag.current.oy + dy),
    });
  };
  const endFloatDrag = (e: ReactPointerEvent<HTMLElement>) => {
    if (!floatDrag.current) return;
    floatDrag.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };
  const startFloatResize = (e: ReactPointerEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    floatResize.current = {
      px: e.clientX,
      py: e.clientY,
      ow: floatSize.w,
      oh: floatSize.h,
    };
  };
  const moveFloatResize = (e: ReactPointerEvent<HTMLElement>) => {
    if (!floatResize.current) return;
    const dx = e.clientX - floatResize.current.px;
    const dy = e.clientY - floatResize.current.py;
    setFloatSize({
      w: Math.min(920, Math.max(280, floatResize.current.ow + dx)),
      h: Math.min(720, Math.max(200, floatResize.current.oh + dy)),
    });
  };
  const endFloatResize = (e: ReactPointerEvent<HTMLElement>) => {
    if (!floatResize.current) return;
    floatResize.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };
  const openFloatChart = (chart: ChartSpec) => {
    setFloatChart(chart);
    setFloatType(chart.type);
    setChartPickerOpen(false);
  };
  const peekCols = Math.max(
    1,
    chartPeek ?? (balanced ? 2 : chartCols),
  );
  const wideChartStrip = Boolean(chartPeek) || balanced;
  const highlightQuery = focusLabel.trim() || null;
  /** 矩阵局部图叠在地图底边；定位抬升主元素，图例紧贴图卡上方 */
  const matrixInsetH = 300;
  const matrixInsetGap = 8;
  const matrixInsetOpenEarly = matrix && insetOpen && Boolean(highlightQuery);
  const viewInset = useMemo(() => {
    if (overlay) {
      return {
        right: analysisOpen ? 288 : 0,
        bottom: spaceFloat
          ? 56
          : evidenceOpen
            ? 244
            : 44,
      };
    }
    if (matrixInsetOpenEarly) {
      // 焦点留在图卡上方区域，略大于图卡高度
      return { bottom: matrixInsetH + matrixInsetGap + 24, right: 0 };
    }
    return undefined;
  }, [
    overlay,
    analysisOpen,
    evidenceOpen,
    spaceFloat,
    matrixInsetOpenEarly,
    matrixInsetH,
    matrixInsetGap,
  ]);
  // 与图卡顶边对齐：图例 bottom = 8 + matrixInsetH，图卡 top = gap + H
  const legendOffsetBottom = matrixInsetOpenEarly ? matrixInsetH : undefined;

  useEffect(() => {
    setTraceOpen(false);
  }, [reasonSide, taskFocus, threatReason, intentReason]);

  useEffect(() => {
    if (!evidenceFirst) setMapOpen(false);
  }, [evidenceFirst]);

  useEffect(() => {
    if (!evidenceFirst || !mapOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMapOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [evidenceFirst, mapOpen]);

  useEffect(() => {
    if (!insetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInsetOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [insetOpen]);

  useEffect(() => {
    if (!traceOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTraceOpen(false);
    };
    const onPtr = (e: PointerEvent) => {
      if (traceRef.current?.contains(e.target as Node)) return;
      setTraceOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPtr);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPtr);
    };
  }, [traceOpen]);

  const revealMapIfNeeded = () => {
    if (evidenceFirst) setMapOpen(true);
    // 局部嵌套仅矩阵布局使用
    if (matrix) setInsetOpen(true);
  };

  useEffect(() => {
    if (!matrix) setInsetOpen(false);
  }, [matrix]);

  const clearHighlight = () => {
    setFocusKey(null);
    setFocusLabel("");
    setFocusCenter(null);
    setFocusAxis(null);
    setFocusZone(null);
    setFocusPoints([]);
    setInsetOpen(false);
  };

  const locate = (
    query: string,
    opts?: {
      color?: string;
      key?: string;
      axis?: MapAxis;
      queries?: string[];
      zone?: ThreatZone;
    },
  ) => {
    if (opts?.zone?.center && opts.zone.radius_nm) {
      setFocusPoints([]);
      setFocusAxis(null);
      setFocusCenter(null);
      setFocusZone(opts.zone);
      setFocusLabel(opts.zone.label || query.trim() || "活动区");
      setFocusColor(opts.color || levelTone(String(opts.zone.level || "")));
      setFocusKey(opts.key ?? null);
      setFocusTick((n) => n + 1);
      revealMapIfNeeded();
      return;
    }
    if (opts?.axis?.from && opts.axis.to) {
      setFocusPoints([]);
      setFocusZone(null);
      setFocusAxis(opts.axis);
      setFocusCenter(null);
      setFocusLabel(opts.axis.label || query.trim() || "作战指向");
      setFocusColor(
        opts.color || (opts.axis.side === "IJN" ? "#1d4ed8" : "#dc2626"),
      );
      setFocusKey(opts.key ?? null);
      setFocusTick((n) => n + 1);
      revealMapIfNeeded();
      return;
    }
    const queries = (opts?.queries?.length ? opts.queries : [query]).filter(
      Boolean,
    );
    const units = [
      ...(pack.sides.USN?.units ?? []),
      ...(pack.sides.IJN?.units ?? []),
    ];
    const points: {
      at: [number, number];
      label: string;
      unitName?: string;
    }[] = [];
    for (const q of queries) {
      const at = resolveMapFocus(q, pack, spec);
      if (!at) continue;
      const hull = hullsNamedIn(q, units)[0];
      const short = q.replace(/（[^）]*）/g, "").trim() || q;
      points.push({ at, label: short, unitName: hull?.name });
    }
    if (!points.length) return;
    setFocusZone(null);
    setFocusAxis(null);
    setFocusColor(opts?.color || "#dc2626");
    setFocusKey(opts?.key ?? null);
    setFocusTick((n) => n + 1);
    if (points.length > 1) {
      setFocusPoints(points);
      setFocusCenter(null);
      setFocusLabel(points.map((p) => p.label).join("、"));
      revealMapIfNeeded();
      return;
    }
    setFocusPoints([]);
    setFocusCenter(points[0].at);
    setFocusLabel(points[0].label);
    revealMapIfNeeded();
  };

  const locateFromName = (name: string, chartId?: string) => {
    if (chartId) setActiveChartId(chartId);
    const hit =
      priorities.find(
        (p) =>
          p.title === name ||
          p.locateQuery === name ||
          p.title.includes(name) ||
          name.includes(p.title),
      ) ?? null;
    const zone =
      hit?.zone ??
      spec.map.threat_zones?.find(
        (z) => z.label.includes(name) || name.includes(z.label),
      );
    const axis =
      hit?.axis ??
      spec.map.axes?.find(
        (a) =>
          (a.label || "").includes(name) || name.includes(a.label || ""),
      );
    locate(hit?.locateQuery || name, {
      color: hit ? locatorTone(hit) : undefined,
      key: hit?.id ?? `chart-${name}`,
      axis,
      zone,
    });
  };

  const pickLocator = (p: PriorityItem) => {
    setActiveChartId(null);
    locate(p.locateQuery, {
      color: locatorTone(p),
      key: p.id,
      axis: p.axis,
      zone: p.zone,
    });
  };

  const frameTitle =
    taskFocus === "intent"
      ? { en: "INTENT", zh: "意图", sub: "意图指向" }
      : { en: "SITUATION", zh: "态势", sub: "态势图" };

  const titleBar = (
    <>
      <span className="shrink-0 text-[9px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
        {frameTitle.en} <span className="opacity-50">/</span> {frameTitle.zh}
      </span>
      <h2 className="min-w-0 truncate font-display text-sm tracking-wide text-[var(--ink)]">
        {label || frameTitle.sub}
        {badge ? (
          <span className="ml-1.5 rounded bg-[var(--panel-3)] px-1.5 py-px align-middle font-sans text-[9px] font-semibold uppercase tracking-normal text-[var(--muted)]">
            {badge}
          </span>
        ) : null}
      </h2>
      <span className="min-w-0 truncate font-sans text-[11px] font-normal text-[var(--muted)]">
        {spec.time_slice}
        {(pack.phase_label || spec.phase_label) && (
          <>
            <span className="mx-1">·</span>
            {pack.phase_label || spec.phase_label}
          </>
        )}
      </span>
      {layout.chrome !== "split" ? (
        <span className="rounded bg-[var(--panel-3)] px-1.5 py-px text-[9px] font-medium text-[var(--muted)]">
          {layout.shortLabel}
        </span>
      ) : null}
      {reasonSide && (threatReason?.trim() || intentReason?.trim()) ? (
        <div ref={traceRef} className="relative ml-auto shrink-0">
          <button
            type="button"
            className={`cursor-pointer text-[11px] font-medium ${
              traceOpen ? "text-[var(--ink)]" : "text-[var(--muted)]"
            }`}
            aria-expanded={traceOpen}
            onClick={() => setTraceOpen((o) => !o)}
          >
            {traceOpen ? "收起推理" : "推理路径"}
          </button>
          {traceOpen ? (
            <div className="fixed right-3 top-12 z-[2000] max-h-[calc(100dvh-4rem)] w-[min(44rem,calc(100vw-1.5rem))] overflow-y-auto rounded-md bg-[var(--panel)] p-2 shadow-xl ring-1 ring-[var(--line)]">
              <div className="mb-1 flex items-center justify-end">
                <button
                  type="button"
                  className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] text-[var(--muted)] hover:bg-[var(--panel-3)] hover:text-[var(--ink)]"
                  onClick={() => setTraceOpen(false)}
                >
                  <X className="h-3 w-3" />
                  收起
                </button>
              </div>
              <VmmpReasoningTrace
                reasoningThreat={threatReason}
                reasoningIntent={intentReason}
                side={reasonSide}
                observerLabel="美方"
                lockedFocus={taskFocus}
              />
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  );

  const onMapUnitClick = (unitName: string) => {
    locate(unitName, { key: `map-${unitName}`, color: "#dc2626" });
  };

  const mapEl = (
    <SituationMap
      key={mapKey || `${spec.time_slice}-${taskFocus}`}
      pack={pack}
      spec={spec}
      focusCenter={focusCenter}
      focusLabel={focusLabel}
      focusColor={focusColor}
      focusTick={focusTick}
      focusAxis={focusAxis}
      focusZone={focusZone}
      focusPoints={focusPoints}
      markEntities={taskFocus === "intent"}
      viewInset={viewInset}
      legendOffsetBottom={legendOffsetBottom}
      highlightQuery={matrix ? highlightQuery : null}
      onUnitClick={onMapUnitClick}
    />
  );

  const pinnedCharts = displayMain.slice(0, 2);
  const matrixInsetOpen = matrixInsetOpenEarly;

  /** 叠在地图底边：图卡完整可读；图例紧贴其上沿 */
  const matrixInsetOverlay = matrixInsetOpen ? (
    <div
      className="pointer-events-auto absolute inset-x-2 z-[1250] flex flex-col overflow-hidden rounded-md bg-[var(--panel)]/94 shadow-xl ring-1 ring-[var(--line)] backdrop-blur-md"
      style={{
        bottom: matrixInsetGap,
        height: matrixInsetH,
      }}
    >
      <div className="flex shrink-0 items-center gap-2 border-b border-[var(--line)] px-3 py-1.5">
        <span className="rounded bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent-fg)]">
          局部
        </span>
        <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-[var(--ink)]">
          {highlightQuery}
        </span>
        {priorities
          .filter(
            (p) =>
              p.title.includes(highlightQuery!) ||
              highlightQuery!.includes(p.title) ||
              p.locateQuery.includes(highlightQuery!),
          )
          .slice(0, 1)
          .map((p) => (
            <span
              key={p.id}
              className="shrink-0 text-[11px] text-[var(--muted)]"
            >
              {p.level ? `${p.level} · ` : ""}
              {p.title}
            </span>
          ))}
        <button
          type="button"
          className="shrink-0 rounded px-1.5 py-0.5 text-[11px] text-[var(--muted)] hover:bg-[var(--panel-3)] hover:text-[var(--ink)]"
          onClick={() => setInsetOpen(false)}
        >
          收起
        </button>
        <button
          type="button"
          className="shrink-0 rounded px-1.5 py-0.5 text-[11px] text-[var(--muted)] hover:bg-[var(--panel-3)] hover:text-[var(--ink)]"
          onClick={clearHighlight}
        >
          清除
        </button>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2 overflow-hidden p-2 sm:grid-cols-2">
        {(pinnedCharts.length ? pinnedCharts : rowCharts.slice(0, 2)).map(
          (chart) => (
            <div key={chart.id} className="min-h-0 min-w-0 overflow-hidden">
              <SideChartCard
                chart={chart}
                variant="board"
                active={activeChartId === chart.id}
                highlightName={highlightQuery}
                onSelectName={(name) => locateFromName(name, chart.id)}
              />
            </div>
          ),
        )}
      </div>
    </div>
  ) : null;

  const coreBlock = (
    <div className={`shrink-0 ${matrix ? "p-1" : "p-1.5"}`}>
      <SlotHead
        compact
        dense={matrix}
        en={taskFocus === "intent" ? "CLAIM" : "CORE"}
        zh={taskFocus === "intent" ? "主指向" : "核心"}
        title={core.title}
      />
      <button
        type="button"
        disabled={!core.locateQuery}
        onClick={() =>
          locate(core.locateQuery, {
            color: coreColor,
            key: "core",
            axis: core.axis,
            queries:
              (core.locateQueries?.length ?? 0) > 1
                ? core.locateQueries
                : undefined,
          })
        }
        className={`inline-flex w-full items-center justify-center font-medium text-white disabled:opacity-40 ${
          matrix
            ? "gap-0.5 rounded-sm px-1.5 py-0.5 text-[10px]"
            : "gap-1 rounded px-2 py-1 text-[11px]"
        }`}
        style={{
          background: coreColor,
          boxShadow:
            focusKey === "core" ? `0 0 0 2px ${coreColor}` : undefined,
        }}
      >
        <Crosshair className={matrix ? "h-2.5 w-2.5" : "h-3 w-3"} />
        <MapPin className={matrix ? "h-2.5 w-2.5" : "h-3 w-3"} />
        定位
      </button>
    </div>
  );

  const priorityBlock = (
    <div
      className={`flex min-h-0 flex-1 flex-col overflow-hidden ${
        matrix ? "p-1" : "p-1.5"
      }`}
    >
      <SlotHead
        compact
        dense={matrix}
        en={taskFocus === "intent" ? "TRACKS" : "PRIORITY"}
        zh={taskFocus === "intent" ? "依据" : "排序"}
      />
      <div
        className={`min-h-0 flex-1 overflow-auto p-0.5 ${
          matrix ? "space-y-0.5" : "space-y-1"
        }`}
      >
        {priorities.length ? (
          priorities.map((p) => (
            <LocatorRow
              key={p.id}
              item={p}
              active={focusKey === p.id}
              onPick={() => pickLocator(p)}
              dense={matrix}
            />
          ))
        ) : (
          <p className="py-2 text-[10px] text-[var(--muted)]">暂无条目</p>
        )}
      </div>
    </div>
  );

  /** 矩阵上下分支：CORE|PRIORITY 横排；CORE 更窄 */
  const analysisBody =
    matrixSplit?.axis === "tb" ? (
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(120px,26%)_minmax(0,1fr)] divide-x divide-[var(--line)] overflow-hidden">
        {coreBlock}
        {priorityBlock}
      </div>
    ) : (
      <>
        {coreBlock}
        {priorityBlock}
      </>
    );

  const chartNavBody =
    chartNavGroups.length > 0 ? (
      <div
        className={`grid h-full min-h-0 gap-1.5 overflow-hidden ${
          chartNavColumn
            ? "grid-rows-[minmax(140px,32%)_minmax(0,1fr)]"
            : "grid-cols-[minmax(112px,22%)_minmax(0,1fr)]"
        }`}
      >
        <nav className="flex min-h-0 flex-col overflow-hidden rounded-md bg-[var(--panel-2)]/50 ring-1 ring-[var(--line)]">
          <div className="shrink-0 border-b border-[var(--line)] px-1.5 py-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-[var(--muted)]">
            图类 · {chartNavGroups.length}
          </div>
          <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-1">
            {chartNavGroups.map((g) => {
              const on = g.key === (activeNavGroup?.key ?? null);
              return (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => setChartNavKey(g.key)}
                  className={`flex w-full items-center justify-between gap-1 rounded px-1.5 py-1 text-left transition ${
                    on
                      ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                      : "bg-[var(--panel)] text-[var(--ink)] ring-1 ring-[var(--line)] hover:ring-[var(--accent)]"
                  }`}
                >
                  <span className="min-w-0 flex-1 truncate text-[11px] font-medium leading-tight">
                    {g.label}
                  </span>
                  <span
                    className={`shrink-0 tabular-nums text-[9px] ${
                      on ? "opacity-80" : "text-[var(--muted)]"
                    }`}
                  >
                    {g.charts.length}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
        <div className="flex min-h-0 min-w-0 flex-col overflow-hidden">
          {activeNavGroup ? (
            <>
              <div className="mb-0.5 flex shrink-0 items-baseline justify-between gap-2 px-0.5">
                <span className="truncate text-[11px] font-semibold text-[var(--ink)]">
                  {activeNavGroup.label}
                </span>
                <span className="shrink-0 text-[9px] text-[var(--muted)]">
                  {activeNavGroup.charts.length} 张
                </span>
              </div>
              {chartNavColumn ? (
                <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto overflow-x-hidden pr-0.5">
                  {activeNavGroup.charts.map((chart) => (
                    <div
                      key={chart.id}
                      className="h-[min(280px,52%)] min-h-[210px] shrink-0"
                    >
                      <SideChartCard
                        chart={chart}
                        variant="board"
                        active={activeChartId === chart.id}
                        onSelectName={(name) => locateFromName(name, chart.id)}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  className={`grid min-h-0 flex-1 gap-1.5 overflow-hidden ${
                    activeNavGroup.charts.length > 1
                      ? "grid-cols-2"
                      : "grid-cols-1"
                  }`}
                >
                  {activeNavGroup.charts.map((chart) => (
                    <SideChartCard
                      key={chart.id}
                      chart={chart}
                      variant="board"
                      active={activeChartId === chart.id}
                      onSelectName={(name) => locateFromName(name, chart.id)}
                    />
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="flex h-full items-center justify-center text-[11px] text-[var(--muted)]">
              {chartNavColumn ? "选择上方图类" : "选择左侧图类"}
            </p>
          )}
        </div>
      </div>
    ) : (
      <p className="flex h-full items-center justify-center text-[11px] text-[var(--muted)]">
        本拍暂无统计图
      </p>
    );

  /** 总览列图：图卡竖排可滚动 */
  const evidenceColumn = sideCharts.length ? (
    <>
      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto overflow-x-hidden pr-0.5">
        {rowCharts.map((chart) => (
          <div
            key={chart.id}
            className="h-[min(220px,42%)] min-h-[160px] shrink-0"
          >
            <SideChartCard
              chart={chart}
              variant="board"
              active={activeChartId === chart.id}
              onSelectName={(name) => locateFromName(name, chart.id)}
            />
          </div>
        ))}
      </div>
      <p className="mt-0.5 shrink-0 px-0.5 text-[9px] leading-tight text-[var(--muted)]">
        {overviewStackLeft ? "左列" : "右列"}竖滑 · {rowCharts.length} 张
      </p>
    </>
  ) : (
    <p className="flex h-full items-center justify-center text-[11px] text-[var(--muted)]">
      本拍暂无统计图
    </p>
  );

  const evidenceBody = chartNav ? (
    chartNavBody
  ) : sideCharts.length ? (
    <>
      <div className="chart-h-scroll min-h-0 min-w-0 flex-1 overflow-x-auto overflow-y-hidden">
        <div
          className="grid h-full min-h-0 gap-1.5"
          style={{
            width: `${(rowCharts.length / peekCols) * 100}%`,
            minWidth: "100%",
            gridTemplateColumns: `repeat(${rowCharts.length}, minmax(0, 1fr))`,
          }}
        >
          {rowCharts.map((chart) => (
            <SideChartCard
              key={chart.id}
              chart={chart}
              active={
                activeChartId === chart.id ||
                (spaceFloat && floatChart?.id === chart.id)
              }
              highlightName={matrix ? highlightQuery : null}
              onSelectName={
                spaceFloat
                  ? undefined
                  : (name) => locateFromName(name, chart.id)
              }
              onOpen={
                spaceFloat ? () => openFloatChart(chart) : undefined
              }
            />
          ))}
        </div>
      </div>
      <p className="mt-0.5 shrink-0 px-0.5 text-[9px] leading-tight text-[var(--muted)]">
        {spaceFloat
          ? `点图卡浮出单图 · 可拖拽 · 可切图种 · ${rowCharts.length} 张`
          : wideChartStrip
            ? `横滑看其余图卡 · ${rowCharts.length} 张`
            : chartOrderCaption(
                taskFocus,
                viewSide === "B",
                extendCharts.length > 0,
              )}
      </p>
    </>
  ) : (
    <p className="flex h-full items-center justify-center text-[11px] text-[var(--muted)]">
      本拍暂无统计图
    </p>
  );

  const problemLine =
    taskFocus === "intent"
      ? `当前分析问题：验证「${core.title}」的指向、阶段与空间依据`
      : `当前分析问题：识别当前态势下的主要威胁目标，并比较其优先级`;

  const evidenceCols = evidenceGridCols(rowCharts.length);
  const evidenceRows = Math.max(1, Math.ceil(rowCharts.length / evidenceCols));
  const evidenceBoard = sideCharts.length ? (
    <>
      <div
        className={`grid min-h-0 flex-1 gap-1.5 ${
          rowCharts.length === 1 ? "mx-auto w-full max-w-3xl" : ""
        }`}
        style={{
          gridTemplateColumns: `repeat(${evidenceCols}, minmax(0, 1fr))`,
          // 行高均分可用高度，铺满主区；多列控制单卡不至于过高
          gridTemplateRows: `repeat(${evidenceRows}, minmax(0, 1fr))`,
        }}
      >
        {rowCharts.map((chart) => (
          <SideChartCard
            key={chart.id}
            chart={chart}
            variant="board"
            active={activeChartId === chart.id}
            highlightName={matrix ? highlightQuery : null}
            onSelectName={(name) => locateFromName(name, chart.id)}
          />
        ))}
      </div>
      <p className="mt-1 shrink-0 text-[9px] leading-tight text-[var(--muted)]">
        {chartOrderCaption(
          taskFocus,
          viewSide === "B",
          extendCharts.length > 0,
        )}
        {" · "}点卡片中的目标会打开侧栏地图定位
      </p>
    </>
  ) : (
    <p className="flex h-full items-center justify-center text-[11px] text-[var(--muted)]">
      本拍暂无统计图
    </p>
  );

  const analysisStrip = (
    <div className="shrink-0 space-y-1.5 border-b border-[var(--line)] bg-[var(--panel-2)]/30 px-2.5 py-1.5">
      <div>
        <div className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
          问题 / 待验证判断
        </div>
        <p className="text-xs font-medium leading-snug text-[var(--ink)]">
          {problemLine}
        </p>
      </div>
      <div className="flex min-w-0 flex-wrap items-stretch gap-2">
        <div className="flex min-w-[200px] flex-[1_1_220px] items-center gap-2 rounded-lg bg-[var(--panel)] px-2 py-1 ring-1 ring-[var(--line)]">
          <div className="min-w-0 flex-1">
            <SlotHead
              compact
              en={taskFocus === "intent" ? "CLAIM" : "CORE"}
              zh={taskFocus === "intent" ? "主指向" : "核心"}
              title={core.title}
            />
          </div>
          <button
            type="button"
            disabled={!core.locateQuery}
            onClick={() =>
              locate(core.locateQuery, {
                color: coreColor,
                key: "core",
                axis: core.axis,
                queries:
                  (core.locateQueries?.length ?? 0) > 1
                    ? core.locateQueries
                    : undefined,
              })
            }
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded px-2 text-[10px] font-medium text-white disabled:opacity-40"
            style={{
              background: coreColor,
              boxShadow:
                focusKey === "core" ? `0 0 0 2px ${coreColor}` : undefined,
            }}
          >
            <MapPin className="h-3 w-3" />
            定位
          </button>
        </div>
        <div className="flex min-w-[240px] flex-[2_1_320px] flex-col gap-1 rounded-lg bg-[var(--panel)] px-2 py-1 ring-1 ring-[var(--line)]">
          <SlotHead
            compact
            en={taskFocus === "intent" ? "TRACKS" : "PRIORITY"}
            zh={taskFocus === "intent" ? "依据" : "排序"}
          />
          <div className="flex min-w-0 flex-wrap gap-1">
            {priorities.length ? (
              priorities.map((p) => (
                <div key={p.id} className="min-w-[140px] flex-1">
                  <LocatorRow
                    item={p}
                    active={focusKey === p.id}
                    onPick={() => pickLocator(p)}
                  />
                </div>
              ))
            ) : (
              <p className="py-1 text-[10px] text-[var(--muted)]">暂无条目</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (evidenceFirst) {
    return (
      <section className="relative flex h-full min-h-0 min-w-0 max-w-full flex-1 flex-col overflow-hidden rounded-lg bg-[var(--panel-2)]/50 ring-1 ring-[var(--line)]">
        <div className="relative z-[1100] flex shrink-0 items-center gap-2 border-b border-[var(--line)] bg-[var(--panel)] px-3 py-1">
          <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-0.5">
            {titleBar}
          </div>
          <button
            type="button"
            className={`inline-flex shrink-0 items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium ${
              mapOpen
                ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                : "bg-[var(--panel-2)] text-[var(--ink)] hover:bg-[var(--panel-3)]"
            }`}
            onClick={() => setMapOpen((o) => !o)}
            aria-expanded={mapOpen}
          >
            <MapIcon className="h-3.5 w-3.5" />
            {mapOpen ? "收起地图" : "地图"}
          </button>
        </div>
        {analysisStrip}
        <div className="relative z-10 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden px-2 py-1.5">
          {evidenceBoard}
        </div>

        <aside
          className="absolute z-[1200] flex w-[min(440px,42%)] flex-col overflow-hidden rounded-md bg-[var(--panel)] shadow-xl ring-1 ring-[var(--line)] transition-transform duration-300 ease-out"
          style={{
            top: 40,
            right: 8,
            bottom: 8,
            transform: mapOpen ? "translateX(0)" : "translateX(110%)",
            pointerEvents: mapOpen ? "auto" : "none",
          }}
          aria-hidden={!mapOpen}
          inert={!mapOpen || undefined}
        >
          <div className="flex shrink-0 items-center justify-between border-b border-[var(--line)] px-2 py-1">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              <MapIcon className="h-3.5 w-3.5 text-[var(--accent)]" />
              战场态势
              <span className="font-normal normal-case tracking-normal text-[var(--muted)]">
                空间证据
              </span>
            </span>
            <button
              type="button"
              className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] text-[var(--muted)] hover:bg-[var(--panel-3)] hover:text-[var(--ink)]"
              onClick={() => setMapOpen(false)}
            >
              <X className="h-3 w-3" />
              收起
            </button>
          </div>
          <div className="map-shell relative min-h-0 flex-1 overflow-hidden">
            {mapEl}
          </div>
        </aside>
      </section>
    );
  }

  if (overlay) {
    const evidenceH = 236;
    return (
      <section className="relative h-full min-h-0 min-w-0 max-w-full flex-1 overflow-hidden rounded-lg bg-[#1a2420] ring-1 ring-[var(--line)]">
        <div className="map-shell absolute inset-0 overflow-hidden">
          {mapEl}
        </div>

        <div className="pointer-events-none absolute inset-x-0 top-0 z-[1210] flex items-start gap-2 pl-14 pr-2 pt-2">
          <div className="pointer-events-auto flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 gap-y-0.5 rounded-md bg-[var(--panel)]/92 px-3 py-1 shadow-md ring-1 ring-black/10 backdrop-blur-md">
            {titleBar}
            {spaceFloat ? (
              <span className="rounded bg-[var(--panel-3)] px-1.5 py-px text-[9px] font-medium text-[var(--muted)]">
                {layout.shortLabel}
              </span>
            ) : null}
          </div>
        </div>

        {!analysisOpen ? (
          <button
            type="button"
            className="absolute right-2 top-24 z-[1210] flex h-28 w-8 flex-col items-center justify-center gap-1 rounded-md bg-[var(--panel)]/94 text-[10px] font-semibold tracking-wide text-[var(--ink)] shadow-lg ring-1 ring-black/15 backdrop-blur-md hover:bg-[var(--panel)]"
            onClick={() => setAnalysisOpen(true)}
            aria-expanded={false}
          >
            <PanelRight className="h-3.5 w-3.5" />
            <span className="[writing-mode:vertical-rl]">分析</span>
          </button>
        ) : null}

        <aside
          className="absolute z-[1200] flex w-[min(280px,38%)] flex-col overflow-hidden rounded-md bg-[var(--panel)]/95 shadow-xl ring-1 ring-black/15 backdrop-blur-md transition-[transform,bottom] duration-300 ease-out"
          style={{
            top: 52,
            right: 8,
            bottom: spaceFloat
              ? 56
              : evidenceOpen
                ? evidenceH + 16
                : 48,
            transform: analysisOpen ? "translateX(0)" : "translateX(110%)",
            pointerEvents: analysisOpen ? "auto" : "none",
          }}
          aria-hidden={!analysisOpen}
        >
          <div className="flex shrink-0 items-center justify-between border-b border-[var(--line)] px-2 py-1">
            <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)]">
              {taskFocus === "intent" ? "CLAIM / TRACKS" : "CORE / PRIORITY"}
            </span>
            <button
              type="button"
              className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] text-[var(--muted)] hover:bg-[var(--panel-3)] hover:text-[var(--ink)]"
              onClick={() => setAnalysisOpen(false)}
            >
              <X className="h-3 w-3" />
              收起
            </button>
          </div>
          <div className="flex min-h-0 flex-1 flex-col divide-y divide-[var(--line)]">
            {analysisBody}
          </div>
        </aside>

        {spaceFloat ? (
          <div className="absolute bottom-3 left-3 z-[1190] flex flex-col items-start gap-1.5">
            {chartPickerOpen ? (
              <div className="max-h-[min(240px,40vh)] w-[min(220px,70vw)] overflow-hidden rounded-md bg-[var(--panel)]/96 shadow-xl ring-1 ring-black/15 backdrop-blur-md">
                <div className="flex items-center justify-between border-b border-[var(--line)] px-2 py-1">
                  <span className="text-[10px] font-semibold text-[var(--muted)]">
                    选择图表 · {rowCharts.length}
                  </span>
                  <button
                    type="button"
                    className="rounded p-0.5 text-[var(--muted)] hover:bg-[var(--panel-3)] hover:text-[var(--ink)]"
                    onClick={() => setChartPickerOpen(false)}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
                <div className="max-h-[200px] space-y-0.5 overflow-y-auto p-1">
                  {rowCharts.length ? (
                    rowCharts.map((chart) => {
                      const on = floatChart?.id === chart.id;
                      return (
                        <button
                          key={chart.id}
                          type="button"
                          className={`flex w-full items-center gap-1.5 rounded px-1.5 py-1 text-left text-[11px] ${
                            on
                              ? "bg-[var(--accent)] font-semibold text-[var(--accent-fg)]"
                              : "bg-[var(--panel)] text-[var(--ink)] ring-1 ring-[var(--line)] hover:ring-[var(--accent)]"
                          }`}
                          onClick={() => openFloatChart(chart)}
                        >
                          <span className="min-w-0 flex-1 truncate">
                            {chartQuestion(chart)}
                          </span>
                        </button>
                      );
                    })
                  ) : (
                    <p className="px-1.5 py-2 text-[10px] text-[var(--muted)]">
                      本拍暂无统计图
                    </p>
                  )}
                </div>
              </div>
            ) : null}
            <button
              type="button"
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-semibold shadow-lg ring-1 backdrop-blur-md ${
                chartPickerOpen || floatChart
                  ? "bg-[var(--accent)] text-[var(--accent-fg)] ring-[var(--accent)]"
                  : "bg-[var(--panel)]/95 text-[var(--ink)] ring-black/15 hover:bg-[var(--panel)]"
              }`}
              onClick={() => setChartPickerOpen((o) => !o)}
              aria-expanded={chartPickerOpen}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              {floatChart ? "切换图表" : "显示图表"}
            </button>
          </div>
        ) : (
          <div
            className="absolute z-[1190] flex flex-col overflow-hidden rounded-md bg-[var(--panel)]/95 shadow-xl ring-1 ring-black/15 backdrop-blur-md transition-[height,right] duration-300 ease-out"
            style={{
              left: 8,
              right: analysisOpen ? "min(296px, calc(38% + 16px))" : 8,
              bottom: 8,
              height: evidenceOpen ? evidenceH : 36,
            }}
          >
            <button
              type="button"
              className="flex h-9 shrink-0 items-center justify-between gap-2 px-2.5 text-[11px] font-medium text-[var(--ink)] hover:bg-[var(--panel-2)]/60"
              onClick={() => setEvidenceOpen((o) => !o)}
              aria-expanded={evidenceOpen}
            >
              <span className="inline-flex items-center gap-1.5">
                <ChevronUp
                  className={`h-3.5 w-3.5 transition-transform ${evidenceOpen ? "rotate-180" : ""}`}
                />
                证据
                <span className="text-[10px] font-normal text-[var(--muted)]">
                  {rowCharts.length} 张问句卡
                </span>
              </span>
              <span className="text-[10px] text-[var(--muted)]">
                {evidenceOpen ? "收起" : "展开"}
              </span>
            </button>
            <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden px-2 pb-1">
              {evidenceBody}
            </div>
          </div>
        )}

        {spaceFloat && floatDisplayChart ? (
          <div
            className="absolute z-[1300] flex flex-col overflow-hidden rounded-md bg-[var(--panel)]/96 shadow-2xl ring-1 ring-black/20 backdrop-blur-md"
            style={{
              left: floatPos.x,
              top: floatPos.y,
              width: floatSize.w,
              height: floatSize.h,
              maxWidth: "calc(100% - 16px)",
              maxHeight: "calc(100% - 16px)",
            }}
          >
            <div
              className="flex shrink-0 cursor-grab items-center gap-1.5 border-b border-[var(--line)] bg-[var(--panel-2)]/80 px-2 py-1 active:cursor-grabbing"
              onPointerDown={startFloatDrag}
              onPointerMove={moveFloatDrag}
              onPointerUp={endFloatDrag}
              onPointerCancel={endFloatDrag}
            >
              <GripVertical className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" />
              <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-[var(--ink)]">
                {chartQuestion(floatDisplayChart)}
              </span>
              <span className="shrink-0 tabular-nums text-[9px] text-[var(--muted)]">
                {Math.round(floatSize.w)}×{Math.round(floatSize.h)}
              </span>
              <button
                type="button"
                className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] text-[var(--muted)] hover:bg-[var(--panel-3)] hover:text-[var(--ink)]"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => {
                  setFloatChart(null);
                  setFloatType(null);
                }}
              >
                <X className="h-3 w-3" />
                关闭
              </button>
            </div>
            {floatTypeOptions.length > 1 ? (
              <div
                className="flex shrink-0 gap-1 overflow-x-auto border-b border-[var(--line)] px-2 py-1"
                onPointerDown={(e) => e.stopPropagation()}
              >
                <span className="shrink-0 self-center text-[9px] text-[var(--muted)]">
                  图种
                </span>
                {floatTypeOptions.map((t) => {
                  const on = t === (floatType ?? floatDisplayChart.type);
                  return (
                    <button
                      key={t}
                      type="button"
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] ${
                        on
                          ? "bg-[var(--accent)] font-semibold text-[var(--accent-fg)]"
                          : "bg-[var(--panel-2)] text-[var(--muted)] ring-1 ring-[var(--line)]"
                      }`}
                      onClick={() => setFloatType(t)}
                    >
                      {chartTypeLabel(t)}
                    </button>
                  );
                })}
              </div>
            ) : null}
            <div className="min-h-0 min-w-0 flex-1 overflow-hidden p-1.5 pb-3">
              <SideChartCard
                chart={floatDisplayChart}
                variant="board"
                active
                onSelectName={(name) =>
                  locateFromName(name, floatDisplayChart.id)
                }
              />
            </div>
            <div
              className="absolute bottom-0 right-0 z-10 flex h-4 w-4 cursor-se-resize items-end justify-end p-0.5"
              onPointerDown={startFloatResize}
              onPointerMove={moveFloatResize}
              onPointerUp={endFloatResize}
              onPointerCancel={endFloatResize}
              title="拖拽缩放"
              aria-label="拖拽缩放浮图"
            >
              <span className="h-2.5 w-2.5 border-b-2 border-r-2 border-[var(--muted)] opacity-80" />
            </div>
          </div>
        ) : null}
      </section>
    );
  }

  const narrativeStrip = (
    <div
      className={`flex min-h-0 items-start gap-2.5 bg-[var(--panel-2)] px-3 py-2.5 ${
        narrativeTop
          ? "border-b-2 border-[var(--accent)]"
          : "border-t-2 border-[var(--accent)]"
      }`}
    >
      <span className="mt-0.5 shrink-0 rounded bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-[var(--accent-fg)]">
        结论
      </span>
      <p className="min-w-0 flex-1 text-[12px] font-medium leading-snug text-[var(--ink)] line-clamp-2">
        {spec.narrative?.trim() ||
          (matrix
            ? narrativeTop
              ? "（矩阵·顶结：标题下结论；地图与 CORE/PRIORITY 主区）"
              : "（矩阵·底结：底栏结论；地图与 CORE/PRIORITY 主区）"
            : narrativeTop
              ? "（并重·顶结：标题下结论；图卡在右栏分析下方）"
              : "（并重壳：底栏结论条；图卡在右栏分析下方）")}
      </p>
    </div>
  );

  /** 轨内结论：图类 / 并重·排下 均贴 PRIORITY 下 */
  const railConclusionBlock = (
    placeholder: string,
    opts?: { tall?: boolean },
  ) => (
    <div
      className={`shrink-0 border-t-2 border-[var(--accent)] bg-[var(--panel-2)]/55 px-2 py-2.5 ${
        opts?.tall
          ? "min-h-[12.5rem] basis-[42%] overflow-auto"
          : "min-h-[7.5rem]"
      }`}
    >
      <div className="mb-1.5 flex items-center gap-1">
        <span className="rounded bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-[var(--accent-fg)]">
          结论
        </span>
      </div>
      <p
        className={`text-[12px] font-medium leading-relaxed text-[var(--ink)] ${
          opts?.tall ? "line-clamp-[10]" : "line-clamp-6"
        }`}
      >
        {spec.narrative?.trim() || placeholder}
      </p>
    </div>
  );

  const chartNavRailConclusion = railConclusionBlock(
    "（图类壳：CORE/PRIORITY 下结论；配合选图细看）",
    { tall: chartNavColumn },
  );

  const balancedCoreConclusion = railConclusionBlock(
    "（并重·排下：结论贴 PRIORITY/排序下方；再接图卡）",
  );

  // split：总览两翼 = 左CORE / 中地图 / 右PRIORITY / 底图卡
  if (overviewWings) {
    return (
      <section className="relative flex h-full min-h-0 min-w-0 max-w-full flex-1 flex-col overflow-hidden rounded-lg bg-[var(--panel)] ring-1 ring-[var(--line)]">
        <div className="grid h-full min-h-full shrink-0 grid-rows-[auto_minmax(0,1fr)_minmax(168px,28%)]">
          <div className="relative z-[1100] flex shrink-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 border-b border-[var(--line)] px-3 py-1">
            {titleBar}
            <span className="rounded bg-[var(--panel-3)] px-1.5 py-px text-[9px] font-medium text-[var(--muted)]">
              {layout.shortLabel}
            </span>
          </div>
          <div className="grid min-h-0 grid-cols-[minmax(140px,18%)_minmax(0,1fr)_minmax(160px,20%)] overflow-hidden border-b border-[var(--line)]">
            <aside className="flex min-h-0 flex-col overflow-hidden border-r border-[var(--line)] bg-[var(--panel-2)]/35">
              {coreBlock}
            </aside>
            <div className="map-shell relative min-h-0 overflow-hidden">
              {mapEl}
            </div>
            <aside className="flex min-h-0 flex-col overflow-hidden border-l border-[var(--line)] bg-[var(--panel-2)]/35">
              {priorityBlock}
            </aside>
          </div>
          <div className="flex min-h-0 min-w-0 flex-col overflow-hidden px-2 pb-1 pt-1">
            {evidenceBody}
          </div>
        </div>
      </section>
    );
  }

  // split：总览双图列 = 顶 CORE|PRIORITY · 左图列 · 中地图 · 右图列
  if (overviewDualCharts) {
    const mid = Math.ceil(rowCharts.length / 2);
    const leftCharts = rowCharts.slice(0, mid);
    const rightCharts = rowCharts.slice(mid);
    const chartColOf = (charts: typeof rowCharts, side: "左" | "右") =>
      charts.length ? (
        <>
          <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto overflow-x-hidden pr-0.5">
            {charts.map((chart) => (
              <div
                key={chart.id}
                className="h-[min(220px,42%)] min-h-[160px] shrink-0"
              >
                <SideChartCard
                  chart={chart}
                  variant="board"
                  active={activeChartId === chart.id}
                  onSelectName={(name) => locateFromName(name, chart.id)}
                />
              </div>
            ))}
          </div>
          <p className="mt-0.5 shrink-0 px-0.5 text-[9px] leading-tight text-[var(--muted)]">
            {side}列 · {charts.length} 张
          </p>
        </>
      ) : (
        <p className="flex h-full items-center justify-center text-[11px] text-[var(--muted)]">
          {side}列暂无图
        </p>
      );
    return (
      <section className="relative flex h-full min-h-0 min-w-0 max-w-full flex-1 flex-col overflow-hidden rounded-lg bg-[var(--panel)] ring-1 ring-[var(--line)]">
        <div className="grid h-full min-h-full shrink-0 grid-rows-[auto_minmax(108px,22%)_minmax(0,1fr)]">
          <div className="relative z-[1100] flex shrink-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 border-b border-[var(--line)] px-3 py-1">
            {titleBar}
            <span className="rounded bg-[var(--panel-3)] px-1.5 py-px text-[9px] font-medium text-[var(--muted)]">
              {layout.shortLabel}
            </span>
          </div>
          <aside className="grid min-h-0 grid-cols-[minmax(120px,28%)_minmax(0,1fr)] divide-x divide-[var(--line)] overflow-hidden border-b border-[var(--line)] bg-[var(--panel-2)]/35">
            {coreBlock}
            {priorityBlock}
          </aside>
          <div className="grid min-h-0 grid-cols-[minmax(200px,26%)_minmax(0,1fr)_minmax(200px,26%)] overflow-hidden">
            <aside className="flex min-h-0 flex-col overflow-hidden border-r border-[var(--line)] bg-[var(--panel-2)]/25 px-1.5 py-1">
              {chartColOf(leftCharts, "左")}
            </aside>
            <div className="map-shell relative min-h-0 overflow-hidden">
              {mapEl}
            </div>
            <aside className="flex min-h-0 flex-col overflow-hidden border-l border-[var(--line)] bg-[var(--panel-2)]/25 px-1.5 py-1">
              {chartColOf(rightCharts, "右")}
            </aside>
          </div>
        </div>
      </section>
    );
  }

  // 图类·左/右列：一侧图类/图卡 · 中态势图 · 另一侧 CORE/PRIORITY+结论（左右等宽）
  if (chartNavColumn) {
    const navPane = (
      <aside
        className={`flex min-h-0 flex-col overflow-hidden bg-[var(--panel-2)]/25 px-1.5 py-1 ${
          chartNavRight
            ? "border-l border-[var(--line)]"
            : "border-r border-[var(--line)]"
        }`}
      >
        {chartNavBody}
      </aside>
    );
    const railPane = (
      <aside
        className={`flex min-h-0 flex-col overflow-hidden bg-[var(--panel-2)]/35 ${
          chartNavRight
            ? "border-r border-[var(--line)]"
            : "border-l border-[var(--line)]"
        }`}
      >
        <div className="flex min-h-0 flex-1 flex-col divide-y divide-[var(--line)] overflow-hidden">
          {analysisBody}
        </div>
        {chartNavRailConclusion}
      </aside>
    );
    return (
      <section className="relative flex h-full min-h-0 min-w-0 max-w-full flex-1 flex-col overflow-hidden rounded-lg bg-[var(--panel)] ring-1 ring-[var(--line)]">
        <div className="grid h-full min-h-full shrink-0 grid-rows-[auto_minmax(0,1fr)]">
          <div className="relative z-[1100] flex shrink-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 border-b border-[var(--line)] px-3 py-1">
            {titleBar}
            <span className="rounded bg-[var(--panel-3)] px-1.5 py-px text-[9px] font-medium text-[var(--muted)]">
              {layout.shortLabel}
            </span>
          </div>
          <div className="grid min-h-0 grid-cols-[minmax(160px,22%)_minmax(0,1fr)_minmax(160px,22%)] overflow-hidden">
            {chartNavRight ? (
              <>
                {railPane}
                <div className="map-shell relative min-h-0 overflow-hidden">
                  {mapEl}
                </div>
                {navPane}
              </>
            ) : (
              <>
                {navPane}
                <div className="map-shell relative min-h-0 overflow-hidden">
                  {mapEl}
                </div>
                {railPane}
              </>
            )}
          </div>
        </div>
      </section>
    );
  }

  // 并重·上图：上态势图 · 下左核心/排序(+排下结论) · 下右证据图卡
  if (balancedMapTop) {
    return (
      <section className="relative flex h-full min-h-0 min-w-0 max-w-full flex-1 flex-col overflow-hidden rounded-lg bg-[var(--panel)] ring-1 ring-[var(--line)]">
        <div
          className={`grid h-full min-h-full shrink-0 ${
            showNarrative
              ? narrativeTop
                ? "grid-rows-[auto_auto_minmax(0,1fr)_minmax(200px,38%)]"
                : "grid-rows-[auto_minmax(0,1fr)_minmax(200px,38%)_auto]"
              : "grid-rows-[auto_minmax(0,1fr)_minmax(220px,40%)]"
          }`}
        >
          <div className="relative z-[1100] flex shrink-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 border-b border-[var(--line)] px-3 py-1">
            {titleBar}
            <span className="rounded bg-[var(--panel-3)] px-1.5 py-px text-[9px] font-medium text-[var(--muted)]">
              {layout.shortLabel}
            </span>
          </div>
          {showNarrative && narrativeTop ? narrativeStrip : null}
          <div className="map-shell relative min-h-0 overflow-hidden border-b border-[var(--line)]">
            {mapEl}
          </div>
          <div className="grid min-h-0 grid-cols-[minmax(200px,38%)_minmax(0,1fr)] overflow-hidden">
            <aside className="flex min-h-0 flex-col divide-y divide-[var(--line)] overflow-hidden border-r border-[var(--line)] bg-[var(--panel-2)]/35">
              {balancedCore ? (
                <>
                  {coreBlock}
                  {priorityBlock}
                  {balancedCoreConclusion}
                </>
              ) : (
                analysisBody
              )}
            </aside>
            <aside className="flex min-h-0 min-w-0 flex-col overflow-hidden bg-[var(--panel-2)]/25 px-1.5 py-1">
              {evidenceBody}
            </aside>
          </div>
          {showNarrative && narrativeBottom ? narrativeStrip : null}
        </div>
      </section>
    );
  }

  // split：总览 = 底栏图卡；总览列图 = CORE/地图叠一侧 + 图卡竖列；并重/矩阵见下
  if (overviewStack) {
    const analysisPane = (
      <aside
        className={`flex min-h-0 flex-col divide-y divide-[var(--line)] overflow-hidden bg-[var(--panel-2)]/35 ${
          overviewStackMapTop
            ? "border-t border-[var(--line)]"
            : "border-b border-[var(--line)]"
        }`}
      >
        {analysisBody}
      </aside>
    );
    const mapPane = (
      <div className="map-shell relative min-h-0 overflow-hidden">{mapEl}</div>
    );
    const coreMapStack = (
      <div
        className={`grid min-h-0 overflow-hidden ${
          overviewStackMapTop
            ? "grid-rows-[minmax(0,1fr)_minmax(150px,34%)]"
            : "grid-rows-[minmax(150px,34%)_minmax(0,1fr)]"
        } ${
          overviewStackLeft
            ? "border-l border-[var(--line)]"
            : "border-r border-[var(--line)]"
        }`}
      >
        {overviewStackMapTop ? (
          <>
            {mapPane}
            {analysisPane}
          </>
        ) : (
          <>
            {analysisPane}
            {mapPane}
          </>
        )}
      </div>
    );
    const chartCol = (
      <aside className="flex min-h-0 flex-col overflow-hidden bg-[var(--panel-2)]/25 px-1.5 py-1">
        {evidenceColumn}
      </aside>
    );
    return (
      <section className="relative flex h-full min-h-0 min-w-0 max-w-full flex-1 flex-col overflow-hidden rounded-lg bg-[var(--panel)] ring-1 ring-[var(--line)]">
        <div className="grid h-full min-h-full shrink-0 grid-rows-[auto_minmax(0,1fr)]">
          <div className="relative z-[1100] flex shrink-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 border-b border-[var(--line)] px-3 py-1">
            {titleBar}
            <span className="rounded bg-[var(--panel-3)] px-1.5 py-px text-[9px] font-medium text-[var(--muted)]">
              {layout.shortLabel}
            </span>
          </div>
          <div
            className={`grid min-h-0 overflow-hidden ${
              overviewStackLeft
                ? "grid-cols-[minmax(260px,36%)_minmax(0,1fr)]"
                : "grid-cols-[minmax(0,1fr)_minmax(260px,36%)]"
            }`}
          >
            {overviewStackLeft ? (
              <>
                {chartCol}
                {coreMapStack}
              </>
            ) : (
              <>
                {coreMapStack}
                {chartCol}
              </>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative flex h-full min-h-0 min-w-0 max-w-full flex-1 flex-col overflow-hidden rounded-lg bg-[var(--panel)] ring-1 ring-[var(--line)]">
      <div
        className={`grid h-full min-h-full shrink-0 ${
          showNarrative
            ? narrativeTop
              ? "grid-rows-[auto_auto_minmax(0,1fr)]"
              : "grid-rows-[auto_minmax(0,1fr)_auto]"
            : matrix || balancedCore
              ? "grid-rows-[auto_minmax(0,1fr)]"
              : chartNavTop
                ? "grid-rows-[auto_minmax(156px,30%)_minmax(0,1fr)]"
                : chartNav
                  ? "grid-rows-[auto_minmax(0,1fr)_minmax(156px,30%)]"
                  : taskFocus === "intent"
                    ? "grid-rows-[auto_minmax(0,1fr)_minmax(168px,28%)]"
                    : "grid-rows-[auto_minmax(0,1fr)_minmax(228px,40%)]"
        }`}
      >
        <div className="relative z-[1100] flex shrink-0 flex-wrap items-baseline gap-x-2 gap-y-0.5 border-b border-[var(--line)] px-3 py-1">
          {titleBar}
          {balanced || matrix || chartNav ? (
            <span className="rounded bg-[var(--panel-3)] px-1.5 py-px text-[9px] font-medium text-[var(--muted)]">
              {layout.shortLabel}
            </span>
          ) : null}
        </div>

        {showNarrative && narrativeTop ? narrativeStrip : null}

        {chartNavTop ? (
          <div className="flex min-h-0 min-w-0 flex-col overflow-hidden border-b border-[var(--line)] px-2 pb-1 pt-1">
            {evidenceBody}
          </div>
        ) : null}

        <div
          className={`grid min-h-0 overflow-hidden ${
            balanced || matrix || chartNavTop ? "" : "border-b border-[var(--line)]"
          } ${
            balanced
              ? balancedMapRight
                ? "grid-cols-[minmax(300px,44%)_minmax(0,1fr)]"
                : "grid-cols-[minmax(0,1fr)_minmax(300px,44%)]"
              : matrixSplit
                ? matrixSplit.axis === "lr"
                  ? matrixSplit.mapFirst
                    ? "grid-cols-[minmax(0,1fr)_minmax(148px,18%)]"
                    : "grid-cols-[minmax(148px,18%)_minmax(0,1fr)]"
                  : matrixSplit.mapFirst
                    ? "grid-rows-[minmax(0,1fr)_minmax(108px,22%)]"
                    : "grid-rows-[minmax(108px,22%)_minmax(0,1fr)]"
                : chartNav
                  ? "grid-cols-[minmax(0,1fr)_minmax(220px,32%)]"
                  : "grid-cols-[minmax(0,1fr)_minmax(168px,210px)]"
          }`}
        >
          {(() => {
            const mapBorder =
              matrixSplit?.axis === "tb"
                ? matrixSplit.mapFirst
                  ? "border-b border-[var(--line)]"
                  : "border-t border-[var(--line)]"
                : matrixSplit && !matrixSplit.mapFirst
                  ? "border-l border-[var(--line)]"
                  : balancedMapRight
                    ? "border-l border-[var(--line)]"
                    : "border-r border-[var(--line)]";
            const mapPane = (
              <div
                className={`map-shell relative min-h-0 overflow-hidden ${mapBorder}`}
              >
                {mapEl}
                {matrixInsetOverlay}
              </div>
            );
            const railPane = balanced ? (
              <aside
                className={`flex min-h-0 flex-col overflow-hidden bg-[var(--panel-2)]/35 ${
                  balancedMapRight ? "border-r border-[var(--line)]" : ""
                }`}
              >
                <div className="flex min-h-0 flex-[1.05] flex-col divide-y divide-[var(--line)] overflow-hidden border-b border-[var(--line)]">
                  {balancedCore ? (
                    <>
                      {coreBlock}
                      {priorityBlock}
                      {balancedCoreConclusion}
                    </>
                  ) : (
                    analysisBody
                  )}
                </div>
                <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden px-1.5 py-1">
                  {evidenceBody}
                </div>
              </aside>
            ) : chartNav ? (
              <aside className="flex min-h-0 flex-col overflow-hidden bg-[var(--panel-2)]/35">
                <div className="flex min-h-0 flex-1 flex-col divide-y divide-[var(--line)] overflow-hidden">
                  {analysisBody}
                </div>
                {chartNavRailConclusion}
              </aside>
            ) : (
              <aside
                className={`flex min-h-0 flex-col divide-y divide-[var(--line)] bg-[var(--panel-2)]/35 ${
                  matrixSplit?.axis === "tb"
                    ? matrixSplit.mapFirst
                      ? ""
                      : "min-h-0"
                    : ""
                } ${
                  matrixSplit?.axis === "tb"
                    ? "overflow-auto"
                    : "overflow-hidden"
                }`}
              >
                {analysisBody}
              </aside>
            );
            if (
              (matrixSplit && !matrixSplit.mapFirst) ||
              balancedMapRight
            ) {
              return (
                <>
                  {railPane}
                  {mapPane}
                </>
              );
            }
            return (
              <>
                {mapPane}
                {railPane}
              </>
            );
          })()}
        </div>

        {showNarrative && narrativeBottom ? (
          narrativeStrip
        ) : matrix || balanced || chartNavTop ? null : (
          <div className="flex min-h-0 min-w-0 flex-col overflow-hidden px-2 pb-1 pt-1">
            {evidenceBody}
          </div>
        )}
      </div>
    </section>
  );
}
