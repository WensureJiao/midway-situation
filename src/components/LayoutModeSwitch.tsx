"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AB_BALANCED_MAP_SIDE_OPTIONS,
  AB_BALANCED_NARR_OPTIONS,
  AB_CHART_NAV_VARIANT_OPTIONS,
  AB_OVERVIEW_VARIANT_OPTIONS,
  AB_SHELL_OPTIONS,
  LAYOUT_FAMILIES,
  LAYOUT_TEMPLATES,
  MATRIX_SPATIAL_IDS,
  MATRIX_SPATIAL_META,
  abBalancedCompose,
  abChartNavCompose,
  abChartNavVariantOf,
  abCompareCompose,
  abLibraryVariantLabel,
  abMatrixInnerOf,
  abOverviewVariantOf,
  abShellKindOf,
  abSpaceVariantOf,
  balancedCompose,
  balancedMapSideOf,
  balancedNarrativeOf,
  balancedVariantLabel,
  layoutFamilyOf,
  matrixCompose,
  matrixNarrativeOf,
  matrixSpatialOf,
  type AbBalancedMapSide,
  type AbBalancedNarr,
  type AbChartNavVariant,
  type AbOverviewVariant,
  type AbShellKind,
  type AbSpaceVariant,
  type LayoutFamily,
  type LayoutTemplateId,
  type MatrixNarrative,
  type MatrixSpatialId,
} from "@/lib/layoutTemplates";
import type { LayoutSource } from "@/lib/recommendLayout";

function sourceLabel(source?: LayoutSource): string {
  if (source === "llm") return "模型建议";
  if (source === "rule") return "规则推荐";
  if (source === "default") return "默认回落";
  return "推荐说明";
}

type TipPos = { top: number; left: number; width: number };

function PortalTip({
  open,
  anchor,
  width,
  children,
}: {
  open: boolean;
  anchor: HTMLElement | null;
  width: number;
  children: React.ReactNode;
}) {
  const [pos, setPos] = useState<TipPos | null>(null);

  useEffect(() => {
    if (!open || !anchor) {
      setPos(null);
      return;
    }
    const place = () => {
      const r = anchor.getBoundingClientRect();
      const maxLeft = window.innerWidth - width - 8;
      setPos({
        top: r.bottom + 8,
        left: Math.max(8, Math.min(r.left, maxLeft)),
        width,
      });
    };
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open, anchor, width]);

  if (!open || !pos || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="pointer-events-none fixed z-[9999] rounded-lg bg-[var(--panel)] text-left shadow-xl ring-1 ring-[var(--line)]"
      style={{ top: pos.top, left: pos.left, width: pos.width }}
      role="tooltip"
    >
      {children}
    </div>,
    document.body,
  );
}

