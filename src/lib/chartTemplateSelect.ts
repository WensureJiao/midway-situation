/**
 * 约束下的模板选图：不是单纯相似度排序。
 * 1) 数据可用性 2) 任务适配度 3) 组合互补 4) 布局兼容
 */
import type { ChartLibraryEntry } from "./chartLibrary";
import {
  libraryEntryDataGate,
  explicitAimLinks,
  timedSituationEvents,
} from "./chartLibrary";
import type { ChartTemplateProfile, ChartSubTask } from "./chartTemplateProfile";
import { CHART_SUBTASK_LABEL } from "./chartTemplateProfile";
import type { LayoutTemplateId } from "./layoutTemplates";
import type { SituationViewSpec, SlicePack, TaskFocus } from "./types";

export type ChartSelectContext = {
  taskFocus: TaskFocus | "force";
  /** 当前认知/作业子任务；空则只按主任务打分 */
  subTasks?: ChartSubTask[];
  pack: SlicePack;
  spec: SituationViewSpec;
  layoutId?: LayoutTemplateId;
  /** 地图或其它面板已占用的分析维度（topic / analysisDimension） */
  occupiedDimensions?: string[];
  /** 需要选出的数量上限 */
  limit?: number;
};

export type ChartSelectReject = {
  id: string;
  step: 1 | 2 | 3 | 4;
  reason: string;
};

export type ChartSelectScore = {
  entry: ChartLibraryEntry;
  taskScore: number;
  reasons: string[];
};

export type ChartSelectResult = {
  selected: ChartLibraryEntry[];
  ranked: ChartSelectScore[];
  rejected: ChartSelectReject[];
  /** 四步摘要，便于调试 / 对老师讲解 */
  trace: string[];
};

function profileOf(e: ChartLibraryEntry): ChartTemplateProfile | undefined {
  return e.profile;
}

/** Step 1：数据可用性 + 禁用条件硬过滤 */
export function filterByDataAvailability(
  entries: ChartLibraryEntry[],
  pack: SlicePack,
  spec: SituationViewSpec,
): { pass: ChartLibraryEntry[]; rejected: ChartSelectReject[] } {
  const pass: ChartLibraryEntry[] = [];
  const rejected: ChartSelectReject[] = [];

  for (const e of entries) {
    const gate = libraryEntryDataGate(e.id, pack, spec);
    const ready = e.dataReady ?? gate?.ready ?? true;
    if (ready === false) {
      rejected.push({
        id: e.id,
        step: 1,
        reason: e.dataGateReason ?? gate?.reason ?? "数据可用性未通过",
      });
      continue;
    }

    // 额外字段级检查（与规范 requiredFields 对齐）
    const p = profileOf(e);
    if (p?.requiredFields.some((f) => f.includes("events.at"))) {
      if (timedSituationEvents(pack).length < 2) {
        rejected.push({
          id: e.id,
          step: 1,
          reason: "缺少可解析事件时间戳（events.at）",
        });
        continue;
      }
    }
    if (p?.requiredFields.some((f) => f.includes("发起→目标"))) {
      if (explicitAimLinks(spec).length < 1) {
        rejected.push({
          id: e.id,
          step: 1,
          reason: "缺少显式发起→目标关系；仅有坐标不启用",
        });
        continue;
      }
    }

    // 自然语言禁用条件的关键词硬规则（保守）
    const disableHit = p?.disableWhen.find((line) => {
      if (/无可靠事件时间戳|缺少事件/.test(line)) {
        return timedSituationEvents(pack).length < 2;
      }
      if (/无显式|不可由空间|没有关系记录/.test(line)) {
        return explicitAimLinks(spec).length < 1 && /matrix|aim|关系/.test(e.id + e.topic);
      }
      return false;
    });
    if (disableHit) {
      rejected.push({ id: e.id, step: 1, reason: `命中禁用条件：${disableHit}` });
      continue;
    }

    pass.push(e);
  }
  return { pass, rejected };
}

/** Step 2：任务 / 子任务适配度 */
export function scoreByTaskFit(
  entries: ChartLibraryEntry[],
  ctx: Pick<ChartSelectContext, "taskFocus" | "subTasks">,
): ChartSelectScore[] {
  const wantSubs = new Set(ctx.subTasks ?? []);
  return entries
    .map((entry) => {
      const reasons: string[] = [];
      let score = 0;
      const taskHit = entry.tasks.includes(ctx.taskFocus);
      if (taskHit) {
        score += 0.55;
        reasons.push(`主任务命中 ${ctx.taskFocus}`);
      } else {
        score += 0.08;
        reasons.push(`主任务未直接命中 ${ctx.taskFocus}`);
      }

      const p = profileOf(entry);
      if (p && wantSubs.size) {
        const overlap = p.subTasks.filter((s) => wantSubs.has(s));
        const ratio = overlap.length / wantSubs.size;
        score += 0.35 * ratio;
        if (overlap.length) {
          reasons.push(
            `子任务重叠 ${overlap.map((s) => CHART_SUBTASK_LABEL[s]).join("、")}`,
          );
        } else {
          reasons.push("无子任务重叠");
        }
      } else if (p?.subTasks.length) {
        score += 0.12;
        reasons.push(
          `默认子任务 ${p.subTasks
            .slice(0, 2)
            .map((s) => CHART_SUBTASK_LABEL[s])
            .join("、")}`,
        );
      }

      // 启用条件提示加分（轻量）
      if (p?.enableWhen.length) score += 0.05;

      return { entry, taskScore: Math.min(1, score), reasons };
    })
    .sort((a, b) => b.taskScore - a.taskScore);
}

