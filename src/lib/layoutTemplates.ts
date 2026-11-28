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
  /** 空间子布局：点图卡浮出可拖拽单图，顶栏切图种 */
  "space_float_chart",
  "map_dominant",
  /** 总览子布局：左上 CORE/定位 · 左下地图 · 右列图卡 */
  "map_dominant_stack",
  /** 总览子布局：左列图卡 · 右上 CORE/定位 · 右下地图 */
  "map_dominant_stack_left",
  /** 总览子布局：左上地图 · 左下 CORE/定位 · 右列图卡 */
  "map_dominant_stack_map_top",
  /** 总览子布局：左列图卡 · 右上地图 · 右下 CORE/定位 */
  "map_dominant_stack_left_map_top",
  /** 总览子布局：左 CORE · 中地图 · 右 PRIORITY · 底栏图卡 */
  "map_dominant_wings",
  /** 总览子布局：顶 CORE|PRIORITY · 左图列 · 中地图 · 右图列 */
  "map_dominant_dual_charts",
  /** 总览变体·独立大类：底栏左图类 / 右对应图表 */
  "chart_nav",
  "map_balanced",
  /** 并重 B 子布局：结论置顶 */
  "map_balanced_top",
  "chart_dominant",
  /** A/B 分组对照族：两侧同构壳；总览/并重/空间/矩阵可再切子布局 */
  "ab_compare",
  "ab_compare_stack",
  "ab_compare_stack_left",
  "ab_compare_stack_map_top",
  "ab_compare_stack_left_map_top",
  "ab_compare_wings",
  "ab_compare_dual_charts",
  "ab_compare_balanced",
  "ab_compare_balanced_top",
  "ab_compare_evidence",
  "ab_compare_space",
  "ab_compare_space_float",
  "ab_compare_matrix",
  "ab_compare_matrix_narr_top",
  "ab_compare_matrix_rail_left",
  "ab_compare_matrix_rail_left_narr_top",
  "ab_compare_matrix_map_top",
  "ab_compare_matrix_map_top_narr_top",
  "ab_compare_matrix_rail_top",
  "ab_compare_matrix_rail_top_narr_top",
  /**
   * 矩阵族：分区（左右/上下 × 图轨次序）× 结论（底/顶）
   * 无后缀 = 底栏结论；*_narr_top = 顶栏结论
   */
  "chart_matrix",
  "chart_matrix_narr_top",
  "chart_matrix_rail_left",
  "chart_matrix_rail_left_narr_top",
  "chart_matrix_map_top",
  "chart_matrix_map_top_narr_top",
  "chart_matrix_rail_top",
  "chart_matrix_rail_top_narr_top",
] as const;

export type LayoutTemplateId = (typeof LAYOUT_TEMPLATE_IDS)[number];

/** 矩阵分区基底（不含结论位置） */
export const MATRIX_SPATIAL_IDS = [
  "chart_matrix",
  "chart_matrix_rail_left",
  "chart_matrix_map_top",
  "chart_matrix_rail_top",
] as const;

export type MatrixSpatialId = (typeof MATRIX_SPATIAL_IDS)[number];

export type MatrixNarrative = "bottom" | "top";

export type MatrixLayoutId =
  | MatrixSpatialId
  | `${MatrixSpatialId}_narr_top`;

/** 矩阵子布局：地图与 CORE/PRIORITY 轨的分区朝向 + 结论位置 */
export type MatrixSplit = {
  /** lr = 左右；tb = 上下 */
  axis: "lr" | "tb";
  /** true = 地图在前（左/上）；false = 轨在前（左/上） */
  mapFirst: boolean;
  narrative: MatrixNarrative;
};

export const MATRIX_SPATIAL_META: Record<
  MatrixSpatialId,
  { axis: "lr" | "tb"; mapFirst: boolean; label: string }
> = {
  chart_matrix: { axis: "lr", mapFirst: true, label: "左图右轨" },
  chart_matrix_rail_left: { axis: "lr", mapFirst: false, label: "左轨右图" },
  chart_matrix_map_top: { axis: "tb", mapFirst: true, label: "上图下轨" },
  chart_matrix_rail_top: { axis: "tb", mapFirst: false, label: "上轨下图" },
};

export function matrixCompose(
  spatial: MatrixSpatialId,
  narrative: MatrixNarrative,
): MatrixLayoutId {
  if (narrative === "top") return `${spatial}_narr_top`;
  return spatial;
}

export function matrixSpatialOf(
  id: MatrixLayoutId | LayoutTemplateId,
): MatrixSpatialId {
  const raw = String(id).replace(/_narr_top$/, "");
  if ((MATRIX_SPATIAL_IDS as readonly string[]).includes(raw)) {
    return raw as MatrixSpatialId;
  }
  return "chart_matrix";
}

