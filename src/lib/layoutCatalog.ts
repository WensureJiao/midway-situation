/**
 * 布局模板库（枚举册）。
 * 按 LAYOUT_FAMILIES 分类收集 live 条目，与顶栏大类一一对应。
 */
import {
  AB_BALANCED_MAP_SIDE_OPTIONS,
  AB_CHART_NAV_VARIANT_OPTIONS,
  AB_SHELL_OPTIONS,
  LAYOUT_FAMILIES,
  LAYOUT_TEMPLATES,
  MATRIX_SPATIAL_IDS,
  MATRIX_SPATIAL_META,
  SWITCHABLE_LAYOUTS,
  abChartNavVariantOf,
  abShellKindOf,
  balancedMapSideOf,
  balancedVariantLabel,
  layoutFamilyOf,
  matrixSpatialOf,
  type AbBalancedMapSide,
  type AbShellKind,
  type LayoutFamily,
  type LayoutTemplate,
  type LayoutTemplateId,
} from "./layoutTemplates";
import type { TaskFocus } from "./types";

export type LayoutLibraryStatus = "live" | "catalog";

export type LayoutLibraryEntry = {
  id: string;
  /** 所属族（顶栏大类 id） */
  familyId: string;
  familyLabel: string;
  /** 族内子布局短名（顶栏二级/三级标签） */
  variantLabel: string;
  labelZh: string;
  shortLabel: string;
  hint: string;
  status: LayoutLibraryStatus;
  /** 对应已实现模板 id；有则库页渲染系统壳缩略 */
  templateId?: LayoutTemplateId;
  taskFit: Array<TaskFocus | "both">;
  preferredChartTopics: string[];
  literatureNote: string;
  why: string;
  enableWhen: string[];
  disableWhen: string[];
};

export type LayoutLibraryFamilyGroup = {
  familyId: string;
  shortLabel: string;
  labelZh: string;
  hint: string;
  status: LayoutLibraryStatus;
  entries: LayoutLibraryEntry[];
};

type Enrich = Partial<
  Pick<
    LayoutLibraryEntry,
    | "taskFit"
    | "preferredChartTopics"
    | "literatureNote"
    | "why"
    | "enableWhen"
    | "disableWhen"
  >
>;

const FAMILY_DEFAULTS: Record<
  string,
  Required<
    Pick<
      LayoutLibraryEntry,
      "taskFit" | "preferredChartTopics" | "why" | "enableWhen" | "disableWhen"
    >
  >
> = {
  map_dominant: {
    taskFit: ["both"],
    preferredChartTopics: ["rank", "bearing", "unit-xy", "evidence", "aim"],
    why: "空间与证据都需要时的阅读壳",
    enableWhen: ["需要同时看地图几何与证据卡"],
    disableWhen: ["只需全屏定位、证据可后置"],
  },
  chart_nav: {
    taskFit: ["both"],
    preferredChartTopics: ["rank", "bearing", "unit-xy", "evidence", "aim"],
    why: "图卡较多时按类别点选阅读",
    enableWhen: ["底栏图卡较多且需按主题切换细看"],
    disableWhen: ["只需横滑并读全部图卡"],
  },
  map_balanced: {
    taskFit: ["both"],
    preferredChartTopics: ["aim", "pair-range", "rank"],
    why: "地理与逻辑视图并列",
    enableWhen: ["地理与逻辑视图需并列"],
    disableWhen: ["右栏过窄放不下分析+图卡"],
  },
  space_first: {
    taskFit: ["intent", "threat"],
    preferredChartTopics: ["unit-xy", "bearing", "aim", "zone-xy", "rank"],
    why: "定位/指向为主，避免图卡抢主画布",
    enableWhen: ["任务以空间定位 / 指向为主"],
    disableWhen: ["必须以多图并读做威胁筛排"],
  },
  chart_dominant: {
    taskFit: ["threat", "intent"],
    preferredChartTopics: ["rank", "evidence", "urgent-near", "air"],
    why: "比较优先级、核验证据时图卡组合优先",
    enableWhen: ["威胁筛排 / 意图证据核对为主"],
    disableWhen: ["必须以全屏地图做几何操作"],
  },
  chart_matrix: {
    taskFit: ["both"],
    preferredChartTopics: ["rank", "unit-xy", "bearing", "urgent-near"],
    why: "空间与排序常驻，选中后图卡叠图",
    enableWhen: ["以地图定位+优先级为主", "选中后需完整图卡"],
    disableWhen: ["需要底栏常驻多图并读"],
  },
  ab_compare: {
    taskFit: ["both"],
    preferredChartTopics: ["rank", "aim", "unit-xy", "evidence", "heading"],
    why: "同切片同任务下对照 A/B 差异",
    enableWhen: ["需要 A/B 组对照"],
    disableWhen: ["只看单侧态势、无需对照"],
  },
};

