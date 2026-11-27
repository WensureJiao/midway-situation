/**
 * 图表模板库：全部问句平等待选，不区分「任务已选 / 未选」。
 * 仅按目录分区：态势（对照槽同源）/ 兵力 / 扩展。
 * 库条目的 type / 问句必须与物化后的 ChartSpec 一致。
 */
import {
  buildAllTaskCompareCharts,
  chartAsType,
  forceLandingScatterSeries,
} from "./compareCharts";
import { chartTypeLabel } from "./chartTypes";
import {
  buildFixedCharts,
  generateSituationLocal,
} from "./localSituation";
import {
  buildDefaultProfile,
  mergeProfile,
  type ChartTemplateProfile,
} from "./chartTemplateProfile";
import { SHARED_CHART_SLOTS } from "./vmmpChartSelect";
import type {
  ChartSpec,
  ChartType,
  CompactUnit,
  SituationViewSpec,
  SlicePack,
  TaskFocus,
} from "./types";

/** 目录分区（非选图状态）：态势 | 兵力 | 扩展 */
export type ChartLibrarySource = "situation" | "force" | "extended";

export type ChartLibraryEntry = {
  /** 模板 ID：系统调用唯一标识 */
  id: string;
  family: string;
  type: ChartType;
  /** 图表名称 */
  title: string;
  question: string;
  /** 问句级短名（不含图种）；同 family 多变体共用 */
  shortLabel: string;
  /** 适用任务 */
  tasks: Array<TaskFocus | "force">;
  source: ChartLibrarySource;
  topic: string;
  why: string;
  /** 相对地图是否新编码 */
  encodingNote: string;
  /**
   * 统一描述规范：子任务 / 字段要求 / 拓扑 / 编码 / 交互 / 适用·禁用条件。
   * 供 LLM 与四步选图使用。
   */
  profile?: ChartTemplateProfile;
  /**
   * 数据门控：模板可预览；false 时不参与最终选图。
   * 由物化阶段按切片实测写入。
   */
  dataReady?: boolean;
  /** 门控说明（缺数 / 通过原因） */
  dataGateReason?: string;
};

/** 一个分析问句 + 其下可选图种（呈现时由选图/LLM 择优） */
export type ChartQuestionGroup = {
  family: string;
  question: string;
  shortLabel: string;
  title: string;
  tasks: Array<TaskFocus | "force">;
  sources: ChartLibrarySource[];
  topic: string;
  variants: ChartLibraryEntry[];
};

function midwayAnchor(pack: SlicePack): { lat: number; lon: number } {
  const all = [...pack.sides.USN.units, ...pack.sides.IJN.units];
  const midway =
    all.find((u) => /中途岛|Midway/i.test(u.name)) ||
    all.find((u) => u.unit_type === "Facility");
  if (midway) return { lat: midway.latitude, lon: midway.longitude };
  return { lat: 28.207, lon: -177.382 };
}

function nmFrom(
  lat: number,
  lon: number,
  oLat: number,
  oLon: number,
): number {
  const northNm = (lat - oLat) * 60;
  const eastNm = (lon - oLon) * 60 * Math.cos((oLat * Math.PI) / 180);
  return Math.round(Math.hypot(eastNm, northNm) * 10) / 10;
}

function shortShip(name: string, max = 10): string {
  const n = name.replace(/^IJN\s+/i, "").replace(/^USS\s+/i, "").trim();
  return n.length > max ? `${n.slice(0, max)}…` : n;
}

function carriersOf(units: CompactUnit[]): CompactUnit[] {
  return units.filter(
    (u) => u.unit_type === "Ship" && /航空母舰|Carrier|CV/i.test(u.unit_class),
  );
}

function typeBadge(type: ChartType): string {
  return chartTypeLabel(type);
}

/** 同问句多种图种时，短标签用同一名称 + 图种后缀区分 */
function withTypeSuffix(
  base: string,
  type: ChartType,
  siblingCount: number,
): string {
  if (siblingCount <= 1) return base;
  return `${base}·${typeBadge(type)}`;
}

/** 美日兵力对照 */
export function buildForceBalanceChart(pack: SlicePack): ChartSpec {
  const us = pack.sides.USN.summary;
  const ij = pack.sides.IJN.summary;
  const metrics = [
    { name: "水面舰", us: us.ship_count ?? 0, ij: ij.ship_count ?? 0 },
    {
      name: "在空飞机",
      us: us.airborne_aircraft_count ?? 0,
      ij: ij.airborne_aircraft_count ?? 0,
    },
    {
      name: "损伤舰",
      us: us.ship_damaged_count ?? 0,
      ij: ij.ship_damaged_count ?? 0,
    },
    {
      name: "就绪舰载机",
      us: us.embarked_ready_count ?? 0,
      ij: ij.embarked_ready_count ?? 0,
    },
  ];
  const series: ChartSpec["series"] = [];
  for (const m of metrics) {
    series.push({
      name: m.name,
      value: m.us,
      side: "USN",
      group: "美方",
      detail: `美方 ${m.name}：${m.us}`,
    });
    series.push({
      name: m.name,
      value: m.ij,
      side: "IJN",
      group: "日方",
      detail: `日方 ${m.name}：${m.ij}`,
    });
  }
  return {
    id: "lib-force-balance",
    type: "grouped_bar",
    title: "美日兵力结构对照",
    description: "分组柱：舰/在空/损伤/就绪机；看结构差，不看经纬度",
    series,
  };
}

