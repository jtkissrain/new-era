import React, { useCallback, useRef, useState } from 'react';
import { Users, Factory, ScrollText, Landmark, CheckCircle2, AlertCircle } from 'lucide-react';
import { TitleScreen } from './components/TitleScreen';
import { SaveManagerModal } from './components/SaveManagerModal';
import { TopStatusBar } from './components/TopStatusBar';
import { LeftMacroSidebar } from './components/LeftMacroSidebar';
import { RightChronicle } from './components/RightChronicle';
import { EventModal } from './components/EventModal';
import { FamilyTab } from './components/tabs/FamilyTab';
import { TechIndustryTab } from './components/tabs/TechIndustryTab';
import { ReformTab } from './components/tabs/ReformTab';
import { CourtTab } from './components/tabs/CourtTab';

type TabKey = 'family' | 'tech' | 'reform' | 'court';

type LocalStudioHostComponent = React.ComponentType<{
  studioOpen: boolean;
  onOpenStudio: () => void;
  onCloseStudio: () => void;
  onNotify: (msg: string, ok?: boolean) => void;
}>;

// 可选探测本地独占工坊模块（该目录在 .gitignore 中，上传 GitHub 后自动为空对象且零报错）
const localStudioModules = import.meta.glob<{ LocalStudioHost?: LocalStudioHostComponent }>(
  './local-studio/LocalStudioHost.tsx',
  { eager: true }
);
const LocalStudioHost = Object.values(localStudioModules)[0]?.LocalStudioHost;

const TABS: {
  key: TabKey;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { key: 'family', label: '家族与门生培养', subtitle: '族谱 · 招贤 · 婚配 · 春闱', icon: Users },
  { key: 'tech', label: '科技与工商业', subtitle: '34项科技 · 自建工商学', icon: Factory },
  { key: 'reform', label: '思潮启蒙与变法', subtitle: '三轨12项法案 · 议政', icon: ScrollText },
  { key: 'court', label: '万历官职任命', subtitle: '杭州 · 浙省 · 六部15席', icon: Landmark },
];

export default function App() {
  const [screen, setScreen] = useState<'title' | 'game'>('title');
  const [activeTab, setActiveTab] = useState<TabKey>('family');
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [localStudioOpen, setLocalStudioOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; ok: boolean } | null>(null);
  const timerRef = useRef<number | null>(null);

  const handleNotify = useCallback((message: string, ok = true) => {
    setToast({ message, ok });
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3600);
  }, []);

  return (
    <>
      {toast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[60] pointer-events-none">
          <div
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border shadow-2xl text-xs font-medium backdrop-blur-md ${
              toast.ok
                ? 'bg-emerald-950/90 border-emerald-400/60 text-emerald-100'
                : 'bg-rose-950/90 border-rose-400/60 text-rose-100'
            }`}
          >
            {toast.ok ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {screen === 'title' ? (
        <TitleScreen
          onEnterGame={() => setScreen('game')}
          onOpenSaveModal={() => setSaveModalOpen(true)}
          onOpenLocalStudio={LocalStudioHost ? () => setLocalStudioOpen(true) : undefined}
          onNotify={handleNotify}
        />
      ) : (
        <div className="min-h-screen lg:h-screen flex flex-col bg-[#090b10] text-parchment-100 overflow-x-hidden lg:overflow-hidden">
          <TopStatusBar
            onOpenTitle={() => setScreen('title')}
            onOpenSaves={() => setSaveModalOpen(true)}
          />

          <main className="flex-1 flex flex-col lg:flex-row gap-3 p-3 min-h-0 overflow-y-auto lg:overflow-hidden">
            <LeftMacroSidebar onNotify={handleNotify} />

            <section className="flex-1 min-w-0 flex flex-col gap-3 min-h-0">
              <nav className="imperial-panel rounded-xl p-1.5 grid grid-cols-2 sm:grid-cols-4 gap-1.5 shrink-0">
                {TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      onClick={() => setActiveTab(tab.key)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-left transition-all border ${
                        active
                          ? 'bg-gradient-to-r from-gold-500/25 via-gold-600/20 to-amber-500/15 border-gold-400/60 text-gold-100 shadow-gold-sm'
                          : 'bg-obsidian-900/60 border-transparent hover:border-gold-500/25 hover:bg-obsidian-800/80 text-parchment-300'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-gold-300' : 'text-parchment-400'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="font-serif text-xs sm:text-sm font-bold truncate">
                          {tab.label}
                        </div>
                        <div className="text-[10px] text-parchment-400 truncate hidden sm:block">
                          {tab.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </nav>

              <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
                {activeTab === 'family' && <FamilyTab onNotify={handleNotify} />}
                {activeTab === 'tech' && <TechIndustryTab onNotify={handleNotify} />}
                {activeTab === 'reform' && <ReformTab onNotify={handleNotify} />}
                {activeTab === 'court' && <CourtTab onNotify={handleNotify} />}
              </div>
            </section>

            <RightChronicle />
          </main>

          <EventModal />
        </div>
      )}

      <SaveManagerModal
        open={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        onLoaded={() => setScreen('game')}
        onNotify={handleNotify}
      />

      {LocalStudioHost && (
        <LocalStudioHost
          studioOpen={localStudioOpen}
          onOpenStudio={() => setLocalStudioOpen(true)}
          onCloseStudio={() => setLocalStudioOpen(false)}
          onNotify={handleNotify}
        />
      )}
    </>
  );
}