/** 条目级补充（文献线索 / 适用禁用等）；未列出则用族默认 + 模板 hint */
const LAYOUT_LIBRARY_ENRICH: Record<string, Enrich> = {
  map_dominant: {
    literatureNote: "COP 常驻：地图中心 + 侧栏研判 + 底栏证据并读",
    why: "空间与证据都需要时的默认阅读壳，适合威胁/意图对照开场",
    enableWhen: ["需要同时看地图几何与证据卡", "开场建立共同态势图景"],
    disableWhen: ["只需全屏定位、证据可后置", "证据卡数量极少且会空底栏"],
  },
  map_dominant_stack: {
    literatureNote:
      "总览子布局：左上 CORE/定位+PRIORITY · 左下态势图 · 右侧图卡竖排",
    why: "图卡宜竖读细看、CORE 与地图仍常驻左侧",
    enableWhen: ["需要右侧竖滑读图卡", "CORE/定位宜置左上"],
    disableWhen: ["习惯底栏横滑并读（改用总览默认）"],
  },
  map_dominant_stack_left: {
    literatureNote:
      "总览子布局：左侧图卡竖排 · 右上 CORE/定位+PRIORITY · 右下态势图",
    why: "图卡宜左列竖读、CORE 与地图叠在右侧",
    enableWhen: ["需要左侧竖滑读图卡", "CORE/定位宜置右上"],
    disableWhen: ["习惯底栏横滑并读（改用总览默认）"],
  },
  map_dominant_stack_map_top: {
    literatureNote:
      "总览子布局：左上态势图 · 左下 CORE/定位+PRIORITY · 右侧图卡竖排",
    why: "地图置顶主导、定位在下、图卡右列竖读",
    enableWhen: ["需右列图卡且地图宜占上区"],
    disableWhen: ["习惯底栏横滑并读（改用总览默认）"],
  },
  map_dominant_stack_left_map_top: {
    literatureNote:
      "总览子布局：左侧图卡竖排 · 右上态势图 · 右下 CORE/定位+PRIORITY",
    why: "图卡左列竖读、地图置顶、定位在下",
    enableWhen: ["需左列图卡且地图宜占上区"],
    disableWhen: ["习惯底栏横滑并读（改用总览默认）"],
  },
  map_dominant_wings: {
    literatureNote:
      "总览子布局：左 CORE/定位 · 中态势图 · 右 PRIORITY/依据 · 底栏图卡",
    why: "核心与排序分列两侧，地图居中，图卡垫底横读",
    enableWhen: ["需同时对照 CORE 与 PRIORITY，图卡可底栏横滑"],
    disableWhen: ["图卡宜竖列细看（改用列图）"],
  },
  map_dominant_dual_charts: {
    literatureNote:
      "总览子布局：顶栏 CORE|PRIORITY · 左图列 · 中态势图 · 右图列",
    why: "定位条置顶，图卡左右分列，地图居中核对",
    enableWhen: ["图卡较多需左右分列，CORE/PRIORITY 宜常驻顶栏"],
    disableWhen: ["图卡宜底栏横滑并读（改用两翼或默认）"],
  },
  chart_nav: {
    literatureNote:
      "图类族·底栏：上区地图+右栏（CORE/PRIORITY 下结论）；底栏 master-detail",
    why: "图卡较多时按类别点选阅读，右栏结论常驻",
    enableWhen: ["底栏图卡 ≥3 且需按问句/主题切换细看", "仍要常驻地图与 CORE/PRIORITY"],
    disableWhen: ["只需横滑并读全部图卡（改用总览）", "图卡极少无需分类"],
  },
  chart_nav_top: {
    literatureNote:
      "图类族·顶栏：顶区选图；下区地图+右栏 CORE/PRIORITY+结论",
    why: "先选图类细看，再下钻地图与右栏结论",
    enableWhen: ["开场先读图卡分类，地图核对可后置"],
    disableWhen: ["习惯底栏选图（改用图类·底栏）"],
  },
  chart_nav_left: {
    literatureNote:
      "图类族·左列：左图类/图卡 · 中态势图 · 右 CORE/PRIORITY+结论（左右等宽）",
    why: "选图左侧竖读，地图居中，右栏定位下接结论",
    enableWhen: ["需侧栏分类选图且图卡竖读"],
    disableWhen: ["习惯底/顶栏横排选图"],
  },
  chart_nav_right: {
    literatureNote:
      "图类族·右列：左 CORE/PRIORITY+结论 · 中态势图 · 右图类/图卡（左右等宽）",
    why: "定位结论靠左，选图右侧竖读，地图居中",
    enableWhen: ["需侧栏分类选图且图卡竖读、定位宜靠左"],
    disableWhen: ["习惯左列选图或底/顶栏横排"],
  },
  space_first: {
    literatureNote: "地理主视图 + 按需细节抽屉（declutter / focus+context）",
    why: "定位、指向、活动区几何为主时，避免图卡抢主画布",
    enableWhen: ["任务以空间定位 / 指向为主", "需要 focus+context 而非铺满图卡"],
    disableWhen: ["必须以多图并读做威胁筛排"],
  },
  space_float_chart: {
    literatureNote:
      "空间子布局：全屏地图同默认；点图卡浮出可拖拽单图，顶栏切换同问句图种",
    why: "空间阅读为主时，仍要单独细看某张图并可换编码",
    enableWhen: ["空间优先且需要单图深读 / 换图种对比"],
    disableWhen: ["只需底栏横滑并读、无需浮层"],
  },
  chart_dominant: {
    literatureNote: "评估/证据主面板，地图作侧栏核对（dashboard drill-down）",
    why: "比较优先级、核验证据时，图卡组合优先于地理浏览",
    enableWhen: ["威胁筛排 / 意图证据核对为主", "同一决策目标的图需共置"],
    disableWhen: ["必须以全屏地图做几何操作", "图卡与地图信息完全重复"],
  },
  map_balanced: {
    literatureNote: "双栏：地理与逻辑视图并列（linked geospatial + logical view）",
    why: "需要同时盯地图几何与右侧结论条时使用",
    enableWhen: ["地理与逻辑视图需并列", "图卡宜贴在分析栏下而非抢底栏"],
    disableWhen: ["右栏过窄放不下分析+图卡", "无叙事结论可填底栏"],
  },
  map_balanced_top: {
    literatureNote:
      "并重 B 子布局：槽位同为地图+右栏判断/图卡，仅将结论条从底栏移到标题下",
    why: "先读结论再下钻地图与证据时使用",
    enableWhen: ["需要开场先看见结论", "仍保留并重的右栏分析+图卡"],
    disableWhen: ["结论宜垫后、先看空间几何（改用 B 并重底栏结论）"],
  },
  map_balanced_core: {
    literatureNote:
      "并重 B 子布局：结论贴在右栏 PRIORITY/排序下方，再接图卡（无底/顶结论条）",
    why: "读完排序后立刻看到结论，再下钻图卡",
    enableWhen: ["结论宜贴排序栏", "仍要右栏图卡"],
    disableWhen: ["结论宜底栏或标题置顶"],
  },
  map_balanced_right: {
    literatureNote: "并重镜像：左栏分析+图卡 · 右态势图 · 底栏结论",
    why: "先读分析与图卡，再核对右侧地图",
    enableWhen: ["分析栏宜靠左、地图核对靠右"],
    disableWhen: ["习惯左图右栏"],
  },
  map_balanced_top_right: {
    literatureNote: "并重镜像：左栏分析+图卡 · 右态势图 · 标题下结论",
    why: "结论置顶 + 分析靠左 + 地图靠右",
    enableWhen: ["开场先读结论且分析宜靠左"],
    disableWhen: ["结论宜垫后或地图宜靠左"],
  },
  map_balanced_core_right: {
    literatureNote: "并重镜像：左栏 CORE→PRIORITY→结论→图卡 · 右态势图",
    why: "排序下结论靠左常驻，地图右侧核对",
    enableWhen: ["结论贴排序且分析宜靠左"],
    disableWhen: ["结论宜底栏/置顶或地图宜靠左"],
  },
  map_balanced_map_top: {
    literatureNote: "并重上图：上态势图 · 下左核心/排序 · 下右证据 · 底栏结论",
    why: "先看空间全貌，再左右并读核心与证据",
    enableWhen: ["地图宜占上半屏，核心与图卡宜左右并读"],
    disableWhen: ["分析宜与地图左右并排"],
  },
  map_balanced_top_map_top: {
    literatureNote: "并重上图：结论置顶 · 上态势图 · 下左核心/排序 · 下右证据",
    why: "结论先行后看地图，再左右读核心与证据",
    enableWhen: ["结论置顶且地图宜在上"],
    disableWhen: ["结论宜垫后或地图宜侧栏"],
  },
  map_balanced_core_map_top: {
    literatureNote: "并重上图：上态势图 · 下左 CORE→PRIORITY→结论 · 下右证据",
    why: "地图在上，核心轨与证据左右并读",
    enableWhen: ["地图宜在上且结论贴排序"],
    disableWhen: ["结论宜底栏/置顶或地图宜侧栏"],
  },
  chart_matrix: {
    preferredChartTopics: [
      "rank",
      "unit-xy",
      "bearing",
      "urgent-near",
      "pair-range",
    ],
    literatureNote:
      "矩阵族默认：左态势图 · 右窄轨 · 底栏结论；选中后图卡叠地图底边",
    why: "空间与排序常驻，结论垫后，图卡叠图不挡主元素",
    enableWhen: ["以地图定位+优先级为主", "选中目标后需要完整可读图卡"],
    disableWhen: ["需要底栏常驻多图并读", "无选中目标时也要铺满图卡"],
  },
  ab_compare: {
    preferredChartTopics: ["rank", "aim", "unit-xy", "evidence", "heading"],
    literatureNote:
      "分组对照族 · 总览子分支：两侧同构 map_dominant；无范式(A) vs VMMP(B)",
    why: "默认 A/B 并读壳：同切片同任务下对照总览差异",
    enableWhen: [
      "需要 A/B 组对照（如无范式 vs 有范式）",
      "两侧有可对齐的问句卡 / 地图 / 结论",
    ],
    disableWhen: [
      "只看单侧态势、无需对照",
      "两侧任务或切片不一致导致无法对齐比较",
    ],
  },
  ab_compare_stack: {
    literatureNote: "分组对照族 · 总览右列图：两侧同构 map_dominant_stack",
    why: "A/B 对照且两侧宜右列竖读图卡",
    enableWhen: ["A/B 总览对照且需右列图卡"],
    disableWhen: ["只需底栏横滑总览对照"],
  },
  ab_compare_stack_left: {
    literatureNote: "分组对照族 · 总览左列图：两侧同构 map_dominant_stack_left",
    why: "A/B 对照且两侧宜左列竖读图卡",
    enableWhen: ["A/B 总览对照且需左列图卡"],
    disableWhen: ["只需底栏横滑总览对照"],
  },
  ab_compare_stack_map_top: {
    literatureNote:
      "分组对照族 · 总览右列下定位：两侧同构 map_dominant_stack_map_top",
    why: "A/B 对照且地图宜占上、定位在下、图卡右列",
    enableWhen: ["A/B 总览对照且地图宜置顶"],
    disableWhen: ["只需底栏横滑总览对照"],
  },
  ab_compare_stack_left_map_top: {
    literatureNote:
      "分组对照族 · 总览左列下定位：两侧同构 map_dominant_stack_left_map_top",
    why: "A/B 对照且图卡左列、地图置顶、定位在下",
    enableWhen: ["A/B 总览对照且左列图+地图置顶"],
    disableWhen: ["只需底栏横滑总览对照"],
  },
  ab_compare_wings: {
    literatureNote: "分组对照族 · 总览两翼：两侧同构 map_dominant_wings",
    why: "A/B 对照且 CORE/PRIORITY 分列、图卡底栏",
    enableWhen: ["A/B 总览对照且需两侧定位+底图卡"],
    disableWhen: ["只需底栏横滑默认总览"],
  },
  ab_compare_dual_charts: {
    literatureNote:
      "分组对照族 · 总览双图列：两侧同构 map_dominant_dual_charts",
    why: "A/B 对照且顶定位、左右分列图卡",
    enableWhen: ["A/B 总览对照且图卡宜左右分列"],
    disableWhen: ["只需底栏横滑默认总览"],
  },
  ab_compare_chart_nav: {
    preferredChartTopics: ["rank", "bearing", "unit-xy", "evidence", "aim"],
    literatureNote: "分组对照族 · 图类：两侧同构 chart_nav（底栏）",
    why: "对照两侧按图类点选细读的差异",
    enableWhen: ["A/B 对照且图卡需分类点选"],
    disableWhen: ["只需横滑并读或空间对照"],
  },
  ab_compare_chart_nav_top: {
    preferredChartTopics: ["rank", "bearing", "unit-xy", "evidence", "aim"],
    literatureNote: "分组对照族 · 图类：两侧同构 chart_nav_top（顶栏）",
    why: "A/B 图类且开场先选图",
    enableWhen: ["A/B 图类顶栏"],
    disableWhen: ["习惯底栏选图"],
  },
  ab_compare_chart_nav_left: {
    preferredChartTopics: ["rank", "bearing", "unit-xy", "evidence", "aim"],
    literatureNote: "分组对照族 · 图类：两侧同构 chart_nav_left（左列）",
    why: "A/B 图类左列选图",
    enableWhen: ["A/B 图类且选图宜靠左"],
    disableWhen: ["习惯右列或底/顶栏"],
  },
  ab_compare_chart_nav_right: {
    preferredChartTopics: ["rank", "bearing", "unit-xy", "evidence", "aim"],
    literatureNote: "分组对照族 · 图类：两侧同构 chart_nav_right（右列）",
    why: "A/B 图类右列选图",
    enableWhen: ["A/B 图类且选图宜靠右"],
    disableWhen: ["习惯左列或底/顶栏"],
  },
  ab_compare_balanced: {
    preferredChartTopics: ["aim", "pair-range", "rank", "evidence"],
    literatureNote: "分组对照族 · 并重：两侧同构 map_balanced（左图·底结）",
    why: "对照两侧结论条与右栏分析+图卡差异",
    enableWhen: ["A/B 对照且结论/右栏并读更重要"],
    disableWhen: ["只需对照空间几何或底栏多图"],
  },
  ab_compare_balanced_top: {
    preferredChartTopics: ["aim", "pair-range", "rank", "evidence"],
    literatureNote: "分组对照族 · 并重：两侧同构 map_balanced_top（左图·顶结）",
    why: "A/B 对照且两侧结论宜置顶",
    enableWhen: ["A/B 并重且开场先读结论"],
    disableWhen: ["结论宜垫后"],
  },
  ab_compare_balanced_core: {
    preferredChartTopics: ["aim", "pair-range", "rank", "evidence"],
    literatureNote: "分组对照族 · 并重：两侧同构 map_balanced_core（左图·排下）",
    why: "A/B 对照且结论贴排序",
    enableWhen: ["A/B 并重且结论宜贴 PRIORITY"],
    disableWhen: ["结论宜底栏或置顶"],
  },
  ab_compare_balanced_right: {
    preferredChartTopics: ["aim", "pair-range", "rank", "evidence"],
    literatureNote: "分组对照族 · 并重：两侧同构 map_balanced_right（右图·底结）",
    why: "A/B 对照且分析靠左、地图靠右",
    enableWhen: ["A/B 并重且分析宜靠左"],
    disableWhen: ["地图宜靠左"],
  },
  ab_compare_balanced_top_right: {
    preferredChartTopics: ["aim", "pair-range", "rank", "evidence"],
    literatureNote:
      "分组对照族 · 并重：两侧同构 map_balanced_top_right（右图·顶结）",
    why: "A/B 对照：结论置顶 + 右图",
    enableWhen: ["A/B 并重顶结且分析宜靠左"],
    disableWhen: ["结论宜垫后或地图宜靠左"],
  },
  ab_compare_balanced_core_right: {
    preferredChartTopics: ["aim", "pair-range", "rank", "evidence"],
    literatureNote:
      "分组对照族 · 并重：两侧同构 map_balanced_core_right（右图·排下）",
    why: "A/B 对照：排下 + 右图",
    enableWhen: ["A/B 并重排下且分析宜靠左"],
    disableWhen: ["结论宜底栏/置顶或地图宜靠左"],
  },
  ab_compare_balanced_map_top: {
    preferredChartTopics: ["aim", "pair-range", "rank", "evidence"],
    literatureNote:
      "分组对照族 · 并重：两侧同构 map_balanced_map_top（上图·底结，下左核心·下右证据）",
    why: "A/B 对照且地图在上、核心与证据左右并读",
    enableWhen: ["A/B 并重且地图宜在上"],
    disableWhen: ["地图宜侧栏"],
  },
  ab_compare_balanced_top_map_top: {
    preferredChartTopics: ["aim", "pair-range", "rank", "evidence"],
    literatureNote:
      "分组对照族 · 并重：两侧同构 map_balanced_top_map_top（上图·顶结）",
    why: "A/B 对照：顶结 + 上图",
    enableWhen: ["A/B 并重顶结且地图宜在上"],
    disableWhen: ["结论宜垫后或地图宜侧栏"],
  },
  ab_compare_balanced_core_map_top: {
    preferredChartTopics: ["aim", "pair-range", "rank", "evidence"],
    literatureNote:
      "分组对照族 · 并重：两侧同构 map_balanced_core_map_top（上图·排下）",
    why: "A/B 对照：排下 + 上图",
    enableWhen: ["A/B 并重排下且地图宜在上"],
    disableWhen: ["结论宜底栏/置顶或地图宜侧栏"],
  },
  ab_compare_evidence: {
    taskFit: ["threat", "intent"],
    preferredChartTopics: ["rank", "evidence", "urgent-near", "air"],
    literatureNote: "分组对照族 · 证据子分支：两侧同构 chart_dominant",
    why: "对照两侧证据图卡组合差异，地图后置",
    enableWhen: ["A/B 对照以多图并读为主"],
    disableWhen: ["必须以全屏地图做几何对照"],
  },
  ab_compare_space: {
    taskFit: ["intent", "threat"],
    preferredChartTopics: ["unit-xy", "bearing", "aim", "zone-xy"],
    literatureNote: "分组对照族 · 空间默认：两侧同构 space_first",
    why: "对照两侧空间定位/指向差异，证据按需抽屉",
    enableWhen: ["A/B 对照以地图几何为主"],
    disableWhen: ["必须并读两侧多张统计图"],
  },
  ab_compare_space_float: {
    taskFit: ["intent", "threat"],
    preferredChartTopics: ["unit-xy", "bearing", "aim", "zone-xy", "rank"],
    literatureNote:
      "分组对照族 · 空间浮图：两侧同构 space_float_chart（按钮选图、可拖拽缩放、可切图种）",
    why: "A/B 空间对照时仍要单图深读并可换编码",
    enableWhen: ["A/B 空间对照且需要浮层细看单图"],
    disableWhen: ["只需底栏横滑并读"],
  },
  ab_compare_matrix: {
    preferredChartTopics: ["rank", "unit-xy", "bearing", "urgent-near"],
    literatureNote:
      "分组对照族 · 矩阵子分支：两侧同构矩阵族（分区×结论在顶栏另选）",
    why: "对照两侧选中后 inset 图卡与定位差异",
    enableWhen: ["A/B 对照且选中后需完整图卡"],
    disableWhen: ["底栏需常驻多图并读"],
  },
};