/** 航母就绪库存热力：舰×（就绪/未就绪） */
export function buildCarrierReadyHeat(pack: SlicePack): ChartSpec {
  const rows: ChartSpec["series"] = [];
  for (const side of ["USN", "IJN"] as const) {
    for (const u of carriersOf(pack.sides[side].units)) {
      const ready = u.embarked_ready_count ?? 0;
      const total = u.embarked_aircraft_count ?? ready;
      const notReady = Math.max(0, total - ready);
      const label = `${side === "USN" ? "美" : "日"}·${shortShip(u.name, 8)}`;
      rows.push({
        name: "就绪",
        value: ready,
        group: label,
        side,
        detail: `${u.name}\n就绪 ${ready} / 舰载 ${total}`,
      });
      rows.push({
        name: "未就绪",
        value: notReady,
        group: label,
        side,
        detail: `${u.name}\n未就绪 ${notReady} / 舰载 ${total}`,
      });
    }
  }
  if (!rows.length) {
    rows.push({
      name: "就绪",
      value: 0,
      group: "（无航母）",
      detail: "本片无航母单位",
    });
  }
  return {
    id: "lib-carrier-ready-matrix",
    type: "heatmap",
    title: "航母舰载机就绪矩阵",
    description: "行=航母，列=就绪/未就绪；与「就绪条图」互补",
    series: rows,
  };
}

/** 航母打击库存×距岛 */
export function buildStrikeInventoryChart(pack: SlicePack): ChartSpec {
  const { lat, lon } = midwayAnchor(pack);
  const series: ChartSpec["series"] = [];
  for (const side of ["USN", "IJN"] as const) {
    for (const u of carriersOf(pack.sides[side].units)) {
      const rangeNm = nmFrom(u.latitude, u.longitude, lat, lon);
      const ready = u.embarked_ready_count ?? 0;
      series.push({
        name: shortShip(u.name, 12),
        value: ready,
        x: rangeNm,
        y: ready,
        side,
        detail: `${u.name}\n距岛 ${rangeNm} nm\n就绪舰载机 ${ready}`,
      });
    }
  }
  if (!series.length) {
    series.push({
      name: "（无航母）",
      value: 0,
      x: 0,
      y: 0,
      detail: "本片无航母",
    });
  }
  return {
    id: "lib-strike-inventory",
    type: "scatter",
    title: "航母就绪库存×距岛",
    description: "横轴距岛 nm，纵轴就绪架次；左上=近岛且仍有出击库存",
    series,
  };
}

/** 航行状态构成 */
export function buildMotionStateChart(pack: SlicePack): ChartSpec {
  const series: ChartSpec["series"] = [];
  for (const side of ["USN", "IJN"] as const) {
    const s = pack.sides[side].summary;
    const tag = side === "USN" ? "美方" : "日方";
    for (const r of [
      { name: "航行中", value: s.ship_underway_count ?? 0 },
      { name: "停泊/低速", value: s.ship_stopped_count ?? 0 },
      {
        name: "损伤漂移",
        value: s.ship_drifting_damaged_count ?? s.ship_damaged_count ?? 0,
      },
    ]) {
      series.push({
        name: r.name,
        value: r.value,
        side,
        group: tag,
        detail: `${tag} ${r.name}：${r.value}`,
      });
    }
  }
  return {
    id: "lib-motion-state",
    type: "grouped_bar",
    title: "水面舰航行状态对照",
    description: "航行中 / 停泊 / 损伤漂移；残局与接触阶段读机动性",
    series,
  };
}

/** 在空机型构成（美日分组） */
export function buildAirborneClassChart(pack: SlicePack): ChartSpec {
  const series: ChartSpec["series"] = [];
  for (const side of ["USN", "IJN"] as const) {
    const rows = pack.sides[side].summary.airborne_by_class ?? [];
    const tag = side === "USN" ? "美方" : "日方";
    if (!rows.length) {
      series.push({
        name: "（无在空）",
        value: 0,
        side,
        group: tag,
        detail: `${tag}本片无在空机型统计`,
      });
      continue;
    }
    for (const r of rows) {
      series.push({
        name: r.unit_class || "未分类",
        value: r.count,
        side,
        group: tag,
        detail: `${tag} 在空 ${r.unit_class}：${r.count}`,
      });
    }
  }
  return {
    id: "lib-airborne-class",
    type: "grouped_bar",
    title: "在空机型美日对照",
    description: "仅在空架次按机型分组；与甲板就绪构成饼图不重复",
    series,
  };
}

const BEARING_SECTORS = [
  "N",
  "NE",
  "E",
  "SE",
  "S",
  "SW",
  "W",
  "NW",
] as const;

function nmOffsetFrom(
  lat: number,
  lon: number,
  originLat: number,
  originLon: number,
): { eastNm: number; northNm: number; rangeNm: number } {
  const northNm = (lat - originLat) * 60;
  const eastNm =
    (lon - originLon) * 60 * Math.cos((originLat * Math.PI) / 180);
  const rangeNm = Math.hypot(eastNm, northNm);
  return { eastNm, northNm, rangeNm };
}

