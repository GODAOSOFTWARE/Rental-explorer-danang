/**
 * Tailwind v4 Lego-словарь классов для полноэкранного игрового меню настроек (Game Settings Console).
 * Оформлен 1:1 в стиле Синего игрового кабинета (глубокий тёмно-синий HUD #060B12,
 * яркий циан-акцент #00A8E8, плечевые вкладки L1/Q и E/R1, живой Инспектор справа).
 */
export const settingsClasses = {
  shell: 'flex h-screen w-screen flex-col overflow-hidden bg-[#060B12] text-slate-100 select-none',
  topBar:
    'flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#162538] bg-[#09111B] px-4 py-3 sm:px-8 sm:py-3.5',
  iconBadge:
    'flex size-10 shrink-0 items-center justify-center rounded-[4px] bg-[#00A8E8] text-[#04101B] shadow-[0_0_20px_rgba(0,168,232,0.35)]',
  tagBadge:
    'rounded-[3px] border border-[#00A8E8]/40 bg-[#00A8E8]/15 px-2 py-0.5 text-[11px] font-semibold text-[#5CD4FF]',
  title: 'font-serif text-lg font-bold leading-tight text-white sm:text-xl',
  sub: 'mt-0.5 text-xs text-slate-400',
  topActions: 'flex flex-wrap items-center gap-2',
  btnDark:
    'inline-flex h-9 items-center gap-2 rounded-[3px] border border-[#1E334D] bg-[#0D1726] px-3 text-xs font-semibold text-slate-200 transition hover:border-[#00A8E8]/60 hover:bg-[#132238] sm:px-3.5',
  btnCyan:
    'inline-flex h-9 items-center gap-2 rounded-[3px] bg-[#00A8E8] px-3.5 text-xs font-bold text-[#04101B] shadow-[0_0_16px_rgba(0,168,232,0.3)] transition hover:bg-[#22BAFF] sm:px-4',
  keycap:
    'inline-flex items-center justify-center rounded-[2px] border border-[#243B57] bg-[#0B1420] px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-300',
  telemetryBar:
    'flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#122031] bg-[#070E17] px-4 py-2 text-xs text-slate-400 sm:px-8',
  tabsBar:
    'flex shrink-0 items-center justify-between gap-2 border-b border-[#162538] bg-[#09111B] px-4 sm:px-8',
  tabsTrack: 'flex min-w-0 flex-1 items-center gap-1 overflow-x-auto',
  tabBtnIdle:
    'inline-flex shrink-0 items-center gap-2 border-b-2 border-transparent px-4 py-3 text-xs font-medium text-slate-400 transition hover:text-slate-100',
  tabBtnActive:
    'inline-flex shrink-0 items-center gap-2 border-b-2 border-[#00A8E8] bg-[#00A8E8]/10 px-4 py-3 text-xs font-bold text-[#38BDF8]',
  shoulderBtn:
    'hidden shrink-0 items-center justify-center rounded-[3px] border border-[#1C3048] bg-[#0B1420] px-2.5 py-1 font-mono text-[11px] font-bold text-sky-300 transition hover:border-[#00A8E8] hover:text-white sm:inline-flex',
  bodySplit:
    'mx-auto grid min-h-0 w-full max-w-[1440px] flex-1 grid-cols-1 gap-6 overflow-hidden px-4 py-4 sm:px-8 sm:py-5 lg:grid-cols-[1fr_340px]',
  leftPane: 'flex min-h-0 flex-col gap-3 overflow-y-auto pb-4 pr-0.5 select-text sm:pr-1',
  sectionHeader:
    'text-[11px] font-bold uppercase tracking-[0.16em] text-[#00A8E8]',
  consoleRow:
    'flex flex-col items-stretch justify-between gap-3 rounded-[3px] border border-[#16273B] bg-[#0B131E] px-4 py-3.5 transition hover:border-[#00A8E8]/60 hover:bg-[#0E1827] sm:flex-row sm:items-center',
  consoleRowActive:
    'flex flex-col items-stretch justify-between gap-3 rounded-[3px] border border-[#00A8E8] bg-[#0E1A2B] px-4 py-3.5 shadow-[0_0_0_1px_rgba(0,168,232,0.2)] sm:flex-row sm:items-center',
  rowLabel: 'text-sm font-semibold text-white',
  rowSub: 'mt-0.5 text-xs text-slate-400',
  segWrap: 'inline-flex flex-wrap items-center gap-1 rounded-[3px] border border-[#1E334D] bg-[#070D16] p-0.5',
  segIdle: 'rounded-[2px] px-3 py-1.5 text-xs font-medium text-slate-400 transition hover:text-white',
  segActive: 'rounded-[2px] bg-[#00A8E8] px-3 py-1.5 text-xs font-bold text-[#04101B]',
  toggleTrackOn:
    'relative inline-flex h-6 w-11 shrink-0 items-center rounded-[3px] border border-[#00A8E8] bg-[#00A8E8]/25 transition-colors',
  toggleTrackOff:
    'relative inline-flex h-6 w-11 shrink-0 items-center rounded-[3px] border border-[#1E334D] bg-[#070D16] transition-colors',
  toggleThumbOn: 'inline-block size-4 translate-x-6 rounded-[2px] bg-[#00A8E8] shadow transition-transform',
  toggleThumbOff: 'inline-block size-4 translate-x-1 rounded-[2px] bg-slate-500 transition-transform',
  sliderWrap: 'flex w-full items-center gap-3 sm:w-60',
  slider: 'h-1.5 flex-1 cursor-pointer accent-[#00A8E8]',
  sliderVal: 'w-12 text-right font-mono text-xs font-bold text-[#38BDF8]',
  biomeGrid: 'grid grid-cols-1 gap-2 sm:grid-cols-2',
  biomeCardOn:
    'flex items-center justify-between gap-2 rounded-[3px] border border-[#00A8E8]/70 bg-[#00A8E8]/14 px-3.5 py-2.5 text-left text-xs font-semibold text-sky-100 transition hover:bg-[#00A8E8]/20',
  biomeCardOff:
    'flex items-center justify-between gap-2 rounded-[3px] border border-[#16273B] bg-[#0B131E] px-3.5 py-2.5 text-left text-xs font-medium text-slate-400 transition hover:border-[#00A8E8]/40 hover:text-slate-200',
  rightPane: 'hidden min-h-0 flex-col gap-4 overflow-y-auto pr-1 lg:flex',
  inspectorCard:
    'rounded-[3px] border border-[#16273B] bg-[#0A111C] p-4',
  inspectorTag:
    'rounded-[2px] border border-[#1E334D] bg-[#0F1B2B] px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-sky-300 uppercase',
  footerBar:
    'flex shrink-0 items-center justify-between gap-3 border-t border-[#162538] bg-[#070E17] px-4 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-2.5 text-xs text-slate-400 sm:px-8',
} as const;
