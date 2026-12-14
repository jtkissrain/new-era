export type Quarter = 1 | 2 | 3 | 4;

export type DifficultyLevel = 'standard' | 'hard' | 'epic';

export type PersonalityType =
  | '独立刚烈'
  | '温婉依附'
  | '刚毅果敢'
  | '圆滑世故'
  | '清高孤傲'
  | '阴鸷记仇'
  | '务实沉稳'
  | '热忱理想';

export interface IdeologyDistribution {
  confucianism: number;
  modernScience: number;
  egalitarianism: number;
}

export interface BorderThreat {
  level: number;
  militaryPower: number;
  nextInvasionYear: number;
  tribesUnified: number;
  tribalStatus: string;
}

export interface CharacterStats {
  politics: number;
  economy: number;
  engineering: number;
  integrity: number;
}

export type CharacterRelation = 'head' | 'direct_family' | 'branch_family' | 'disciple';
export type CharacterRole = 'idle' | 'student' | 'merchant' | 'engineer' | 'official';
export type StatKey = keyof CharacterStats;
export type MaritalRole = 'wife' | 'concubine' | 'equal_wife' | 'independent' | 'married';

export interface Character {
  id: string;
  name: string;
  gender: 'male' | 'female';
  age: number;
  relation: CharacterRelation;
  parentId?: string;
  closeness: number; // 可突破 100（100+ 生死相托 / 150+ 肝胆相照 / 200+ 至死不渝）
  isUnlocked: boolean;
  role: CharacterRole;
  assignedBuildingOrPostId?: string;
  stats: CharacterStats;
  traits: string[];

  personality: PersonalityType;
  portraitUrl?: string; // 2:3 竖版立绘路径
  title?: string;
  bio: string; // 静态人物经历档案

  // 婚姻与子嗣
  spouseId?: string;
  maritalRole?: MaritalRole;
  hasDecidedIndependence?: boolean;
  isMinor?: boolean;

  // 科举与官场资历
  examPassed?: boolean;
  examRank?: string;
  registeredForExam?: boolean;
  officialTermsServed?: number;

  // 季度冷却标记
  trainedThisQuarter?: boolean;
  giftedThisQuarter?: boolean;
  interactedThisQuarter?: boolean;
}

export interface RecruitCandidate {
  id: string;
  name: string;
  gender: 'male' | 'female';
  age: number;
  personality: PersonalityType;
  stats: CharacterStats;
  traits: string[];
  bio: string;
  hireCost: number;
}

export interface TechEffects {
  description: string;
  incomeMultiplier?: number;
  scienceMultiplier?: number;
  scienceFlatBonus?: number;
  militaryPowerBonus?: number;
  militaryPerQuarter?: number;
  politicalPerQuarter?: number;
  ideologyShiftPerQuarter?: Partial<IdeologyDistribution>;
  resistanceDecayBonus?: number;
  examPassBonus?: number;
  enterpriseSlotBonus?: number;
  militaryUpkeepDiscount?: number;
  studentCapacityBonus?: number;
}

export interface TechNode {
  id: string;
  name: string;
  category: 'industrial' | 'ideology';
  era: 1 | 2 | 3 | 4 | 5;
  eraLabel: string;
  costScience: number;
  unlocked: boolean;
  prerequisites: string[];
  effects: TechEffects;
}

export interface ActiveResearchSlot {
  techId: string;
  progress: number;
}

export type EnterpriseCategory = 'factory' | 'shop' | 'school';

export interface EnterpriseBlueprint {
  id: string;
  name: string;
  category: EnterpriseCategory;
  description: string;
  buildCost: number;
  maxLevel: number;
  baseIncome: number;
  baseScienceOutput: number;
  baseMilitaryOutput: number;
  basePoliticalOutput?: number;
  studentCapacityBonus?: number;
  primaryStat: StatKey;
  roleType: 'merchant' | 'engineer';
  upgradeBaseCost: number;
  requiredTechId?: string;
}

export interface Enterprise {
  id: string;
  blueprintId: string;
  name: string;
  category: EnterpriseCategory;
  description: string;
  level: number;
  maxLevel: number;
  baseIncome: number;
  baseScienceOutput: number;
  baseMilitaryOutput: number;
  basePoliticalOutput?: number;
  studentCapacityBonus?: number;
  primaryStat: StatKey;
  roleType: 'merchant' | 'engineer';
  managerId?: string;
  upgradeBaseCost: number;
}

export interface ReformEffects {
  description: string;
  incomeMultiplier?: number;
  scienceMultiplier?: number;
  politicalPerQuarter?: number;
  militaryPerQuarter?: number;
  ideologyShiftPerQuarter?: Partial<IdeologyDistribution>;
  resistanceDecayBonus?: number;
  enterpriseSlotBonus?: number;
  militaryUpkeepDiscount?: number;
  studentCapacityBonus?: number;
  saturationRelief?: number; // 缓解同类产业市场饱和度
  unlockFemaleEducation?: boolean;
  unlockFemaleCommerce?: boolean;
  unlockFemaleCivilService?: boolean;
  unlockModernExam?: boolean;
  enableKpiAudit?: boolean;
  abolishConfucianMonopoly?: boolean;
}

export type ReformTrack = 'women_liberation' | 'civil_service' | 'economy_defense';

export interface ReformBill {
  id: string;
  name: string;
  track: ReformTrack;
  tier: 1 | 2 | 3 | 4;
  description: string;
  prerequisites: string[];
  ideologyRequirement: Partial<IdeologyDistribution>;
  politicalCost: number;
  quarterlyPoliticalUpkeep: number;
  enactmentQuarters: number;
  enactingProgress: number;
  isEnacting: boolean;
  resistanceIncrease: number;
  passed: boolean;
  passedYear?: number;
  effects: ReformEffects;
}

