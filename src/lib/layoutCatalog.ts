/**
 * 布局模板库（枚举册）。
 * - live：已接到 SpatialStudyPanel 真实壳（可在库页看系统缩略）
 * - catalog：文献适配入库，尚未接线，无系统界面预览
 */
import {
  LAYOUT_TEMPLATES,
  SWITCHABLE_LAYOUTS,
  type LayoutTemplate,
  type LayoutTemplateId,
} from "./layoutTemplates";
import type { TaskFocus } from "./types";

export type LayoutLibraryStatus = "live" | "catalog";

export type LayoutLibraryEntry = {
  id: string;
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

export const LAYOUT_LIBRARY: LayoutLibraryEntry[] = [
  {
    id: "map_dominant",
    labelZh: "信息总览",
    shortLabel: "总览",
    hint: LAYOUT_TEMPLATES.map_dominant.hint,
    status: "live",
    templateId: "map_dominant",
    taskFit: ["both"],
    preferredChartTopics: ["rank", "bearing", "unit-xy", "evidence"],
    literatureNote: "COP 常驻：地图中心 + 侧栏研判 + 底栏证据并读",
    why: "空间与证据都需要时的默认阅读壳，适合威胁/意图对照开场",
    enableWhen: ["需要同时看地图几何与证据卡", "开场建立共同态势图景"],
    disableWhen: ["只需全屏定位、证据可后置", "证据卡数量极少且会空底栏"],
  },
  {
    id: "space_first",
    labelZh: "空间优先",
    shortLabel: "空间",
    hint: LAYOUT_TEMPLATES.space_first.hint,
    status: "live",
    templateId: "space_first",
    taskFit: ["intent", "threat"],
    preferredChartTopics: ["unit-xy", "bearing", "aim", "zone-xy"],
    literatureNote: "地理主视图 + 按需细节抽屉（declutter / focus+context）",
    why: "定位、指向、活动区几何为主时，避免图卡抢主画布",
    enableWhen: ["任务以空间定位 / 指向为主", "需要 focus+context 而非铺满图卡"],
    disableWhen: ["必须以多图并读做威胁筛排"],
  },
  {
    id: "chart_dominant",
    labelZh: "证据优先",
    shortLabel: "证据",
    hint: LAYOUT_TEMPLATES.chart_dominant.hint,
    status: "live",
    templateId: "chart_dominant",
    taskFit: ["threat", "intent"],
    preferredChartTopics: ["rank", "evidence", "urgent-near", "air"],
    literatureNote: "评估/证据主面板，地图作侧栏核对（dashboard drill-down）",
    why: "比较优先级、核验证据时，图卡组合优先于地理浏览",
    enableWhen: ["威胁筛排 / 意图证据核对为主", "同一决策目标的图需共置"],
    disableWhen: ["必须以全屏地图做几何操作", "图卡与地图信息完全重复"],
  },
  {
    id: "map_balanced",
    labelZh: "地图与分析并重",
    shortLabel: "并重",
    hint: LAYOUT_TEMPLATES.map_balanced.hint,
    status: "live",
    templateId: "map_balanced",
    taskFit: ["both"],
    preferredChartTopics: ["aim", "pair-range", "rank"],
    literatureNote: "双栏：地理与逻辑视图并列（linked geospatial + logical view）",
    why: "需要同时盯地图几何与右侧结论条时使用",
    enableWhen: ["地理与逻辑视图需并列", "图卡宜贴在分析栏下而非抢底栏"],
    disableWhen: ["右栏过窄放不下分析+图卡", "无叙事结论可填底栏"],
  },
  {
    id: "chart_matrix",
    labelZh: "图表矩阵",
    shortLabel: "矩阵",
    hint: LAYOUT_TEMPLATES.chart_matrix.hint,
    status: "live",
    templateId: "chart_matrix",
    taskFit: ["both"],
    preferredChartTopics: ["rank", "unit-xy", "bearing", "urgent-near", "pair-range"],
    literatureNote:
      "地图+优先级主壳；选中后完整图卡叠在地图底边，定位视口抬升避开主元素",
    why: "空间与排序常驻，图卡叠图但不挡舰标/轴/岛",
    enableWhen: ["以地图定位+优先级为主", "选中目标后需要完整可读图卡"],
    disableWhen: ["需要底栏常驻多图并读", "无选中目标时也要铺满图卡"],
  },
  {
    id: "brief_strip",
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
    labelZh: "地图×时间轴",
    shortLabel: "时序",
    hint: "Where + When + What：空间、时间、属性三分联动",
    status: "catalog",
    taskFit: ["intent", "both"],
    preferredChartTopics: ["action-timeline", "air", "island-range", "bearing-alt-heat"],
    literatureNote: "C2 四维显示：geospatial + temporal horizons",
    why: "跨切片看阶段迁移、在空与距岛变化时使用",
    enableWhen: ["有可靠时间/阶段序列", "需要空间—时间—属性对照"],
    disableWhen: ["无事件时间戳却硬上时间轴"],
  },
  {
    id: "relation_split",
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
    labelZh: "评估矩阵台",
    shortLabel: "矩阵",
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
    labelZh: "矩阵侧轨",
    shortLabel: "侧轨",
    hint: "地图主画布，右侧固定威胁×距离或目标×等级矩阵",
    status: "catalog",
    taskFit: ["threat"],
    preferredChartTopics: ["urgent-near", "rank", "island-range", "action-matrix"],
    literatureNote: "主地理图 + 持久评估轨（status / matrix rail）",
    why: "浏览地图时仍保持「谁急且近」可见，减少模式来回切",
    enableWhen: ["浏览地图时需常驻「谁急且近」"],
    disableWhen: ["侧轨与底栏图卡内容重复"],
  },
  {
    id: "ab_compare",
    labelZh: "分组对照",
    shortLabel: "A/B",
    hint: LAYOUT_TEMPLATES.ab_compare.hint,
    status: "live",
    templateId: "ab_compare",
    taskFit: ["both"],
    preferredChartTopics: ["rank", "aim", "unit-xy", "evidence", "heading"],
    literatureNote:
      "分组对照型：对称布局 + 色系区分两组；本系统对应无范式(A) vs VMMP(B)",
    why: "VMMP 对比页的主阅读壳：同一切片、同一任务下并排看 A/B 差异",
    enableWhen: [
      "需要 A/B 组对照（如无范式 vs 有范式）",
      "两侧有可对齐的问句卡 / 地图 / 结论",
    ],
    disableWhen: [
      "只看单侧态势、无需对照",
      "两侧任务或切片不一致导致无法对齐比较",
    ],
  },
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
