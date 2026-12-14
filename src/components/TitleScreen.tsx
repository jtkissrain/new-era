import React, { useState } from 'react';
import {
  Landmark,
  Play,
  PlusCircle,
  FolderOpen,
  Wrench,
  Sparkles,
  Shield,
  Flame,
  Crown,
} from 'lucide-react';
import { DIFFICULTY_CONFIG } from '../data/initialData';
import { useGameStore } from '../store/useGameStore';
import { DifficultyLevel } from '../types/game';
import { getMingEraLabel } from '../engine/simulation';

interface TitleScreenProps {
  onEnterGame: () => void;
  onOpenSaveModal: () => void;
  onOpenLocalStudio?: () => void;
  onNotify: (msg: string, ok?: boolean) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onEnterGame,
  onOpenSaveModal,
  onOpenLocalStudio,
  onNotify,
}) => {
  const state = useGameStore();
  const [selectedDiff, setSelectedDiff] = useState<DifficultyLevel>(state.difficulty ?? 'standard');
  const [showNewGamePicker, setShowNewGamePicker] = useState(false);

  const hasProgress =
    state.year > 1580 || state.quarter > 1 || state.chronicle.length > 2;

  return (
    <div className="min-h-screen w-full bg-[#07090e] text-parchment-100 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* 暗金背景径向辉光 */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 28%, rgba(207,164,76,0.14) 0%, rgba(15,18,25,0.6) 45%, rgba(7,9,14,1) 85%)',
        }}
      />

      <div className="relative z-10 max-w-3xl w-full imperial-panel rounded-2xl p-6 sm:p-10 border border-gold-400/45 shadow-2xl">
        {/* 顶部徽章与主标题 */}
        <div className="text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-500/15 border border-gold-400/40 text-gold-300 text-xs font-mono tracking-widest mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            <span>万历八年 · 浙江杭州 · 2.0 战略重制版</span>
          </div>

          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-gold-400/30 via-gold-600/20 to-obsidian-950 border border-gold-300/60 flex items-center justify-center shadow-gold-glow mb-4">
            <Landmark className="w-9 h-9 text-gold-200" />
          </div>

          <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-gold-100 via-gold-300 to-amber-200">
            新纪元：世家变法
          </h1>
          <p className="font-serif text-sm sm:text-base text-parchment-300 mt-3 max-w-xl mx-auto leading-relaxed">
            穿越明朝万历八年，执掌杭州百年勋贵<strong className="text-gold-200">贾氏</strong>家主<strong className="text-gold-200">贾韬</strong>。
            兴建钱塘近代工厂商学、培育两浙寒门与巾帼才俊、角逐年度春闱进士状元、以工业钢铁炮火碾压关外铁骑！
          </p>
        </div>

        <div className="gold-divider my-6" />

        {/* 主操作按钮区 */}
        {!showNewGamePicker ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto">
            <button
              onClick={onEnterGame}
              className="sm:col-span-2 flex items-center justify-between px-5 py-3.5 rounded-xl bg-gradient-to-r from-gold-600 via-gold-500 to-amber-500 hover:from-gold-500 hover:to-amber-400 text-obsidian-950 font-serif font-bold text-base shadow-gold-glow transition-all active:scale-[0.99] border border-gold-200/70"
            >
              <span className="flex items-center gap-2.5">
                <Play className="w-5 h-5 fill-current" />
                <span>{hasProgress ? '继续上次变法征程' : '踏入杭州 · 执掌贾氏'}</span>
              </span>
              <span className="text-xs font-mono bg-obsidian-950/20 px-2.5 py-1 rounded-lg">
                {getMingEraLabel(state.year)} · {state.year} Q{state.quarter}
              </span>
            </button>

            <button
              onClick={() => setShowNewGamePicker(true)}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-obsidian-900/90 hover:bg-obsidian-800 border border-gold-500/35 hover:border-gold-300/60 text-gold-100 font-serif font-bold text-sm transition-all"
            >
              <PlusCircle className="w-4 h-4 text-gold-400" />
              <span>开启新纪元（选择难度）</span>
            </button>

            <button
              onClick={onOpenSaveModal}
              className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-obsidian-900/90 hover:bg-obsidian-800 border border-teal-500/35 hover:border-teal-400/60 text-teal-100 font-serif font-bold text-sm transition-all"
            >
              <FolderOpen className="w-4 h-4 text-teal-400" />
              <span>多槽位读档 / 导入导出</span>
            </button>

            {onOpenLocalStudio && (
              <button
                onClick={onOpenLocalStudio}
                className="sm:col-span-2 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-obsidian-950/80 hover:bg-obsidian-900 border border-gold-500/35 hover:border-gold-300/60 text-gold-200 text-xs font-medium transition-all"
              >
                <Wrench className="w-3.5 h-3.5 text-gold-400" />
                <span>本地自定义创世工坊（人物 / 科技 / 官职 / 2:3立绘 / BGM音乐）</span>
              </button>
            )}
          </div>
        ) : (
          /* 新开局难度选择面板 */
          <div className="space-y-4">
            <div className="text-center font-serif text-base font-bold text-gold-200">
              请选择变法难度 · 开启 1580 年杭州新档
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(['standard', 'hard', 'epic'] as DifficultyLevel[]).map((lvl) => {
                const cfg = DIFFICULTY_CONFIG[lvl];
                const active = selectedDiff === lvl;
                const Icon = lvl === 'standard' ? Shield : lvl === 'hard' ? Flame : Crown;
                return (
                  <button
                    key={lvl}
                    onClick={() => setSelectedDiff(lvl)}
                    className={`text-left p-3.5 rounded-xl border transition-all ${
                      active
                        ? 'bg-gold-500/20 border-gold-300 shadow-gold-sm'
                        : 'bg-obsidian-900/80 border-obsidian-700 hover:border-gold-500/40'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-serif text-sm font-bold text-gold-100">
                      <Icon
                        className={`w-4 h-4 ${
                          lvl === 'standard'
                            ? 'text-emerald-400'
                            : lvl === 'hard'
                              ? 'text-amber-400'
                              : 'text-rose-400'
                        }`}
                      />
                      <span>{cfg.label}</span>
                    </div>
                    <p className="text-[11px] text-parchment-300 mt-1.5 leading-relaxed">
                      {cfg.subtitle}
                    </p>
                    <div className="mt-2.5 pt-2 border-t border-obsidian-700/80 text-[10px] font-mono text-parchment-400 space-y-0.5">
                      <div>初始白银：{cfg.initialSilver} 两</div>
                      <div>初始外敌威胁：{cfg.initialThreatLevel}</div>
                      <div>开销倍率：×{cfg.expenseMult}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                onClick={() => setShowNewGamePicker(false)}
                className="px-4 py-2 rounded-lg bg-obsidian-800 hover:bg-obsidian-700 border border-obsidian-600 text-xs text-parchment-200"
              >
                返回上级
              </button>
              <button
                onClick={() => {
                  state.startNewGame(selectedDiff);
                  onNotify(`已开启【${DIFFICULTY_CONFIG[selectedDiff].label}】杭州新征程！`, true);
                  onEnterGame();
                }}
                className="px-6 py-2 rounded-lg bg-gradient-to-r from-gold-600 to-amber-500 hover:from-gold-500 hover:to-amber-400 text-obsidian-950 font-serif font-bold text-sm shadow-gold-sm"
              >
                确认开局（覆盖自动存档）
              </button>
            </div>
          </div>
        )}

        {/* 底部版本亮点 */}
        <div className="mt-7 pt-4 border-t border-gold-500/15 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[11px] text-parchment-400">
          <div>34 项五时代双线科技</div>
          <div>万历 15 席杭州至内阁官制</div>
          <div>12 项三轨变法 · 招贤榜</div>
          <div>婚配赐婚光环 · 自动生子</div>
        </div>
      </div>
    </div>
  );
};