export interface GovPost {
  id: string;
  name: string;
  department: string;
  rank: string;
  tier: 1 | 2 | 3;
  minTermsRequired: number;
  description: string;
  primaryStat: StatKey;
  secondaryStat: StatKey;
  replacePoliticalCost: number;
  specialPerk?: string;
  feudalIncumbent: {
    name: string;
    title: string;
    stats: CharacterStats;
    traits: string[];
    dragDescription: string;
  };
  currentHolderCharacterId?: string;
  feudalSilverDrag: number;
  feudalScienceDrag: number;
  feudalResistanceDrift: number;
  modernBaseSilverBonus: number;
  modernBaseScienceBonus: number;
  modernBasePoliticalBonus: number;
  modernBaseMilitaryBonus: number;
}

export type ChronicleCategory = 'reform' | 'economy' | 'character' | 'military' | 'event' | 'system';

export interface ChronicleEntry {
  id: string;
  year: number;
  quarter: Quarter;
  category: ChronicleCategory;
  title: string;
  detail: string;
  tone?: 'positive' | 'negative' | 'neutral' | 'gold';
}

export interface EventChoiceOutcome {
  silverDelta?: number;
  scienceDelta?: number;
  politicalDelta?: number;
  resistanceDelta?: number;
  militaryDelta?: number;
  ideologyDelta?: {
    modernScience?: number;
    egalitarianism?: number;
    confucianism?: number;
  };
  allClosenessDelta?: number;
  randomCharacterStatBoost?: {
    stat: StatKey;
    amount: number;
    filterGender?: 'female' | 'male';
  };
  chronicleResult: string;
}

export interface EventChoice {
  id: string;
  label: string;
  summary: string;
  costHint?: string;
  outcome: EventChoiceOutcome;
}

export interface GameEvent {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: ChronicleCategory;
  isUrgent?: boolean;
  repeatable?: boolean;
  choices: EventChoice[];
}

export interface InvasionReport {
  year: number;
  waveIndex: number;
  enemyName: string;
  enemyPower: number;
  ourPower: number;
  victory: boolean;
  decisive: boolean;
  summary: string;
  silverDelta: number;
  politicalDelta: number;
}

export interface AnnualExamCandidateResult {
  characterId: string;
  name: string;
  gender: 'male' | 'female';
  score: number;
  passed: boolean;
  rankTitle?: string;
}

export interface AnnualExamReport {
  year: number;
  topScholarName: string;
  topScholarIsOurs: boolean;
  topScholarGender: 'male' | 'female';
  topScore: number;
  results: AnnualExamCandidateResult[];
}

export interface MarriageBonusSummary {
  wifeExpenseDiscountPct: number;
  wifePoliticalBonus: number;
  concubineIncomeBonusPct: number;
  concubineScienceBonus: number;
  concubinePoliticalBonus: number;
  concubineResistanceDecay: number;
  marriedCouplesCount: number;
}

export interface QuarterlyProjection {
  silverNet: number;
  silverFromEnterprises: number;
  silverFromGovPosts: number;
  silverFeudalDrag: number;
  familyExpenseBase: number;
  familyExpenseWork: number;
  familyExpenseStudy: number;
  familyExpenseTotal: number;
  militaryUpkeep: number;

  scienceNet: number;
  politicalNet: number;
  politicalFromBillsUpkeep: number;
  militaryNet: number;
  resistanceDelta: number;
  ideologyDrift: IdeologyDistribution;
  confucianBacklash: number;
  maxEnterpriseSlots: number;
  maxStudentCapacity: number;
  marriageBonuses: MarriageBonusSummary;
  enterpriseDetails: Record<
    string,
    {
      income: number;
      science: number;
      military: number;
      political: number;
      managerBonusPct: number;
      saturationPct: number;
    }
  >;
}

export interface SaveSlotSummary {
  slotId: string;
  savedAt: string;
  year: number;
  quarter: Quarter;
  difficulty: DifficultyLevel;
  familySilver: number;
  passedBills: number;
  state: GameState;
}

export interface GameState {
  schemaVersion: number;
  difficulty: DifficultyLevel;
  year: number;
  quarter: Quarter;
  familySilver: number;
  sciencePoints: number;
  politicalCapital: number;
  ideology: IdeologyDistribution;
  feudalResistance: number;
  borderThreat: BorderThreat;

  characters: Character[];
  recruitBoard: RecruitCandidate[]; // 本季度钱塘招贤榜 3 名候选人
  recruitRefreshedThisQuarter: boolean;
  techNodes: TechNode[];
  activeResearch: {
    industrial: ActiveResearchSlot | null;
    ideology: ActiveResearchSlot | null;
  };
  repeatableLevels: {
    frontierScience: number;
    precisionArmament: number;
  };
  enterprises: Enterprise[];
  reformBills: ReformBill[];
  govPosts: GovPost[];

  chronicle: ChronicleEntry[];
  activeEvent: GameEvent | null;
  lastInvasionReport: InvasionReport | null;
  lastExamReport: AnnualExamReport | null;
  triggeredEventIds: string[];
  invasionsRepelled: number;
  invasionWaveIndex: number;
  countermeasuresUsedThisQuarter: {
    bribe: boolean;
    media: boolean;
    drill: boolean;
  };
  eraVictoryAchieved: boolean;
  eraVictoryDismissed: boolean;
}
