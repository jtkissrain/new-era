import React, { useState } from 'react';
import {
  Factory,
  FlaskConical,
  Lightbulb,
  CheckCircle2,
  ArrowUpCircle,
  UserCheck,
  Coins,
  Swords,
  PlusCircle,
  Store,
  GraduationCap,
  Repeat,
  Lock,
  Landmark,
} from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { getActiveBlueprints } from '../../data/customRegistry';
import {
  calculateQuarterlyProjection,
  getCharacterManagementEligibility,
  getEnterpriseUpgradeCost,
  isBlueprintUnlocked,
} from '../../engine/simulation';
import { EnterpriseCategory, StatKey, TechNode } from '../../types/game';

interface TechIndustryTabProps {
  onNotify: (msg: string, ok?: boolean) => void;
}

const STAT_CN: Record<StatKey, string> = {
  politics: '政治',
  economy: '经济',
  engineering: '工程',
  integrity: '廉洁',
};

const CAT_BADGE: Record<EnterpriseCategory, { label: string; icon: React.ComponentType<{ className?: string }>; cls: string }> = {
  factory: { label: '工厂', icon: Factory, cls: 'bg-amber-950/60 border-amber-500/40 text-amber-300' },
  shop: { label: '商铺', icon: Store, cls: 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300' },
  school: { label: '学校', icon: GraduationCap, cls: 'bg-teal-950/60 border-teal-500/40 text-teal-300' },
};

export const TechIndustryTab: React.FC<TechIndustryTabProps> = ({ onNotify }) => {
  const state = useGameStore();
  const proj = calculateQuarterlyProjection(state);

  const [techFilter, setTechFilter] = useState<'industrial' | 'ideology'>('industrial');
  const [eraFilter, setEraFilter] = useState<0 | 1 | 2 | 3 | 4 | 5>(0);
  const [showBuildDrawer, setShowBuildDrawer] = useState(false);
  const [buildCat, setBuildCat] = useState<EnterpriseCategory>('factory');

  const industrialTechs = state.techNodes.filter((t) => t.category === 'industrial');
  const ideologyTechs = state.techNodes.filter((t) => t.category === 'ideology');
  const displayedTechs = (techFilter === 'industrial' ? industrialTechs : ideologyTechs).filter(
    (t) => eraFilter === 0 || t.era === eraFilter
  );

  const activeIndSlot = state.activeResearch.industrial;
  const activeIdeoSlot = state.activeResearch.ideology;
  const activeIndNode = activeIndSlot
    ? state.techNodes.find((t) => t.id === activeIndSlot.techId)
    : null;
  const activeIdeoNode = activeIdeoSlot
    ? state.techNodes.find((t) => t.id === activeIdeoSlot.techId)
    : null;

  const canQueueTech = (tech: TechNode) => {
    if (tech.unlocked) return { ok: false, reason: '已研发' };
    if (state.activeResearch[tech.category]?.techId === tech.id) {
      return { ok: false, reason: '正在研发中' };
    }
    for (const pid of tech.prerequisites) {
      const pre = state.techNodes.find((t) => t.id === pid);
      if (!pre?.unlocked) {
        return { ok: false, reason: `前置：${pre?.name ?? pid}` };
      }
    }
    return { ok: true };
  };

  const frontierCost = 280 + state.repeatableLevels.frontierScience * 140;
  const armamentCost = 280 + state.repeatableLevels.precisionArmament * 140;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 h-full">
      {/* 左栏：24 节点双线四时代文明科技树 + 在研进度队列 + 后期循环科研 */}
      <div className="xl:col-span-6 imperial-card rounded-xl p-3.5 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div>
            <h3 className="font-serif text-sm font-bold text-gold-200 flex items-center gap-1.5">
              <FlaskConical className="w-4 h-4 text-teal-400" />
              双线五时代文明科技树（{state.techNodes.length}项）
            </h3>
            <p className="text-[11px] text-parchment-400">
              科研储备：<strong className="font-mono text-teal-300">{state.sciencePoints}</strong> 点 · 工业/思想双线可并行推进进度
            </p>
          </div>
          <div className="flex bg-obsidian-950 p-0.5 rounded-lg border border-obsidian-700">
            <button
              onClick={() => setTechFilter('industrial')}
              className={`px-2 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition-all ${
                techFilter === 'industrial'
                  ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40'
                  : 'text-parchment-400 hover:text-parchment-200'
              }`}
            >
              <Factory className="w-3.5 h-3.5" />
              工业 ({industrialTechs.filter((t) => t.unlocked).length}/{industrialTechs.length})
            </button>
            <button
              onClick={() => setTechFilter('ideology')}
              className={`px-2 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition-all ${
                techFilter === 'ideology'
                  ? 'bg-teal-500/25 text-teal-200 border border-teal-400/40'
                  : 'text-parchment-400 hover:text-parchment-200'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              思想 ({ideologyTechs.filter((t) => t.unlocked).length}/{ideologyTechs.length})
            </button>
          </div>
        </div>

        {/* 双线当前在研进度条 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2.5">
          <div className="bg-obsidian-950/75 rounded-lg p-2 border border-amber-500/25 text-[11px]">
            <div className="flex items-center justify-between text-amber-300">
              <span>工业研发槽</span>
              {activeIndSlot && activeIndNode && (
                <span className="font-mono">
                  {activeIndSlot.progress}/{activeIndNode.costScience}
                </span>
              )}
            </div>
            {activeIndSlot && activeIndNode ? (
              <>
                <div className="font-serif font-bold text-gold-100 truncate mt-0.5">
                  {activeIndNode.name}
                </div>
                <div className="w-full h-1.5 bg-obsidian-800 rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-gradient-to-r from-amber-600 to-yellow-400"
                    style={{
                      width: `${Math.min(100, (activeIndSlot.progress / activeIndNode.costScience) * 100)}%`,
                    }}
                  />
                </div>
              </>
            ) : (
              <div className="text-parchment-400 mt-0.5">空闲 · 请在下方点击立项</div>
            )}
          </div>

          <div className="bg-obsidian-950/75 rounded-lg p-2 border border-teal-500/25 text-[11px]">
            <div className="flex items-center justify-between text-teal-300">
              <span>思想研发槽</span>
              {activeIdeoSlot && activeIdeoNode && (
                <span className="font-mono">
                  {activeIdeoSlot.progress}/{activeIdeoNode.costScience}
                </span>
              )}
            </div>
            {activeIdeoSlot && activeIdeoNode ? (
              <>
                <div className="font-serif font-bold text-gold-100 truncate mt-0.5">
                  {activeIdeoNode.name}
                </div>
                <div className="w-full h-1.5 bg-obsidian-800 rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-gradient-to-r from-teal-600 to-emerald-400"
                    style={{
                      width: `${Math.min(100, (activeIdeoSlot.progress / activeIdeoNode.costScience) * 100)}%`,
                    }}
                  />
                </div>
              </>
            ) : (
              <div className="text-parchment-400 mt-0.5">空闲 · 请在下方点击立项</div>
            )}
          </div>
        </div>

        {/* 时代筛选 */}
        <div className="flex items-center gap-1 mb-2 flex-wrap">
          {[
            { v: 0, l: '全部时代' },
            { v: 1, l: '时代 I' },
            { v: 2, l: '时代 II' },
            { v: 3, l: '时代 III' },
            { v: 4, l: '时代 IV' },
            { v: 5, l: '时代 V' },
          ].map((e) => (
            <button
              key={e.v}
              onClick={() => setEraFilter(e.v as typeof eraFilter)}
              className={`px-2 py-0.5 rounded text-[11px] border ${
                eraFilter === e.v
                  ? 'bg-gold-500/20 border-gold-400/50 text-gold-200'
                  : 'bg-obsidian-900 border-obsidian-700 text-parchment-400'
              }`}
            >
              {e.l}
            </button>
          ))}
        </div>

        {/* 科技节点列表 + 底部循环科研 */}
        <div className="space-y-2 overflow-y-auto pr-1 flex-1">
          {displayedTechs.map((tech) => {
            const check = canQueueTech(tech);
            const inProgress = state.activeResearch[tech.category]?.techId === tech.id;
            const prereqNames = tech.prerequisites.map(
              (pid) => state.techNodes.find((t) => t.id === pid)?.name ?? pid
            );

            return (
              <div
                key={tech.id}
                className={`rounded-xl p-2.5 border transition-all ${
                  tech.unlocked
                    ? 'bg-emerald-950/25 border-emerald-500/40'
                    : inProgress
                      ? 'bg-teal-950/35 border-teal-400/70 shadow-gold-sm'
                      : check.ok
                        ? 'bg-obsidian-900/95 border-gold-400/45'
                        : 'bg-obsidian-950/65 border-obsidian-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-obsidian-800 border border-gold-500/25 text-gold-300 font-mono">
                        {tech.eraLabel}
                      </span>
                      <h4 className="font-serif text-sm font-bold text-gold-100">{tech.name}</h4>
                      <span className="text-[10px] font-mono text-teal-300">
                        总需 {tech.costScience} 科
                      </span>
                    </div>
                    {prereqNames.length > 0 && (
                      <div className="text-[10px] text-parchment-400 mt-0.5">
                        前置：{prereqNames.join(' + ')}
                      </div>
                    )}
                  </div>

                  {tech.unlocked ? (
                    <span className="flex items-center gap-1 text-xs text-emerald-400 font-medium shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      已成
                    </span>
                  ) : inProgress ? (
                    <span className="text-[11px] px-2 py-1 rounded bg-teal-500/20 border border-teal-400/50 text-teal-200 font-mono shrink-0">
                      研发中
                    </span>
                  ) : (
                    <button
                      disabled={!check.ok}
                      onClick={() => {
                        const res = state.startTechResearch(tech.id);
                        onNotify(res.message, res.ok);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium shrink-0 border transition-all ${
                        check.ok
                          ? 'bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-500 hover:to-emerald-500 text-white border-teal-300/50'
                          : 'bg-obsidian-800 border-obsidian-600 text-parchment-400 cursor-not-allowed'
                      }`}
                    >
                      {check.ok ? '立项研发' : check.reason}
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-parchment-300 mt-1.5 leading-relaxed">
                  {tech.effects.description}
                </p>
              </div>
            );
          })}

          {/* 后期防溢出：循环前沿科研 */}
          <div className="rounded-xl p-3 bg-obsidian-950/85 border border-gold-500/30 space-y-2 mt-2">
            <div className="text-xs font-serif font-bold text-gold-200 flex items-center gap-1.5">
              <Repeat className="w-3.5 h-3.5 text-gold-400" />
              循环前沿科研（消化富余科研点）
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                onClick={() => {
                  const res = state.investRepeatableResearch('frontierScience');
                  onNotify(res.message, res.ok);
                }}
                className="text-left p-2 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 border border-teal-500/35 text-[11px]"
              >
                <div className="flex justify-between font-bold text-teal-200">
                  <span>前沿格物 Lv.{state.repeatableLevels.frontierScience}</span>
                  <span className="font-mono">-{frontierCost}科</span>
                </div>
                <div className="text-parchment-400 mt-0.5">全产业 +4% · 科研 +5%</div>
              </button>

              <button
                onClick={() => {
                  const res = state.investRepeatableResearch('precisionArmament');
                  onNotify(res.message, res.ok);
                }}
                className="text-left p-2 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 border border-rose-500/35 text-[11px]"
              >
                <div className="flex justify-between font-bold text-rose-200">
                  <span>精密兵工 Lv.{state.repeatableLevels.precisionArmament}</span>
                  <span className="font-mono">-{armamentCost}科</span>
                </div>
                <div className="text-parchment-400 mt-0.5">战力 +38 · 每季战力 +6</div>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 右栏：杭州自建工厂 / 商铺 / 学校管理 */}
      <div className="xl:col-span-6 imperial-card rounded-xl p-3.5 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div>
            <h3 className="font-serif text-sm font-bold text-gold-200 flex items-center gap-1.5">
              <Factory className="w-4 h-4 text-amber-400" />
              杭州贾氏产业（自建工厂 / 商铺 / 学校）
            </h3>
            <p className="text-[11px] text-parchment-400">
              管理槽位：<strong className="font-mono text-gold-200">{state.enterprises.length}/{proj.maxEnterpriseSlots}</strong> · 无单独维护费（净利直显，人力计入家族开支）
            </p>
          </div>
          <button
            onClick={() => setShowBuildDrawer((v) => !v)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-amber-600/80 to-gold-600/80 hover:from-amber-500 hover:to-gold-500 text-obsidian-950 border border-gold-300/60"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>{showBuildDrawer ? '收起建造蓝图' : '自建工厂 / 商铺 / 学校'}</span>
          </button>
        </div>

        {/* 自建产业蓝图抽屉 */}
        {showBuildDrawer && (
          <div className="mb-3 p-3 rounded-xl bg-obsidian-950/90 border border-gold-400/40 space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-1.5">
                {(['factory', 'shop', 'school'] as EnterpriseCategory[]).map((cat) => {
                  const meta = CAT_BADGE[cat];
                  const Icon = meta.icon;
                  return (
                    <button
                      key={cat}
                      onClick={() => setBuildCat(cat)}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs border ${
                        buildCat === cat
                          ? 'bg-gold-500/25 border-gold-300 text-gold-100 font-bold'
                          : 'bg-obsidian-900 border-obsidian-700 text-parchment-400'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{meta.label}</span>
                    </button>
                  );
                })}
              </div>
              <span className="text-[10px] text-parchment-400">
                同类多建有市场饱和递减，建议均衡布局
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[240px] overflow-y-auto pr-1">
              {getActiveBlueprints().filter((bp) => bp.category === buildCat).map((bp) => {
                const unlocked = isBlueprintUnlocked(bp, state);
                const canAfford = state.familySilver >= bp.buildCost;
                const hasSlot = state.enterprises.length < proj.maxEnterpriseSlots;
                return (
                  <div
                    key={bp.id}
                    className={`p-2.5 rounded-lg border ${
                      unlocked
                        ? 'bg-obsidian-900/95 border-gold-500/25'
                        : 'bg-obsidian-950/60 border-obsidian-800 opacity-70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <span className="font-serif text-xs font-bold text-gold-100">{bp.name}</span>
                      <span className="font-mono text-[11px] text-amber-300 shrink-0">
                        {bp.buildCost}两
                      </span>
                    </div>
                    <p className="text-[10px] text-parchment-400 mt-1 leading-snug">
                      {bp.description}
                    </p>
                    <div className="flex items-center justify-between mt-2 text-[10px] font-mono">
                      <span className="text-parchment-300">
                        {bp.baseIncome > 0 ? `银+${bp.baseIncome} ` : ''}
                        {bp.baseScienceOutput > 0 ? `科+${bp.baseScienceOutput} ` : ''}
                        {bp.baseMilitaryOutput > 0 ? `战+${bp.baseMilitaryOutput} ` : ''}
                        {bp.studentCapacityBonus ? `生+${bp.studentCapacityBonus}` : ''}
                      </span>
                      <button
                        disabled={!unlocked || !canAfford || !hasSlot}
                        onClick={() => {
                          const res = state.buildEnterprise(bp.id);
                          onNotify(res.message, res.ok);
                        }}
                        className={`px-2 py-1 rounded text-[11px] font-bold border ${
                          unlocked && canAfford && hasSlot
                            ? 'bg-emerald-600/80 hover:bg-emerald-500 text-white border-emerald-300/50'
                            : 'bg-obsidian-800 border-obsidian-700 text-parchment-400 cursor-not-allowed flex items-center gap-0.5'
                        }`}
                      >
                        {!unlocked && <Lock className="w-2.5 h-2.5" />}
                        <span>
                          {!unlocked ? '缺科技' : !hasSlot ? '槽位满' : !canAfford ? '银不足' : '动工兴建'}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 已建成产业列表 */}
        <div className="space-y-2.5 overflow-y-auto pr-1 flex-1">
          {state.enterprises.map((ent) => {
            const detail = proj.enterpriseDetails[ent.id] ?? {
              income: 0,
              science: 0,
              military: 0,
              political: 0,
              managerBonusPct: 0,
              saturationPct: 100,
            };
            const upgradeCost = getEnterpriseUpgradeCost(ent);
            const currentManager = state.characters.find((c) => c.id === ent.managerId);
            const catMeta = CAT_BADGE[ent.category];
            const CatIcon = catMeta.icon;

            return (
              <div
                key={ent.id}
                className="rounded-xl p-3 border bg-obsidian-900/90 border-gold-500/25"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded border flex items-center gap-1 ${catMeta.cls}`}>
                        <CatIcon className="w-3 h-3" />
                        {catMeta.label}
                      </span>
                      <h4 className="font-serif text-sm font-bold text-gold-100">{ent.name}</h4>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gold-500/20 border border-gold-400/35 text-gold-200">
                        Lv.{ent.level}/{ent.maxLevel}
                      </span>
                      {detail.saturationPct < 100 && (
                        <span className="text-[10px] font-mono text-amber-400">
                          饱和度 {detail.saturationPct}%
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-parchment-400 mt-1">{ent.description}</p>
                  </div>

                  <button
                    disabled={ent.level >= ent.maxLevel || state.familySilver < upgradeCost}
                    onClick={() => {
                      const res = state.upgradeEnterprise(ent.id);
                      onNotify(res.message, res.ok);
                    }}
                    className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium shrink-0 border transition-all ${
                      ent.level >= ent.maxLevel
                        ? 'bg-obsidian-800 border-obsidian-700 text-emerald-400 cursor-default'
                        : state.familySilver >= upgradeCost
                          ? 'bg-amber-600/25 hover:bg-amber-600/40 border-amber-400/50 text-amber-200'
                          : 'bg-obsidian-800 border-obsidian-700 text-parchment-400 cursor-not-allowed'
                    }`}
                  >
                    <ArrowUpCircle className="w-3.5 h-3.5" />
                    <span>
                      {ent.level >= ent.maxLevel ? '已满级' : `扩建 (-${upgradeCost}两)`}
                    </span>
                  </button>
                </div>

                {/* 产出实时明细 */}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 bg-obsidian-950/70 rounded-lg px-2.5 py-1.5 border border-obsidian-800 text-xs font-mono">
                  <span className="flex items-center gap-1 text-amber-200">
                    <Coins className="w-3.5 h-3.5 text-amber-400" />
                    净利 +{detail.income}两
                  </span>
                  <span className="flex items-center gap-1 text-teal-200">
                    <FlaskConical className="w-3.5 h-3.5 text-teal-400" />
                    +{detail.science}科
                  </span>
                  {detail.military > 0 && (
                    <span className="flex items-center gap-1 text-emerald-300">
                      <Swords className="w-3.5 h-3.5 text-rose-400" />
                      +{detail.military}战力
                    </span>
                  )}
                  {detail.political > 0 && (
                    <span className="flex items-center gap-1 text-purple-300">
                      <Landmark className="w-3.5 h-3.5 text-purple-400" />
                      +{detail.political}威望
                    </span>
                  )}
                </div>

                {/* 主理人委派 */}
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs text-parchment-300">
                    <UserCheck className="w-3.5 h-3.5 text-gold-400" />
                    <span>主理人({STAT_CN[ent.primaryStat]})：</span>
                    <span
                      className={`font-mono text-[11px] ${
                        currentManager ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      ({detail.managerBonusPct >= 0 ? '+' : ''}
                      {detail.managerBonusPct}%)
                    </span>
                  </div>

                  <select
                    value={ent.managerId ?? ''}
                    onChange={(e) => {
                      const val = e.target.value || undefined;
                      const res = state.assignEnterpriseManager(ent.id, val);
                      onNotify(res.message, res.ok);
                    }}
                    className="bg-obsidian-950 border border-gold-500/35 rounded-lg px-2.5 py-1 text-xs text-gold-100 focus:outline-none focus:border-gold-300 max-w-[240px]"
                  >
                    <option value="">-- 暂不委派 (效率折损) --</option>
                    {state.characters.map((c) => {
                      const elig = getCharacterManagementEligibility(c, ent, state.reformBills);
                      const isCurrent = c.id === ent.managerId;
                      return (
                        <option key={c.id} value={c.id} disabled={!elig.eligible && !isCurrent}>
                          {c.name} ({STAT_CN[ent.primaryStat]} {c.stats[ent.primaryStat]})
                          {!elig.eligible
                            ? ` [${elig.reason}]`
                            : isCurrent
                              ? ' [在任]'
                              : ''}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
