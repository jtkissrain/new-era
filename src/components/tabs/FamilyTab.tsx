import React, { useState } from 'react';
import {
  Users,
  Lock,
  GraduationCap,
  Award,
  Heart,
  Sparkles,
  UserPlus,
  BookOpen,
  Briefcase,
  Wrench,
  Landmark,
  ShieldCheck,
  UserX,
  Gem,
  Baby,
  Feather,
  Scale,
  RefreshCw,
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import {
  calculateCharacterExpense,
  calculateQuarterlyProjection,
  getCharacterExamEligibility,
  getClosenessTier,
  getConcubineAuraDescription,
  getExamPassChance,
  isBillPassed,
  isHighEqualityReformUnlocked,
} from '../../engine/simulation';
import { DIFFICULTY_CONFIG } from '../../data/initialData';
import { Character, CharacterRole, MaritalRole, StatKey } from '../../types/game';

interface FamilyTabProps {
  onNotify: (msg: string, ok?: boolean) => void;
}

const ROLE_LABELS: Record<CharacterRole, { text: string; color: string }> = {
  idle: { text: '闲置待命', color: 'text-parchment-400 bg-obsidian-800 border-obsidian-600' },
  student: { text: '学院在读', color: 'text-teal-300 bg-teal-950/60 border-teal-500/40' },
  merchant: { text: '商行掌柜', color: 'text-amber-300 bg-amber-950/60 border-amber-500/40' },
  engineer: { text: '工坊总工', color: 'text-sky-300 bg-sky-950/60 border-sky-500/40' },
  official: { text: '朝廷命官', color: 'text-purple-300 bg-purple-950/60 border-purple-500/40' },
};

const MARITAL_BADGES: Record<MaritalRole, { text: string; cls: string }> = {
  wife: { text: '正妻', cls: 'bg-rose-500/20 border-rose-400/50 text-rose-200' },
  concubine: { text: '妾室', cls: 'bg-amber-500/20 border-amber-400/45 text-amber-200' },
  equal_wife: { text: '平妻', cls: 'bg-gradient-to-r from-rose-500/30 to-gold-500/30 border-gold-300/70 text-gold-100' },
  independent: { text: '平权独立', cls: 'bg-fuchsia-500/25 border-fuchsia-400/60 text-pink-200' },
  married: { text: '已婚·齐家', cls: 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200' },
};

const STAT_META: { key: StatKey; label: string; color: string; bar: string }[] = [
  { key: 'politics', label: '政治手腕', color: 'text-purple-300', bar: 'from-purple-600 to-fuchsia-400' },
  { key: 'economy', label: '经济商业', color: 'text-amber-300', bar: 'from-amber-600 to-yellow-400' },
  { key: 'engineering', label: '科研工程', color: 'text-teal-300', bar: 'from-teal-600 to-emerald-400' },
  { key: 'integrity', label: '廉洁操守', color: 'text-sky-300', bar: 'from-sky-600 to-cyan-300' },
];

const StatRadarChart: React.FC<{ stats: Character['stats'] }> = ({ stats }) => {
  const cx = 74;
  const cy = 74;
  const maxR = 46;

  const pTop = [cx, cy - (stats.politics / 100) * maxR];
  const pRight = [cx + (stats.economy / 100) * maxR, cy];
  const pBottom = [cx, cy + (stats.engineering / 100) * maxR];
  const pLeft = [cx - (stats.integrity / 100) * maxR, cy];
  const polygonPoints = [pTop, pRight, pBottom, pLeft].map((p) => p.join(',')).join(' ');

  return (
    <svg viewBox="0 0 148 148" className="w-32 h-32 shrink-0">
      {[0.33, 0.66, 1].map((scale) => {
        const r = maxR * scale;
        const pts = `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
        return (
          <polygon
            key={scale}
            points={pts}
            fill="none"
            stroke="rgba(207, 164, 76, 0.22)"
            strokeWidth="1"
          />
        );
      })}
      <line x1={cx} y1={cy - maxR} x2={cx} y2={cy + maxR} stroke="rgba(207, 164, 76, 0.2)" />
      <line x1={cx - maxR} y1={cy} x2={cx + maxR} y2={cy} stroke="rgba(207, 164, 76, 0.2)" />
      <polygon
        points={polygonPoints}
        fill="rgba(207, 164, 76, 0.28)"
        stroke="#dfc072"
        strokeWidth="2"
      />
      {[pTop, pRight, pBottom, pLeft].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.8" fill="#f7efd8" stroke="#b88933" strokeWidth="1.2" />
      ))}
      <text x={cx} y="15" textAnchor="middle" fill="#d8b4fe" fontSize="10">
        政 {stats.politics}
      </text>
      <text x="144" y={cy + 3} textAnchor="end" fill="#fcd34d" fontSize="10">
        经
      </text>
      <text x={cx} y="140" textAnchor="middle" fill="#5eead4" fontSize="10">
        工 {stats.engineering}
      </text>
      <text x="4" y={cy + 3} textAnchor="start" fill="#7dd3fc" fontSize="10">
        廉
      </text>
    </svg>
  );
};

export const FamilyTab: React.FC<FamilyTabProps> = ({ onNotify }) => {
  const state = useGameStore();
  const proj = calculateQuarterlyProjection(state);
  const diffCfg = DIFFICULTY_CONFIG[state.difficulty ?? 'standard'];

  const [selectedId, setSelectedId] = useState<string>(state.characters[0]?.id ?? 'char_head');
  const [filter, setFilter] = useState<'all' | 'family' | 'disciple' | 'spouse'>('all');
  const [confirmExpelId, setConfirmExpelId] = useState<string | null>(null);
  const [showRecruitDrawer, setShowRecruitDrawer] = useState(false);
  const [showMatchmake, setShowMatchmake] = useState(false);
  const [matchMaleId, setMatchMaleId] = useState('');
  const [matchFemaleId, setMatchFemaleId] = useState('');

  const headChar = state.characters.find((c) => c.relation === 'head');
  const selectedChar =
    state.characters.find((c) => c.id === selectedId) ?? state.characters[0];

  const womenEduPassed = isBillPassed(state.reformBills, 'bill_women_1');
  const womenBizPassed = isBillPassed(state.reformBills, 'bill_women_2');
  const womenExamPassed = isBillPassed(state.reformBills, 'bill_women_3');
  const highEqualityUnlocked = isHighEqualityReformUnlocked(state);

  const currentStudents = state.characters.filter((c) => c.role === 'student').length;
  const headHasWife = Boolean(
    headChar && state.characters.some((c) => c.spouseId === headChar.id && c.maritalRole === 'wife')
  );

  const filteredChars = state.characters.filter((c) => {
    if (filter === 'family') return c.relation !== 'disciple';
    if (filter === 'disciple') return c.relation === 'disciple';
    if (filter === 'spouse')
      return Boolean(
        headChar &&
          c.spouseId === headChar.id &&
          (c.maritalRole === 'wife' ||
            c.maritalRole === 'concubine' ||
            c.maritalRole === 'equal_wife')
      );
    return true;
  });

  const disciples = state.characters.filter((c) => c.relation === 'disciple');

  const singleAdultMales = state.characters.filter(
    (c) => c.relation !== 'head' && c.gender === 'male' && !c.isMinor && c.age >= 16 && !c.spouseId
  );
  const singleAdultFemales = state.characters.filter(
    (c) =>
      c.relation !== 'head' &&
      c.gender === 'female' &&
      !c.isMinor &&
      c.age >= 16 &&
      !c.spouseId &&
      c.maritalRole !== 'independent'
  );

  const getSpouseName = (char: Character) => {
    if (!char.spouseId) return null;
    return state.characters.find((c) => c.id === char.spouseId)?.name ?? null;
  };

  const renderTreeNodeCard = (c: Character) => {
    const active = c.id === selectedChar?.id;
    const mBadge = c.maritalRole ? MARITAL_BADGES[c.maritalRole] : null;
    return (
      <button
        key={c.id}
        onClick={() => {
          setSelectedId(c.id);
          setConfirmExpelId(null);
        }}
        className={`relative px-2 py-1.5 rounded-lg border text-left transition-all min-w-[104px] ${
          active
            ? 'bg-gold-500/20 border-gold-300 shadow-gold-sm'
            : 'bg-obsidian-900/90 border-gold-500/20 hover:border-gold-400/50'
        }`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="font-serif text-xs font-bold text-gold-100 truncate">{c.name}</span>
          <span
            className={`text-[9px] px-1 rounded ${
              c.gender === 'female'
                ? 'bg-pink-500/20 text-pink-300'
                : 'bg-sky-500/20 text-sky-300'
            }`}
          >
            {c.age}岁
          </span>
        </div>
        <div className="flex items-center justify-between gap-1 mt-0.5 text-[10px] text-parchment-400">
          <span className="truncate max-w-[74px]">{mBadge ? mBadge.text : c.title ?? c.personality}</span>
          {c.isMinor ? (
            <Baby className="w-3 h-3 text-amber-300 shrink-0" />
          ) : !c.isUnlocked ? (
            <Lock className="w-3 h-3 text-rose-400 shrink-0" />
          ) : c.examPassed ? (
            <Award className="w-3 h-3 text-gold-300 shrink-0" />
          ) : null}
        </div>
      </button>
    );
  };

  const renderRecursiveBranch = (node: Character, depth = 0): React.ReactNode => {
    const children = state.characters.filter(
      (c) => c.parentId === node.id && c.relation !== 'disciple'
    );
    return (
      <div key={node.id} className="flex flex-col items-center">
        {renderTreeNodeCard(node)}
        {children.length > 0 && depth < 4 && (
          <>
            <div className="w-px h-2.5 bg-gold-500/40" />
            <div className="flex flex-wrap justify-center gap-2 pt-1 border-t border-gold-500/25">
              {children.map((child) => renderRecursiveBranch(child, depth + 1))}
            </div>
          </>
        )}
      </div>
    );
  };

  const examElig = selectedChar
    ? getCharacterExamEligibility(selectedChar, state.reformBills)
    : { eligible: false };
  const examChance = selectedChar ? Math.round(getExamPassChance(selectedChar, state) * 100) : 0;
  const selectedExpense = selectedChar
    ? calculateCharacterExpense(
        selectedChar,
        diffCfg.expenseMult,
        proj.marriageBonuses.wifeExpenseDiscountPct
      )
    : { base: 0, work: 0, study: 0 };
  const closenessTier = selectedChar ? getClosenessTier(selectedChar.closeness) : null;

  const isHeadSpouse = Boolean(
    selectedChar &&
      headChar &&
      selectedChar.spouseId === headChar.id &&
      (selectedChar.maritalRole === 'wife' ||
        selectedChar.maritalRole === 'concubine' ||
        selectedChar.maritalRole === 'equal_wife')
  );

  return (
    <div className="flex flex-col gap-3 h-full">
      {/* 顶部：杭州贾氏动态血缘族谱 + 钱塘招贤榜 + 赐婚撮合 */}
      <div className="imperial-card rounded-xl p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div>
            <h3 className="font-serif text-sm font-bold text-gold-200 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-gold-400" />
              杭州贾氏血缘族谱与钱塘招贤榜
            </h3>
            <p className="text-[11px] text-parchment-400 mt-0.5">
              每季刷新 3 名寒门俊杰供挑选（学校等级越高品质越好）；婚配与赐婚均带来丰厚开支减免与效率加成！
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setShowMatchmake((v) => !v);
                setShowRecruitDrawer(false);
              }}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border bg-rose-950/50 hover:bg-rose-900/60 border-rose-400/40 text-rose-200 transition-all"
            >
              <Heart className="w-3.5 h-3.5" />
              <span>赐婚撮合 (-280两 · 效率+10%)</span>
            </button>

            <button
              onClick={() => {
                setShowRecruitDrawer((v) => !v);
                setShowMatchmake(false);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border bg-teal-900/60 hover:bg-teal-800/70 border-teal-400/55 text-teal-100 transition-all"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>
                {showRecruitDrawer
                  ? '收起招贤榜'
                  : `钱塘招贤榜 (${state.recruitBoard.length}名候选)`}
              </span>
            </button>
          </div>
        </div>

        {/* 钱塘招贤榜：每季度 3 选招人抽屉 */}
        {showRecruitDrawer && (
          <div className="mb-3 p-3 rounded-xl bg-obsidian-950/90 border border-teal-500/40 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-serif font-bold text-teal-200 flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-teal-400" />
                本季度钱塘招贤榜（可单选或全数延揽，下季度自动换新）
              </div>
              <button
                disabled={state.recruitRefreshedThisQuarter}
                onClick={() => {
                  const res = state.refreshRecruitBoard();
                  onNotify(res.message, res.ok);
                }}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] border ${
                  state.recruitRefreshedThisQuarter
                    ? 'bg-obsidian-900 border-obsidian-700 text-parchment-400 cursor-not-allowed'
                    : 'bg-obsidian-800 hover:bg-teal-900/60 border-teal-500/40 text-teal-200'
                }`}
              >
                <RefreshCw className="w-3 h-3" />
                <span>{state.recruitRefreshedThisQuarter ? '本季已刷新' : '重张榜单 (-120两)'}</span>
              </button>
            </div>

            {state.recruitBoard.length === 0 ? (
              <div className="text-center py-4 text-xs text-parchment-400">
                本榜贤才已悉数收入门墙！可点击右上角“重张榜单”或等待下季度自动来投。
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {state.recruitBoard.map((cand) => (
                  <div
                    key={cand.id}
                    className="p-2.5 rounded-xl bg-obsidian-900/95 border border-gold-500/25 flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1.5">
                          <span className="font-serif text-sm font-bold text-gold-100">
                            {cand.name}
                          </span>
                          <span
                            className={`text-[10px] px-1 rounded ${
                              cand.gender === 'female'
                                ? 'bg-pink-500/20 text-pink-300'
                                : 'bg-sky-500/20 text-sky-300'
                            }`}
                          >
                            {cand.gender === 'female' ? '女' : '男'} · {cand.age}岁
                          </span>
                        </div>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-950/60 border border-purple-400/35 text-purple-200">
                          {cand.personality}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1 text-[11px] font-mono mt-1.5 bg-obsidian-950/70 rounded p-1.5 text-center">
                        <span className="text-purple-300">政{cand.stats.politics}</span>
                        <span className="text-amber-300">经{cand.stats.economy}</span>
                        <span className="text-teal-300">工{cand.stats.engineering}</span>
                        <span className="text-sky-300">廉{cand.stats.integrity}</span>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {cand.traits.map((tr) => (
                          <span
                            key={tr}
                            className="text-[10px] px-1.5 py-0.5 rounded bg-gold-900/30 border border-gold-500/30 text-gold-200"
                          >
                            {tr}
                          </span>
                        ))}
                      </div>
                      <p className="text-[10px] text-parchment-300 mt-1.5 leading-snug">
                        {cand.bio}
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        const res = state.hireRecruitCandidate(cand.id);
                        onNotify(res.message, res.ok);
                      }}
                      className="w-full py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white border border-teal-300/50"
                    >
                      延揽入贾府 (-{cand.hireCost}两)
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 赐婚撮合面板 */}
        {showMatchmake && (
          <div className="mb-3 p-3 rounded-xl bg-rose-950/25 border border-rose-500/35 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-serif font-bold text-rose-200 flex items-center gap-1">
                <Gem className="w-3.5 h-3.5 text-rose-400" />
                家主赐婚撮合（非家主族人/门生 · 一夫一妻）
              </span>
              <span className="text-[11px] text-emerald-300">
                收益：夫妻相长各 +4 互补属性 · 亲疏 +20 · 声望 +4 · 常驻效率 +10% & 廉洁 +5 & 基础费 -25%！
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={matchMaleId}
                onChange={(e) => setMatchMaleId(e.target.value)}
                className="bg-obsidian-950 border border-rose-400/35 rounded-lg px-2 py-1 text-xs text-gold-100"
              >
                <option value="">-- 选择适龄未婚男子 --</option>
                {singleAdultMales.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.age}岁 · {m.personality})
                  </option>
                ))}
              </select>
              <span className="text-rose-300">×</span>
              <select
                value={matchFemaleId}
                onChange={(e) => setMatchFemaleId(e.target.value)}
                className="bg-obsidian-950 border border-rose-400/35 rounded-lg px-2 py-1 text-xs text-gold-100"
              >
                <option value="">-- 选择适龄未婚女子 --</option>
                {singleAdultFemales.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.age}岁 · {f.personality})
                  </option>
                ))}
              </select>
              <button
                onClick={() => {
                  if (!matchMaleId || !matchFemaleId) {
                    onNotify('请先选择男女双方人选。', false);
                    return;
                  }
                  const res = state.matchmakeCharacters(matchMaleId, matchFemaleId);
                  onNotify(res.message, res.ok);
                  if (res.ok) {
                    setMatchMaleId('');
                    setMatchFemaleId('');
                    setShowMatchmake(false);
                  }
                }}
                className="px-3.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold"
              >
                赐婚成亲 (-280两)
              </button>
            </div>
          </div>
        )}

        {/* 动态血缘树 + 门生区 */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-start">
          <div className="xl:col-span-7 bg-obsidian-950/60 rounded-lg p-3 border border-gold-500/15 overflow-x-auto">
            <div className="text-[10px] uppercase tracking-wider text-gold-400/80 mb-2 font-medium">
              贾氏动态血缘族谱（自动绵延子嗣）
            </div>
            <div className="flex justify-center min-w-[360px]">
              {headChar && renderRecursiveBranch(headChar)}
            </div>
          </div>

          <div className="xl:col-span-5 bg-obsidian-950/60 rounded-lg p-3 border border-teal-500/20 h-full">
            <div className="text-[10px] uppercase tracking-wider text-teal-400/90 mb-2 font-medium">
              投靠门生 ({disciples.length}人 · 女性门生可供家主娶妻纳妾)
            </div>
            <div className="flex flex-wrap gap-1.5">{disciples.map(renderTreeNodeCard)}</div>
          </div>
        </div>
      </div>

      {/* 下部左右分栏：名册 + 角色档案培养面板 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 flex-1 min-h-0">
        {/* 左侧名册 */}
        <div className="xl:col-span-5 imperial-card rounded-xl p-3 flex flex-col min-h-[380px]">
          <div className="flex items-center gap-1 mb-2.5 flex-wrap">
            {[
              { id: 'all', label: `全部(${state.characters.length})` },
              { id: 'family', label: '贾氏族人' },
              { id: 'disciple', label: '投靠门生' },
              { id: 'spouse', label: '家主妻妾' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id as typeof filter)}
                className={`px-2.5 py-1 rounded-md text-[11px] transition-colors ${
                  filter === tab.id
                    ? 'bg-gold-500/25 text-gold-200 border border-gold-400/40'
                    : 'bg-obsidian-900/80 text-parchment-400 hover:text-parchment-200 border border-obsidian-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="space-y-1.5 overflow-y-auto pr-1 flex-1">
            {filteredChars.map((c) => {
              const roleBadge = ROLE_LABELS[c.role];
              const mBadge = c.maritalRole ? MARITAL_BADGES[c.maritalRole] : null;
              const isSelected = c.id === selectedChar?.id;
              const cTier = getClosenessTier(c.closeness);
              return (
                <button
                  key={c.id}
                  onClick={() => {
                    setSelectedId(c.id);
                    setConfirmExpelId(null);
                  }}
                  className={`w-full text-left p-2.5 rounded-lg border transition-all ${
                    isSelected
                      ? 'bg-gold-500/15 border-gold-400/60 shadow-gold-sm'
                      : 'bg-obsidian-900/80 border-obsidian-700 hover:border-gold-500/35'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-serif text-sm font-bold text-gold-100">{c.name}</span>
                      <span className="text-[10px] text-parchment-400">{c.age}岁</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-obsidian-800 border border-obsidian-600 text-parchment-200">
                        {c.personality}
                      </span>
                      {mBadge && (
                        <span className={`text-[10px] px-1.5 py-0.5 rounded border ${mBadge.cls}`}>
                          {mBadge.text}
                        </span>
                      )}
                      {c.examPassed && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-gold-500/20 text-gold-200 border border-gold-400/40">
                          {c.examRank}
                        </span>
                      )}
                    </div>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border shrink-0 ${roleBadge.color}`}>
                      {c.isMinor ? '幼年' : roleBadge.text}
                    </span>
                  </div>

                  {c.isMinor ? (
                    <div className="mt-1 text-[11px] text-amber-300/90 flex items-center gap-1">
                      <Baby className="w-3 h-3" />
                      <span>幼年成长中（16岁成年解锁）</span>
                    </div>
                  ) : !c.isUnlocked ? (
                    <div className="mt-1 flex items-center gap-1 text-[11px] text-rose-300/90">
                      <Lock className="w-3 h-3 shrink-0" />
                      <span>需通过《废除缠足与兴办女学》解锁</span>
                    </div>
                  ) : (
                    <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono">
                      <div className="flex items-center gap-2">
                        <span className="text-purple-300">政{c.stats.politics}</span>
                        <span className="text-amber-300">经{c.stats.economy}</span>
                        <span className="text-teal-300">工{c.stats.engineering}</span>
                        <span className="text-sky-300">廉{c.stats.integrity}</span>
                      </div>
                      <span className={`text-[10px] ${cTier.color}`}>
                        亲疏 {c.closeness}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 右侧：完整角色档案 + 培养 + 婚配/妻妾互动 + 轻量化开除 */}
        {selectedChar && (
          <div className="xl:col-span-7 imperial-card rounded-xl p-4 flex flex-col gap-3 overflow-y-auto">
            <div className="flex flex-col sm:flex-row gap-3.5 border-b border-gold-500/20 pb-3">
              {/* 2:3 竖版立绘框 */}
              <div className="w-24 sm:w-28 aspect-[2/3] shrink-0 rounded-xl overflow-hidden border border-gold-400/45 bg-gradient-to-b from-obsidian-800 via-obsidian-900 to-obsidian-950 flex flex-col items-center justify-center relative shadow-inner">
                {selectedChar.portraitUrl ? (
                  <img
                    src={selectedChar.portraitUrl}
                    alt={selectedChar.name}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-full bg-gold-500/15 border border-gold-400/40 flex items-center justify-center font-serif text-xl font-bold text-gold-200">
                      {selectedChar.name[0]}
                    </div>
                    <span className="text-[10px] text-parchment-400 mt-2 font-mono">2:3 立绘位</span>
                  </>
                )}
                <span
                  className={`absolute bottom-1.5 px-1.5 py-0.5 rounded text-[9px] font-medium ${
                    selectedChar.gender === 'female'
                      ? 'bg-pink-950/90 text-pink-200 border border-pink-500/40'
                      : 'bg-sky-950/90 text-sky-200 border border-sky-500/40'
                  }`}
                >
                  {selectedChar.gender === 'female' ? '女' : '男'} · {selectedChar.age}岁
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h3 className="font-serif text-lg font-bold text-gold-100">
                      {selectedChar.name}
                    </h3>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-obsidian-800 border border-gold-500/30 text-gold-300">
                      {selectedChar.title ?? selectedChar.relation}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded bg-purple-950/60 border border-purple-400/40 text-purple-200">
                      性格：{selectedChar.personality}
                    </span>
                    {selectedChar.maritalRole && (
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded border font-medium ${
                          MARITAL_BADGES[selectedChar.maritalRole].cls
                        }`}
                      >
                        {MARITAL_BADGES[selectedChar.maritalRole].text}
                        {getSpouseName(selectedChar) ? ` · ${getSpouseName(selectedChar)}` : ''}
                      </span>
                    )}
                    {selectedChar.examPassed && (
                      <span className="text-[11px] px-2 py-0.5 rounded bg-gold-500/25 border border-gold-300/55 text-gold-100 font-bold flex items-center gap-1">
                        <Award className="w-3 h-3" />
                        {selectedChar.examRank}
                      </span>
                    )}
                  </div>

                  {/* 轻量化开除家籍 / 遣散门生 */}
                  {selectedChar.relation !== 'head' && !selectedChar.isMinor && (
                    <div>
                      {confirmExpelId === selectedChar.id ? (
                        <div className="flex items-center gap-1 bg-rose-950/80 border border-rose-500/60 rounded-lg px-2 py-1 text-[11px]">
                          <span className="text-rose-200">确认除名？</span>
                          <button
                            onClick={() => {
                              const res = state.expelCharacter(selectedChar.id);
                              onNotify(res.message, res.ok);
                              setConfirmExpelId(null);
                              if (res.ok) setSelectedId('char_head');
                            }}
                            className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-bold"
                          >
                            确定
                          </button>
                          <button
                            onClick={() => setConfirmExpelId(null)}
                            className="px-1.5 py-0.5 rounded bg-obsidian-700 text-parchment-200"
                          >
                            取消
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmExpelId(selectedChar.id)}
                          title="庸才/低廉洁零惩罚反加声望，普通门生仅赐50两路费，无仇敌报复"
                          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-obsidian-800 hover:bg-rose-950/60 border border-obsidian-600 hover:border-rose-500/40 text-parchment-300 hover:text-rose-200 text-[11px]"
                        >
                          <UserX className="w-3.5 h-3.5" />
                          <span>
                            {selectedChar.relation === 'disciple' ? '遣散逐出' : '开除家籍'}
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* 静态人物经历 */}
                <div className="mt-2 p-2.5 rounded-lg bg-obsidian-950/70 border border-gold-500/15">
                  <div className="text-[10px] text-gold-400/90 font-medium mb-0.5 flex items-center gap-1">
                    <Feather className="w-3 h-3" />
                    人物经历档案
                  </div>
                  <p className="text-xs text-parchment-200 leading-relaxed">{selectedChar.bio}</p>
                </div>

                {/* 亲疏阶梯（可突破 100）+ 开支 + 婚姻光环 */}
                <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
                  <div className="flex items-center gap-1 flex-wrap">
                    {selectedChar.traits.map((trait) => (
                      <span
                        key={trait}
                        className={`text-[10px] px-2 py-0.5 rounded-full border ${
                          trait.includes('腐化')
                            ? 'bg-rose-950/60 border-rose-500/40 text-rose-300'
                            : trait.includes('女权')
                              ? 'bg-fuchsia-950/60 border-fuchsia-500/40 text-pink-200'
                              : 'bg-gold-900/30 border-gold-500/35 text-gold-200'
                        }`}
                      >
                        {trait}
                      </span>
                    ))}
                  </div>
                  <div className="text-[11px] font-mono text-parchment-300 flex items-center gap-3 flex-wrap">
                    {closenessTier && (
                      <span className={closenessTier.color}>
                        亲疏 <strong>{selectedChar.closeness}</strong> ({closenessTier.label})
                      </span>
                    )}
                    {selectedChar.relation !== 'head' && (
                      <span className="text-orange-300">
                        开支 -{selectedExpense.base + selectedExpense.work + selectedExpense.study}两/季
                      </span>
                    )}
                    {(selectedChar.officialTermsServed ?? 0) > 0 && (
                      <span className="text-purple-300">
                        资历 {selectedChar.officialTermsServed}季
                      </span>
                    )}
                  </div>
                </div>

                {/* 婚姻常驻收益徽章 */}
                {selectedChar.maritalRole === 'wife' && (
                  <div className="mt-1.5 text-[11px] text-rose-200 bg-rose-950/30 border border-rose-500/30 rounded px-2 py-1">
                    正妻光环【执掌中馈】：全族基础生活开支 -18%，每季声望 +{Math.max(2, Math.round(selectedChar.stats.politics / 22))}
                  </div>
                )}
                {(selectedChar.maritalRole === 'concubine' ||
                  selectedChar.maritalRole === 'equal_wife') && (
                  <div className="mt-1.5 text-[11px] text-gold-200 bg-gold-500/10 border border-gold-400/35 rounded px-2 py-1">
                    {selectedChar.maritalRole === 'equal_wife' ? '平妻双倍光环' : '红袖光环'}：
                    {getConcubineAuraDescription(selectedChar)}
                  </div>
                )}
                {selectedChar.maritalRole === 'married' && selectedChar.relation !== 'head' && (
                  <div className="mt-1.5 text-[11px] text-emerald-300 bg-emerald-950/30 border border-emerald-500/30 rounded px-2 py-1">
                    赐婚光环【齐家有方】：主理人/官员效率 +10% · 实际廉洁 +5 · 夫妻合住基础开支 -25%
                  </div>
                )}
              </div>
            </div>

            {/* 女性解放阶段提示 */}
            {selectedChar.gender === 'female' &&
              !selectedChar.isMinor &&
              (!womenEduPassed || !womenBizPassed || !womenExamPassed) && (
                <div className="rounded-lg p-2 bg-fuchsia-950/35 border border-fuchsia-500/35 text-[11px] text-pink-200 flex items-start gap-2">
                  <Lock className="w-3.5 h-3.5 text-fuchsia-400 shrink-0 mt-0.5" />
                  <span>
                    {!womenEduPassed
                      ? '需通过《废除缠足与兴办女学》方可特训、入学与执掌工坊；通过《开女科》方可参考进士与入阁！'
                      : !womenBizPassed
                        ? '已解锁教育与工坊！通过《女子财产继承与独立经商权》可出任商铺票号大掌柜。'
                        : '再通过《开女科》即可报名年度春闱角逐女进士与大明女状元！'}
                  </span>
                </div>
              )}

            {/* 主角贾韬：对未婚女性门生开放娶妻/纳妾 */}
            {headChar &&
              selectedChar.relation === 'disciple' &&
              selectedChar.gender === 'female' &&
              !selectedChar.isMinor &&
              !selectedChar.spouseId &&
              selectedChar.maritalRole !== 'independent' && (
                <div className="rounded-xl p-2.5 bg-rose-950/25 border border-rose-500/35 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-rose-200">
                    <div className="flex items-center gap-1.5 font-bold">
                      <Gem className="w-3.5 h-3.5 text-rose-400" />
                      家主贾韬婚配（附带强力常驻光环）
                    </div>
                    <div className="text-[10px] text-parchment-300 mt-0.5">
                      正妻返贺礼+200两且降全族开支18%；纳妾激活【{getConcubineAuraDescription({ ...selectedChar, maritalRole: 'concubine' })}】
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      disabled={headHasWife}
                      onClick={() => {
                        const res = state.marryDisciple(selectedChar.id, 'wife');
                        onNotify(res.message, res.ok);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
                        headHasWife
                          ? 'bg-obsidian-900 border-obsidian-700 text-parchment-400 cursor-not-allowed'
                          : 'bg-rose-600/80 hover:bg-rose-500 text-white border-rose-300/60'
                      }`}
                    >
                      {headHasWife ? '已有正妻' : '迎娶正妻 (-500两)'}
                    </button>
                    <button
                      onClick={() => {
                        const res = state.marryDisciple(selectedChar.id, 'concubine');
                        onNotify(res.message, res.ok);
                      }}
                      className="px-2.5 py-1 rounded-lg text-xs font-bold border bg-amber-700/60 hover:bg-amber-600/80 text-amber-100 border-amber-400/50"
                    >
                      纳为妾室 (-300两 · 平等-3.5%)
                    </button>
                  </div>
                </div>
              )}

            {/* 妻妾专属互动 + 高阶女权自主独立抉择 */}
            {isHeadSpouse && (
              <div className="rounded-xl p-3 bg-gradient-to-r from-rose-950/35 via-obsidian-900 to-fuchsia-950/35 border border-rose-400/40 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-serif font-bold text-rose-200 flex items-center gap-1.5">
                    <Heart className="w-3.5 h-3.5 text-rose-400" />
                    妻妾互动（亲疏可突破 100 解锁更高羁绊与孕育加成）
                  </span>
                  {selectedChar.interactedThisQuarter && (
                    <span className="text-[11px] text-emerald-400">本季已互动</span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'westlake' as const, label: '西湖泛舟 (-120两)' },
                    { id: 'study' as const, label: '灯下共议新学 (+科研/属性)' },
                    { id: 'gift' as const, label: '赠西洋珍礼 (-220两)' },
                  ].map((act) => (
                    <button
                      key={act.id}
                      disabled={Boolean(selectedChar.interactedThisQuarter)}
                      onClick={() => {
                        const res = state.interactWithSpouse(selectedChar.id, act.id);
                        onNotify(res.message, res.ok);
                      }}
                      className={`py-1.5 px-2 rounded-lg text-[11px] font-medium border transition-all ${
                        selectedChar.interactedThisQuarter
                          ? 'bg-obsidian-900/40 border-obsidian-700 text-parchment-400/60 cursor-not-allowed'
                          : 'bg-rose-900/35 hover:bg-rose-800/55 border-rose-400/40 text-rose-100'
                      }`}
                    >
                      {act.label}
                    </button>
                  ))}
                </div>

                {selectedChar.maritalRole === 'concubine' && (
                  <div className="pt-2 border-t border-rose-500/20 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] text-pink-200">
                      <Scale className="w-3.5 h-3.5 inline mr-1 text-fuchsia-400" />
                      高阶女权抉择：依性格【{selectedChar.personality}】与亲疏（{selectedChar.closeness}）自主选择是否独立；不独立则加封<strong>【平妻】</strong>且光环翻倍！
                    </div>
                    <button
                      disabled={!highEqualityUnlocked}
                      onClick={() => {
                        const res = state.askConcubineIndependence(selectedChar.id);
                        onNotify(res.message, res.ok);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border shrink-0 transition-all ${
                        highEqualityUnlocked
                          ? 'bg-gradient-to-r from-fuchsia-600 to-pink-500 hover:from-fuchsia-500 hover:to-pink-400 text-white border-pink-300/60'
                          : 'bg-obsidian-900 border-obsidian-700 text-parchment-400 cursor-not-allowed'
                      }`}
                    >
                      {highEqualityUnlocked ? '询问平权独立意愿' : '需先达成《男女平等》高阶改革'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 雷达图 + 四维进度条 */}
            <div className="flex flex-col sm:flex-row items-center gap-4 bg-obsidian-950/55 rounded-xl p-3 border border-gold-500/15">
              <StatRadarChart stats={selectedChar.stats} />
              <div className="flex-1 w-full space-y-2">
                {STAT_META.map((m) => {
                  const val = selectedChar.stats[m.key];
                  return (
                    <div key={m.key}>
                      <div className="flex items-center justify-between text-xs mb-0.5">
                        <span className={m.color}>{m.label}</span>
                        <span className="font-mono font-bold text-parchment-100">{val} / 100</span>
                      </div>
                      <div className="w-full h-1.5 bg-obsidian-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full bg-gradient-to-r ${m.bar}`}
                          style={{ width: `${val}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 培养、入学与年度春闱 */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-parchment-300">
                <span className="font-medium text-gold-200 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-gold-400" />
                  名师定向特训（每季 1 次 · -260两 · 属性 +5~7）
                </span>
                <span className="text-[11px] font-mono text-teal-300">
                  学院席位：{currentStudents}/{proj.maxStudentCapacity}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { key: 'politics' as StatKey, label: '政务策论', icon: Landmark },
                  { key: 'economy' as StatKey, label: '商算理财', icon: Briefcase },
                  { key: 'engineering' as StatKey, label: '格物工程', icon: Wrench },
                  { key: 'integrity' as StatKey, label: '法度廉政', icon: ShieldCheck },
                ].map((btn) => {
                  const Icon = btn.icon;
                  const disabled =
                    Boolean(selectedChar.isMinor) ||
                    !selectedChar.isUnlocked ||
                    Boolean(selectedChar.trainedThisQuarter);
                  return (
                    <button
                      key={btn.key}
                      disabled={disabled}
                      onClick={() => {
                        const res = state.trainCharacter(selectedChar.id, btn.key);
                        onNotify(res.message, res.ok);
                      }}
                      className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-medium border transition-all ${
                        disabled
                          ? 'bg-obsidian-900/40 border-obsidian-700 text-parchment-400/60 cursor-not-allowed'
                          : 'bg-obsidian-800 hover:bg-gold-500/20 border-gold-500/30 hover:border-gold-400 text-gold-100'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 text-gold-400" />
                      <span>{btn.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                <button
                  disabled={
                    selectedChar.relation === 'head' || Boolean(selectedChar.giftedThisQuarter)
                  }
                  onClick={() => {
                    const res = state.giftCharacter(selectedChar.id);
                    onNotify(res.message, res.ok);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium border transition-all ${
                    selectedChar.relation === 'head' || selectedChar.giftedThisQuarter
                      ? 'bg-obsidian-900/40 border-obsidian-700 text-parchment-400/60 cursor-not-allowed'
                      : 'bg-rose-950/40 hover:bg-rose-900/50 border-rose-500/35 text-rose-200'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5" />
                  <span>谈心赏赐 (-180两)</span>
                </button>

                <button
                  disabled={
                    Boolean(selectedChar.isMinor) ||
                    !selectedChar.isUnlocked ||
                    selectedChar.role === 'student' ||
                    selectedChar.role === 'official'
                  }
                  onClick={() => {
                    const res = state.enrollCharacterInAcademy(selectedChar.id);
                    onNotify(res.message, res.ok);
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium border transition-all ${
                    selectedChar.isMinor ||
                    !selectedChar.isUnlocked ||
                    selectedChar.role === 'student' ||
                    selectedChar.role === 'official'
                      ? 'bg-obsidian-900/40 border-obsidian-700 text-parchment-400/60 cursor-not-allowed'
                      : 'bg-teal-950/50 hover:bg-teal-900/60 border-teal-500/40 text-teal-200'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{selectedChar.role === 'student' ? '已在学院在读' : '送入学院深造'}</span>
                </button>

                <button
                  disabled={!examElig.eligible}
                  onClick={() => {
                    const res = state.registerForAnnualExam(selectedChar.id);
                    onNotify(res.message, res.ok);
                  }}
                  title={examElig.reason ?? '报名来年春季大比，及第授进士，全榜第一为唯一状元'}
                  className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium border transition-all ${
                    !examElig.eligible
                      ? 'bg-obsidian-900/40 border-obsidian-700 text-parchment-400/60 cursor-not-allowed'
                      : 'bg-gradient-to-r from-purple-700/75 to-gold-600/75 hover:from-purple-600 hover:to-gold-500 border-gold-400/60 text-gold-100 shadow-gold-sm'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>
                    {selectedChar.examPassed
                      ? `已获${selectedChar.examRank}`
                      : selectedChar.registeredForExam
                        ? '已报春闱待放榜'
                        : examElig.eligible
                          ? `报名春闱 (中率${examChance}%)`
                          : '暂不可报春闱'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