/** 0=正北，顺时针 */
function bearingFromOffset(eastNm: number, northNm: number): number {
  const deg = (Math.atan2(eastNm, northNm) * 180) / Math.PI;
  return (deg + 360) % 360;
}

function bearingSector(bearingDeg: number): (typeof BEARING_SECTORS)[number] {
  const idx = Math.round(bearingDeg / 45) % 8;
  return BEARING_SECTORS[idx];
}

function circDiffDeg(a: number, b: number): number {
  const d = Math.abs(((a - b) % 360 + 360) % 360);
  return d > 180 ? 360 - d : d;
}

const AXIS_GROUP = "作战轴";

type AxisIslandRow = {
  label: string;
  side: "USN" | "IJN";
  axisBearing: number;
  islandBearing: number;
  offsetDeg: number;
  rangeNm: number;
};

function collectAxisIslandRows(
  pack: SlicePack,
  spec: SituationViewSpec,
): AxisIslandRow[] {
  const { lat, lon } = midwayAnchor(pack);
  const rows: AxisIslandRow[] = [];
  for (const a of spec.map?.axes ?? []) {
    if (!a.from || !a.to) continue;
    const axisOff = nmOffsetFrom(a.to[0], a.to[1], a.from[0], a.from[1]);
    if (axisOff.rangeNm < 1) continue;
    const islandOff = nmOffsetFrom(lat, lon, a.from[0], a.from[1]);
    if (islandOff.rangeNm < 1) continue;
    const axisBearing = bearingFromOffset(axisOff.eastNm, axisOff.northNm);
    const islandBearing = bearingFromOffset(
      islandOff.eastNm,
      islandOff.northNm,
    );
    const label = (a.label || a.id).trim();
    rows.push({
      label: label.length > 14 ? `${label.slice(0, 13)}…` : label,
      side: a.side === "IJN" ? "IJN" : "USN",
      axisBearing,
      islandBearing,
      offsetDeg: Math.round(circDiffDeg(axisBearing, islandBearing)),
      rangeNm: axisOff.rangeNm,
    });
  }
  return rows;
}

/** 作战轴相对中途岛方位偏差（条形：偏角°） */
export function buildAxisIslandAlignChart(
  pack: SlicePack,
  spec: SituationViewSpec,
): ChartSpec {
  const rows = collectAxisIslandRows(pack, spec);
  const series: ChartSpec["series"] = rows
    .map((r) => ({
      name: r.label,
      value: r.offsetDeg,
      side: r.side,
      detail: `${r.label}\n轴 ${Math.round(r.axisBearing)}° · 岛向 ${Math.round(r.islandBearing)}°\n偏角 ${r.offsetDeg}°（越小越对准）`,
    }))
    .sort((a, b) => a.value - b.value);
  if (!series.length) {
    series.push({
      name: "（无作战轴）",
      value: 0,
      detail: "本侧未画作战指向",
    });
  }
  return {
    id: "lib-axis-island-align",
    type: "hbar",
    title: "作战轴相对岛向偏差",
    description: "条短=轴线更对准中途岛方向；意图任务核对「真打对岛？」",
    series,
  };
}

/**
 * 同问句的玫瑰变体（对标「舰首航向与作战轴」）：
 * 瓣=从轴起点看中途岛落入的八方位（美/日）；箭头=作战轴。
 * 瓣与箭头重合 → 轴对准岛向。
 */
export function buildAxisIslandAlignRoseChart(
  pack: SlicePack,
  spec: SituationViewSpec,
): ChartSpec {
  const rows = collectAxisIslandRows(pack, spec);
  const counts: Record<
    string,
    { USN: number; IJN: number; names: string[] }
  > = Object.fromEntries(
    BEARING_SECTORS.map((s) => [s, { USN: 0, IJN: 0, names: [] as string[] }]),
  );
  const arrows: ChartSpec["series"] = [];
  for (const r of rows) {
    const sec = bearingSector(r.islandBearing);
    counts[sec][r.side] += 1;
    counts[sec].names.push(
      `${r.side === "USN" ? "美" : "日"}·${r.label} 岛向 ${Math.round(r.islandBearing)}°`,
    );
    arrows.push({
      name: r.label,
      value: Math.max(r.rangeNm, 8),
      x: Math.round(r.axisBearing),
      y: r.rangeNm,
      side: r.side,
      group: AXIS_GROUP,
      detail: `作战轴 ${Math.round(r.axisBearing)}° · ${Math.round(r.rangeNm)} nm\n岛向 ${Math.round(r.islandBearing)}°（偏 ${r.offsetDeg}°）`,
    });
  }
  const wedges: ChartSpec["series"] = BEARING_SECTORS.flatMap((sec) => {
    const c = counts[sec];
    const detail = c.names.length
      ? c.names.map((n, i) => `${i + 1}. ${n}`).join("\n")
      : "该方位暂无岛向取样";
    return [
      {
        name: sec,
        value: c.USN,
        side: "USN" as const,
        group: "美方岛向",
        detail: `美方岛向 · ${sec}\n${detail}`,
      },
      {
        name: sec,
        value: c.IJN,
        side: "IJN" as const,
        group: "日方岛向",
        detail: `日方岛向 · ${sec}\n${detail}`,
      },
    ];
  });
  const series = arrows.length ? [...wedges, ...arrows] : wedges;
  return {
    id: "lib-axis-island-align-radar",
    type: "radar",
    title: "作战轴相对岛向偏差",
    description: "瓣=岛向落入的方位（美/日）；箭头=作战轴；重合=对准岛",
    series,
  };
}

