/*
  专业细盘（版本B）
  目标：尽量贴近用户提供的“大师八字-专业细盘”布局与信息密度
*/

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { BaZiResult, SiZhuPillar } from "@/lib/bazi";

const PILLAR_COLORS = {
  year: "text-red-400",
  month: "text-orange-400",
  day: "text-blue-400",
  time: "text-orange-400",
  ming: "text-green-400",
  shen: "text-amber-300",
  taiyuan: "text-orange-300",
  taixi: "text-amber-400",
} as const;

type ColKey = keyof typeof PILLAR_COLORS;

function pick(siZhu: SiZhuPillar[], label: SiZhuPillar["label"]) {
  return siZhu.find((x) => x.label === label);
}

function lines(items?: string[]) {
  const l = (items ?? []).filter(Boolean);
  return l.length ? l : ["—"];
}

export default function BaziPlatePro({
  result,
  onShenShaClick,
}: {
  result: BaZiResult;
  onShenShaClick?: (name: string) => void;
}) {
  const cols: Array<{ key: ColKey; title: string; p?: SiZhuPillar }> = [
    { key: "year", title: "年柱", p: pick(result.siZhu, "年柱") },
    { key: "month", title: "月柱", p: pick(result.siZhu, "月柱") },
    { key: "day", title: "日柱", p: pick(result.siZhu, "日柱") },
    { key: "time", title: "时柱", p: pick(result.siZhu, "时柱") },
    { key: "ming", title: "命宫", p: pick(result.siZhu, "命宫") },
    { key: "shen", title: "身宫", p: pick(result.siZhu, "身宫") },
    { key: "taiyuan", title: "胎元", p: pick(result.siZhu, "胎元") },
    { key: "taixi", title: "胎息", p: pick(result.siZhu, "胎息") },
  ];

  return (
    <div className="rounded-xl border border-border/60 bg-background/15 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>阳历：{result.solar.ymdHms}</span>
          <span className="opacity-50">|</span>
          <span>
            农历：{result.lunar.monthCn}月{result.lunar.dayCn} {result.lunar.hourCn}时{result.lunar.isLeapMonth ? "（闰）" : ""}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="border-border/70">
            起运：出生后{result.qiYun.startYear}年{result.qiYun.startMonth}月{result.qiYun.startDay}日{result.qiYun.startHour}时
          </Badge>
          <Badge variant="outline" className="border-border/70">
            {result.qiYun.forward ? "顺" : "逆"}行大运
          </Badge>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[1080px]">
          <div className="grid grid-cols-[96px_repeat(8,1fr)] border border-border/60">
            <div className="border-b border-r border-border/60 bg-card/40 p-3 text-sm font-semibold">类别</div>
            {cols.map((c) => (
              <div key={c.key} className="border-b border-border/60 bg-card/30 p-3 text-center text-sm font-semibold">
                {c.title}
              </div>
            ))}

            {/* 主星 */}
            <div className="border-r border-border/60 bg-card/40 p-3 text-sm text-muted-foreground">主星</div>
            {cols.map((c) => (
              <div key={c.key + "zs"} className="p-3 text-center text-sm">
                {c.p?.shiShenGan || (c.p?.label === "日柱" ? (result.input.gender === "male" ? "元男" : "元女") : "—")}
              </div>
            ))}

            {/* 天干 */}
            <div className="border-t border-r border-border/60 bg-card/40 p-3 text-sm text-muted-foreground">天干</div>
            {cols.map((c) => (
              <div key={c.key + "tg"} className="border-t border-border/60 p-3 text-center">
                <div className={cn("font-display text-5xl leading-none", PILLAR_COLORS[c.key])}>{c.p?.gan ?? "—"}</div>
              </div>
            ))}

            {/* 地支 */}
            <div className="border-t border-r border-border/60 bg-card/40 p-3 text-sm text-muted-foreground">地支</div>
            {cols.map((c) => (
              <div key={c.key + "dz"} className="border-t border-border/60 p-3 text-center">
                <div className={cn("font-display text-5xl leading-none", PILLAR_COLORS[c.key])}>{c.p?.zhi ?? "—"}</div>
              </div>
            ))}

            {/* 藏干 */}
            <div className="border-t border-r border-border/60 bg-card/40 p-3 text-sm text-muted-foreground">藏干</div>
            {cols.map((c) => (
              <div key={c.key + "cg"} className="border-t border-border/60 p-3">
                <div className="space-y-1 text-center text-sm">
                  {lines(
                    c.p?.hideGan?.map((g, i) => `${g}${c.p?.shiShenZhi?.[i] ?? ""}`),
                  ).map((x) => (
                    <div key={x}>{x}</div>
                  ))}
                </div>
              </div>
            ))}

            {/* 星运（按日干推） */}
            <div className="border-t border-r border-border/60 bg-card/40 p-3 text-sm text-muted-foreground">星运</div>
            {cols.map((c) => (
              <div key={c.key + "xy"} className="border-t border-border/60 p-3 text-center text-sm">
                {c.p?.diShi || "—"}
              </div>
            ))}

            {/* 自坐（按本柱天干推） */}
            <div className="border-t border-r border-border/60 bg-card/40 p-3 text-sm text-muted-foreground">自坐</div>
            {cols.map((c) => (
              <div key={c.key + "zz"} className="border-t border-border/60 p-3 text-center text-sm">
                {c.p?.ziZuo || "—"}
              </div>
            ))}

            {/* 空亡 */}
            <div className="border-t border-r border-border/60 bg-card/40 p-3 text-sm text-muted-foreground">空亡</div>
            {cols.map((c) => (
              <div key={c.key + "kw"} className="border-t border-border/60 p-3 text-center text-sm">
                {c.p?.xunKong || "—"}
              </div>
            ))}

            {/* 纳音 */}
            <div className="border-t border-r border-border/60 bg-card/40 p-3 text-sm text-muted-foreground">纳音</div>
            {cols.map((c) => (
              <div key={c.key + "ny"} className="border-t border-border/60 p-3 text-center text-sm">
                {c.p?.naYin || "—"}
              </div>
            ))}

            {/* 神煞 */}
            <div className="border-t border-r border-border/60 bg-card/40 p-3 text-sm text-muted-foreground">神煞</div>
            {cols.map((c) => (
              <div key={c.key + "ss"} className="border-t border-border/60 p-3">
                <div className="space-y-1 text-center text-sm text-muted-foreground">
                  {lines(c.p?.shenSha).map((x) => {
                    const disabled = x === "—" || !onShenShaClick;
                    return disabled ? (
                      <div key={x}>{x}</div>
                    ) : (
                      <button
                        key={x}
                        className="w-full rounded-md px-2 py-1 text-muted-foreground transition hover:bg-primary/10 hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
                        onClick={() => onShenShaClick(x)}
                      >
                        {x}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-2 text-xs text-muted-foreground">
        注：此“专业细盘”版参考截图结构实现；少数行（如真太阳时、部分特殊神煞）后续可按你指定口径继续补充。
      </div>
    </div>
  );
}