export function LayoutModeSwitch({
  value,
  onChange,
  recommendedId,
  reason,
  detail,
  source,
  pinned,
}: {
  value: LayoutTemplateId;
  onChange: (id: LayoutTemplateId) => void;
  recommendedId?: LayoutTemplateId;
  reason?: string;
  detail?: string;
  source?: LayoutSource;
  pinned?: boolean;
}) {
  const family = layoutFamilyOf(value);
  const rec = recommendedId ?? value;
  const recFamily = layoutFamilyOf(rec);
  const tipLines = (detail || reason || "")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const reasonRef = useRef<HTMLSpanElement>(null);
  const [reasonOpen, setReasonOpen] = useState(false);
  const [modeTip, setModeTip] = useState<{
    family: LayoutFamily;
    el: HTMLElement;
  } | null>(null);
  const tipId = useId();

  /** 各大类上次选中的子布局，切回大类时恢复 */
  const lastByFamily = useRef<Record<string, LayoutTemplateId>>({});
  useEffect(() => {
    lastByFamily.current[family.id] = value;
  }, [family.id, value]);

  const hasVariants = family.variants.length > 1;
  const isMatrixFamily = family.id === "chart_matrix";
  const isBalancedFamily = family.id === "map_balanced";
  const isAbFamily = family.id === "ab_compare";
  const abKind = isAbFamily ? abShellKindOf(value) : ("overview" as AbShellKind);
  const abOverviewVariant = isAbFamily
    ? abOverviewVariantOf(value)
    : ("default" as AbOverviewVariant);
  const abChartNavVariant = isAbFamily
    ? abChartNavVariantOf(value)
    : ("bottom" as AbChartNavVariant);
  /** 并重族 或 A/B·并重：共用方位×结论组合 */
  const showBalancedCombo =
    isBalancedFamily || (isAbFamily && abKind === "balanced");
  const balancedSide = showBalancedCombo
    ? balancedMapSideOf(value)
    : ("left" as AbBalancedMapSide);
  const balancedNarr = showBalancedCombo
    ? balancedNarrativeOf(value)
    : ("bottom" as AbBalancedNarr);
  const abSpaceVariant = isAbFamily
    ? abSpaceVariantOf(value)
    : ("default" as AbSpaceVariant);
  const abMatrixId = isAbFamily ? abMatrixInnerOf(value) : "chart_matrix";
  const matrixSpatial = isMatrixFamily
    ? matrixSpatialOf(value)
    : isAbFamily && abKind === "matrix"
      ? matrixSpatialOf(abMatrixId)
      : ("chart_matrix" as MatrixSpatialId);
  const matrixNarrative = isMatrixFamily
    ? matrixNarrativeOf(value)
    : isAbFamily && abKind === "matrix"
      ? matrixNarrativeOf(abMatrixId)
      : ("bottom" as MatrixNarrative);

  /** 各大类内壳上次选择（A/B 切总览/并重/矩阵时恢复） */
  const lastAbByKind = useRef<Partial<Record<AbShellKind, LayoutTemplateId>>>(
    {},
  );
  useEffect(() => {
    if (isAbFamily) {
      lastAbByKind.current[abKind] = value;
    }
  }, [abKind, isAbFamily, value]);

  const activeVariantLabel = useMemo(() => {
    if (isMatrixFamily) {
      return `${MATRIX_SPATIAL_META[matrixSpatial].label} · ${
        matrixNarrative === "top" ? "顶结" : "底结"
      }`;
    }
    if (isAbFamily) {
      const shell =
        AB_SHELL_OPTIONS.find((o) => o.kind === abKind)?.label ?? "总览";
      if (abKind === "overview") {
        const ov =
          AB_OVERVIEW_VARIANT_OPTIONS.find((o) => o.value === abOverviewVariant)
            ?.label ?? "默认";
        return ov === "默认" ? shell : `${shell} · ${ov}`;
      }
      if (abKind === "chart_nav") {
        return `${shell} · ${abLibraryVariantLabel(value)}`;
      }
      if (abKind === "balanced") {
        return `${shell} · ${balancedVariantLabel(value)}`;
      }
      if (abKind === "space") {
        return `${shell} · ${abSpaceVariant === "float" ? "浮图" : "默认"}`;
      }
      if (abKind === "matrix") {
        return `${shell} · ${MATRIX_SPATIAL_META[matrixSpatial].label} · ${
          matrixNarrative === "top" ? "顶结" : "底结"
        }`;
      }
      return shell;
    }
    if (isBalancedFamily) return balancedVariantLabel(value);
    return (
      family.variants.find((v) => v.id === value)?.label ??
      LAYOUT_TEMPLATES[value].shortLabel
    );
  }, [
    abChartNavVariant,
    abKind,
    abOverviewVariant,
    abSpaceVariant,
    family.variants,
    isAbFamily,
    isBalancedFamily,
    isMatrixFamily,
    matrixNarrative,
    matrixSpatial,
    value,
  ]);

  const pickFamily = (f: LayoutFamily) => {
    if (f.id === family.id) return;
    const remembered = lastByFamily.current[f.id];
    const next =
      remembered && f.variants.some((v) => v.id === remembered)
        ? remembered
        : f.defaultId;
    onChange(next);
  };

  const pickMatrixSpatial = (spatial: MatrixSpatialId) => {
    if (isAbFamily) {
      onChange(
        abCompareCompose({
          kind: "matrix",
          matrixId: matrixCompose(spatial, matrixNarrative),
        }),
      );
      return;
    }
    onChange(matrixCompose(spatial, matrixNarrative));
  };

  const pickMatrixNarrative = (narrative: MatrixNarrative) => {
    if (isAbFamily) {
      onChange(
        abCompareCompose({
          kind: "matrix",
          matrixId: matrixCompose(matrixSpatial, narrative),
        }),
      );
      return;
    }
    onChange(matrixCompose(matrixSpatial, narrative));
  };

  const pickAbKind = (kind: AbShellKind) => {
    if (kind === abKind) return;
    const remembered = lastAbByKind.current[kind];
    if (remembered && abShellKindOf(remembered) === kind) {
      onChange(remembered);
      return;
    }
    onChange(abCompareCompose({ kind }));
  };

  const pickBalancedSide = (side: AbBalancedMapSide) => {
    if (isAbFamily) {
      onChange(abBalancedCompose(side, balancedNarr));
      return;
    }
    onChange(balancedCompose(side, balancedNarr));
  };

  const pickBalancedNarrative = (narrative: AbBalancedNarr) => {
    if (isAbFamily) {
      onChange(abBalancedCompose(balancedSide, narrative));
      return;
    }
    onChange(balancedCompose(balancedSide, narrative));
  };

  const balancedComboToggles = (
    <>
      <div className="flex items-center gap-1">
        <span className="text-[10px] text-[var(--muted)]">方位</span>
        <div className="flex rounded text-[11px] ring-1 ring-[var(--line)]">
          {AB_BALANCED_MAP_SIDE_OPTIONS.map((opt, i) => {
            const round =
              i === 0
                ? "rounded-l"
                : i === AB_BALANCED_MAP_SIDE_OPTIONS.length - 1
                  ? "rounded-r"
                  : "";
            const on = opt.value === balancedSide;
            return (
              <button
                key={opt.value}
                type="button"
                className={`px-2 py-0.5 ${round} ${
                  on
                    ? "bg-[var(--panel-3)] font-semibold text-[var(--ink)]"
                    : "bg-[var(--panel-2)] text-[var(--muted)]"
                }`}
                onClick={() => pickBalancedSide(opt.value)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex items-center gap-1">
        <span className="text-[10px] text-[var(--muted)]">结论</span>
        <div className="flex rounded text-[11px] ring-1 ring-[var(--line)]">
          {AB_BALANCED_NARR_OPTIONS.map((opt, i) => {
            const round =
              i === 0
                ? "rounded-l"
                : i === AB_BALANCED_NARR_OPTIONS.length - 1
                  ? "rounded-r"
                  : "";
            const on = opt.value === balancedNarr;
            return (
              <button
                key={opt.value}
                type="button"
                className={`px-2 py-0.5 ${round} ${
                  on
                    ? "bg-[var(--panel-3)] font-semibold text-[var(--ink)]"
                    : "bg-[var(--panel-2)] text-[var(--muted)]"
                }`}
                onClick={() => pickBalancedNarrative(opt.value)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );

  const pickAbSpaceVariant = (variant: AbSpaceVariant) => {
    onChange(abCompareCompose({ kind: "space", spaceVariant: variant }));
  };

  const pickAbOverviewVariant = (variant: AbOverviewVariant) => {
    onChange(
      abCompareCompose({ kind: "overview", overviewVariant: variant }),
    );
  };

  const pickAbChartNavVariant = (variant: AbChartNavVariant) => {
    onChange(abChartNavCompose(variant));
  };

  const narrToggle = (
    active: MatrixNarrative,
    onPick: (n: MatrixNarrative) => void,
  ) => (
    <div className="flex items-center gap-1">
      <span className="text-[10px] text-[var(--muted)]">结论</span>
      <div className="flex rounded text-[11px] ring-1 ring-[var(--line)]">
        {(
          [
            { value: "bottom", label: "底部" },
            { value: "top", label: "顶部" },
          ] as const
        ).map((opt, i) => {
          const round = i === 0 ? "rounded-l" : "rounded-r";
          const on = opt.value === active;
          return (
            <button
              key={opt.value}
              type="button"
              className={`px-2 py-0.5 ${round} ${
                on
                  ? "bg-[var(--panel-3)] font-semibold text-[var(--ink)]"
                  : "bg-[var(--panel-2)] text-[var(--muted)]"
              }`}
              onClick={() => onPick(opt.value)}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );

  const spatialToggle = (
    <div className="flex items-center gap-1">
      <span className="text-[10px] text-[var(--muted)]">分区</span>
      <div className="flex rounded text-[11px] ring-1 ring-[var(--line)]">
        {MATRIX_SPATIAL_IDS.map((spatial, i) => {
          const round =
            i === 0
              ? "rounded-l"
              : i === MATRIX_SPATIAL_IDS.length - 1
                ? "rounded-r"
                : "";
          const on = spatial === matrixSpatial;
          return (
            <button
              key={spatial}
              type="button"
              className={`px-2 py-0.5 ${round} ${
                on
                  ? "bg-[var(--panel-3)] font-semibold text-[var(--ink)]"
                  : "bg-[var(--panel-2)] text-[var(--muted)]"
              }`}
              onClick={() => pickMatrixSpatial(spatial)}
            >
              {MATRIX_SPATIAL_META[spatial].label}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="relative flex flex-wrap items-center gap-1.5">
      <div className="flex rounded text-[11px] ring-1 ring-[var(--line)]">
        {LAYOUT_FAMILIES.map((f, i) => {
          const round =
            i === 0
              ? "rounded-l"
              : i === LAYOUT_FAMILIES.length - 1
                ? "rounded-r"
                : "";
          const active = f.id === family.id;
          return (
            <button
              key={f.id}
              type="button"
              className={`px-2 py-0.5 ${round} ${
                active
                  ? "bg-[var(--accent)] font-semibold text-[var(--accent-fg)]"
                  : "bg-[var(--panel-2)]"
              }`}
              onClick={() => pickFamily(f)}
              onMouseEnter={(e) =>
                setModeTip({ family: f, el: e.currentTarget })
              }
              onMouseLeave={() => setModeTip(null)}
              onFocus={(e) =>
                setModeTip({ family: f, el: e.currentTarget })
              }
              onBlur={() => setModeTip(null)}
              aria-describedby={
                modeTip?.family.id === f.id ? `${tipId}-mode` : undefined
              }
            >
              {f.shortLabel}
            </button>
          );
        })}
      </div>

      {isMatrixFamily ? (
        <>
          {spatialToggle}
          {narrToggle(matrixNarrative, pickMatrixNarrative)}
        </>
      ) : isAbFamily ? (
        <>
          <div className="flex items-center gap-1">
            <span className="text-[10px] text-[var(--muted)]">内壳</span>
            <div className="flex rounded text-[11px] ring-1 ring-[var(--line)]">
              {AB_SHELL_OPTIONS.map((opt, i) => {
                const round =
                  i === 0
                    ? "rounded-l"
                    : i === AB_SHELL_OPTIONS.length - 1
                      ? "rounded-r"
                      : "";
                const on = opt.kind === abKind;
                return (
                  <button
                    key={opt.kind}
                    type="button"
                    className={`px-2 py-0.5 ${round} ${
                      on
                        ? "bg-[var(--panel-3)] font-semibold text-[var(--ink)]"
                        : "bg-[var(--panel-2)] text-[var(--muted)]"
                    }`}
                    onClick={() => pickAbKind(opt.kind)}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
          {abKind === "overview" ? (
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-[var(--muted)]">子布局</span>
              <div className="flex rounded text-[11px] ring-1 ring-[var(--line)]">
                {AB_OVERVIEW_VARIANT_OPTIONS.map((opt, i) => {
                  const round =
                    i === 0
                      ? "rounded-l"
                      : i === AB_OVERVIEW_VARIANT_OPTIONS.length - 1
                        ? "rounded-r"
                        : "";
                  const on = opt.value === abOverviewVariant;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      className={`px-2 py-0.5 ${round} ${
                        on
                          ? "bg-[var(--panel-3)] font-semibold text-[var(--ink)]"
                          : "bg-[var(--panel-2)] text-[var(--muted)]"
                      }`}
                      onClick={() => pickAbOverviewVariant(opt.value)}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
          {abKind === "chart_nav" ? (
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-[var(--muted)]">子布局</span>
              <div className="flex rounded text-[11px] ring-1 ring-[var(--line)]">
                {AB_CHART_NAV_VARIANT_OPTIONS.map((opt, i) => {
                  const round =
                    i === 0
                      ? "rounded-l"
                      : i === AB_CHART_NAV_VARIANT_OPTIONS.length - 1
                        ? "rounded-r"
                        : "";
                  const on = opt.value === abChartNavVariant;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      className={`px-2 py-0.5 ${round} ${
                        on
                          ? "bg-[var(--panel-3)] font-semibold text-[var(--ink)]"
                          : "bg-[var(--panel-2)] text-[var(--muted)]"
                      }`}
                      onClick={() => pickAbChartNavVariant(opt.value)}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
          {abKind === "balanced" ? balancedComboToggles : null}
          {abKind === "space" ? (
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-[var(--muted)]">子布局</span>
              <div className="flex rounded text-[11px] ring-1 ring-[var(--line)]">
                {(
                  [
                    { value: "default", label: "默认" },
                    { value: "float", label: "浮图" },
                  ] as const
                ).map((opt, i) => {
                  const round = i === 0 ? "rounded-l" : "rounded-r";
                  const on = opt.value === abSpaceVariant;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      className={`px-2 py-0.5 ${round} ${
                        on
                          ? "bg-[var(--panel-3)] font-semibold text-[var(--ink)]"
                          : "bg-[var(--panel-2)] text-[var(--muted)]"
                      }`}
                      onClick={() => pickAbSpaceVariant(opt.value)}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
          {abKind === "matrix" ? (
            <>
              {spatialToggle}
              {narrToggle(matrixNarrative, pickMatrixNarrative)}
            </>
          ) : null}
        </>
      ) : isBalancedFamily ? (
        balancedComboToggles
      ) : hasVariants ? (
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-[var(--muted)]">子布局</span>
          <div className="flex rounded text-[11px] ring-1 ring-[var(--line)]">
            {family.variants.map((v, i) => {
              const round =
                i === 0
                  ? "rounded-l"
                  : i === family.variants.length - 1
                    ? "rounded-r"
                    : "";
              const active = v.id === value;
              return (
                <button
                  key={v.id}
                  type="button"
                  title={LAYOUT_TEMPLATES[v.id].hint}
                  className={`px-2 py-0.5 ${round} ${
                    active
                      ? "bg-[var(--panel-3)] font-semibold text-[var(--ink)]"
                      : "bg-[var(--panel-2)] text-[var(--muted)]"
                  }`}
                  onClick={() => onChange(v.id)}
                >
                  {v.label}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <PortalTip
        open={Boolean(modeTip)}
        anchor={modeTip?.el ?? null}
        width={220}
      >
        {modeTip ? (
          <div
            id={`${tipId}-mode`}
            className="px-2.5 py-2 text-[10px] leading-snug text-[var(--ink)]"
          >
            <div className="mb-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
              {modeTip.family.labelZh}
            </div>
            {modeTip.family.hint}
            {modeTip.family.variants.length > 1 ? (
              <p className="mt-1 text-[9px] text-[var(--muted)]">
                {modeTip.family.variants.length} 个子布局可另选
              </p>
            ) : null}
          </div>
        ) : null}
      </PortalTip>

      {reason ? (
        <span
          ref={reasonRef}
          className="inline-flex max-w-[220px] cursor-default items-center"
          onMouseEnter={() => setReasonOpen(true)}
          onMouseLeave={() => setReasonOpen(false)}
          onFocus={() => setReasonOpen(true)}
          onBlur={() => setReasonOpen(false)}
          tabIndex={0}
          aria-describedby={reasonOpen ? `${tipId}-reason` : undefined}
        >
          <span className="truncate rounded px-1.5 py-0.5 text-[10px] text-[var(--muted)] ring-1 ring-transparent transition hover:bg-[var(--panel-2)] hover:ring-[var(--line)]">
            {pinned
              ? "已手选"
              : `推荐 · ${recFamily.shortLabel}${
                  recFamily.variants.length > 1 && rec !== recFamily.defaultId
                    ? `/${LAYOUT_TEMPLATES[rec].shortLabel}`
                    : ""
                }`}
          </span>
        </span>
      ) : null}

      <PortalTip
        open={Boolean(reason) && reasonOpen}
        anchor={reasonRef.current}
        width={320}
      >
        <div id={`${tipId}-reason`} className="p-3">
          <div className="mb-1.5 flex items-center justify-between gap-2 border-b border-[var(--line)] pb-1.5">
            <span className="text-[11px] font-semibold text-[var(--ink)]">
              {pinned
                ? "当前为手选布局"
                : `推荐：${recFamily.labelZh}${
                    recFamily.variants.length > 1
                      ? ` · ${
                          recFamily.variants.find((v) => v.id === rec)?.label ??
                          LAYOUT_TEMPLATES[rec].shortLabel
                        }`
                      : ""
                  }`}
            </span>
            <span className="rounded bg-[var(--panel-3)] px-1.5 py-px text-[9px] text-[var(--muted)]">
              {pinned ? "手选覆盖" : sourceLabel(source)}
            </span>
          </div>
          {pinned ? (
            <div className="text-[11px] leading-relaxed text-[var(--ink)]">
              你已手动指定工作模式，暂时不再跟随系统推荐。切换时间片、任务或
              A/B 侧后会重新按推荐更新。
              {hasVariants ? (
                <p className="mt-1 text-[var(--muted)]">
                  当前子布局：{activeVariantLabel}
                </p>
              ) : null}
              {reason ? (
                <p className="mt-1.5 text-[var(--muted)]">
                  原推荐摘要：{reason}
                </p>
              ) : null}
            </div>
          ) : tipLines.length ? (
            <div className="space-y-1.5 text-[11px] leading-relaxed text-[var(--ink)]">
              {tipLines.map((line) => {
                const split = line.match(/^([^：:]+)[：:](.*)$/);
                if (!split) {
                  return <p key={line}>{line}</p>;
                }
                return (
                  <p key={line}>
                    <span className="font-medium text-[var(--accent)]">
                      {split[1]}
                    </span>
                    <span className="text-[var(--muted)]"> · </span>
                    <span>{split[2].trim()}</span>
                  </p>
                );
              })}
            </div>
          ) : (
            <p className="text-[11px] text-[var(--muted)]">
              暂无更详细的选用说明。
            </p>
          )}
        </div>
      </PortalTip>
    </div>
  );
}