export const NEW_LIBRARY_CHART_META: ChartLibraryEntry[] = [
  {
    id: "lib-force-balance",
    family: "lib-force-balance",
    type: "grouped_bar",
    title: "美日兵力结构对照",
    question: "美日在舰、在空、损伤与就绪机上差多少？",
    shortLabel: "兵力结构·分组柱",
    tasks: ["force", "threat"],
    source: "extended",
    topic: "force-balance",
    why: "威胁开场需要结构差，地图符号数不清四类指标",
    encodingNote: "计数结构编码，非经纬度",
  },
  {
    id: "lib-carrier-ready-matrix",
    family: "lib-carrier-ready-matrix",
    type: "heatmap",
    title: "航母舰载机就绪矩阵",
    question: "各航母就绪/未就绪库存如何分布？",
    shortLabel: "航母就绪·热力",
    tasks: ["threat", "intent"],
    source: "extended",
    topic: "carrier-ready-matrix",
    why: "换弹窗口与残存战力看甲板库存结构；与就绪条图互补",
    encodingNote: "矩阵：舰×就绪状态",
  },
  {
    id: "lib-strike-inventory",
    family: "lib-strike-inventory",
    type: "scatter",
    title: "航母就绪库存×距岛",
    question: "哪些航母近岛且仍保有出击库存？",
    shortLabel: "库存×距岛·散点",
    tasks: ["threat"],
    source: "extended",
    topic: "strike-inventory",
    why: "与「等级×距岛」不同：纵轴是就绪架次，服务打击潜力",
    encodingNote: "二维：距离×库存（非威胁等级）",
  },
  {
    id: "lib-motion-state",
    family: "lib-motion-state",
    type: "grouped_bar",
    title: "水面舰航行状态对照",
    question: "美日舰艇处于航行、停泊还是损伤漂移？",
    shortLabel: "航行状态·分组柱",
    tasks: ["threat", "intent"],
    source: "extended",
    topic: "motion-state",
    why: "残局/接触阶段机动性；地图要逐个点状态才拼出分布",
    encodingNote: "状态构成编码",
  },
  {
    id: "lib-airborne-class",
    family: "lib-airborne-class",
    type: "grouped_bar",
    title: "在空机型美日对照",
    question: "当前在空兵力由哪些机型构成？",
    shortLabel: "在空机型·分组柱",
    tasks: ["threat", "intent", "force"],
    source: "extended",
    topic: "airborne-class",
    why: "只统计在空；与甲板就绪机型饼图不重复",
    encodingNote: "在空机型分组，非甲板库存",
  },
  {
    id: "lib-axis-island-align",
    family: "lib-axis-island-align",
    type: "hbar",
    title: "作战轴相对岛向偏差",
    question: "图上作战轴是否对准中途岛方向？",
    shortLabel: "轴对岛",
    tasks: ["intent"],
    source: "extended",
    topic: "axis-align",
    why: "把「轴是否对岛」从地图目测变成可比较的偏角",
    encodingNote: "角度偏差；非再画一层落点",
  },
  {
    id: "lib-axis-island-align-radar",
    family: "lib-axis-island-align",
    type: "radar",
    title: "作战轴相对岛向偏差",
    question: "图上作战轴是否对准中途岛方向？",
    shortLabel: "轴对岛",
    tasks: ["intent"],
    source: "extended",
    topic: "axis-align",
    why: "与航向对轴同构：瓣=岛向、箭头=作战轴，一眼看美/日是否对准岛",
    encodingNote: "方位玫瑰+轴箭头；与条形同问句、异图种",
  },
  {
    id: "lib-action-timeline",
    family: "lib-action-timeline",
    type: "timeline",
    title: "行动事件时间轴",
    question: "目标起飞、航向变化、接触、攻击等事件的先后顺序如何？",
    shortLabel: "行动时间轴",
    tasks: ["intent", "threat"],
    source: "extended",
    topic: "action-timeline",
    why: "补时间顺序维，服务意图研判与威胁演化；无可靠时间戳不参选",
    encodingNote: "事件序·时间轴；禁止叙事臆造时序",
    profile: {
      subTasks: ["threat-evolve", "relation-check", "motion"],
      requiredFields: ["events.label", "events.at"],
      dataTopology: ["temporal", "ordering"],
      visualEncoding: ["position", "shape", "connection"],
      interactions: ["hover-detail", "click-highlight"],
      enableWhen: [
        "存在 ≥2 条带可解析时间戳的行动事件",
        "任务需要意图研判或威胁演化的先后关系",
      ],
      disableWhen: [
        "无可靠事件时间戳",
        "仅有阶段叙事而无 events 表（禁止臆造时序）",
        "事件数 < 2，无法构成先后对照",
      ],
      analysisDimension: "action-timeline",
      layoutFit: {
        aspect: "wide",
        minSlotPx: 120,
        preferLayouts: ["chart_dominant", "map_dominant"],
        avoidLayouts: ["space_first"],
      },
    },
  },
  {
    id: "lib-action-matrix",
    family: "lib-action-matrix",
    type: "heatmap",
    title: "行动关系矩阵",
    question: "哪些发起方对哪些目标存在已确认的指向关系？",
    shortLabel: "行动关系矩阵",
    tasks: ["intent"],
    source: "extended",
    topic: "action-matrix",
    why: "关系密集时补桑基图阅读负担；仅用明确发起—目标记录",
    encodingNote: "发起×目标矩阵；不可由空间邻近推断",
    profile: {
      subTasks: ["relation-check", "direction"],
      requiredFields: ["map.axes.label(发起→目标)"],
      dataTopology: ["relation", "grouping"],
      visualEncoding: ["position", "color", "opacity"],
      interactions: ["hover-detail", "click-highlight"],
      enableWhen: [
        "存在显式「发起方→目标」关系记录",
        "意图任务需要关系核查或桑基过密时的矩阵补读",
      ],
      disableWhen: [
        "只有舰船坐标、没有关系记录",
        "不可由空间距离推断行动关系",
        "关系数 = 0",
      ],
      // 与桑基「指向关系」同维竞争：关系密时矩阵胜出，不并排重复
      analysisDimension: "aim",
      layoutFit: {
        aspect: "square",
        minSlotPx: 160,
        preferLayouts: ["chart_dominant", "map_dominant"],
      },
    },
  },
  {
    id: "lib-bearing-alt-heat",
    family: "lib-bearing-alt-heat",
    type: "heatmap",
    title: "方位—高度分布热力图",
    question: "在空目标在方位与高度二维上如何集中？",
    shortLabel: "方位高度热力",
    tasks: ["threat"],
    source: "extended",
    topic: "bearing-alt-heat",
    why: "方位×高度同视图，发现空中力量集中区与高度层",
    encodingNote: "方位区间×高度区间计数；非落点散点重复",
    profile: {
      subTasks: ["spatial-distrib", "threat-evolve", "direction"],
      requiredFields: [
        "units.unit_type=Aircraft",
        "units.latitude",
        "units.longitude",
        "units.altitude_m",
      ],
      dataTopology: ["bearing", "hierarchy", "grouping"],
      visualEncoding: ["position", "color", "opacity"],
      interactions: ["hover-detail", "click-highlight"],
      enableWhen: [
        "有在空目标且含方位与高度",
        "威胁分析需要空中力量集中区研判",
      ],
      disableWhen: [
        "无在空取样",
        "仅有平面落点而无高度（与散点信息重复且维度不足）",
      ],
      analysisDimension: "bearing-alt",
      layoutFit: {
        aspect: "wide",
        minSlotPx: 150,
        preferLayouts: ["map_dominant", "chart_dominant"],
      },
    },
  },
];