export function matrixNarrativeOf(
  id: MatrixLayoutId | LayoutTemplateId,
): MatrixNarrative {
  return String(id).endsWith("_narr_top") ? "top" : "bottom";
}

export const MATRIX_SPLIT: Record<MatrixLayoutId, MatrixSplit> = (() => {
  const out = {} as Record<MatrixLayoutId, MatrixSplit>;
  for (const spatial of MATRIX_SPATIAL_IDS) {
    const meta = MATRIX_SPATIAL_META[spatial];
    for (const narrative of ["bottom", "top"] as const) {
      const id = matrixCompose(spatial, narrative);
      out[id] = {
        axis: meta.axis,
        mapFirst: meta.mapFirst,
        narrative,
      };
    }
  }
  return out;
})();

export function isMatrixLayout(value: unknown): value is MatrixLayoutId {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(MATRIX_SPLIT, value)
  );
}

export function matrixSplitOf(
  id: MatrixLayoutId | LayoutTemplateId,
): MatrixSplit | null {
  if (isMatrixLayout(id)) return MATRIX_SPLIT[id];
  return null;
}

/** A/B 内壳大类（顶栏二级：总览/并重/证据/空间/矩阵） */
export type AbShellKind =
  | "overview"
  | "balanced"
  | "evidence"
  | "space"
  | "matrix";

export const AB_SHELL_OPTIONS: Array<{ kind: AbShellKind; label: string }> = [
  { kind: "overview", label: "总览" },
  { kind: "balanced", label: "并重" },
  { kind: "evidence", label: "证据" },
  { kind: "space", label: "空间" },
  { kind: "matrix", label: "矩阵" },
];

export type AbSpaceVariant = "default" | "float";

/** A/B·总览内壳子布局（与总览族列图/下定位对齐） */
export type AbOverviewVariant =
  | "default"
  | "stack"
  | "stack_left"
  | "stack_map_top"
  | "stack_left_map_top"
  | "wings"
  | "dual_charts";

export const AB_OVERVIEW_VARIANT_OPTIONS: Array<{
  value: AbOverviewVariant;
  label: string;
}> = [
  { value: "default", label: "默认" },
  { value: "stack", label: "右列图" },
  { value: "stack_left", label: "左列图" },
  { value: "stack_map_top", label: "右列·下定位" },
  { value: "stack_left_map_top", label: "左列·下定位" },
  { value: "wings", label: "两侧定位·底图" },
  { value: "dual_charts", label: "顶定位·两侧图" },
];

export type AbCompareLayoutId = Extract<
  LayoutTemplateId,
  | "ab_compare"
  | "ab_compare_stack"
  | "ab_compare_stack_left"
  | "ab_compare_stack_map_top"
  | "ab_compare_stack_left_map_top"
  | "ab_compare_wings"
  | "ab_compare_dual_charts"
  | "ab_compare_balanced"
  | "ab_compare_balanced_top"
  | "ab_compare_evidence"
  | "ab_compare_space"
  | "ab_compare_space_float"
  | "ab_compare_matrix"
  | "ab_compare_matrix_narr_top"
  | "ab_compare_matrix_rail_left"
  | "ab_compare_matrix_rail_left_narr_top"
  | "ab_compare_matrix_map_top"
  | "ab_compare_matrix_map_top_narr_top"
  | "ab_compare_matrix_rail_top"
  | "ab_compare_matrix_rail_top_narr_top"
>;

/**
 * A/B 子模版 → 单侧内壳（两侧同构）。
 * 总览含默认/列图/下定位/两翼/双图列；并重含底/顶结；空间含默认/浮图；矩阵与矩阵族 8 支一一对应。
 */
export const AB_COMPARE_INNER: Record<AbCompareLayoutId, LayoutTemplateId> = {
  ab_compare: "map_dominant",
  ab_compare_stack: "map_dominant_stack",
  ab_compare_stack_left: "map_dominant_stack_left",
  ab_compare_stack_map_top: "map_dominant_stack_map_top",
  ab_compare_stack_left_map_top: "map_dominant_stack_left_map_top",
  ab_compare_wings: "map_dominant_wings",
  ab_compare_dual_charts: "map_dominant_dual_charts",
  ab_compare_balanced: "map_balanced",
  ab_compare_balanced_top: "map_balanced_top",
  ab_compare_evidence: "chart_dominant",
  ab_compare_space: "space_first",
  ab_compare_space_float: "space_float_chart",
  ab_compare_matrix: "chart_matrix",
  ab_compare_matrix_narr_top: "chart_matrix_narr_top",
  ab_compare_matrix_rail_left: "chart_matrix_rail_left",
  ab_compare_matrix_rail_left_narr_top: "chart_matrix_rail_left_narr_top",
  ab_compare_matrix_map_top: "chart_matrix_map_top",
  ab_compare_matrix_map_top_narr_top: "chart_matrix_map_top_narr_top",
  ab_compare_matrix_rail_top: "chart_matrix_rail_top",
  ab_compare_matrix_rail_top_narr_top: "chart_matrix_rail_top_narr_top",
};

