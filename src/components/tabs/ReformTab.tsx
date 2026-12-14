import React, { useState } from 'react';
import {
  ScrollText,
  Sparkles,
  Scale,
  CheckCircle2,
  Flame,
  Landmark,
  ArrowDown,
  Lock,
  Hourglass,
  Coins,
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { isBillPassed } from '../../engine/simulation';
import { ReformBill, ReformTrack } from '../../types/game';

interface ReformTabProps {
  onNotify: (msg: string, ok?: boolean) => void;
}

export const ReformTab: React.FC<ReformTabProps> = ({ onNotify }) => {
  const state = useGameStore();
  const [trackFilter, setTrackFilter] = useState<'all' | ReformTrack>('all');

  const womenBills = state.reformBills
    .filter((b) => b.track === 'women_liberation')
    .sort((a, b) => a.tier - b.tier);

  const civilBills = state.reformBills
    .filter((b) => b.track === 'civil_service')
    .sort((a, b) => a.tier - b.tier);

  const econBills = state.reformBills
    .filter((b) => b.track === 'economy_defense')
    .sort((a, b) => a.tier - b.tier);

  const evaluateBill = (bill: ReformBill) => {
    if (bill.passed) return { canPush: false, reason: '已颁行生效' };
    if (bill.isEnacting) return { canPush: false, reason: '朝堂议政推行中' };

    for (const pid of bill.prerequisites) {
      if (!isBillPassed(state.reformBills, pid)) {
        const pre = state.reformBills.find((b) => b.id === pid);
        return { canPush: false, reason: `需先过《${pre?.name ?? pid}》` };
      }
    }

    if (
      bill.ideologyRequirement.egalitarianism &&
      state.ideology.egalitarianism < bill.ideologyRequirement.egalitarianism
    ) {
      return {
        canPush: false,
        reason: `需平等 ≥ ${bill.ideologyRequirement.egalitarianism}%`,
      };
    }

    if (
      bill.ideologyRequirement.modernScience &&
      state.ideology.modernScience < bill.ideologyRequirement.modernScience
    ) {
      return {
        canPush: false,
        reason: `需科学 ≥ ${bill.ideologyRequirement.modernScience}%`,
      };
    }

    if (state.politicalCapital < bill.politicalCost) {
      return {
        canPush: false,
        reason: `声望不足 (${state.politicalCapital}/${bill.politicalCost})`,
      };
    }

    return { canPush: true };
  };

  const renderBillCard = (bill: ReformBill, accent: 'pink' | 'teal' | 'amber') => {
    const status = evaluateBill(bill);
    const reqEga = bill.ideologyRequirement.egalitarianism;
    const reqSci = bill.ideologyRequirement.modernScience;

    const accentClasses = {
      pink: {
        ready: 'bg-obsidian-900/95 border-fuchsia-400/60 shadow-gold-sm',
        badge: 'bg-fuchsia-950/60 border-fuchsia-500/35 text-pink-300',
      },
      teal: {
        ready: 'bg-obsidian-900/95 border-teal-400/60 shadow-gold-sm',
        badge: 'bg-teal-950/60 border-teal-500/35 text-teal-300',
      },
      amber: {
        ready: 'bg-obsidian-900/95 border-amber-400/60 shadow-gold-sm',
        badge: 'bg-amber-950/60 border-amber-500/35 text-amber-300',
      },
    }[accent];

    return (
      <div
        key={bill.id}
        className={`rounded-xl p-3 border transition-all ${
          bill.passed
            ? 'bg-emerald-950/25 border-emerald-500/45'
            : bill.isEnacting
              ? 'bg-amber-950/30 border-gold-300/75 shadow-gold-sm'
              : status.canPush
                ? accentClasses.ready
                : 'bg-obsidian-950/65 border-obsidian-700'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${accentClasses.badge}`}>
                第 {bill.tier} 阶
              </span>
              <span className="text-[10px] font-mono text-parchment-400">
                {bill.enactmentQuarters} 季议政
              </span>
              {bill.passed && (
                <span className="text-[10px] text-emerald-400 font-mono">
                  {bill.passedYear} 年颁行
                </span>
              )}
            </div>
            <h4 className="font-serif text-sm font-bold text-gold-100 mt-1">{bill.name}</h4>
          </div>

          {bill.passed ? (
            <span className="flex items-center gap-1 text-xs font-medium text-emerald-400 shrink-0">
              <CheckCircle2 className="w-4 h-4" />
              已生效
            </span>
          ) : bill.isEnacting ? (
            <span className="flex items-center gap-1 text-[11px] font-mono px-2 py-1 rounded-lg bg-gold-500/20 border border-gold-300/60 text-gold-200 shrink-0">
              <Hourglass className="w-3 h-3 animate-pulse" />
              {bill.enactingProgress}/{bill.enactmentQuarters}季
            </span>
          ) : (
            <button
              disabled={!status.canPush}
              onClick={() => {
                const res = state.pushReformBill(bill.id);
                onNotify(res.message, res.ok);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold shrink-0 border transition-all ${
                status.canPush
                  ? 'bg-gradient-to-r from-gold-600 to-amber-500 hover:from-gold-500 hover:to-amber-400 text-obsidian-950 border-gold-200/70 shadow-gold-sm'
                  : 'bg-obsidian-800 border-obsidian-600 text-parchment-400 cursor-not-allowed flex items-center gap-1'
              }`}
            >
              {!status.canPush && <Lock className="w-3 h-3" />}
              <span>{status.canPush ? '提交议政' : status.reason}</span>
            </button>
          )}
        </div>

        <p className="text-[11px] text-parchment-300 mt-1.5 leading-relaxed">{bill.description}</p>

        {bill.isEnacting && !bill.passed && (
          <div className="mt-2 p-2 rounded-lg bg-obsidian-950/80 border border-gold-400/35">
            <div className="flex justify-between text-[10px] text-gold-200 mb-1">
              <span>议政中（每季耗 {bill.quarterlyPoliticalUpkeep} 威望）</span>
              <span className="font-mono">
                {Math.round((bill.enactingProgress / bill.enactmentQuarters) * 100)}%
              </span>
            </div>
            <div className="w-full h-1.5 bg-obsidian-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-gold-600 to-amber-300"
                style={{ width: `${(bill.enactingProgress / bill.enactmentQuarters) * 100}%` }}
              />
            </div>
          </div>
        )}

        {!bill.passed && !bill.isEnacting && (
          <div className="mt-2 space-y-1.5 bg-obsidian-950/70 rounded-lg p-2 border border-obsidian-800">
            {reqEga !== undefined && (
              <div>
                <div className="flex justify-between text-[10px] mb-0.5">
                  <span className="text-pink-300">平等门槛</span>
                  <span
                    className={`font-mono ${
                      state.ideology.egalitarianism >= reqEga
                        ? 'text-emerald-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {state.ideology.egalitarianism.toFixed(1)}% / {reqEga}%
                  </span>
                </div>
                <div className="w-full h-1 bg-obsidian-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-fuchsia-600 to-pink-400"
                    style={{
                      width: `${Math.min(100, (state.ideology.egalitarianism / reqEga) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {reqSci !== undefined && (
              <div>
                <div className="flex justify-between text-[10px] mb-0.5">
                  <span className="text-teal-300">科学门槛</span>
                  <span
                    className={`font-mono ${
                      state.ideology.modernScience >= reqSci
                        ? 'text-emerald-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {state.ideology.modernScience.toFixed(1)}% / {reqSci}%
                  </span>
                </div>
                <div className="w-full h-1 bg-obsidian-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-teal-600 to-emerald-400"
                    style={{
                      width: `${Math.min(100, (state.ideology.modernScience / reqSci) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] pt-1 border-t border-obsidian-800 font-mono">
              <span className="flex items-center gap-1 text-purple-300">
                <Landmark className="w-3 h-3" />
                {bill.politicalCost}威 · -{bill.quarterlyPoliticalUpkeep}/季
              </span>
              <span className="flex items-center gap-1 text-rose-300">
                <Flame className="w-3 h-3" />
                反扑+{bill.resistanceIncrease}
              </span>
            </div>
          </div>
        )}

        <div className="mt-2 text-[10px] px-2 py-1 rounded bg-gold-500/10 border border-gold-500/25 text-gold-200 leading-snug">
          <strong>红利：</strong>
          {bill.effects.description}
        </div>
      </div>
    );
  };

  const tracks = [
    {
      id: 'women_liberation' as const,
      title: '妇女解放四部曲',
      icon: Sparkles,
      accent: 'pink' as const,
      headerColor: 'text-pink-200 border-fuchsia-500/25',
      iconColor: 'text-fuchsia-400',
      bills: womenBills,
    },
    {
      id: 'civil_service' as const,
      title: '文官与宪政四部曲',
      icon: Scale,
      accent: 'teal' as const,
      headerColor: 'text-teal-200 border-teal-500/25',
      iconColor: 'text-teal-400',
      bills: civilBills,
    },
    {
      id: 'economy_defense' as const,
      title: '工商海贸与强军四部曲',
      icon: Coins,
      accent: 'amber' as const,
      headerColor: 'text-amber-200 border-amber-500/25',
      iconColor: 'text-amber-400',
      bills: econBills,
    },
  ].filter((t) => trackFilter === 'all' || t.id === trackFilter);

  return (
    <div className="flex flex-col gap-3 h-full">
      <div className="imperial-card rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ScrollText className="w-5 h-5 text-gold-400" />
          <div>
            <h3 className="font-serif text-sm font-bold text-gold-200">
              三轨十二项朝堂变法体系（12项）
            </h3>
            <p className="text-[11px] text-parchment-400">
              覆盖妇女解放、文官宪政与工商强军三大维度；需经 2~4 季度朝堂博弈推行，反扑超 92 将被搁置。
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'all', label: '全部三轨 (12)' },
            { id: 'women_liberation', label: '妇女解放' },
            { id: 'civil_service', label: '文官宪政' },
            { id: 'economy_defense', label: '工商强军' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setTrackFilter(f.id as typeof trackFilter)}
              className={`px-2 py-1 rounded-lg text-xs border ${
                trackFilter === f.id
                  ? 'bg-gold-500/25 border-gold-400/50 text-gold-100 font-bold'
                  : 'bg-obsidian-950 border-obsidian-700 text-parchment-400'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className={`grid grid-cols-1 ${
          tracks.length === 1 ? 'xl:grid-cols-1' : 'xl:grid-cols-3'
        } gap-3 flex-1`}
      >
        {tracks.map((tr) => {
          const Icon = tr.icon;
          return (
            <div key={tr.id} className="imperial-card rounded-xl p-3 flex flex-col">
              <div className={`flex items-center justify-between mb-2.5 pb-2 border-b ${tr.headerColor}`}>
                <h4 className="font-serif text-sm font-bold flex items-center gap-1.5">
                  <Icon className={`w-4 h-4 ${tr.iconColor}`} />
                  {tr.title}
                </h4>
                <span className="text-xs font-mono">
                  {tr.bills.filter((b) => b.passed).length}/{tr.bills.length}
                </span>
              </div>
              <div className="space-y-1.5 flex-1">
                {tr.bills.map((bill, idx) => (
                  <React.Fragment key={bill.id}>
                    {idx > 0 && (
                      <div className="flex justify-center">
                        <ArrowDown className="w-3.5 h-3.5 text-gold-400/40" />
                      </div>
                    )}
                    {renderBillCard(bill, tr.accent)}
                  </React.Fragment>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