/** 解析 pack.events：仅保留 at 可解析为时间的记录 */
export function timedSituationEvents(pack: SlicePack): {
  label: string;
  t: number;
  target?: string;
  kind?: string;
  side?: string;
}[] {
  const raw = pack.events ?? [];
  const out: {
    label: string;
    t: number;
    target?: string;
    kind?: string;
    side?: string;
  }[] = [];
  for (const e of raw) {
    if (!e?.label || e.at == null || e.at === "") continue;
    const t =
      typeof e.at === "number" ? e.at : Date.parse(String(e.at));
    if (!Number.isFinite(t)) continue;
    out.push({
      label: e.label.trim(),
      t,
      target: e.target,
      kind: e.kind,
      side: e.side != null ? String(e.side) : undefined,
    });
  }
  return out.sort((a, b) => a.t - b.t);
}

/** 仅认标签中显式「发起→目标」的轴线，不当成邻近推断 */
export function explicitAimLinks(
  spec: SituationViewSpec,
): { from: string; to: string; side: "USN" | "IJN"; strength: number; label: string }[] {
  const rows: {
    from: string;
    to: string;
    side: "USN" | "IJN";
    strength: number;
    label: string;
  }[] = [];
  for (const a of spec.map?.axes ?? []) {
    if (!a.from || !a.to) continue;
    const label = (a.label || a.id).trim();
    const parts = label.split(/\s*[→\-–>➡]\s*/);
    if (parts.length < 2) continue;
    const fromName = parts[0].trim();
    const toName = parts.slice(1).join("→").trim();
    if (!fromName || !toName) continue;
    const northNm = (a.to[0] - a.from[0]) * 60;
    const eastNm =
      (a.to[1] - a.from[1]) * 60 * Math.cos((a.from[0] * Math.PI) / 180);
    const rangeNm = Math.hypot(eastNm, northNm);
    if (rangeNm < 1) continue;
    rows.push({
      from: fromName.length > 10 ? `${fromName.slice(0, 9)}…` : fromName,
      to: toName.length > 10 ? `${toName.slice(0, 9)}…` : toName,
      side: a.side === "IJN" ? "IJN" : "USN",
      strength: Math.round(rangeNm),
      label,
    });
  }
  return rows;
}