function liveEntryFromFamily(
  family: LayoutFamily,
  variant: { id: LayoutTemplateId; label: string },
): LayoutLibraryEntry {
  const t = LAYOUT_TEMPLATES[variant.id];
  const defaults = FAMILY_DEFAULTS[family.id] ?? FAMILY_DEFAULTS.map_dominant;
  const enrich = LAYOUT_LIBRARY_ENRICH[variant.id] ?? {};
  const isAbMatrix =
    variant.id.startsWith("ab_compare_matrix") &&
    variant.id !== "ab_compare_matrix";
  const matrixEnrich = isAbMatrix
    ? (LAYOUT_LIBRARY_ENRICH.ab_compare_matrix ?? {})
    : {};

  const variantLabel =
    family.id === "map_balanced"
      ? balancedVariantLabel(variant.id)
      : family.id === "chart_nav"
        ? (AB_CHART_NAV_VARIANT_OPTIONS.find(
            (o) => o.value === abChartNavVariantOf(variant.id),
          )?.label ?? variant.label)
        : variant.label;

  return {
    id: variant.id,
    familyId: family.id,
    familyLabel: family.labelZh,
    variantLabel,
    labelZh: t.labelZh,
    shortLabel: t.shortLabel,
    hint: t.hint,
    status: "live",
    templateId: variant.id,
    taskFit: enrich.taskFit ?? matrixEnrich.taskFit ?? defaults.taskFit,
    preferredChartTopics:
      enrich.preferredChartTopics ??
      matrixEnrich.preferredChartTopics ??
      defaults.preferredChartTopics,
    literatureNote:
      enrich.literatureNote ??
      (isAbMatrix
        ? `分组对照族 · 矩阵 · ${variant.label}：两侧同构对应矩阵壳`
        : variant.id.startsWith("chart_matrix") &&
            variant.id !== "chart_matrix"
          ? `矩阵族 · ${variant.label}：分区×结论；选中后图卡叠地图底边`
          : `${family.labelZh} · ${variant.label}`),
    why:
      enrich.why ??
      matrixEnrich.why ??
      (isAbMatrix
        ? `A/B 矩阵对照 · ${variant.label}`
        : defaults.why),
    enableWhen:
      enrich.enableWhen ??
      matrixEnrich.enableWhen ??
      (isAbMatrix
        ? [`A/B 矩阵对照且选用 ${variant.label}`]
        : defaults.enableWhen),
    disableWhen:
      enrich.disableWhen ??
      matrixEnrich.disableWhen ??
      defaults.disableWhen,
  };
}

