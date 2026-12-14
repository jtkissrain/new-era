import { DIFFICULTY_CONFIG } from '../data/initialData';
import {
  Character,
  Enterprise,
  EnterpriseBlueprint,
  GameState,
  GovPost,
  IdeologyDistribution,
  MarriageBonusSummary,
  PersonalityType,
  QuarterlyProjection,
  ReformBill,
  StatKey,
} from '../types/game';

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

/**
 * 亲疏度可突破 100（下限 -100，无硬顶），按阶梯显示关系境界
 */
export function getClosenessTier(closeness: number): {
  label: string;
  color: string;
  barPct: number;
} {
  if (closeness >= 200) {
    return { label: '至死不渝', color: 'text-gold-200', barPct: 100 };
  }
  if (closeness >= 150) {
    return { label: '肝胆相照', color: 'text-fuchsia-300', barPct: 92 };
  }
  if (closeness >= 100) {
    return { label: '生死相托', color: 'text-emerald-300', barPct: 80 };
  }
  if (closeness >= 60) {
    return { label: '信任亲厚', color: 'text-teal-300', barPct: 65 };
  }
  if (closeness >= 0) {
    return { label: '寻常往来', color: 'text-amber-300', barPct: 40 };
  }
  return { label: '疏离芥蒂', color: 'text-rose-400', barPct: 15 };
}

/**
 * 亲疏度超过 100 后继续提供平滑递增收益（100 -> +20%，150 -> +28%，200 -> +35%，上限 +45%）
 */
export function getClosenessEfficiencyFactor(closeness: number): number {
  if (closeness < 0) {
    return Math.max(0.65, 1 + closeness / 220);
  }
  if (closeness <= 100) {
    return 1 + (closeness / 100) * 0.2;
  }
  // 100 以上按对数/递减曲线继续成长
  const extra = Math.min(0.25, ((closeness - 100) / (closeness - 100 + 110)) * 0.34);
  return 1.2 + extra;
}

export function getHighestStatKey(char: Character): StatKey {
  const entries: [StatKey, number][] = [
    ['economy', char.stats.economy],
    ['engineering', char.stats.engineering],
    ['politics', char.stats.politics],
    ['integrity', char.stats.integrity],
  ];
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][0];
}

export function getConcubineAuraDescription(char: Character): string {
  const mult = char.maritalRole === 'equal_wife' ? 2 : 1;
  const top = getHighestStatKey(char);
  if (top === 'economy') return `全产业收益 +${4 * mult}%`;
  if (top === 'engineering') return `每季科研 +${4 * mult}`;
  if (top === 'politics') return `每季声望 +${2 * mult}`;
  return `反扑衰减 +${(0.5 * mult).toFixed(1)}/季`;
}

/**
 * 统计家主妻妾与撮合婚配带来的全部常驻增益
 */
export function calculateMarriageBonuses(state: GameState): MarriageBonusSummary {
  const head = state.characters.find((c) => c.relation === 'head');
  let wifeExpenseDiscountPct = 0;
  let wifePoliticalBonus = 0;
  let concubineIncomeBonusPct = 0;
  let concubineScienceBonus = 0;
  let concubinePoliticalBonus = 0;
  let concubineResistanceDecay = 0;

  if (head) {
    const wife = state.characters.find(
      (c) => c.spouseId === head.id && c.maritalRole === 'wife'
    );
    if (wife) {
      wifeExpenseDiscountPct = 18;
      wifePoliticalBonus = Math.max(2, Math.round(wife.stats.politics / 22));
    }

    const concubines = state.characters.filter(
      (c) =>
        c.spouseId === head.id &&
        (c.maritalRole === 'concubine' || c.maritalRole === 'equal_wife')
    );
    for (const c of concubines) {
      const mult = c.maritalRole === 'equal_wife' ? 2 : 1;
      const top = getHighestStatKey(c);
      if (top === 'economy') concubineIncomeBonusPct += 4 * mult;
      else if (top === 'engineering') concubineScienceBonus += 4 * mult;
      else if (top === 'politics') concubinePoliticalBonus += 2 * mult;
      else concubineResistanceDecay += 0.5 * mult;
    }
  }

  const marriedCouplesCount = Math.floor(
    state.characters.filter((c) => c.maritalRole === 'married' && c.relation !== 'head').length / 2
  );

  return {
    wifeExpenseDiscountPct,
    wifePoliticalBonus,
    concubineIncomeBonusPct,
    concubineScienceBonus,
    concubinePoliticalBonus,
    concubineResistanceDecay: round1(concubineResistanceDecay),
    marriedCouplesCount,
  };
}