export function gateActionTimeline(pack: SlicePack): {
  ready: boolean;
  reason: string;
} {
  const ev = timedSituationEvents(pack);
  if (ev.length >= 2) {
    return {
      ready: true,
      reason: `有 ${ev.length} 条带时间戳的事件记录`,
    };
  }
  if (ev.length === 1) {
    return {
      ready: false,
      reason: "仅 1 条带时间戳事件，不足以构成先后对照",
    };
  }
  return {
    ready: false,
    reason: "无可靠事件时间戳；禁止用阶段叙事臆造时序",
  };
}

export function gateActionMatrix(spec: SituationViewSpec): {
  ready: boolean;
  reason: string;
} {
  const links = explicitAimLinks(spec);
  if (links.length >= 1) {
    return {
      ready: true,
      reason: `有 ${links.length} 条显式发起→目标关系`,
    };
  }
  return {
    ready: false,
    reason: "无显式发起→目标记录；不可由空间距离推断关系",
  };
}

export function gateBearingAltHeat(pack: SlicePack): {
  ready: boolean;
  reason: string;
} {
  const n = [
    ...(pack.sides.USN?.units ?? []),
    ...(pack.sides.IJN?.units ?? []),
  ].filter((u) => u.unit_type === "Aircraft" && (u.altitude_m ?? 0) > 50)
    .length;
  if (n >= 1) {
    return { ready: true, reason: `在空取样 ${n} 架，含方位与高度` };
  }
  return {
    ready: false,
    reason: "无在空目标的方位/高度取样",
  };
}

/** 行动事件时间轴（无可靠时间戳时 series 为空，仅库模板） */
export function buildActionTimelineChart(pack: SlicePack): ChartSpec {
  const ev = timedSituationEvents(pack);
  const series: ChartSpec["series"] = ev.map((e, i) => ({
    name: e.label.length > 12 ? `${e.label.slice(0, 11)}…` : e.label,
    value: i + 1,
    x: e.t,
    y: 1,
    side: e.side === "IJN" ? "IJN" : e.side === "USN" ? "USN" : undefined,
    detail: [
      e.label,
      e.target ? `关联目标 ${e.target}` : null,
      e.kind ? `类型 ${e.kind}` : null,
      `时间 ${new Date(e.t).toISOString()}`,
    ]
      .filter(Boolean)
      .join("\n"),
  }));
  return {
    id: "lib-action-timeline",
    type: "timeline",
    title: "行动事件时间轴",
    description:
      series.length >= 2
        ? "节点=事件，横轴=时间先后；读行动关联与威胁演化"
        : "需 pack.events 提供可解析时间戳；当前数据不足，不参与选图",
    series,
  };
}

/** 行动关系矩阵：行=发起方，列=目标，值=关系强度(nm)或 0 */
export function buildActionRelationMatrix(
  spec: SituationViewSpec,
): ChartSpec {
  const links = explicitAimLinks(spec);
  const froms = [...new Set(links.map((l) => l.from))];
  const tos = [...new Set(links.map((l) => l.to))];
  const series: ChartSpec["series"] = [];
  for (const from of froms) {
    for (const to of tos) {
      const hit = links.find((l) => l.from === from && l.to === to);
      series.push({
        name: to,
        group: from,
        value: hit ? Math.max(1, hit.strength) : 0,
        side: hit?.side,
        detail: hit
          ? `${hit.label}\n已确认指向 · 轴长 ${hit.strength} nm`
          : `${from} → ${to}\n无已确认指向记录`,
      });
    }
  }
  return {
    id: "lib-action-matrix",
    type: "heatmap",
    title: "行动关系矩阵",
    description:
      links.length > 0
        ? "行=发起方，列=目标；着色格=已确认指向（非邻近推断）"
        : "需显式「发起→目标」轴线；当前无可靠关系，不参与选图",
    series,
  };
}

const BRG_ZH = ["北", "东北", "东", "东南", "南", "西南", "西", "西北"] as const;
const ALT_ZH = [
  { name: "高", lo: 6000, hi: 1e9 },
  { name: "中", lo: 3000, hi: 6000 },
  { name: "低", lo: 50, hi: 3000 },
] as const;

/** 方位×高度热力：颜色=该格在空架次 */
export function buildBearingAltHeatChart(pack: SlicePack): ChartSpec {
  const { lat, lon } = midwayAnchor(pack);
  const aircraft = [
    ...(pack.sides.USN?.units ?? []),
    ...(pack.sides.IJN?.units ?? []),
  ].filter((u) => u.unit_type === "Aircraft" && (u.altitude_m ?? 0) > 50);

  const counts: Record<string, Record<string, number>> = {};
  for (const a of ALT_ZH) {
    counts[a.name] = Object.fromEntries(BRG_ZH.map((b) => [b, 0]));
  }
  for (const u of aircraft) {
    const northNm = (u.latitude - lat) * 60;
    const eastNm =
      (u.longitude - lon) * 60 * Math.cos((lat * Math.PI) / 180);
    const bearing = bearingFromOffset(eastNm, northNm);
    const sec = BRG_ZH[Math.round(bearing / 45) % 8];
    const alt = u.altitude_m ?? 0;
    const band =
      ALT_ZH.find((b) => alt >= b.lo && alt < b.hi)?.name ?? "高";
    counts[band][sec] += 1;
  }

  const series: ChartSpec["series"] = [];
  for (const a of ALT_ZH) {
    for (const b of BRG_ZH) {
      const v = counts[a.name][b];
      series.push({
        name: b,
        group: a.name,
        value: v,
        detail: `${a.name} · ${b}：在空 ${v} 架`,
      });
    }
  }
  return {
    id: "lib-bearing-alt-heat",
    type: "heatmap",
    title: "方位—高度分布热力图",
    description:
      aircraft.length > 0
        ? "横轴方位、纵轴高度；色深=该区在空架次"
        : "需在空目标的方位与高度；当前无取样，不参与选图",
    series,
  };
}