export function isAbCompareLayout(
  value: unknown,
): value is AbCompareLayoutId {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(AB_COMPARE_INNER, value)
  );
}

/** 双栏对照时，每一侧实际使用的布局壳 */
export function abCompareInnerLayout(
  id: AbCompareLayoutId | LayoutTemplateId,
): LayoutTemplateId {
  if (isAbCompareLayout(id)) return AB_COMPARE_INNER[id];
  return "map_dominant";
}

export function abShellKindOf(
  id: AbCompareLayoutId | LayoutTemplateId | string,
): AbShellKind {
  if (id === "ab_compare_balanced" || id === "ab_compare_balanced_top") {
    return "balanced";
  }
  if (id === "ab_compare_evidence") return "evidence";
  if (id === "ab_compare_space" || id === "ab_compare_space_float") {
    return "space";
  }
  if (String(id).startsWith("ab_compare_matrix")) return "matrix";
  return "overview";
}

export function abOverviewVariantOf(
  id: AbCompareLayoutId | LayoutTemplateId | string,
): AbOverviewVariant {
  if (id === "ab_compare_stack") return "stack";
  if (id === "ab_compare_stack_left") return "stack_left";
  if (id === "ab_compare_stack_map_top") return "stack_map_top";
  if (id === "ab_compare_stack_left_map_top") return "stack_left_map_top";
  if (id === "ab_compare_wings") return "wings";
  if (id === "ab_compare_dual_charts") return "dual_charts";
  return "default";
}

/** 模板库 / 族目录用的 A/B 子类名（与顶栏三级选项对齐） */
export function abLibraryVariantLabel(
  id: AbCompareLayoutId | LayoutTemplateId | string,
): string {
  const kind = abShellKindOf(id);
  if (kind === "overview") {
    return (
      AB_OVERVIEW_VARIANT_OPTIONS.find(
        (o) => o.value === abOverviewVariantOf(id),
      )?.label ?? "默认"
    );
  }
  if (kind === "balanced") {
    return abBalancedNarrativeOf(id) === "top" ? "顶结" : "底结";
  }
  if (kind === "space") {
    return abSpaceVariantOf(id) === "float" ? "浮图" : "默认";
  }
  if (kind === "evidence") return "证据";
  if (kind === "matrix") {
    const inner = abMatrixInnerOf(id);
    const spatial = matrixSpatialOf(inner);
    const narr = matrixNarrativeOf(inner) === "top" ? "顶" : "底";
    return `${MATRIX_SPATIAL_META[spatial].label}·${narr}`;
  }
  return String(id);
}

export function abBalancedNarrativeOf(
  id: AbCompareLayoutId | LayoutTemplateId | string,
): MatrixNarrative {
  return id === "ab_compare_balanced_top" ? "top" : "bottom";
}

export function abSpaceVariantOf(
  id: AbCompareLayoutId | LayoutTemplateId | string,
): AbSpaceVariant {
  return id === "ab_compare_space_float" ? "float" : "default";
}

/** A/B·矩阵 → 对应矩阵族 id */
export function abMatrixInnerOf(
  id: AbCompareLayoutId | LayoutTemplateId | string,
): MatrixLayoutId {
  if (!String(id).startsWith("ab_compare_matrix")) return "chart_matrix";
  const inner = String(id).replace(/^ab_compare_matrix/, "chart_matrix");
  return isMatrixLayout(inner) ? inner : "chart_matrix";
}

export function abCompareCompose(opts: {
  kind: AbShellKind;
  overviewVariant?: AbOverviewVariant;
  balancedNarrative?: MatrixNarrative;
  spaceVariant?: AbSpaceVariant;
  matrixId?: MatrixLayoutId;
}): AbCompareLayoutId {
  switch (opts.kind) {
    case "overview":
      switch (opts.overviewVariant) {
        case "stack":
          return "ab_compare_stack";
        case "stack_left":
          return "ab_compare_stack_left";
        case "stack_map_top":
          return "ab_compare_stack_map_top";
        case "stack_left_map_top":
          return "ab_compare_stack_left_map_top";
        case "wings":
          return "ab_compare_wings";
        case "dual_charts":
          return "ab_compare_dual_charts";
        default:
          return "ab_compare";
      }
    case "balanced":
      return opts.balancedNarrative === "top"
        ? "ab_compare_balanced_top"
        : "ab_compare_balanced";
    case "evidence":
      return "ab_compare_evidence";
    case "space":
      return opts.spaceVariant === "float"
        ? "ab_compare_space_float"
        : "ab_compare_space";
    case "matrix": {
      const m = opts.matrixId ?? "chart_matrix";
      return m.replace(
        /^chart_matrix/,
        "ab_compare_matrix",
      ) as AbCompareLayoutId;
    }
  }
}