/** Step 3：组合互补 — 同 analysisDimension / topic 去重，避开地图已占维度 */
export function filterByComplementarity(
  ranked: ChartSelectScore[],
  occupiedDimensions: string[] = [],
): { keep: ChartSelectScore[]; rejected: ChartSelectReject[] } {
  const seen = new Set(occupiedDimensions);
  const keep: ChartSelectScore[] = [];
  const rejected: ChartSelectReject[] = [];

  for (const row of ranked) {
    const dim =
      profileOf(row.entry)?.analysisDimension ||
      row.entry.topic ||
      row.entry.family;
    // 任务分过低的先丢掉，避免「都适配但信息重复」堆叠
    if (row.taskScore < 0.25) {
      rejected.push({
        id: row.entry.id,
        step: 3,
        reason: `任务适配过低 (${row.taskScore.toFixed(2)})`,
      });
      continue;
    }
    if (seen.has(dim)) {
      rejected.push({
        id: row.entry.id,
        step: 3,
        reason: `分析维度「${dim}」已有图/地图占用，避免重复表达`,
      });
      continue;
    }
    // 同 family 多图种只留适配最高的一张
    if (seen.has(`family:${row.entry.family}`)) {
      rejected.push({
        id: row.entry.id,
        step: 3,
        reason: `同问句 family=${row.entry.family} 已选更优图种`,
      });
      continue;
    }
    seen.add(dim);
    seen.add(`family:${row.entry.family}`);
    keep.push(row);
  }
  return { keep, rejected };
}

/** Step 4：布局兼容 */
export function filterByLayoutFit(
  ranked: ChartSelectScore[],
  layoutId?: LayoutTemplateId,
): { keep: ChartSelectScore[]; rejected: ChartSelectReject[] } {
  if (!layoutId) return { keep: ranked, rejected: [] };
  const keep: ChartSelectScore[] = [];
  const rejected: ChartSelectReject[] = [];
  for (const row of ranked) {
    const fit = profileOf(row.entry)?.layoutFit;
    if (fit?.avoidLayouts?.includes(layoutId)) {
      rejected.push({
        id: row.entry.id,
        step: 4,
        reason: `与布局 ${layoutId} 不兼容`,
      });
      continue;
    }
    if (
      fit?.preferLayouts?.length &&
      !fit.preferLayouts.includes(layoutId) &&
      row.taskScore < 0.7
    ) {
      // 非偏好布局且适配一般 → 降权而非硬删：放到 rejected 说明，但仍可 keep 若名额不足
      // 这里采取软惩罚：继续 keep，但记录在 reasons
      row.reasons.push(`布局 ${layoutId} 非偏好（仍保留）`);
    }
    keep.push(row);
  }
  return { keep, rejected };
}

/**
 * 四步选图主入口。
 * 返回最终 selected，以及完整 rejected/trace，便于对照「为何没用关系矩阵」。
 */
export function selectChartTemplates(
  entries: ChartLibraryEntry[],
  ctx: ChartSelectContext,
): ChartSelectResult {
  const limit = ctx.limit ?? 5;
  const trace: string[] = [];
  const rejected: ChartSelectReject[] = [];

  const step1 = filterByDataAvailability(entries, ctx.pack, ctx.spec);
  rejected.push(...step1.rejected);
  trace.push(
    `1.数据可用性：${entries.length} → ${step1.pass.length}（排除 ${step1.rejected.length}）`,
  );

  const ranked = scoreByTaskFit(step1.pass, ctx);
  trace.push(
    `2.任务适配：Top ${Math.min(3, ranked.length)} = ${ranked
      .slice(0, 3)
      .map((r) => `${r.entry.shortLabel}(${r.taskScore.toFixed(2)})`)
      .join(" · ") || "无"}`,
  );

  // 适配过低的在 step2 也可记入 rejected（未进互补）
  for (const r of ranked) {
    if (r.taskScore < 0.2) {
      rejected.push({
        id: r.entry.id,
        step: 2,
        reason: `任务适配不足 ${r.taskScore.toFixed(2)}`,
      });
    }
  }
  const rankedOk = ranked.filter((r) => r.taskScore >= 0.2);

  const step3 = filterByComplementarity(rankedOk, ctx.occupiedDimensions);
  rejected.push(...step3.rejected);
  trace.push(
    `3.组合互补：${rankedOk.length} → ${step3.keep.length}（去重维度/同问句）`,
  );

  const step4 = filterByLayoutFit(step3.keep, ctx.layoutId);
  rejected.push(...step4.rejected);
  trace.push(
    `4.布局兼容：${step3.keep.length} → ${step4.keep.length}${
      ctx.layoutId ? ` @${ctx.layoutId}` : "（未指定布局）"
    }`,
  );

  const selected = step4.keep.slice(0, limit).map((r) => r.entry);
  trace.push(
    `结果：${selected.map((e) => e.id).join(", ") || "（空）"}`,
  );

  return { selected, ranked: step4.keep, rejected, trace };
}
