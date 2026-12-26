import { CABINET_GLASS_HUD_CLASS } from '@frontend/base/themeStore';

export const fpsTourClasses = {
  backdrop: 'fixed inset-0 z-[270] flex flex-col bg-[#060911]',
  topBar: 'flex items-center justify-between gap-3 border-b border-white/10 bg-[#0B0F1A]/95 px-4 py-3 text-slate-100',
  title: 'text-sm font-bold',
  sub: 'text-[11px] text-slate-400',
  stage: 'relative min-h-0 flex-1 overflow-hidden',
  bottomBar: 'pointer-events-none absolute inset-x-4 bottom-4 z-20 flex flex-wrap items-center justify-between gap-2',
  pillGroup: `pointer-events-auto flex flex-wrap items-center gap-1.5 px-2.5 py-2 ${CABINET_GLASS_HUD_CLASS}`,
  tpBtn:
    'rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-amber-300 hover:text-amber-200',
  exitBtn:
    'inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 text-xs font-semibold text-white transition hover:bg-rose-500/30',
} as const;
