import {
  ACCENT_CTA_BTN_CLASS,
  CABINET_ELEVATED_BG_CLASS,
  CABINET_FIELD_SURFACE_CLASS,
  CABINET_GLASS_HUD_CLASS,
  CABINET_SURFACE_BG_CLASS,
  CABINET_SURFACE_BORDER_CLASS,
  CABINET_TEXT_MUTED_CLASS,
  CABINET_TEXT_PRIMARY_CLASS,
  SECONDARY_OUTLINE_BTN_CLASS,
} from '@frontend/base/themeStore';

export const explorerClasses = {
  shell: 'relative flex min-h-0 flex-1 overflow-hidden bg-[#090D16]',
  viewport: 'h-full w-full flex-1',
  topBar: 'pointer-events-none absolute inset-x-4 top-4 z-20 flex flex-wrap items-center justify-between gap-2 md:top-[80px]',
  hudPill: `pointer-events-auto flex items-center gap-2 px-3 py-2 text-xs ${CABINET_GLASS_HUD_CLASS}`,
  bottomDock:
    'pointer-events-none absolute inset-x-4 bottom-4 z-20 flex flex-wrap items-center justify-center gap-2',
  dockGroup: `pointer-events-auto flex flex-wrap items-center gap-1.5 px-2.5 py-2 ${CABINET_GLASS_HUD_CLASS}`,
  dockBtnIdle:
    'inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 text-xs font-medium text-slate-200 transition hover:border-amber-300/60 hover:text-white',
  dockBtnActive:
    'inline-flex h-8 items-center gap-1.5 rounded-lg bg-amber-400 px-2.5 text-xs font-bold text-[#0B0D12] shadow',
  // Apartment slide-over drawer
  sheetBackdrop: 'fixed inset-0 z-[240] bg-black/45 backdrop-blur-[2px]',
  sheetPanel:
    `fixed inset-y-0 right-0 z-[241] flex h-full w-full max-w-md flex-col border-l shadow-2xl ${CABINET_SURFACE_BORDER_CLASS} ${CABINET_SURFACE_BG_CLASS}`,
  sheetHeader: `flex items-start justify-between gap-3 border-b px-5 py-4 ${CABINET_SURFACE_BORDER_CLASS}`,
  sheetTitle: `text-base font-bold ${CABINET_TEXT_PRIMARY_CLASS}`,
  sheetSub: `mt-0.5 text-xs ${CABINET_TEXT_MUTED_CLASS}`,
  sheetClose:
    `inline-flex size-8 items-center justify-center rounded-lg border transition hover:bg-black/5 dark:hover:bg-white/10 ${CABINET_SURFACE_BORDER_CLASS} ${CABINET_TEXT_PRIMARY_CLASS}`,
  sheetBody: 'min-h-0 flex-1 space-y-4 overflow-y-auto p-5',
  sheetHeroImg: 'h-52 w-full rounded-xl object-cover',
  specGrid: 'grid grid-cols-3 gap-2',
  specCard: `rounded-xl border p-2.5 text-center ${CABINET_SURFACE_BORDER_CLASS} ${CABINET_ELEVATED_BG_CLASS}`,
  specVal: `text-sm font-bold ${CABINET_TEXT_PRIMARY_CLASS}`,
  specLbl: `text-[10px] ${CABINET_TEXT_MUTED_CLASS}`,
  amenityRow: 'flex flex-wrap gap-1.5',
  amenityTag: `rounded-lg border px-2.5 py-1 text-[11px] ${CABINET_SURFACE_BORDER_CLASS} ${CABINET_ELEVATED_BG_CLASS} ${CABINET_TEXT_PRIMARY_CLASS}`,
  bookingBox: `space-y-3 rounded-2xl border p-4 ${CABINET_SURFACE_BORDER_CLASS} ${CABINET_ELEVATED_BG_CLASS}`,
  bookingTitle: `text-sm font-bold ${CABINET_TEXT_PRIMARY_CLASS}`,
  input: `h-9 w-full rounded-xl px-3 text-xs ${CABINET_FIELD_SURFACE_CLASS}`,
  primaryBtn: `${ACCENT_CTA_BTN_CLASS} h-10 w-full text-xs`,
  outlineBtn: `${SECONDARY_OUTLINE_BTN_CLASS} h-9 flex-1 text-xs`,
} as const;
