// 神煞规则（常用速查表口径）
//
// 资料依据（用于算法口径）：
// - 百度百科《四柱神煞》词条中列出的常用查法（天乙、太极、天德月德、文昌、国印、德秀、学堂词馆、驿马、华盖、将星、金舆、天医、禄神、亡神、孤辰寡宿、咸池、空亡、十恶大败、孤鸾、四废等）
//   https://baike.baidu.com/item/%E5%9B%9B%E6%9F%B1%E7%A5%9E%E7%85%9E/9604255
// - 搜狐文章《八字中详论天月二德贵人》对“天德可能落支”的补充解释
//   https://www.sohu.com/a/226277071_100054174
//
// 注意：神煞流派繁多，存在口径差异。本项目按上述常用口径实现，并保留扩展入口。

export interface ShenShaContext {
  yearGan: string;
  yearZhi: string;
  monthZhi: string;
  dayGan: string;
  dayZhi: string;
  // 日柱（用于某些凶煞直接以日柱判）
  dayGanZhi: string;
}

export interface PillarKeyInfo {
  label: "年柱" | "月柱" | "日柱" | "时柱" | "命宫" | "身宫" | "胎元" | "胎息";
  gan: string;
  zhi: string;
  ganZhi: string;
}

// --- 常用映射表 ---

// 天乙贵人：甲戊并牛羊，乙己鼠猴乡，丙丁猪鸡位，壬癸兔蛇藏，庚辛逢虎马
const TIAN_YI_BY_GAN: Record<string, string[]> = {
  甲: ["丑", "未"],
  戊: ["丑", "未"],
  乙: ["子", "申"],
  己: ["子", "申"],
  丙: ["亥", "酉"],
  丁: ["亥", "酉"],
  壬: ["卯", "巳"],
  癸: ["卯", "巳"],
  庚: ["寅", "午"],
  辛: ["寅", "午"],
};

// 太极贵人：甲乙子午；丙丁卯酉；戊己丑未辰戌；庚辛寅亥；壬癸巳申
const TAI_JI_BY_GAN: Record<string, string[]> = {
  甲: ["子", "午"],
  乙: ["子", "午"],
  丙: ["卯", "酉"],
  丁: ["卯", "酉"],
  戊: ["丑", "未", "辰", "戌"],
  己: ["丑", "未", "辰", "戌"],
  庚: ["寅", "亥"],
  辛: ["寅", "亥"],
  壬: ["巳", "申"],
  癸: ["巳", "申"],
};

// 文昌贵人：甲乙巳午；丙戊申；丁己酉；庚亥；辛子；壬寅；癸卯
const WEN_CHANG_BY_GAN: Record<string, string[]> = {
  甲: ["巳", "午"],
  乙: ["巳", "午"],
  丙: ["申"],
  戊: ["申"],
  丁: ["酉"],
  己: ["酉"],
  庚: ["亥"],
  辛: ["子"],
  壬: ["寅"],
  癸: ["卯"],
};

// 国印贵人：甲戌 乙亥 丙丑 丁寅 戊丑 己寅 庚辰 辛巳 壬未 癸申
const GUO_YIN_BY_GAN: Record<string, string> = {
  甲: "戌",
  乙: "亥",
  丙: "丑",
  丁: "寅",
  戊: "丑",
  己: "寅",
  庚: "辰",
  辛: "巳",
  壬: "未",
  癸: "申",
};

// 禄神：甲寅 乙卯 丙戊巳 丁己午 庚申 辛酉 壬亥 癸子
const LU_SHEN_BY_GAN: Record<string, string> = {
  甲: "寅",
  乙: "卯",
  丙: "巳",
  戊: "巳",
  丁: "午",
  己: "午",
  庚: "申",
  辛: "酉",
  壬: "亥",
  癸: "子",
};

// 天德贵人：以月支查（既可能落天干也可能落地支）
// 寅月丁、卯月申、辰月壬、巳月辛、午月亥、未月甲、申月癸、酉月寅、戌月丙、亥月乙、子月巳、丑月庚
const TIAN_DE_BY_MONTH_ZHI: Record<string, string> = {
  寅: "丁",
  卯: "申",
  辰: "壬",
  巳: "辛",
  午: "亥",
  未: "甲",
  申: "癸",
  酉: "寅",
  戌: "丙",
  亥: "乙",
  子: "巳",
  丑: "庚",
};

// 月德贵人：寅午戌月见丙；申子辰月见壬；亥卯未月见甲；巳酉丑月见庚
const YUE_DE_BY_MONTH_GROUP: Array<{ group: string[]; gan: string }> = [
  { group: ["寅", "午", "戌"], gan: "丙" },
  { group: ["申", "子", "辰"], gan: "壬" },
  { group: ["亥", "卯", "未"], gan: "甲" },
  { group: ["巳", "酉", "丑"], gan: "庚" },
];