/**
 * 保证三者思潮总和严格恒等于 100（精确到一位小数）
 */
export function shiftIdeology(
  current: IdeologyDistribution,
  delta: Partial<IdeologyDistribution>
): IdeologyDistribution {
  let sci = clamp(current.modernScience + (delta.modernScience ?? 0), 0, 100);
  let ega = clamp(current.egalitarianism + (delta.egalitarianism ?? 0), 0, 100);

  if (delta.confucianism && delta.confucianism > 0) {
    const gain = delta.confucianism;
    const progTotal = sci + ega;
    if (progTotal > 0) {
      const actualGain = Math.min(gain, progTotal);
      sci = Math.max(0, sci - actualGain * (sci / progTotal));
      ega = Math.max(0, ega - actualGain * (ega / progTotal));
    }
  } else if (sci + ega > 100) {
    const ratio = 100 / (sci + ega);
    sci *= ratio;
    ega *= ratio;
  }

  const rSci = round1(clamp(sci, 0, 100));
  const rEga = round1(clamp(ega, 0, 100));
  let rConf = round1(100 - rSci - rEga);

  if (rConf < 0) {
    const excess = Math.abs(rConf);
    rConf = 0;
    if (rSci >= rEga) {
      return {
        confucianism: 0,
        modernScience: round1(rSci - excess),
        egalitarianism: rEga,
      };
    }
    return {
      confucianism: 0,
      modernScience: rSci,
      egalitarianism: round1(rEga - excess),
    };
  }

  return {
    confucianism: rConf,
    modernScience: rSci,
    egalitarianism: rEga,
  };
}

export function isBillPassed(bills: ReformBill[], id: string): boolean {
  return bills.some((b) => b.id === id && b.passed);
}

export function isTechUnlocked(state: GameState, techId?: string): boolean {
  if (!techId) return true;
  return state.techNodes.some((t) => t.id === techId && t.unlocked);
}

export function isBlueprintUnlocked(bp: EnterpriseBlueprint, state: GameState): boolean {
  return isTechUnlocked(state, bp.requiredTechId);
}

export function getEnterpriseUpgradeCost(ent: Enterprise): number {
  return Math.round(ent.upgradeBaseCost * Math.pow(1.62, ent.level - 1));
}

export function isHighEqualityReformUnlocked(state: GameState): boolean {
  return (
    isBillPassed(state.reformBills, 'bill_women_3') ||
    isTechUnlocked(state, 'tech_equality_manifesto')
  );
}

/**
 * 家族开支细项：基础奉养费 + 工作/读书额外费用
 * 正妻「执掌中馈」减免全族基础费 -18%；撮合已婚夫妻同居减免基础费 -25%
 */
export function calculateCharacterExpense(
  char: Character,
  expenseMult = 1,
  wifeDiscountPct = 0
): {
  base: number;
  work: number;
  study: number;
} {
  if (char.relation === 'head') {
    return { base: 0, work: 0, study: 0 };
  }

  let base = 26;
  if (char.isMinor) {
    base = 16;
  } else if (char.relation === 'direct_family') {
    base = 42;
  } else if (char.relation === 'branch_family') {
    base = 32;
  } else if (
    char.maritalRole === 'wife' ||
    char.maritalRole === 'concubine' ||
    char.maritalRole === 'equal_wife'
  ) {
    base = 34;
  }

  // 撮合已婚夫妻合住减免 25% 基础开销
  if (char.maritalRole === 'married') {
    base *= 0.75;
  }
  // 正妻执掌中馈全族基础费减免
  if (wifeDiscountPct > 0) {
    base *= 1 - wifeDiscountPct / 100;
  }

  let work = 0;
  let study = 0;
  if (char.role === 'student') {
    study = 40;
  } else if (char.role === 'merchant' || char.role === 'engineer') {
    work = 34;
  } else if (char.role === 'official') {
    work = 48;
  }

  return {
    base: Math.round(base * expenseMult),
    work: Math.round(work * expenseMult),
    study: Math.round(study * expenseMult),
  };
}