export const AB_COMPARE_LAYOUT_IDS = Object.keys(
  AB_COMPARE_INNER,
) as AbCompareLayoutId[];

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
  /** narrative = 底栏结论；narrative-top = 标题下结论（并重子布局） */
  footer: "none" | "narrative" | "narrative-top";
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
  space_float_chart: {
    id: "space_float_chart",
    letter: "A",
    labelZh: "空间 · 浮图",
    shortLabel: "空·浮图",
    hint: "空间子布局：全屏地图；底栏仅「显示图表」按钮，点选后浮出可拖拽单图并可切图种",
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
  map_dominant_stack: {
    id: "map_dominant_stack",
    letter: "B",
    labelZh: "总览 · 右列图",
    shortLabel: "总·右图",
    hint: "总览子布局：左上 CORE/定位+PRIORITY，左下态势图，右侧图卡竖排",
    chrome: "split",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-[minmax(0,1fr)_minmax(260px,36%)]",
    chartBand: "sidebar-bottom",
    chartFlow: "row",
    wrapCols: 1,
    footer: "none",
  },
  map_dominant_stack_left: {
    id: "map_dominant_stack_left",
    letter: "B",
    labelZh: "总览 · 左列图",
    shortLabel: "总·左图",
    hint: "总览子布局：左侧图卡竖排，右上 CORE/定位+PRIORITY，右下态势图",
    chrome: "split",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-[minmax(260px,36%)_minmax(0,1fr)]",
    chartBand: "sidebar-bottom",
    chartFlow: "row",
    wrapCols: 1,
    footer: "none",
  },
  map_dominant_stack_map_top: {
    id: "map_dominant_stack_map_top",
    letter: "B",
    labelZh: "总览 · 右列·下定位",
    shortLabel: "总·右下定",
    hint: "总览子布局：左上态势图，左下 CORE/定位+PRIORITY，右侧图卡竖排",
    chrome: "split",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-[minmax(0,1fr)_minmax(260px,36%)]",
    chartBand: "sidebar-bottom",
    chartFlow: "row",
    wrapCols: 1,
    footer: "none",
  },
  map_dominant_stack_left_map_top: {
    id: "map_dominant_stack_left_map_top",
    letter: "B",
    labelZh: "总览 · 左列·下定位",
    shortLabel: "总·左下定",
    hint: "总览子布局：左侧图卡竖排，右上态势图，右下 CORE/定位+PRIORITY",
    chrome: "split",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-[minmax(260px,36%)_minmax(0,1fr)]",
    chartBand: "sidebar-bottom",
    chartFlow: "row",
    wrapCols: 1,
    footer: "none",
  },
  map_dominant_wings: {
    id: "map_dominant_wings",
    letter: "B",
    labelZh: "总览 · 两侧定位·底图",
    shortLabel: "总·两翼",
    hint: "总览子布局：左 CORE/定位 · 中态势图 · 右 PRIORITY/依据 · 底栏图卡横滑",
    chrome: "split",
    shellRows: "grid-rows-[auto_minmax(0,1fr)_minmax(168px,28%)]",
    mapRailCols:
      "grid-cols-[minmax(140px,18%)_minmax(0,1fr)_minmax(160px,20%)]",
    chartBand: "bottom",
    chartFlow: "row",
    wrapCols: 5,
    footer: "none",
  },
  map_dominant_dual_charts: {
    id: "map_dominant_dual_charts",
    letter: "B",
    labelZh: "总览 · 顶定位·两侧图",
    shortLabel: "总·双图列",
    hint: "总览子布局：顶栏 CORE|PRIORITY · 左图列 · 中态势图 · 右图列",
    chrome: "split",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols:
      "grid-cols-[minmax(200px,26%)_minmax(0,1fr)_minmax(200px,26%)]",
    chartBand: "sidebar-bottom",
    chartFlow: "row",
    wrapCols: 1,
    footer: "none",
  },
  chart_nav: {
    id: "chart_nav",
    letter: "D",
    labelZh: "图类导航",
    shortLabel: "图类",
    hint: "总览变体·独立大类：上区地图+右栏；底栏左列图类、右列点选后显示对应图表",
    chrome: "split",
    shellRows: "grid-rows-[auto_minmax(0,1fr)_minmax(200px,38%)]",
    mapRailCols: "grid-cols-[minmax(0,1fr)_minmax(168px,210px)]",
    chartBand: "bottom",
    chartFlow: "row",
    wrapCols: 2,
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
  map_balanced_top: {
    id: "map_balanced_top",
    letter: "B",
    labelZh: "并重 · 结论置顶",
    shortLabel: "B·顶结",
    hint: "并重子布局：结论在标题下置顶，左地图，右栏分析+图卡",
    chrome: "split",
    shellRows: "grid-rows-[auto_auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-[minmax(0,1fr)_minmax(300px,44%)]",
    chartBand: "sidebar-bottom",
    chartFlow: "row",
    wrapCols: 2,
    footer: "narrative-top",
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
    labelZh: "A/B · 总览",
    shortLabel: "A/B总",
    hint: "分组对照子分支：两侧同构总览壳（地图+右栏+底图卡）",
    chrome: "ab_pair",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-2",
    chartBand: "bottom",
    chartFlow: "row",
    wrapCols: 3,
    footer: "none",
  },
  ab_compare_stack: {
    id: "ab_compare_stack",
    letter: "E",
    labelZh: "A/B · 总览 · 右列图",
    shortLabel: "A/B右图",
    hint: "两侧同构总览·右列图：左上 CORE · 左下地图 · 右竖排图卡",
    chrome: "ab_pair",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-2",
    chartBand: "sidebar-bottom",
    chartFlow: "row",
    wrapCols: 1,
    footer: "none",
  },
  ab_compare_stack_left: {
    id: "ab_compare_stack_left",
    letter: "E",
    labelZh: "A/B · 总览 · 左列图",
    shortLabel: "A/B左图",
    hint: "两侧同构总览·左列图：左竖排图卡 · 右上 CORE · 右下地图",
    chrome: "ab_pair",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-2",
    chartBand: "sidebar-bottom",
    chartFlow: "row",
    wrapCols: 1,
    footer: "none",
  },
  ab_compare_stack_map_top: {
    id: "ab_compare_stack_map_top",
    letter: "E",
    labelZh: "A/B · 总览 · 右列·下定位",
    shortLabel: "A/B右下定",
    hint: "两侧同构总览·右列下定位：左上地图 · 左下 CORE · 右竖排图卡",
    chrome: "ab_pair",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-2",
    chartBand: "sidebar-bottom",
    chartFlow: "row",
    wrapCols: 1,
    footer: "none",
  },
  ab_compare_stack_left_map_top: {
    id: "ab_compare_stack_left_map_top",
    letter: "E",
    labelZh: "A/B · 总览 · 左列·下定位",
    shortLabel: "A/B左下定",
    hint: "两侧同构总览·左列下定位：左竖排图卡 · 右上地图 · 右下 CORE",
    chrome: "ab_pair",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-2",
    chartBand: "sidebar-bottom",
    chartFlow: "row",
    wrapCols: 1,
    footer: "none",
  },
  ab_compare_wings: {
    id: "ab_compare_wings",
    letter: "E",
    labelZh: "A/B · 总览 · 两侧定位·底图",
    shortLabel: "A/B两翼",
    hint: "两侧同构总览·两翼：左 CORE · 中地图 · 右 PRIORITY · 底栏图卡",
    chrome: "ab_pair",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-2",
    chartBand: "bottom",
    chartFlow: "row",
    wrapCols: 3,
    footer: "none",
  },
  ab_compare_dual_charts: {
    id: "ab_compare_dual_charts",
    letter: "E",
    labelZh: "A/B · 总览 · 顶定位·两侧图",
    shortLabel: "A/B双图列",
    hint: "两侧同构总览·双图列：顶 CORE|PRIORITY · 左图列 · 中地图 · 右图列",
    chrome: "ab_pair",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-2",
    chartBand: "sidebar-bottom",
    chartFlow: "row",
    wrapCols: 1,
    footer: "none",
  },
  ab_compare_balanced: {
    id: "ab_compare_balanced",
    letter: "E",
    labelZh: "A/B · 并重 · 底结",
    shortLabel: "A/B并底",
    hint: "两侧同构并重壳：右栏分析+图卡，底栏结论",
    chrome: "ab_pair",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-2",
    chartBand: "sidebar-bottom",
    chartFlow: "row",
    wrapCols: 2,
    footer: "narrative",
  },
  ab_compare_balanced_top: {
    id: "ab_compare_balanced_top",
    letter: "E",
    labelZh: "A/B · 并重 · 顶结",
    shortLabel: "A/B并顶",
    hint: "两侧同构并重壳：右栏分析+图卡，标题下结论",
    chrome: "ab_pair",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-2",
    chartBand: "sidebar-bottom",
    chartFlow: "row",
    wrapCols: 2,
    footer: "narrative-top",
  },
  ab_compare_evidence: {
    id: "ab_compare_evidence",
    letter: "E",
    labelZh: "A/B · 证据",
    shortLabel: "A/B证",
    hint: "分组对照子分支：两侧同构证据优先壳（图卡主区，地图抽屉）",
    chrome: "ab_pair",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-2",
    chartBand: "overlay",
    chartFlow: "wrap",
    wrapCols: 2,
    footer: "none",
  },
  ab_compare_space: {
    id: "ab_compare_space",
    letter: "E",
    labelZh: "A/B · 空间 · 默认",
    shortLabel: "A/B空",
    hint: "两侧同构空间优先壳（全屏地图+浮动抽屉）",
    chrome: "ab_pair",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-2",
    chartBand: "overlay",
    chartFlow: "row",
    wrapCols: 5,
    footer: "none",
  },
  ab_compare_space_float: {
    id: "ab_compare_space_float",
    letter: "E",
    labelZh: "A/B · 空间 · 浮图",
    shortLabel: "A/B空浮",
    hint: "两侧同构空间·浮图：按钮选图后浮出可拖拽/缩放单图，并可切图种",
    chrome: "ab_pair",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-2",
    chartBand: "overlay",
    chartFlow: "row",
    wrapCols: 5,
    footer: "none",
  },
  ab_compare_matrix: {
    id: "ab_compare_matrix",
    letter: "E",
    labelZh: "A/B · 矩阵 · 左图右轨 · 底结",
    shortLabel: "A/B矩底",
    hint: "两侧同构矩阵：左图右轨 · 底结；选中后图卡叠地图底边",
    chrome: "ab_pair",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-2",
    chartBand: "overlay",
    chartFlow: "wrap",
    wrapCols: 2,
    footer: "narrative",
  },
  ab_compare_matrix_narr_top: {
    id: "ab_compare_matrix_narr_top",
    letter: "E",
    labelZh: "A/B · 矩阵 · 左图右轨 · 顶结",
    shortLabel: "A/B矩顶",
    hint: "两侧同构矩阵：左图右轨 · 顶结",
    chrome: "ab_pair",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-2",
    chartBand: "overlay",
    chartFlow: "wrap",
    wrapCols: 2,
    footer: "narrative-top",
  },
  ab_compare_matrix_rail_left: {
    id: "ab_compare_matrix_rail_left",
    letter: "E",
    labelZh: "A/B · 矩阵 · 左轨右图 · 底结",
    shortLabel: "A/B矩右图底",
    hint: "两侧同构矩阵：左轨右图 · 底结",
    chrome: "ab_pair",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-2",
    chartBand: "overlay",
    chartFlow: "wrap",
    wrapCols: 2,
    footer: "narrative",
  },
  ab_compare_matrix_rail_left_narr_top: {
    id: "ab_compare_matrix_rail_left_narr_top",
    letter: "E",
    labelZh: "A/B · 矩阵 · 左轨右图 · 顶结",
    shortLabel: "A/B矩右图顶",
    hint: "两侧同构矩阵：左轨右图 · 顶结",
    chrome: "ab_pair",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-2",
    chartBand: "overlay",
    chartFlow: "wrap",
    wrapCols: 2,
    footer: "narrative-top",
  },
  ab_compare_matrix_map_top: {
    id: "ab_compare_matrix_map_top",
    letter: "E",
    labelZh: "A/B · 矩阵 · 上图下轨 · 底结",
    shortLabel: "A/B矩上下底",
    hint: "两侧同构矩阵：上图下轨 · 底结",
    chrome: "ab_pair",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-2",
    chartBand: "overlay",
    chartFlow: "wrap",
    wrapCols: 2,
    footer: "narrative",
  },
  ab_compare_matrix_map_top_narr_top: {
    id: "ab_compare_matrix_map_top_narr_top",
    letter: "E",
    labelZh: "A/B · 矩阵 · 上图下轨 · 顶结",
    shortLabel: "A/B矩上下顶",
    hint: "两侧同构矩阵：上图下轨 · 顶结",
    chrome: "ab_pair",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-2",
    chartBand: "overlay",
    chartFlow: "wrap",
    wrapCols: 2,
    footer: "narrative-top",
  },
  ab_compare_matrix_rail_top: {
    id: "ab_compare_matrix_rail_top",
    letter: "E",
    labelZh: "A/B · 矩阵 · 上轨下图 · 底结",
    shortLabel: "A/B矩上轨底",
    hint: "两侧同构矩阵：上轨下图 · 底结",
    chrome: "ab_pair",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-2",
    chartBand: "overlay",
    chartFlow: "wrap",
    wrapCols: 2,
    footer: "narrative",
  },
  ab_compare_matrix_rail_top_narr_top: {
    id: "ab_compare_matrix_rail_top_narr_top",
    letter: "E",
    labelZh: "A/B · 矩阵 · 上轨下图 · 顶结",
    shortLabel: "A/B矩上轨顶",
    hint: "两侧同构矩阵：上轨下图 · 顶结",
    chrome: "ab_pair",
    shellRows: "grid-rows-[auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-2",
    chartBand: "overlay",
    chartFlow: "wrap",
    wrapCols: 2,
    footer: "narrative-top",
  },
  chart_matrix: {
    id: "chart_matrix",
    letter: "F",
    labelZh: "矩阵 · 左图右轨 · 底结",
    shortLabel: "矩·底",
    hint: "左态势图 · 右窄轨；底栏结论；选中后图卡叠地图底边",
    chrome: "split",
    shellRows: "grid-rows-[auto_minmax(0,1fr)_auto]",
    mapRailCols: "grid-cols-[minmax(0,1fr)_minmax(148px,18%)]",
    chartBand: "overlay",
    chartFlow: "wrap",
    wrapCols: 2,
    footer: "narrative",
  },
  chart_matrix_narr_top: {
    id: "chart_matrix_narr_top",
    letter: "F",
    labelZh: "矩阵 · 左图右轨 · 顶结",
    shortLabel: "矩·顶",
    hint: "左态势图 · 右窄轨；标题下结论；选中后图卡叠地图底边",
    chrome: "split",
    shellRows: "grid-rows-[auto_auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-[minmax(0,1fr)_minmax(148px,18%)]",
    chartBand: "overlay",
    chartFlow: "wrap",
    wrapCols: 2,
    footer: "narrative-top",
  },
  chart_matrix_rail_left: {
    id: "chart_matrix_rail_left",
    letter: "F",
    labelZh: "矩阵 · 左轨右图 · 底结",
    shortLabel: "矩·右图底",
    hint: "左窄轨 · 右态势图；底栏结论；选中后图卡叠地图底边",
    chrome: "split",
    shellRows: "grid-rows-[auto_minmax(0,1fr)_auto]",
    mapRailCols: "grid-cols-[minmax(148px,18%)_minmax(0,1fr)]",
    chartBand: "overlay",
    chartFlow: "wrap",
    wrapCols: 2,
    footer: "narrative",
  },
  chart_matrix_rail_left_narr_top: {
    id: "chart_matrix_rail_left_narr_top",
    letter: "F",
    labelZh: "矩阵 · 左轨右图 · 顶结",
    shortLabel: "矩·右图顶",
    hint: "左窄轨 · 右态势图；标题下结论；选中后图卡叠地图底边",
    chrome: "split",
    shellRows: "grid-rows-[auto_auto_minmax(0,1fr)]",
    mapRailCols: "grid-cols-[minmax(148px,18%)_minmax(0,1fr)]",
    chartBand: "overlay",
    chartFlow: "wrap",
    wrapCols: 2,
    footer: "narrative-top",
  },
  chart_matrix_map_top: {
    id: "chart_matrix_map_top",
    letter: "F",
    labelZh: "矩阵 · 上图下轨 · 底结",
    shortLabel: "矩·上下底",
    hint: "上态势图 · 下矮轨；底栏结论；选中后图卡叠地图底边",
    chrome: "split",
    shellRows: "grid-rows-[auto_minmax(0,1fr)_auto]",
    mapRailCols: "grid-rows-[minmax(0,1fr)_minmax(108px,22%)]",
    chartBand: "overlay",
    chartFlow: "wrap",
    wrapCols: 2,
    footer: "narrative",
  },
  chart_matrix_map_top_narr_top: {
    id: "chart_matrix_map_top_narr_top",
    letter: "F",
    labelZh: "矩阵 · 上图下轨 · 顶结",
    shortLabel: "矩·上下顶",
    hint: "上态势图 · 下矮轨；标题下结论；选中后图卡叠地图底边",
    chrome: "split",
    shellRows: "grid-rows-[auto_auto_minmax(0,1fr)]",
    mapRailCols: "grid-rows-[minmax(0,1fr)_minmax(108px,22%)]",
    chartBand: "overlay",
    chartFlow: "wrap",
    wrapCols: 2,
    footer: "narrative-top",
  },
  chart_matrix_rail_top: {
    id: "chart_matrix_rail_top",
    letter: "F",
    labelZh: "矩阵 · 上轨下图 · 底结",
    shortLabel: "矩·上轨底",
    hint: "上矮轨 · 下态势图；底栏结论；选中后图卡叠地图底边",
    chrome: "split",
    shellRows: "grid-rows-[auto_minmax(0,1fr)_auto]",
    mapRailCols: "grid-rows-[minmax(108px,22%)_minmax(0,1fr)]",
    chartBand: "overlay",
    chartFlow: "wrap",
    wrapCols: 2,
    footer: "narrative",
  },
  chart_matrix_rail_top_narr_top: {
    id: "chart_matrix_rail_top_narr_top",
    letter: "F",
    labelZh: "矩阵 · 上轨下图 · 顶结",
    shortLabel: "矩·上轨顶",
    hint: "上矮轨 · 下态势图；标题下结论；选中后图卡叠地图底边",
    chrome: "split",
    shellRows: "grid-rows-[auto_auto_minmax(0,1fr)]",
    mapRailCols: "grid-rows-[minmax(108px,22%)_minmax(0,1fr)]",
    chartBand: "overlay",
    chartFlow: "wrap",
    wrapCols: 2,
    footer: "narrative-top",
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
  "map_dominant_stack",
  "map_dominant_stack_left",
  "map_dominant_stack_map_top",
  "map_dominant_stack_left_map_top",
  "map_dominant_wings",
  "map_dominant_dual_charts",
  "chart_nav",
  "map_balanced",
  "map_balanced_top",
  "space_first",
  "space_float_chart",
  "chart_dominant",
  "chart_matrix",
  "chart_matrix_narr_top",
  "chart_matrix_rail_left",
  "chart_matrix_rail_left_narr_top",
  "chart_matrix_map_top",
  "chart_matrix_map_top_narr_top",
  "chart_matrix_rail_top",
  "chart_matrix_rail_top_narr_top",
  ...AB_COMPARE_LAYOUT_IDS,
];

/**
 * 顶栏大类：选择栏只列族；有子布局时另开二级选择。
 * defaultId = 点大类时的默认分支。
 */
export type LayoutFamily = {
  id: string;
  shortLabel: string;
  labelZh: string;
  hint: string;
  defaultId: LayoutTemplateId;
  /** 子布局；长度 1 表示无二级选择 */
  variants: Array<{ id: LayoutTemplateId; label: string }>;
};

export const LAYOUT_FAMILIES: LayoutFamily[] = [
  {
    id: "map_dominant",
    shortLabel: "总览",
    labelZh: "信息总览",
    hint: "地图+右栏+底图卡；子布局可切列图/两翼/双图列",
    defaultId: "map_dominant",
    variants: [
      { id: "map_dominant", label: "默认" },
      { id: "map_dominant_stack", label: "右列图" },
      { id: "map_dominant_stack_left", label: "左列图" },
      { id: "map_dominant_stack_map_top", label: "右列·下定位" },
      { id: "map_dominant_stack_left_map_top", label: "左列·下定位" },
      { id: "map_dominant_wings", label: "两侧定位·底图" },
      { id: "map_dominant_dual_charts", label: "顶定位·两侧图" },
    ],
  },
  {
    id: "chart_nav",
    shortLabel: "图类",
    labelZh: "图类导航",
    hint: LAYOUT_TEMPLATES.chart_nav.hint,
    defaultId: "chart_nav",
    variants: [{ id: "chart_nav", label: "图类" }],
  },
  {
    id: "map_balanced",
    shortLabel: "并重",
    labelZh: "地图与分析并重",
    hint: "左地图右分析+图卡；子布局切换结论底栏/置顶",
    defaultId: "map_balanced",
    variants: [
      { id: "map_balanced", label: "底结" },
      { id: "map_balanced_top", label: "顶结" },
    ],
  },
  {
    id: "space_first",
    shortLabel: "空间",
    labelZh: "空间优先",
    hint: "全屏地图；子布局可切默认抽屉 / 浮出可拖拽单图",
    defaultId: "space_first",
    variants: [
      { id: "space_first", label: "默认" },
      { id: "space_float_chart", label: "浮图" },
    ],
  },
  {
    id: "chart_dominant",
    shortLabel: "证据",
    labelZh: "证据优先",
    hint: LAYOUT_TEMPLATES.chart_dominant.hint,
    defaultId: "chart_dominant",
    variants: [{ id: "chart_dominant", label: "证据" }],
  },
  {
    id: "chart_matrix",
    shortLabel: "矩阵",
    labelZh: "图表矩阵",
    hint: "态势图 ↔ CORE/PRIORITY；分区左右/上下，结论顶/底另选",
    defaultId: "chart_matrix",
    variants: MATRIX_SPATIAL_IDS.flatMap((spatial) => [
      {
        id: matrixCompose(spatial, "bottom"),
        label: `${MATRIX_SPATIAL_META[spatial].label}·底`,
      },
      {
        id: matrixCompose(spatial, "top"),
        label: `${MATRIX_SPATIAL_META[spatial].label}·顶`,
      },
    ]),
  },
  {
    id: "ab_compare",
    shortLabel: "A/B",
    labelZh: "分组对照",
    hint: "双栏并排；总览可切列图/下定位/两翼/双图列，并重可切底/顶结，矩阵可切分区与结论",
    defaultId: "ab_compare",
    variants: AB_COMPARE_LAYOUT_IDS.map((id) => ({
      id,
      label: abLibraryVariantLabel(id),
    })),
  },
];

const FAMILY_BY_TEMPLATE = new Map<LayoutTemplateId, LayoutFamily>();
for (const family of LAYOUT_FAMILIES) {
  for (const v of family.variants) {
    FAMILY_BY_TEMPLATE.set(v.id, family);
  }
}

export function layoutFamilyOf(
  id: LayoutTemplateId | string | undefined,
): LayoutFamily {
  if (id && FAMILY_BY_TEMPLATE.has(id as LayoutTemplateId)) {
    return FAMILY_BY_TEMPLATE.get(id as LayoutTemplateId)!;
  }
  return LAYOUT_FAMILIES[0];
}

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
