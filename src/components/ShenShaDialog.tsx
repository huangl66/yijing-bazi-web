import * as React from "react";

import { getShenShaDetail, type ShenShaDetail } from "../lib/shensha_details";

export interface ShenShaDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shenShaName: string | null;
}

function luckBadgeClass(luck: ShenShaDetail["luck"]) {
  switch (luck) {
    case "吉":
      return "bg-emerald-600/15 text-emerald-200 ring-1 ring-emerald-500/30";
    case "凶":
      return "bg-rose-600/15 text-rose-200 ring-1 ring-rose-500/30";
    default:
      return "bg-sky-600/15 text-sky-200 ring-1 ring-sky-500/30";
  }
}

export function ShenShaDialog(props: ShenShaDialogProps) {
  const { open, onOpenChange, shenShaName } = props;

  const detail = React.useMemo(() => {
    if (!shenShaName) return null;
    return getShenShaDetail(shenShaName);
  }, [shenShaName]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label={detail?.name ?? shenShaName ?? "神煞详解"}
      onMouseDown={(e) => {
        // 点击遮罩关闭（仅当点到遮罩本身）
        if (e.target === e.currentTarget) onOpenChange(false);
      }}
    >
      {/* overlay */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />

      {/* panel */}
      <div className="relative mx-auto flex h-full max-w-3xl items-center justify-center p-4">
        <div className="w-full overflow-hidden rounded-2xl border border-white/10 bg-zinc-950 shadow-2xl">
          <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate text-lg font-semibold text-zinc-100">
                  {detail?.name ?? shenShaName ?? "神煞"}
                </h3>
                {detail?.luck ? (
                  <span
                    className={
                      "inline-flex items-center rounded-full px-2 py-0.5 text-xs " +
                      luckBadgeClass(detail.luck)
                    }
                  >
                    {detail.luck}
                  </span>
                ) : null}
              </div>
              {detail?.summary ? (
                <p className="mt-1 text-sm text-zinc-300">{detail.summary}</p>
              ) : null}
            </div>

            <button
              className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-zinc-200 hover:bg-white/10"
              onClick={() => onOpenChange(false)}
            >
              关闭
            </button>
          </div>

          <div className="max-h-[70vh] overflow-auto px-5 py-4">
            {!detail ? (
              <div className="space-y-3">
                <p className="text-sm text-zinc-300">
                  暂无该神煞的详解词条：
                  <span className="font-semibold text-zinc-100">{shenShaName}</span>
                </p>
                <p className="text-xs leading-relaxed text-zinc-400">
                  你可以把你希望补充的口径/门派或释义发我，我会把它补进词典里。
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {detail.aliases?.length ? (
                  <div className="text-xs text-zinc-400">
                    别名：{detail.aliases.join("、")}
                  </div>
                ) : null}

                <Section title="含义">{renderList(detail.meaning)}</Section>
                <Section title="常见应象（偏吉）">{renderList(detail.good)}</Section>
                <Section title="常见风险（偏凶）">{renderList(detail.risk)}</Section>
                <Section title="使用提醒">{renderList(detail.tips)}</Section>

                <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-100">
                  <div className="font-semibold">提示</div>
                  <div className="mt-1">
                    神煞只作“辅助观察”，最终仍以四柱旺衰、格局、用神与行运为准。
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Section(props: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 text-sm font-semibold text-zinc-100">{props.title}</div>
      <div className="text-sm text-zinc-300">{props.children}</div>
    </div>
  );
}

function renderList(items: string[]) {
  if (!items?.length) return <div className="text-sm text-zinc-400">（暂无）</div>;
  return (
    <ul className="list-disc space-y-1 pl-5">
      {items.map((t, idx) => (
        <li key={idx} className="leading-relaxed">
          {t}
        </li>
      ))}
    </ul>
  );
}