export function getCharacterManagementEligibility(
  char: Character,
  ent: Enterprise,
  bills: ReformBill[]
): { eligible: boolean; reason?: string } {
  if (char.isMinor || char.age < 16) {
    return { eligible: false, reason: '尚未成年（满16岁可任职）' };
  }
  if (char.role === 'official') {
    return { eligible: false, reason: '现任朝廷实权官职' };
  }
  if (char.gender === 'female') {
    if (!char.isUnlocked || !isBillPassed(bills, 'bill_women_1')) {
      return { eligible: false, reason: '需先通过《废除缠足与兴办女学》' };
    }
    if (ent.roleType === 'merchant' && !isBillPassed(bills, 'bill_women_2')) {
      return { eligible: false, reason: '需先通过《女子财产继承与独立经商权》' };
    }
  }
  return { eligible: true };
}

export function getCharacterExamEligibility(
  char: Character,
  bills: ReformBill[]
): { eligible: boolean; reason?: string } {
  if (char.isMinor || char.age < 16) {
    return { eligible: false, reason: '尚未成年（满16岁可报考）' };
  }
  if (char.examPassed) {
    return { eligible: false, reason: `已获【${char.examRank ?? '进士'}】功名` };
  }
  if (char.registeredForExam) {
    return { eligible: false, reason: '已报名今年春闱，静候春季放榜' };
  }
  if (!isBillPassed(bills, 'bill_civil_1')) {
    return { eligible: false, reason: '需先通过《废八股改考算学与实务》法案' };
  }
  if (char.gender === 'female' && !isBillPassed(bills, 'bill_women_3')) {
    return {
      eligible: false,
      reason: '需先通过《开女科，允许女性参加公务员考试与入阁》法案',
    };
  }
  return { eligible: true };
}

export function getCharacterGovPostEligibilityForPost(
  char: Character,
  post: GovPost,
  bills: ReformBill[]
): { eligible: boolean; reason?: string } {
  if (char.isMinor || char.age < 16) {
    return { eligible: false, reason: '尚未成年' };
  }
  if (char.assignedBuildingOrPostId === post.id) {
    return { eligible: false, reason: '正在任此职' };
  }
  if (char.gender === 'female' && !isBillPassed(bills, 'bill_women_3')) {
    return { eligible: false, reason: '需通过《开女科》法案方可入仕' };
  }
  if (!char.examPassed) {
    return { eligible: false, reason: '需先于年度春闱考中进士' };
  }

  const terms = char.officialTermsServed ?? 0;
  const primaryVal = char.stats[post.primaryStat];
  if (post.minTermsRequired > 0 && terms < post.minTermsRequired) {
    if (primaryVal < 90) {
      return {
        eligible: false,
        reason: `需先历练满 ${post.minTermsRequired} 季（当前 ${terms} 季）或主属性≥90破格`,
      };
    }
  }
  return { eligible: true };
}

export function getGovPostActionCost(post: GovPost, state: GameState): number {
  const isFeudal = !post.currentHolderCharacterId;
  let baseCost = isFeudal
    ? post.replacePoliticalCost
    : Math.round(post.replacePoliticalCost * 0.45);
  // 若我方执掌吏部左侍郎，任命与弹劾消耗 -25%
  const hasLibu = state.govPosts.some(
    (p) => p.id === 'post_libu_officials' && Boolean(p.currentHolderCharacterId)
  );
  if (hasLibu) {
    baseCost = Math.max(8, Math.round(baseCost * 0.75));
  }
  return baseCost;
}