export function buildNewLibraryCharts(
  pack: SlicePack,
  spec: SituationViewSpec,
): ChartSpec[] {
  return [
    buildForceBalanceChart(pack),
    buildCarrierReadyHeat(pack),
    buildStrikeInventoryChart(pack),
    buildMotionStateChart(pack),
    buildAirborneClassChart(pack),
    buildAxisIslandAlignChart(pack, spec),
    buildAxisIslandAlignRoseChart(pack, spec),
    buildActionTimelineChart(pack),
    buildActionRelationMatrix(spec),
    buildBearingAltHeatChart(pack),
  ];
}

export function libraryEntryDataGate(
  id: string,
  pack: SlicePack,
  spec: SituationViewSpec,
): { ready: boolean; reason: string } | null {
  if (id === "lib-action-timeline") return gateActionTimeline(pack);
  if (id === "lib-action-matrix") return gateActionMatrix(spec);
  if (id === "lib-bearing-alt-heat") return gateBearingAltHeat(pack);
  return null;
}

/** 补齐统一描述规范（显式 profile 优先，其余由类型/拓扑推断） */
export function ensureTemplateProfile(
  entry: ChartLibraryEntry,
  extras?: {
    primaryTopology?: import("./vmmpChartSelect").VisualTopology;
    topologies?: import("./vmmpChartSelect").VisualTopology[];
  },
): ChartLibraryEntry {
  const base = buildDefaultProfile({
    type: entry.type,
    tasks: entry.tasks,
    topic: entry.topic,
    primaryTopology: extras?.primaryTopology,
    topologies: extras?.topologies,
    question: entry.question,
    encodingNote: entry.encodingNote,
  });
  return {
    ...entry,
    profile: mergeProfile(base, entry.profile),
  };
}

/** 图种槽元数据 → 库条目（短标签先用 family 基名；同问句后缀在 allChartLibraryEntries 统一加） */
export function compareSlotLibraryEntries(): ChartLibraryEntry[] {
  return SHARED_CHART_SLOTS.map((s) => {
    const base = ensureTemplateProfile(
      {
        id: s.id,
        family: s.family,
        type: s.type,
        title: s.question,
        question: s.question,
        shortLabel: s.shortLabel,
        tasks: s.tasks.length ? s.tasks : (["threat", "intent"] as TaskFocus[]),
        source: "situation" as const,
        topic: s.topic,
        why: s.mapRead,
        encodingNote: `拓扑 ${s.primaryTopology} · ${typeBadge(s.type)}`,
      },
      {
        primaryTopology: s.primaryTopology,
        topologies: s.topologies,
      },
    );
    return {
      ...base,
      profile: mergeProfile(base.profile!, {
        interactions: ["hover-detail", "click-highlight"],
        enableWhen: [
          `任务 ${s.tasks.join("/") || "threat/intent"}`,
          s.mapRead,
        ],
        disableWhen: ["必要数据字段缺失", "与已选图 topic 完全重复"],
        analysisDimension: s.topic,
        layoutFit: {
          aspect:
            s.type === "radar"
              ? "square"
              : s.type === "hbar"
                ? "tall"
                : "wide",
        },
      }),
    };
  });
}

export function forceChartLibraryEntries(): ChartLibraryEntry[] {
  return [
    {
      id: "ships",
      family: "ships",
      type: "bar",
      title: "水面舰艇数量",
      question: "美日水面舰各有多少？",
      shortLabel: "舰数·柱",
      tasks: ["force"],
      source: "force",
      topic: "force-count",
      why: "兵力基线事实",
      encodingNote: "计数 · 柱状图",
    },
    {
      id: "airborne",
      family: "airborne",
      type: "bar",
      title: "在空飞机数量",
      question: "美日在空各有多少架？",
      shortLabel: "在空数·柱",
      tasks: ["force"],
      source: "force",
      topic: "air-count",
      why: "在空总量基线",
      encodingNote: "计数 · 柱状图",
    },
    {
      id: "usn-embarked-class",
      family: "embarked-class",
      type: "pie",
      title: "红方舰载机机型构成（就绪）",
      question: "美方就绪舰载机机型占比？",
      shortLabel: "美就绪构成·饼",
      tasks: ["force"],
      source: "force",
      topic: "embarked-pie",
      why: "甲板就绪构成",
      encodingNote: "构成占比 · 饼图",
    },
    {
      id: "ijn-embarked-class",
      family: "embarked-class-ijn",
      type: "pie",
      title: "蓝方舰载机机型构成（就绪）",
      question: "日方就绪舰载机机型占比？",
      shortLabel: "日就绪构成·饼",
      tasks: ["force"],
      source: "force",
      topic: "embarked-pie",
      why: "甲板就绪构成",
      encodingNote: "构成占比 · 饼图",
    },
  ].map((e) => ensureTemplateProfile(e));
}

