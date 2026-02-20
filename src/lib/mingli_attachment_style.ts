/*
  UI style reminder: "玄墨金箔 · 卦象符印"

  目标：命盘解读模块严格按用户附件的风格/格式输出，但内容必须根据当前排盘结果动态生成。

  输出结构：
  - 开场白
  - ---
  - ### 八字命理详细解读
    - 1. 五行分析与日主强弱
    - 2. 性格特征分析
    - 3. 运势趋势分析
    - 4. 当前流年流月分析
  - ---
  - ### 建议与指导
  - 总结段

  说明：这里的推演为“学习参考口径”，不等同于固定门派的细断。
*/

import type { BaZiResult, SiZhuPillar } from "@/lib/bazi";

export interface MingLiBuildOptions {
  selectedDaYunIndex?: number;
  selectedLiuNianYear?: number;
  selectedLiuYueIndex?: number; // 0-11
}

type WuXing = "木" | "火" | "土" | "金" | "水";

type YinYang = "阳" | "阴";

const GAN_WUXING: Record<string, WuXing> = {
  甲: "木",
  乙: "木",
  丙: "火",
  丁: "火",
  戊: "土",
  己: "土",
  庚: "金",
  辛: "金",
  壬: "水",
  癸: "水",
};

const GAN_YINYANG: Record<string, YinYang> = {
  甲: "阳",
  乙: "阴",
  丙: "阳",
  丁: "阴",
  戊: "阳",
  己: "阴",
  庚: "阳",
  辛: "阴",
  壬: "阳",
  癸: "阴",
};

// 12地支主气（简化，用于五行大势）
const ZHI_MAIN_WUXING: Record<string, WuXing> = {
  子: "水",
  丑: "土",
  寅: "木",
  卯: "木",
  辰: "土",
  巳: "火",
  午: "火",
  未: "土",
  申: "金",
  酉: "金",
  戌: "土",
  亥: "水",
};

// 生克（简化）
const SHENG: Record<WuXing, WuXing> = {
  木: "火",
  火: "土",
  土: "金",
  金: "水",
  水: "木",
};

const KE: Record<WuXing, WuXing> = {
  木: "土",
  火: "金",
  土: "水",
  金: "木",
  水: "火",
};

const ZHI_CHONG: Record<string, string> = {
  子: "午",
  午: "子",
  丑: "未",
  未: "丑",
  寅: "申",
  申: "寅",
  卯: "酉",
  酉: "卯",
  辰: "戌",
  戌: "辰",
  巳: "亥",
  亥: "巳",
};

const ZHI_LIUHE: Record<string, string> = {
  子: "丑",
  丑: "子",
  寅: "亥",
  亥: "寅",
  卯: "戌",
  戌: "卯",
  辰: "酉",
  酉: "辰",
  巳: "申",
  申: "巳",
  午: "未",
  未: "午",
};

function pick(siZhu: SiZhuPillar[], label: SiZhuPillar["label"]) {
  return siZhu.find((x) => x.label === label);
}

function safeArr<T>(v: T[] | undefined | null) {
  return Array.isArray(v) ? v : [];
}

function titleMd(level: 3 | 4, text: string) {
  return `${"#".repeat(level)} ${text}`;
}

function mdBullet(items: string[]) {
  return items.map((x) => `*   ${x}`).join("\n");
}

function mdNumbered(items: string[]) {
  return items.map((x, i) => `${i + 1}.  ${x}`).join("\n");
}

function ganInfo(gan?: string) {
  const g = gan || "";
  const wx = GAN_WUXING[g] ?? null;
  const yy = GAN_YINYANG[g] ?? null;
  return { gan: g, wuxing: wx, yinyang: yy };
}

function zhiInfo(zhi?: string) {
  const z = zhi || "";
  const wx = ZHI_MAIN_WUXING[z] ?? null;
  return { zhi: z, wuxing: wx };
}

