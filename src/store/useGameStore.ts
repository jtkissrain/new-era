import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  CHILD_SURNAME_FEMALE_NAMES,
  CHILD_SURNAME_MALE_NAMES,
  GAME_EVENTS,
  generateRecruitCandidates,
} from '../data/events';
import { getActiveBlueprints, getCustomDataOverrides, CustomDataOverrides } from '../data/customRegistry';
import {
  createInitialGameState,
  DIFFICULTY_CONFIG,
  SAVE_SCHEMA_VERSION,
} from '../data/initialData';
import {
  calculateQuarterlyProjection,
  clamp,
  getCharacterExamEligibility,
  getCharacterGovPostEligibilityForPost,
  getCharacterManagementEligibility,
  getConcubineAuraDescription,
  getConcubineIndependenceProbability,
  getEnterpriseUpgradeCost,
  getExamPassChance,
  getGovPostActionCost,
  getHighestStatKey,
  isBillPassed,
  isBlueprintUnlocked,
  isHighEqualityReformUnlocked,
  round1,
  shiftIdeology,
} from '../engine/simulation';
import {
  AnnualExamCandidateResult,
  Character,
  ChronicleCategory,
  ChronicleEntry,
  DifficultyLevel,
  Enterprise,
  GameState,
  PersonalityType,
  Quarter,
  SaveSlotSummary,
  StatKey,
} from '../types/game';

export interface ActionFeedback {
  ok: boolean;
  message: string;
}

const MANUAL_SAVES_KEY = 'new-era-manual-saves-v3';

const PERSONALITIES: PersonalityType[] = [
  '独立刚烈',
  '温婉依附',
  '刚毅果敢',
  '圆滑世故',
  '清高孤傲',
  '阴鸷记仇',
  '务实沉稳',
  '热忱理想',
];

const STAT_LABELS: Record<StatKey, string> = {
  politics: '政治手腕',
  economy: '经济商业',
  engineering: '科研工程',
  integrity: '廉洁度',
};

const TRIBAL_MILESTONES = [
  '建州女真初兴兼并',
  '海西叶赫与建州合流',
  '辽东女真诸部一统',
  '漠南蒙古诸部归附铁骑',
  '关外草原大汗南窥九边',
  '北疆铁骑与东海倭患并发',
];

const INVASION_WAVE_NAMES = [
  '建州铁骑初犯辽东',
  '女真诸部主力大举南下',
  '关外蒙满联军倾巢叩关',
  '北疆铁骑与东南海寇夹击',
  '域外强敌跨海联合大举进犯',
];

// 亲疏度下限 -100，取消 100 上限！
function adjustCloseness(current: number, delta: number): number {
  return Math.max(-100, Math.round(current + delta));
}

