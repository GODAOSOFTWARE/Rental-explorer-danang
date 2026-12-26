/**
 * Tailwind v4 Lego-словарь классов для Синего игрового кабинета жильца (Resident Console).
 * Дизайн: консольное HUD-меню с вкладками L1/Q и E/R1, строками параметров слева и Инспектором + портретом справа.
 */
export const accountClasses = {
  shell: 'flex h-screen w-screen flex-col overflow-hidden bg-[#060B12] text-slate-100 select-none',
  topBar:
    'flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#152438] bg-[#080F19] px-5 py-3.5 sm:px-8',
  avatarIcon:
    'flex size-10 shrink-0 items-center justify-center rounded-[4px] bg-[#00A8E8] text-[#05101A] shadow-[0_0_20px_rgba(0,168,232,0.35)]',
  verifiedBadge:
    'rounded-[3px] border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-300',
  userName: 'font-serif text-lg font-bold leading-tight text-white sm:text-xl',
  userSub: 'mt-0.5 text-xs text-slate-400',
  topActions: 'flex flex-wrap items-center gap-2',
  btnDark:
    'inline-flex h-9 items-center gap-2 rounded-[3px] border border-[#1E334D] bg-[#0D1726] px-3.5 text-xs font-semibold text-slate-200 transition hover:border-[#00A8E8]/60 hover:bg-[#122036]',
  btnCyan:
    'inline-flex h-9 items-center gap-2 rounded-[3px] bg-[#00A8E8] px-4 text-xs font-bold text-[#04101B] shadow-[0_0_18px_rgba(0,168,232,0.35)] transition hover:bg-[#22BAFF] active:scale-[0.98]',
  keycap:
    'inline-flex items-center justify-center rounded-[2px] border border-[#223956] bg-[#0B1422] px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-300',
  telemetryBar:
    'flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-b border-[#111E2E] bg-[#070D16] px-5 py-2 text-xs text-slate-400 sm:px-8',
  tabsBar:
    'flex shrink-0 items-center justify-between gap-2 border-b border-[#152438] bg-[#080F19] px-5 sm:px-8',
  tabsTrack: 'flex min-w-0 flex-1 items-center gap-1 overflow-x-auto',
  tabBtnIdle:
    'inline-flex shrink-0 items-center gap-2 border-b-2 border-transparent px-4 py-3 text-xs font-medium text-slate-400 transition hover:text-slate-100',
  tabBtnActive:
    'inline-flex shrink-0 items-center gap-2 border-b-2 border-[#00A8E8] bg-[#00A8E8]/10 px-4 py-3 text-xs font-bold text-[#38BDF8]',
  shoulderBtn:
    'hidden shrink-0 items-center justify-center rounded-[3px] border border-[#1D314A] bg-[#0C1624] px-2.5 py-1 font-mono text-[11px] font-bold text-sky-300 transition hover:border-[#00A8E8] hover:text-white sm:inline-flex',
  bodySplit:
    'mx-auto grid min-h-0 w-full max-w-[1440px] flex-1 grid-cols-1 gap-6 overflow-hidden px-4 py-4 sm:px-8 sm:py-5 lg:grid-cols-[1fr_340px]',
  leftPane: 'flex min-h-0 flex-col gap-3 overflow-y-auto pb-4 pr-0.5 select-text sm:pr-1',
  sectionHeader:
    'text-[11px] font-bold uppercase tracking-[0.16em] text-[#00A8E8]',
  consoleRow:
    'flex flex-col items-stretch justify-between gap-3 rounded-[3px] border border-[#142336] bg-[#0B121D] px-4 py-3.5 transition hover:border-[#00A8E8]/55 hover:bg-[#0E1826] sm:flex-row sm:items-center sm:px-5',
  consoleRowActive:
    'flex flex-col items-stretch justify-between gap-3 rounded-[3px] border border-[#00A8E8]/70 bg-[#0F1B2C] px-4 py-3.5 shadow-[inset_2px_0_0_#00A8E8] sm:flex-row sm:items-center sm:px-5',
  rowLabel: 'text-sm font-bold text-slate-100',
  rowSub: 'mt-0.5 text-xs text-slate-400',
  consoleInput:
    'h-10 w-full rounded-[3px] border border-[#1E334D] bg-[#070D16] px-3.5 text-xs font-medium text-white placeholder:text-slate-500 focus:border-[#00A8E8] focus:outline-none sm:w-72',
  consoleTextarea:
    'w-full rounded-[3px] border border-[#1E334D] bg-[#070D16] px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-[#00A8E8] focus:outline-none',
  genderWrap: 'grid w-full grid-cols-2 gap-1.5 sm:inline-flex sm:w-auto sm:items-center',
  genderIdle:
    'inline-flex h-10 items-center justify-center rounded-[3px] border border-[#1E334D] bg-[#070D16] px-4 text-xs font-semibold text-slate-300 transition hover:border-[#00A8E8]/60 hover:text-white sm:h-9',
  genderActive:
    'inline-flex h-10 items-center justify-center rounded-[3px] bg-[#00A8E8] px-4 text-xs font-bold text-[#04101B] shadow-[0_0_14px_rgba(0,168,232,0.35)] sm:h-9',
  rightPane: 'hidden min-h-0 flex-col gap-4 overflow-y-auto pr-1 lg:flex',
  inspectorCard:
    'rounded-[3px] border border-[#16273B] bg-[#0A111C] p-4',
  inspectorHead: 'flex items-center justify-between gap-2',
  inspectorEyebrow: 'text-xs font-bold text-[#00A8E8]',
  inspectorTag:
    'rounded-[2px] border border-[#1E334D] bg-[#0E1929] px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-slate-300 uppercase',
  portraitCard:
    'overflow-hidden rounded-[3px] border border-[#16273B] bg-[#0A111C]',
  portraitMedia: 'relative h-56 w-full overflow-hidden bg-[#070D16]',
  portraitImg: 'h-full w-full object-cover object-top',
  portraitBadge:
    'absolute right-3 top-3 rounded-[2px] bg-[#0B1C30]/85 px-2.5 py-1 text-[10px] font-bold tracking-wider text-sky-300 uppercase backdrop-blur',
  portraitOverlay:
    'absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#070D16] via-[#070D16]/75 to-transparent p-4 pt-12',
  kvList: 'divide-y divide-[#132234] px-4 py-1 text-xs',
  kvRow: 'flex items-center justify-between py-2.5',
  footerBar:
    'flex shrink-0 items-center justify-between gap-3 border-t border-[#152438] bg-[#070D16] px-4 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-2.5 text-xs text-slate-400 sm:px-8',
  paidBadge:
    'rounded-[3px] border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300',
  pendingBadge:
    'rounded-[3px] border border-amber-500/35 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-300',
  blueBadge:
    'rounded-[3px] border border-sky-500/35 bg-sky-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-sky-300',
} as const;
