import { Badge } from "@/components/ui/badge";
import type { BaZiResult } from "@/lib/bazi";
import { buildReportDocStyleMd } from "@/lib/report_doc_style";
import { cn } from "@/lib/utils";
import { Streamdown } from "streamdown";

export default function BaziReportV2({
  result,
  className,
}: {
  result: BaZiResult;
  className?: string;
}) {
  const reportMd = buildReportDocStyleMd(result);

  return (
    <section className={cn("rounded-2xl border border-border/60 bg-background/10", className)}>
      {/* 封面/抬头 */}
      <div className="relative overflow-hidden rounded-2xl border-b border-border/60 bg-card/40 px-6 py-6">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />

        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="text-xs text-muted-foreground">易学学习版 · 八字详批</div>
            <h2 className="font-display mt-2 text-3xl md:text-4xl">八字详批报告</h2>
            <div className="mt-2 text-sm text-muted-foreground">（V2 · 11维度专家口径）</div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="border-primary/70 text-primary">
              离线生成
            </Badge>
            <Badge variant="secondary" className="bg-secondary/60">
              {result.solar.ymdHms}
            </Badge>
          </div>
        </div>

        {/* 基础信息 */}
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <InfoRow label="性别" value={result.input.gender === "male" ? "男" : "女"} />
          <InfoRow label="历法" value={result.input.calendarType === "solar" ? "公历（阳历）" : "农历"} />
          <InfoRow label="阳历" value={result.solar.ymdHms} />
          <InfoRow
            label="农历"
            value={`${result.lunar.monthCn}月${result.lunar.dayCn} ${result.lunar.hourCn}时${result.lunar.isLeapMonth ? "（闰）" : ""}`}
          />
          <InfoRow label="起运" value={`出生后${result.qiYun.startYear}年${result.qiYun.startMonth}月${result.qiYun.startDay}日${result.qiYun.startHour}时`} />
          <InfoRow label="行运" value={`${result.qiYun.forward ? "顺" : "逆"}行大运`} />
        </div>
      </div>

      {/* 正文 */}
      <div className="px-6 py-6">
        {/* 目录（轻量） */}
        <div className="rounded-xl border border-border/60 bg-card/20 px-4 py-3">
          <div className="text-sm font-semibold">目录</div>
          <div className="mt-2 grid gap-1 text-sm text-muted-foreground md:grid-cols-2">
            {[
              "1 用神参考",
              "2 日柱分析",
              "3 生肖个性",
              "4 五行之性",
              "5 性格分析",
              "6 爱情分析",
              "7 事业分析",
              "8 财运分析",
              "9 健康分析",
              "10 凶祸分析",
              "11 综合分析",
            ].map((t) => (
              <div key={t}>{t}</div>
            ))}
          </div>
        </div>

        <div className="mt-6 rounded-2xl border border-border/60 bg-zinc-950/40 px-5 py-5">
          {/* Streamdown + md class 让排版更像“报告” */}
          <div className="md">
            <Streamdown>{reportMd}</Streamdown>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-100">
          <div className="font-semibold">免责声明</div>
          <div className="mt-1">本报告用于传统文化学习与娱乐参考，不构成任何医疗、法律或投资建议。</div>
        </div>
      </div>
    </section>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-background/10 px-4 py-2">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-sm text-zinc-100">{value}</div>
    </div>
  );
}