function makeChronicle(
  year: number,
  quarter: Quarter,
  category: ChronicleCategory,
  title: string,
  detail: string,
  tone: ChronicleEntry['tone'] = 'neutral'
): ChronicleEntry {
  return {
    id: `chr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    year,
    quarter,
    category,
    title,
    detail,
    tone,
  };
}

function getSchoolTotalLevel(enterprises: Enterprise[]): number {
  return enterprises
    .filter((e) => e.category === 'school')
    .reduce((sum, e) => sum + e.level, 0);
}

export function loadManualSaveSlots(): SaveSlotSummary[] {
  try {
    const raw = localStorage.getItem(MANUAL_SAVES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function persistManualSaveSlots(slots: SaveSlotSummary[]): void {
  localStorage.setItem(MANUAL_SAVES_KEY, JSON.stringify(slots));
}

export function extractPureGameState(store: GameStore): GameState {
  return {
    schemaVersion: store.schemaVersion,
    difficulty: store.difficulty,
    year: store.year,
    quarter: store.quarter,
    familySilver: store.familySilver,
    sciencePoints: store.sciencePoints,
    politicalCapital: store.politicalCapital,
    ideology: store.ideology,
    feudalResistance: store.feudalResistance,
    borderThreat: store.borderThreat,
    characters: store.characters,
    recruitBoard: store.recruitBoard,
    recruitRefreshedThisQuarter: store.recruitRefreshedThisQuarter,
    techNodes: store.techNodes,
    activeResearch: store.activeResearch,
    repeatableLevels: store.repeatableLevels,
    enterprises: store.enterprises,
    reformBills: store.reformBills,
    govPosts: store.govPosts,
    chronicle: store.chronicle,
    activeEvent: store.activeEvent,
    lastInvasionReport: store.lastInvasionReport,
    lastExamReport: store.lastExamReport,
    triggeredEventIds: store.triggeredEventIds,
    invasionsRepelled: store.invasionsRepelled,
    invasionWaveIndex: store.invasionWaveIndex,
    countermeasuresUsedThisQuarter: store.countermeasuresUsedThisQuarter,
    eraVictoryAchieved: store.eraVictoryAchieved,
    eraVictoryDismissed: store.eraVictoryDismissed,
  };
}

interface GameStore extends GameState {
  advanceQuarter: () => void;

  // 人物培养、招贤榜与轻量化开除
  trainCharacter: (charId: string, stat: StatKey) => ActionFeedback;
  giftCharacter: (charId: string) => ActionFeedback;
  enrollCharacterInAcademy: (charId: string) => ActionFeedback;
  registerForAnnualExam: (charId: string) => ActionFeedback;
  hireRecruitCandidate: (candidateId: string) => ActionFeedback;
  refreshRecruitBoard: () => ActionFeedback;
  expelCharacter: (charId: string) => ActionFeedback;

  // 婚配、妻妾互动与平权独立抉择
  marryDisciple: (charId: string, mode: 'wife' | 'concubine') => ActionFeedback;
  matchmakeCharacters: (charAId: string, charBId: string) => ActionFeedback;
  interactWithSpouse: (charId: string, kind: 'westlake' | 'study' | 'gift') => ActionFeedback;
  askConcubineIndependence: (charId: string) => ActionFeedback;

  // 科技与自建产业
  startTechResearch: (techId: string) => ActionFeedback;
  investRepeatableResearch: (kind: 'frontierScience' | 'precisionArmament') => ActionFeedback;
  buildEnterprise: (blueprintId: string, customName?: string) => ActionFeedback;
  upgradeEnterprise: (entId: string) => ActionFeedback;
  assignEnterpriseManager: (entId: string, charId: string | undefined) => ActionFeedback;

  // 变法与万历官职
  pushReformBill: (billId: string) => ActionFeedback;
  appointGovOfficial: (postId: string, charId: string) => ActionFeedback;

  // 宏观反制策略
  useCountermeasure: (type: 'bribe' | 'media' | 'drill') => ActionFeedback;

  // 突发事件与弹窗
  resolveEventChoice: (choiceId: string) => void;
  dismissInvasionReport: () => void;
  dismissExamReport: () => void;
  dismissEraVictory: () => void;

  // 存档管理与自定义数据应用
  startNewGame: (difficulty: DifficultyLevel) => void;
  applyCustomOverridesToCurrent: (overrides: CustomDataOverrides) => void;
  loadFromState: (incoming: GameState) => ActionFeedback;
  importSaveJson: (rawJson: string) => ActionFeedback;
  exportSaveJson: () => string;
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      ...createInitialGameState('standard'),

      advanceQuarter: () => {
        const state = get();
        if (state.activeEvent) return;

        const diffCfg = DIFFICULTY_CONFIG[state.difficulty ?? 'standard'];
        const proj = calculateQuarterlyProjection(state);

        let nextQuarter = (state.quarter + 1) as number;
        let nextYear = state.year;
        let isNewYear = false;
        if (nextQuarter > 4) {
          nextQuarter = 1;
          nextYear += 1;
          isNewYear = true;
        }
        const q = nextQuarter as Quarter;

        const newChronicles: ChronicleEntry[] = [];

        // 1. 资金、欠饷判定与宏观结算
        let rawSilver = Math.round(state.familySilver + proj.silverNet);
        let militaryPower = Math.max(
          0,
          Math.round(state.borderThreat.militaryPower + proj.militaryNet)
        );
        if (rawSilver < 0) {
          const deficit = Math.abs(rawSilver);
          const milLoss = Math.min(militaryPower, Math.max(8, Math.round(deficit / 25)));
          militaryPower = Math.max(0, militaryPower - milLoss);
          rawSilver = 0;
          newChronicles.push(
            makeChronicle(
              nextYear,
              q,
              'military',
              '财务告警：银库告罄导致新军欠饷！',
              `本季家族开支与常备军饷入不敷出（缺口 ${deficit} 两），新式国防战力流失 -${milLoss}！`,
              'negative'
            )
          );
        }
        let familySilver = rawSilver;

        let sciencePoints = Math.max(0, Math.round(state.sciencePoints + proj.scienceNet));
        let politicalCapital = Math.max(0, Math.round(state.politicalCapital + proj.politicalNet));
        let feudalResistance = round1(clamp(state.feudalResistance + proj.resistanceDelta, 0, 100));

        let ideology = shiftIdeology(state.ideology, {
          modernScience: Math.max(0, proj.ideologyDrift.modernScience),
          egalitarianism: Math.max(0, proj.ideologyDrift.egalitarianism),
          confucianism: proj.confucianBacklash > 0 ? proj.confucianBacklash : undefined,
        });

        newChronicles.push(
          makeChronicle(
            nextYear,
            q,
            'economy',
            `季度结算：白银 ${proj.silverNet >= 0 ? '+' : ''}${proj.silverNet} 两`,
            `产业与官职净进账 +${proj.silverFromEnterprises + proj.silverFromGovPosts} 两；家族开支 -${proj.familyExpenseTotal} 两、常备军饷 -${proj.militaryUpkeep} 两；科研 +${proj.scienceNet}，声望 ${proj.politicalNet >= 0 ? '+' : ''}${proj.politicalNet}。`,
            proj.silverNet >= 0 ? 'positive' : 'negative'
          )
        );

        // 2. 双线科技研发进度注入
        const techNodes = state.techNodes.map((t) => ({ ...t }));
        const activeResearch = {
          industrial: state.activeResearch.industrial
            ? { ...state.activeResearch.industrial }
            : null,
          ideology: state.activeResearch.ideology ? { ...state.activeResearch.ideology } : null,
        };

        const activeTrackKeys = (['industrial', 'ideology'] as const).filter(
          (k) => activeResearch[k] !== null
        );
        if (activeTrackKeys.length > 0 && sciencePoints > 0) {
          const perSlotBudget = Math.max(
            12,
            Math.floor(
              Math.min(sciencePoints, Math.round(proj.scienceNet * 1.45)) / activeTrackKeys.length
            )
          );
          for (const track of activeTrackKeys) {
            const slot = activeResearch[track];
            if (!slot) continue;
            const node = techNodes.find((t) => t.id === slot.techId);
            if (!node || node.unlocked) {
              activeResearch[track] = null;
              continue;
            }
            const remaining = node.costScience - slot.progress;
            const spend = Math.min(remaining, perSlotBudget, sciencePoints);
            if (spend > 0) {
              slot.progress += spend;
              sciencePoints -= spend;
            }
            if (slot.progress >= node.costScience) {
              node.unlocked = true;
              activeResearch[track] = null;
              if (node.effects.militaryPowerBonus) {
                militaryPower += node.effects.militaryPowerBonus;
              }
              ideology = shiftIdeology(ideology, {
                modernScience: node.category === 'ideology' ? 2.2 : 1.2,
                egalitarianism: node.id === 'tech_equality_manifesto' ? 4.0 : 0.8,
              });
              newChronicles.push(
                makeChronicle(
                  nextYear,
                  q,
                  'economy',
                  `科技突破：【${node.name}】研发竣工！`,
                  node.effects.description,
                  'gold'
                )
              );
            }
          }
        }

        // 3. 变法朝堂议政期推进
        let justUnlockedFemaleEdu = false;
        const updatedBills = state.reformBills.map((bill) => {
          if (!bill.isEnacting || bill.passed) return bill;
          if (feudalResistance >= 92) {
            newChronicles.push(
              makeChronicle(
                nextYear,
                q,
                'reform',
                `变法受阻：《${bill.name}》遭守旧派搁置`,
                '封建反扑超过 92，议政暂停！请先压低反扑烈度。',
                'negative'
              )
            );
            return bill;
          }

          const nextProg = bill.enactingProgress + 1;
          if (nextProg >= bill.enactmentQuarters) {
            if (bill.effects.unlockFemaleEducation) {
              justUnlockedFemaleEdu = true;
            }
            ideology = shiftIdeology(ideology, {
              egalitarianism: bill.track === 'women_liberation' ? 3.5 : 1.0,
              modernScience: bill.track !== 'women_liberation' ? 3.2 : 1.0,
            });
            feudalResistance = round1(
              clamp(feudalResistance + Math.round(bill.resistanceIncrease * 0.45), 0, 100)
            );
            newChronicles.push(
              makeChronicle(
                nextYear,
                q,
                'reform',
                `变法大成：《${bill.name}》正式颁行天下！`,
                bill.effects.description,
                'gold'
              )
            );
            return {
              ...bill,
              isEnacting: false,
              passed: true,
              passedYear: nextYear,
              enactingProgress: bill.enactmentQuarters,
            };
          }
          return { ...bill, enactingProgress: nextProg };
        });

        const womenEduNowPassed = isBillPassed(updatedBills, 'bill_women_1');

        // 4. 人物成长、任期资历、16岁成年解锁
        let updatedCharacters: Character[] = state.characters.map((c) => {
          const nextAge = isNewYear ? c.age + 1 : c.age;
          const justBecameAdult = Boolean(c.isMinor) && nextAge >= 16;
          const isMinor = nextAge < 16;
          const nextStats = { ...c.stats };

          if (!isMinor) {
            if (c.role === 'student') {
              nextStats.politics = clamp(nextStats.politics + 1, 1, 100);
              nextStats.economy = clamp(nextStats.economy + 1, 1, 100);
              nextStats.engineering = clamp(nextStats.engineering + 2, 1, 100);
              nextStats.integrity = clamp(nextStats.integrity + 1, 1, 100);
            } else if (c.role === 'official') {
              nextStats.politics = clamp(nextStats.politics + 1, 1, 100);
            } else if (c.role === 'merchant') {
              nextStats.economy = clamp(nextStats.economy + 1, 1, 100);
            } else if (c.role === 'engineer') {
              nextStats.engineering = clamp(nextStats.engineering + 1, 1, 100);
            }
          }

          let isUnlocked = c.isUnlocked;
          if (justUnlockedFemaleEdu && c.gender === 'female' && !isMinor) {
            isUnlocked = true;
          }
          if (justBecameAdult) {
            isUnlocked = c.gender === 'male' || womenEduNowPassed;
            newChronicles.push(
              makeChronicle(
                nextYear,
                q,
                'character',
                `及笄/加冠之喜：${c.name} 年满十六岁成年！`,
                `新生代【${c.name}】已成长为独当一面的青年（性格：${c.personality}），现可接受培养与出仕！`,
                'gold'
              )
            );
          }

          return {
            ...c,
            age: nextAge,
            isMinor,
            isUnlocked,
            stats: nextStats,
            officialTermsServed:
              c.role === 'official' ? (c.officialTermsServed ?? 0) + 1 : c.officialTermsServed ?? 0,
            trainedThisQuarter: false,
            giftedThisQuarter: false,
            interactedThisQuarter: false,
          };
        });

        // 5. 自动生子机制（高亲疏 150+ 额外提升孕育几率！）
        const head = updatedCharacters.find((c) => c.relation === 'head');
        const newBabies: Character[] = [];
        const existingNames = new Set(updatedCharacters.map((c) => c.name));

        const tryBearChild = (father: Character, mother: Character, baseProb: number) => {
          if (mother.age < 17 || mother.age > 42 || father.age > 58) return;
          const existingKids = updatedCharacters.filter(
            (x) =>
              x.parentId === mother.id ||
              (x.parentId === father.id && x.bio.includes(mother.name))
          ).length;
          if (existingKids >= 3) return;
          if (updatedCharacters.length + newBabies.length >= 36) return;

          const closenessBonus = mother.closeness >= 150 ? 0.03 : mother.closeness >= 100 ? 0.015 : 0;
          if (Math.random() < baseProb + closenessBonus) {
            const isBoy = Math.random() < 0.5;
            const surname =
              father.relation === 'head' ||
              father.relation === 'direct_family' ||
              father.relation === 'branch_family' ||
              mother.relation === 'direct_family' ||
              mother.relation === 'branch_family'
                ? '贾'
                : father.name[0];
            const namePool = isBoy ? CHILD_SURNAME_MALE_NAMES : CHILD_SURNAME_FEMALE_NAMES;
            let given = namePool[Math.floor(Math.random() * namePool.length)];
            let fullName = `${surname}${given}`;
            let guard = 0;
            while (existingNames.has(fullName) && guard < 15) {
              given =
                namePool[(Math.floor(Math.random() * namePool.length) + guard) % namePool.length];
              fullName = `${surname}${given}`;
              guard++;
            }
            if (existingNames.has(fullName)) fullName = `${surname}${given}${nextYear % 10}`;
            existingNames.add(fullName);

            const inheritStat = (a: number, b: number) =>
              clamp(Math.round((a + b) * 0.44 + (Math.random() * 18 - 4)), 38, 88);
            const personality = PERSONALITIES[Math.floor(Math.random() * PERSONALITIES.length)];
            const childRelation: Character['relation'] =
              father.relation === 'head' ||
              father.relation === 'direct_family' ||
              mother.relation === 'direct_family'
                ? 'direct_family'
                : 'branch_family';

            const baby: Character = {
              id: `char_child_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              name: fullName,
              gender: isBoy ? 'male' : 'female',
              age: 0,
              relation: childRelation,
              parentId:
                father.relation === 'head' ||
                father.relation === 'direct_family' ||
                father.relation === 'branch_family'
                  ? father.id
                  : mother.id,
              title: isBoy ? '贾氏幼子' : '贾氏幼女',
              personality,
              closeness: 85,
              isUnlocked: false,
              isMinor: true,
              role: 'idle',
              stats: {
                politics: inheritStat(father.stats.politics, mother.stats.politics),
                economy: inheritStat(father.stats.economy, mother.stats.economy),
                engineering: inheritStat(father.stats.engineering, mother.stats.engineering),
                integrity: inheritStat(father.stats.integrity, mother.stats.integrity),
              },
              traits: [isBoy ? '世家新秀' : '名门才女', '家学渊源'],
              bio: `${nextYear}年生于杭州贾府，乃${father.name}与${mother.name}所出之${isBoy ? '子' : '女'}，自幼耳濡目染西湖新学风气，满十六岁后即可展露锋芒。`,
            };
            newBabies.push(baby);
            newChronicles.push(
              makeChronicle(
                nextYear,
                q,
                'character',
                `添丁之喜：${father.name} 与 ${mother.name} 喜得${isBoy ? '麟儿' : '千金'}【${fullName}】！`,
                `新生儿【${fullName}】已录入贾氏血缘族谱（性格：${personality}），十六岁成年后即可接受培养与出仕。`,
                'gold'
              )
            );
          }
        };

        if (head) {
          const headSpouses = updatedCharacters.filter(
            (c) =>
              c.spouseId === head.id &&
              (c.maritalRole === 'wife' ||
                c.maritalRole === 'concubine' ||
                c.maritalRole === 'equal_wife')
          );
          for (const sp of headSpouses) {
            const prob = sp.maritalRole === 'wife' || sp.maritalRole === 'equal_wife' ? 0.095 : 0.065;
            tryBearChild(head, sp, prob);
          }
        }
        const checkedPairs = new Set<string>();
        for (const c of updatedCharacters) {
          if (c.maritalRole === 'married' && c.spouseId && c.gender === 'male') {
            const pairKey = [c.id, c.spouseId].sort().join('_');
            if (checkedPairs.has(pairKey)) continue;
            checkedPairs.add(pairKey);
            const wife = updatedCharacters.find((x) => x.id === c.spouseId);
            if (wife) tryBearChild(c, wife, 0.08);
          }
        }
        if (newBabies.length > 0) {
          updatedCharacters = [...updatedCharacters, ...newBabies];
        }

        // 6. 年度春闱科举放榜（进士及第，全榜唯一状元）
        let lastExamReport = state.lastExamReport;
        if (isNewYear) {
          const candidates = updatedCharacters.filter((c) => c.registeredForExam && !c.examPassed);
          if (candidates.length > 0) {
            const nationalTopScore = Math.round(76 + Math.random() * 13);
            const nationalTopName = ['张元贞', '徐光启门徒·李默', '陈子龙', '黄道周', '顾明'][
              nextYear % 5
            ];

            const results: AnnualExamCandidateResult[] = [];
            for (const cand of candidates) {
              const passChance = getExamPassChance(cand, {
                ...state,
                techNodes,
                reformBills: updatedBills,
              });
              const avgStat =
                (cand.stats.politics +
                  cand.stats.economy +
                  cand.stats.engineering +
                  cand.stats.integrity) /
                4;
              const traitBonus =
                (cand.traits.includes('算学天才') ? 4 : 0) +
                (cand.traits.includes('才思敏捷') ? 3 : 0);
              const score = clamp(
                Math.round(avgStat + traitBonus + (Math.random() * 16 - 6)),
                30,
                99
              );
              const passed = score >= 66 || Math.random() <= passChance * 0.72;
              results.push({
                characterId: cand.id,
                name: cand.name,
                gender: cand.gender,
                score,
                passed,
              });
            }

            const passedList = results.filter((r) => r.passed).sort((a, b) => b.score - a.score);
            let topScholarName = nationalTopName;
            let topScholarIsOurs = false;
            let topScholarGender: 'male' | 'female' = 'male';
            let topScore = nationalTopScore;

            if (passedList.length > 0 && passedList[0].score >= nationalTopScore) {
              const winner = passedList[0];
              winner.rankTitle = winner.gender === 'female' ? '女状元' : '状元';
              topScholarName = winner.name;
              topScholarIsOurs = true;
              topScholarGender = winner.gender;
              topScore = winner.score;
            }

            passedList.forEach((r, idx) => {
              if (r.rankTitle) return;
              if (idx === 0 && !topScholarIsOurs && r.score >= nationalTopScore - 3) {
                r.rankTitle = r.gender === 'female' ? '女榜眼（进士）' : '榜眼（进士）';
              } else if (idx === 1 && r.score >= nationalTopScore - 5) {
                r.rankTitle = r.gender === 'female' ? '女探花（进士）' : '探花（进士）';
              } else if (r.score >= 76) {
                r.rankTitle = r.gender === 'female' ? '二甲女进士' : '二甲进士';
              } else {
                r.rankTitle = r.gender === 'female' ? '三甲女进士' : '三甲进士';
              }
            });

            updatedCharacters = updatedCharacters.map((c) => {
              const res = results.find((r) => r.characterId === c.id);
              if (!res) return c;
              if (res.passed) {
                const isZhuangyuan = res.rankTitle?.includes('状元');
                if (isZhuangyuan) {
                  politicalCapital += 18;
                  ideology = shiftIdeology(ideology, {
                    modernScience: 2.0,
                    egalitarianism: c.gender === 'female' ? 4.5 : 1.0,
                  });
                } else {
                  politicalCapital += 6;
                  ideology = shiftIdeology(ideology, {
                    modernScience: 0.8,
                    egalitarianism: c.gender === 'female' ? 1.8 : 0.3,
                  });
                }
                return {
                  ...c,
                  registeredForExam: false,
                  examPassed: true,
                  examRank: res.rankTitle ?? '进士',
                  closeness: adjustCloseness(c.closeness, isZhuangyuan ? 18 : 10),
                  stats: {
                    ...c.stats,
                    politics: clamp(c.stats.politics + (isZhuangyuan ? 6 : 3), 1, 100),
                  },
                };
              }
              return {
                ...c,
                registeredForExam: false,
                stats: { ...c.stats, politics: clamp(c.stats.politics + 2, 1, 100) },
              };
            });

            lastExamReport = {
              year: nextYear,
              topScholarName,
              topScholarIsOurs,
              topScholarGender,
              topScore,
              results,
            };

            const passedNames = passedList.map((r) => `${r.name}(${r.rankTitle})`).join('、');
            newChronicles.push(
              makeChronicle(
                nextYear,
                q,
                'reform',
                `${nextYear}年春闱放榜：${passedList.length > 0 ? `我方 ${passedList.length} 人高中进士！` : '惜败未中'}`,
                passedList.length > 0
                  ? `金榜题名：${passedNames}。当科天下唯一状元为【${topScholarName}】（${topScore}分）。`
                  : `本次参考门生虽未及第，经科场磨砺政治属性均有所精进。`,
                topScholarIsOurs ? 'gold' : passedList.length > 0 ? 'positive' : 'neutral'
              )
            );
          }
        }

        // 7. 异族慢科技但靠部落吞并滚雪球扩张 & 多波次南侵
        let borderThreat = { ...state.borderThreat, militaryPower };
        let lastInvasionReport = state.lastInvasionReport;
        let invasionsRepelled = state.invasionsRepelled;
        let invasionWaveIndex = state.invasionWaveIndex;

        if (q === 3 && nextYear % 2 === 0 && nextYear > 1580) {
          const annexGain = Math.round((28 + invasionWaveIndex * 22) * diffCfg.enemyGrowthMult);
          const nextTribes = Math.min(TRIBAL_MILESTONES.length - 1, borderThreat.tribesUnified + 1);
          borderThreat = {
            ...borderThreat,
            level: borderThreat.level + annexGain,
            tribesUnified: nextTribes,
            tribalStatus: TRIBAL_MILESTONES[nextTribes],
          };
          newChronicles.push(
            makeChronicle(
              nextYear,
              q,
              'military',
              `关外急报：异族兼并邻部（威胁度 +${annexGain}）`,
              `【${borderThreat.tribalStatus}】关外游牧诸部虽火器进展迟缓，但借残酷兼并不断扩充铁骑规模，当前敌军战力已达 ${borderThreat.level}！`,
              'negative'
            )
          );
        }

        if (isNewYear && nextYear >= state.borderThreat.nextInvasionYear) {
          const enemyPower = borderThreat.level;
          const enemyName =
            INVASION_WAVE_NAMES[Math.min(invasionWaveIndex, INVASION_WAVE_NAMES.length - 1)];
          const decisive = militaryPower >= enemyPower * 1.25;
          const victory = militaryPower >= enemyPower;

          if (decisive) {
            const silverReward = 950 + invasionWaveIndex * 250;
            const polReward = 32;
            familySilver += silverReward;
            politicalCapital += polReward;
            feudalResistance = round1(clamp(feudalResistance - 12, 0, 100));
            invasionsRepelled += 1;
            borderThreat.militaryPower = Math.max(20, Math.round(militaryPower * 0.92));
            lastInvasionReport = {
              year: nextYear,
              waveIndex: invasionWaveIndex + 1,
              enemyName,
              enemyPower,
              ourPower: militaryPower,
              victory: true,
              decisive: true,
              silverDelta: silverReward,
              politicalDelta: polReward,
              summary: `面对 ${enemyPower} 战力的【${enemyName}】，我方以 ${militaryPower} 工业化火器炮群迎头痛击！钢铁火力对冷兵器铁骑形成跨代降维打击，敌军大溃百里！`,
            };
            newChronicles.push(
              makeChronicle(
                nextYear,
                q,
                'military',
                `${nextYear}年边关大捷：工业火力碾压【${enemyName}】！`,
                lastInvasionReport.summary,
                'gold'
              )
            );
          } else if (victory) {
            const silverReward = 350;
            const polReward = 16;
            familySilver += silverReward;
            politicalCapital += polReward;
            invasionsRepelled += 1;
            borderThreat.militaryPower = Math.max(15, Math.round(militaryPower * 0.85));
            lastInvasionReport = {
              year: nextYear,
              waveIndex: invasionWaveIndex + 1,
              enemyName,
              enemyPower,
              ourPower: militaryPower,
              victory: true,
              decisive: false,
              silverDelta: silverReward,
              politicalDelta: polReward,
              summary: `面对【${enemyName}】（战力 ${enemyPower}），我方新军（战力 ${militaryPower}）依托火器防线激战数旬击退强敌！`,
            };
            newChronicles.push(
              makeChronicle(
                nextYear,
                q,
                'military',
                `${nextYear}年捷报：击退【${enemyName}】`,
                lastInvasionReport.summary,
                'positive'
              )
            );
          } else {
            const silverLoss = -Math.min(familySilver, 950 + invasionWaveIndex * 300);
            const polLoss = -Math.min(politicalCapital, 24);
            familySilver += silverLoss;
            politicalCapital += polLoss;
            feudalResistance = round1(clamp(feudalResistance + 12, 0, 100));
            borderThreat.militaryPower = Math.max(10, Math.round(militaryPower * 0.72));
            lastInvasionReport = {
              year: nextYear,
              waveIndex: invasionWaveIndex + 1,
              enemyName,
              enemyPower,
              ourPower: militaryPower,
              victory: false,
              decisive: false,
              silverDelta: silverLoss,
              politicalDelta: polLoss,
              summary: `我方战力（${militaryPower}）不敌游牧铁骑（${enemyPower}），边关失利被迫输银议和，朝中保守派借机弹劾新政！`,
            };
            newChronicles.push(
              makeChronicle(
                nextYear,
                q,
                'military',
                `${nextYear}年边防失利：【${enemyName}】叩关迫和`,
                lastInvasionReport.summary,
                'negative'
              )
            );
          }

          invasionWaveIndex += 1;
          borderThreat = {
            ...borderThreat,
            level: Math.round((enemyPower * 1.65 + 75) * diffCfg.enemyGrowthMult),
            nextInvasionYear: nextYear + 6,
          };
        }

        // 8. 刷新本季度「钱塘招贤榜」3 名寒门候选人
        const allNames = new Set(updatedCharacters.map((c) => c.name));
        const nextRecruitBoard = generateRecruitCandidates(
          allNames,
          getSchoolTotalLevel(state.enterprises)
        );

        // 9. 触发动态历史事件（已删除仇敌报复系统）
        const nextStateSnapshot: GameState = {
          ...state,
          year: nextYear,
          quarter: q,
          familySilver,
          sciencePoints,
          politicalCapital,
          ideology,
          feudalResistance,
          borderThreat,
          characters: updatedCharacters,
          techNodes,
          reformBills: updatedBills,
          invasionsRepelled,
          invasionWaveIndex,
        };

        let selectedEvent = null;
        const eligibleEvents = GAME_EVENTS.filter((evt) => {
          if (!evt.repeatable && state.triggeredEventIds.includes(evt.id)) return false;
          if (evt.condition && !evt.condition(nextStateSnapshot)) return false;
          return true;
        });

        const urgentEvents = eligibleEvents
          .filter((e) => e.isUrgent)
          .sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));

        if (urgentEvents.length > 0 && (urgentEvents[0].priority ?? 0) >= 95) {
          selectedEvent = urgentEvents[0];
        } else if (urgentEvents.length > 0 && Math.random() < 0.55) {
          selectedEvent = urgentEvents[0];
        } else if (eligibleEvents.length > 0 && Math.random() < 0.42) {
          const nonUrgent = eligibleEvents.filter((e) => !e.isUrgent);
          const pool = nonUrgent.length > 0 ? nonUrgent : eligibleEvents;
          selectedEvent = pool[Math.floor(Math.random() * pool.length)];
        }

        const triggeredEventIds = selectedEvent
          ? Array.from(new Set([...state.triggeredEventIds, selectedEvent.id]))
          : state.triggeredEventIds;

        const bothFinalBillsPassed =
          isBillPassed(updatedBills, 'bill_women_3') &&
          isBillPassed(updatedBills, 'bill_civil_3');
        const eraVictoryAchieved =
          state.eraVictoryAchieved ||
          (bothFinalBillsPassed && invasionsRepelled >= 2 && ideology.confucianism <= 30);

        set({
          year: nextYear,
          quarter: q,
          familySilver,
          sciencePoints,
          politicalCapital,
          ideology,
          feudalResistance,
          borderThreat,
          characters: updatedCharacters,
          recruitBoard: nextRecruitBoard,
          recruitRefreshedThisQuarter: false,
          techNodes,
          activeResearch,
          reformBills: updatedBills,
          chronicle: [...newChronicles, ...state.chronicle].slice(0, 100),
          activeEvent: selectedEvent,
          lastInvasionReport,
          lastExamReport,
          triggeredEventIds,
          invasionsRepelled,
          invasionWaveIndex,
          countermeasuresUsedThisQuarter: {
            bribe: false,
            media: false,
            drill: false,
          },
          eraVictoryAchieved,
        });
      },

      trainCharacter: (charId, stat) => {
        const state = get();
        const char = state.characters.find((c) => c.id === charId);
        if (!char) return { ok: false, message: '未找到该角色' };
        if (char.isMinor || char.age < 16) {
          return { ok: false, message: `${char.name} 尚未满 16 岁。` };
        }
        if (!char.isUnlocked) {
          return { ok: false, message: '请先通过《废除缠足与兴办女学》以解放女性潜能。' };
        }
        if (char.trainedThisQuarter) {
          return { ok: false, message: `${char.name} 本季度已完成特训。` };
        }
        const cost = 260;
        if (state.familySilver < cost) {
          return { ok: false, message: `家族白银不足（需 ${cost} 两）。` };
        }
        if (char.stats[stat] >= 100) {
          return { ok: false, message: `${char.name} 的${STAT_LABELS[stat]}已达巅峰！` };
        }

        const bonus = char.traits.includes('算学天才') && stat === 'engineering' ? 7 : 5;
        set({
          familySilver: state.familySilver - cost,
          characters: state.characters.map((c) =>
            c.id === charId
              ? {
                  ...c,
                  trainedThisQuarter: true,
                  closeness: adjustCloseness(c.closeness, 4),
                  stats: { ...c.stats, [stat]: clamp(c.stats[stat] + bonus, 1, 100) },
                }
              : c
          ),
          chronicle: [
            makeChronicle(
              state.year,
              state.quarter,
              'character',
              `定向特训：${char.name} ${STAT_LABELS[stat]} +${bonus}`,
              `耗银 ${cost} 两聘请名师讲授，${char.name} 的${STAT_LABELS[stat]}提升至 ${clamp(char.stats[stat] + bonus, 1, 100)}。`,
              'positive'
            ),
            ...state.chronicle,
          ].slice(0, 100),
        });
        return { ok: true, message: `${char.name} 的${STAT_LABELS[stat]}提升 +${bonus}，亲疏 +4！` };
      },

      giftCharacter: (charId) => {
        const state = get();
        const char = state.characters.find((c) => c.id === charId);
        if (!char) return { ok: false, message: '未找到该角色' };
        if (char.relation === 'head') return { ok: false, message: '家主无需自我赏赐。' };
        if (char.giftedThisQuarter) {
          return { ok: false, message: `本季度已赏赐过 ${char.name}。` };
        }
        const cost = 180;
        if (state.familySilver < cost) {
          return { ok: false, message: `白银不足（需 ${cost} 两）。` };
        }
        const gain = char.personality === '温婉依附' ? 16 : 12;
        set({
          familySilver: state.familySilver - cost,
          characters: state.characters.map((c) =>
            c.id === charId
              ? { ...c, giftedThisQuarter: true, closeness: adjustCloseness(c.closeness, gain) }
              : c
          ),
        });
        return { ok: true, message: `${char.name} 亲疏度 +${gain}（可突破 100 解锁更高羁绊）！` };
      },

      enrollCharacterInAcademy: (charId) => {
        const state = get();
        const char = state.characters.find((c) => c.id === charId);
        if (!char) return { ok: false, message: '未找到该角色' };
        if (char.isMinor || char.age < 16) return { ok: false, message: '需满 16 岁方可入学。' };
        if (!char.isUnlocked) return { ok: false, message: '需通过《兴办女学》后女性方可入学。' };
        if (char.role === 'official') return { ok: false, message: '在任官员无法离任回校。' };
        if (char.role === 'student') return { ok: false, message: `${char.name} 已在学院在读。` };

        const proj = calculateQuarterlyProjection(state);
        const currentStudents = state.characters.filter((c) => c.role === 'student').length;
        if (currentStudents >= proj.maxStudentCapacity) {
          return {
            ok: false,
            message: `学院在读席位已满（${currentStudents}/${proj.maxStudentCapacity}），请自建/扩建学校或研发教育科技扩容！`,
          };
        }

        const firstSchool = state.enterprises.find((e) => e.category === 'school');
        const updatedEnterprises = state.enterprises.map((e) =>
          e.managerId === charId ? { ...e, managerId: undefined } : e
        );
        set({
          enterprises: updatedEnterprises,
          characters: state.characters.map((c) =>
            c.id === charId
              ? {
                  ...c,
                  role: 'student' as const,
                  assignedBuildingOrPostId: firstSchool?.id ?? 'ent_academy',
                }
              : c
          ),
        });
        return { ok: true, message: `${char.name} 已入读新式学院！` };
      },

      registerForAnnualExam: (charId) => {
        const state = get();
        const char = state.characters.find((c) => c.id === charId);
        if (!char) return { ok: false, message: '未找到该角色' };
        const elig = getCharacterExamEligibility(char, state.reformBills);
        if (!elig.eligible) return { ok: false, message: elig.reason ?? '暂不可报考' };

        const silverCost = 240;
        const polCost = 6;
        if (state.familySilver < silverCost) return { ok: false, message: `需 ${silverCost} 两盘缠。` };
        if (state.politicalCapital < polCost) return { ok: false, message: `需 ${polCost} 点声望保举。` };

        set({
          familySilver: state.familySilver - silverCost,
          politicalCapital: state.politicalCapital - polCost,
          characters: state.characters.map((c) =>
            c.id === charId ? { ...c, registeredForExam: true } : c
          ),
        });
        return {
          ok: true,
          message: `报名成功！${char.name} 将在 ${state.year + 1} 年春季（Q1）角逐进士与当科唯一状元！`,
        };
      },

      hireRecruitCandidate: (candidateId) => {
        const state = get();
        const cand = state.recruitBoard.find((r) => r.id === candidateId);
        if (!cand) return { ok: false, message: '该候选人已不在招贤榜上。' };
        if (state.familySilver < cand.hireCost) {
          return { ok: false, message: `招贤礼金不足（需 ${cand.hireCost} 两白银）。` };
        }

        const womenUnlocked = isBillPassed(state.reformBills, 'bill_women_1');
        const isUnlocked = cand.gender === 'male' || womenUnlocked;

        const newChar: Character = {
          id: `char_disc_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          name: cand.name,
          gender: cand.gender,
          age: cand.age,
          relation: 'disciple',
          title: cand.gender === 'female' ? '投靠女门生' : '投靠寒门门生',
          personality: cand.personality,
          closeness: 68,
          isUnlocked,
          role: 'idle',
          stats: { ...cand.stats },
          traits: [...cand.traits],
          bio: cand.bio,
        };

        set({
          familySilver: state.familySilver - cand.hireCost,
          characters: [...state.characters, newChar],
          recruitBoard: state.recruitBoard.filter((r) => r.id !== candidateId),
          chronicle: [
            makeChronicle(
              state.year,
              state.quarter,
              'character',
              `钱塘招贤：延揽【${newChar.name}】入贾氏门墙`,
              `耗银 ${cand.hireCost} 两延揽${newChar.gender === 'female' ? '才女' : '才俊'}【${newChar.name}】（性格：${newChar.personality}）。`,
              'positive'
            ),
            ...state.chronicle,
          ].slice(0, 100),
        });
        return { ok: true, message: `成功延揽【${newChar.name}】加入贾氏门下！` };
      },

      refreshRecruitBoard: () => {
        const state = get();
        if (state.recruitRefreshedThisQuarter) {
          return { ok: false, message: '本季度已重张过一次招贤榜，下季度将自动更新名录。' };
        }
        const cost = 120;
        if (state.familySilver < cost) {
          return { ok: false, message: `重张招贤榜需 ${cost} 两宣传经费。` };
        }
        const allNames = new Set(state.characters.map((c) => c.name));
        const fresh = generateRecruitCandidates(allNames, getSchoolTotalLevel(state.enterprises));
        set({
          familySilver: state.familySilver - cost,
          recruitBoard: fresh,
          recruitRefreshedThisQuarter: true,
        });
        return { ok: true, message: '钱塘招贤榜已更新，3 位新寒门俊杰前来投帖！' };
      },

      /**
       * 轻量化开除家籍 / 逐出师门（无仇敌、无报复，低廉洁/庸才零惩罚甚至加声望）
       */
      expelCharacter: (charId) => {
        const state = get();
        const char = state.characters.find((c) => c.id === charId);
        if (!char) return { ok: false, message: '未找到该角色' };
        if (char.relation === 'head') return { ok: false, message: '无法开除家主贾韬本人！' };
        if (char.isMinor) return { ok: false, message: '不可将未成年幼童逐出家门。' };

        const avgStat =
          (char.stats.politics +
            char.stats.economy +
            char.stats.engineering +
            char.stats.integrity) /
          4;
        const isWeakOrCorrupt =
          char.traits.includes('易受腐化') || char.stats.integrity < 50 || avgStat < 58;

        const updatedEnterprises = state.enterprises.map((e) =>
          e.managerId === charId ? { ...e, managerId: undefined } : e
        );
        const updatedPosts = state.govPosts.map((p) =>
          p.currentHolderCharacterId === charId
            ? { ...p, currentHolderCharacterId: undefined }
            : p
        );

        let silverSpend = 0;
        let polGain = 0;
        let closenessDelta = 0;
        let note = '';

        if (isWeakOrCorrupt) {
          polGain = 3;
          note = '清理庸才蛀虫整肃家风：无负面代价，朝堂声望 +3，且即刻省去每季家族开支。';
        } else if (char.relation === 'disciple' || char.relation === 'branch_family') {
          silverSpend = Math.min(state.familySilver, 50);
          note = `赐予路费 ${silverSpend} 两好聚好散，无族人亲疏惩罚，即刻省去每季家族开支。`;
        } else {
          // 核心高亲疏嫡系仅轻微波动 -4
          closenessDelta = char.closeness >= 60 ? -4 : 0;
          note =
            closenessDelta < 0
              ? '逐出核心嫡系引起族内轻微议论（族人亲疏 -4），此后不再计入家族开支。'
              : '已平稳除名，此后不再计入家族开支。';
        }

        const remainingChars = state.characters
          .filter((c) => c.id !== charId)
          .map((c) => ({
            ...c,
            spouseId: c.spouseId === charId ? undefined : c.spouseId,
            maritalRole: c.spouseId === charId ? undefined : c.maritalRole,
            closeness:
              c.relation === 'head' ? c.closeness : adjustCloseness(c.closeness, closenessDelta),
          }));

        set({
          familySilver: state.familySilver - silverSpend,
          politicalCapital: state.politicalCapital + polGain,
          characters: remainingChars,
          enterprises: updatedEnterprises,
          govPosts: updatedPosts,
          chronicle: [
            makeChronicle(
              state.year,
              state.quarter,
              'character',
              `${char.relation === 'disciple' ? '遣散门生' : '开除家籍'}：【${char.name}】已离府除名`,
              note,
              isWeakOrCorrupt ? 'positive' : 'neutral'
            ),
            ...state.chronicle,
          ].slice(0, 100),
        });

        return { ok: true, message: `已将【${char.name}】除名！${note}` };
      },

      /**
       * 家主娶正妻 / 纳妾（附带丰厚实打实的经营与声望收益！）
       */
      marryDisciple: (charId, mode) => {
        const state = get();
        const head = state.characters.find((c) => c.relation === 'head');
        const target = state.characters.find((c) => c.id === charId);
        if (!head || !target) return { ok: false, message: '未找到对应人物' };
        if (target.gender !== 'female' || target.relation !== 'disciple') {
          return { ok: false, message: '家主娶妻纳妾仅可从投靠的女性门生中选择！' };
        }
        if (target.isMinor || target.age < 16) return { ok: false, message: '对方尚未成年。' };
        if (target.spouseId || target.maritalRole === 'independent') {
          return { ok: false, message: `${target.name} 已有婚配或已立志独立。` };
        }

        if (mode === 'wife') {
          const existingWife = state.characters.find(
            (c) => c.spouseId === head.id && c.maritalRole === 'wife'
          );
          if (existingWife) {
            return { ok: false, message: `家主已有正妻【${existingWife.name}】。` };
          }
        }

        const cost = mode === 'wife' ? 500 : 300;
        if (state.familySilver < cost) {
          return { ok: false, message: `聘礼与喜宴经费不足（需 ${cost} 两白银）。` };
        }

        const giftReturnSilver = mode === 'wife' ? 200 : 0;
        const polBonus = mode === 'wife' ? 6 : 0;

        const nextIdeology =
          mode === 'concubine'
            ? shiftIdeology(state.ideology, { egalitarianism: -3.5, confucianism: 2.0 })
            : state.ideology;

        const updatedTargetPreview: Character = {
          ...target,
          spouseId: head.id,
          maritalRole: mode,
        };
        const auraDesc =
          mode === 'wife'
            ? '执掌中馈：全族基础生活开支永久 -18%，并按政治属性每季增加声望！'
            : `红袖光环：${getConcubineAuraDescription(updatedTargetPreview)}`;

        const updatedChars = state.characters.map((c) => {
          if (c.id === charId) {
            return {
              ...c,
              spouseId: head.id,
              maritalRole: mode,
              title: mode === 'wife' ? '家主正妻' : '家主妾室',
              closeness: adjustCloseness(c.closeness, mode === 'wife' ? 24 : 16),
            };
          }
          if (c.id === head.id && mode === 'wife') {
            return { ...c, spouseId: charId, maritalRole: 'married' as const };
          }
          return c;
        });

        set({
          familySilver: state.familySilver - cost + giftReturnSilver,
          politicalCapital: state.politicalCapital + polBonus,
          ideology: nextIdeology,
          characters: updatedChars,
          chronicle: [
            makeChronicle(
              state.year,
              state.quarter,
              'character',
              mode === 'wife'
                ? `西湖花烛：家主贾韬明媒正娶【${target.name}】为正妻！`
                : `红袖添香：家主贾韬纳【${target.name}】为妾室`,
              mode === 'wife'
                ? `宾客贺礼返银 +200 两、声望 +6！激活【${auraDesc}】`
                : `激活【${auraDesc}】（人人平等思潮因旧俗回落 -3.5%）。`,
              mode === 'wife' ? 'gold' : 'neutral'
            ),
            ...state.chronicle,
          ].slice(0, 100),
        });

        return {
          ok: true,
          message:
            mode === 'wife'
              ? `喜结良缘！收贺礼 +200两、声望 +6，激活【${auraDesc}】`
              : `已纳 ${target.name} 为妾室！激活【${auraDesc}】（平等 -3.5%）`,
        };
      },

      /**
       * 家主赐婚撮合（即刻夫妻相长加属性 +20亲疏 +4声望；常驻效率+10%、廉洁+5、合住省25%基础费！）
       */
      matchmakeCharacters: (charAId, charBId) => {
        const state = get();
        if (charAId === charBId) return { ok: false, message: '不能与自己婚配' };
        const a = state.characters.find((c) => c.id === charAId);
        const b = state.characters.find((c) => c.id === charBId);
        if (!a || !b) return { ok: false, message: '未找到婚配对象' };
        if (a.relation === 'head' || b.relation === 'head') {
          return { ok: false, message: '家主请直接使用“娶妻 / 纳妾”功能。' };
        }
        if (a.gender === b.gender) return { ok: false, message: '撮合婚配需选择男女各一人。' };
        if (a.isMinor || b.isMinor || a.age < 16 || b.age < 16) {
          return { ok: false, message: '双方均需满 16 岁方可婚配。' };
        }
        if (a.spouseId || b.spouseId) {
          return { ok: false, message: '族人与门生仅行一夫一妻，已婚者不可再配。' };
        }
        if (
          a.parentId === b.id ||
          b.parentId === a.id ||
          (a.parentId && b.parentId && a.parentId === b.parentId)
        ) {
          return { ok: false, message: '双方为直系或同胞近亲，不可通婚！' };
        }

        const cost = 280;
        if (state.familySilver < cost) {
          return { ok: false, message: `撮合赐婚经费不足（需 ${cost} 两白银）。` };
        }

        // 「夫妻相长」：各自向对方最高属性学习 +4 点
        const aTopStat = getHighestStatKey(a);
        const bTopStat = getHighestStatKey(b);

        const updatedChars = state.characters.map((c) => {
          if (c.id === a.id) {
            return {
              ...c,
              spouseId: b.id,
              maritalRole: 'married' as const,
              closeness: adjustCloseness(c.closeness, 20),
              stats: { ...c.stats, [bTopStat]: clamp(c.stats[bTopStat] + 4, 1, 100) },
            };
          }
          if (c.id === b.id) {
            return {
              ...c,
              spouseId: a.id,
              maritalRole: 'married' as const,
              closeness: adjustCloseness(c.closeness, 20),
              stats: { ...c.stats, [aTopStat]: clamp(c.stats[aTopStat] + 4, 1, 100) },
            };
          }
          return c;
        });

        set({
          familySilver: state.familySilver - cost,
          politicalCapital: state.politicalCapital + 4,
          characters: updatedChars,
          chronicle: [
            makeChronicle(
              state.year,
              state.quarter,
              'character',
              `家主赐婚：【${a.name}】与【${b.name}】琴瑟和鸣！`,
              `夫妻相长：${a.name} ${STAT_LABELS[bTopStat]}+4、${b.name} ${STAT_LABELS[aTopStat]}+4，双方亲疏+20、声望+4！常驻激活【齐家有方】：任职效率+10%、廉洁+5、合住基础费-25%！`,
              'gold'
            ),
            ...state.chronicle,
          ].slice(0, 100),
        });
        return {
          ok: true,
          message: `赐婚大喜！夫妻相长各 +4 属性、亲疏 +20、声望 +4，激活常驻【齐家有方】效率+10% & 省开支！`,
        };
      },

      interactWithSpouse: (charId, kind) => {
        const state = get();
        const head = state.characters.find((c) => c.relation === 'head');
        const sp = state.characters.find((c) => c.id === charId);
        if (!head || !sp || sp.spouseId !== head.id) {
          return { ok: false, message: '对方并非家主妻妾。' };
        }
        if (sp.interactedThisQuarter) {
          return { ok: false, message: `本季度已与 ${sp.name} 温存互动过。` };
        }

        if (kind === 'westlake') {
          const cost = 120;
          if (state.familySilver < cost) return { ok: false, message: `需 ${cost} 两画舫经费。` };
          const gain = sp.personality === '温婉依附' ? 16 : 12;
          set({
            familySilver: state.familySilver - cost,
            characters: state.characters.map((c) =>
              c.id === charId
                ? { ...c, interactedThisQuarter: true, closeness: adjustCloseness(c.closeness, gain) }
                : c
            ),
          });
          return { ok: true, message: `与 ${sp.name} 西湖泛舟，亲疏 +${gain}！` };
        }

        if (kind === 'study') {
          const gainStat: StatKey = sp.stats.politics >= sp.stats.economy ? 'politics' : 'economy';
          set({
            sciencePoints: state.sciencePoints + 8,
            characters: state.characters.map((c) =>
              c.id === charId
                ? {
                    ...c,
                    interactedThisQuarter: true,
                    closeness: adjustCloseness(c.closeness, 9),
                    stats: { ...c.stats, [gainStat]: clamp(c.stats[gainStat] + 3, 1, 100) },
                  }
                : c
            ),
          });
          return {
            ok: true,
            message: `与 ${sp.name} 灯下共议新学，亲疏 +9、${STAT_LABELS[gainStat]} +3、科研 +8！`,
          };
        }

        const cost = 220;
        if (state.familySilver < cost) return { ok: false, message: `需 ${cost} 两珍礼经费。` };
        set({
          familySilver: state.familySilver - cost,
          characters: state.characters.map((c) =>
            c.id === charId
              ? { ...c, interactedThisQuarter: true, closeness: adjustCloseness(c.closeness, 22) }
              : c
          ),
        });
        return { ok: true, message: `赠予 ${sp.name} 西洋珍宝与杭绸，亲疏大增 +22！` };
      },

      askConcubineIndependence: (charId) => {
        const state = get();
        const sp = state.characters.find((c) => c.id === charId);
        if (!sp) return { ok: false, message: '未找到该人物' };
        if (sp.maritalRole !== 'concubine') {
          return { ok: false, message: '仅可对尚未抉择的妾室发起平权独立互动。' };
        }
        if (!isHighEqualityReformUnlocked(state)) {
          return {
            ok: false,
            message: '需先研发《男女平等与天赋人权宣言》或通过《开女科》高阶改革后方可发起！',
          };
        }

        const prob = getConcubineIndependenceProbability(sp);
        const choosesIndependence = Math.random() < prob;

        if (choosesIndependence) {
          set({
            politicalCapital: state.politicalCapital + 12,
            ideology: shiftIdeology(state.ideology, { egalitarianism: 4.0 }),
            characters: state.characters.map((c) =>
              c.id === charId
                ? {
                    ...c,
                    spouseId: undefined,
                    maritalRole: 'independent' as const,
                    hasDecidedIndependence: true,
                    title: '平权独立成员',
                    isUnlocked: true,
                    closeness: adjustCloseness(c.closeness, 10),
                  }
                : c
            ),
            chronicle: [
              makeChronicle(
                state.year,
                state.quarter,
                'reform',
                `平权新风：【${sp.name}】主动选择解契独立，成为平权独立成员！`,
                `鉴于其性格【${sp.personality}】与时代浪潮，${sp.name} 解去妾室名分，保留贾氏家籍与全任职权，平等思潮 +4.0%，声望 +12！`,
                'gold'
              ),
              ...state.chronicle,
            ].slice(0, 100),
          });
          return {
            ok: true,
            message: `【${sp.name}】选择独立！转为「平权独立成员」（保留家籍与全任职权），平等思潮 +4%！`,
          };
        } else {
          // 决意不独立：加封「平妻」标签（仅加标签彰显情深，并令其红袖光环翻倍！）
          const previewEqual: Character = { ...sp, maritalRole: 'equal_wife' };
          set({
            ideology: shiftIdeology(state.ideology, { egalitarianism: 1.0 }),
            characters: state.characters.map((c) =>
              c.id === charId
                ? {
                    ...c,
                    maritalRole: 'equal_wife' as const,
                    hasDecidedIndependence: true,
                    title: '平妻',
                    closeness: adjustCloseness(c.closeness, 22),
                  }
                : c
            ),
            chronicle: [
              makeChronicle(
                state.year,
                state.quarter,
                'character',
                `情深义重：【${sp.name}】决意相守，加封【平妻】！`,
                `面对解契之邀，【${sp.name}】（性格：${sp.personality}，亲疏 ${sp.closeness}）含泪愿与贾韬白首同心。特予【平妻】标签（亲疏 +22，常驻光环翻倍：${getConcubineAuraDescription(previewEqual)}）！`,
                'gold'
              ),
              ...state.chronicle,
            ].slice(0, 100),
          });
          return {
            ok: true,
            message: `【${sp.name}】情深决意相守！获封【平妻】标签，亲疏 +22，光环翻倍！`,
          };
        }
      },

      startTechResearch: (techId) => {
        const state = get();
        const tech = state.techNodes.find((t) => t.id === techId);
        if (!tech) return { ok: false, message: '未找到该科技' };
        if (tech.unlocked) return { ok: false, message: '该科技已研发完成' };

        const missingPrereq = tech.prerequisites.find(
          (pid) => !state.techNodes.some((t) => t.id === pid && t.unlocked)
        );
        if (missingPrereq) {
          const reqName = state.techNodes.find((t) => t.id === missingPrereq)?.name ?? '前置科技';
          return { ok: false, message: `需先研发前置科技【${reqName}】。` };
        }

        const track = tech.category;
        if (state.activeResearch[track]?.techId === techId) {
          return { ok: false, message: `【${tech.name}】已在研发队列中！` };
        }

        const initInject = Math.min(
          state.sciencePoints,
          Math.max(10, Math.round(tech.costScience * 0.4))
        );

        let techNodes = state.techNodes;
        let activeSlot: { techId: string; progress: number } | null = {
          techId,
          progress: initInject,
        };
        let militaryPower = state.borderThreat.militaryPower;
        let ideology = state.ideology;
        const extraChronicle: ChronicleEntry[] = [];

        if (initInject >= tech.costScience) {
          techNodes = state.techNodes.map((t) => (t.id === techId ? { ...t, unlocked: true } : t));
          activeSlot = null;
          if (tech.effects.militaryPowerBonus) militaryPower += tech.effects.militaryPowerBonus;
          ideology = shiftIdeology(ideology, { modernScience: 1.5 });
          extraChronicle.push(
            makeChronicle(
              state.year,
              state.quarter,
              'economy',
              `科技突破：【${tech.name}】研发完成！`,
              tech.effects.description,
              'gold'
            )
          );
        }

        set({
          sciencePoints: state.sciencePoints - initInject,
          techNodes,
          activeResearch: { ...state.activeResearch, [track]: activeSlot },
          borderThreat: { ...state.borderThreat, militaryPower },
          ideology,
          chronicle: [...extraChronicle, ...state.chronicle].slice(0, 100),
        });

        return {
          ok: true,
          message: activeSlot
            ? `【${tech.name}】已入研发队列（首期注入 ${initInject}/${tech.costScience} 点）！`
            : `【${tech.name}】研发完成！`,
        };
      },

      investRepeatableResearch: (kind) => {
        const state = get();
        const curLevel = state.repeatableLevels[kind];
        const cost = 280 + curLevel * 140;
        if (state.sciencePoints < cost) return { ok: false, message: `需 ${cost} 科研点。` };

        const nextLevel = curLevel + 1;
        const milInstant = kind === 'precisionArmament' ? 38 : 0;
        set({
          sciencePoints: state.sciencePoints - cost,
          repeatableLevels: { ...state.repeatableLevels, [kind]: nextLevel },
          borderThreat: {
            ...state.borderThreat,
            militaryPower: state.borderThreat.militaryPower + milInstant,
          },
        });
        return { ok: true, message: `循环前沿科技升至 Lv.${nextLevel}！` };
      },

      buildEnterprise: (blueprintId, customName) => {
        const state = get();
        const bp = getActiveBlueprints().find((b) => b.id === blueprintId);
        if (!bp) return { ok: false, message: '未找到该蓝图' };
        if (!isBlueprintUnlocked(bp, state)) {
          const reqTech = state.techNodes.find((t) => t.id === bp.requiredTechId);
          return { ok: false, message: `需先研发【${reqTech?.name ?? bp.requiredTechId}】！` };
        }
        const proj = calculateQuarterlyProjection(state);
        if (state.enterprises.length >= proj.maxEnterpriseSlots) {
          return {
            ok: false,
            message: `管理产业槽位已满（${state.enterprises.length}/${proj.maxEnterpriseSlots}），研发科技或通过经济/女权法案可扩容！`,
          };
        }
        if (state.familySilver < bp.buildCost) {
          return { ok: false, message: `建造资金不足（需 ${bp.buildCost} 两）。` };
        }

        const sameCount = state.enterprises.filter((e) => e.blueprintId === bp.id).length;
        const name =
          customName?.trim() || (sameCount === 0 ? bp.name : `${bp.name}（${sameCount + 1}号分号）`);

        const newEnt: Enterprise = {
          id: `ent_${bp.id}_${Date.now()}`,
          blueprintId: bp.id,
          name,
          category: bp.category,
          description: bp.description,
          level: 1,
          maxLevel: bp.maxLevel,
          baseIncome: bp.baseIncome,
          baseScienceOutput: bp.baseScienceOutput,
          baseMilitaryOutput: bp.baseMilitaryOutput,
          basePoliticalOutput: bp.basePoliticalOutput,
          studentCapacityBonus: bp.studentCapacityBonus,
          primaryStat: bp.primaryStat,
          roleType: bp.roleType,
          upgradeBaseCost: bp.upgradeBaseCost,
        };

        set({
          familySilver: state.familySilver - bp.buildCost,
          enterprises: [...state.enterprises, newEnt],
          chronicle: [
            makeChronicle(
              state.year,
              state.quarter,
              'economy',
              `新建产业：【${name}】落成！`,
              `耗银 ${bp.buildCost} 两完工，请及时委派合适的主理人。`,
              'positive'
            ),
            ...state.chronicle,
          ].slice(0, 100),
        });
        return { ok: true, message: `【${name}】建造完成！` };
      },

      upgradeEnterprise: (entId) => {
        const state = get();
        const ent = state.enterprises.find((e) => e.id === entId);
        if (!ent) return { ok: false, message: '未找到该产业' };
        if (ent.level >= ent.maxLevel) return { ok: false, message: '已达最高等级！' };
        const cost = getEnterpriseUpgradeCost(ent);
        if (state.familySilver < cost) return { ok: false, message: `需 ${cost} 两白银。` };

        set({
          familySilver: state.familySilver - cost,
          enterprises: state.enterprises.map((e) =>
            e.id === entId ? { ...e, level: e.level + 1 } : e
          ),
        });
        return { ok: true, message: `${ent.name} 扩建至 Lv.${ent.level + 1}！` };
      },

      assignEnterpriseManager: (entId, charId) => {
        const state = get();
        const ent = state.enterprises.find((e) => e.id === entId);
        if (!ent) return { ok: false, message: '未找到该产业' };

        if (!charId) {
          const prevId = ent.managerId;
          set({
            enterprises: state.enterprises.map((e) =>
              e.id === entId ? { ...e, managerId: undefined } : e
            ),
            characters: state.characters.map((c) =>
              c.id === prevId
                ? { ...c, role: 'idle', assignedBuildingOrPostId: undefined }
                : c
            ),
          });
          return { ok: true, message: `已卸任 ${ent.name} 主理人。` };
        }

        const char = state.characters.find((c) => c.id === charId);
        if (!char) return { ok: false, message: '未找到该角色' };
        const elig = getCharacterManagementEligibility(char, ent, state.reformBills);
        if (!elig.eligible) return { ok: false, message: elig.reason ?? '无法委派' };

        const prevManagerId = ent.managerId;
        set({
          enterprises: state.enterprises.map((e) => {
            if (e.id === entId) return { ...e, managerId: charId };
            if (e.managerId === charId) return { ...e, managerId: undefined };
            return e;
          }),
          characters: state.characters.map((c) => {
            if (c.id === charId) return { ...c, role: ent.roleType, assignedBuildingOrPostId: entId };
            if (prevManagerId && c.id === prevManagerId && prevManagerId !== charId) {
              return { ...c, role: 'idle' as const, assignedBuildingOrPostId: undefined };
            }
            return c;
          }),
        });
        return { ok: true, message: `已委派 ${char.name} 执掌【${ent.name}】！` };
      },

      pushReformBill: (billId) => {
        const state = get();
        const diffCfg = DIFFICULTY_CONFIG[state.difficulty ?? 'standard'];
        const bill = state.reformBills.find((b) => b.id === billId);
        if (!bill) return { ok: false, message: '未找到该法案' };
        if (bill.passed) return { ok: false, message: '该法案已颁行！' };
        if (bill.isEnacting) return { ok: false, message: '已在朝堂议政推行中！' };

        for (const pid of bill.prerequisites) {
          if (!isBillPassed(state.reformBills, pid)) {
            const pName = state.reformBills.find((b) => b.id === pid)?.name ?? '前置法案';
            return { ok: false, message: `需先通过前置法案《${pName}》。` };
          }
        }
        if (
          bill.ideologyRequirement.egalitarianism &&
          state.ideology.egalitarianism < bill.ideologyRequirement.egalitarianism
        ) {
          return { ok: false, message: `需人人平等思潮 ≥ ${bill.ideologyRequirement.egalitarianism}%。` };
        }
        if (
          bill.ideologyRequirement.modernScience &&
          state.ideology.modernScience < bill.ideologyRequirement.modernScience
        ) {
          return { ok: false, message: `需现代科学思潮 ≥ ${bill.ideologyRequirement.modernScience}%。` };
        }
        if (state.politicalCapital < bill.politicalCost) {
          return { ok: false, message: `需 ${bill.politicalCost} 点政治声望启动议政。` };
        }

        const initialSpike = Math.round(bill.resistanceIncrease * 0.6 * diffCfg.resistanceGainMult);
        set({
          politicalCapital: state.politicalCapital - bill.politicalCost,
          feudalResistance: round1(clamp(state.feudalResistance + initialSpike, 0, 100)),
          reformBills: state.reformBills.map((b) =>
            b.id === billId ? { ...b, isEnacting: true, enactingProgress: 0 } : b
          ),
          chronicle: [
            makeChronicle(
              state.year,
              state.quarter,
              'reform',
              `发起朝堂议政：《${bill.name}》进入推行期！`,
              `需历经 ${bill.enactmentQuarters} 季度议政方能正式颁行（每季耗威望 ${bill.quarterlyPoliticalUpkeep}，反扑 +${initialSpike}）。`,
              'gold'
            ),
            ...state.chronicle,
          ].slice(0, 100),
        });
        return {
          ok: true,
          message: `已提交朝堂议政！《${bill.name}》将在 ${bill.enactmentQuarters} 季度后颁行。`,
        };
      },

      appointGovOfficial: (postId, charId) => {
        const state = get();
        const post = state.govPosts.find((p) => p.id === postId);
        const char = state.characters.find((c) => c.id === charId);
        if (!post || !char) return { ok: false, message: '参数无效' };

        const elig = getCharacterGovPostEligibilityForPost(char, post, state.reformBills);
        if (!elig.eligible) return { ok: false, message: elig.reason ?? '暂不符合资历' };

        const isReplacingFeudal = !post.currentHolderCharacterId;
        const cost = getGovPostActionCost(post, state);
        if (state.politicalCapital < cost) {
          return { ok: false, message: `政治声望不足（需 ${cost} 点）。` };
        }

        const prevHolderId = post.currentHolderCharacterId;
        const resistanceSpike = isReplacingFeudal ? (post.tier === 3 ? 10 : post.tier === 2 ? 7 : 4) : 0;

        set({
          politicalCapital: state.politicalCapital - cost,
          feudalResistance: round1(clamp(state.feudalResistance + resistanceSpike, 0, 100)),
          enterprises: state.enterprises.map((e) =>
            e.managerId === charId ? { ...e, managerId: undefined } : e
          ),
          govPosts: state.govPosts.map((p) => {
            if (p.id === postId) return { ...p, currentHolderCharacterId: charId };
            if (p.currentHolderCharacterId === charId)
              return { ...p, currentHolderCharacterId: undefined };
            return p;
          }),
          characters: state.characters.map((c) => {
            if (c.id === charId) {
              return {
                ...c,
                role: 'official' as const,
                assignedBuildingOrPostId: postId,
                closeness: adjustCloseness(c.closeness, 10),
              };
            }
            if (prevHolderId && c.id === prevHolderId && prevHolderId !== charId) {
              return { ...c, role: 'idle' as const, assignedBuildingOrPostId: undefined };
            }
            return c;
          }),
          chronicle: [
            makeChronicle(
              state.year,
              state.quarter,
              'reform',
              isReplacingFeudal
                ? `朝堂换血：${char.name} 取代【${post.feudalIncumbent.name}】，出任${post.name}！`
                : `官场升迁：${char.name} 调任【${post.name}】`,
              `由我方新式官员 ${char.name} 执掌${post.department}！`,
              'gold'
            ),
            ...state.chronicle,
          ].slice(0, 100),
        });
        return { ok: true, message: `${char.name} 已履新【${post.name}】！` };
      },

      useCountermeasure: (type) => {
        const state = get();
        if (state.countermeasuresUsedThisQuarter[type]) {
          return { ok: false, message: '本季度已执行过该项应对举措。' };
        }
        if (type === 'bribe') {
          const cost = 520;
          if (state.familySilver < cost) return { ok: false, message: `需 ${cost} 两白银。` };
          set({
            familySilver: state.familySilver - cost,
            feudalResistance: round1(clamp(state.feudalResistance - 14, 0, 100)),
            countermeasuresUsedThisQuarter: { ...state.countermeasuresUsedThisQuarter, bribe: true },
          });
          return { ok: true, message: '花钱疏通奏效！封建反扑烈度 -14。' };
        }
        if (type === 'media') {
          const polCost = 15;
          const silverCost = 240;
          if (state.politicalCapital < polCost || state.familySilver < silverCost) {
            return { ok: false, message: `需 ${silverCost} 两白银与 ${polCost} 声望。` };
          }
          const hasNews = state.techNodes.some((t) => t.id === 'tech_newspaper' && t.unlocked);
          const resDrop = hasNews ? 15 : 9;
          const gain = hasNews ? 2.6 : 1.5;
          set({
            familySilver: state.familySilver - silverCost,
            politicalCapital: state.politicalCapital - polCost,
            feudalResistance: round1(clamp(state.feudalResistance - resDrop, 0, 100)),
            ideology: shiftIdeology(state.ideology, { modernScience: gain, egalitarianism: gain }),
            countermeasuresUsedThisQuarter: { ...state.countermeasuresUsedThisQuarter, media: true },
          });
          return { ok: true, message: `舆论反击大胜！反扑 -${resDrop}，科学/平等各 +${gain}%。` };
        }

        const silverCost = 620;
        const sciCost = 18;
        if (state.familySilver < silverCost || state.sciencePoints < sciCost) {
          return { ok: false, message: `需 ${silverCost} 两白银与 ${sciCost} 科研点。` };
        }
        const hasArtillery = state.techNodes.some((t) => t.id === 'tech_artillery' && t.unlocked);
        const milGain = hasArtillery ? 36 : 22;
        set({
          familySilver: state.familySilver - silverCost,
          sciencePoints: state.sciencePoints - sciCost,
          borderThreat: {
            ...state.borderThreat,
            militaryPower: state.borderThreat.militaryPower + milGain,
          },
          countermeasuresUsedThisQuarter: { ...state.countermeasuresUsedThisQuarter, drill: true },
        });
        return { ok: true, message: `钱塘练兵扩军完成！新式国防战力 +${milGain}。` };
      },

      resolveEventChoice: (choiceId) => {
        const state = get();
        const evt = state.activeEvent;
        if (!evt) return;
        const choice = evt.choices.find((c) => c.id === choiceId);
        if (!choice) return;

        const out = choice.outcome;
        const familySilver = Math.max(0, Math.round(state.familySilver + (out.silverDelta ?? 0)));
        const sciencePoints = Math.max(0, Math.round(state.sciencePoints + (out.scienceDelta ?? 0)));
        const politicalCapital = Math.max(
          0,
          Math.round(state.politicalCapital + (out.politicalDelta ?? 0))
        );
        const feudalResistance = round1(
          clamp(state.feudalResistance + (out.resistanceDelta ?? 0), 0, 100)
        );
        const militaryPower = Math.max(
          0,
          Math.round(state.borderThreat.militaryPower + (out.militaryDelta ?? 0))
        );
        const ideology = out.ideologyDelta
          ? shiftIdeology(state.ideology, out.ideologyDelta)
          : state.ideology;

        let updatedChars = state.characters.map((c) => ({
          ...c,
          closeness:
            out.allClosenessDelta && c.relation !== 'head'
              ? adjustCloseness(c.closeness, out.allClosenessDelta)
              : c.closeness,
        }));

        if (out.randomCharacterStatBoost) {
          const { stat, amount, filterGender } = out.randomCharacterStatBoost;
          const pool = updatedChars.filter(
            (c) => !c.isMinor && (!filterGender || c.gender === filterGender)
          );
          if (pool.length > 0) {
            if (filterGender === 'female') {
              updatedChars = updatedChars.map((c) =>
                c.gender === 'female' && !c.isMinor
                  ? { ...c, stats: { ...c.stats, [stat]: clamp(c.stats[stat] + amount, 1, 100) } }
                  : c
              );
            } else {
              const target = pool[Math.floor(Math.random() * pool.length)];
              updatedChars = updatedChars.map((c) =>
                c.id === target.id
                  ? { ...c, stats: { ...c.stats, [stat]: clamp(c.stats[stat] + amount, 1, 100) } }
                  : c
              );
            }
          }
        }

        set({
          familySilver,
          sciencePoints,
          politicalCapital,
          feudalResistance,
          ideology,
          borderThreat: { ...state.borderThreat, militaryPower },
          characters: updatedChars,
          activeEvent: null,
          chronicle: [
            makeChronicle(
              state.year,
              state.quarter,
              evt.category,
              `事件抉择：${evt.title}`,
              `【${choice.label}】${out.chronicleResult}`,
              'gold'
            ),
            ...state.chronicle,
          ].slice(0, 100),
        });
      },

      dismissInvasionReport: () => set({ lastInvasionReport: null }),
      dismissExamReport: () => set({ lastExamReport: null }),
      dismissEraVictory: () => set({ eraVictoryDismissed: true }),

      startNewGame: (difficulty) => {
        const base = createInitialGameState(difficulty);
        const ov = getCustomDataOverrides();
        if (ov) {
          set({
            ...base,
            characters: ov.characters?.length
              ? ov.characters.map((c) => ({ ...c, stats: { ...c.stats }, traits: [...c.traits] }))
              : base.characters,
            techNodes: ov.techNodes?.length
              ? ov.techNodes.map((t) => ({
                  ...t,
                  prerequisites: [...t.prerequisites],
                  effects: { ...t.effects },
                }))
              : base.techNodes,
            govPosts: ov.govPosts?.length
              ? ov.govPosts.map((p) => ({
                  ...p,
                  feudalIncumbent: {
                    ...p.feudalIncumbent,
                    stats: { ...p.feudalIncumbent.stats },
                    traits: [...p.feudalIncumbent.traits],
                  },
                }))
              : base.govPosts,
            enterprises: ov.enterprises?.length
              ? ov.enterprises.map((e) => ({ ...e }))
              : base.enterprises,
          });
          return;
        }
        set({ ...base });
      },

      applyCustomOverridesToCurrent: (overrides) => {
        set((state) => ({
          characters: overrides.characters?.length ? overrides.characters : state.characters,
          techNodes: overrides.techNodes?.length ? overrides.techNodes : state.techNodes,
          govPosts: overrides.govPosts?.length ? overrides.govPosts : state.govPosts,
          enterprises: overrides.enterprises?.length ? overrides.enterprises : state.enterprises,
        }));
      },

      loadFromState: (incoming) => {
        if (!incoming || typeof incoming.year !== 'number' || !Array.isArray(incoming.characters)) {
          return { ok: false, message: '存档结构无效或已损坏。' };
        }
        const fallback = createInitialGameState(incoming.difficulty ?? 'standard');
        set({
          ...fallback,
          ...incoming,
          recruitBoard:
            Array.isArray(incoming.recruitBoard) && incoming.recruitBoard.length > 0
              ? incoming.recruitBoard
              : fallback.recruitBoard,
          schemaVersion: SAVE_SCHEMA_VERSION,
        });
        return { ok: true, message: `成功读取 ${incoming.year} 年 Q${incoming.quarter} 存档！` };
      },

      importSaveJson: (rawJson) => {
        try {
          const parsed = JSON.parse(rawJson);
          const candidate: GameState = parsed?.state ?? parsed;
          return get().loadFromState(candidate);
        } catch {
          return { ok: false, message: 'JSON 格式解析失败，请检查存档文件。' };
        }
      },

      exportSaveJson: () => {
        const pure = extractPureGameState(get());
        return JSON.stringify(
          {
            app: 'new-era-family-reform',
            exportedAt: new Date().toISOString(),
            schemaVersion: SAVE_SCHEMA_VERSION,
            state: pure,
          },
          null,
          2
        );
      },
    }),
    {
      name: 'new-era-family-reform-save-v3',
    }
  )
);