export function getExamPassChance(char: Character, state: GameState): number {
  const avgCore =
    (char.stats.politics + char.stats.economy + char.stats.engineering + char.stats.integrity) / 4;
  let chance = 0.24 + (avgCore - 45) * 0.014;
  if (char.traits.includes('算学天才') || char.traits.includes('才思敏捷')) {
    chance += 0.1;
  }
  if (char.traits.includes('女权先驱') && isBillPassed(state.reformBills, 'bill_women_3')) {
    chance += 0.08;
  }
  for (const t of state.techNodes) {
    if (t.unlocked && t.effects.examPassBonus) {
      chance += t.effects.examPassBonus;
    }
  }
  // 浙江提学副使加成春闱考中率 +12%
  if (state.govPosts.some((p) => p.id === 'post_zj_tixue' && Boolean(p.currentHolderCharacterId))) {
    chance += 0.12;
  }
  return clamp(Math.round(chance * 100) / 100, 0.14, 0.97);
}

/**
 * 评估妾室在高阶女权改革后的独立选择倾向（严格仅由性格与亲疏关系决定，不受平妻标签影响）
 */
export function getConcubineIndependenceProbability(char: Character): number {
  let prob = 0.48;
  const personalityMod: Record<PersonalityType, number> = {
    独立刚烈: 0.36,
    清高孤傲: 0.26,
    热忱理想: 0.22,
    刚毅果敢: 0.18,
    务实沉稳: 0.06,
    圆滑世故: -0.06,
    阴鸷记仇: 0.14,
    温婉依附: -0.34,
  };
  prob += personalityMod[char.personality] ?? 0;

  // 亲疏度越高，越倾向留守；支持突破100后的深厚感情阶梯
  if (char.closeness >= 140) prob -= 0.3;
  else if (char.closeness >= 85) prob -= 0.2;
  else if (char.closeness >= 65) prob -= 0.1;
  else if (char.closeness <= 35) prob += 0.22;

  return clamp(Math.round(prob * 100) / 100, 0.06, 0.94);
}

export function calculateGovPostContribution(
  post: GovPost,
  holder: Character | undefined,
  kpiAuditEnabled: boolean
) {
  if (!holder) {
    return {
      silver: -post.feudalSilverDrag,
      science: -post.feudalScienceDrag,
      political: 0,
      military: 0,
      resistanceDrift: post.feudalResistanceDrift,
      efficiencyPct: 0,
    };
  }

  const statScore =
    holder.stats[post.primaryStat] * 0.65 + holder.stats[post.secondaryStat] * 0.35;
  const statFactor = statScore / 70;
  // 已婚「齐家有方」额外提供 +5 廉洁与 +10% 政务效率
  const marriedBonus = holder.maritalRole === 'married' ? 1.1 : 1;
  const effectiveIntegrity = clamp(
    holder.stats.integrity + (holder.maritalRole === 'married' ? 5 : 0),
    1,
    100
  );
  const integrityFactor = 0.7 + (effectiveIntegrity / 100) * 0.5;
  const kpiFactor = kpiAuditEnabled ? 1.45 : 1;
  const closenessFactor = getClosenessEfficiencyFactor(holder.closeness);
  const totalFactor = statFactor * integrityFactor * kpiFactor * closenessFactor * marriedBonus;

  let resDrift = -0.3;
  if (post.id === 'post_neige') resDrift = -2.5;
  else if (post.id === 'post_zj_anchashi') resDrift = -1.2;
  else if (post.id === 'post_zj_xunfu') resDrift = -0.8;
  else if (post.id === 'post_libu_officials') resDrift = -0.8;

  return {
    silver: Math.round(post.modernBaseSilverBonus * totalFactor),
    science: Math.round(post.modernBaseScienceBonus * totalFactor),
    political: Math.round(post.modernBasePoliticalBonus * totalFactor),
    military: Math.round(post.modernBaseMilitaryBonus * totalFactor),
    resistanceDrift: resDrift,
    efficiencyPct: Math.round(totalFactor * 100),
  };
}

