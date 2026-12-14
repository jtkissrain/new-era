import React from 'react';
import {
  Calendar,
  Coins,
  FlaskConical,
  Landmark,
  ShieldAlert,
  Play,
  FolderOpen,
  Home,
  Swords,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import {
  calculateQuarterlyProjection,
  getMingEraLabel,
  getQuarterName,
} from '../engine/simulation';
import { DIFFICULTY_CONFIG } from '../data/initialData';
import { AnimatedNumber } from './AnimatedNumber';

interface TopStatusBarProps {
  onOpenTitle: () => void;
  onOpenSaves: () => void;
}

export const TopStatusBar: React.FC<TopStatusBarProps> = ({ onOpenTitle, onOpenSaves }) => {
  const state = useGameStore();
  const projection = calculateQuarterlyProjection(state);

  const yearsLeft = Math.max(0, state.borderThreat.nextInvasionYear - state.year);
  const powerRatio = Math.min(
    100,
    Math.round((state.borderThreat.militaryPower / Math.max(1, state.borderThreat.level)) * 100)
  );
  const isDefenseSafe = state.borderThreat.militaryPower >= state.borderThreat.level;

  return (
    <header className="imperial-panel border-b border-gold-500/30 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0 z-20">
      {/* 左侧：游戏徽标、杭州贾氏与年份季度 */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenTitle}
          title="返回开始界面"
          className="w-10 h-10 rounded-lg bg-gradient-to-br from-gold-400/25 via-gold-600/20 to-obsidian-900 border border-gold-400/50 hover:border-gold-300 flex items-center justify-center shadow-gold-sm transition-all"
        >
          <Landmark className="w-5 h-5 text-gold-300" />
        </button>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-serif text-base sm:text-lg font-bold tracking-wider text-gold-200 leading-none">
              新纪元：世家变法
            </h1>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-gold-500/15 border border-gold-500/30 text-gold-300 font-medium">
              杭州贾氏 · 贾韬
            </span>
            <span className="hidden xl:inline text-[10px] px-1.5 py-0.5 rounded bg-obsidian-800 border border-obsidian-600 text-parchment-300">
              {DIFFICULTY_CONFIG[state.difficulty ?? 'standard'].label.split('（')[0]}
            </span>
          </div>
          <div className="flex items-center gap-2 mt-1 text-xs text-parchment-300">
            <Calendar className="w-3.5 h-3.5 text-gold-400" />
            <span className="font-serif text-gold-100">{getMingEraLabel(state.year)}</span>
            <span className="text-parchment-400">·</span>
            <span className="font-mono text-parchment-200">
              {state.year} 年 {getQuarterName(state.quarter)}
            </span>
          </div>
        </div>
      </div>

      {/* 中间：四大核心资源仪表 */}
      <div className="flex flex-wrap items-center gap-2">
        {/* 白银 */}
        <div className="bg-obsidian-900/90 border border-gold-500/25 rounded-lg px-3 py-1.5 min-w-[144px]">
          <div className="flex items-center justify-between text-[11px] text-parchment-400">
            <span className="flex items-center gap-1">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              家族白银
            </span>
            <span
              className={`font-mono font-medium ${
                projection.silverNet >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {projection.silverNet >= 0 ? '+' : ''}
              {projection.silverNet}/季
            </span>
          </div>
          <div className="text-base font-bold text-amber-200 font-mono mt-0.5">
            <AnimatedNumber value={state.familySilver} suffix=" 两" />
          </div>
        </div>

        {/* 科研点数 */}
        <div className="bg-obsidian-900/90 border border-teal-500/25 rounded-lg px-3 py-1.5 min-w-[132px]">
          <div className="flex items-center justify-between text-[11px] text-parchment-400">
            <span className="flex items-center gap-1">
              <FlaskConical className="w-3.5 h-3.5 text-teal-400" />
              科研储备
            </span>
            <span className="font-mono font-medium text-teal-400">
              +{projection.scienceNet}/季
            </span>
          </div>
          <div className="text-base font-bold text-teal-200 font-mono mt-0.5">
            <AnimatedNumber value={state.sciencePoints} suffix=" 点" />
          </div>
        </div>

        {/* 政治声望 */}
        <div className="bg-obsidian-900/90 border border-purple-500/25 rounded-lg px-3 py-1.5 min-w-[132px]">
          <div className="flex items-center justify-between text-[11px] text-parchment-400">
            <span className="flex items-center gap-1">
              <Landmark className="w-3.5 h-3.5 text-purple-400" />
              朝堂声望
            </span>
            <span
              className={`font-mono font-medium ${
                projection.politicalNet >= 0 ? 'text-purple-300' : 'text-rose-400'
              }`}
            >
              {projection.politicalNet >= 0 ? '+' : ''}
              {projection.politicalNet}/季
            </span>
          </div>
          <div className="text-base font-bold text-purple-200 font-mono mt-0.5">
            <AnimatedNumber value={state.politicalCapital} suffix=" 威" />
          </div>
        </div>

        {/* 异族入侵倒计时与国防战力对比 */}
        <div
          className={`bg-obsidian-900/90 border rounded-lg px-3 py-1.5 min-w-[216px] ${
            isDefenseSafe ? 'border-emerald-500/35' : 'border-rose-500/40'
          }`}
          title={`关外局势：${state.borderThreat.tribalStatus}；常备军饷：-${projection.militaryUpkeep}两/季`}
        >
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1 text-parchment-300">
              {isDefenseSafe ? (
                <Swords className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <ShieldAlert className="w-3.5 h-3.5 text-rose-400 animate-pulse" />
              )}
              <span>
                南侵：
                <strong className={yearsLeft <= 2 ? 'text-rose-400' : 'text-gold-200'}>
                  {yearsLeft} 年后
                </strong>
                <span className="text-parchment-400 ml-1">({state.borderThreat.nextInvasionYear})</span>
              </span>
            </span>
            <span className="text-[10px] font-mono text-amber-300">
              饷-{projection.militaryUpkeep}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs font-mono mt-0.5">
            <span className={isDefenseSafe ? 'text-emerald-300 font-bold' : 'text-amber-300 font-bold'}>
              我方 <AnimatedNumber value={state.borderThreat.militaryPower} />
            </span>
            <span className="text-parchment-400 text-[10px]">VS</span>
            <span className="text-rose-300 font-bold">铁骑 {state.borderThreat.level}</span>
          </div>
          <div className="w-full h-1.5 bg-obsidian-700 rounded-full overflow-hidden mt-1">
            <div
              className={`h-full transition-all duration-500 rounded-full ${
                isDefenseSafe
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-300'
                  : 'bg-gradient-to-r from-rose-600 to-amber-400'
              }`}
              style={{ width: `${powerRatio}%` }}
            />
          </div>
        </div>
      </div>

      {/* 右侧：主菜单、存档中心与【推进下一季度】主按钮 */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={onOpenTitle}
          title="返回开始界面"
          className="p-2 rounded-lg bg-obsidian-800 hover:bg-obsidian-700 border border-obsidian-600 text-parchment-300 hover:text-gold-200 transition-colors"
        >
          <Home className="w-4 h-4" />
        </button>

        <button
          onClick={onOpenSaves}
          title="多槽位存档 / 导出与导入 JSON"
          className="flex items-center gap-1 px-2.5 py-2 rounded-lg bg-obsidian-800 hover:bg-obsidian-700 border border-gold-500/30 text-parchment-200 hover:text-gold-200 text-xs transition-colors"
        >
          <FolderOpen className="w-3.5 h-3.5 text-gold-400" />
          <span className="hidden sm:inline">存档</span>
        </button>

        <button
          onClick={() => state.advanceQuarter()}
          disabled={Boolean(state.activeEvent)}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-serif font-bold text-sm tracking-wide transition-all ${
            state.activeEvent
              ? 'bg-obsidian-700 text-parchment-400 cursor-not-allowed border border-obsidian-600'
              : 'bg-gradient-to-r from-gold-600 via-gold-500 to-amber-500 hover:from-gold-500 hover:to-amber-400 text-obsidian-950 shadow-gold-glow active:scale-[0.98] border border-gold-200/60'
          }`}
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{state.activeEvent ? '请先处理事件' : '推进下一季度'}</span>
        </button>
      </div>
    </header>
  );
};
