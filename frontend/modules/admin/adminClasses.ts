/**
 * Tailwind v4 Lego-словарь классов для игрового Админ-кабинета (Admin Command Console).
 * Единый консольный HUD-язык с Синим кабинетом жильца и Зелёным кабинетом CRM
 * (янтарно-золотой акцент #F59E0B, вкладки L1/Q и E/R1, живой Инспектор справа).
 */
export const adminClasses = {
  shell: 'flex h-screen w-screen flex-col overflow-hidden bg-[#0A0805] text-slate-100 select-none',
  topBar:
    'flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#2D2212] bg-[#120E08] px-4 py-3 sm:px-8 sm:py-3.5',
  avatarIcon:
    'flex size-10 shrink-0 items-center justify-center rounded-[4px] bg-amber-500 text-[#120D05] shadow-[0_0_20px_rgba(245,158,11,0.35)]',
  roleBadge:
    'rounded-[3px] border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300',
  title: 'font-serif text-lg font-bold leading-tight text-white sm:text-xl',
  sub: 'mt-0.5 text-xs text-slate-400',
  topActions: 'flex flex-wrap items-center gap-2',
  btnDark:
    'inline-flex h-9 items-center gap-2 rounded-[3px] border border-[#382B16] bg-[#17120A] px-3 text-xs font-semibold text-slate-200 transition hover:border-amber-400/60 hover:bg-[#221A0E] sm:px-3.5',
  btnBlue:
    'inline-flex h-9 items-center gap-2 rounded-[3px] bg-[#00A8E8] px-3 text-xs font-bold text-[#04101B] shadow-[0_0_16px_rgba(0,168,232,0.28)] transition hover:bg-[#22BAFF] sm:px-3.5',
  btnEmerald:
    'inline-flex h-9 items-center gap-2 rounded-[3px] bg-emerald-500 px-3 text-xs font-bold text-[#041410] shadow-[0_0_16px_rgba(16,185,129,0.28)] transition hover:bg-emerald-400 sm:px-3.5',
  btnAmber:
    'inline-flex h-9 items-center gap-2 rounded-[3px] bg-amber-500 px-3.5 text-xs font-bold text-[#140E05] transition hover:bg-amber-400 disabled:opacity-45',
  keycap:
    'inline-flex items-center justify-center rounded-[2px] border border-[#42331B] bg-[#140F08] px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300',
  telemetryBar:
    'flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#241B0E] bg-[#0E0B06] px-4 py-2 text-xs text-slate-400 sm:px-8',
  tabsBar:
    'flex shrink-0 items-center justify-between gap-2 border-b border-[#2D2212] bg-[#120E08] px-4 sm:px-8',
  tabsTrack: 'flex min-w-0 flex-1 items-center gap-1 overflow-x-auto',
  tabBtnIdle:
    'inline-flex shrink-0 items-center gap-2 border-b-2 border-transparent px-4 py-3 text-xs font-medium text-slate-400 transition hover:text-slate-100',
  tabBtnActive:
    'inline-flex shrink-0 items-center gap-2 border-b-2 border-amber-400 bg-amber-500/10 px-4 py-3 text-xs font-bold text-amber-300',
  shoulderBtn:
    'hidden shrink-0 items-center justify-center rounded-[3px] border border-[#3B2D17] bg-[#17120A] px-2.5 py-1 font-mono text-[11px] font-bold text-amber-300 transition hover:border-amber-400 hover:text-white sm:inline-flex',
  bodySplit:
    'mx-auto grid min-h-0 w-full max-w-[1440px] flex-1 grid-cols-1 gap-6 overflow-hidden px-4 py-4 sm:px-8 sm:py-5 lg:grid-cols-[1fr_320px]',
  leftPane: 'flex min-h-0 flex-col gap-3 overflow-y-auto pb-4 pr-0.5 select-text sm:pr-1',
  tableWorkspaceSplit:
    'grid grid-cols-1 items-start gap-4 xl:grid-cols-[276px_minmax(0,1fr)]',
  createCard:
    'flex flex-col gap-3 rounded-[3px] border border-[#2D2212] bg-[#120E08] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.35)]',
  createCardTitle:
    'text-[11px] font-bold uppercase tracking-[0.16em] text-amber-400',
  fieldLabel:
    'mb-1 block text-[11px] font-medium text-slate-400',
  createSubmitBtn:
    'mt-1 inline-flex h-10 w-full items-center justify-center gap-2 rounded-[3px] bg-amber-500 px-4 text-xs font-bold text-[#140E05] shadow-[0_0_20px_rgba(245,158,11,0.28)] transition hover:bg-amber-400 active:scale-[0.99]',
  sectionHeader:
    'text-[11px] font-bold uppercase tracking-[0.16em] text-amber-400',
  consoleRow:
    'flex flex-col items-stretch justify-between gap-3 rounded-[3px] border border-[#2A2011] bg-[#141009] px-4 py-3.5 transition hover:border-amber-400/55 hover:bg-[#1B150B] sm:flex-row sm:items-center',
  tableChipIdle:
    'inline-flex shrink-0 items-center gap-1.5 rounded-[3px] border border-[#2E2313] bg-[#141009] px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:border-amber-400/50 hover:text-white',
  tableChipActive:
    'inline-flex shrink-0 items-center gap-1.5 rounded-[3px] border border-amber-400 bg-amber-500/20 px-2.5 py-1.5 text-[11px] font-bold text-amber-200',
  dataTableWrap:
    'overflow-x-auto rounded-[3px] border border-[#2A2011] bg-[#110D07]',
  dataTable: 'w-full min-w-[640px] border-collapse text-left text-xs',
  dataTh:
    'border-b border-[#2A2011] bg-[#17120A] px-3 py-2.5 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300/90',
  dataTrIdle:
    'cursor-pointer border-b border-[#20180D] text-slate-200 transition hover:bg-[#1B150B]',
  dataTrActive:
    'cursor-pointer border-b border-amber-400/40 bg-amber-500/12 text-white',
  dataTd: 'max-w-[220px] truncate px-3 py-2.5 font-mono text-[11px]',
  roleSwitchWrap: 'inline-flex flex-wrap items-center gap-1 rounded-[3px] border border-[#322614] bg-[#120E08] p-1',
  roleBtnIdle: 'rounded-[2px] px-2.5 py-1 text-[11px] font-medium text-slate-400 transition hover:text-white',
  roleBtnActive: 'rounded-[2px] bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-[#140E05]',
  permOn:
    'inline-flex h-7 min-w-[56px] items-center justify-center rounded-[2px] border border-emerald-400/50 bg-emerald-500/20 px-2 font-mono text-[10px] font-bold text-emerald-300 transition hover:bg-emerald-500/30',
  permOff:
    'inline-flex h-7 min-w-[56px] items-center justify-center rounded-[2px] border border-[#2E2313] bg-[#0D0A06] px-2 font-mono text-[10px] font-semibold text-slate-500 transition hover:border-amber-400/40 hover:text-slate-300',
  select:
    'h-8 rounded-[3px] border border-[#3B2D17] bg-[#0D0A06] px-2 text-[11px] font-semibold text-white focus:border-amber-400 focus:outline-none',
  input:
    'h-9 w-full rounded-[3px] border border-[#3B2D17] bg-[#0D0A06] px-3 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none',
  rightPane: 'hidden min-h-0 flex-col gap-4 overflow-y-auto pr-1 lg:flex',
  inspectorCard:
    'rounded-[3px] border border-[#2D2212] bg-[#120E08] p-4',
  inspectorTag:
    'rounded-[2px] border border-[#3E2F18] bg-[#1C150B] px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-amber-300 uppercase',
  footerBar:
    'flex shrink-0 items-center justify-between gap-3 border-t border-[#2D2212] bg-[#0E0B06] px-4 pb-[max(0.625rem,env(safe-area-inset-bottom))] pt-2.5 text-xs text-slate-400 sm:px-8',
  okPill: 'rounded-[3px] border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-300',
  warnPill: 'rounded-[3px] border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-300',
  infoPill: 'rounded-[3px] border border-sky-500/35 bg-sky-500/15 px-2 py-0.5 text-[11px] font-bold text-sky-300',
  dangerPill: 'rounded-[3px] border border-rose-500/35 bg-rose-500/15 px-2 py-0.5 text-[11px] font-bold text-rose-300',
} as const;
