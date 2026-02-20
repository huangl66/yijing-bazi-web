/*
  UI style reminder: "玄墨金箔 · 卦象符印"
  - 本文件负责生成“Word版八字详批报告”的文案口吻（深度解析 + 建议）
  - 目标：让网页端展示的叙述方式与《八字详批报告（V2 11维专家版）》一致
*/

import type { BaZiResult, SiZhuPillar } from "@/lib/bazi";

function pick(siZhu: SiZhuPillar[], label: SiZhuPillar["label"]) {
  return siZhu.find((x) => x.label === label);
}

function joinLines(lines: string[]) {
  return lines.filter(Boolean).join("\n\n");
}

function mdBullet(items: string[]) {
  if (!items.length) return "";
  return items.map((x) => `- ${x}`).join("\n");
}

function titleKv(label: string, value: string) {
  return `**${label}：** ${value}`;
}

function ganZhiLine(result: BaZiResult) {
  const year = pick(result.siZhu, "年柱")?.ganZhi ?? "—";
  const month = pick(result.siZhu, "月柱")?.ganZhi ?? "—";
  const day = pick(result.siZhu, "日柱")?.ganZhi ?? "—";
  const time = pick(result.siZhu, "时柱")?.ganZhi ?? "—";
  return `**${year}** 年 **${month}** 月 **${day}** 日 **${time}** 时`;
}

function shenShaSummary(result: BaZiResult) {
  // 汇总（去重）
  const set = new Set<string>();
  for (const p of result.siZhu) {
    for (const s of p.shenSha ?? []) set.add(s);
  }
  const list = Array.from(set).filter((x) => x && x !== "—");
  if (!list.length) return "（本次口径未检出明确神煞，或待补全规则）";
  return list.map((x) => `- ${x}`).join("\n");
}

/**
 * 生成“Word叙述口吻”的详批报告（Markdown）
 * 注意：这里不再输出旧版“规则化提示/简短结论”。
 */
