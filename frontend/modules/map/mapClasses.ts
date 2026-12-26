import {
  ACCENT_CTA_BTN_CLASS,
  CABINET_GLASS_HUD_CLASS,
} from '@frontend/base/themeStore';

export const mapClasses = {
  shell: 'relative flex min-h-0 flex-1 overflow-hidden bg-[#070A12]',
  canvasHost: 'relative h-full w-full flex-1',
  sidebar:
    'z-30 flex h-full w-80 shrink-0 flex-col border-r border-white/10 bg-[#0B0F1A]/95 text-slate-100 backdrop-blur-xl md:pt-[72px]',
  sidebarHeader: 'flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3',
  sidebarTitle: 'text-xs font-bold uppercase tracking-wider text-slate-100',
  sidebarSub: 'text-[10px] text-slate-400',
  sidebarScroll: 'min-h-0 flex-1 space-y-4 overflow-y-auto p-3.5',
  sectionBox: 'rounded-xl border border-white/10 bg-white/[0.03] p-3',
  sectionLabel: 'mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-300',
  lodBarTrack: 'h-1.5 w-full overflow-hidden rounded-full bg-white/10',
  lodBarFillZones: 'h-full rounded-full bg-sky-400 transition-all',
  lodBarFillBiomes: 'h-full rounded-full bg-amber-400 transition-all',
  biomeGrid: 'grid grid-cols-2 gap-1.5',
  biomeBtnOn:
    'flex items-center gap-1.5 rounded-lg border border-amber-300/60 bg-amber-400/20 px-2.5 py-2 text-left text-[11px] font-semibold text-amber-100 transition hover:bg-amber-400/30',
  biomeBtnOff:
    'flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-2 text-left text-[11px] font-medium text-slate-400 transition hover:border-white/25 hover:text-slate-200',
  biomeSwatch: 'size-2.5 shrink-0 rounded-sm border border-white/25',
  presetRow: 'mt-2.5 grid grid-cols-2 gap-1.5',
  presetBtn:
    'rounded-lg border border-white/15 bg-white/[0.05] px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:border-amber-300/60 hover:bg-amber-400/15',
  districtGrid: 'grid grid-cols-2 gap-1.5',
  districtBtn:
    'truncate rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-left text-[11px] font-medium text-slate-300 transition hover:border-sky-400/50 hover:text-white',
  districtBtnActive:
    'truncate rounded-lg border border-sky-400/70 bg-sky-500/20 px-2.5 py-1.5 text-left text-[11px] font-semibold text-sky-100',
  topFloatingBar:
    'pointer-events-none absolute inset-x-3 top-[68px] z-20 flex items-center justify-between gap-2 md:top-[76px]',
  hudPill: `pointer-events-auto flex items-center gap-2 px-3 py-1.5 text-xs ${CABINET_GLASS_HUD_CLASS}`,
  rightControls:
    'pointer-events-auto absolute right-3 top-[72px] z-20 flex flex-col gap-1.5 md:top-[80px]',
  ctrlBtn:
    'inline-flex size-9 items-center justify-center rounded-xl border border-white/15 bg-[#0B0F1A]/85 text-xs font-bold text-slate-100 shadow-lg backdrop-blur transition hover:border-amber-300/70 hover:text-amber-200',
  ctrlBtnActive:
    'inline-flex size-9 items-center justify-center rounded-xl border border-amber-300 bg-amber-400 text-xs font-bold text-[#0B0D12] shadow-lg transition',
  bottomHud:
    'pointer-events-none absolute inset-x-3 bottom-3 z-20 flex flex-wrap items-center justify-between gap-2',
  gridToggleOn: `${ACCENT_CTA_BTN_CLASS} pointer-events-auto h-9 px-3 text-xs`,
  gridToggleOff:
    'pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-[#0B0F1A]/85 px-3 text-xs font-semibold text-slate-200 backdrop-blur transition hover:border-white/35',
  scaleBadge:
    'pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-sky-400/40 bg-[#0B0F1A]/90 px-3 py-1.5 font-mono text-[11px] text-sky-200 shadow-lg backdrop-blur',
  keysHint:
    'pointer-events-auto hidden items-center gap-2 rounded-xl border border-white/10 bg-[#0B0F1A]/80 px-3 py-1.5 text-[11px] text-slate-300 backdrop-blur lg:inline-flex',
  focusBanner:
    'pointer-events-auto flex max-w-md items-center gap-3 rounded-xl border border-[#8AB4F8]/40 bg-[#121723]/92 px-3.5 py-2 text-slate-100 shadow-2xl backdrop-blur-xl',
  focusTextWrap: 'min-w-0 flex-1',
  focusTitle: 'truncate text-xs font-semibold text-white',
  focusSub: 'truncate text-[11px] text-slate-400',
  focusActionBtn:
    'inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-sky-200 transition hover:border-sky-300/60 hover:bg-sky-500/20',
  focusCloseBtn:
    'inline-flex size-6 shrink-0 items-center justify-center rounded-md text-slate-400 transition hover:bg-white/10 hover:text-white',
} as const;
