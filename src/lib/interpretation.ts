// Design note: interpretation is intentionally rule-based & explainable.

import type { BaZiResult, SiZhuPillar } from "@/lib/bazi";

type WuXing = "木" | "火" | "土" | "金" | "水";

export const GAN_WUXING: Record<string, WuXing> = {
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

export const GAN_YINYANG: Record<string, "阳" | "阴"> = {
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

// 地支主气（用于快速“五行分布”与季节判断的近似）
export const ZHI_MAIN_WUXING: Record<string, WuXing> = {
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

export function relToShiShen(dayGan: string, otherGan: string) {
  const meWX = GAN_WUXING[dayGan];
  const meYY = GAN_YINYANG[dayGan];
  const otWX = GAN_WUXING[otherGan];
  const otYY = GAN_YINYANG[otherGan];
  if (!meWX || !otWX) return "";

  // 同我
  if (meWX === otWX) {
    return meYY === otYY ? "比肩" : "劫财";
  }

  // 我生（食伤）
  if (SHENG[meWX] === otWX) {
    return meYY === otYY ? "食神" : "伤官";
  }

  // 生我（印）
  if (SHENG[otWX] === meWX) {
    return meYY === otYY ? "偏印" : "正印";
  }

  // 我克（财）
  if (KE[meWX] === otWX) {
    return meYY === otYY ? "偏财" : "正财";
  }

  // 克我（官杀）
  if (KE[otWX] === meWX) {
    return meYY === otYY ? "七杀" : "正官";
  }

  return "";
}

function countWuXing(siZhu: SiZhuPillar[]) {
  const c: Record<WuXing, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  for (const p of siZhu) {
    const g = p.gan;
    const z = p.zhi;
    const gw = GAN_WUXING[g];
    const zw = ZHI_MAIN_WUXING[z];
    if (gw) c[gw] += 1;
    if (zw) c[zw] += 1;
  }
  return c;
}

function sortCount(c: Record<WuXing, number>) {
  return (Object.keys(c) as WuXing[])
    .map((k) => ({ k, v: c[k] }))
    .sort((a, b) => b.v - a.v);
}

function approxStrength(dayGan: string, monthZhi: string) {
  const me = GAN_WUXING[dayGan];
  const season = ZHI_MAIN_WUXING[monthZhi];
  if (!me || !season) return { level: "未知", why: "" };

  if (season === me) return { level: "偏旺", why: "月令同气，对日主有直接加持" };
  if (SHENG[season] === me) return { level: "偏旺", why: "月令生扶日主（印旺）" };
  if (SHENG[me] === season) return { level: "偏弱", why: "月令泄日主之气（食伤旺）" };
  if (KE[me] === season) return { level: "偏弱", why: "月令为日主所克（日主耗力）" };
  if (KE[season] === me) return { level: "偏弱", why: "月令克制日主（官杀旺）" };
  return { level: "中和", why: "月令与日主关系不明显" };
}

export function buildInterpretationMd(
  r: BaZiResult,
  ctx?: { selectedDaYunIndex?: number; selectedLiuNianYear?: number | null },
) {
  const dayGan = r.siZhu.find((x) => x.label === "日柱")?.gan ?? r.siZhu[2]?.gan;
  const monthZhi = r.siZhu.find((x) => x.label === "月柱")?.zhi ?? r.siZhu[1]?.zhi;
  const dayWX = GAN_WUXING[dayGan];
  const dayYY = GAN_YINYANG[dayGan];

  const counts = countWuXing(r.siZhu);
  const sorted = sortCount(counts);
  const strong = approxStrength(dayGan, monthZhi);

  const shiShenLines = r.siZhu
    .map((p) => {
      if (p.label === "日柱") return `- ${p.label}：${p.ganZhi}（日主）`;
      const ss = relToShiShen(dayGan, p.gan);
      return `- ${p.label}：${p.ganZhi}（天干：${ss || "—"}）`;
    })
    .join("\n");

  const wuxingLine = sorted
    .map(({ k, v }) => `${k}${v}`)
    .join("  ");

  // “用神”属于更复杂的体系；这里给倾向提示（可扩展）
  const most = sorted[0]?.k;
  const least = sorted[sorted.length - 1]?.k;

  return `# 规则化解读（学习版）

> 说明：以下为**可解释的规则化提示**，用于传统文化学习与自我观察。不同流派（子平、盲派、格局、调候等）对细节有差异；如用于重要决策，请以专业人士意见为准。

## 1) 日主概览

- **日主（日干）**：${dayGan}（${dayYY}${dayWX}）
- **月令（地支主气）**：${monthZhi}（${ZHI_MAIN_WUXING[monthZhi] ?? ""}）
- **旺衰（近似）**：${strong.level} —— ${strong.why}

## 2) 四柱（含十神提示）

${shiShenLines}

## 3) 五行分布（快速统计：天干 + 地支主气）

- **统计结果**：${wuxingLine}
- **偏多**：${most || "—"}
- **偏少**：${least || "—"}

> 注：这里的“五行统计”是**入门级近似**（未纳入藏干权重、旺衰系数、调候等）。但用来做第一层直觉判断很实用。

## 4) 方向提示（可扩展）

- 若日主偏旺：一般更需要“泄耗/制约”的力量来平衡（例如食伤、财、官杀等，视具体组合而定）。
- 若日主偏弱：一般更需要“生扶/同类”的力量来托底（例如印、比劫等，视具体组合而定）。

## 5) 你当前查看的运势切片

- **大运**：${(() => {
  const idx = ctx?.selectedDaYunIndex ?? 0;
  const dy = r.daYun[Math.min(Math.max(idx, 0), Math.max(r.daYun.length - 1, 0))];
  return dy ? `${dy.ganZhi}（${dy.startYear}-${dy.endYear}）` : "—";
})()}
- **流年**：${(() => {
  const y = ctx?.selectedLiuNianYear ?? r.liuNian[0]?.year;
  const ln = r.liuNian.find((x) => x.year === y);
  return ln ? `${ln.year} · ${ln.ganZhi}` : "—";
})()}

> 下一步我会把“大运/流年/流月”与十神、五行喜忌做联动，输出更像一份分段报告（事业/财运/情感/健康/学习等）。
`;
}

// -------------------------
// V2：按 11 个角度输出（偏报告体）
// -------------------------

const SHENGXIAO_BY_ZHI: Record<string, string> = {
  子: "鼠",
  丑: "牛",
  寅: "虎",
  卯: "兔",
  辰: "龙",
  巳: "蛇",
  午: "马",
  未: "羊",
  申: "猴",
  酉: "鸡",
  戌: "狗",
  亥: "猪",
};

function pickUseShenHint(dayGan: string, monthZhi: string, counts: Record<"木"|"火"|"土"|"金"|"水", number>) {
  const meWX = GAN_WUXING[dayGan];
  const season = ZHI_MAIN_WUXING[monthZhi];
  if (!meWX || !season) {
    return {
      strength: "未知",
      favorable: [] as string[],
      unfavorable: [] as string[],
      note: "信息不足，无法给出用神倾向。",
    };
  }

  // 旺衰近似沿用 V1
  const strong = (season === meWX) || (SHENG[season] === meWX);
  const weak = (SHENG[meWX] === season) || (KE[season] === meWX);
  const strength = strong ? "偏旺" : weak ? "偏弱" : "中和";

  // 用神倾向：偏旺 -> 喜泄耗/克制；偏弱 -> 喜生扶/同类
  const favorableWX: string[] = [];
  const unfavorableWX: string[] = [];

  if (strong) {
    favorableWX.push(SHENG[meWX], KE[meWX]);
    unfavorableWX.push(meWX, SHENG[season]);
  } else if (weak) {
    favorableWX.push(meWX, SHENG[meWX]);
    unfavorableWX.push(KE[meWX]);
  } else {
    // 中和：补最弱、抑最强
    const sorted = (Object.keys(counts) as any[])
      .map((k) => ({ k, v: (counts as any)[k] as number }))
      .sort((a, b) => b.v - a.v);
    favorableWX.push(sorted[sorted.length - 1].k);
    unfavorableWX.push(sorted[0].k);
  }

  return {
    strength,
    favorable: Array.from(new Set(favorableWX)).map((x) => `${x}（倾向）`),
    unfavorable: Array.from(new Set(unfavorableWX)).map((x) => `${x}（少碰）`),
    note: "用神属流派差异较大的部分，这里给的是“倾向提示”，用于学习与自省。",
  };
}

function getCountsFromSiZhu(siZhu: any[]) {
  const c = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 } as Record<"木"|"火"|"土"|"金"|"水", number>;
  for (const p of siZhu) {
    if (!p?.gan || !p?.zhi) continue;
    const gw = GAN_WUXING[p.gan];
    const zw = ZHI_MAIN_WUXING[p.zhi];
    if (gw) c[gw] += 1;
    if (zw) c[zw] += 1;
  }
  return c;
}

function fmtList(l: string[]) {
  return l.length ? l.join("、") : "—";
}

export function buildInterpretationMdV2(
  r: BaZiResult,
  ctx?: { selectedDaYunIndex?: number; selectedLiuNianYear?: number | null },
) {
  const year = r.siZhu.find((x) => x.label === "年柱");
  const month = r.siZhu.find((x) => x.label === "月柱");
  const day = r.siZhu.find((x) => x.label === "日柱");
  const time = r.siZhu.find((x) => x.label === "时柱");

  const dayGan = day?.gan ?? "";
  const monthZhi = month?.zhi ?? "";
  const yearZhi = year?.zhi ?? "";

  const counts = getCountsFromSiZhu([year, month, day, time]);
  const useShen = pickUseShenHint(dayGan, monthZhi, counts);

  const zodiac = SHENGXIAO_BY_ZHI[yearZhi] ? `生肖：${SHENGXIAO_BY_ZHI[yearZhi]}` : "生肖：—";

  const dyIdx = ctx?.selectedDaYunIndex ?? 0;
  const dy = r.daYun[Math.min(Math.max(dyIdx, 0), Math.max(r.daYun.length - 1, 0))];
  const lnYear = ctx?.selectedLiuNianYear ?? r.liuNian[0]?.year;
  const ln = r.liuNian.find((x) => x.year === lnYear);

  const shenShaAll = [year, month, day, time]
    .flatMap((p) => p?.shenSha ?? [])
    .filter(Boolean);

  const hasTaoHua = shenShaAll.some((x) => String(x).includes("桃花") || String(x).includes("咸池"));
  const hasYiMa = shenShaAll.includes("驿马");
  const hasWenChang = shenShaAll.includes("文昌贵人");
  const hasTianYi = shenShaAll.includes("天乙贵人");
  const hasTianYueDe = shenShaAll.includes("天德贵人") || shenShaAll.includes("月德贵人");
  const shenShaSummary = Array.from(new Set(shenShaAll)).slice(0, 20);

  return `# 命盘分析宣言（V2）

- **不神化**：我们把八字当作“象数语言”，用于自我观察，而非定命。
- **可解释**：每条结论尽量给出依据（五行、十神、旺衰、神煞等）。
- **可回测**：建议把结论当假设，用你的经历去验证与修正。
- **不用于高风险决策**：医疗、法律、投资等场景请用专业意见。

---

## 基本信息

- 阳历：${r.solar.ymdHms}
- 农历：${r.lunar.monthCn}月${r.lunar.dayCn} ${r.lunar.hourCn}时${r.lunar.isLeapMonth ? "（闰）" : ""}
- 四柱：${r.baZi.join(" ")}
- ${zodiac}
- 当前选中：大运 ${dy ? `${dy.ganZhi}（${dy.startYear}-${dy.endYear}）` : "—"}；流年 ${ln ? `${ln.year}·${ln.ganZhi}` : "—"}

## 1) 用神参考（倾向）

先把命局看成一个“能量系统”：日主是核心，月令决定气候，五行分布决定你更像用哪种方式做事。

- 旺衰：**${useShen.strength}**
- 倾向（更容易让你顺）：**${fmtList(useShen.favorable)}**
- 少碰（容易让你更拧巴）：**${fmtList(useShen.unfavorable)}**

> ${useShen.note}

**落地建议（更像师傅说人话的那种）**
- 偏旺：别再“硬顶”，要学会把能量导出去——输出/作品/运动/管理节奏；用规则和目标给自己“收口”。
- 偏弱：别急着逞强，先“蓄电”——学习、证书、长期主义、人脉与资源的积累；重要选择宁稳不冒。

## 2) 日柱分析

日柱是你这个人“最贴身”的信息：性情底色、亲密关系位、做事的惯性都在这里。

- 日柱：${day?.ganZhi ?? "—"}（日主：${dayGan || "—"}）
- 日支：${day?.zhi ?? "—"}
- 日支地势（星运）：${day?.diShi ?? "—"}；日支自坐：${day?.ziZuo ?? "—"}

**日主十神生态（看你更像靠什么成事）**
- 月干：${month?.gan ?? "—"}（${month?.shiShenGan ?? "—"}）——更像“外界给你的课题/压力/资源入口”。
- 时干：${time?.gan ?? "—"}（${time?.shiShenGan ?? "—"}）——更像“你后半生的发力点/输出方式”。

> 提示：日支也可以当“伴侣位/合作位”，逢冲合刑害时，在关系与合作上更容易出现阶段性波动；需要用沟通机制和边界把它稳住。

## 3) 生肖个性（仅作文化意象）

- ${SHENGXIAO_BY_ZHI[yearZhi] ? `属${SHENGXIAO_BY_ZHI[yearZhi]}` : "—"} 的典型意象偏向：反应速度、社交模式、风险偏好等。
- 建议：把它当“行为风格标签”，不要当“优劣评判”。

## 4) 五行之性

- 五行统计（近似）：木${counts.木} 火${counts.火} 土${counts.土} 金${counts.金} 水${counts.水}
- 解释：多者像“惯性”，少者像“短板/缺口”。

## 5) 性格分析

这里我用“十神+五行气质”把性格拆成可执行的画像。

- **印**：学习、复盘、体系化、被支持感。
- **食伤**：表达、创造、输出、品牌、自由度。
- **财**：资源交换、现实感、效率、结果导向。
- **官杀**：规则、责任、压力、边界、对自我要求。
- **比劫**：自我、同伴、竞争、主见、行动力。

你会更容易在“哪条路”上表现出强项：
- 如果印旺：适合走“专业主义/证书/研究型/长期积累”的路。
- 如果食伤旺：适合走“表达输出/产品创作/内容与影响力”的路。
- 如果财旺：适合走“商业化/运营/交易/资源整合”的路。
- 如果官杀旺：适合走“制度化组织/管理/合规/晋升体系”的路。

${hasWenChang ? "- 命局见 **文昌贵人**：学习力、写作表达、考试与专业技能更容易出成果；建议把‘输出’做成习惯（写、讲、做作品集）。" : ""}
${hasTianYi ? "- 命局见 **天乙贵人**：关键时刻更容易遇到愿意拉你一把的人；但要记住‘贵人只渡有准备的人’——准备越足，贵人越显。" : ""}
${hasTianYueDe ? "- 命局见 **天/月德**：更偏‘逢凶化吉’与贵气清名，做事宜守正，越走正道越顺。" : ""}

## 6) 爱情分析

- 重点看：日支（亲密关系位）、桃花、食伤与官杀的互动。
- ${hasTaoHua ? "命局见**桃花**：更容易被关注或更重视情感体验；建议把边界感和长期承诺说清楚。" : "未见明显桃花标记：更偏“慢热/看长期匹配/重稳定”。"}

## 7) 事业分析

- 重点看：官杀（规则/职责/晋升结构）、食伤（创造/影响力/个人品牌）、印（学习与证书）。
- ${hasYiMa ? "命局见**驿马**：事业路径可能与流动、差旅、跨城市/跨赛道有关；适合把“变化”变成策略。" : ""}

## 8) 财运分析

- 重点看：财星（资源获取与配置方式）+ 食伤（生财能力）+ 官杀（合规与风险）。
- 提示：如果你更偏“稳定现金流”，就把预算/复盘/风险隔离做成习惯；如果更偏“机会型”，就更要控制杠杆与情绪交易。

## 9) 健康分析（仅作生活建议，不替代医疗）

- 用五行偏向做生活提醒：
  - 木：肝胆/筋；火：心血管/睡眠；土：脾胃；金：呼吸皮肤；水：肾/内分泌/精力。
- 建议：长期作息、体检、运动与情绪管理优先级高于“命理结论”。

## 10) 凶祸分析（风险提示，避免恐吓）

我不会给你“吓人的断语”，但会把**风险点**说清楚，让你能提前布防。

- 我不会输出“具体灾祸/死亡时间”。
- 我只做**可执行的风险管理建议**：
  - ${hasYiMa ? "驿马较显：出行/差旅/通勤波动更大，‘疲劳驾驶/夜路/赶时间’是高风险点。" : "出行风险按常规管理即可。"}
  - 若官杀压力重：当心“急、硬、冲”的决策风格带来合同/合规/冲突风险；建议把关键节点流程化（留痕、复核、合同条款）。
  - 若食伤很旺：当心“嘴快、承诺过度、情绪表达过猛”造成关系与口舌；建议用书面确认、降低情绪化沟通。

> 你把‘风险’当成管理对象，就会发现：命理最大的价值不是算出来，而是**提前做对**。

## 11) 综合分析

把你这盘一句话总结：

- 你处在 **${useShen.strength}** 的底色中，关键是用 **${fmtList(useShen.favorable)}** 去做“平衡杠杆”，把优势变成稳定产出，把短板变成可控变量。

**我给你的三条“师傅式建议”**
1) **先立身后求财**：把一项核心能力练成“能换钱的硬通货”。
2) **先稳关系后谈浪漫**：亲密关系里，最值钱的是边界、沟通机制、长期同频。
3) **把运当节奏**：顺的时候扩张、逆的时候修内功；每一步都能解释、能复盘、能迭代。

## 附：神煞提示（只作加减分，不作定命）

- 本盘常用神煞（四柱汇总）：${fmtList(shenShaSummary)}

> 神煞必须和喜忌/旺衰/十神一起用：同一神煞在喜用与忌神环境里，呈现会不同。
`;
}
