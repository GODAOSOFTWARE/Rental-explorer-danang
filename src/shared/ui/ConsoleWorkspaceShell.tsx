import { useEffect, type ReactNode } from 'react';
import { ArrowLeft, type LucideIcon } from 'lucide-react';

export type ConsoleAccent = 'sky' | 'emerald' | 'amber';

export interface ConsoleTabItem<T extends string = string> {
  id: T;
  label: string;
  icon: LucideIcon;
  badge?: string | number;
}

export interface ConsoleInspectorData {
  title: string;
  subtitle?: string;
  description: string;
  badge?: string;
  metaRows?: Array<{ label: string; value: string }>;
}

interface ConsoleWorkspaceShellProps<T extends string> {
  accent?: ConsoleAccent;
  icon: LucideIcon;
  title: string;
  subtitle: string;
  badgeText?: string;
  tabs: Array<ConsoleTabItem<T>>;
  activeTab: T;
  onChangeTab: (tab: T) => void;
  onBack?: () => void;
  backLabel?: string;
  headerActions?: ReactNode;
  subHeader?: ReactNode;
  inspector?: ConsoleInspectorData;
  inspectorExtra?: ReactNode;
  footerLeft?: ReactNode;
  footerRight?: ReactNode;
  children: ReactNode;
}

const ACCENT_STYLES: Record<
  ConsoleAccent,
  {
    iconBox: string;
    badge: string;
    tabActiveIcon: string;
    tabBar: string;
    keyBtn: string;
    kicker: string;
    borderHover: string;
  }
> = {
  sky: {
    iconBox: 'bg-sky-500 text-[#070B12]',
    badge: 'bg-slate-800 text-sky-300 border-slate-700',
    tabActiveIcon: 'text-sky-400',
    tabBar: 'bg-sky-400',
    keyBtn: 'text-sky-400',
    kicker: 'text-sky-400',
    borderHover: 'hover:border-sky-500/50',
  },
  emerald: {
    iconBox: 'bg-emerald-500 text-[#070B12]',
    badge: 'bg-slate-800 text-emerald-300 border-slate-700',
    tabActiveIcon: 'text-emerald-400',
    tabBar: 'bg-emerald-400',
    keyBtn: 'text-emerald-400',
    kicker: 'text-emerald-400',
    borderHover: 'hover:border-emerald-500/50',
  },
  amber: {
    iconBox: 'bg-amber-400 text-[#070B12]',
    badge: 'bg-slate-800 text-amber-300 border-slate-700',
    tabActiveIcon: 'text-amber-400',
    tabBar: 'bg-amber-400',
    keyBtn: 'text-amber-400',
    kicker: 'text-amber-400',
    borderHover: 'hover:border-amber-400/50',
  },
};

/**
 * Shared PlayStation / Gaming Console Workspace Shell matching PlayStationMapSettingsPage.
 * Features L1/Q and E/R1 tab cycling, ESC return, deep #090C12 obsidian surface,
 * crisp single-elevation console rows, and a live right-side Inspector pane.
 */
