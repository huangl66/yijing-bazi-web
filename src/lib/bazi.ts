// Design note (Hermetic Talismans UI): core calculation helpers only.

import { Solar, Lunar, LunarUtil } from "lunar-javascript";
import { computeShenShaForPillar, type ShenShaContext } from "@/lib/shensha";

export type CalendarType = "solar" | "lunar";
export type Gender = "male" | "female";

export interface BirthInput {
  calendarType: CalendarType;
  /** 公历年/月/日 or 农历年/月/日 */
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  /** 农历是否闰月（仅 calendarType=lunar 时有效） */
  isLeapMonth?: boolean;
  /** 性别影响大运顺逆（传统算法） */
  gender: Gender;
}

export interface SiZhuPillar {
  label: "年柱" | "月柱" | "日柱" | "时柱" | "命宫" | "身宫" | "胎元" | "胎息";
  ganZhi: string;
  gan: string;
  zhi: string;
  /** 天干十神（以日干为基准） */
  shiShenGan?: string;
  /** 地支藏干（天干列表） */
  hideGan?: string[];
  /** 地支藏干对应十神（与 hideGan 对应） */
  shiShenZhi?: string[];
  /** 十二长生（地势，按日干推） */
  diShi?: string;
  /** 自坐（十二长生，按本柱天干推） */
  ziZuo?: string;
  naYin?: string;
  xun?: string;
  xunKong?: string;
  /** 神煞（常用速查表口径，可扩展） */
  shenSha?: string[];
}

export interface DaYunItem {
  index: number;
  startYear: number;
  endYear: number;
  startAge: number;
  endAge: number;
  ganZhi: string;
  xun?: string;
  xunKong?: string;
}

export interface LiuNianItem {
  year: number;
  ganZhi: string;
  xun?: string;
  xunKong?: string;
}

export interface LiuYueItem {
  /** 1-12 */
  monthIndex: number;
  monthCn: string;
  ganZhi: string;
  xun?: string;
  xunKong?: string;
}

