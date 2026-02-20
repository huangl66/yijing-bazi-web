/*
  UI style reminder: "玄墨金箔 · 卦象符印"
  - 强对比暗底 + 金色高亮
  - 版式：左侧输入符箓，右侧排盘结果（分栏、可点击）
  - 细节：噪点纹理 + 卦线网格
*/

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { cn } from "@/lib/utils";
import { computeBaZi, type BaZiResult, type BirthInput, type CalendarType, type Gender } from "@/lib/bazi";
import BaziPlatePro from "@/components/BaziPlatePro";
import { ShenShaDialog } from "@/components/ShenShaDialog";
import { buildMingLiJieDuMd } from "@/lib/mingli_attachment_style";
import { relToShiShen } from "@/lib/interpretation";
import { Streamdown } from "streamdown";
import { Lunar } from "lunar-javascript";

interface HomeProps {
  targetSection?: string;
}

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1);
const DAYS_30 = Array.from({ length: 30 }, (_, i) => i + 1);
const HOURS = Array.from({ length: 24 }, (_, i) => i);

function safeNumber(v: string, fallback: number) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

const PILLAR_COLORS = {
  year: "text-blue-400",
  month: "text-amber-400",
  day: "text-orange-400",
  time: "text-red-400",
} as const;

type PillarKey = keyof typeof PILLAR_COLORS;

function prettyZangGan(p: any) {
  const hide: string[] = p.hideGan ?? [];
  const ss: string[] = p.shiShenZhi ?? [];
  if (hide.length === 0) return ["—"];
  return hide.map((g, i) => `${g}${ss[i] ?? ""}`);
}

function prettyShenSha(p: any) {
  const l: string[] = p.shenSha ?? [];
  return l.length ? l : ["—"];
}

function Pillar({ label, ganZhi, naYin, colorKey }: { label: string; ganZhi: string; naYin?: string; colorKey: PillarKey }) {
  return (
    <div className="rounded-xl border border-border/60 bg-card/60 p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 flex items-end gap-2">
        <div className={cn("font-display text-3xl leading-none", PILLAR_COLORS[colorKey])}>{ganZhi}</div>
        {naYin ? <Badge variant="secondary" className="bg-secondary/70">{naYin}</Badge> : null}
      </div>
    </div>
  );
}