function summarizeWuXingPower(result: BaZiResult) {
  const score: Record<WuXing, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };

  const core = ["年柱", "月柱", "日柱", "时柱"] as const;
  for (const label of core) {
    const p = pick(result.siZhu, label);
    if (!p) continue;

    const g = ganInfo(p.gan);
    const z = zhiInfo(p.zhi);

    if (g.wuxing) score[g.wuxing] += 2.2; // 天干权重
    if (z.wuxing) score[z.wuxing] += 2.8; // 地支权重

    // 藏干：弱权重
    for (const hg of safeArr(p.hideGan)) {
      const hw = GAN_WUXING[hg];
      if (hw) score[hw] += 0.9;
    }
  }

  const ordered = (Object.keys(score) as WuXing[]).sort((a, b) => score[b] - score[a]);
  return { score, ordered };
}

function getSupportWuXing(self: WuXing) {
  // 生我者为印：SHENG[support] === self
  const entries = Object.entries(SHENG) as Array<[WuXing, WuXing]>;
  const found = entries.find(([, out]) => out === self);
  return found ? found[0] : self;
}

function getOfficerWuXing(self: WuXing) {
  // 克我者：KE[officer] === self
  const entries = Object.entries(KE) as Array<[WuXing, WuXing]>;
  const found = entries.find(([, v]) => v === self);
  return found ? found[0] : self;
}

function judgeDayMasterStrength(result: BaZiResult) {
  const dayP = pick(result.siZhu, "日柱");
  const monthP = pick(result.siZhu, "月柱");

  const dayG = ganInfo(dayP?.gan);
  const monthZ = zhiInfo(monthP?.zhi);

  if (!dayG.wuxing) {
    return {
      strength: "未知" as const,
      reason: "日主信息缺失，无法判断旺衰。",
    };
  }

  const { score } = summarizeWuXingPower(result);
  const self = dayG.wuxing;
  const support = getSupportWuXing(self);

  // 以“同类+生扶”对比“克泄耗”做一个粗略判断
  const selfSupport = score[self] + score[support];
  const others = (Object.keys(score) as WuXing[]).filter((x) => x !== self && x !== support);
  const otherScore = others.reduce((sum, x) => sum + score[x], 0);

  // 月令对日主：同气加分，克泄减分
  let monthAdj = 0;
  if (monthZ.wuxing === self) monthAdj += 1.2;
  if (monthZ.wuxing === support) monthAdj += 0.8;
  if (monthZ.wuxing && KE[monthZ.wuxing] === self) monthAdj -= 1.0;

  const delta = selfSupport + monthAdj - otherScore;

  if (delta > 1.8) {
    return {
      strength: "偏旺" as const,
      reason: `同类（${self}）与生扶（${support}）力量更集中，且月令对日主有一定助力或难以形成有效制衡。`,
    };
  }
  if (delta < -1.8) {
    return {
      strength: "偏弱" as const,
      reason: `克泄耗力量相对更强，日主（${self}）得令得助不足，整体偏向身弱。`,
    };
  }
  return {
    strength: "中和" as const,
    reason: `生扶与克泄耗相对均衡，日主力量不至于过旺或过弱，属于中和偏平衡结构。`,
  };
}

function inferXiYong(result: BaZiResult) {
  const dayP = pick(result.siZhu, "日柱");
  const dayG = ganInfo(dayP?.gan);
  if (!dayG.wuxing) {
    return {
      xi: [] as WuXing[],
      ji: [] as WuXing[],
      text: "日主缺失，无法推导喜用神。",
      self: null as WuXing | null,
    };
  }

  const { strength } = judgeDayMasterStrength(result);
  const self = dayG.wuxing;

  const out = SHENG[self];
  const money = KE[self];
  const officer = getOfficerWuXing(self);
  const support = getSupportWuXing(self);

  if (strength === "偏旺") {
    const xi: WuXing[] = [out, money];
    const ji: WuXing[] = [self, support];
    return {
      xi,
      ji,
      self,
      text: `日主${self}偏旺，最忌再见${support}${self}来助。宜取${out}（食伤）泄秀，把能量转化为成果；辅以${money}（财）耗身，使“努力”落到“收益”。${officer}（官杀）亦可制衡，但需注意压力与约束的尺度。`,
    };
  }

  if (strength === "偏弱") {
    const xi: WuXing[] = [support, self];
    const ji: WuXing[] = [officer, money];
    return {
      xi,
      ji,
      self,
      text: `日主${self}偏弱，宜先取${support}（印）生扶，再取${self}（比劫）帮身，先把底盘站稳。忌${officer}（官杀）过重来克身，亦忌${money}（财）过旺耗身。`,
    };
  }

  const xi: WuXing[] = [out, money];
  const ji: WuXing[] = [support];
  return {
    xi,
    ji,
    self,
    text: `日主${self}整体较平衡，喜用以“顺势流通”为主：可取${out}（食伤）通关泄秀，辅以${money}（财）落地成事。若印（${support}）偏旺则易多思少动，需要用行动与交付来平衡。`,
  };
}

