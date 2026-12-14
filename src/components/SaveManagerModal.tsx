import React, { useRef, useState } from 'react';
import {
  X,
  Save,
  Download,
  Upload,
  Trash2,
  FolderOpen,
  CheckCircle2,
} from 'lucide-react';
import {
  extractPureGameState,
  loadManualSaveSlots,
  persistManualSaveSlots,
  useGameStore,
} from '../store/useGameStore';
import { DIFFICULTY_CONFIG } from '../data/initialData';
import { SaveSlotSummary } from '../types/game';

interface SaveManagerModalProps {
  open: boolean;
  onClose: () => void;
  onLoaded?: () => void;
  onNotify: (msg: string, ok?: boolean) => void;
}

const SLOT_IDS = ['slot_1', 'slot_2', 'slot_3', 'slot_4', 'slot_5'];

export const SaveManagerModal: React.FC<SaveManagerModalProps> = ({
  open,
  onClose,
  onLoaded,
  onNotify,
}) => {
  const store = useGameStore();
  const [slots, setSlots] = useState<SaveSlotSummary[]>(() => loadManualSaveSlots());
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const refreshSlots = () => setSlots(loadManualSaveSlots());

  const handleSaveToSlot = (slotId: string) => {
    const pure = extractPureGameState(store);
    const entry: SaveSlotSummary = {
      slotId,
      savedAt: new Date().toLocaleString('zh-CN'),
      year: pure.year,
      quarter: pure.quarter,
      difficulty: pure.difficulty,
      familySilver: pure.familySilver,
      passedBills: pure.reformBills.filter((b) => b.passed).length,
      state: pure,
    };
    const next = [...slots.filter((s) => s.slotId !== slotId), entry];
    persistManualSaveSlots(next);
    refreshSlots();
    onNotify(`已保存至存档位 ${slotId.replace('slot_', '#')}！`, true);
  };

  const handleLoadSlot = (slot: SaveSlotSummary) => {
    const res = store.loadFromState(slot.state);
    onNotify(res.message, res.ok);
    if (res.ok) {
      onLoaded?.();
      onClose();
    }
  };

  const handleDeleteSlot = (slotId: string) => {
    const next = slots.filter((s) => s.slotId !== slotId);
    persistManualSaveSlots(next);
    refreshSlots();
    onNotify('已删除该手动存档位。', true);
  };

  const handleExportJson = () => {
    const json = store.exportSaveJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `新纪元世家变法_贾韬_${store.year}Q${store.quarter}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('已导出当前存档 JSON 文件到本地！', true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const res = store.importSaveJson(content);
      onNotify(res.message, res.ok);
      if (res.ok) {
        onLoaded?.();
        onClose();
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-2xl w-full imperial-panel rounded-2xl p-5 border-2 border-gold-400/55 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-gold-500/20">
          <div>
            <h3 className="font-serif text-lg font-bold text-gold-100 flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-gold-400" />
              存档管理中心（多槽位 & 本地导入导出）
            </h3>
            <p className="text-xs text-parchment-400 mt-0.5">
              系统每步操作均自动保存；您也可手动备份至 5 个独立槽位，或导出 `.json` 文件永久珍藏。
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-obsidian-800 hover:bg-obsidian-700 text-parchment-300"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 导出与导入操作栏 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 my-4">
          <button
            onClick={handleExportJson}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gold-500/20 hover:bg-gold-500/30 border border-gold-400/50 text-gold-100 text-xs font-bold transition-all"
          >
            <Download className="w-4 h-4 text-gold-300" />
            <span>导出当前存档为 .json 文件</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-teal-950/60 hover:bg-teal-900/70 border border-teal-400/50 text-teal-100 text-xs font-bold transition-all"
          >
            <Upload className="w-4 h-4 text-teal-300" />
            <span>从本地导入 .json 存档文件</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {/* 5 个手动存档槽 */}
        <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
          {SLOT_IDS.map((slotId, idx) => {
            const slot = slots.find((s) => s.slotId === slotId);
            return (
              <div
                key={slotId}
                className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-obsidian-900/90 border border-obsidian-700"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-obsidian-800 text-gold-300 border border-gold-500/25">
                      档位 #{idx + 1}
                    </span>
                    {slot ? (
                      <span className="font-serif text-sm font-bold text-gold-100">
                        {slot.year} 年 Q{slot.quarter} ·{' '}
                        {DIFFICULTY_CONFIG[slot.difficulty ?? 'standard'].label}
                      </span>
                    ) : (
                      <span className="text-xs text-parchment-400">空档位</span>
                    )}
                  </div>
                  {slot && (
                    <div className="text-[11px] font-mono text-parchment-400 mt-1 flex items-center gap-3">
                      <span>白银 {slot.familySilver.toLocaleString()} 两</span>
                      <span>变法 {slot.passedBills}/12</span>
                      <span>保存于 {slot.savedAt}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleSaveToSlot(slotId)}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-obsidian-800 hover:bg-gold-500/20 border border-gold-500/35 text-gold-200 text-xs"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>存入</span>
                  </button>
                  {slot && (
                    <>
                      <button
                        onClick={() => handleLoadSlot(slot)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/70 border border-emerald-500/40 text-emerald-200 text-xs"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>读取</span>
                      </button>
                      <button
                        onClick={() => handleDeleteSlot(slotId)}
                        className="p-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 border border-rose-500/35 text-rose-300"
                        title="删除此档位"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