export function buildReportDocStyleMd(result: BaZiResult) {
  const dayP = pick(result.siZhu, "日柱");
  const dayGan = dayP?.gan ?? "";
  const dayZhi = dayP?.zhi ?? "";

  const genderCn = result.input.gender === "male" ? "男" : "女";
  const calCn = result.input.calendarType === "solar" ? "公历（阳历）" : "农历";

  // 这里用“模板式”行文：先摘要，再分维度
  const intro = joinLines([
    `本报告基于您提供的出生信息，依据传统子平命理逻辑推演而成。命理仅供参考，命运掌握在自己手中。`,
    `请注意：命盘展示的是“出厂设置”与“潜在趋势”，后天的环境选择与个人努力可以显著调整人生轨迹。`,
  ]);

  const baseInfo = joinLines([
    `### 基础信息与排盘摘要`,
    titleKv("性别", genderCn),
    titleKv("历法", calCn),
    titleKv("阳历时间", result.solar.ymdHms),
    titleKv(
      "农历时间",
      `${result.lunar.monthCn}月${result.lunar.dayCn} ${result.lunar.hourCn}时${result.lunar.isLeapMonth ? "（闰）" : ""}`,
    ),
    titleKv("八字干支", ganZhiLine(result)),
    "\n> ⚠️ 复算提示：本报告所有推演均基于上述时间。若实际出生时间有误，或需真太阳时校正，请修正后重新生成。",
  ]);

  const plateHint = joinLines([
    `### 四柱命盘（要点提示）`,
    `以下为您四柱（年/月/日/时）及扩展宫位（命宫/身宫/胎元/胎息）的概要信息。详细表格请以上方排盘为准。`,
  ]);

  const shenSha = joinLines([
    `### 神煞清单与使用说明`,
    `神煞是中国传统命理中的辅助判断工具。请注意：**神煞不能单独决定吉凶**，必须结合五行喜忌和十神旺衰综合判断。吉神在忌神位可能无力，凶煞在喜用位也可能转化为权柄。`,
    `\n**本盘神煞（汇总去重）：**\n${shenShaSummary(result)}`,
  ]);

  // 维度正文（保持 Word 的“标题 + 要点 + 深度解析 + 建议”结构）
  const section1 = joinLines([
    `### 1. 用神参考（能量倾向）`,
    mdBullet([
      `本段以“日主强弱 + 喜忌取用”为总纲，帮助您把握整盘能量走向。`,
      `若后续你希望严格按某一门派（扶抑/调候/格局/从化等）口径，我可以将取用逻辑固定为你指定的规则。`,
    ]),
    `\n**深度解析：** 以日主“${dayGan || "—"}”为核心，需先观月令、通根、透干与刑冲合害，再定旺衰与取用。当前网页端将“详批叙述方式”对齐 Word 版模板，但取用与细断仍会随着你输入的生辰而动态变化。`,
    `\n**💡 建议：**\n${mdBullet([
      `先抓大方向：明确喜用后，再看行业选择、城市方位、作息习惯与人际边界。`,
      `遇到重大决策，以“喜用得力”的年份/月令做推进窗口；忌神重时以守为主。`,
    ])}`,
  ]);

  const section2 = joinLines([
    `### 2. 日柱分析（核心自我）`,
    mdBullet([
      `日柱：${dayP?.ganZhi ?? "—"}。`,
      `日干为“${dayGan || "—"}”，日支为“${dayZhi || "—"}”，象征您的核心气质与做事底色。`,
    ]),
    `\n**深度解析：** 日柱最像“一个人的灵魂签名”。它决定了您在压力下的反应方式、在亲密关系中的表达模式，以及面对机会时的取舍。`,
    `\n**💡 建议：**\n${mdBullet([
      `把优势变成可复用的方法论（作品、流程、框架），而不是只靠状态与灵感。`,
      `在关系里学会“说明白需求”，不要让对方猜。`,
    ])}`,
  ]);

  const section3 = joinLines([
    `### 3. 生肖个性（外在形象）`,
    mdBullet([
      `生肖以年支为主，更多体现“外在给人的第一印象”与“社会角色倾向”。`,
    ]),
    `\n**深度解析：** 生肖可看作一种“外壳气质”，它会影响您在人群中的站位、说话方式与安全感来源。真正的性格成因仍以四柱十神为主。`,
    `\n**💡 建议：**\n${mdBullet([
      `用生肖的“长处”做社交名片，用四柱的“短板”做自我修炼。`,
    ])}`,
  ]);

  const section4 = joinLines([
    `### 4. 五行之性（平衡检视）`,
    mdBullet([
      `此段重点看五行偏颇：哪一行过旺、哪一行偏弱。`,
      `五行不是“缺就补”这么简单，要以“喜用”来定补救方向。`,
    ]),
    `\n**深度解析：** 当某一五行过旺，往往表现为性格与生活方式的“过度使用”；当某一五行偏弱，往往表现为对应领域的“缺乏规则/缺乏资源/缺乏支持”。`,
    `\n**💡 建议：**\n${mdBullet([
      `把“补五行”落在生活结构上：作息、运动、饮食、工作场景与长期技能。`,
      `优先补“能让你稳定产出”的那一行，而不是只追求心理安慰。`,
    ])}`,
  ]);

  const section5 = joinLines([
    `### 5. 性格分析（心理侧写）`,
    mdBullet([
      `性格以十神分布与旺衰为主：比劫、食伤、财、官、印分别对应不同的心理驱动力。`,
    ]),
    `\n**深度解析：** 你最强的那股能量，就是你最容易“用过头”的地方；你最弱的那股能量，就是你最需要“借外力”的地方。`,
    `\n**💡 建议：**\n${mdBullet([
      `建立“冷静期”机制：情绪很满时，延迟决策。`,
      `与自己互补的人合作：让“你缺的那一行”成为团队配置。`,
    ])}`,
  ]);

  const section6 = joinLines([
    `### 6. 爱情分析（情感模式）`,
    mdBullet([
      `感情以夫妻宫（日支）与配偶星（财/官）为主，同时参考桃花、合冲与大运流年触发。`,
    ]),
    `\n**深度解析：** 关系的核心不是“有没有缘”，而是“能不能长期相处”。你的命盘往往会指出：你被什么类型吸引、你在关系里最容易卡在哪。`,
    `\n**💡 建议：**\n${mdBullet([
      `把“边界”说清楚：金钱观、时间分配、社交与家人优先级。`,
      `关系要靠经营：稳定的陪伴与一致的行动，比浪漫更重要。`,
    ])}`,
  ]);

  const section7 = joinLines([
    `### 7. 事业分析（职场天赋）`,
    mdBullet([
      `事业以用神、食伤（才华输出）、官杀（规则/职位）、财星（资源/商业）与印星（学习/体系）综合判断。`,
    ]),
    `\n**深度解析：** 你的“事业运”本质是：你擅长把哪种能量转化为成果。若你的命局偏向开拓，则不宜困在过度流程；若偏向守成，则要避免频繁折腾。`,
    `\n**💡 建议：**\n${mdBullet([
      `把职业路线写成“十年规划”，并以大运为节奏节点做迭代。`,
      `不要只看兴趣：用神对应的行业属性，往往更能让你走得久。`,
    ])}`,
  ]);

  const section8 = joinLines([
    `### 8. 财运分析（财富能级）`,
    mdBullet([
      `财运不等于“能赚多少钱”，更看“能不能守住、能不能复制、能不能抗风险”。`,
    ]),
    `\n**深度解析：** 身强担财的人，机会来时敢冲；但如果“守财结构”不足，就容易左手进右手出。真正的财富来自长期复利与规则。`,
    `\n**💡 建议：**\n${mdBullet([
      `强制储蓄/预算：先留存再消费。`,
      `高风险投资要设置止损线；合伙必须合同先行。`,
    ])}`,
  ]);

  const section9 = joinLines([
    `### 9. 健康分析（养生重点）`,
    mdBullet([
      `健康以五行偏颇与刑冲为参考，更多用于“风险提醒”而非医学诊断。`,
    ]),
    `\n**深度解析：** 当某行过旺或受冲，往往对应某类系统容易“过劳/失衡”。养生的关键不是短期补品，而是长期的作息与情绪管理。`,
    `\n**💡 建议：**\n${mdBullet([
      `把睡眠当第一补药：规律入睡、减少熬夜。`,
      `定期体检与运动：以“可持续”为原则，不追求短期强度。`,
    ])}`,
  ]);

  const section10 = joinLines([
    `### 10. 凶祸分析（风险管理）`,
    mdBullet([
      `此段只做“风险点提醒”，重点观察冲克严重之处，以及在特定流年被触发的概率。`,
    ]),
    `\n**深度解析：** 命局中的冲克，就像“系统的薄弱环节”。平时无事，一旦遇到相同性质的大运流年，就容易被放大成事件。`,
    `\n**💡 建议：**\n${mdBullet([
      `在冲克被触发的年份：少做高风险决定，出行与合同更谨慎。`,
      `与其迷信化解，不如做“可执行的风控”：备份、保险、留证、守规则。`,
    ])}`,
  ]);

  const section11 = joinLines([
    `### 11. 综合分析（总结建议）`,
    `**总评：** 你的命盘最重要的不是“吉凶”，而是“如何把能量用对地方”。当你顺势而为、把优势转化为长期结构，你的人生会越来越稳、越来越强。`,
    `\n**📅 近期阶段建议：**\n${mdBullet([
      `短期（1-3 年）：把基础打牢——证书、作品、现金流、身体。`,
      `中期（3-10 年）：选择一个赛道深耕，逐步做出“可复制的成果”。`,
      `长期（10 年以上）：以身心平衡为底盘，成为某领域的专家/管理者/主理人。`,
    ])}`,
  ]);

  const luckGuide = joinLines([
    `### 运势阅读方法（大运 / 流年 / 流月）`,
    mdBullet([
      `大运管十年：决定人生大方向。先看是否补足命局喜用。`,
      `流年管一年：决定当年具体事件，重点看与命局、与大运的刑冲合害。`,
      `流月管一月：决定事件发生的具体时机，用于微调行动节奏。`,
    ]),
    `\n**⭐ 三大用运策略**\n${mdBullet([
      `顺时扩张：大运流年皆为喜用时，敢于扩张、投资、推进关键事项。`,
      `逆时修内：忌神重时，收缩防守、修内功、少做重大决策。`,
      `关键节点复盘：交运前后气场波动大，适合复盘与重新规划十年路径。`,
    ])}`,
  ]);

  const disclaimer = joinLines([
    `### 免责声明`,
    `本报告依据传统中国命理学原理及您提供的生辰信息生成，仅供**个人娱乐、文化研究与自我探索**之用。`,
    `\n- **非宿命论：** 命理分析展示的是趋势可能性，而非绝对宿命。`,
    `- **非专业建议：** 不构成医疗诊断、法律意见或投资建议。重大决策请咨询持证专业人士。`,
    `- **隐私保护：** 仅用于本次报告实时生成，不用于其他商业用途。`,
  ]);

  return joinLines([
    `## 八字详批报告（网页呈现版）`,
    intro,
    baseInfo,
    plateHint,
    shenSha,
    `---`,
    `## 命盘详批（11 维专家版）`,
    section1,
    section2,
    section3,
    section4,
    section5,
    section6,
    section7,
    section8,
    section9,
    section10,
    section11,
    `---`,
    luckGuide,
    disclaimer,
  ]);
}
