import React, { useState } from 'react';
import {
  Landmark,
  AlertOctagon,
  UserCheck,
  ArrowRight,
  Award,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import {
  calculateGovPostContribution,
  getCharacterGovPostEligibilityForPost,
  getGovPostActionCost,
  isBillPassed,
} from '../../engine/simulation';
import { CharacterStats, StatKey } from '../../types/game';

interface CourtTabProps {
  onNotify: (msg: string, ok?: boolean) => void;
}

const STAT_CN: Record<StatKey, string> = {
  politics: '政治',
  economy: '经济',
  engineering: '工程',
  integrity: '廉洁',
};

const TIER_LABELS: Record<1 | 2 | 3, { title: string; badge: string }> = {
  1: { title: '杭州地方官（初阶 · 进士即任）', badge: 'bg-teal-950/60 border-teal-500/40 text-teal-300' },
  2: { title: '浙江行省重臣（中阶 · 历练4季）', badge: 'bg-amber-950/60 border-amber-500/40 text-amber-300' },
  3: { title: '京师六部与内阁（高阶 · 历练8季）', badge: 'bg-purple-950/60 border-purple-500/40 text-purple-300' },
};

export const CourtTab: React.FC<CourtTabProps> = ({ onNotify }) => {
  const state = useGameStore();
  const [tierFilter, setTierFilter] = useState<0 | 1 | 2 | 3>(0);
  const [selectedCandidates, setSelectedCandidates] = useState<Record<string, string>>({});

  const kpiAuditEnabled = isBillPassed(state.reformBills, 'bill_civil_2');
  const modernExamEnabled = isBillPassed(state.reformBills, 'bill_civil_1');
  const womenExamEnabled = isBillPassed(state.reformBills, 'bill_women_3');

  const allJinshi = state.characters.filter((c) => c.examPassed && !c.isMinor);
  const visiblePosts = state.govPosts.filter((p) => tierFilter === 0 || p.tier === tierFilter);

  const renderStatRow = (label: string, val: number, highlight?: boolean) => (
    <div className="flex items-center justify-between text-[11px] font-mono">
      <span className={highlight ? 'text-gold-200 font-medium' : 'text-parchment-400'}>
        {label}
      </span>
      <span
        className={
          val >= 75
            ? 'text-emerald-400 font-bold'
            : val <= 35
              ? 'text-rose-400 font-bold'
              : 'text-parchment-200'
        }
      >
        {val}
      </span>
    </div>
  );

  const renderStatBlock = (stats: CharacterStats, primary: StatKey, secondary: StatKey) => (
    <div className="grid grid-cols-2 gap-x-3 gap-y-1 mt-1.5 bg-obsidian-950/60 p-2 rounded-lg border border-obsidian-800">
      {renderStatRow('政治', stats.politics, primary === 'politics' || secondary === 'politics')}
      {renderStatRow('经济', stats.economy, primary === 'economy' || secondary === 'economy')}
      {renderStatRow(
        '工程',
        stats.engineering,
        primary === 'engineering' || secondary === 'engineering'
      )}
      {renderStatRow('廉洁', stats.integrity, primary === 'integrity' || secondary === 'integrity')}
    </div>
  );

  return (
    <div className="flex flex-col gap-3 h-full">
      {/* 顶部万历官制说明与阶层筛选 */}
      <div className="imperial-card rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Landmark className="w-5 h-5 text-gold-400" />
          <div>
            <h3 className="font-serif text-sm font-bold text-gold-200">
              万历官制：杭州地方 → 浙江行省 → 中枢六部内阁（{state.govPosts.length}席）
            </h3>
            <p className="text-[11px] text-parchment-400">
              新科进士先出任杭州知县/知府累积任官资历，再逐级晋升布政使、巡抚、六部侍郎乃至内阁大学士！
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span
            className={`px-2 py-0.5 rounded border ${
              modernExamEnabled
                ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                : 'bg-obsidian-900 border-obsidian-700 text-parchment-400'
            }`}
          >
            春闱改制：{modernExamEnabled ? '每年一考' : '未立法'}
          </span>
          <span
            className={`px-2 py-0.5 rounded border ${
              womenExamEnabled
                ? 'bg-fuchsia-950/50 border-fuchsia-500/40 text-pink-300'
                : 'bg-obsidian-900 border-obsidian-700 text-parchment-400'
            }`}
          >
            女子入阁：{womenExamEnabled ? '已开女科' : '待开女科'}
          </span>
          <span
            className={`px-2 py-0.5 rounded border ${
              kpiAuditEnabled
                ? 'bg-gold-900/40 border-gold-400/50 text-gold-200'
                : 'bg-obsidian-900 border-obsidian-700 text-parchment-400'
            }`}
          >
            KPI审计：{kpiAuditEnabled ? '×145%' : '未施行'}
          </span>
        </div>
      </div>

      {/* 阶层切换 + 我方进士池 */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-obsidian-900/80 border border-gold-500/20 rounded-xl px-3 py-2 text-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { v: 0, l: `全部官职 (${state.govPosts.length})` },
            { v: 1, l: `杭州地方 (${state.govPosts.filter((p) => p.tier === 1).length})` },
            { v: 2, l: `浙江行省 (${state.govPosts.filter((p) => p.tier === 2).length})` },
            { v: 3, l: `六部与内阁 (${state.govPosts.filter((p) => p.tier === 3).length})` },
          ].map((t) => (
            <button
              key={t.v}
              onClick={() => setTierFilter(t.v as typeof tierFilter)}
              className={`px-2.5 py-1 rounded-lg text-xs border transition-colors ${
                tierFilter === t.v
                  ? 'bg-gold-500/25 border-gold-400/50 text-gold-100 font-bold'
                  : 'bg-obsidian-950 border-obsidian-700 text-parchment-400 hover:text-parchment-200'
              }`}
            >
              {t.l}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 text-[11px] text-parchment-300">
          <Award className="w-3.5 h-3.5 text-gold-400" />
          <span>在籍功名人才：{allJinshi.length} 人</span>
        </div>
      </div>

      {/* 官职对比卡片网格 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3 flex-1 overflow-y-auto pr-0.5">
        {visiblePosts.map((post) => {
          const currentHolder = post.currentHolderCharacterId
            ? state.characters.find((c) => c.id === post.currentHolderCharacterId)
            : undefined;
          const isFeudal = !currentHolder;
          const currentContrib = calculateGovPostContribution(post, currentHolder, kpiAuditEnabled);

          const eligibleForThisPost = state.characters.filter(
            (c) => getCharacterGovPostEligibilityForPost(c, post, state.reformBills).eligible
          );

          const storedId = selectedCandidates[post.id];
          const chosenCandId =
            storedId && eligibleForThisPost.some((c) => c.id === storedId)
              ? storedId
              : eligibleForThisPost[0]?.id ?? '';
          const candidate = eligibleForThisPost.find((c) => c.id === chosenCandId);
          const projectedContrib = candidate
            ? calculateGovPostContribution(post, candidate, kpiAuditEnabled)
            : null;

          const actionCost = getGovPostActionCost(post, state);

          return (
            <div
              key={post.id}
              className={`imperial-card rounded-xl p-3.5 flex flex-col justify-between gap-2.5 border ${
                isFeudal ? 'border-rose-500/30' : 'border-emerald-500/40'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border ${TIER_LABELS[post.tier].badge}`}>
                        {post.tier === 1 ? '地方' : post.tier === 2 ? '省级' : '中枢'}
                      </span>
                      <h4 className="font-serif text-base font-bold text-gold-100">{post.name}</h4>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-obsidian-800 border border-gold-500/25 text-gold-300">
                        {post.rank}
                      </span>
                    </div>
                    <div className="text-[11px] text-parchment-400 mt-0.5">
                      {post.department} · 主考：
                      <span className="text-gold-300">
                        {STAT_CN[post.primaryStat]} + {STAT_CN[post.secondaryStat]}
                      </span>
                      {post.minTermsRequired > 0 && (
                        <span className="ml-1.5 text-amber-300/90">
                          (需历练 {post.minTermsRequired} 季或主属性≥90)
                        </span>
                      )}
                    </div>
                    {post.specialPerk && (
                      <div className="text-[10px] text-teal-300 mt-1">
                        ✦ 官职特效：{post.specialPerk}
                      </div>
                    )}
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-medium border shrink-0 ${
                      isFeudal
                        ? 'bg-rose-950/60 border-rose-500/40 text-rose-300'
                        : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                    }`}
                  >
                    {isFeudal ? '守旧派把持' : '我方掌权'}
                  </span>
                </div>

                {/* 现任 vs 拟任对比 */}
                <div className="grid grid-cols-1 sm:grid-cols-11 gap-2 mt-2.5 items-stretch">
                  <div
                    className={`sm:col-span-5 rounded-lg p-2.5 border ${
                      isFeudal
                        ? 'bg-rose-950/20 border-rose-500/30'
                        : 'bg-emerald-950/20 border-emerald-500/30'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-serif font-bold text-parchment-100">
                        {isFeudal ? post.feudalIncumbent.name : currentHolder.name}
                      </span>
                      <span className="text-[10px] text-parchment-400">
                        {isFeudal
                          ? '守旧在任'
                          : `资历 ${currentHolder.officialTermsServed ?? 0} 季`}
                      </span>
                    </div>
                    {renderStatBlock(
                      isFeudal ? post.feudalIncumbent.stats : currentHolder.stats,
                      post.primaryStat,
                      post.secondaryStat
                    )}
                    <div className="mt-1.5 text-[10px] leading-snug">
                      {isFeudal ? (
                        <span className="text-rose-300 flex items-start gap-1">
                          <AlertOctagon className="w-3 h-3 shrink-0 mt-0.5" />
                          {post.feudalIncumbent.dragDescription}
                        </span>
                      ) : (
                        <span className="text-emerald-300 font-mono">
                          每季：银+{currentContrib.silver} 科+{currentContrib.science} 威+
                          {currentContrib.political}
                          {currentContrib.military > 0 ? ` 战+${currentContrib.military}` : ''}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="sm:col-span-1 flex items-center justify-center">
                    <ArrowRight className="w-4 h-4 text-gold-400 rotate-90 sm:rotate-0" />
                  </div>

                  <div className="sm:col-span-5 rounded-lg p-2.5 border border-gold-500/30 bg-obsidian-900/80 flex flex-col justify-between">
                    <div>
                      <div className="text-[10px] text-gold-300 mb-1 flex items-center gap-1">
                        <UserCheck className="w-3 h-3" />
                        拟任/升迁人选 ({eligibleForThisPost.length})
                      </div>
                      <select
                        value={chosenCandId}
                        onChange={(e) =>
                          setSelectedCandidates((prev) => ({ ...prev, [post.id]: e.target.value }))
                        }
                        className="w-full bg-obsidian-950 border border-gold-500/35 rounded px-2 py-1 text-xs text-gold-100 focus:outline-none"
                      >
                        {eligibleForThisPost.length === 0 ? (
                          <option value="">暂无符合资历的进士</option>
                        ) : (
                          eligibleForThisPost.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name} ({c.examRank} · 资历{c.officialTermsServed ?? 0}季)
                            </option>
                          ))
                        )}
                      </select>

                      {candidate &&
                        renderStatBlock(candidate.stats, post.primaryStat, post.secondaryStat)}
                    </div>

                    {projectedContrib && (
                      <div className="mt-1.5 text-[10px] text-teal-300 font-mono leading-snug">
                        <Sparkles className="w-3 h-3 inline mr-0.5 text-gold-400" />
                        预计：银+{projectedContrib.silver} 科+{projectedContrib.science} 威+
                        {projectedContrib.political}
                        {projectedContrib.military > 0 ? ` 战+${projectedContrib.military}` : ''}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-obsidian-800">
                <div className="text-[11px] text-parchment-400 flex items-center gap-1">
                  {isFeudal ? (
                    <>
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                      <span>弹劾反扑 +{post.tier === 3 ? 11 : post.tier === 2 ? 8 : 5}</span>
                    </>
                  ) : (
                    <span>当前政务效率：{currentContrib.efficiencyPct}%</span>
                  )}
                </div>

                <button
                  disabled={!candidate || state.politicalCapital < actionCost}
                  onClick={() => {
                    if (!candidate) return;
                    const res = state.appointGovOfficial(post.id, candidate.id);
                    onNotify(res.message, res.ok);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                    candidate && state.politicalCapital >= actionCost
                      ? 'bg-gradient-to-r from-purple-700 to-gold-600 hover:from-purple-600 hover:to-gold-500 text-gold-50 border-gold-300/60 shadow-gold-sm'
                      : 'bg-obsidian-800 border-obsidian-700 text-parchment-400 cursor-not-allowed'
                  }`}
                >
                  {isFeudal
                    ? `考选弹劾替换 (-${actionCost} 威)`
                    : `升迁调任 (-${actionCost} 威)`}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
