/**
 * Tailwind v4 Lego-словарь классов для игрового Кабинета Компании (Company CRM Console).
 * Единый консольный HUD-язык с Синим кабинетом жильца (изумрудный акцент #10B981, вкладки L1/Q и E/R1, Инспектор справа).
 */
export const companyCrmClasses = {
  shell: 'flex h-screen w-screen flex-col overflow-hidden bg-[#050C0A] text-slate-100 select-none',
  topBar:
    'flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#143028] bg-[#071310] px-5 py-3.5 sm:px-8',
  avatarIcon:
    'flex size-10 shrink-0 items-center justify-center rounded-[4px] bg-emerald-500 text-[#041410] shadow-[0_0_20px_rgba(16,185,129,0.35)]',
  roleBadge:
    'rounded-[3px] border border-emerald-400/35 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300',
  title: 'font-serif text-lg font-bold leading-tight text-white sm:text-xl',
  sub: 'mt-0.5 text-xs text-slate-400',
  topActions: 'flex flex-wrap items-center gap-2',
  btnDark:
    'inline-flex h-9 items-center gap-2 rounded-[3px] border border-[#1B3F35] bg-[#0B1C17] px-3.5 text-xs font-semibold text-slate-200 transition hover:border-emerald-400/60 hover:bg-[#102922]',
  btnBlue:
    'inline-flex h-9 items-center gap-2 rounded-[3px] bg-[#00A8E8] px-3.5 text-xs font-bold text-[#04101B] shadow-[0_0_16px_rgba(0,168,232,0.3)] transition hover:bg-[#22BAFF]',
  btnEmerald:
    'inline-flex h-9 items-center gap-2 rounded-[3px] bg-emerald-500 px-4 text-xs font-bold text-[#041410] transition hover:bg-emerald-400 disabled:opacity-45',
  keycap:
    'inline-flex items-center justify-center rounded-[2px] border border-[#1E473B] bg-[#0A1814] px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300',
  telemetryBar:
    'flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#10261F] bg-[#06100D] px-5 py-2 text-xs text-slate-400 sm:px-8',
  roleSwitchWrap: 'inline-flex items-center gap-1 rounded-[3px] border border-[#193B31] bg-[#081511] p-0.5',
  roleBtnIdle: 'rounded-[2px] px-2.5 py-1 text-[11px] font-medium text-slate-400 transition hover:text-white',
  roleBtnActive: 'rounded-[2px] bg-emerald-500 px-2.5 py-1 text-[11px] font-bold text-[#041410]',
  tabsBar:
    'flex shrink-0 items-center justify-between gap-2 border-b border-[#143028] bg-[#071310] px-5 sm:px-8',
  tabsTrack: 'flex min-w-0 flex-1 items-center gap-1 overflow-x-auto',
  tabBtnIdle:
    'inline-flex shrink-0 items-center gap-2 border-b-2 border-transparent px-4 py-3 text-xs font-medium text-slate-400 transition hover:text-slate-100',
  tabBtnActive:
    'inline-flex shrink-0 items-center gap-2 border-b-2 border-emerald-400 bg-emerald-500/10 px-4 py-3 text-xs font-bold text-emerald-300',
  shoulderBtn:
    'hidden shrink-0 items-center justify-center rounded-[3px] border border-[#1A3D33] bg-[#0A1915] px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-300 transition hover:border-emerald-400 hover:text-white sm:inline-flex',
  bodySplit:
    'mx-auto grid min-h-0 w-full max-w-[1440px] flex-1 grid-cols-1 gap-6 overflow-hidden px-4 py-4 sm:px-8 sm:py-5 lg:grid-cols-[1fr_340px]',
  leftPane: 'flex min-h-0 flex-col gap-3 overflow-y-auto pb-4 pr-0.5 select-text sm:pr-1',
  sectionHeader:
    'text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-400',
  consoleRow:
    'flex flex-col items-stretch justify-between gap-3 rounded-[3px] border border-[#143028] bg-[#0A1713] px-4 py-3.5 transition hover:border-emerald-400/55 hover:bg-[#0D1F1A] sm:flex-row sm:items-center',
  select:
    'h-10 rounded-[3px] border border-[#1E473B] bg-[#06110E] px-2.5 text-xs font-semibold text-white focus:border-emerald-400 focus:outline-none disabled:opacity-50 sm:h-9',
  input:
    'h-10 w-full rounded-[3px] border border-[#1E473B] bg-[#06110E] px-3 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none sm:h-9',
  rightPane: 'hidden min-h-0 flex-col gap-4 overflow-y-auto pr-1 lg:flex',
  inspectorCard:
    'rounded-[3px] border border-[#15332A] bg-[#081410] p-4',
  inspectorTag:
    'rounded-[2px] border border-[#1E473B] bg-[#0C201A] px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-emerald-300 uppercase',
  footerBar:
    'flex shrink-0 items-center justify-between gap-3 border-t border-[#143028] bg-[#06100D] px-4 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-2.5 text-xs text-slate-400 sm:px-8',
  paidPill: 'rounded-[3px] border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-300',
  warnPill: 'rounded-[3px] border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-300',
  dangerPill: 'rounded-[3px] border border-rose-500/35 bg-rose-500/15 px-2 py-0.5 text-[11px] font-bold text-rose-300',
  infoPill: 'rounded-[3px] border border-sky-500/35 bg-sky-500/15 px-2 py-0.5 text-[11px] font-bold text-sky-300',
} as const;
