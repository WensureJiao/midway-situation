"use client";

import {
  LAYOUT_TEMPLATES,
  type LayoutTemplateId,
  type FutureLayoutId,
} from "@/lib/layoutTemplates";
import { isLayoutTemplateId } from "@/lib/layoutTemplates";

export type LayoutPreviewId = LayoutTemplateId | FutureLayoutId | string;

/**
 * 系统壳风格缩略预览。
 * - 已上线 id：与 SpatialStudyPanel 分区一致
 * - 未接线 id：按入库意图用同一视觉语言预览（尚未顶栏可切）
 */
export function SystemLayoutPreview({
  layoutId,
  compact,
  analysisOpen = true,
  evidenceOpen = true,
  mapDrawerOpen = true,
}: {
  layoutId: LayoutPreviewId;
  compact?: boolean;
  analysisOpen?: boolean;
  evidenceOpen?: boolean;
  mapDrawerOpen?: boolean;
}) {
  const h = compact ? "h-28" : "h-[min(320px,48vh)]";
  const shell =
    "relative overflow-hidden rounded-md ring-1 ring-[var(--line)] " + h;

  const mapFill = (
    <div className="map-shell relative h-full min-h-0 overflow-hidden bg-[#1a2420]">
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px)",
          backgroundSize: "12px 12px",
        }}
      />
      <span className="absolute left-1.5 top-1.5 rounded bg-black/35 px-1 py-px text-[8px] text-white/80">
        战场态势图
      </span>
      <span className="absolute bottom-2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-[#c45c4a] ring-1 ring-white/40" />
      <span className="absolute bottom-4 left-[38%] h-1.5 w-1.5 rounded-full bg-[#3b82a8] ring-1 ring-white/40" />
    </div>
  );

  const rail = (
    <aside className="flex min-h-0 flex-col divide-y divide-[var(--line)] bg-[var(--panel-2)]/50">
      <div className="space-y-0.5 p-1">
        <div className="text-[8px] font-semibold uppercase tracking-wide text-[var(--muted)]">
          CORE
        </div>
        <div className="h-4 rounded bg-[var(--accent)]/80" />
      </div>
      <div className="space-y-0.5 p-1">
        <div className="text-[8px] font-semibold uppercase tracking-wide text-[var(--muted)]">
          PRIORITY
        </div>
        <div className="h-2 rounded bg-[var(--panel-3)]" />
        <div className="h-2 rounded bg-[var(--panel-3)]" />
        <div className="h-2 w-2/3 rounded bg-[var(--panel-3)]" />
      </div>
    </aside>
  );

  const chartStrip = (n = 3) => (
    <div className="flex min-h-0 gap-1 overflow-hidden bg-[var(--panel)] px-1 py-0.5">
      {Array.from({ length: n }, (_, i) => (
        <div
          key={i}
          className="flex min-w-0 flex-1 flex-col rounded bg-[var(--panel-2)] p-0.5 ring-1 ring-[var(--line)]"
        >
          <div className="truncate text-[8px] text-[var(--muted)]">问句卡</div>
          <div className="mt-0.5 min-h-0 flex-1 rounded-sm bg-[var(--panel-3)]" />
        </div>
      ))}
    </div>
  );

  const titleBar = (label: string, tag?: string) => (
    <div className="flex shrink-0 items-center gap-1 border-b border-[var(--line)] bg-[var(--panel)] px-1.5 py-0.5">
      <span className="truncate text-[9px] font-semibold text-[var(--ink)]">
        {label}
      </span>
      {tag ? (
        <span className="rounded bg-[var(--panel-3)] px-1 py-px text-[8px] text-[var(--muted)]">
          {tag}
        </span>
      ) : null}
    </div>
  );

  // —— A/B 分组对照（工作台双栏）
  if (layoutId === "ab_compare") {
    const side = (tag: "A" | "B", tone: string, accent: string) => (
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded bg-[var(--panel)] ring-1 ring-[var(--line)]">
        <div
          className="flex shrink-0 items-center justify-between px-1 py-0.5 text-[8px] font-semibold text-white"
          style={{ background: accent }}
        >
          <span>
            {tag} · {tag === "A" ? "无范式" : "VMMP"}
          </span>
          <span className="rounded bg-white/20 px-1 py-px text-[7px]">
            {tag === "A" ? "对照" : "范式"}
          </span>
        </div>
        <div className="grid min-h-0 flex-1 grid-rows-[1fr_auto] overflow-hidden">
          <div className="min-h-0 border-b border-[var(--line)]">{mapFill}</div>
          <div className="shrink-0 space-y-0.5 p-0.5" style={{ background: tone }}>
            <div className="flex gap-0.5">
              <div className="flex-1 rounded bg-[var(--panel)] px-0.5 py-0.5 text-center ring-1 ring-[var(--line)]">
                <div className="text-[8px] font-semibold text-[var(--ink)]">
                  {tag === "A" ? "3" : "5"}
                </div>
                <div className="text-[6px] text-[var(--muted)]">问句卡</div>
              </div>
              <div className="flex-1 rounded bg-[var(--panel)] px-0.5 py-0.5 text-center ring-1 ring-[var(--line)]">
                <div className="text-[8px] font-semibold text-[var(--ink)]">
                  {tag === "A" ? "总览" : "证据"}
                </div>
                <div className="text-[6px] text-[var(--muted)]">壳</div>
              </div>
            </div>
            <div className="h-6 overflow-hidden">{chartStrip(2)}</div>
          </div>
        </div>
      </div>
    );
    return (
      <div className={`${shell} flex flex-col bg-[var(--panel-2)]/30 p-0.5`}>
        <div className="mb-0.5 flex shrink-0 items-center justify-between px-1">
          <span className="text-[8px] font-semibold text-[var(--ink)]">
            分组对照 · A/B
          </span>
          <span className="text-[7px] text-[var(--muted)]">同切片 · 同任务</span>
        </div>
        <div className="flex min-h-0 flex-1 gap-0.5">
          {side("A", "rgba(59,130,168,0.12)", "#3b82a8")}
          {side("B", "rgba(196,92,74,0.12)", "#c45c4a")}
        </div>
      </div>
    );
  }

  // —— 未接线：指挥摘要条
  if (layoutId === "brief_strip") {
    return (
      <div className={`${shell} flex flex-col bg-[var(--panel)]`}>
        <div className="shrink-0 border-b border-[var(--line)] bg-[var(--accent)]/15 px-1.5 py-1 text-[8px] text-[var(--ink)]">
          <span className="font-semibold">摘要</span>
          <span className="text-[var(--muted)]">
            {" "}
            · 当前阶段关键威胁已集中于近岛高威胁目标
          </span>
        </div>
        <div className="min-h-0 flex-1">{mapFill}</div>
        <div className={`shrink-0 overflow-hidden ${compact ? "h-9" : "h-14"}`}>
          {chartStrip(2)}
        </div>
      </div>
    );
  }

  // —— 未接线：地图×时间轴（Where / What / When）
  if (layoutId === "map_timeline") {
    return (
      <div className={`${shell} flex flex-col bg-[var(--panel)]`}>
        {titleBar("地图×时间轴", "时序")}
        <div className="grid min-h-0 flex-1 grid-cols-2 overflow-hidden border-b border-[var(--line)]">
          <div className="min-h-0 border-r border-[var(--line)]">{mapFill}</div>
          <div className="flex min-h-0 flex-col gap-0.5 bg-[var(--panel-2)]/40 p-1">
            <div className="text-[8px] font-semibold text-[var(--muted)]">
              WHAT · 属性/排序
            </div>
            <div className="flex min-h-0 flex-1 items-end gap-0.5 px-0.5 pb-0.5">
              {[70, 45, 85, 30].map((hBar, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t bg-[var(--accent)]/70"
                  style={{ height: `${hBar}%` }}
                />
              ))}
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1 border-t border-[var(--line)] bg-[var(--panel)] px-1.5 py-1">
          <span className="text-[8px] font-semibold text-[var(--muted)]">
            WHEN
          </span>
          <div className="relative mx-1 h-1.5 flex-1 rounded-full bg-[var(--panel-3)]">
            <div className="absolute inset-y-0 left-0 w-2/5 rounded-full bg-[var(--accent)]/50" />
            {[12, 35, 58, 78].map((left) => (
              <span
                key={left}
                className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#3b82a8] ring-1 ring-[var(--panel)]"
                style={{ left: `${left}%` }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // —— 未接线：地图×关系
  if (layoutId === "relation_split") {
    return (
      <div className={`${shell} flex flex-col bg-[var(--panel)]`}>
        {titleBar("地图×关系流向", "关系")}
        <div className="grid min-h-0 flex-1 grid-cols-2 overflow-hidden">
          <div className="min-h-0 border-r border-[var(--line)]">{mapFill}</div>
          <div className="flex min-h-0 flex-col bg-[var(--panel-2)]/40 p-1">
            <div className="mb-0.5 text-[8px] font-semibold text-[var(--muted)]">
              关系流向 / 矩阵
            </div>
            <div className="relative min-h-0 flex-1 rounded bg-[var(--panel)] ring-1 ring-[var(--line)]">
              <div className="absolute left-2 top-2 space-y-1">
                <div className="h-2 w-10 rounded bg-[#c45c4a]/70" />
                <div className="h-2 w-8 rounded bg-[#c45c4a]/40" />
              </div>
              <div className="absolute right-2 top-3 space-y-1">
                <div className="h-2 w-10 rounded bg-[#3b82a8]/70" />
                <div className="h-2 w-7 rounded bg-[#3b82a8]/40" />
              </div>
              <svg className="absolute inset-0 h-full w-full" aria-hidden>
                <path
                  d="M28 18 C55 18, 55 40, 82 40"
                  fill="none"
                  stroke="rgba(90,90,90,0.55)"
                  strokeWidth="1.2"
                />
                <path
                  d="M28 30 C50 30, 55 52, 82 52"
                  fill="none"
                  stroke="rgba(90,90,90,0.35)"
                  strokeWidth="1"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // —— 未接线：评估矩阵台
  if (layoutId === "assessment_board") {
    return (
      <div className={`${shell} flex flex-col bg-[var(--panel)]`}>
        {titleBar("评估矩阵台", "矩阵")}
        <div className="grid min-h-0 flex-1 grid-cols-[1fr_72px] overflow-hidden border-b border-[var(--line)]">
          <div className="flex min-h-0 flex-col gap-1 p-1">
            <div className="text-[8px] font-semibold text-[var(--muted)]">
              威胁排序
            </div>
            <div className="flex min-h-0 flex-1 items-end gap-0.5">
              {[90, 65, 50, 35, 20].map((hBar, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t bg-[#c45c4a]/75"
                  style={{ height: `${hBar}%` }}
                />
              ))}
            </div>
          </div>
          <div className="min-h-0 border-l border-[var(--line)]">{mapFill}</div>
        </div>
        <div className="shrink-0 border-t border-[var(--line)] px-1.5 py-1 text-[8px] text-[var(--muted)]">
          证据条 · 支撑威胁判定的证据共置
        </div>
      </div>
    );
  }

  // —— 未接线：矩阵侧轨
  if (layoutId === "matrix_rail") {
    return (
      <div className={`${shell} flex flex-col bg-[var(--panel)]`}>
        {titleBar("矩阵侧轨", "侧轨")}
        <div className="grid min-h-0 flex-1 grid-cols-[1fr_78px] overflow-hidden">
          <div className="min-h-0 border-r border-[var(--line)]">{mapFill}</div>
          <aside className="flex min-h-0 flex-col gap-0.5 bg-[var(--panel-2)]/50 p-1">
            <div className="text-[8px] font-semibold text-[var(--muted)]">
              急且近
            </div>
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-3 rounded bg-[var(--panel)] ring-1 ring-[var(--line)]"
              />
            ))}
          </aside>
        </div>
      </div>
    );
  }

  // —— 已上线模板
  if (!isLayoutTemplateId(layoutId)) {
    return (
      <div
        className={`${shell} flex items-center justify-center bg-[var(--panel-2)] text-[11px] text-[var(--muted)]`}
      >
        暂无预览
      </div>
    );
  }

  const t = LAYOUT_TEMPLATES[layoutId];
  const title = titleBar(t.labelZh, t.shortLabel);

  if (t.chrome === "evidence") {
    return (
      <div className={`${shell} flex flex-col bg-[var(--panel-2)]/50`}>
        <div className="flex shrink-0 items-center gap-1 border-b border-[var(--line)] bg-[var(--panel)] px-1.5 py-0.5">
          <span className="min-w-0 flex-1 truncate text-[9px] font-semibold text-[var(--ink)]">
            {t.labelZh}
          </span>
          <span
            className={`rounded px-1 py-px text-[8px] font-medium ${
              mapDrawerOpen
                ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                : "bg-[var(--panel-2)] text-[var(--muted)]"
            }`}
          >
            地图
          </span>
        </div>
        <div className="shrink-0 border-b border-[var(--line)] px-1 py-0.5 text-[8px] text-[var(--muted)]">
          分析条 · 主指向 / 优先级
        </div>
        <div className="relative min-h-0 flex-1 p-1">
          <div className="grid h-full grid-cols-2 gap-1">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="rounded bg-[var(--panel)] p-0.5 ring-1 ring-[var(--line)]"
              >
                <div className="text-[8px] text-[var(--muted)]">证据卡 {i}</div>
                <div className="mt-0.5 h-[40%] rounded-sm bg-[var(--panel-3)]" />
              </div>
            ))}
          </div>
          {mapDrawerOpen ? (
            <aside className="absolute bottom-1 right-1 top-1 flex w-[38%] flex-col overflow-hidden rounded bg-[var(--panel)] shadow-md ring-1 ring-[var(--line)]">
              <div className="border-b border-[var(--line)] px-1 py-0.5 text-[8px] font-semibold text-[var(--muted)]">
                战场态势
              </div>
              <div className="min-h-0 flex-1">{mapFill}</div>
            </aside>
          ) : null}
        </div>
      </div>
    );
  }

  if (t.chrome === "overlay") {
    return (
      <div className={`${shell} bg-[#1a2420]`}>
        <div className="absolute inset-0">{mapFill}</div>
        <div className="absolute inset-x-1 top-1 z-10 flex rounded bg-[var(--panel)]/92 px-1.5 py-0.5 shadow ring-1 ring-black/10">
          <span className="truncate text-[9px] font-semibold text-[var(--ink)]">
            {t.labelZh}
          </span>
          <span className="ml-1 text-[8px] text-[var(--muted)]">空间优先</span>
        </div>
        {!analysisOpen ? (
          <div className="absolute right-1 top-10 z-10 flex h-16 w-5 flex-col items-center justify-center rounded bg-[var(--panel)]/94 text-[8px] shadow ring-1 ring-black/15">
            <span className="[writing-mode:vertical-rl]">分析</span>
          </div>
        ) : (
          <aside
            className="absolute z-10 flex w-[32%] flex-col overflow-hidden rounded bg-[var(--panel)]/95 shadow ring-1 ring-black/15"
            style={{
              top: 28,
              right: 4,
              bottom: evidenceOpen ? "28%" : 28,
            }}
          >
            <div className="border-b border-[var(--line)] px-1 py-0.5 text-[8px] font-semibold text-[var(--muted)]">
              CORE / PRIORITY
            </div>
            <div className="min-h-0 flex-1">{rail}</div>
          </aside>
        )}
        <div
          className="absolute z-10 overflow-hidden rounded bg-[var(--panel)]/95 shadow ring-1 ring-black/15"
          style={{
            left: 4,
            right: analysisOpen ? "34%" : 4,
            bottom: 4,
            height: evidenceOpen ? "26%" : 22,
          }}
        >
          <div className="flex h-[22px] items-center justify-between px-1.5 text-[8px] text-[var(--ink)]">
            <span>证据 · 问句卡</span>
            <span className="text-[var(--muted)]">
              {evidenceOpen ? "展开" : "收起"}
            </span>
          </div>
          {evidenceOpen ? (
            <div className="h-[calc(100%-22px)]">{chartStrip()}</div>
          ) : null}
        </div>
      </div>
    );
  }

  const wideRail = layoutId === "map_balanced";
  const matrix = layoutId === "chart_matrix";
  return (
    <div className={`${shell} relative flex flex-col bg-[var(--panel)]`}>
      {title}
      <div
        className={`relative grid min-h-0 flex-1 overflow-hidden ${
          matrix ? "" : "border-b border-[var(--line)]"
        } ${
          wideRail
            ? "grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]"
            : matrix
              ? "grid-cols-[minmax(0,1.2fr)_minmax(0,0.45fr)]"
              : "grid-cols-[minmax(0,1fr)_minmax(0,0.38fr)]"
        }`}
      >
        <div className="relative min-h-0 border-r border-[var(--line)]">
          {mapFill}
          {matrix ? (
            <div
              className={`absolute inset-x-1 bottom-1 z-10 overflow-hidden rounded bg-[var(--panel)]/92 p-0.5 shadow ring-1 ring-[var(--line)] ${
                compact ? "h-9" : "h-[38%]"
              }`}
            >
              <div className="mb-0.5 text-[7px] font-semibold text-[var(--muted)]">
                局部叠底边 · 焦点上移
              </div>
              <div className="grid h-[calc(100%-11px)] grid-cols-2 gap-0.5">
                <div className="rounded bg-[var(--panel-2)] ring-1 ring-[var(--line)]">
                  <div className="m-0.5 h-[65%] rounded-sm bg-[var(--panel-3)]" />
                </div>
                <div className="rounded bg-[var(--panel-2)] ring-1 ring-[var(--line)]">
                  <div className="m-0.5 h-[65%] rounded-sm bg-[var(--panel-3)]" />
                </div>
              </div>
            </div>
          ) : null}
        </div>
        {wideRail ? (
          <div className="flex min-h-0 flex-col overflow-hidden">
            <div className="min-h-0 flex-[1.1] overflow-hidden border-b border-[var(--line)]">
              {rail}
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">{chartStrip(2)}</div>
          </div>
        ) : (
          rail
        )}
      </div>
      {wideRail ? (
        <div className="flex shrink-0 items-center gap-1 border-t-2 border-[var(--accent)] bg-[var(--panel-2)] px-1.5 py-1">
          <span className="rounded bg-[var(--accent)] px-1 py-px text-[7px] font-bold text-[var(--accent-fg)]">
            结论
          </span>
          <span className="truncate text-[8px] font-medium text-[var(--ink)]">
            narrative · 底栏加粗
          </span>
        </div>
      ) : matrix ? null : (
        <div
          className={`shrink-0 overflow-hidden ${compact ? "h-10" : "h-[28%]"}`}
        >
          {chartStrip()}
        </div>
      )}
    </div>
  );
}
