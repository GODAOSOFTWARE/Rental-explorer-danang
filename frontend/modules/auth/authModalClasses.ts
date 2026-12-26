import {
  CABINET_ELEVATED_BG_CLASS,
  CABINET_SURFACE_BG_CLASS,
  CABINET_SURFACE_BORDER_CLASS,
  CABINET_TEXT_MUTED_CLASS,
  CABINET_TEXT_PRIMARY_CLASS,
} from '@frontend/base/themeStore';

export const authModalClasses = {
  backdrop: 'fixed inset-0 z-[260] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm',
  panel:
    `relative w-full max-w-md overflow-hidden rounded-2xl border shadow-2xl ${CABINET_SURFACE_BORDER_CLASS} ${CABINET_SURFACE_BG_CLASS}`,
  header: `flex items-start justify-between gap-3 border-b px-5 py-4 ${CABINET_SURFACE_BORDER_CLASS}`,
  title: `text-lg font-bold ${CABINET_TEXT_PRIMARY_CLASS}`,
  subtitle: `mt-0.5 text-xs ${CABINET_TEXT_MUTED_CLASS}`,
  closeBtn:
    `inline-flex size-8 items-center justify-center rounded-lg border transition hover:bg-black/5 dark:hover:bg-white/10 ${CABINET_SURFACE_BORDER_CLASS} ${CABINET_TEXT_PRIMARY_CLASS}`,
  body: 'flex flex-col gap-4 p-5',
  googleBtn:
    'flex h-11 w-full items-center justify-center gap-2.5 rounded-xl bg-white px-4 text-sm font-semibold text-slate-900 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 disabled:opacity-50',
  dividerRow: 'flex items-center gap-3',
  dividerLine: `h-px flex-1 border-t ${CABINET_SURFACE_BORDER_CLASS}`,
  dividerText: `text-[11px] font-medium uppercase tracking-wider ${CABINET_TEXT_MUTED_CLASS}`,
  providerGrid: 'grid grid-cols-2 gap-2',
  providerBtn:
    `flex h-10 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition hover:border-[var(--t-accent)]/60 disabled:opacity-50 ${CABINET_SURFACE_BORDER_CLASS} ${CABINET_ELEVATED_BG_CLASS} ${CABINET_TEXT_PRIMARY_CLASS}`,
  errorBox: 'rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300',
  euBox: `rounded-xl border p-3 ${CABINET_SURFACE_BORDER_CLASS} ${CABINET_ELEVATED_BG_CLASS}`,
  euTitle: `text-[11px] font-semibold uppercase tracking-wider ${CABINET_TEXT_MUTED_CLASS}`,
  euList: 'mt-2 flex flex-wrap gap-1.5',
  euChip: `rounded-md border px-2 py-0.5 text-[10px] ${CABINET_SURFACE_BORDER_CLASS} ${CABINET_TEXT_MUTED_CLASS}`,
} as const;