function formatFourPillars(result: BaZiResult) {
  const y = pick(result.siZhu, "年柱");
  const m = pick(result.siZhu, "月柱");
  const d = pick(result.siZhu, "日柱");
  const t = pick(result.siZhu, "时柱");
  const parts = [
    { label: "年柱", p: y },
    { label: "月柱", p: m },
    { label: "日柱", p: d },
    { label: "时柱", p: t },
  ];

  return parts
    .map((x) => {
      const g = ganInfo(x.p?.gan);
      const z = zhiInfo(x.p?.zhi);
      const ganSS = x.p?.shiShenGan ? `（${x.p.shiShenGan}）` : "";
      const zhiSS = x.p?.shiShenZhi?.[0] ? `（${x.p.shiShenZhi[0]}）` : "";
      const ganPart = x.p?.gan && g.wuxing ? `${x.p.gan}${g.wuxing}${ganSS}` : `${x.p?.gan ?? "—"}${ganSS}`;
      const zhiPart = x.p?.zhi && z.wuxing ? `${x.p.zhi}${z.wuxing}${zhiSS}` : `${x.p?.zhi ?? "—"}${zhiSS}`;
      return `*   **${x.label} ${x.p?.ganZhi ?? "—"}**：${ganPart} / ${zhiPart}`;
    })
    .join("\n");
}

function analyzeNatalRelations(result: BaZiResult) {
  const zhis = ["年柱", "月柱", "日柱", "时柱"].map((k) => pick(result.siZhu, k as any)?.zhi).filter(Boolean) as string[];

  const pairs: Array<{ a: string; b: string; type: "冲" | "合" }> = [];
  for (let i = 0; i < zhis.length; i++) {
    for (let j = i + 1; j < zhis.length; j++) {
      const a = zhis[i];
      const b = zhis[j];
      if (ZHI_CHONG[a] === b) pairs.push({ a, b, type: "冲" });
      if (ZHI_LIUHE[a] === b) pairs.push({ a, b, type: "合" });
    }
  }

  return pairs;
}

