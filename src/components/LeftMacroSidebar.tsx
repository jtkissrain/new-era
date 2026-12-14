import React from 'react';
import {
  Flame,
  Newspaper,
  HandCoins,
  Swords,
  Scale,
  BookOpen,
  Atom,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  Heart,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { calculateQuarterlyProjection } from '../engine/simulation';

interface LeftMacroSidebarProps {
  onNotify: (msg: string, ok?: boolean) => void;
}

export const LeftMacroSidebar: React.FC<LeftMacroSidebarProps> = ({ onNotify }) => {
  const state = useGameStore();
  const proj = calculateQuarterlyProjection(state);

  const { confucianism, modernScience, egalitarianism } = state.ideology;
  const res = state.feudalResistance;

  const getResistanceTier = (val: number) => {
    if (val >= 80)
      return {
        label: '反扑危机 · 刺杀弹劾',
        color: 'text-rose-400',
        bg: 'bg-rose-500/20 border-rose-500/40',
      };
    if (val >= 60)
      return {
        label: '严峻警报 · 豪绅罢市',
        color: 'text-orange-400',
        bg: 'bg-orange-500/20 border-orange-500/40',
      };
    if (val >= 35)
      return {
        label: '暗流涌动 · 理学回潮',
        color: 'text-amber-300',
        bg: 'bg-amber-500/15 border-amber-500/35',
      };
    return {
      label: '相对平稳 · 蛰伏观望',
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/15 border-emerald-500/30',
    };
  };

  const tier = getResistanceTier(res);
  const hasNewspaper = state.techNodes.some((t) => t.id === 'tech_newspaper' && t.unlocked);
  const hasArtillery = state.techNodes.some((t) => t.id === 'tech_artillery' && t.unlocked);

  const handleCounter = (type: 'bribe' | 'media' | 'drill') => {
    const result = state.useCountermeasure(type);
    onNotify(result.message, result.ok);
  };

  const unlockedTechCount = state.techNodes.filter((t) => t.unlocked).length;
  const passedBillCount = state.reformBills.filter((b) => b.passed).length;
  const modernGovCount = state.govPosts.filter((p) => Boolean(p.currentHolderCharacterId)).length;
  const mb = proj.marriageBonuses;
  const hasAnyMarriageBuff =
    mb.wifeExpenseDiscountPct > 0 ||
    mb.concubineIncomeBonusPct > 0 ||
    mb.concubineScienceBonus > 0 ||
    mb.concubinePoliticalBonus > 0 ||
    mb.marriedCouplesCount > 0;

  return (
    <aside className="w-full lg:w-[295px] xl:w-[315px] shrink-0 flex flex-col gap-3 overflow-y-auto pr-0.5">
      {/* 1. 社会思潮实时拉锯条 */}
      <section className="imperial-panel rounded-xl p-3.5">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-serif text-sm font-bold text-gold-200 flex items-center gap-1.5">
            <Scale className="w-4 h-4 text-gold-400" />
            社会思潮拉锯格局
          </h2>
          <span className="text-[10px] font-mono text-parchment-400">恒为 100%</span>
        </div>

        <div className="w-full h-3.5 rounded-full overflow-hidden flex border border-gold-500/30 bg-obsidian-950">
          <div
            className="h-full bg-gradient-to-r from-amber-800 to-amber-600 transition-all duration-500"
            style={{ width: `${confucianism}%` }}
          />
          <div
            className="h-full bg-gradient-to-r from-teal-500 to-emerald-400 transition-all duration-500"
            style={{ width: `${modernScience}%` }}
          />
          <div
            className="h-full bg-gradient-to-r from-fuchsia-500 to-pink-400 transition-all duration-500"
            style={{ width: `${egalitarianism}%` }}
          />
        </div>

        <div className="mt-2.5 space-y-1.5 text-xs">
          <div className="flex items-center justify-between bg-obsidian-900/80 rounded-lg px-2.5 py-1.5 border border-amber-700/30">
            <span className="flex items-center gap-1.5 text-amber-200">
              <BookOpen className="w-3.5 h-3.5 text-amber-500" />
              儒家理学
            </span>
            <div className="font-mono flex items-center gap-1.5">
              <span className="text-amber-200 font-bold">{confucianism.toFixed(1)}%</span>
              <span className="text-[10px] text-parchment-400">
                ({proj.ideologyDrift.confucianism >= 0 ? '+' : ''}
                {proj.ideologyDrift.confucianism.toFixed(1)})
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between bg-obsidian-900/80 rounded-lg px-2.5 py-1.5 border border-teal-500/30">
            <span className="flex items-center gap-1.5 text-teal-200">
              <Atom className="w-3.5 h-3.5 text-teal-400" />
              现代科学
            </span>
            <div className="font-mono flex items-center gap-1.5">
              <span className="text-teal-300 font-bold">{modernScience.toFixed(1)}%</span>
              <span className="text-[10px] text-emerald-400">
                {proj.ideologyDrift.modernScience >= 0 ? '+' : ''}
                {proj.ideologyDrift.modernScience.toFixed(1)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between bg-obsidian-900/80 rounded-lg px-2.5 py-1.5 border border-fuchsia-500/30">
            <span className="flex items-center gap-1.5 text-pink-200">
              <Sparkles className="w-3.5 h-3.5 text-fuchsia-400" />
              人人平等
            </span>
            <div className="font-mono flex items-center gap-1.5">
              <span className="text-pink-300 font-bold">{egalitarianism.toFixed(1)}%</span>
              <span className="text-[10px] text-fuchsia-300">
                {proj.ideologyDrift.egalitarianism >= 0 ? '+' : ''}
                {proj.ideologyDrift.egalitarianism.toFixed(1)}
              </span>
            </div>
          </div>
        </div>

        {proj.confucianBacklash > 0 && (
          <div className="mt-2 text-[10px] text-amber-300/90 bg-amber-950/35 border border-amber-500/25 rounded px-2 py-1">
            守旧反扑引发理学回潮：+{proj.confucianBacklash.toFixed(1)}%/季
          </div>
        )}
      </section>

      {/* 2. 封建势力警戒表与反制策略 */}
      <section className="imperial-panel rounded-xl p-3.5">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-serif text-sm font-bold text-gold-200 flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-rose-400" />
            封建势力警戒表
          </h2>
          <span className="font-mono text-sm font-bold text-rose-300">
            {res.toFixed(1)} <span className="text-[10px] text-parchment-400">/ 100</span>
          </span>
        </div>

        <div className="relative w-full h-3 bg-obsidian-950 rounded-full overflow-hidden border border-obsidian-700">
          <div className="absolute left-[60%] top-0 bottom-0 w-px bg-amber-400/50 z-10" />
          <div className="absolute left-[80%] top-0 bottom-0 w-px bg-rose-400/70 z-10" />
          <div
            className={`h-full transition-all duration-500 rounded-full ${
              res >= 80
                ? 'bg-gradient-to-r from-rose-600 to-red-400'
                : res >= 60
                  ? 'bg-gradient-to-r from-orange-600 to-amber-400'
                  : 'bg-gradient-to-r from-gold-600 to-amber-400'
            }`}
            style={{ width: `${res}%` }}
          />
        </div>

        <div className="flex items-center justify-between mt-2">
          <span className={`text-[11px] px-2 py-0.5 rounded border font-medium ${tier.bg} ${tier.color}`}>
            {tier.label}
          </span>
          <span
            className={`text-[11px] font-mono ${
              proj.resistanceDelta > 0 ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {proj.resistanceDelta > 0 ? '+' : ''}
            {proj.resistanceDelta.toFixed(1)}/季
          </span>
        </div>

        {res >= 60 && (
          <div className="mt-2 p-2 rounded-lg bg-rose-950/50 border border-rose-500/35 text-[11px] text-rose-200 flex items-start gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
            <span>反扑高企！可能触发罢市、弹劾或刺杀，且超过 92 将搁置变法议政。</span>
          </div>
        )}

        <div className="mt-2.5 space-y-1.5">
          <button
            onClick={() => handleCounter('bribe')}
            disabled={state.countermeasuresUsedThisQuarter.bribe}
            className={`w-full text-left p-2 rounded-lg border transition-all ${
              state.countermeasuresUsedThisQuarter.bribe
                ? 'bg-obsidian-900/40 border-obsidian-700 opacity-50 cursor-not-allowed'
                : 'bg-obsidian-900/90 hover:bg-obsidian-800 border-gold-500/25 hover:border-gold-400/50'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-medium text-amber-200">
              <span className="flex items-center gap-1.5">
                <HandCoins className="w-3.5 h-3.5 text-amber-400" />
                花钱疏通
              </span>
              <span className="font-mono text-[11px] text-amber-300">-520 两</span>
            </div>
            <p className="text-[10px] text-parchment-400 mt-0.5">
              打点要津：封建反扑 <strong className="text-emerald-400">-14</strong>
            </p>
          </button>

          <button
            onClick={() => handleCounter('media')}
            disabled={state.countermeasuresUsedThisQuarter.media}
            className={`w-full text-left p-2 rounded-lg border transition-all ${
              state.countermeasuresUsedThisQuarter.media
                ? 'bg-obsidian-900/40 border-obsidian-700 opacity-50 cursor-not-allowed'
                : 'bg-obsidian-900/90 hover:bg-obsidian-800 border-teal-500/25 hover:border-teal-400/50'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-medium text-teal-200">
              <span className="flex items-center gap-1.5">
                <Newspaper className="w-3.5 h-3.5 text-teal-400" />
                报馆舆论反击
              </span>
              <span className="font-mono text-[11px] text-purple-300">-240两 · -15威</span>
            </div>
            <p className="text-[10px] text-parchment-400 mt-0.5">
              反扑 <strong className="text-emerald-400">-{hasNewspaper ? 15 : 9}</strong>，科学/平等各{' '}
              <strong className="text-teal-300">+{hasNewspaper ? '2.6%' : '1.5%'}</strong>
            </p>
          </button>

          <button
            onClick={() => handleCounter('drill')}
            disabled={state.countermeasuresUsedThisQuarter.drill}
            className={`w-full text-left p-2 rounded-lg border transition-all ${
              state.countermeasuresUsedThisQuarter.drill
                ? 'bg-obsidian-900/40 border-obsidian-700 opacity-50 cursor-not-allowed'
                : 'bg-obsidian-900/90 hover:bg-obsidian-800 border-rose-500/25 hover:border-rose-400/50'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-medium text-rose-200">
              <span className="flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5 text-rose-400" />
                钱塘扩产练兵
              </span>
              <span className="font-mono text-[11px] text-amber-300">-620两 · -18科</span>
            </div>
            <p className="text-[10px] text-parchment-400 mt-0.5">
              新式国防战力 <strong className="text-emerald-400">+{hasArtillery ? 36 : 22}</strong>
            </p>
          </button>
        </div>
      </section>

      {/* 3. 杭州贾氏季度财政大账簿 */}
      <section className="imperial-panel rounded-xl p-3.5">
        <h2 className="font-serif text-sm font-bold text-gold-200 flex items-center gap-1.5 mb-2">
          <TrendingUp className="w-4 h-4 text-gold-400" />
          贾氏季度账簿与家门光环
        </h2>

        <div className="space-y-1 text-xs">
          <div className="flex justify-between text-parchment-300">
            <span>工商学产业净利</span>
            <span className="font-mono text-amber-300">+{proj.silverFromEnterprises} 两</span>
          </div>
          <div className="flex justify-between text-parchment-300">
            <span>我方新政官吏回馈</span>
            <span className="font-mono text-emerald-400">+{proj.silverFromGovPosts} 两</span>
          </div>
          <div className="flex justify-between text-parchment-300">
            <span>守旧贪官税收漏损</span>
            <span className="font-mono text-rose-400">{proj.silverFeudalDrag} 两</span>
          </div>
          <div className="flex justify-between text-parchment-300">
            <span>家族人口与供读开支</span>
            <span className="font-mono text-orange-300">-{proj.familyExpenseTotal} 两</span>
          </div>
          <div className="text-[10px] font-mono text-parchment-400 pl-2">
            (基础-{proj.familyExpenseBase} · 工-{proj.familyExpenseWork} · 读-{proj.familyExpenseStudy})
          </div>
          <div className="flex justify-between text-parchment-300">
            <span>新式国防常备军饷</span>
            <span className="font-mono text-rose-300">-{proj.militaryUpkeep} 两</span>
          </div>

          {hasAnyMarriageBuff && (
            <div className="mt-1.5 p-2 rounded-lg bg-rose-950/25 border border-rose-500/30 text-[10px] text-rose-200 space-y-0.5">
              <div className="font-bold flex items-center gap-1 text-rose-300">
                <Heart className="w-3 h-3" />
                婚配与齐家常驻加成
              </div>
              {mb.wifeExpenseDiscountPct > 0 && (
                <div>正妻执掌中馈：全族基础费 -{mb.wifeExpenseDiscountPct}% · 声望 +{mb.wifePoliticalBonus}/季</div>
              )}
              {(mb.concubineIncomeBonusPct > 0 ||
                mb.concubineScienceBonus > 0 ||
                mb.concubinePoliticalBonus > 0) && (
                <div>
                  红袖/平妻光环：
                  {mb.concubineIncomeBonusPct > 0 ? `产业+${mb.concubineIncomeBonusPct}% ` : ''}
                  {mb.concubineScienceBonus > 0 ? `科+${mb.concubineScienceBonus} ` : ''}
                  {mb.concubinePoliticalBonus > 0 ? `威+${mb.concubinePoliticalBonus}` : ''}
                </div>
              )}
              {mb.marriedCouplesCount > 0 && (
                <div>赐婚夫妻 {mb.marriedCouplesCount} 对：任职效率+10% · 合住基础费-25%</div>
              )}
            </div>
          )}

          <div className="gold-divider my-1.5" />

          <div className="text-[11px] text-parchment-400 flex items-center justify-between">
            <span>关外局势</span>
            <span className="text-rose-300 font-medium truncate max-w-[165px]">
              {state.borderThreat.tribalStatus}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 text-center pt-1.5">
            <div className="bg-obsidian-900/90 rounded-lg p-1.5 border border-obsidian-700">
              <div className="text-[10px] text-parchment-400">科技</div>
              <div className="font-mono text-xs font-bold text-teal-300 mt-0.5">
                {unlockedTechCount}/{state.techNodes.length}
              </div>
            </div>
            <div className="bg-obsidian-900/90 rounded-lg p-1.5 border border-obsidian-700">
              <div className="text-[10px] text-parchment-400">立法</div>
              <div className="font-mono text-xs font-bold text-gold-300 mt-0.5">
                {passedBillCount}/{state.reformBills.length}
              </div>
            </div>
            <div className="bg-obsidian-900/90 rounded-lg p-1.5 border border-obsidian-700">
              <div className="text-[10px] text-parchment-400">官职</div>
              <div className="font-mono text-xs font-bold text-purple-300 mt-0.5">
                {modernGovCount}/{state.govPosts.length}
              </div>
            </div>
          </div>
        </div>
      </section>
    </aside>
  );
};