function buildLiveLibrary(): LayoutLibraryEntry[] {
  return LAYOUT_FAMILIES.flatMap((family) =>
    family.variants.map((v) => liveEntryFromFamily(family, v)),
  );
}

/** 全库：按顶栏大类收集已接线 live 条目 */
export const LAYOUT_LIBRARY: LayoutLibraryEntry[] = buildLiveLibrary();

export function liveLayoutTemplates(): LayoutTemplate[] {
  return SWITCHABLE_LAYOUTS.map((id) => LAYOUT_TEMPLATES[id]);
}

export function layoutLibraryByStatus(status?: LayoutLibraryStatus) {
  return status
    ? LAYOUT_LIBRARY.filter((e) => e.status === status)
    : LAYOUT_LIBRARY;
}

export function layoutLibraryEntry(id: string): LayoutLibraryEntry | undefined {
  return LAYOUT_LIBRARY.find((e) => e.id === id);
}

/** 按现行顶栏族分类收集 */
export function groupLayoutLibraryByFamily(
  entries: LayoutLibraryEntry[] = LAYOUT_LIBRARY,
): LayoutLibraryFamilyGroup[] {
  const byId = new Map(entries.map((e) => [e.id, e]));
  const groups: LayoutLibraryFamilyGroup[] = [];

  for (const family of LAYOUT_FAMILIES) {
    const list = family.variants
      .map((v) => byId.get(v.id))
      .filter((e): e is LayoutLibraryEntry => Boolean(e));
    if (!list.length) continue;
    groups.push({
      familyId: family.id,
      shortLabel: family.shortLabel,
      labelZh: family.labelZh,
      hint: family.hint,
      status: "live",
      entries: list,
    });
  }

  return groups;
}