export interface BaZiResult {
  input: BirthInput;
  solar: {
    ymdHms: string;
    ymd: string;
  };
  lunar: {
    ymdHms: string;
    ymd: string;
    isLeapMonth: boolean;
    monthCn: string;
    dayCn: string;
    hourCn: string;
  };
  baZi: [string, string, string, string];
  siZhu: SiZhuPillar[];
  daYun: DaYunItem[];
  /** 选中的大运对应的流年 */
  liuNian: LiuNianItem[];
  /** 选中的流年对应的流月 */
  liuYue: LiuYueItem[];
  /** 大运起运信息 */
  qiYun: {
    forward: boolean;
    startYear: number;
    startMonth: number;
    startDay: number;
    startHour: number;
  };
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function formatYmdHms(y: number, m: number, d: number, hh: number, mm: number, ss = 0) {
  return `${y}-${pad2(m)}-${pad2(d)} ${pad2(hh)}:${pad2(mm)}:${pad2(ss)}`;
}

function genderToLib(g: Gender): number {
  // lunar-javascript: 1=男 0=女
  return g === "male" ? 1 : 0;
}

// 神煞已迁移到 src/lib/shensha.ts（按常用速查表口径补全）。

function computeChangShengForGanZhi(gan: string, zhi: string) {
  // 复用 lunar-javascript 的十二长生表（CHANG_SHENG_OFFSET + CHANG_SHENG）
  const offset = LunarUtil.CHANG_SHENG_OFFSET?.[gan];
  const zhiIndex = LunarUtil.index?.(zhi, LunarUtil.ZHI, 0);
  const ganIndex = LunarUtil.index?.(gan, LunarUtil.GAN, 0);
  if (typeof offset !== "number" || typeof zhiIndex !== "number" || typeof ganIndex !== "number") return undefined;
  let index = offset + (ganIndex % 2 === 0 ? zhiIndex : -zhiIndex);
  if (index >= 12) index -= 12;
  if (index < 0) index += 12;
  return LunarUtil.CHANG_SHENG?.[index];
}

function buildSiZhu(lunar: any): SiZhuPillar[] {
  const ec = lunar.getEightChar();

  const dayGan = ec.getDayGan?.() ?? ec.getDay().slice(0, 1);
  const yearGan = ec.getYearGan?.() ?? ec.getYear().slice(0, 1);
  const yearZhi = ec.getYearZhi?.() ?? ec.getYear().slice(1, 2);
  const monthZhi = ec.getMonthZhi?.() ?? ec.getMonth().slice(1, 2);
  const dayZhi = ec.getDayZhi?.() ?? ec.getDay().slice(1, 2);

  const shenShaCtx: ShenShaContext = {
    yearGan,
    yearZhi,
    monthZhi,
    dayGan,
    dayZhi,
    dayGanZhi: ec.getDay(),
  };

  const mk = (label: SiZhuPillar["label"], ganZhi: string, ext?: Partial<SiZhuPillar>): SiZhuPillar => {
    const gan = ganZhi.slice(0, 1);
    const zhi = ganZhi.slice(1, 2);
    return {
      label,
      ganZhi,
      gan,
      zhi,
      ...ext,
      ziZuo: computeChangShengForGanZhi(gan, zhi),
      shenSha: computeShenShaForPillar(shenShaCtx, { label, gan, zhi, ganZhi }),
    };
  };

  return [
    mk("年柱", ec.getYear(), {
      naYin: ec.getYearNaYin?.(),
      xun: ec.getYearXun?.(),
      xunKong: ec.getYearXunKong?.(),
      shiShenGan: ec.getYearShiShenGan?.(),
      hideGan: ec.getYearHideGan?.(),
      shiShenZhi: ec.getYearShiShenZhi?.(),
      diShi: ec.getYearDiShi?.(),
    }),
    mk("月柱", ec.getMonth(), {
      naYin: ec.getMonthNaYin?.(),
      xun: ec.getMonthXun?.(),
      xunKong: ec.getMonthXunKong?.(),
      shiShenGan: ec.getMonthShiShenGan?.(),
      hideGan: ec.getMonthHideGan?.(),
      shiShenZhi: ec.getMonthShiShenZhi?.(),
      diShi: ec.getMonthDiShi?.(),
    }),
    mk("日柱", ec.getDay(), {
      naYin: ec.getDayNaYin?.(),
      xun: ec.getDayXun?.(),
      xunKong: ec.getDayXunKong?.(),
      shiShenGan: "日主",
      hideGan: ec.getDayHideGan?.(),
      shiShenZhi: ec.getDayShiShenZhi?.(),
      diShi: ec.getDayDiShi?.(),
    }),
    mk("时柱", ec.getTime(), {
      naYin: ec.getTimeNaYin?.(),
      xun: ec.getTimeXun?.(),
      xunKong: ec.getTimeXunKong?.(),
      shiShenGan: ec.getTimeShiShenGan?.(),
      hideGan: ec.getTimeHideGan?.(),
      shiShenZhi: ec.getTimeShiShenZhi?.(),
      diShi: ec.getTimeDiShi?.(),
    }),
    // 扩展信息（用于第二套排盘风格）
    mk("命宫", ec.getMingGong?.(), {
      naYin: ec.getMingGongNaYin?.(),
      shiShenGan: extShiShenGan(dayGan, ec.getMingGong?.()),
    }),
    mk("身宫", ec.getShenGong?.(), {
      naYin: ec.getShenGongNaYin?.(),
      shiShenGan: extShiShenGan(dayGan, ec.getShenGong?.()),
    }),
    mk("胎元", ec.getTaiYuan?.(), {
      naYin: ec.getTaiYuanNaYin?.(),
      shiShenGan: extShiShenGan(dayGan, ec.getTaiYuan?.()),
    }),
    mk("胎息", ec.getTaiXi?.(), {
      naYin: ec.getTaiXiNaYin?.(),
      shiShenGan: extShiShenGan(dayGan, ec.getTaiXi?.()),
    }),
  ].filter((x) => !!x.ganZhi);
}

function extShiShenGan(dayGan: string, ganZhi?: string) {
  if (!ganZhi) return undefined;
  const g = ganZhi.slice(0, 1);
  // LunarUtil.SHI_SHEN 在库内部，这里复用我们现有 relToShiShen 逻辑会更一致，
  // 但 bazi.ts 不能依赖 interpretation.ts（避免循环）；所以简单返回空，UI 用 relToShiShen 补。
  // 这里先占位。
  return undefined;
}

function buildDaYun(
  eightChar: any,
  gender: Gender,
): { daYun: DaYunItem[]; qiYun: BaZiResult["qiYun"]; daYunRaw: any[] } {
  const yun = eightChar.getYun(genderToLib(gender));
  const qiYun = {
    forward: !!yun._p?.forward,
    startYear: yun._p?.startYear ?? 0,
    startMonth: yun._p?.startMonth ?? 0,
    startDay: yun._p?.startDay ?? 0,
    startHour: yun._p?.startHour ?? 0,
  };

  const list: any[] = yun.getDaYun();
  const daYunRaw = list.filter((d) => !!d.getGanZhi?.());

  const daYun: DaYunItem[] = daYunRaw.map((d, idx) => ({
    index: idx,
    startYear: d.getStartYear(),
    endYear: d.getEndYear(),
    startAge: d.getStartAge(),
    endAge: d.getEndAge(),
    ganZhi: d.getGanZhi(),
    xun: d.getXun?.(),
    xunKong: d.getXunKong?.(),
  }));

  return { daYun, qiYun, daYunRaw };
}

export function computeBaZi(input: BirthInput, opts?: { selectedDaYunIndex?: number; selectedLiuNianYear?: number }): BaZiResult {
  const { calendarType, year, month, day, hour, minute, isLeapMonth, gender } = input;

  const solar =
    calendarType === "solar"
      ? Solar.fromYmdHms(year, month, day, hour, minute, 0)
      : (() => {
          const m = isLeapMonth ? -Math.abs(month) : month;
          const lunar = Lunar.fromYmdHms(year, m, day, hour, minute, 0);
          return lunar.getSolar();
        })();

  const lunar = solar.getLunar();
  const ec = lunar.getEightChar();

  const { daYun, qiYun, daYunRaw } = buildDaYun(ec, gender);

  const selectedDaYunIndex = opts?.selectedDaYunIndex ?? 0;
  const clampedDaYunIndex = Math.min(Math.max(selectedDaYunIndex, 0), Math.max(daYunRaw.length - 1, 0));
  const selectedDaYunRaw = daYunRaw[clampedDaYunIndex];

  const liuNianRaw: any[] = selectedDaYunRaw ? selectedDaYunRaw.getLiuNian?.() ?? [] : [];
  const liuNian: LiuNianItem[] = liuNianRaw.map((x) => ({
    year: x.getYear(),
    ganZhi: x.getGanZhi(),
    xun: x.getXun?.(),
    xunKong: x.getXunKong?.(),
  }));

  const selectedYear = opts?.selectedLiuNianYear ?? liuNian[0]?.year ?? solar.getYear();
  const selectedLiuNianObj = liuNianRaw.find((x) => x.getYear() === selectedYear) ?? liuNianRaw[0];
  const liuYueRaw: any[] = selectedLiuNianObj ? selectedLiuNianObj.getLiuYue?.() ?? [] : [];
  const liuYue: LiuYueItem[] = liuYueRaw.map((x) => ({
    monthIndex: (x.getIndex?.() ?? 0) + 1,
    monthCn: x.getMonthInChinese?.() ?? "",
    ganZhi: x.getGanZhi?.() ?? "",
    xun: x.getXun?.(),
    xunKong: x.getXunKong?.(),
  }));

  return {
    input,
    solar: {
      ymdHms: formatYmdHms(solar.getYear(), solar.getMonth(), solar.getDay(), solar.getHour(), solar.getMinute(), solar.getSecond()),
      ymd: `${solar.getYear()}-${pad2(solar.getMonth())}-${pad2(solar.getDay())}`,
    },
    lunar: {
      ymdHms: `${lunar.getYear()}-${pad2(Math.abs(lunar.getMonth()))}-${pad2(lunar.getDay())} ${pad2(lunar.getHour())}:${pad2(lunar.getMinute())}:${pad2(lunar.getSecond())}`,
      ymd: `${lunar.getYear()}-${pad2(Math.abs(lunar.getMonth()))}-${pad2(lunar.getDay())}`,
      isLeapMonth: lunar.getMonth() < 0,
      monthCn: lunar.getMonthInChinese(),
      dayCn: lunar.getDayInChinese(),
      hourCn: lunar.getTimeZhi(),
    },
    baZi: lunar.getBaZi(),
    siZhu: buildSiZhu(lunar),
    daYun,
    liuNian,
    liuYue,
    qiYun,
  };
}
