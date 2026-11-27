/**
 * 图表模板统一描述规范：供 LLM / 规则选图，而非仅列表枚举。
 * 每个模板至少具备：任务、子任务、字段要求、拓扑、编码、交互、适用/禁用条件。
 */
import type { ChartType, TaskFocus } from "./types";
import type { LayoutTemplateId } from "./layoutTemplates";
import type { VisualTopology } from "./vmmpChartSelect";

/** 适用子任务（认知/作业切片） */
export type ChartSubTask =
  | "priority"
  | "direction"
  | "relation-check"
  | "threat-evolve"
  | "force-structure"
  | "spatial-distrib"
  | "alignment"
  | "evidence"
  | "inventory"
  | "motion";

export const CHART_SUBTASK_LABEL: Record<ChartSubTask, string> = {
  priority: "优先级判断",
  direction: "方向识别",
  "relation-check": "关系核查",
  "threat-evolve": "威胁演化",
  "force-structure": "兵力结构",
  "spatial-distrib": "空间分布",
  alignment: "对准判断",
  evidence: "证据核对",
  inventory: "库存/就绪",
  motion: "机动状态",
};

/** 数据拓扑（与可视化能力图对齐的抽象） */
export type DataTopologyKind =
  | "ordering"
  | "bearing"
  | "grouping"
  | "relation"
  | "temporal"
  | "hierarchy"
  | "position"
  | "proximity"
  | "alignment"
  | "continuity";

export const DATA_TOPOLOGY_LABEL: Record<DataTopologyKind, string> = {
  ordering: "排序",
  bearing: "方位",
  grouping: "分组",
  relation: "关系",
  temporal: "时间",
  hierarchy: "层次",
  position: "位置",
  proximity: "远近",
  alignment: "对准",
  continuity: "连续过程",
};

/** 视觉编码通道 */
export type VisualEncodingKind =
  | "position"
  | "length"
  | "color"
  | "angle"
  | "area"
  | "shape"
  | "connection"
  | "opacity";

export const VISUAL_ENCODING_LABEL: Record<VisualEncodingKind, string> = {
  position: "位置",
  length: "长度",
  color: "颜色",
  angle: "角度",
  area: "面积",
  shape: "形状",
  connection: "连线",
  opacity: "透明度",
};

/** 交互方式 */
export type InteractionKind =
  | "click-highlight"
  | "hover-detail"
  | "filter"
  | "brush-link";

export const INTERACTION_LABEL: Record<InteractionKind, string> = {
  "click-highlight": "点击高亮",
  "hover-detail": "悬停详情",
  filter: "筛选",
  "brush-link": "刷选联动",
};

/**
 * 模板描述规范主体。
 * 适用/禁用条件用可执行规则键 + 自然语言说明双轨，便于规则过滤与 LLM 阅读。
 */
export type ChartTemplateProfile = {
  /** 适用子任务 */
  subTasks: ChartSubTask[];
  /** 必须具备的逻辑字段（如 events.at、axes.label→、altitude_m） */
  requiredFields: string[];
  /** 数据拓扑 */
  dataTopology: DataTopologyKind[];
  /** 视觉编码 */
  visualEncoding: VisualEncodingKind[];
  /** 交互方式 */
  interactions: InteractionKind[];
  /** 适用条件（自然语言） */
  enableWhen: string[];
  /** 禁用条件（自然语言） */
  disableWhen: string[];
  /**
   * 分析维度标签：组合互补时同一维度通常只留一张，
   * 避免与地图或其它已选图重复表达。
   */
  analysisDimension: string;
  /** 布局兼容提示 */
  layoutFit: {
    preferLayouts?: LayoutTemplateId[];
    avoidLayouts?: LayoutTemplateId[];
    /** 建议最小槽位高度 px */
    minSlotPx?: number;
    aspect?: "wide" | "square" | "tall";
  };
  /**
   * 比较编码：superpose = 敌我同坐标叠加（双色）；
   * juxtapose = 分面/并排。不可比时勿标 superpose。
   */
  compareMode?: "superpose" | "juxtapose";
};

export function topologyFromVmmp(
  t: VisualTopology,
): DataTopologyKind {
  switch (t) {
    case "Position":
      return "position";
    case "Continuity":
      return "continuity";
    case "Connection":
      return "relation";
    case "Proximity":
      return "proximity";
    case "Alignment":
      return "alignment";
    case "Hierarchy":
      return "hierarchy";
    case "Salience":
    case "Ordering":
      return "ordering";
    case "Grouping":
      return "grouping";
    case "Consistency":
      return "alignment";
    case "Uncertainty":
      return "position";
    default:
      return "position";
  }
}

export function encodingsForType(type: ChartType): VisualEncodingKind[] {
  switch (type) {
    case "bar":
    case "grouped_bar":
    case "hbar":
      return ["length", "color"];
    case "line":
    case "multi_line":
    case "area":
      return ["position", "length", "color"];
    case "pie":
      return ["angle", "area", "color"];
    case "scatter":
      return ["position", "color"];
    case "radar":
      return ["angle", "length", "color"];
    case "heatmap":
      return ["position", "color", "opacity"];
    case "sankey":
      return ["connection", "length", "color"];
    case "schematic":
      return ["position", "shape"];
    case "timeline":
      return ["position", "shape", "connection"];
    default:
      return ["position"];
  }
}

export function defaultInteractions(type: ChartType): InteractionKind[] {
  if (type === "sankey" || type === "schematic") {
    return ["hover-detail", "click-highlight", "brush-link"];
  }
  if (type === "heatmap" || type === "timeline") {
    return ["hover-detail", "click-highlight"];
  }
  return ["hover-detail", "click-highlight", "filter"];
}