// 德秀贵人：按月令，德/秀天干（常用表）
const DE_XIU_BY_MONTH_GROUP: Array<{ group: string[]; de: string[]; xiu: string[] }> = [
  { group: ["寅", "午", "戌"], de: ["丙", "丁"], xiu: ["戊", "癸"] },
  { group: ["申", "子", "辰"], de: ["壬", "癸", "戊", "己"], xiu: ["丙", "辛", "甲", "己"] },
  { group: ["巳", "酉", "丑"], de: ["庚", "辛"], xiu: ["乙", "庚"] },
  { group: ["亥", "卯", "未"], de: ["甲", "乙"], xiu: ["丁", "壬"] },
];

// 学堂：金命巳、木命亥、水命申、土命申、火命寅（这里“命”按日干五行近似）
const GAN_WUXING: Record<string, "木" | "火" | "土" | "金" | "水"> = {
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
const XUE_TANG_BY_WUXING: Record<string, string> = {
  金: "巳",
  木: "亥",
  水: "申",
  土: "申",
  火: "寅",
};

// 词馆：以年干或日干为主，看四柱是否见到指定“干支”
const CI_GUAN_BY_GAN: Record<string, string> = {
  甲: "庚寅",
  乙: "辛卯",
  丙: "乙巳",
  丁: "戊午",
  戊: "丁巳",
  己: "庚午",
  庚: "壬申",
  辛: "癸酉",
  壬: "癸亥",
  癸: "壬戌",
};

// 驿马：申子辰寅；寅午戌申；巳酉丑亥；亥卯未巳
const YI_MA_BY_ZHI_GROUP: Record<string, string> = {
  申: "寅",
  子: "寅",
  辰: "寅",
  寅: "申",
  午: "申",
  戌: "申",
  巳: "亥",
  酉: "亥",
  丑: "亥",
  亥: "巳",
  卯: "巳",
  未: "巳",
};

// 华盖：寅午戌戌；亥卯未未；申子辰辰；巳酉丑丑
const HUA_GAI_BY_ZHI_GROUP: Record<string, string> = {
  寅: "戌",
  午: "戌",
  戌: "戌",
  亥: "未",
  卯: "未",
  未: "未",
  申: "辰",
  子: "辰",
  辰: "辰",
  巳: "丑",
  酉: "丑",
  丑: "丑",
};

// 将星：寅午戌午；巳酉丑酉；申子辰子；亥卯未卯
const JIANG_XING_BY_ZHI_GROUP: Record<string, string> = {
  寅: "午",
  午: "午",
  戌: "午",
  巳: "酉",
  酉: "酉",
  丑: "酉",
  申: "子",
  子: "子",
  辰: "子",
  亥: "卯",
  卯: "卯",
  未: "卯",
};

// 金舆：甲龙乙蛇丙戊羊，丁己猴歌庚犬方，辛猪壬牛癸逢虎
const JIN_YU_BY_GAN: Record<string, string> = {
  甲: "辰",
  乙: "巳",
  丙: "未",
  戊: "未",
  丁: "申",
  己: "申",
  庚: "戌",
  辛: "亥",
  壬: "丑",
  癸: "寅",
};

// 天医：以月支查：寅月丑、卯月寅、...、丑月子（顺推一位）
const TIAN_YI_BY_MONTH_ZHI: Record<string, string> = {
  寅: "丑",
  卯: "寅",
  辰: "卯",
  巳: "辰",
  午: "巳",
  未: "午",
  申: "未",
  酉: "申",
  戌: "酉",
  亥: "戌",
  子: "亥",
  丑: "子",
};

// 亡神：寅午戌巳；亥卯未寅；巳酉丑申；申子辰亥
const WANG_SHEN_BY_ZHI_GROUP: Record<string, string> = {
  寅: "巳",
  午: "巳",
  戌: "巳",
  亥: "寅",
  卯: "寅",
  未: "寅",
  巳: "申",
  酉: "申",
  丑: "申",
  申: "亥",
  子: "亥",
  辰: "亥",
};

// 孤辰寡宿：以年支为准
const GU_CHEN_BY_YEAR_ZHI: Record<string, string> = {
  亥: "寅",
  子: "寅",
  丑: "寅",
  寅: "巳",
  卯: "巳",
  辰: "巳",
  巳: "申",
  午: "申",
  未: "申",
  申: "亥",
  酉: "亥",
  戌: "亥",
};
const GUA_SU_BY_YEAR_ZHI: Record<string, string> = {
  亥: "戌",
  子: "戌",
  丑: "戌",
  寅: "丑",
  卯: "丑",
  辰: "丑",
  巳: "辰",
  午: "辰",
  未: "辰",
  申: "未",
  酉: "未",
  戌: "未",
};

// 咸池(桃花)：申子辰卯；寅午戌酉；巳酉丑子；亥卯未午
const XIAN_CHI_BY_ZHI_GROUP: Record<string, string> = {
  申: "卯",
  子: "卯",
  辰: "卯",
  寅: "酉",
  午: "酉",
  戌: "酉",
  巳: "子",
  酉: "子",
  丑: "子",
  亥: "午",
  卯: "午",
  未: "午",
};

const SHI_E_DA_BAI_DAYS = new Set(["甲辰", "乙巳", "壬申", "丙申", "丁亥", "庚辰", "戊戌", "癸亥", "辛巳", "己丑"]);
const SI_FEI_DAYS = new Set(["庚申", "辛酉", "壬子", "癸亥", "甲寅", "乙卯", "丙午", "丁巳"]);
const GU_LUAN_DAYS = new Set(["乙巳", "丁巳", "辛亥", "戊申", "壬寅", "戊午", "壬子", "丙午"]);

function monthGroupGan(monthZhi: string) {
  return YUE_DE_BY_MONTH_GROUP.find((x) => x.group.includes(monthZhi))?.gan;
}

function monthGroupDeXiu(monthZhi: string) {
  return DE_XIU_BY_MONTH_GROUP.find((x) => x.group.includes(monthZhi));
}

function add(out: string[], cond: boolean, name: string) {
  if (cond) out.push(name);
}

export function computeShenShaForPillar(ctx: ShenShaContext, pillar: PillarKeyInfo): string[] {
  const { yearGan, yearZhi, monthZhi, dayGan, dayZhi, dayGanZhi } = ctx;
  const { gan, zhi, ganZhi, label } = pillar;

  const out: string[] = [];

  // 以年干、日干起（天乙/太极/文昌/国印/禄神/金舆）
  add(out, TIAN_YI_BY_GAN[yearGan]?.includes(zhi) || TIAN_YI_BY_GAN[dayGan]?.includes(zhi), "天乙贵人");
  add(out, TAI_JI_BY_GAN[yearGan]?.includes(zhi) || TAI_JI_BY_GAN[dayGan]?.includes(zhi), "太极贵人");
  add(out, WEN_CHANG_BY_GAN[yearGan]?.includes(zhi) || WEN_CHANG_BY_GAN[dayGan]?.includes(zhi), "文昌贵人");
  add(out, GUO_YIN_BY_GAN[yearGan] === zhi || GUO_YIN_BY_GAN[dayGan] === zhi, "国印贵人");
  add(out, LU_SHEN_BY_GAN[dayGan] === zhi, "禄神");
  add(out, JIN_YU_BY_GAN[dayGan] === zhi || JIN_YU_BY_GAN[yearGan] === zhi, "金舆");

  // 天德/月德：以月支查
  const tianDeKey = TIAN_DE_BY_MONTH_ZHI[monthZhi];
  if (tianDeKey) {
    add(out, gan === tianDeKey || zhi === tianDeKey, "天德贵人");
  }
  const yueDeGan = monthGroupGan(monthZhi);
  if (yueDeGan) {
    add(out, gan === yueDeGan, "月德贵人");
  }

  // 德秀：月令决定“德/秀”天干集合
  const dx = monthGroupDeXiu(monthZhi);
  if (dx) {
    add(out, dx.de.includes(gan) || dx.xiu.includes(gan), "德秀贵人");
  }

  // 学堂：按日干五行近似
  const wuxing = GAN_WUXING[dayGan];
  if (wuxing) {
    add(out, XUE_TANG_BY_WUXING[wuxing] === zhi, "学堂");
  }

  // 词馆：按年干或日干
  add(out, CI_GUAN_BY_GAN[yearGan] === ganZhi || CI_GUAN_BY_GAN[dayGan] === ganZhi, "词馆");

  // 驿马/华盖/将星/亡神/咸池：以年支或日支为主
  const baseZhi = yearZhi || dayZhi;
  add(out, YI_MA_BY_ZHI_GROUP[baseZhi] === zhi, "驿马");
  add(out, HUA_GAI_BY_ZHI_GROUP[baseZhi] === zhi, "华盖");
  add(out, JIANG_XING_BY_ZHI_GROUP[baseZhi] === zhi, "将星");
  add(out, WANG_SHEN_BY_ZHI_GROUP[baseZhi] === zhi, "亡神");
  add(out, XIAN_CHI_BY_ZHI_GROUP[baseZhi] === zhi, "咸池(桃花)");

  // 天医：按月支查其它支
  add(out, TIAN_YI_BY_MONTH_ZHI[monthZhi] === zhi, "天医");

  // 孤辰寡宿：按年支
  add(out, GU_CHEN_BY_YEAR_ZHI[yearZhi] === zhi, "孤辰");
  add(out, GUA_SU_BY_YEAR_ZHI[yearZhi] === zhi, "寡宿");

  // 日柱类凶煞（只在日柱标识）
  if (label === "日柱") {
    add(out, SHI_E_DA_BAI_DAYS.has(dayGanZhi), "十恶大败");
    add(out, SI_FEI_DAYS.has(dayGanZhi), "四废");
    add(out, GU_LUAN_DAYS.has(dayGanZhi), "孤鸾煞");
  }

  // 去重
  return Array.from(new Set(out));
}