export function calculateQuarterlyProjection(state: GameState): QuarterlyProjection {
  const diffCfg = DIFFICULTY_CONFIG[state.difficulty ?? 'standard'];
  const marriageBonuses = calculateMarriageBonuses(state);

  let incomeMult =
    1 +
    (state.repeatableLevels?.frontierScience ?? 0) * 0.04 +
    marriageBonuses.concubineIncomeBonusPct / 100;
  let scienceMult = 1 + (state.repeatableLevels?.frontierScience ?? 0) * 0.05;
  let flatScienceFromTech = marriageBonuses.concubineScienceBonus;
  let politicalNet =
    3 + marriageBonuses.wifePoliticalBonus + marriageBonuses.concubinePoliticalBonus;
  let militaryNet = (state.repeatableLevels?.precisionArmament ?? 0) * 6;
  let resistanceDecay = 1.8 + marriageBonuses.concubineResistanceDecay;
  let maxEnterpriseSlots = 5;
  let maxStudentCapacity = 2;
  let militaryUpkeepDiscount = 0;
  let saturationRelief = 0;

  let driftSci = 0.35;
  let driftEga = 0.25;

  // 科技加成
  for (const tech of state.techNodes) {
    if (!tech.unlocked) continue;
    if (tech.effects.incomeMultiplier) incomeMult += tech.effects.incomeMultiplier;
    if (tech.effects.scienceMultiplier) scienceMult += tech.effects.scienceMultiplier;
    if (tech.effects.scienceFlatBonus) flatScienceFromTech += tech.effects.scienceFlatBonus;
    if (tech.effects.politicalPerQuarter) politicalNet += tech.effects.politicalPerQuarter;
    if (tech.effects.militaryPerQuarter) militaryNet += tech.effects.militaryPerQuarter;
    if (tech.effects.resistanceDecayBonus) resistanceDecay += tech.effects.resistanceDecayBonus;
    if (tech.effects.enterpriseSlotBonus) maxEnterpriseSlots += tech.effects.enterpriseSlotBonus;
    if (tech.effects.studentCapacityBonus) maxStudentCapacity += tech.effects.studentCapacityBonus;
    if (tech.effects.militaryUpkeepDiscount)
      militaryUpkeepDiscount += tech.effects.militaryUpkeepDiscount;
    if (tech.effects.ideologyShiftPerQuarter) {
      driftSci += tech.effects.ideologyShiftPerQuarter.modernScience ?? 0;
      driftEga += tech.effects.ideologyShiftPerQuarter.egalitarianism ?? 0;
    }
  }

  // 法案加成与议政推行期消耗
  let politicalFromBillsUpkeep = 0;
  for (const bill of state.reformBills) {
    if (bill.isEnacting && !bill.passed) {
      politicalFromBillsUpkeep += bill.quarterlyPoliticalUpkeep;
    }
    if (!bill.passed) continue;
    if (bill.effects.incomeMultiplier) incomeMult += bill.effects.incomeMultiplier;
    if (bill.effects.scienceMultiplier) scienceMult += bill.effects.scienceMultiplier;
    if (bill.effects.politicalPerQuarter) politicalNet += bill.effects.politicalPerQuarter;
    if (bill.effects.militaryPerQuarter) militaryNet += bill.effects.militaryPerQuarter;
    if (bill.effects.resistanceDecayBonus) resistanceDecay += bill.effects.resistanceDecayBonus;
    if (bill.effects.enterpriseSlotBonus) maxEnterpriseSlots += bill.effects.enterpriseSlotBonus;
    if (bill.effects.studentCapacityBonus) maxStudentCapacity += bill.effects.studentCapacityBonus;
    if (bill.effects.militaryUpkeepDiscount)
      militaryUpkeepDiscount += bill.effects.militaryUpkeepDiscount;
    if (bill.effects.saturationRelief) saturationRelief += bill.effects.saturationRelief;
    if (bill.effects.ideologyShiftPerQuarter) {
      driftSci += bill.effects.ideologyShiftPerQuarter.modernScience ?? 0;
      driftEga += bill.effects.ideologyShiftPerQuarter.egalitarianism ?? 0;
    }
  }

  incomeMult += state.ideology.modernScience * 0.002;
  scienceMult += state.ideology.modernScience * 0.003;

  const kpiAuditEnabled = isBillPassed(state.reformBills, 'bill_civil_2');
  const head = state.characters.find((c) => c.relation === 'head');
  if (head) {
    politicalNet += Math.round(head.stats.politics / 28);
  }

  const bpCounts: Record<string, number> = {};
  for (const ent of state.enterprises) {
    bpCounts[ent.blueprintId] = (bpCounts[ent.blueprintId] ?? 0) + 1;
    if (ent.studentCapacityBonus) {
      maxStudentCapacity += ent.studentCapacityBonus + Math.floor((ent.level - 1) / 2);
    }
  }

  let silverFromEnterprises = 0;
  let scienceFromEnterprises = 0;
  let militaryFromEnterprises = 0;
  let politicalFromEnterprises = 0;
  const enterpriseDetails: QuarterlyProjection['enterpriseDetails'] = {};

  for (const ent of state.enterprises) {
    const sameCount = bpCounts[ent.blueprintId] ?? 1;
    const baseSat = sameCount <= 1 ? 1 : sameCount === 2 ? 0.88 : sameCount === 3 ? 0.78 : 0.68;
    const saturationMult = Math.min(1, baseSat + (sameCount > 1 ? saturationRelief : 0));

    const levelScale = 1 + (ent.level - 1) * 0.48;
    const manager = state.characters.find((c) => c.id === ent.managerId);
    let managerMult = 0.78;
    let managerBonusPct = -22;

    if (manager) {
      const statVal = manager.stats[ent.primaryStat];
      const closenessFactor = getClosenessEfficiencyFactor(manager.closeness);
      const marriedBonus = manager.maritalRole === 'married' ? 1.1 : 1;
      // 亲疏达到 150+（肝胆相照）自动免疫易受腐化
      const corruptionPenalty =
        manager.traits.includes('易受腐化') &&
        !kpiAuditEnabled &&
        manager.stats.integrity < 60 &&
        manager.closeness < 150
          ? 0.84
          : 1;
      managerMult =
        (0.92 + (statVal / 100) * 0.78) * closenessFactor * corruptionPenalty * marriedBonus;
      managerBonusPct = Math.round((managerMult - 1) * 100);
    }

    const income = Math.round(
      ent.baseIncome * levelScale * managerMult * incomeMult * saturationMult
    );
    const science = Math.round(
      ent.baseScienceOutput * levelScale * managerMult * scienceMult * saturationMult
    );
    const military = Math.round(
      ent.baseMilitaryOutput * levelScale * managerMult * saturationMult
    );
    const political = Math.round(
      (ent.basePoliticalOutput ?? 0) * levelScale * managerMult * saturationMult
    );

    silverFromEnterprises += income;
    scienceFromEnterprises += science;
    militaryFromEnterprises += military;
    politicalFromEnterprises += political;

    enterpriseDetails[ent.id] = {
      income,
      science,
      military,
      political,
      managerBonusPct,
      saturationPct: Math.round(saturationMult * 100),
    };
  }

  // 万历 15 官职计算
  let silverFromGovPosts = 0;
  let silverFeudalDrag = 0;
  let scienceFromGovPosts = 0;
  let politicalFromGovPosts = 0;
  let militaryFromGovPosts = 0;
  let resistanceFromGovPosts = 0;
  let hasModernBingbu = false;
  let hasModernLibuRites = false;

  for (const post of state.govPosts) {
    const holder = post.currentHolderCharacterId
      ? state.characters.find((c) => c.id === post.currentHolderCharacterId)
      : undefined;
    if (post.id === 'post_bingbu' && holder) hasModernBingbu = true;
    if (post.id === 'post_libu_rites' && holder) hasModernLibuRites = true;

    const contrib = calculateGovPostContribution(post, holder, kpiAuditEnabled);
    if (contrib.silver >= 0) silverFromGovPosts += contrib.silver;
    else silverFeudalDrag += contrib.silver;

    scienceFromGovPosts += contrib.science;
    politicalFromGovPosts += contrib.political;
    militaryFromGovPosts += contrib.military;
    resistanceFromGovPosts += contrib.resistanceDrift;
  }

  if (hasModernLibuRites) {
    driftSci += 1.2;
    driftEga += 1.2;
  }

  // 家族开支（含正妻中馈减免 & 夫妻同居减免）
  let familyExpenseBase = 0;
  let familyExpenseWork = 0;
  let familyExpenseStudy = 0;
  for (const c of state.characters) {
    const exp = calculateCharacterExpense(c, diffCfg.expenseMult, marriageBonuses.wifeExpenseDiscountPct);
    familyExpenseBase += exp.base;
    familyExpenseWork += exp.work;
    familyExpenseStudy += exp.study;
  }
  const familyExpenseTotal = familyExpenseBase + familyExpenseWork + familyExpenseStudy;

  // 常备军饷
  if (hasModernBingbu) militaryUpkeepDiscount += 0.14;
  const effectiveUpkeepRate = Math.max(0.42, 1 - militaryUpkeepDiscount);
  const militaryUpkeep = Math.round(
    state.borderThreat.militaryPower * 1.45 * effectiveUpkeepRate * diffCfg.expenseMult
  );

  const studentCount = state.characters.filter((c) => c.role === 'student').length;
  const scienceFromStudents = studentCount * 3;
  driftSci += studentCount * 0.12;

  const concubineCount = state.characters.filter((c) => c.maritalRole === 'concubine').length;
  driftEga = Math.max(0, driftEga - concubineCount * 0.22);

  const confucianBacklash =
    state.feudalResistance >= 42
      ? round1((state.feudalResistance - 40) * 0.045 * diffCfg.resistanceGainMult)
      : 0;

  const silverNet =
    silverFromEnterprises +
    silverFromGovPosts +
    silverFeudalDrag -
    familyExpenseTotal -
    militaryUpkeep;

  const scienceNet = Math.max(
    1,
    Math.round(scienceFromEnterprises + flatScienceFromTech + scienceFromGovPosts + scienceFromStudents)
  );

  politicalNet = Math.round(
    politicalNet + politicalFromEnterprises + politicalFromGovPosts - politicalFromBillsUpkeep
  );

  militaryNet = Math.max(
    0,
    Math.round(militaryNet + militaryFromEnterprises + militaryFromGovPosts)
  );

  const resistanceDelta = round1(
    resistanceFromGovPosts * diffCfg.resistanceGainMult - resistanceDecay
  );

  const projectedIdeology = shiftIdeology(state.ideology, {
    modernScience: driftSci,
    egalitarianism: driftEga,
    confucianism: confucianBacklash,
  });

  const ideologyDrift: IdeologyDistribution = {
    confucianism: round1(projectedIdeology.confucianism - state.ideology.confucianism),
    modernScience: round1(projectedIdeology.modernScience - state.ideology.modernScience),
    egalitarianism: round1(projectedIdeology.egalitarianism - state.ideology.egalitarianism),
  };

  return {
    silverNet,
    silverFromEnterprises,
    silverFromGovPosts,
    silverFeudalDrag,
    familyExpenseBase,
    familyExpenseWork,
    familyExpenseStudy,
    familyExpenseTotal,
    militaryUpkeep,
    scienceNet,
    politicalNet,
    politicalFromBillsUpkeep,
    militaryNet,
    resistanceDelta,
    ideologyDrift,
    confucianBacklash,
    maxEnterpriseSlots,
    maxStudentCapacity,
    marriageBonuses,
    enterpriseDetails,
  };
}

export function getMingEraLabel(year: number): string {
  const wanliYear = year - 1572;
  if (wanliYear >= 1 && wanliYear <= 48) {
    return `万历${wanliYear}年`;
  }
  return `新纪元${year - 1579}年`;
}

export function getQuarterName(q: 1 | 2 | 3 | 4): string {
  return ['春 · Q1', '夏 · Q2', '秋 · Q3', '冬 · Q4'][q - 1];
}