export default function Home({ targetSection }: HomeProps) {
  useEffect(() => {
    if (targetSection) {
      document.getElementById(targetSection)?.scrollIntoView({ behavior: "smooth" });
    }
  }, [targetSection]);

  // 输入（默认给一个可演示的日期）
  const [calendarType, setCalendarType] = useState<CalendarType>("solar");
  const [gender, setGender] = useState<Gender>("male");

  const [solarDate, setSolarDate] = useState(() => "1990-01-01");
  const [solarTime, setSolarTime] = useState(() => "12:00");

  const [lunarYear, setLunarYear] = useState(() => 1990);
  const [lunarMonth, setLunarMonth] = useState(() => 1);
  const [lunarDay, setLunarDay] = useState(() => 1);
  const [lunarHour, setLunarHour] = useState(() => 12);
  const [lunarMinute, setLunarMinute] = useState(() => 0);
  const [isLeapMonth, setIsLeapMonth] = useState(false);

  const [selectedDaYunIndex, setSelectedDaYunIndex] = useState(0);
  const [selectedLiuNianYear, setSelectedLiuNianYear] = useState<number | null>(null);
  const [selectedLiuYueIndex, setSelectedLiuYueIndex] = useState<number>(0);
  const [showExtCols, setShowExtCols] = useState(false);

  // 神煞弹窗
  const [shenShaDialogOpen, setShenShaDialogOpen] = useState(false);
  const [selectedShenShaName, setSelectedShenShaName] = useState<string | null>(null);

  const [result, setResult] = useState<BaZiResult | null>(null);

  const birthInput: BirthInput | null = useMemo(() => {
    try {
      if (calendarType === "solar") {
        const [y, m, d] = solarDate.split("-").map((x) => safeNumber(x, 0));
        const [hh, mm] = solarTime.split(":").map((x) => safeNumber(x, 0));
        if (!y || !m || !d) return null;
        return {
          calendarType,
          year: y,
          month: m,
          day: d,
          hour: hh,
          minute: mm,
          gender,
        };
      }
      return {
        calendarType,
        year: lunarYear,
        month: lunarMonth,
        day: lunarDay,
        hour: lunarHour,
        minute: lunarMinute,
        isLeapMonth,
        gender,
      };
    } catch {
      return null;
    }
  }, [calendarType, gender, solarDate, solarTime, lunarYear, lunarMonth, lunarDay, lunarHour, lunarMinute, isLeapMonth]);

  function openShenSha(name: string) {
    if (!name || name === "—") return;
    setSelectedShenShaName(name);
    setShenShaDialogOpen(true);
  }

  function getCurrentLunarMonthIndexShanghai() {
    try {
      // 以 Asia/Shanghai 时区取“当前日期”
      const now = new Date();
      const str = now.toLocaleString("sv-SE", { timeZone: "Asia/Shanghai" });
      // sv-SE: YYYY-MM-DD HH:mm:ss
      const iso = str.replace(" ", "T");
      const dt = new Date(iso);
      const lunar = Lunar.fromDate(dt);
      const m = lunar.getMonth(); // 1-12
      return Math.max(0, Math.min(11, (m ?? 1) - 1));
    } catch {
      return 0;
    }
  }

  function onCompute() { 
    if (!birthInput) {
      toast.error("请输入完整的出生时间");
      return;
    }

    try {
      // 1) 先计算一次，用于拿到完整大运列表
      const r0 = computeBaZi(birthInput, {
        selectedDaYunIndex: 0,
      });

      // 2) 默认大运/流年：对齐“当前日期（上海时区）”所在年份
      const nowYear = (() => {
        try {
          const str = new Date().toLocaleString("sv-SE", { timeZone: "Asia/Shanghai" });
          return Number(str.slice(0, 4));
        } catch {
          return new Date().getFullYear();
        }
      })();

      const matchedDaYunIndex = Math.max(
        0,
        r0.daYun.findIndex((d) => nowYear >= d.startYear && nowYear <= d.endYear),
      );

      // 3) 按“当前大运 + 当前年份”重新计算，确保流年/流月对齐当下
      const r = computeBaZi(birthInput, {
        selectedDaYunIndex: matchedDaYunIndex,
        selectedLiuNianYear: nowYear,
      });

      setSelectedDaYunIndex(matchedDaYunIndex);
      setResult(r);

      const currentYearInList = r.liuNian.some((x) => x.year === nowYear);
      setSelectedLiuNianYear(currentYearInList ? nowYear : (r.liuNian[0]?.year ?? null));

      // 默认流月：对齐当前农历月份
      setSelectedLiuYueIndex(getCurrentLunarMonthIndexShanghai());

      toast.success("排盘完成");
    } catch (e: any) {
      toast.error(e?.message || "排盘失败，请检查输入");
    }
  }

  // result 变化时，确保索引不越界
  useEffect(() => {
    if (!result) return;
    setSelectedDaYunIndex((idx) => Math.min(Math.max(idx, 0), Math.max(result.daYun.length - 1, 0)));
  }, [result]);

  const heroSubtitle = "输入出生时间，生成八字四柱、大运流年流月，并在下方展示命理解读（附件模板风格）。";

  // 解决：某些 Markdown 渲染组件存在内部缓存，导致内容不随 result 刷新。
  // 这里显式 useMemo + key 绑定到“八字签名”，确保每次起盘都会重建解读视图。
  const mingLiMd = useMemo(() => {
    if (!result) return "";
    return buildMingLiJieDuMd(result, {
      selectedDaYunIndex,
      selectedLiuNianYear: selectedLiuNianYear ?? undefined,
      selectedLiuYueIndex,
    });
  }, [result, selectedDaYunIndex, selectedLiuNianYear, selectedLiuYueIndex]);

  const mingLiKey = useMemo(() => {
    if (!result) return "mingli-none";
    const baziSig = result.siZhu?.map((p) => p.ganZhi).join("|") ?? "";
    return `${result.solar.ymdHms}|${baziSig}`;
  }, [result]);

  return (
    <div className="min-h-screen">
      {/* 背景：噪点 + 卦线 */}
      {/* 浅色背景：宣纸纹理 + 极淡网格（移动端更易读） */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 opacity-100"
        style={{
          backgroundImage:
            "radial-gradient(circle at 12% 18%, rgba(245, 158, 11, 0.08), transparent 44%), radial-gradient(circle at 82% 28%, rgba(245, 158, 11, 0.05), transparent 48%), radial-gradient(circle at 65% 85%, rgba(245, 158, 11, 0.04), transparent 55%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 opacity-25"
        style={{
          backgroundImage:
            "url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22240%22 height=%22240%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.55%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22240%22 height=%22240%22 filter=%22url(%23n)%22 opacity=%220.18%22/%3E%3C/svg%3E')",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 opacity-20"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(24,24,27,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(24,24,27,0.06) 1px, transparent 1px)",
          backgroundSize: "52px 52px",
        }}
      />

      <main className="relative mx-auto max-w-7xl px-4 pb-16 pt-10 md:px-8">
        <motion.header
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8"
        >
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/40 px-3 py-1 text-xs text-muted-foreground">
                <span className="h-2 w-2 rounded-full bg-primary" />
                离线计算 · 不上传出生信息
              </div>
              <h1 className="font-display mt-3 text-4xl leading-tight md:text-6xl">
                易经八字排盘
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground md:text-base">
                {heroSubtitle}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="bg-primary/15 text-foreground border border-primary/60">Beta</Badge>
              <Badge variant="secondary" className="bg-secondary/60">Asia/Shanghai</Badge>
            </div>
          </div>
        </motion.header>

        <div className="grid gap-6 lg:grid-cols-[420px_1fr]">
          {/* 左：输入 */}
          <Card className="relative overflow-hidden border-border/60 bg-card/40 p-5">
            <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-primary/10 blur-3xl" />
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-muted-foreground">起盘</div>
                <div className="font-display text-2xl">输入生辰</div>
              </div>
              <Badge variant="outline" className="border-border/70">四柱 · 大运 · 流年 · 流月</Badge>
            </div>

            <Separator className="my-4 bg-border/60" />

            <div className="space-y-5">
              <div className="space-y-2">
                <Label>历法</Label>
                <RadioGroup
                  value={calendarType}
                  onValueChange={(v) => setCalendarType(v as CalendarType)}
                  className="grid grid-cols-2 gap-2"
                >
                  <label
                    className={cn(
                      "flex cursor-pointer items-center gap-2 rounded-xl border border-border/60 bg-background/20 px-3 py-2",
                      calendarType === "solar" && "border-primary/50 bg-primary/10",
                    )}
                  >
                    <RadioGroupItem value="solar" id="solar" />
                    <span className="text-sm">公历（阳历）</span>
                  </label>
                  <label
                    className={cn(
                      "flex cursor-pointer items-center gap-2 rounded-xl border border-border/60 bg-background/20 px-3 py-2",
                      calendarType === "lunar" && "border-primary/50 bg-primary/10",
                    )}
                  >
                    <RadioGroupItem value="lunar" id="lunar" />
                    <span className="text-sm">农历（含闰月）</span>
                  </label>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Label>性别（用于大运顺逆）</Label>
                <RadioGroup
                  value={gender}
                  onValueChange={(v) => setGender(v as Gender)}
                  className="grid grid-cols-2 gap-2"
                >
                  <label className={cn("flex cursor-pointer items-center gap-2 rounded-xl border border-border/60 bg-background/20 px-3 py-2", gender === "male" && "border-primary/50 bg-primary/10")}>
                    <RadioGroupItem value="male" id="male" />
                    <span className="text-sm">男</span>
                  </label>
                  <label className={cn("flex cursor-pointer items-center gap-2 rounded-xl border border-border/60 bg-background/20 px-3 py-2", gender === "female" && "border-primary/50 bg-primary/10")}>
                    <RadioGroupItem value="female" id="female" />
                    <span className="text-sm">女</span>
                  </label>
                </RadioGroup>
              </div>

              {calendarType === "solar" ? (
                <div className="grid gap-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>出生日期</Label>
                      <Input type="date" value={solarDate} onChange={(e) => setSolarDate(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label>出生时间</Label>
                      <Input type="time" value={solarTime} onChange={(e) => setSolarTime(e.target.value)} />
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    提示：默认按中国时区（UTC+8）理解输入时间。
                  </div>
                </div>
              ) : (
                <div className="grid gap-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>农历年</Label>
                      <Input
                        inputMode="numeric"
                        value={String(lunarYear)}
                        onChange={(e) => setLunarYear(safeNumber(e.target.value, lunarYear))}
                        placeholder="如 1990"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>闰月</Label>
                      <div className="flex h-10 items-center justify-between rounded-xl border border-border/60 bg-background/20 px-3">
                        <span className="text-sm text-muted-foreground">本月为闰月</span>
                        <Switch checked={isLeapMonth} onCheckedChange={setIsLeapMonth} />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>农历月</Label>
                      <Select value={String(lunarMonth)} onValueChange={(v) => setLunarMonth(Number(v))}>
                        <SelectTrigger>
                          <SelectValue placeholder="选择月份" />
                        </SelectTrigger>
                        <SelectContent>
                          {MONTHS.map((m) => (
                            <SelectItem key={m} value={String(m)}>
                              {m} 月
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>农历日</Label>
                      <Select value={String(lunarDay)} onValueChange={(v) => setLunarDay(Number(v))}>
                        <SelectTrigger>
                          <SelectValue placeholder="选择日期" />
                        </SelectTrigger>
                        <SelectContent>
                          {DAYS_30.map((d) => (
                            <SelectItem key={d} value={String(d)}>
                              {d}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>时（0-23）</Label>
                      <Select value={String(lunarHour)} onValueChange={(v) => setLunarHour(Number(v))}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {HOURS.map((h) => (
                            <SelectItem key={h} value={String(h)}>
                              {String(h).padStart(2, "0")}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>分</Label>
                      <Input
                        inputMode="numeric"
                        value={String(lunarMinute)}
                        onChange={(e) => setLunarMinute(Math.min(59, Math.max(0, safeNumber(e.target.value, lunarMinute))))}
                      />
                    </div>
                  </div>

                  <div className="text-xs text-muted-foreground">
                    注：农历日/闰月合法性将由算法校验；若输入无效会提示错误。
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <Button onClick={onCompute} className="font-semibold">
                  生成排盘
                </Button>
                <Button
                  variant="outline"
                  className="border-border/70 bg-background/20"
                  onClick={() => {
                    setResult(null);
                    setSelectedDaYunIndex(0);
                    setSelectedLiuNianYear(null);
                    toast("已清空结果");
                  }}
                >
                  清空
                </Button>
              </div>

              <div className="rounded-xl border border-border/60 bg-background/20 p-3 text-xs text-muted-foreground">
                <div className="font-semibold text-foreground">免责声明</div>
                <div className="mt-1 leading-relaxed">
                  本工具用于传统文化学习与娱乐参考，不构成任何医疗、法律或投资建议。
                </div>
              </div>
            </div>
          </Card>

          {/* 右：结果 */}
          <div className="space-y-6">
            <Card className="border-border/60 bg-card/40 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm text-muted-foreground">排盘结果</div>
                  <div className="font-display text-2xl">四柱 · 大运 · 流年 · 流月</div>
                </div>
                {result ? (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Badge variant="secondary" className="bg-secondary/60">公历：{result.solar.ymdHms}</Badge>
                    <Badge variant="secondary" className="bg-secondary/60">农历：{result.lunar.monthCn}月{result.lunar.dayCn} {result.lunar.hourCn}时</Badge>
                    {result.lunar.isLeapMonth ? <Badge variant="outline" className="border-primary/50 text-primary">闰月</Badge> : null}
                  </div>
                ) : (
                  <Badge variant="outline" className="border-border/70">尚未起盘</Badge>
                )}
              </div>

              <Separator className="my-4 bg-border/60" />

              {!result ? (
                <div className="rounded-2xl border border-dashed border-border/60 bg-background/15 p-10 text-center">
                  <div className="font-display text-3xl">先起一盘</div>
                  <div className="mt-2 text-sm text-muted-foreground">左侧输入出生时间，点击“生成排盘”。</div>
                </div>
              ) : (
                <Tabs defaultValue="plateA" className="w-full">
                  <TabsList className="bg-background/20">
                    <TabsTrigger value="plateA">排盘A（附件版）</TabsTrigger>
                    <TabsTrigger value="plateB">排盘B（专业细盘）</TabsTrigger>
                  </TabsList>

                  <TabsContent value="plateA" className="mt-4">
                    <div className="space-y-4">
                      {(() => {
                    const pillarsBasic = [
                      { key: "year" as const, title: "年柱", p: result.siZhu.find((x) => x.label === "年柱") },
                      { key: "month" as const, title: "月柱", p: result.siZhu.find((x) => x.label === "月柱") },
                      { key: "day" as const, title: "日柱", p: result.siZhu.find((x) => x.label === "日柱") },
                      { key: "time" as const, title: "时柱", p: result.siZhu.find((x) => x.label === "时柱") },
                    ];
                    const pillarsExt = [
                      { key: "year" as const, title: "年柱", p: result.siZhu.find((x) => x.label === "年柱") },
                      { key: "month" as const, title: "月柱", p: result.siZhu.find((x) => x.label === "月柱") },
                      { key: "day" as const, title: "日柱", p: result.siZhu.find((x) => x.label === "日柱") },
                      { key: "time" as const, title: "时柱", p: result.siZhu.find((x) => x.label === "时柱") },
                      { key: "month" as const, title: "命宫", p: result.siZhu.find((x) => x.label === "命宫") },
                      { key: "time" as const, title: "身宫", p: result.siZhu.find((x) => x.label === "身宫") },
                      { key: "day" as const, title: "胎元", p: result.siZhu.find((x) => x.label === "胎元") },
                      { key: "year" as const, title: "胎息", p: result.siZhu.find((x) => x.label === "胎息") },
                    ];
                    const pillars = showExtCols ? pillarsExt : pillarsBasic;
                    const dayGan = pillarsBasic[2]?.p?.gan;
                    return (
                      <>
                        <div className="rounded-xl border border-border/60 bg-background/15 p-4">
                          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                              <span>阳历：{result.solar.ymdHms}</span>
                              <span className="opacity-50">|</span>
                              <span>农历：{result.lunar.monthCn}月{result.lunar.dayCn} {result.lunar.hourCn}时{result.lunar.isLeapMonth ? "（闰）" : ""}</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <div className="flex items-center gap-2 rounded-xl border border-border/60 bg-background/10 px-3 py-2">
                                <span className="text-xs text-muted-foreground">扩展列</span>
                                <Switch checked={showExtCols} onCheckedChange={setShowExtCols} />
                              </div>
                              <Badge variant="outline" className="border-border/70">起运：出生后{result.qiYun.startYear}年{result.qiYun.startMonth}月{result.qiYun.startDay}日{result.qiYun.startHour}时</Badge>
                              <Badge variant="outline" className="border-border/70">{result.qiYun.forward ? "顺" : "逆"}行大运</Badge>
                            </div>
                          </div>

                          <div className="overflow-x-auto">
                            <div className="min-w-[860px]">
                              <div className="grid grid-cols-[96px_repeat(4,1fr)] border border-border/60">
                                <div className="border-b border-r border-border/60 bg-card/40 p-3 text-sm font-semibold">类别</div>
                                {pillars.map((it) => (
                                  <div key={it.key} className="border-b border-border/60 bg-card/30 p-3 text-center text-sm font-semibold">
                                    {it.title}
                                  </div>
                                ))}

                                {/* 主星 */}
                                <div className="border-r border-border/60 bg-card/40 p-3 text-sm text-muted-foreground">主星</div>
                                {pillars.map((it, idx) => {
                                  const p = it.p;
                                  const v = !p
                                    ? "—"
                                    : p.label === "日柱"
                                      ? (result.input.gender === "male" ? "元男" : "元女")
                                      : (p.shiShenGan || relToShiShen(dayGan || "", p.gan) || "—");
                                  return (
                                    <div key={it.title} className="border-border/60 p-3 text-center text-sm">{v}</div>
                                  );
                                })}

                                {/* 天干 */}
                                <div className="border-t border-r border-border/60 bg-card/40 p-3 text-sm text-muted-foreground">天干</div>
                                {pillars.map((it) => (
                                  <div key={it.title} className="border-t border-border/60 p-3 text-center">
                                    <div className={cn("font-display text-5xl leading-none", PILLAR_COLORS[it.key])}>{it.p?.gan ?? "—"}</div>
                                  </div>
                                ))}

                                {/* 地支 */}
                                <div className="border-t border-r border-border/60 bg-card/40 p-3 text-sm text-muted-foreground">地支</div>
                                {pillars.map((it) => (
                                  <div key={it.title} className="border-t border-border/60 p-3 text-center">
                                    <div className={cn("font-display text-5xl leading-none", PILLAR_COLORS[it.key])}>{it.p?.zhi ?? "—"}</div>
                                  </div>
                                ))}

                                {/* 藏干 */}
                                <div className="border-t border-r border-border/60 bg-card/40 p-3 text-sm text-muted-foreground">藏干</div>
                                {pillars.map((it) => (
                                  <div key={it.title} className="border-t border-border/60 p-3">
                                    <div className="space-y-1 text-center text-sm">
                                      {it.p ? prettyZangGan(it.p).map((x: string) => (
                                        <div key={x}>{x}</div>
                                      )) : <div>—</div>}
                                    </div>
                                  </div>
                                ))}

                                {/* 星运（十二长生/地势） */}
                                <div className="border-t border-r border-border/60 bg-card/40 p-3 text-sm text-muted-foreground">星运</div>
                                {pillars.map((it) => (
                                  <div key={it.title + "xs"} className="border-t border-border/60 p-3 text-center text-sm">{it.p?.diShi || "—"}</div>
                                ))}

                                {/* 空亡 */}
                                <div className="border-t border-r border-border/60 bg-card/40 p-3 text-sm text-muted-foreground">空亡</div>
                                {pillars.map((it) => (
                                  <div key={it.title + "kw"} className="border-t border-border/60 p-3 text-center text-sm">{it.p?.xunKong || "—"}</div>
                                ))}

                                {/* 纳音 */}
                                <div className="border-t border-r border-border/60 bg-card/40 p-3 text-sm text-muted-foreground">纳音</div>
                                {pillars.map((it) => (
                                  <div key={it.title} className="border-t border-border/60 p-3 text-center text-sm">{it.p?.naYin || "—"}</div>
                                ))}

                                {/* 神煞（占位，可扩展） */}
                                <div className="border-t border-r border-border/60 bg-card/40 p-3 text-sm text-muted-foreground">神煞</div>
                                {pillars.map((it) => (
                                  <div key={it.title} className="border-t border-border/60 p-3">
                                    <div className="space-y-1 text-center text-sm">
                                      {it.p ? prettyShenSha(it.p).map((x: string) => {
                                        const disabled = x === "—";
                                        return disabled ? (
                                          <div key={x}>{x}</div>
                                        ) : (
                                          <button
                                            key={x}
                                            className="w-full rounded-md px-2 py-1 text-muted-foreground transition hover:bg-primary/10 hover:text-primary focus:outline-none focus:ring-2 focus:ring-primary/40"
                                            onClick={() => openShenSha(x)}
                                          >
                                            {x}
                                          </button>
                                        );
                                      }) : <div>—</div>}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* 大运 */}
                        <div className="rounded-xl border border-border/60 bg-background/15 p-4">
                          <div className="mb-2 flex items-center justify-between">
                            <div className="font-display text-xl">大运</div>
                            <div className="text-xs text-muted-foreground">点击某列联动流年/流月</div>
                          </div>
                          <div className="overflow-x-auto">
                            <table className="min-w-[860px] w-full border-collapse text-sm">
                              <thead>
                                <tr className="text-xs text-muted-foreground">
                                  <th className="w-[96px] border border-border/60 bg-card/40 p-2 text-left">年龄</th>
                                  {result.daYun.map((d, idx) => (
                                    <th key={d.startYear} className={cn("border border-border/60 p-2 text-center", idx === selectedDaYunIndex && "bg-primary/10")}>{d.startAge}–{d.endAge}</th>
                                  ))}
                                </tr>
                                <tr className="text-xs text-muted-foreground">
                                  <th className="border border-border/60 bg-card/40 p-2 text-left">年份</th>
                                  {result.daYun.map((d, idx) => (
                                    <th key={d.startYear + "y"} className={cn("border border-border/60 p-2 text-center", idx === selectedDaYunIndex && "bg-primary/10")}>{d.startYear}-{d.endYear}</th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                <tr>
                                  <td className="border border-border/60 bg-card/40 p-2 text-muted-foreground">干支</td>
                                  {result.daYun.map((d, idx) => (
                                    <td key={d.startYear + "gz"} className={cn("border border-border/60 p-2 text-center", idx === selectedDaYunIndex && "bg-primary/10")}>
                                      <button
                                        className={cn("w-full font-display text-xl", idx === selectedDaYunIndex ? "text-primary" : "")}
                                        onClick={() => {
                                          setSelectedDaYunIndex(idx);
                                          setSelectedLiuNianYear(null);
                                          const r2 = computeBaZi(result.input, { selectedDaYunIndex: idx });
                                          setResult(r2);
                                          // 大运切换后：流年默认仍对齐当前日期年份（若不在列表则取第一个）
                                          const nowYear = (() => {
                                            try {
                                              const str = new Date().toLocaleString("sv-SE", { timeZone: "Asia/Shanghai" });
                                              return Number(str.slice(0, 4));
                                            } catch {
                                              return new Date().getFullYear();
                                            }
                                          })();
                                          const currentYearInList = r2.liuNian.some((x) => x.year === nowYear);
                                          setSelectedLiuNianYear(currentYearInList ? nowYear : (r2.liuNian[0]?.year ?? null));
                                          setSelectedLiuYueIndex(getCurrentLunarMonthIndexShanghai());
                                        }}
                                      >
                                        {d.ganZhi}
                                      </button>
                                    </td>
                                  ))}
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* 流年 */}
                        <div className="rounded-xl border border-border/60 bg-background/15 p-4">
                          <div className="mb-2 flex items-center justify-between">
                            <div className="font-display text-xl">流年</div>
                            <div className="text-xs text-muted-foreground">点击某年查看流月</div>
                          </div>
                          {result.liuNian.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-border/60 bg-background/15 p-6 text-sm text-muted-foreground">暂无流年数据</div>
                          ) : (
                            <div className="overflow-x-auto">
                              <table className="min-w-[860px] w-full border-collapse text-sm">
                                <thead>
                                  <tr className="text-xs text-muted-foreground">
                                    <th className="w-[96px] border border-border/60 bg-card/40 p-2 text-left">年份</th>
                                    {result.liuNian.map((x) => (
                                      <th key={x.year} className={cn("border border-border/60 p-2 text-center", x.year === (selectedLiuNianYear ?? result.liuNian[0]?.year) && "bg-primary/10")}>{x.year}</th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  <tr>
                                    <td className="border border-border/60 bg-card/40 p-2 text-muted-foreground">干支</td>
                                    {result.liuNian.map((x) => (
                                      <td key={x.year + "gz"} className={cn("border border-border/60 p-2 text-center", x.year === (selectedLiuNianYear ?? result.liuNian[0]?.year) && "bg-primary/10")}>
                                        <button
                                          className={cn("w-full font-display text-xl", x.year === (selectedLiuNianYear ?? result.liuNian[0]?.year) ? "text-primary" : "")}
                                          onClick={() => {
                                            setSelectedLiuNianYear(x.year);
                                            setSelectedLiuYueIndex(getCurrentLunarMonthIndexShanghai());
                                            const r2 = computeBaZi(result.input, { selectedDaYunIndex, selectedLiuNianYear: x.year });
                                            setResult(r2);
                                          }}
                                        >
                                          {x.ganZhi}
                                        </button>
                                      </td>
                                    ))}
                                  </tr>
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>

                        {/* 流月 */}
                        <div className="rounded-xl border border-border/60 bg-background/15 p-4">
                          <div className="mb-2 flex items-center justify-between">
                            <div className="font-display text-xl">流月</div>
                            <div className="text-xs text-muted-foreground">当前流年：{selectedLiuNianYear ?? result.liuNian[0]?.year ?? "—"}</div>
                          </div>
                          {result.liuYue.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-border/60 bg-background/15 p-6 text-sm text-muted-foreground">暂无流月数据</div>
                          ) : (
                            <div className="overflow-x-auto">
                              <table className="min-w-[860px] w-full border-collapse text-sm">
                                <thead>
                                  <tr className="text-xs text-muted-foreground">
                                    <th className="w-[96px] border border-border/60 bg-card/40 p-2 text-left">月份</th>
                                    {result.liuYue.map((m) => (
                                      <th key={m.monthIndex} className="border border-border/60 p-2 text-center">{m.monthCn}</th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  <tr>
                                    <td className="border border-border/60 bg-card/40 p-2 text-muted-foreground">干支</td>
                                    {result.liuYue.map((m) => (
                                      <td key={m.monthIndex + "gz"} className="border border-border/60 p-2 text-center font-display text-xl">{m.ganZhi}</td>
                                    ))}
                                  </tr>
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      </>
                    );
                      })()}
                    </div>
                  </TabsContent>

                  <TabsContent value="plateB" className="mt-4">
                    <BaziPlatePro result={result} onShenShaClick={openShenSha} />
                  </TabsContent>
                </Tabs>
              )}
            </Card>

            <Card className="border-border/60 bg-card/30 p-5">
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="font-display text-2xl">命盘解读</div>
                  <div className="text-sm text-muted-foreground">
                    该模块将严格按你提供的附件模板输出（开场白 → 四大模块 → 建议与总结）。
                  </div>
                </div>
                <Button
                  variant="outline"
                  className="border-primary/70 bg-white/70 text-foreground hover:bg-white"
                  onClick={() => toast("命理解读为学习参考：不同门派口径会有差异")}
                >
                  使用说明
                </Button>
              </div>

              <Separator className="my-4 bg-border/60" />

              {!result ? (
                <div className="rounded-xl border border-dashed border-border/60 bg-background/15 p-6 text-sm text-muted-foreground">
                  起盘后将自动生成命理解读。
                </div>
              ) : (
                <div className="md mt-2">
                  <Streamdown key={mingLiKey}>{mingLiMd}</Streamdown>
                </div>
              )}
            </Card>
          </div>
        </div>
      </main>

      <ShenShaDialog
        open={shenShaDialogOpen}
        onOpenChange={setShenShaDialogOpen}
        shenShaName={selectedShenShaName}
      />
    </div>
  );
}
