import {
  ACCENT_CTA_BTN_CLASS,
  CABINET_ELEVATED_BG_CLASS,
  CABINET_FIELD_SURFACE_CLASS,
  CABINET_SURFACE_BG_CLASS,
  CABINET_SURFACE_BORDER_CLASS,
  CABINET_TEXT_MUTED_CLASS,
  CABINET_TEXT_PRIMARY_CLASS,
} from '@frontend/base/themeStore';

export const checkInClasses = {
  backdrop: 'fixed inset-0 z-[255] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm',
  panel:
    `w-full max-w-lg overflow-hidden rounded-2xl border shadow-2xl ${CABINET_SURFACE_BORDER_CLASS} ${CABINET_SURFACE_BG_CLASS}`,
  header: `flex items-start justify-between gap-3 border-b px-5 py-4 ${CABINET_SURFACE_BORDER_CLASS}`,
  title: `text-lg font-bold ${CABINET_TEXT_PRIMARY_CLASS}`,
  subtitle: `mt-0.5 text-xs ${CABINET_TEXT_MUTED_CLASS}`,
  closeBtn:
    `inline-flex size-8 items-center justify-center rounded-lg border transition hover:bg-black/5 dark:hover:bg-white/10 ${CABINET_SURFACE_BORDER_CLASS} ${CABINET_TEXT_PRIMARY_CLASS}`,
  form: 'flex flex-col gap-3.5 p-5',
  row2: 'grid grid-cols-1 gap-3 sm:grid-cols-2',
  label: `mb-1 block text-xs font-medium ${CABINET_TEXT_MUTED_CLASS}`,
  input: `h-10 w-full rounded-xl px-3 text-sm ${CABINET_FIELD_SURFACE_CLASS}`,
  submitBtn: `${ACCENT_CTA_BTN_CLASS} mt-1 h-11 w-full text-sm`,
  successBox:
    `flex flex-col items-center gap-3 rounded-2xl border p-6 text-center ${CABINET_SURFACE_BORDER_CLASS} ${CABINET_ELEVATED_BG_CLASS}`,
  pinBadge:
    'rounded-xl bg-[var(--t-accent)]/15 px-5 py-2.5 font-mono text-2xl font-bold tracking-[0.25em] text-[var(--t-accent)] ring-1 ring-[var(--t-accent)]/40',
} as const;