function describePersonality(result: BaZiResult) {
  const dayP = pick(result.siZhu, "日柱");
  const dayG = ganInfo(dayP?.gan);
  const { ordered } = summarizeWuXingPower(result);
  const top1 = ordered[0];
  const top2 = ordered[1];

  const baseByDM: Record<WuXing, { good: string[]; risk: string[]; talent: string[] }> = {
    木: {
      good: ["温和内敛，重情重义", "有韧性，能在压力下坚持", "同理心强，愿意成全他人"],
      risk: ["容易优柔寡断，顾虑较多", "情绪受环境影响大", "有时过度在意他人评价"],
      talent: ["审美与创作力", "学习领悟力", "策划与整合能力"],
    },
    火: {
      good: ["热情外向，感染力强", "行动力足，敢冲敢拼", "表达欲强，善于带动氛围"],
      risk: ["脾气急，容易冲动", "耐心不足，易虎头蛇尾", "好面子，难接受公开批评"],
      talent: ["演讲表达", "创意策划", "销售与开拓"],
    },
    土: {
      good: ["稳重务实，抗压能力强", "有责任感，做事讲承诺", "擅长统筹与落地"],
      risk: ["容易保守，怕变化", "偶尔固执，不易变通", "情绪压抑时会闷在心里"],
      talent: ["管理与运营", "资源整合", "长期主义与执行"],
    },
    金: {
      good: ["原则感强，讲规则与效率", "判断力强，敢做取舍", "重承诺与边界"],
      risk: ["容易强硬或挑剔", "说话直接，易伤人", "压力大时会紧绷"],
      talent: ["决策与风控", "法律/金融/制度化", "技术与工具理性"],
    },
    水: {
      good: ["聪明机敏，洞察力强", "适应力强，善于变通", "学习力强，信息整合快"],
      risk: ["容易多虑，情绪波动", "有时缺乏定力，想法太多", "遇到压力容易逃避或拖延"],
      talent: ["研究分析", "咨询与沟通", "跨界整合"],
    },
  };

  const base = baseByDM[dayG.wuxing ?? top1] ?? baseByDM[top1];

  // 加入“命局结构点”（冲合）增强个性化
  const relations = analyzeNatalRelations(result);
  const relHints: string[] = [];
  for (const r of relations) {
    if (r.type === "冲") relHints.push(`命局见“${r.a}${r.b}${r.type}”，做事更容易在“想要/现实、理想/规则”之间拉扯，情绪与节奏需管理。`);
    if (r.type === "合") relHints.push(`命局见“${r.a}${r.b}${r.type}”，人缘与资源的“黏合力”较强，适合走合作与整合路线。`);
  }

  return {
    topElements: [top1, top2].filter(Boolean),
    bullets: [
      `**性格底色**：以日主“${dayG.gan || "—"}${dayG.wuxing ? `（${dayG.yinyang}${dayG.wuxing}）` : ""}”为核心。`,
      `**命局五行主调**：${top1}与${top2}更显，外在表现会更偏向这两股能量的表达方式。`,
      ...base.good.map((x) => `**${x}**：这是你性格中更容易被人感知到的优势。`),
      ...base.risk.map((x) => `**${x}**：这是你需要刻意修炼与平衡的盲点。`),
      `**能力天赋**：${base.talent.join("、")}等方面更容易做出可见成果。`,
      ...(relHints.length ? [`**结构提醒**：${relHints.join(" ")}`] : []),
    ],
  };
}

function wxOfGanZhi(gz: string) {
  const g = gz?.[0];
  const z = gz?.[1];
  const gw = (GAN_WUXING[g] as WuXing | undefined) ?? undefined;
  const zw = (ZHI_MAIN_WUXING[z] as WuXing | undefined) ?? undefined;
  return { gw, zw, gan: g, zhi: z };
}

function judgeFavByXiYong(xi: WuXing[], gw?: WuXing, zw?: WuXing) {
  return (gw && xi.includes(gw)) || (zw && xi.includes(zw));
}

function describeDaYun(result: BaZiResult, opt: MingLiBuildOptions) {
  const idx = opt.selectedDaYunIndex ?? 0;
  const xiYong = inferXiYong(result);

  const daYun = safeArr(result.daYun);
  if (!daYun.length) return { text: "（暂无大运数据）" };

  const early = daYun.slice(0, 2);
  const mid = daYun.slice(2, 5);
  const late = daYun.slice(5, 7);

  function yunLine(d: (typeof daYun)[number]) {
    const { gw, zw } = wxOfGanZhi(d.ganZhi);
    const fav = judgeFavByXiYong(xiYong.xi, gw, zw);
    const tone = fav ? "相对有利" : "需要谨慎";

    const detail = fav
      ? `更贴近你的喜用（${xiYong.xi.join("、")}），容易“事半功倍”，适合主动争取机会、做成果与积累。`
      : `与喜用（${xiYong.xi.join("、")}）匹配度较低，建议以打基础、控风险、修内功为主，避免大起大落。`;

    return `*   **${d.ganZhi}大运（${d.startAge}–${d.endAge}岁，${d.startYear}-${d.endYear}年）**：${tone}。${detail}`;
  }

  const blocks: string[] = [];

  blocks.push("*   **早年大运**：");
  for (const d of early) blocks.push("    " + yunLine(d));

  blocks.push("\n*   **中年大运**：");
  for (const d of mid) blocks.push("    " + yunLine(d));

  blocks.push("\n*   **晚年大运**：");
  for (const d of late) blocks.push("    " + yunLine(d));

  const current = daYun[idx];
  const currentHint = current
    ? (() => {
        const { gw, zw } = wxOfGanZhi(current.ganZhi);
        const fav = judgeFavByXiYong(xiYong.xi, gw, zw);
        const extra = fav
          ? "这个阶段建议你把精力放在“可复用的成果”（项目、作品、客户、资质）上。"
          : "这个阶段建议你把精力放在“稳住底盘”（学习、健康、现金流、关系边界）上。";
        return `\n\n*   **你当前选择的大运**：${current.ganZhi}（${current.startAge}–${current.endAge}岁）。${extra}`;
      })()
    : "";

  return { text: blocks.join("\n") + currentHint };
}

