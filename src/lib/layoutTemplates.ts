/**
 * 布局模板库：只规定地图 / 右栏 / 图带的空间关系。
 * 不决定图种（vmmpChartSelect）、不生成高亮轴圈（fillSlots）。
 *
 * map_dominant：三区固定总览
 * space_first：全屏地图 + 浮动抽屉
 * chart_dominant：证据优先（问句卡并读，地图辅助）
 */
import type { TaskFocus } from "./types";

export const LAYOUT_TEMPLATE_IDS = [
  "space_first",
  "map_dominant",
  "map_balanced",
  "chart_dominant",
  "ab_compare",
  "chart_matrix",
] as const;

export type LayoutTemplateId = (typeof LAYOUT_TEMPLATE_IDS)[number];

/**
 * 目录入库、尚未接到顶栏切换的布局 id。
 * 完整枚举与文献说明见 layoutCatalog.ts。
 */
export const FUTURE_LAYOUT_IDS = [
  "brief_strip",
  "map_timeline",
  "relation_split",
  "assessment_board",
  "matrix_rail",
] as const;

export type FutureLayoutId = (typeof FUTURE_LAYOUT_IDS)[number];

export type ChartBand = "bottom" | "sidebar-bottom" | "overlay" | "aux";
export type ChartFlow = "row" | "wrap";
export type LayoutChrome =
  | "split"
  | "overlay"
  | "evidence"
  | "ab_pair";

export interface LayoutTemplate {
  id: LayoutTemplateId;
  letter: string;
  labelZh: string;
  shortLabel: string;
  hint: string;
  chrome: LayoutChrome;
  /** 外层：标题 / 主区 / 底区 */
  shellRows: string;
  /** 主区：地图 | 右栏（及并重时的图带） */
  mapRailCols: string;
  chartBand: ChartBand;
  chartFlow: ChartFlow;
  wrapCols: number;
  footer: "none" | "narrative";
}

export const LAYOUT_TEMPLATES: Record<LayoutTemplateId, LayoutTemplate> = {
  space_first: {
    id: "space_first",
    letter: "A",
    labelZh: "空间优先",
    shortLabel: "空间",
    hint: "全屏地图为画布，分析与证据按需抽屉",
    chrome: "overlay",
    shellRows: "grid-rows-[minmax(0,1fr)]",
    mapRailCols: "grid-cols-[minmax(0,1fr)]",
    chartBand: "overlay",
    chartFlow: "row",
    wrapCols: 5,
    footer: "none",
  },
  map_dominant: {
    id: "map_dominant",
    letter: "B",
    labelZh: "信息总览",
    shortLabel: "总览",
    hint: "地图、语义分析、证据卡同时固定展示",
    chrome: "split",
    shellRows: "grid-rows-[auto_minmax(0,1fr)_minmax(168px,28%)]",
    mapRailCols: "grid-cols-[minmax(0,1fr)_minmax(168px,210px)]",
    chartBand: "bottom",
    chartFlow: "row",
    wrapCols: 5,
    footer: "none",
  },
  map_balanced: {
    id: "map_balanced",
    letter: "B",
    labelZh: "地图与分析并重",
    shortLabel: "B 并重",
    hint: "左地图，右栏+图卡竖叠（默认两张可见可横滑），底栏结论加粗",
    chrome: "split",
    shellRows: "grid-rows-[auto_minmax(0,1fr)_auto]",
    mapRailCols: "grid-cols-[minmax(0,1fr)_minmax(300px,44%)]",
    chartBand: "sidebar-bottom",
    chartFlow: "row",
    wrapCols: 2,
    footer: "narrative",
  },
  chart_dominant: {
    id: "chart_dominant",
    letter: "C",
    labelZh: "证据优先",
    shortLabel: "证据",
    hint: "图表铺满主画布，地图按需从侧栏打开",
    chrome: "evidence",
    shellRows: "grid-rows-[auto_auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-[minmax(0,1fr)]",
    chartBand: "overlay",
    chartFlow: "wrap",
    wrapCols: 2,
    footer: "none",
  },
  ab_compare: {
    id: "ab_compare",
    letter: "E",
    labelZh: "分组对照",
    shortLabel: "A/B",
    hint: "左右并排 A/B；对比页双栏，本地页提示去对比",
    chrome: "ab_pair",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-2",
    chartBand: "bottom",
    chartFlow: "row",
    wrapCols: 3,
    footer: "none",
  },
  chart_matrix: {
    id: "chart_matrix",
    letter: "F",
    labelZh: "图表矩阵",
    shortLabel: "矩阵",
    hint: "左地图右优先级；选中后图卡叠在地图底边（完整可读），定位抬升避开主元素",
    chrome: "split",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-[minmax(0,1.2fr)_minmax(200px,28%)]",
    chartBand: "overlay",
    chartFlow: "wrap",
    wrapCols: 2,
    footer: "none",
  },
};

export function isLayoutTemplateId(value: unknown): value is LayoutTemplateId {
  return (
    typeof value === "string" &&
    (LAYOUT_TEMPLATE_IDS as readonly string[]).includes(value)
  );
}

/** 默认：三区固定总览（原来的壳）。空间优先需在顶栏切换。 */
export function defaultLayoutId(_taskFocus: TaskFocus): LayoutTemplateId {
  return "map_dominant";
}

/** 顶栏可切换工作模式（与 SpatialStudyPanel 真实壳一致）。 */
export const SWITCHABLE_LAYOUTS: LayoutTemplateId[] = [
  "map_dominant",
  "map_balanced",
  "space_first",
  "chart_dominant",
  "ab_compare",
  "chart_matrix",
];

/** 顶栏可切换模式才允许被推荐 / 手选。 */
export function isSwitchableLayout(value: unknown): value is LayoutTemplateId {
  return (
    typeof value === "string" &&
    (SWITCHABLE_LAYOUTS as readonly string[]).includes(value)
  );
}

/** 证据优先：1 张单列，2～4 张双列，5 张起三列，缩小单卡以便同屏看全。 */
export function evidenceGridCols(count: number): 1 | 2 | 3 {
  if (count <= 1) return 1;
  if (count <= 4) return 2;
  return 3;
}

/**
 * 非法 id → 任务默认。不做连续宽高，只认白名单。
 */
export function resolveLayoutId(
  raw: unknown,
  taskFocus: TaskFocus,
): LayoutTemplateId {
  if (isLayoutTemplateId(raw)) return raw;
  return defaultLayoutId(taskFocus);
}

export function layoutTemplate(
  id: LayoutTemplateId | string | undefined,
  taskFocus: TaskFocus,
): LayoutTemplate {
  return LAYOUT_TEMPLATES[resolveLayoutId(id, taskFocus)];
}
