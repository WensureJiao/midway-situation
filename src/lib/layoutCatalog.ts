/**
 * 布局模板库（枚举册）。
 * - live：当前界面可切换 / 已实现 chrome
 * - catalog：文献适配入库，供后续匹配选优；尚未全部接到顶栏切换
 *
 * 文献线索（个性化适配到本系统，非原样照搬）：
 * - C2 / COP：地图 + 时间 / 评估并列（→ map_timeline、assessment_board）
 * - Knowledge dashboard：摘要条 + 主图 + 下钻证据（→ brief_strip）
 * - 多视图联动：地理 ↔ 关系 ↔ 矩阵（→ relation_split、matrix_rail）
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
  /** 对应已实现模板 id；catalog 可暂空 */
  templateId?: LayoutTemplateId;
  taskFit: Array<TaskFocus | "both">;
  preferredChartTopics: string[];
  literatureNote: string;
  why: string;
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
  },
  {
    id: "map_timeline",
    labelZh: "地图×时间轴",
    shortLabel: "时序",
    hint: "左/下时间轴对照切片节拍，右/上为态势地图",
    status: "catalog",
    taskFit: ["intent", "both"],
    preferredChartTopics: ["phase", "air", "island-range"],
    literatureNote: "C2 四维显示：geospatial + temporal horizons",
    why: "跨 T1→T193 看阶段迁移、在空与距岛变化时使用",
  },
  {
    id: "relation_split",
    labelZh: "地图×关系流向",
    shortLabel: "关系",
    hint: "左地图作战轴，右栏桑基/对准关系独占",
    status: "catalog",
    taskFit: ["intent"],
    preferredChartTopics: ["aim", "pair-range", "heading"],
    literatureNote: "地理视图与关系/逻辑视图分屏联动",
    why: "意图任务要回答「谁指向谁」时，避免关系图被挤在底栏",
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
  },
  {
    id: "matrix_rail",
    labelZh: "矩阵侧轨",
    shortLabel: "侧轨",
    hint: "地图主画布，右侧固定威胁×距离或目标×等级矩阵",
    status: "catalog",
    taskFit: ["threat"],
    preferredChartTopics: ["urgent-near", "rank", "island-range"],
    literatureNote: "主地理图 + 持久评估轨（status / matrix rail）",
    why: "浏览地图时仍保持「谁急且近」可见，减少模式来回切",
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
