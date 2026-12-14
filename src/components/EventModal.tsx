import React from 'react';
import {
  AlertTriangle,
  Crown,
  ScrollText,
  Swords,
  ShieldCheck,
  Sparkles,
  Award,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export const EventModal: React.FC = () => {
  const activeEvent = useGameStore((s) => s.activeEvent);
  const lastInvasionReport = useGameStore((s) => s.lastInvasionReport);
  const lastExamReport = useGameStore((s) => s.lastExamReport);
  const eraVictoryAchieved = useGameStore((s) => s.eraVictoryAchieved);
  const eraVictoryDismissed = useGameStore((s) => s.eraVictoryDismissed);
  const resolveEventChoice = useGameStore((s) => s.resolveEventChoice);
  const dismissInvasionReport = useGameStore((s) => s.dismissInvasionReport);
  const dismissExamReport = useGameStore((s) => s.dismissExamReport);
  const dismissEraVictory = useGameStore((s) => s.dismissEraVictory);

  // 1. 异族入侵决战战报
  if (lastInvasionReport) {
    return (
      <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
        <div
          className={`max-w-lg w-full rounded-2xl p-6 border-2 shadow-2xl ${
            lastInvasionReport.victory
              ? 'bg-gradient-to-b from-obsidian-800 to-obsidian-950 border-gold-400/70'
              : 'bg-gradient-to-b from-rose-950/90 to-obsidian-950 border-rose-500/70'
          }`}
        >
          <div className="flex items-center gap-3 mb-3">
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center border ${
                lastInvasionReport.victory
                  ? 'bg-gold-500/20 border-gold-300/60 text-gold-300'
                  : 'bg-rose-600/25 border-rose-400/60 text-rose-300'
              }`}
            >
              {lastInvasionReport.victory ? (
                <ShieldCheck className="w-7 h-7" />
              ) : (
                <Swords className="w-7 h-7" />
              )}
            </div>
            <div>
              <div className="text-xs font-mono text-gold-300">
                {lastInvasionReport.year} 年 · 第 {lastInvasionReport.waveIndex} 波国防大考
              </div>
              <h3 className="font-serif text-xl font-bold text-gold-100">
                {lastInvasionReport.decisive
                  ? `工业火力碾压：大破【${lastInvasionReport.enemyName}】！`
                  : lastInvasionReport.victory
                    ? `边关告捷：击退【${lastInvasionReport.enemyName}】`
                    : `边防失利：【${lastInvasionReport.enemyName}】迫和`}
              </h3>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 my-4 bg-obsidian-950/75 rounded-xl p-3 border border-gold-500/25 font-mono text-center">
            <div>
              <div className="text-[11px] text-parchment-400">我方新式国防战力</div>
              <div className="text-2xl font-bold text-emerald-300 mt-0.5">
                {lastInvasionReport.ourPower}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-parchment-400">异族铁骑战力</div>
              <div className="text-2xl font-bold text-rose-400 mt-0.5">
                {lastInvasionReport.enemyPower}
              </div>
            </div>
          </div>

          <p className="text-sm text-parchment-200 leading-relaxed mb-4">
            {lastInvasionReport.summary}
          </p>

          <div className="flex items-center justify-between text-xs font-mono bg-obsidian-900/90 rounded-lg px-3 py-2 border border-obsidian-700 mb-5">
            <span className={lastInvasionReport.silverDelta >= 0 ? 'text-amber-300' : 'text-rose-300'}>
              白银变动：{lastInvasionReport.silverDelta >= 0 ? '+' : ''}
              {lastInvasionReport.silverDelta} 两
            </span>
            <span
              className={lastInvasionReport.politicalDelta >= 0 ? 'text-purple-300' : 'text-rose-300'}
            >
              朝堂声望：{lastInvasionReport.politicalDelta >= 0 ? '+' : ''}
              {lastInvasionReport.politicalDelta}
            </span>
          </div>

          <button
            onClick={dismissInvasionReport}
            className="w-full py-2.5 rounded-xl font-serif font-bold text-sm bg-gradient-to-r from-gold-600 to-amber-500 hover:from-gold-500 hover:to-amber-400 text-obsidian-950 transition-all"
          >
            阅毕战报 · 整军备战下轮边患
          </button>
        </div>
      </div>
    );
  }

  // 2. 年度春闱科举放榜红榜（进士 & 唯一状元）
  if (lastExamReport) {
    return (
      <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="max-w-lg w-full rounded-2xl p-6 border-2 border-gold-300/75 shadow-2xl bg-gradient-to-b from-amber-950/60 via-obsidian-900 to-obsidian-950">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-xl bg-gold-500/20 border border-gold-300/60 flex items-center justify-center text-gold-300">
              <Award className="w-7 h-7" />
            </div>
            <div>
              <div className="text-xs font-mono text-gold-300">
                {lastExamReport.year} 年春季 · 礼部新式科举金榜
              </div>
              <h3 className="font-serif text-xl font-bold text-gold-100">
                年度春闱殿试放榜！
              </h3>
            </div>
          </div>

          {/* 当科天下唯一状元公示 */}
          <div
            className={`rounded-xl p-3 mb-4 border text-center ${
              lastExamReport.topScholarIsOurs
                ? 'bg-gold-500/20 border-gold-300/70'
                : 'bg-obsidian-950/75 border-obsidian-700'
            }`}
          >
            <div className="text-[11px] text-parchment-300">本年度天下唯一头榜第一名（状元）</div>
            <div className="font-serif text-lg font-bold text-gold-200 mt-0.5">
              【{lastExamReport.topScholarName}】 · 综合考评 {lastExamReport.topScore} 分
              {lastExamReport.topScholarIsOurs && (
                <span className="ml-2 text-xs px-2 py-0.5 rounded bg-gold-400 text-obsidian-950 font-sans">
                  杭州贾氏独占鳌头！
                </span>
              )}
            </div>
          </div>

          {/* 我方考生放榜明细 */}
          <div className="space-y-2 max-h-[240px] overflow-y-auto mb-5">
            {lastExamReport.results.map((r) => (
              <div
                key={r.characterId}
                className={`flex items-center justify-between p-2.5 rounded-lg border text-xs ${
                  r.passed
                    ? 'bg-emerald-950/30 border-emerald-500/40'
                    : 'bg-obsidian-900/70 border-obsidian-700'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-serif text-sm font-bold text-gold-100">{r.name}</span>
                  <span className="font-mono text-parchment-300">{r.score} 分</span>
                </div>
                <span
                  className={`font-bold px-2 py-0.5 rounded ${
                    r.rankTitle?.includes('状元')
                      ? 'bg-gold-400 text-obsidian-950'
                      : r.passed
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-obsidian-800 text-parchment-400'
                  }`}
                >
                  {r.passed ? `高中 ${r.rankTitle}` : '名落孙山（政治 +2）'}
                </span>
              </div>
            ))}
          </div>

          <button
            onClick={dismissExamReport}
            className="w-full py-2.5 rounded-xl font-serif font-bold text-sm bg-gradient-to-r from-gold-600 to-amber-500 hover:from-gold-500 hover:to-amber-400 text-obsidian-950"
          >
            收起杏榜 · 前往朝堂授职
          </button>
        </div>
      </div>
    );
  }

  // 3. 动态突发历史事件 / 仇敌报复事件
  if (activeEvent) {
    return (
      <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
        <div
          className={`max-w-xl w-full rounded-2xl p-6 border-2 shadow-2xl bg-gradient-to-b from-obsidian-800 via-obsidian-900 to-obsidian-950 ${
            activeEvent.isUrgent ? 'border-rose-500/70' : 'border-gold-400/60'
          }`}
        >
          <div className="flex items-start gap-3 mb-3">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border ${
                activeEvent.isUrgent
                  ? 'bg-rose-500/20 border-rose-400/60 text-rose-300'
                  : 'bg-gold-500/20 border-gold-400/50 text-gold-300'
              }`}
            >
              {activeEvent.isUrgent ? (
                <AlertTriangle className="w-6 h-6" />
              ) : (
                <ScrollText className="w-6 h-6" />
              )}
            </div>
            <div>
              <div className="text-xs text-gold-300 font-medium">{activeEvent.subtitle}</div>
              <h3 className="font-serif text-xl font-bold text-gold-100 mt-0.5">
                {activeEvent.title}
              </h3>
            </div>
          </div>

          <div className="gold-divider my-3" />

          <p className="text-sm text-parchment-200 leading-relaxed mb-5 bg-obsidian-950/60 rounded-xl p-3.5 border border-obsidian-700">
            {activeEvent.description}
          </p>

          <div className="space-y-2.5">
            {activeEvent.choices.map((choice, idx) => (
              <button
                key={choice.id}
                onClick={() => resolveEventChoice(choice.id)}
                className="w-full text-left p-3.5 rounded-xl bg-obsidian-900/95 hover:bg-gold-500/15 border border-gold-500/30 hover:border-gold-300/75 transition-all group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-serif text-sm font-bold text-gold-100 group-hover:text-gold-200">
                    {['一、', '二、', '三、'][idx] ?? ''} {choice.label}
                  </span>
                  {choice.costHint && (
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-950/70 border border-amber-500/35 text-amber-300 shrink-0">
                      {choice.costHint}
                    </span>
                  )}
                </div>
                <p className="text-xs text-parchment-300 mt-1.5 leading-snug">{choice.summary}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // 4. 新纪元盛世大结局祝贺弹窗
  if (eraVictoryAchieved && !eraVictoryDismissed) {
    return (
      <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="max-w-lg w-full rounded-2xl p-6 border-2 border-gold-300/80 shadow-gold-glow bg-gradient-to-b from-obsidian-800 to-obsidian-950 text-center">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gold-500/20 border border-gold-300/60 flex items-center justify-center mb-4">
            <Crown className="w-9 h-9 text-gold-300" />
          </div>
          <div className="text-xs font-mono tracking-widest text-gold-300 uppercase">
            NEW ERA ACHIEVED · 钱塘启新纪
          </div>
          <h3 className="font-serif text-2xl font-bold text-gold-100 mt-1">
            盛世新纪元：杭州贾氏变法大成！
          </h3>
          <p className="text-sm text-parchment-200 leading-relaxed mt-3 mb-5">
            在贾韬与杭州贾氏世代英才的引领下，大明彻底告别了旧理学垄断，开创男女平权入阁之千古先河，以蒸汽重工与钢铁火炮击溃多轮关外强敌，开启了属于科学、实业与宪政的东方新纪元！
          </p>
          <button
            onClick={dismissEraVictory}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl font-serif font-bold text-sm bg-gradient-to-r from-gold-600 via-gold-500 to-amber-400 text-obsidian-950 hover:brightness-110 transition-all"
          >
            <Sparkles className="w-4 h-4" />
            继续执掌贾氏 · 续写无尽盛世
          </button>
        </div>
      </div>
    );
  }

  return null;
};