export function ConsoleWorkspaceShell<T extends string>({
  accent = 'sky',
  icon: HeaderIcon,
  title,
  subtitle,
  badgeText,
  tabs,
  activeTab,
  onChangeTab,
  onBack,
  backLabel = 'На главную',
  headerActions,
  subHeader,
  inspector,
  inspectorExtra,
  footerLeft,
  footerRight,
  children,
}: ConsoleWorkspaceShellProps<T>) {
  const palette = ACCENT_STYLES[accent];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isFormInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        Boolean(target?.isContentEditable);

      if (e.key === 'Escape' && onBack && !isFormInput) {
        e.preventDefault();
        onBack();
        return;
      }
      if (isFormInput || tabs.length < 2) return;

      const idx = tabs.findIndex((t) => t.id === activeTab);
      if (idx < 0) return;

      if (e.code === 'KeyQ') {
        e.preventDefault();
        const prev = tabs[(idx - 1 + tabs.length) % tabs.length];
        onChangeTab(prev.id);
      } else if (e.code === 'KeyE') {
        e.preventDefault();
        const next = tabs[(idx + 1) % tabs.length];
        onChangeTab(next.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, onBack, onChangeTab, tabs]);

  const cyclePrev = () => {
    if (tabs.length < 2) return;
    const idx = tabs.findIndex((t) => t.id === activeTab);
    onChangeTab(tabs[(idx - 1 + tabs.length) % tabs.length].id);
  };

  const cycleNext = () => {
    if (tabs.length < 2) return;
    const idx = tabs.findIndex((t) => t.id === activeTab);
    onChangeTab(tabs[(idx + 1) % tabs.length].id);
  };

  return (
    <div className="flex-1 min-h-0 bg-[#090C12] text-slate-100 flex flex-col overflow-hidden">
      {/* TOP CONSOLE HEADER */}
      <header className="shrink-0 bg-[#0D111A] border-b border-slate-800">
        <div className="max-w-[1480px] mx-auto px-4 sm:px-8 pt-3.5 pb-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-9 h-9 flex items-center justify-center shrink-0 ${palette.iconBox}`}>
              <HeaderIcon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="text-sm sm:text-base font-bold tracking-[0.06em] text-white truncate">
                  {title}
                </h1>
                {badgeText && (
                  <span
                    className={`hidden sm:inline-block text-[11px] font-mono px-2 py-0.5 border whitespace-nowrap shrink-0 ${palette.badge}`}
                  >
                    {badgeText}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 truncate mt-0.5">{subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {headerActions}
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="h-9 px-3.5 bg-[#151C2B] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <span className={`hidden sm:inline font-mono text-[10px] px-1.5 py-0.5 bg-slate-900 border border-slate-700 ${palette.keyBtn}`}>
                  ESC
                </span>
                <ArrowLeft className="w-3.5 h-3.5 text-slate-400 sm:hidden" />
                <span>{backLabel}</span>
              </button>
            )}
          </div>
        </div>

        {subHeader && (
          <div className="border-t border-slate-800/80 bg-[#0B0F18]">
            <div className="max-w-[1480px] mx-auto px-4 sm:px-8 py-2">{subHeader}</div>
          </div>
        )}

        {/* L1 / Horizontal Console Tabs / R1 */}
        {tabs.length > 0 && (
          <div className="max-w-[1480px] mx-auto px-4 sm:px-8 flex items-center gap-2 overflow-x-auto no-scrollbar border-t border-slate-800/60">
            {tabs.length > 1 && (
              <button
                type="button"
                onClick={cyclePrev}
                className={`hidden md:inline-flex items-center justify-center h-7 px-2 bg-[#141A27] hover:bg-slate-800 border border-slate-700 text-[10px] font-mono font-bold cursor-pointer shrink-0 ${palette.keyBtn}`}
                title="Предыдущая вкладка (Q)"
              >
                L1 / Q
              </button>
            )}

            <nav className="flex items-stretch gap-1 flex-1 min-w-max" aria-label="Console sections">
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onChangeTab(tab.id)}
                    className={`relative h-11 px-3.5 sm:px-4 inline-flex items-center gap-2 text-xs font-semibold tracking-wide cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'text-white bg-[#131A29]'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-[#111622]'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? palette.tabActiveIcon : 'text-slate-500'}`} />
                    <span>{tab.label}</span>
                    {tab.badge !== undefined && (
                      <span className="font-mono text-[11px] tabular-nums text-slate-400">
                        {tab.badge}
                      </span>
                    )}
                    {active && <span className={`absolute bottom-0 left-0 right-0 h-[3px] ${palette.tabBar}`} />}
                  </button>
                );
              })}
            </nav>

            {tabs.length > 1 && (
              <button
                type="button"
                onClick={cycleNext}
                className={`hidden md:inline-flex items-center justify-center h-7 px-2 bg-[#141A27] hover:bg-slate-800 border border-slate-700 text-[10px] font-mono font-bold cursor-pointer shrink-0 ${palette.keyBtn}`}
                title="Следующая вкладка (E)"
              >
                E / R1
              </button>
            )}
          </div>
        )}
      </header>

      {/* BODY */}
      <div className="flex-1 min-h-0 overflow-hidden">
        <div className="max-w-[1480px] mx-auto h-full px-4 sm:px-8 py-5 flex gap-6">
          <main className="flex-1 min-w-0 overflow-y-auto pr-1 pb-8 space-y-5">
            {children}
          </main>

          {/* RIGHT LIVE INSPECTOR PANEL */}
          {(inspector || inspectorExtra) && (
            <aside className="hidden xl:flex w-[320px] shrink-0 flex-col gap-4 overflow-y-auto pb-6">
              {inspector && (
                <div className="bg-[#0D111A] border border-slate-800 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className={`text-[11px] font-semibold tracking-wider ${palette.kicker}`}>
                        Инспектор
                      </div>
                      <h2 className="text-sm font-bold text-white mt-0.5 leading-snug">
                        {inspector.title}
                      </h2>
                      {inspector.subtitle && (
                        <div className="text-[11px] text-slate-400 mt-0.5 font-mono truncate">
                          {inspector.subtitle}
                        </div>
                      )}
                    </div>
                    {inspector.badge && (
                      <span className="text-[10px] font-mono px-2 py-0.5 bg-[#141C2B] border border-slate-700 text-slate-300 shrink-0">
                        {inspector.badge}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    {inspector.description}
                  </p>

                  {inspector.metaRows && inspector.metaRows.length > 0 && (
                    <div className="pt-2.5 border-t border-slate-800 space-y-1.5">
                      {inspector.metaRows.map((row) => (
                        <div
                          key={row.label}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <span className="text-slate-400">{row.label}</span>
                          <span className="font-mono tabular-nums text-slate-200 text-right truncate max-w-[180px]">
                            {row.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {inspectorExtra}
            </aside>
          )}
        </div>
      </div>

      {/* BOTTOM CONSOLE KEY HINTS BAR */}
      <footer className="shrink-0 bg-[#0D111A] border-t border-slate-800">
        <div className="max-w-[1480px] mx-auto px-4 sm:px-8 h-10 flex items-center justify-between gap-4 text-[11px] text-slate-400">
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar whitespace-nowrap">
            {tabs.length > 1 && (
              <span className="inline-flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 bg-[#151C2B] border border-slate-700 font-mono text-[10px] text-slate-200">
                  Q / E
                </kbd>
                <span>Разделы</span>
              </span>
            )}
            {onBack && (
              <span className="inline-flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 bg-[#151C2B] border border-slate-700 font-mono text-[10px] text-slate-200">
                  ESC
                </kbd>
                <span>{backLabel}</span>
              </span>
            )}
            {footerLeft}
          </div>
          <div className="flex items-center gap-3 shrink-0">{footerRight}</div>
        </div>
      </footer>
    </div>
  );
}

export const CONSOLE_ROW_CLS =
  'group relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5 bg-[#101520] hover:bg-[#151D2D] border border-slate-800/90 hover:border-sky-500/45 transition-colors';

export const CONSOLE_CARD_CLS = 'bg-[#0D111A] border border-slate-800';

export const CONSOLE_INPUT_CLS =
  'w-full px-3 py-2 text-xs sm:text-sm bg-[#0B0F18] border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400 transition-colors';

export const CONSOLE_SELECT_CLS =
  'px-2.5 py-1.5 text-xs bg-[#0B0F18] border border-slate-700 text-slate-100 focus:outline-none focus:border-sky-400 cursor-pointer transition-colors';

export function consoleSegBtnCls(active: boolean, accent: ConsoleAccent = 'sky'): string {
  const activeStyle =
    accent === 'emerald'
      ? 'bg-emerald-500 text-[#070B12] border-emerald-400 font-bold'
      : accent === 'amber'
        ? 'bg-amber-400 text-[#070B12] border-amber-300 font-bold'
        : 'bg-sky-500 text-[#070B12] border-sky-400 font-bold';
  return `h-8 px-3 text-xs font-semibold tracking-wide transition-colors cursor-pointer border whitespace-nowrap shrink-0 ${
    active
      ? activeStyle
      : 'bg-[#0B0F18] text-slate-300 border-slate-800 hover:text-white hover:border-slate-600'
  }`;
}