function relationToNatalZhi(natalZhi: string[], zhi: string) {
  const touched: string[] = [];
  for (const nz of natalZhi) {
    if (nz === zhi) touched.push(`与本命“${nz}”形成伏吟（同支），该主题容易被放大。`);
    if (ZHI_CHONG[nz] === zhi) touched.push(`与本命“${nz}”形成冲（${nz}${zhi}冲），多主变动、冲突或节奏打乱。`);
    if (ZHI_LIUHE[nz] === zhi) touched.push(`与本命“${nz}”六合（${nz}${zhi}合），更利合作、缓和、资源撮合。`);
  }
  return touched;
}

function describeLiuNianLiuYue(result: BaZiResult, opt: MingLiBuildOptions) {
  // 未来一年（12个月）运势：基于当前流年下的流月列表，从“当前农历月”开始滚动12个月
  function buildNext12MonthsOutlook(startIndex: number) {
    const months = safeArr(result.liuYue);
    if (!months.length) return "";

    const xiYong = inferXiYong(result);
    const natalZhi = ["年柱", "月柱", "日柱", "时柱"].map((k) => pick(result.siZhu, k as any)?.zhi).filter(Boolean) as string[];

    const lines: string[] = [];
    const list: typeof months = [];

    for (let i = 0; i < 12; i++) {
      const m = months[(startIndex + i) % months.length];
      if (m) list.push(m);
    }

    for (const m of list) {
      const { gw, zw, zhi } = wxOfGanZhi(m.ganZhi);
      const fav = judgeFavByXiYong(xiYong.xi, gw, zw);
      const rel = zhi ? relationToNatalZhi(natalZhi, zhi) : [];
      const tone = fav ? "偏顺" : "偏谨慎";
      const action = fav ? "可推进关键事项（项目、求职、谈判、签约）" : "宜稳守控风险（少冲动决策、少硬碰硬）";

      lines.push(
        `*   **${m.monthCn}（${m.ganZhi}）**：${tone}；${action}` + (rel.length ? `\n    *   触发点：${rel.join(" ")}` : ""),
      );
    }

    // 领域化提醒：按“是否喜用”与“命局冲合”做风控
    const domain = (() => {
      const hasChong = analyzeNatalRelations(result).some((x) => x.type === "冲");
      const xi = xiYong.xi;
      return {
        career: hasChong
          ? `事业上最忌“情绪上头”与“硬刚规则/权威”。遇到压力月，先把流程、证据、交付物做扎实，再谈扩张。`
          : `事业上可走“合作整合”路线：把资源、人脉与流程串起来，越能体现你的价值。`,
        finance: xi.includes("金") || xi.includes("土")
          ? `财务上建议“先守后攻”：预算、储蓄、分散配置；遇到偏谨慎月份不做高杠杆与高波动投机。`
          : `财务上要避免“随性花钱/跟风投资”，把现金流与风险边界写进规则里（止损线、仓位、账本）。`,
        health: xi.includes("水")
          ? `健康上注意“水火平衡”：睡眠、情绪与炎症管理；少熬夜、少辛辣，保持温润的运动节奏。`
          : `健康上注意“节奏与恢复”：规律作息、循序渐进运动、定期体检；压力月尤其要护心护肝、护睡眠。`,
        family: `家庭关系上建议：少用命令式沟通，多用“共识+分工”。重要决定（买房、换城、孩子教育）尽量避开偏谨慎月份集中拍板。`,
        taboo: hasChong
          ? `禁忌与风险：冲动签约、冲动分手、路怒与口舌之争。压力月尤其注意交通安全、合同细则、资金往来留痕。`
          : `禁忌与风险：关系边界不清导致的财务/合作纠纷。合作一定先对齐权责与退出机制。`,
      };
    })();

    return [
      "",
      titleMd(4, "未来一年运势分析（12个月滚动）"),
      "",
      "以下为从当前农历月份起，未来 12 个月的节奏建议（偏顺可推进，偏谨慎宜稳守）。",
      "",
      lines.join("\n\n"),
      "",
      "**领域重点提醒（未来一年）：**",
      "",
      mdBullet([
        `**职业发展**：${domain.career}`,
        `**财务与投资**：${domain.finance}`,
        `**健康养生**：${domain.health}`,
        `**家庭关系**：${domain.family}`,
        `**禁忌与风险**：${domain.taboo}`,
      ]),
    ].join("\n");
  }

  const natalZhi = ["年柱", "月柱", "日柱", "时柱"].map((k) => pick(result.siZhu, k as any)?.zhi).filter(Boolean) as string[];
  const xiYong = inferXiYong(result);

  const year = opt.selectedLiuNianYear ?? result.liuNian[0]?.year;
  const chosen = result.liuNian.find((x) => x.year === year) ?? result.liuNian[0];

  const yText = (() => {
    if (!chosen) return "（暂无流年数据）";

    const { gw, zw, zhi } = wxOfGanZhi(chosen.ganZhi);
    const fav = judgeFavByXiYong(xiYong.xi, gw, zw);
    const rel = zhi ? relationToNatalZhi(natalZhi, zhi) : [];

    const tone = fav
      ? `整体偏向有利（更贴近喜用：${xiYong.xi.join("、")}）。`
      : `整体偏向谨慎（与喜用：${xiYong.xi.join("、")}匹配度偏低）。`;

    const relLine = rel.length ? `\n    *   **命局触发点**：${rel.join(" ")}` : "";

    return [
      `*   **当前流年：${chosen.ganZhi}（${chosen.year}年）**`,
      `    *   **影响**：${tone}流年为“太岁”，主当年具体事件；建议重点观察它与命局、与大运的刑冲合害，并以“先风控、后加速”的节奏推进。`,
      relLine,
    ].join("\n");
  })();

  // 流月：优先使用外部传入，否则取当前流年下的第一个月（更符合“跟着流年走”）
  const mIdx = opt.selectedLiuYueIndex ?? 0;
  const m = result.liuYue?.[mIdx];

  const mText = (() => {
    if (!m) return "";
    const { gw, zw, zhi } = wxOfGanZhi(m.ganZhi);
    const fav = judgeFavByXiYong(xiYong.xi, gw, zw);
    const rel = zhi ? relationToNatalZhi(natalZhi, zhi) : [];
    const tone = fav ? "可稍微积极推进" : "宜收敛避风头";
    const relLine = rel.length ? `\n    *   **命局触发点**：${rel.join(" ")}` : "";

    return [
      `\n\n*   **当前流月：${m.ganZhi}（农历${m.monthCn}）**`,
      `    *   **影响**：本月${tone}。流月用于微调行动节奏：月好可推进，月差宜稳守；同时注意沟通方式、合同细节与健康作息。`,
      relLine,
    ].join("\n");
  })();

  const outlook12 = buildNext12MonthsOutlook(mIdx);

  return { text: yText + mText + outlook12 };
}