/**
 * 树状归纳：大类 →（可选分支）→ 子类叶子。
 * A/B 按内壳分支；矩阵按分区分支；其余大类直接挂子类。
 */
export type LayoutLibraryTreeBranch = {
  id: string;
  label: string;
  hint?: string;
  entries: LayoutLibraryEntry[];
};

export type LayoutLibraryTreeFamily = {
  familyId: string;
  shortLabel: string;
  labelZh: string;
  hint: string;
  status: LayoutLibraryStatus;
  /** 无分支时直接列子类；有分支时（A/B、矩阵）先归入 branch */
  branches: LayoutLibraryTreeBranch[] | null;
  entries: LayoutLibraryEntry[];
};

function branchEntriesForAb(
  entries: LayoutLibraryEntry[],
  kind: AbShellKind,
): LayoutLibraryEntry[] {
  return entries.filter((e) => abShellKindOf(e.id) === kind);
}

function branchEntriesForBalancedSide(
  entries: LayoutLibraryEntry[],
  side: AbBalancedMapSide,
): LayoutLibraryEntry[] {
  return entries.filter(
    (e) => balancedMapSideOf(e.templateId ?? e.id) === side,
  );
}

export function groupLayoutLibraryTree(
  entries: LayoutLibraryEntry[] = LAYOUT_LIBRARY,
): LayoutLibraryTreeFamily[] {
  return groupLayoutLibraryByFamily(entries).map((g) => {
    if (g.familyId === "ab_compare") {
      const branches: LayoutLibraryTreeBranch[] = [];
      for (const opt of AB_SHELL_OPTIONS) {
        const shellEntries = branchEntriesForAb(g.entries, opt.kind);
        if (!shellEntries.length) continue;
        if (opt.kind === "balanced") {
          for (const side of AB_BALANCED_MAP_SIDE_OPTIONS) {
            const sideEntries = branchEntriesForBalancedSide(
              shellEntries,
              side.value,
            );
            if (!sideEntries.length) continue;
            branches.push({
              id: `ab-balanced-${side.value}`,
              label: `并重 · ${side.label}`,
              hint: `A/B 并重 · ${side.label} × 底/顶/排下`,
              entries: sideEntries,
            });
          }
          continue;
        }
        if (opt.kind === "chart_nav") {
          branches.push({
            id: `ab-${opt.kind}`,
            label: opt.label,
            hint: `A/B 内壳 · ${opt.label}（底栏/顶栏/左列/右列）`,
            entries: shellEntries,
          });
          continue;
        }
        branches.push({
          id: `ab-${opt.kind}`,
          label: opt.label,
          hint: `A/B 内壳 · ${opt.label}`,
          entries: shellEntries,
        });
      }
      return { ...g, branches, entries: g.entries };
    }

    if (g.familyId === "map_balanced") {
      const branches: LayoutLibraryTreeBranch[] =
        AB_BALANCED_MAP_SIDE_OPTIONS.map((side) => ({
          id: `bal-${side.value}`,
          label: side.label,
          hint: `并重 · ${side.label} × 底结/顶结/排下`,
          entries: branchEntriesForBalancedSide(g.entries, side.value),
        })).filter((b) => b.entries.length > 0);
      return { ...g, branches, entries: g.entries };
    }

    if (g.familyId === "chart_nav") {
      const branches: LayoutLibraryTreeBranch[] = [
        {
          id: "cn-band",
          label: "底/顶栏",
          hint: "图类横排选图（底栏 / 顶栏）",
          entries: g.entries.filter((e) => {
            const v = abChartNavVariantOf(e.templateId ?? e.id);
            return v === "bottom" || v === "top";
          }),
        },
        {
          id: "cn-column",
          label: "左/右列",
          hint: "图类侧栏竖读选图（左列 / 右列）",
          entries: g.entries.filter((e) => {
            const v = abChartNavVariantOf(e.templateId ?? e.id);
            return v === "left" || v === "right";
          }),
        },
      ].filter((b) => b.entries.length > 0);
      return { ...g, branches, entries: g.entries };
    }

    if (g.familyId === "chart_matrix") {
      const branches: LayoutLibraryTreeBranch[] = MATRIX_SPATIAL_IDS.map(
        (spatial) => ({
          id: `mx-${spatial}`,
          label: MATRIX_SPATIAL_META[spatial].label,
          hint: `矩阵分区 · ${MATRIX_SPATIAL_META[spatial].label}`,
          entries: g.entries.filter(
            (e) =>
              e.templateId != null &&
              matrixSpatialOf(e.templateId) === spatial,
          ),
        }),
      ).filter((b) => b.entries.length > 0);
      return { ...g, branches, entries: g.entries };
    }

    return { ...g, branches: null, entries: g.entries };
  });
}

export function layoutPreviewCaption(
  templateId?: LayoutTemplateId | string | null,
): string {
  if (!templateId) {
    return "预览使用与已上线壳相同的地图/面板视觉语言；要顶栏可切需接到 SpatialStudyPanel。";
  }
  if (templateId in LAYOUT_TEMPLATES) {
    const t = LAYOUT_TEMPLATES[templateId as LayoutTemplateId];
    const family = layoutFamilyOf(templateId);
    return `${family.labelZh} · ${t.hint}`;
  }
  return "预览使用与已上线壳相同的地图/面板视觉语言；要顶栏可切需接到 SpatialStudyPanel。";
}
