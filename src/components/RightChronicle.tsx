import React, { useState } from 'react';
import {
  Scroll,
  Coins,
  Swords,
  Users,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { ChronicleCategory, ChronicleEntry } from '../types/game';

const CATEGORY_META: Record<
  ChronicleCategory,
  { label: string; icon: React.ComponentType<{ className?: string }>; color: string }
> = {
  reform: { label: '变法', icon: Sparkles, color: 'text-gold-300' },
  economy: { label: '经济', icon: Coins, color: 'text-amber-300' },
  character: { label: '人物', icon: Users, color: 'text-teal-300' },
  military: { label: '边防', icon: Swords, color: 'text-rose-400' },
  event: { label: '时事', icon: BookOpen, color: 'text-purple-300' },
  system: { label: '纪元', icon: Scroll, color: 'text-gold-200' },
};

export const RightChronicle: React.FC = () => {
  const chronicle = useGameStore((s) => s.chronicle);
  const [filter, setFilter] = useState<'all' | ChronicleCategory>('all');

  const items =
    filter === 'all' ? chronicle : chronicle.filter((c) => c.category === filter);

  const getToneClasses = (tone: ChronicleEntry['tone']) => {
    switch (tone) {
      case 'gold':
        return 'border-gold-400/45 bg-gold-500/10';
      case 'positive':
        return 'border-emerald-500/35 bg-emerald-950/20';
      case 'negative':
        return 'border-rose-500/40 bg-rose-950/25';
      default:
        return 'border-obsidian-700 bg-obsidian-900/75';
    }
  };

  return (
    <aside className="w-full lg:w-[295px] xl:w-[325px] shrink-0 imperial-panel rounded-xl p-3.5 flex flex-col max-h-[420px] lg:max-h-none">
      <div className="flex items-center justify-between mb-2">
        <h2 className="font-serif text-sm font-bold text-gold-200 flex items-center gap-1.5">
          <Scroll className="w-4 h-4 text-gold-400" />
          大明编年史与时事流
        </h2>
        <span className="text-[10px] font-mono text-parchment-400">共 {chronicle.length} 卷</span>
      </div>

      {/* 分类过滤 */}
      <div className="flex flex-wrap gap-1 mb-2.5 pb-2 border-b border-gold-500/15">
        {[
          { id: 'all', label: '全部' },
          { id: 'reform', label: '变法' },
          { id: 'economy', label: '经济' },
          { id: 'character', label: '人物' },
          { id: 'military', label: '边防' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id as typeof filter)}
            className={`px-2 py-0.5 rounded text-[11px] transition-colors ${
              filter === f.id
                ? 'bg-gold-500/25 text-gold-200 border border-gold-400/40'
                : 'bg-obsidian-900 text-parchment-400 hover:text-parchment-200 border border-obsidian-700'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* 事件流卡片 */}
      <div className="space-y-2 overflow-y-auto pr-1 flex-1">
        {items.length === 0 ? (
          <div className="text-center text-xs text-parchment-400 py-8">该分类暂无史书记载</div>
        ) : (
          items.map((entry) => {
            const meta = CATEGORY_META[entry.category];
            const Icon = meta.icon;
            return (
              <article
                key={entry.id}
                className={`rounded-lg p-2.5 border transition-colors ${getToneClasses(entry.tone)}`}
              >
                <div className="flex items-center justify-between gap-2 text-[10px] mb-1">
                  <span className={`flex items-center gap-1 font-medium ${meta.color}`}>
                    <Icon className="w-3 h-3" />
                    {meta.label}
                  </span>
                  <span className="font-mono text-parchment-400">
                    {entry.year} · Q{entry.quarter}
                  </span>
                </div>
                <h4 className="font-serif text-xs font-bold text-gold-100 leading-snug">
                  {entry.title}
                </h4>
                <p className="text-[11px] text-parchment-300 mt-1 leading-relaxed">
                  {entry.detail}
                </p>
              </article>
            );
          })
        )}
      </div>
    </aside>
  );
};