/** 由图种/拓扑/任务推出可编辑的默认规范；具体模板应覆盖关键字段 */
export function buildDefaultProfile(input: {
  type: ChartType;
  tasks: Array<TaskFocus | "force">;
  topic: string;
  primaryTopology?: VisualTopology;
  topologies?: VisualTopology[];
  question?: string;
  encodingNote?: string;
}): ChartTemplateProfile {
  const tops = (input.topologies?.length
    ? input.topologies
    : input.primaryTopology
      ? [input.primaryTopology]
      : []) as VisualTopology[];
  const dataTopology = tops.length
    ? [...new Set(tops.map(topologyFromVmmp))]
    : encodingsForType(input.type).includes("angle")
      ? (["bearing"] as DataTopologyKind[])
      : (["grouping"] as DataTopologyKind[]);

  const superpose = inferSuperpose(input.topic, input.type);
  return {
    subTasks: inferSubTasks(input.tasks, input.topic),
    requiredFields: inferRequiredFields(input.topic, input.type),
    dataTopology,
    visualEncoding: encodingsForType(input.type),
    interactions: [
      ...defaultInteractions(input.type),
      "brush-link",
    ].filter((v, i, a) => a.indexOf(v) === i) as InteractionKind[],
    enableWhen: [
      `任务属于 ${input.tasks.join("/")}`,
      input.encodingNote || "字段满足 requiredFields",
      ...(superpose
        ? ["敌我同指标、同坐标尺度、同统计口径，可用双色叠加比较"]
        : []),
    ],
    disableWhen: [
      "必要数据字段缺失",
      "与地图或其它已选图分析维度完全重复",
      ...(superpose
        ? []
        : [
            "不同指标或不同尺度时禁止强制叠加到同一坐标系（改用并排/分面）",
          ]),
      "意图轴与威胁排序等不可比维度禁止同坐标叠加",
    ],
    analysisDimension: input.topic,
    layoutFit: {
      aspect:
        input.type === "timeline" || input.type === "sankey"
          ? "wide"
          : input.type === "radar"
            ? "square"
            : input.type === "hbar"
              ? "tall"
              : "wide",
      minSlotPx: input.type === "timeline" ? 120 : 140,
      preferLayouts:
        input.type === "timeline"
          ? ["chart_dominant", "map_dominant", "chart_matrix"]
          : ["chart_matrix", "map_dominant"],
    },
    compareMode: superpose ? "superpose" : "juxtapose",
  };
}

/** 敌我同轴双色图 → 叠加比较；关系/排序类默认并置 */
function inferSuperpose(topic: string, type: ChartType): boolean {
  if (type === "sankey" || type === "timeline" || type === "heatmap") {
    return false;
  }
  if (/rank|evidence|aim|matrix|timeline|triad/i.test(topic)) {
    return false;
  }
  return /unit-xy|landing|bearing|island-range|heading|force|air|zone|alt|pair-range|motion|ready|inventory/i.test(
    topic,
  );
}

function inferSubTasks(
  tasks: Array<TaskFocus | "force">,
  topic: string,
): ChartSubTask[] {
  const out = new Set<ChartSubTask>();
  if (tasks.includes("threat")) {
    out.add("priority");
    out.add("threat-evolve");
  }
  if (tasks.includes("intent")) {
    out.add("direction");
    out.add("relation-check");
    out.add("alignment");
  }
  if (tasks.includes("force")) out.add("force-structure");
  if (/landing|unit-xy|zone|bearing|alt|spatial/i.test(topic)) {
    out.add("spatial-distrib");
  }
  if (/aim|matrix|link|axis/i.test(topic)) out.add("relation-check");
  if (/heading|align/i.test(topic)) out.add("alignment");
  if (/evidence|rank/i.test(topic)) out.add("evidence");
  if (/ready|inventory|embark|carrier/i.test(topic)) out.add("inventory");
  if (/motion|timeline|phase/i.test(topic)) out.add("motion");
  if (/timeline/i.test(topic)) out.add("threat-evolve");
  return [...out];
}

function inferRequiredFields(topic: string, type: ChartType): string[] {
  if (topic.includes("timeline") || type === "timeline") {
    return ["events.label", "events.at"];
  }
  if (topic.includes("matrix") || topic.includes("aim")) {
    return ["map.axes.label(发起→目标)"];
  }
  if (topic.includes("bearing-alt") || topic.includes("alt")) {
    return ["units.latitude", "units.longitude", "units.altitude_m"];
  }
  if (topic.includes("heading")) {
    return ["units.heading_deg", "map.axes"];
  }
  if (topic.includes("unit-xy") || topic.includes("landing")) {
    return ["units.latitude", "units.longitude"];
  }
  return ["sides.summary 或 units"];
}

/** 合并：显式 profile 覆盖默认 */
export function mergeProfile(
  base: ChartTemplateProfile,
  override?: Partial<ChartTemplateProfile>,
): ChartTemplateProfile {
  if (!override) return base;
  return {
    subTasks: override.subTasks ?? base.subTasks,
    requiredFields: override.requiredFields ?? base.requiredFields,
    dataTopology: override.dataTopology ?? base.dataTopology,
    visualEncoding: override.visualEncoding ?? base.visualEncoding,
    interactions: override.interactions ?? base.interactions,
    enableWhen: override.enableWhen ?? base.enableWhen,
    disableWhen: override.disableWhen ?? base.disableWhen,
    analysisDimension: override.analysisDimension ?? base.analysisDimension,
    layoutFit: { ...base.layoutFit, ...override.layoutFit },
    compareMode: override.compareMode ?? base.compareMode,
  };
}