export function buildMingLiJieDuMd(result: BaZiResult, opt: MingLiBuildOptions = {}) {
  const dayP = pick(result.siZhu, "日柱");
  const dayG = ganInfo(dayP?.gan);

  const strength = judgeDayMasterStrength(result);
  const xyy = inferXiYong(result);
  const { score, ordered } = summarizeWuXingPower(result);

  const strongest = ordered[0];
  const weakest = ordered[ordered.length - 1];

  const wxDistLines = (Object.keys(score) as WuXing[])
    .map((k) => ({ k, v: score[k] }))
    .sort((a, b) => b.v - a.v)
    .map(({ k, v }) => `    *   ${k}：${v.toFixed(1)}（相对强弱）`)
    .join("\n");

  const pillarsMd = formatFourPillars(result);
  const personality = describePersonality(result);
  const daYun = describeDaYun(result, opt);
  const liu = describeLiuNianLiuYue(result, opt);

  const opening = [
    "命理解读",
    "好的，缘主您好。作为一名资深的易学命理师，我将根据您提供的八字排盘数据，为您进行专业、深入的命理分析。请您放宽心，我将用通俗易懂的语言，为您揭示命盘的奥秘。",
    "\n---\n",
  ].join("\n");

  const part1 = [
    titleMd(3, "八字命理详细解读"),
    "",
    titleMd(4, "1. 五行分析与日主强弱"),
    "",
    "首先，我们来分析您八字中的五行分布和日主（命主本人）的强弱。",
    "",
    mdBullet([
      `**日主**：${dayG.gan || "—"}${dayG.wuxing ? `（${dayG.yinyang}${dayG.wuxing}）` : ""}`,
      "**四柱五行分布**：",
    ]),
    "",
    pillarsMd,
    "",
    mdBullet([
      "**五行力量分析**：",
      wxDistLines,
    ]),
    "",
    mdBullet([
      "**日主强弱判断**：",
      `您的日主为${dayG.gan || "—"}${dayG.wuxing ? dayG.wuxing : ""}，综合月令与全局五行力量来看，日主**${strength.strength}**。`,
      strength.reason,
    ]),
    "",
    mdBullet([
      "**五行平衡状况**：",
      `整体五行排序（由强到弱）约为：${ordered.join(" → ")}。`,
      `其中“${strongest}”更显，“${weakest}”相对偏弱，这会直接影响你的情绪节奏、做事风格与现实落地方式。`,
      "**喜用神分析**：",
      xyy.text,
      `**忌神**：${xyy.ji.length ? xyy.ji.join("、") : "（待定）"}`,
    ]),
  ].join("\n");

  const part2 = [
    "",
    titleMd(4, "2. 性格特征分析"),
    "",
    "根据您的八字组合，特别是日主特性以及命局五行偏向，您的性格倾向如下：",
    "",
    mdBullet(personality.bullets),
    "",
    "**优势**：把强项做成稳定输出（作品/业绩/客户/口碑），你就会越来越顺。",
    "\n**劣势**：当你发现自己反复卡在同一个坑里，往往不是能力问题，而是结构问题（规则、边界、节奏）需要重建。",
  ].join("\n");

  const part3 = [
    "",
    titleMd(4, "3. 运势趋势分析"),
    "",
    "我们来分析您的大运和流年对您当前和未来的影响。",
    "",
    daYun.text,
  ].join("\n");

  const part4 = [
    "",
    titleMd(4, "4. 当前流年流月分析"),
    "",
    liu.text,
    "\n\n---\n",
    titleMd(3, "建议与指导"),
    "",
    "综合以上分析，为您提供以下建议：",
    "",
    mdNumbered([
      `**发挥优势，弥补不足**：你的喜用偏向“${xyy.xi.length ? xyy.xi.join("、") : "（待定）"}”，凡事尽量往这个方向靠（行业/岗位/合作方式/生活结构）。`,
      "**人际关系与沟通**：有冲则要学会缓冲，有合则要学会借力；关键合作务必“合同先行、边界先讲”。",
      "**健康养生**：你命局的“偏旺/偏弱”处，就是你身体与情绪最容易失衡的地方；规律作息与长期运动比临时补救更有效。",
      "**职业发展**：先定赛道，再做打法；用神到位时主动扩张，用神不到位时稳住基本盘。",
      "**财富管理**：先守后攻，先做现金流与预算，再做投资收益；避免情绪化消费或冲动投资。",
      "**风水调理**：优先把采光、通风、整洁、动线优化到位；能改善心态与效率，就是最实际的“旺运”。",
    ]),
    "\n---\n",
    `总而言之，你的命盘不是“好/坏”两个字能概括的，它更像一张“使用说明书”。把能量用在对的地方，顺势而为、长期主义，你的人生会越来越稳、越来越好。`,
  ].join("\n");

  return opening + part1 + part2 + part3 + part4;
}
