/**
 * 布局模板库（枚举册）。
 * live 条目按 LAYOUT_FAMILIES 分类收集，与顶栏大类一一对应；
 * catalog 为文献入库、尚未接线的壳。
 */
import {
  AB_SHELL_OPTIONS,
  LAYOUT_FAMILIES,
  LAYOUT_TEMPLATES,
  MATRIX_SPATIAL_IDS,
  MATRIX_SPATIAL_META,
  SWITCHABLE_LAYOUTS,
  abShellKindOf,
  layoutFamilyOf,
  matrixSpatialOf,
  type AbShellKind,
  type LayoutFamily,
  type LayoutTemplate,
  type LayoutTemplateId,
} from "./layoutTemplates";
import type { TaskFocus } from "./types";

export type LayoutLibraryStatus = "live" | "catalog";

export type LayoutLibraryEntry = {
  id: string;
  /** 所属族（顶栏大类 id；文献入库为 catalog） */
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
      "总览变体·独立大类：上区同总览；底栏 master-detail（左图类 / 右对应图卡）",
    why: "图卡较多时按类别点选阅读，避免底栏横滑挤在一起",
    enableWhen: ["底栏图卡 ≥3 且需按问句/主题切换细看", "仍要常驻地图与 CORE/PRIORITY"],
    disableWhen: ["只需横滑并读全部图卡（改用总览）", "图卡极少无需分类"],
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
  ab_compare_balanced: {
    preferredChartTopics: ["aim", "pair-range", "rank", "evidence"],
    literatureNote: "分组对照族 · 并重子分支：两侧同构 map_balanced（底结）",
    why: "对照两侧结论条与右栏分析+图卡差异",
    enableWhen: ["A/B 对照且结论/右栏并读更重要"],
    disableWhen: ["只需对照空间几何或底栏多图"],
  },
  ab_compare_balanced_top: {
    preferredChartTopics: ["aim", "pair-range", "rank", "evidence"],
    literatureNote: "分组对照族 · 并重子分支：两侧同构 map_balanced_top",
    why: "A/B 对照且两侧结论宜置顶",
    enableWhen: ["A/B 并重且开场先读结论"],
    disableWhen: ["结论宜垫后"],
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

const CATALOG_ONLY: LayoutLibraryEntry[] = [
  {
    id: "brief_strip",
    familyId: "catalog",
    familyLabel: "文献入库（未接线）",
    variantLabel: "摘要",
    labelZh: "指挥摘要条",
    shortLabel: "摘要",
    hint: "顶栏结论一句 + 中部地图 + 底部精简图卡",
    status: "catalog",
    taskFit: ["both"],
    preferredChartTopics: ["rank", "bearing", "evidence"],
    literatureNote: "Commander brief / mission box-score：先一句话再下钻",
    why: "汇报或快速建立共同图景；图卡只保留 2～3 张高适切",
    enableWhen: ["汇报 / 共同图景建立", "只需极少高适切图卡"],
    disableWhen: ["需要深挖多证据维", "摘要句无法由数据支撑"],
  },
  {
    id: "map_timeline",
    familyId: "catalog",
    familyLabel: "文献入库（未接线）",
    variantLabel: "时序",
    labelZh: "地图×时间轴",
    shortLabel: "时序",
    hint: "Where + When + What：空间、时间、属性三分联动",
    status: "catalog",
    taskFit: ["intent", "both"],
    preferredChartTopics: [
      "action-timeline",
      "air",
      "island-range",
      "bearing-alt-heat",
    ],
    literatureNote: "C2 四维显示：geospatial + temporal horizons",
    why: "跨切片看阶段迁移、在空与距岛变化时使用",
    enableWhen: ["有可靠时间/阶段序列", "需要空间—时间—属性对照"],
    disableWhen: ["无事件时间戳却硬上时间轴"],
  },
  {
    id: "relation_split",
    familyId: "catalog",
    familyLabel: "文献入库（未接线）",
    variantLabel: "关系",
    labelZh: "地图×关系流向",
    shortLabel: "关系",
    hint: "左地图作战轴，右栏桑基/关系矩阵独占",
    status: "catalog",
    taskFit: ["intent"],
    preferredChartTopics: ["aim", "action-matrix", "heading", "pair-range"],
    literatureNote: "地理视图与关系/逻辑视图分屏联动",
    why: "意图任务要回答「谁指向谁」时，避免关系图被挤在底栏",
    enableWhen: ["存在显式发起→目标关系", "意图任务以关系核查为主"],
    disableWhen: ["无关系记录、仅有坐标"],
  },
  {
    id: "assessment_board",
    familyId: "catalog",
    familyLabel: "文献入库（未接线）",
    variantLabel: "评估",
    labelZh: "评估矩阵台",
    shortLabel: "评估",
    hint: "主区威胁矩阵/排序，地图缩为核对窗",
    status: "catalog",
    taskFit: ["threat"],
    preferredChartTopics: ["rank", "urgent-near", "evidence", "force-balance"],
    literatureNote: "IPB / assessment dashboard：步骤化评估面板",
    why: "威胁筛排与分档为主，空间只作 Verify",
    enableWhen: ["威胁优先级 / 分档为当前决策目标"],
    disableWhen: ["当前目标是意图指向而非威胁筛排"],
  },
  {
    id: "matrix_rail",
    familyId: "catalog",
    familyLabel: "文献入库（未接线）",
    variantLabel: "侧轨",
    labelZh: "矩阵侧轨",
    shortLabel: "侧轨",
    hint: "地图主画布，右侧固定威胁×距离或目标×等级矩阵",
    status: "catalog",
    taskFit: ["threat"],
    preferredChartTopics: [
      "urgent-near",
      "rank",
      "island-range",
      "action-matrix",
    ],
    literatureNote: "主地理图 + 持久评估轨（status / matrix rail）",
    why: "浏览地图时仍保持「谁急且近」可见，减少模式来回切",
    enableWhen: ["浏览地图时需常驻「谁急且近」"],
    disableWhen: ["侧轨与底栏图卡内容重复"],
  },
];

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

  return {
    id: variant.id,
    familyId: family.id,
    familyLabel: family.labelZh,
    variantLabel: variant.label,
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

/** 全库：先按顶栏七族收集 live，再附文献入库 */
export const LAYOUT_LIBRARY: LayoutLibraryEntry[] = [
  ...buildLiveLibrary(),
  ...CATALOG_ONLY,
];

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

/** 按现行顶栏族分类收集（末尾附文献入库） */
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

  const catalogEntries = entries.filter((e) => e.status === "catalog");
  if (catalogEntries.length) {
    groups.push({
      familyId: "catalog",
      shortLabel: "文献",
      labelZh: "文献入库（未接线）",
      hint: "已枚举意图，顶栏尚未可切换；预览用系统壳视觉语言",
      status: "catalog",
      entries: catalogEntries,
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

export function groupLayoutLibraryTree(
  entries: LayoutLibraryEntry[] = LAYOUT_LIBRARY,
): LayoutLibraryTreeFamily[] {
  return groupLayoutLibraryByFamily(entries).map((g) => {
    if (g.familyId === "ab_compare") {
      const branches: LayoutLibraryTreeBranch[] = AB_SHELL_OPTIONS.map(
        (opt) => ({
          id: `ab-${opt.kind}`,
          label: opt.label,
          hint: `A/B 内壳 · ${opt.label}`,
          entries: branchEntriesForAb(g.entries, opt.kind),
        }),
      ).filter((b) => b.entries.length > 0);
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
