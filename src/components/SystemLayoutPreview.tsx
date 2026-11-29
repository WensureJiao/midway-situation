"use client";

import {
  LAYOUT_TEMPLATES,
  abCompareInnerLayout,
  isAbCompareLayout,
  isLayoutTemplateId,
  isMatrixLayout,
  matrixSplitOf,
  type LayoutTemplateId,
  type FutureLayoutId,
} from "@/lib/layoutTemplates";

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

  const isChartNavFamily =
    layoutId === "chart_nav" ||
    layoutId === "chart_nav_top" ||
    layoutId === "chart_nav_left" ||
    layoutId === "chart_nav_right";
  const isChartNavColumn =
    layoutId === "chart_nav_left" || layoutId === "chart_nav_right";
  const balancedCorePreview =
    layoutId === "map_balanced_core" ||
    layoutId === "map_balanced_core_right" ||
    layoutId === "map_balanced_core_map_top";

  const railConclusionStub = (
    tall?: boolean,
  ) => (
    <div
      className={`shrink-0 border-t-2 border-[var(--accent)] px-1 py-1 ${
        tall ? "min-h-[4.5rem] basis-[42%]" : "min-h-[2.75rem]"
      }`}
    >
      <div className="text-[7px] font-bold text-[var(--accent)]">结论</div>
      <div className="mt-0.5 h-2 rounded bg-[var(--panel-3)]" />
      <div className="mt-0.5 h-2 rounded bg-[var(--panel-3)]" />
      {tall ? (
        <>
          <div className="mt-0.5 h-2 rounded bg-[var(--panel-3)]" />
          <div className="mt-0.5 h-2 w-4/5 rounded bg-[var(--panel-3)]" />
        </>
      ) : null}
      <div className="mt-0.5 h-2 w-3/4 rounded bg-[var(--panel-3)]" />
    </div>
  );

  const rail = (
    <aside
      className={`flex min-h-0 flex-col bg-[var(--panel-2)]/50 ${
        isChartNavFamily || balancedCorePreview
          ? "overflow-hidden"
          : "divide-y divide-[var(--line)]"
      }`}
    >
      <div
        className={`min-h-0 ${
          isChartNavFamily || balancedCorePreview
            ? "flex flex-1 flex-col divide-y divide-[var(--line)] overflow-hidden"
            : "contents"
        }`}
      >
        <div className="space-y-0.5 p-1">
          <div className="text-[8px] font-semibold uppercase tracking-wide text-[var(--muted)]">
            CORE
          </div>
          <div className="h-4 rounded bg-[var(--accent)]/80" />
          <div className="h-2 rounded bg-[var(--panel-3)] text-center text-[6px] text-[var(--muted)]">
            定位
          </div>
        </div>
        <div className="min-h-0 flex-1 space-y-0.5 overflow-hidden p-1">
          <div className="text-[8px] font-semibold uppercase tracking-wide text-[var(--muted)]">
            PRIORITY
          </div>
          <div className="h-2 rounded bg-[var(--panel-3)]" />
          <div className="h-2 rounded bg-[var(--panel-3)]" />
          <div className="h-2 w-2/3 rounded bg-[var(--panel-3)]" />
        </div>
        {balancedCorePreview ? railConclusionStub() : null}
      </div>
      {isChartNavFamily ? railConclusionStub(isChartNavColumn) : null}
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

  // —— A/B 分组对照族：双栏各嵌同构内壳缩略（与工作台 abCompareInnerLayout 一致）
  if (isAbCompareLayout(layoutId)) {
    const innerId = abCompareInnerLayout(layoutId);
    const innerMeta = LAYOUT_TEMPLATES[innerId];
    const familyLabel = LAYOUT_TEMPLATES[layoutId].labelZh;
    const side = (tag: "A" | "B", accent: string) => (
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded bg-[var(--panel)] ring-1 ring-[var(--line)]">
        <div
          className="flex shrink-0 items-center justify-between px-1 py-0.5 text-[8px] font-semibold text-white"
          style={{ background: accent }}
        >
          <span>
            {tag} · {tag === "A" ? "无范式" : "VMMP"}
          </span>
          <span className="rounded bg-white/20 px-1 py-px text-[7px]">
            {innerMeta.shortLabel}
          </span>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden">
          <SystemLayoutPreview layoutId={innerId} compact={compact} />
        </div>
      </div>
    );
    return (
      <div className={`${shell} flex flex-col bg-[var(--panel-2)]/30 p-0.5`}>
        <div className="mb-0.5 flex shrink-0 items-center justify-between px-1">
          <span className="text-[8px] font-semibold text-[var(--ink)]">
            {familyLabel}
          </span>
          <span className="text-[7px] text-[var(--muted)]">
            同切片 · 内壳 {innerMeta.shortLabel}
          </span>
        </div>
        <div className="flex min-h-0 flex-1 gap-0.5">
          {side("A", "#3b82a8")}
          {side("B", "#c45c4a")}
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
    const spaceFloat = layoutId === "space_float_chart";
    return (
      <div className={`${shell} bg-[#1a2420]`}>
        <div className="absolute inset-0">{mapFill}</div>
        <div className="absolute inset-x-1 top-1 z-10 flex rounded bg-[var(--panel)]/92 px-1.5 py-0.5 shadow ring-1 ring-black/10">
          <span className="truncate text-[9px] font-semibold text-[var(--ink)]">
            {t.labelZh}
          </span>
          <span className="ml-1 text-[8px] text-[var(--muted)]">
            {spaceFloat ? "浮图 · 可拖拽" : "空间优先"}
          </span>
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
        {spaceFloat ? (
          <>
            <div className="absolute bottom-2 left-2 z-10 rounded bg-[var(--accent)] px-1.5 py-1 text-[7px] font-semibold text-[var(--accent-fg)] shadow ring-1 ring-black/15">
              显示图表
            </div>
            <div
              className="absolute z-20 flex w-[42%] flex-col overflow-hidden rounded bg-[var(--panel)]/96 shadow-lg ring-1 ring-black/20"
              style={{ left: "18%", top: "22%", height: "48%" }}
            >
              <div className="flex items-center gap-1 border-b border-[var(--line)] bg-[var(--panel-2)]/80 px-1 py-0.5 text-[7px] text-[var(--muted)]">
                <span>⋮⋮ 拖拽</span>
                <span className="min-w-0 flex-1 truncate font-semibold text-[var(--ink)]">
                  单图浮层
                </span>
              </div>
              <div className="flex gap-0.5 border-b border-[var(--line)] px-1 py-0.5">
                {["条形", "散点", "雷达"].map((label, i) => (
                  <span
                    key={label}
                    className={`rounded px-1 py-px text-[7px] ${
                      i === 0
                        ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                        : "bg-[var(--panel-2)] text-[var(--muted)]"
                    }`}
                  >
                    {label}
                  </span>
                ))}
              </div>
              <div className="m-0.5 min-h-0 flex-1 rounded-sm bg-[var(--panel-3)]/80" />
            </div>
          </>
        ) : (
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
        )}
      </div>
    );
  }

  const wideRail =
    layoutId === "map_balanced" ||
    layoutId === "map_balanced_top" ||
    layoutId === "map_balanced_core" ||
    layoutId === "map_balanced_right" ||
    layoutId === "map_balanced_top_right" ||
    layoutId === "map_balanced_core_right" ||
    layoutId === "map_balanced_map_top" ||
    layoutId === "map_balanced_top_map_top" ||
    layoutId === "map_balanced_core_map_top";
  const balancedTop =
    layoutId === "map_balanced_top" ||
    layoutId === "map_balanced_top_right" ||
    layoutId === "map_balanced_top_map_top";
  const balancedCore =
    layoutId === "map_balanced_core" ||
    layoutId === "map_balanced_core_right" ||
    layoutId === "map_balanced_core_map_top";
  const balancedMapRight =
    layoutId === "map_balanced_right" ||
    layoutId === "map_balanced_top_right" ||
    layoutId === "map_balanced_core_right";
  const balancedMapTop =
    layoutId === "map_balanced_map_top" ||
    layoutId === "map_balanced_top_map_top" ||
    layoutId === "map_balanced_core_map_top";
  const chartNav =
    layoutId === "chart_nav" ||
    layoutId === "chart_nav_top" ||
    layoutId === "chart_nav_left" ||
    layoutId === "chart_nav_right";
  const chartNavTop = layoutId === "chart_nav_top";
  const chartNavLeft = layoutId === "chart_nav_left";
  const chartNavRight = layoutId === "chart_nav_right";
  const chartNavColumn = chartNavLeft || chartNavRight;
  const overviewStack =
    layoutId === "map_dominant_stack" ||
    layoutId === "map_dominant_stack_left" ||
    layoutId === "map_dominant_stack_map_top" ||
    layoutId === "map_dominant_stack_left_map_top";
  const overviewStackLeft =
    layoutId === "map_dominant_stack_left" ||
    layoutId === "map_dominant_stack_left_map_top";
  const overviewStackMapTop =
    layoutId === "map_dominant_stack_map_top" ||
    layoutId === "map_dominant_stack_left_map_top";
  const overviewWings = layoutId === "map_dominant_wings";
  const overviewDualCharts = layoutId === "map_dominant_dual_charts";
  const matrix = isMatrixLayout(layoutId);
  const mxSplit = matrixSplitOf(
    isLayoutTemplateId(layoutId) ? layoutId : "chart_matrix",
  );
  const narrTop =
    (wideRail && balancedTop) ||
    (matrix && mxSplit?.narrative === "top");
  const showNarr = (wideRail && !balancedCore) || matrix;
  const narrativeBar = (
    <div
      className={`flex shrink-0 items-center gap-1 bg-[var(--panel-2)] px-1.5 py-1 ${
        narrTop
          ? "border-b-2 border-[var(--accent)]"
          : "border-t-2 border-[var(--accent)]"
      }`}
    >
      <span className="rounded bg-[var(--accent)] px-1 py-px text-[7px] font-bold text-[var(--accent-fg)]">
        结论
      </span>
      <span className="truncate text-[8px] font-medium text-[var(--ink)]">
        {narrTop ? "narrative · 置顶" : "narrative · 底栏"}
      </span>
    </div>
  );

  const matrixInsetBadge = (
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
  );

  const matrixMapPane = (
    <div
      className={`relative min-h-0 ${
        mxSplit?.axis === "tb"
          ? mxSplit.mapFirst
            ? "border-b border-[var(--line)]"
            : "border-t border-[var(--line)]"
          : mxSplit && !mxSplit.mapFirst
            ? "border-l border-[var(--line)]"
            : "border-r border-[var(--line)]"
      }`}
    >
      {mapFill}
      {matrixInsetBadge}
    </div>
  );

  const matrixRailPane =
    mxSplit?.axis === "tb" ? (
      <div className="grid min-h-0 grid-cols-[0.35fr_minmax(0,1fr)] divide-x divide-[var(--line)] overflow-hidden bg-[var(--panel-2)]/50">
        <div className="space-y-0.5 p-1">
          <div className="text-[7px] font-semibold uppercase tracking-wide text-[var(--muted)]">
            CORE
          </div>
          <div className="h-3 rounded bg-[var(--accent)]/80" />
          <div className="h-2 rounded bg-[var(--panel-3)] text-center text-[6px] text-[var(--muted)]">
            定位
          </div>
        </div>
        <div className="space-y-0.5 p-1">
          <div className="text-[7px] font-semibold uppercase tracking-wide text-[var(--muted)]">
            PRIORITY
          </div>
          <div className="h-2 rounded bg-[var(--panel-3)]" />
          <div className="h-2 rounded bg-[var(--panel-3)]" />
          <div className="h-2 w-2/3 rounded bg-[var(--panel-3)]" />
        </div>
      </div>
    ) : (
      rail
    );

  if (overviewWings) {
    return (
      <div className={`${shell} relative flex flex-col bg-[var(--panel)]`}>
        {title}
        <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_0.32fr] overflow-hidden">
          <div className="grid min-h-0 grid-cols-[0.22fr_minmax(0,1fr)_0.24fr] border-b border-[var(--line)]">
            <div className="space-y-0.5 overflow-hidden border-r border-[var(--line)] bg-[var(--panel-2)]/50 p-0.5">
              <div className="text-[7px] font-semibold text-[var(--muted)]">
                CORE
              </div>
              <div className="h-3 rounded bg-[var(--accent)]/80" />
              <div className="h-2 rounded bg-[var(--panel-3)] text-center text-[6px] text-[var(--muted)]">
                定位
              </div>
            </div>
            <div className="relative min-h-0">{mapFill}</div>
            <div className="space-y-0.5 overflow-hidden border-l border-[var(--line)] bg-[var(--panel-2)]/50 p-0.5">
              <div className="text-[7px] font-semibold text-[var(--muted)]">
                PRIORITY
              </div>
              <div className="h-2 rounded bg-[var(--panel-3)]" />
              <div className="h-2 rounded bg-[var(--panel-3)]" />
              <div className="h-2 w-2/3 rounded bg-[var(--panel-3)]" />
            </div>
          </div>
          <div className="flex gap-0.5 overflow-hidden p-0.5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="min-h-0 flex-1 rounded bg-[var(--panel-2)] p-0.5 ring-1 ring-[var(--line)]"
              >
                <div className="text-[7px] text-[var(--muted)]">图 {i}</div>
                <div className="mt-0.5 h-[55%] rounded-sm bg-[var(--panel-3)]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (overviewDualCharts) {
    const sideCol = (label: string) => (
      <div className="flex min-h-0 flex-col gap-0.5 overflow-hidden p-0.5">
        <div className="text-[7px] text-[var(--muted)]">{label}</div>
        {[1, 2].map((i) => (
          <div
            key={i}
            className="min-h-0 flex-1 rounded bg-[var(--panel-2)] p-0.5 ring-1 ring-[var(--line)]"
          >
            <div className="mt-0.5 h-[55%] rounded-sm bg-[var(--panel-3)]" />
          </div>
        ))}
      </div>
    );
    return (
      <div className={`${shell} relative flex flex-col bg-[var(--panel)]`}>
        {title}
        <div className="grid min-h-0 flex-1 grid-rows-[0.28fr_minmax(0,1fr)] overflow-hidden">
          <div className="grid min-h-0 grid-cols-[0.32fr_minmax(0,1fr)] divide-x divide-[var(--line)] border-b border-[var(--line)] bg-[var(--panel-2)]/50">
            <div className="space-y-0.5 p-0.5">
              <div className="text-[7px] font-semibold text-[var(--muted)]">
                CORE
              </div>
              <div className="h-3 rounded bg-[var(--accent)]/80" />
            </div>
            <div className="space-y-0.5 p-0.5">
              <div className="text-[7px] font-semibold text-[var(--muted)]">
                PRIORITY
              </div>
              <div className="h-2 rounded bg-[var(--panel-3)]" />
              <div className="h-2 w-3/4 rounded bg-[var(--panel-3)]" />
            </div>
          </div>
          <div className="grid min-h-0 grid-cols-[0.28fr_minmax(0,1fr)_0.28fr] overflow-hidden">
            <div className="border-r border-[var(--line)]">{sideCol("左图")}</div>
            <div className="relative min-h-0">{mapFill}</div>
            <div className="border-l border-[var(--line)]">{sideCol("右图")}</div>
          </div>
        </div>
      </div>
    );
  }

  if (overviewStack) {
    const railPane = (
      <div
        className={`overflow-hidden bg-[var(--panel-2)]/50 ${
          overviewStackMapTop
            ? "border-t border-[var(--line)]"
            : "border-b border-[var(--line)]"
        }`}
      >
        {rail}
      </div>
    );
    const mapPane = <div className="relative min-h-0">{mapFill}</div>;
    const coreMap = (
      <div
        className={`grid min-h-0 ${
          overviewStackMapTop
            ? "grid-rows-[minmax(0,1fr)_0.38fr]"
            : "grid-rows-[0.38fr_minmax(0,1fr)]"
        } ${
          overviewStackLeft
            ? "border-l border-[var(--line)]"
            : "border-r border-[var(--line)]"
        }`}
      >
        {overviewStackMapTop ? (
          <>
            {mapPane}
            {railPane}
          </>
        ) : (
          <>
            {railPane}
            {mapPane}
          </>
        )}
      </div>
    );
    const charts = (
      <div className="flex min-h-0 flex-col gap-0.5 overflow-hidden p-0.5">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="min-h-0 flex-1 rounded bg-[var(--panel-2)] p-0.5 ring-1 ring-[var(--line)]"
          >
            <div className="text-[7px] text-[var(--muted)]">图卡 {i}</div>
            <div className="mt-0.5 h-[55%] rounded-sm bg-[var(--panel-3)]" />
          </div>
        ))}
      </div>
    );
    return (
      <div className={`${shell} relative flex flex-col bg-[var(--panel)]`}>
        {title}
        <div
          className={`grid min-h-0 flex-1 overflow-hidden ${
            overviewStackLeft
              ? "grid-cols-[minmax(0,0.42fr)_minmax(0,1fr)]"
              : "grid-cols-[minmax(0,1fr)_minmax(0,0.42fr)]"
          }`}
        >
          {overviewStackLeft ? (
            <>
              {charts}
              {coreMap}
            </>
          ) : (
            <>
              {coreMap}
              {charts}
            </>
          )}
        </div>
      </div>
    );
  }

  if (balancedMapTop) {
    return (
      <div className={`${shell} relative flex flex-col bg-[var(--panel)]`}>
        {title}
        {showNarr && narrTop ? narrativeBar : null}
        <div className="relative min-h-0 flex-[1.2] border-b border-[var(--line)]">
          {mapFill}
        </div>
        <div
          className={`grid min-h-0 flex-1 grid-cols-[minmax(0,0.4fr)_minmax(0,1fr)] overflow-hidden ${
            compact ? "min-h-[2.5rem]" : "min-h-[36%]"
          }`}
        >
          <div className="min-h-0 overflow-hidden border-r border-[var(--line)]">
            {rail}
          </div>
          <div className="min-h-0 overflow-hidden">{chartStrip(2)}</div>
        </div>
        {showNarr && !narrTop ? narrativeBar : null}
      </div>
    );
  }

  if (chartNavColumn) {
    const navCol = (
      <div
        className={`grid min-h-0 grid-rows-[0.36fr_minmax(0,1fr)] gap-0.5 p-0.5 ${
          chartNavRight
            ? "border-l border-[var(--line)]"
            : "border-r border-[var(--line)]"
        }`}
      >
        <div className="space-y-0.5 overflow-hidden rounded bg-[var(--panel-2)]/60 p-0.5 ring-1 ring-[var(--line)]">
          <div className="px-0.5 text-[7px] font-semibold uppercase tracking-wide text-[var(--muted)]">
            图类
          </div>
          {["威胁排序", "敌我落点", "方位"].map((label, i) => (
            <div
              key={label}
              className={`truncate rounded px-1 py-0.5 text-[7px] ${
                i === 0
                  ? "bg-[var(--accent)] font-semibold text-[var(--accent-fg)]"
                  : "bg-[var(--panel)] text-[var(--ink)] ring-1 ring-[var(--line)]"
              }`}
            >
              {label}
            </div>
          ))}
        </div>
        <div className="flex min-h-0 flex-col gap-0.5 overflow-hidden rounded bg-[var(--panel-2)]/40 p-0.5 ring-1 ring-[var(--line)]">
          <div className="truncate px-0.5 text-[7px] font-semibold text-[var(--ink)]">
            威胁排序
          </div>
          <div className="min-h-0 flex-1 rounded-sm bg-[var(--panel-3)]" />
          <div className="min-h-0 flex-1 rounded-sm bg-[var(--panel-3)]" />
        </div>
      </div>
    );
    const railCol = (
      <div
        className={`overflow-hidden ${
          chartNavRight
            ? "border-r border-[var(--line)]"
            : "border-l border-[var(--line)]"
        }`}
      >
        {rail}
      </div>
    );
    return (
      <div className={`${shell} relative flex flex-col bg-[var(--panel)]`}>
        {title}
        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,0.22fr)_minmax(0,1fr)_minmax(0,0.22fr)] overflow-hidden">
          {chartNavRight ? (
            <>
              {railCol}
              <div className="relative min-h-0">{mapFill}</div>
              {navCol}
            </>
          ) : (
            <>
              {navCol}
              <div className="relative min-h-0">{mapFill}</div>
              {railCol}
            </>
          )}
        </div>
      </div>
    );
  }

  const chartNavBand = (
    <div
      className={`grid shrink-0 grid-cols-[0.28fr_minmax(0,1fr)] gap-0.5 overflow-hidden p-0.5 ${
        chartNavTop
          ? "border-b border-[var(--line)]"
          : "border-t border-[var(--line)]"
      } ${compact ? "h-10" : "h-[28%]"}`}
    >
      <div className="space-y-0.5 overflow-hidden rounded bg-[var(--panel-2)]/60 p-0.5 ring-1 ring-[var(--line)]">
        <div className="px-0.5 text-[7px] font-semibold uppercase tracking-wide text-[var(--muted)]">
          图类
        </div>
        {["威胁排序", "敌我落点", "方位"].map((label, i) => (
          <div
            key={label}
            className={`truncate rounded px-1 py-0.5 text-[7px] ${
              i === 0
                ? "bg-[var(--accent)] font-semibold text-[var(--accent-fg)]"
                : "bg-[var(--panel)] text-[var(--ink)] ring-1 ring-[var(--line)]"
            }`}
          >
            {label}
          </div>
        ))}
      </div>
      <div className="min-h-0 overflow-hidden rounded bg-[var(--panel-2)]/40 p-0.5 ring-1 ring-[var(--line)]">
        <div className="mb-0.5 truncate px-0.5 text-[7px] font-semibold text-[var(--ink)]">
          威胁排序
        </div>
        <div className="h-[calc(100%-10px)] rounded-sm bg-[var(--panel-3)]" />
      </div>
    </div>
  );

  return (
    <div className={`${shell} relative flex flex-col bg-[var(--panel)]`}>
      {title}
      {showNarr && narrTop ? narrativeBar : null}
      {chartNavTop ? chartNavBand : null}
      <div
        className={`relative grid min-h-0 flex-1 overflow-hidden ${
          matrix || (wideRail && balancedTop) || chartNavTop
            ? ""
            : "border-b border-[var(--line)]"
        } ${
          wideRail
            ? balancedMapRight
              ? "grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)]"
              : "grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]"
            : matrix && mxSplit
              ? mxSplit.axis === "lr"
                ? mxSplit.mapFirst
                  ? "grid-cols-[minmax(0,1fr)_minmax(0,0.28fr)]"
                  : "grid-cols-[minmax(0,0.28fr)_minmax(0,1fr)]"
                : mxSplit.mapFirst
                  ? "grid-rows-[minmax(0,1fr)_minmax(0,0.26fr)]"
                  : "grid-rows-[minmax(0,0.26fr)_minmax(0,1fr)]"
              : chartNav
                ? "grid-cols-[minmax(0,1fr)_minmax(0,0.48fr)]"
                : "grid-cols-[minmax(0,1fr)_minmax(0,0.38fr)]"
        }`}
      >
        {matrix && mxSplit ? (
          mxSplit.mapFirst ? (
            <>
              {matrixMapPane}
              {matrixRailPane}
            </>
          ) : (
            <>
              {matrixRailPane}
              {matrixMapPane}
            </>
          )
        ) : (
          (() => {
            const mapPane = (
              <div
                className={`relative min-h-0 ${
                  balancedMapRight
                    ? "border-l border-[var(--line)]"
                    : "border-r border-[var(--line)]"
                }`}
              >
                {mapFill}
              </div>
            );
            const railWide = wideRail ? (
              <div
                className={`flex min-h-0 flex-col overflow-hidden ${
                  balancedMapRight ? "border-r border-[var(--line)]" : ""
                }`}
              >
                <div className="min-h-0 flex-[1.1] overflow-hidden border-b border-[var(--line)]">
                  {rail}
                </div>
                <div className="min-h-0 flex-1 overflow-hidden">
                  {chartStrip(2)}
                </div>
              </div>
            ) : (
              rail
            );
            return balancedMapRight ? (
              <>
                {railWide}
                {mapPane}
              </>
            ) : (
              <>
                {mapPane}
                {railWide}
              </>
            );
          })()
        )}
      </div>
      {showNarr && !narrTop ? (
        narrativeBar
      ) : matrix || wideRail || chartNavTop ? null : chartNav ? (
        chartNavBand
      ) : (
        <div
          className={`shrink-0 overflow-hidden ${compact ? "h-10" : "h-[28%]"}`}
        >
          {chartStrip()}
        </div>
      )}
    </div>
  );
}