export function allChartLibraryEntries(): ChartLibraryEntry[] {
  // shortLabel 保持问句级基名；图种只在分组 variants 里区分
  return [
    ...compareSlotLibraryEntries(),
    ...forceChartLibraryEntries(),
    ...NEW_LIBRARY_CHART_META.map((e) => ensureTemplateProfile(e)),
  ];
}

/** 按问句（family）划分：一组一问，组内多图种供择优 */
export function groupChartLibraryByQuestion(
  entries: ChartLibraryEntry[],
): ChartQuestionGroup[] {
  const order: string[] = [];
  const byFamily = new Map<string, ChartLibraryEntry[]>();
  for (const e of entries) {
    if (!byFamily.has(e.family)) {
      order.push(e.family);
      byFamily.set(e.family, []);
    }
    byFamily.get(e.family)!.push(e);
  }
  return order.map((family) => {
    const variants = byFamily.get(family)!;
    const head = variants[0];
    const sources = [...new Set(variants.map((v) => v.source))];
    const tasks = [
      ...new Set(variants.flatMap((v) => v.tasks)),
    ] as ChartQuestionGroup["tasks"];
    return {
      family,
      question: head.question,
      shortLabel: head.shortLabel,
      title: head.title,
      tasks,
      sources,
      topic: head.topic,
      variants,
    };
  });
}

/** 列表展示用：同问句多图种时在短名后附类型 */
export function variantDisplayLabel(entry: ChartLibraryEntry, siblingCount: number): string {
  return withTypeSuffix(entry.shortLabel, entry.type, siblingCount);
}

/** 最终选图池：未通过数据门控的模板排除 */
export function selectableLibraryEntries(
  entries: ChartLibraryEntry[],
): ChartLibraryEntry[] {
  return entries.filter((e) => e.dataReady !== false);
}

/**
 * 按槽位 id 物化图表：保证条目声明的 type 与 ChartSpec.type 一致。
 */
export function materializeLibraryCharts(
  pack: SlicePack,
  taskFocus: TaskFocus,
): { spec: SituationViewSpec; chartsById: Map<string, ChartSpec> } {
  const spec = generateSituationLocal(pack);
  const candidates = buildAllTaskCompareCharts(
    spec,
    taskFocus,
    pack.phase_label,
    { pack, rich: true },
  );
  const landing: ChartSpec = {
    id: "cmp-force-landing",
    type: "scatter",
    title: "敌我水面兵力相对中途岛如何分布？",
    description: "原点=中途岛；东向×北向 nm",
    series: forceLandingScatterSeries(pack),
  };
  const baseByFamily = new Map<string, ChartSpec>();
  for (const c of [...candidates, landing]) {
    if (!c?.id) continue;
    // 候选里 id 多为 family；同 family 多变体以首次为准作数据源
    if (!baseByFamily.has(c.id)) baseByFamily.set(c.id, c);
  }

  const chartsById = new Map<string, ChartSpec>();

  for (const slot of SHARED_CHART_SLOTS) {
    const raw = baseByFamily.get(slot.family) ?? baseByFamily.get(slot.id);
    if (!raw) continue;
    const typed = chartAsType(raw, slot.type);
    // 绘图组件按 family id 识别（如 WindRose / 意图箭头）；
    // 库条目仍用 slot.id 区分同问句的不同图种。
    chartsById.set(slot.id, {
      ...typed,
      id: slot.family,
      type: slot.type,
      title: slot.question,
      description: typed.description ?? slot.mapRead,
    });
  }

  for (const c of buildFixedCharts(pack)) {
    if (c.id) chartsById.set(c.id, c);
  }
  for (const c of buildNewLibraryCharts(pack, spec)) {
    if (c.id) chartsById.set(c.id, c);
  }

  return { spec, chartsById };
}

export function buildChartLibraryBundle(
  pack: SlicePack,
  taskFocus: TaskFocus,
): {
  spec: SituationViewSpec;
  entries: ChartLibraryEntry[];
  charts: ChartSpec[];
  chartsById: Map<string, ChartSpec>;
} {
  const { spec, chartsById } = materializeLibraryCharts(pack, taskFocus);
  // 用物化结果回写条目 type，并写入数据门控（模板可预览，未通过不参选）
  const entries = allChartLibraryEntries().map((e) => {
    const c = chartsById.get(e.id);
    const gate = libraryEntryDataGate(e.id, pack, spec);
    const base: ChartLibraryEntry = {
      ...e,
      type: c?.type ?? e.type,
      title: c?.title || e.title,
      question: e.question || c?.title || e.title,
    };
    if (!gate) return base;
    return {
      ...base,
      dataReady: gate.ready,
      dataGateReason: gate.reason,
    };
  });
  return {
    spec,
    entries,
    charts: [...chartsById.values()],
    chartsById,
  };
}
