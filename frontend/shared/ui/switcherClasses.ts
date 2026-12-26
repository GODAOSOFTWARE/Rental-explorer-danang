import {
  CABINET_SURFACE_BG_CLASS,
  CABINET_SURFACE_BORDER_CLASS,
  CABINET_TEXT_PRIMARY_CLASS,
} from '@frontend/base/themeStore';

export const switcherClasses = {
  wrap: 'relative inline-flex items-center',
  trigger:
    'inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--t-border)] bg-[var(--t-surface)]/92 px-3 text-xs font-semibold text-[var(--t-ink)] backdrop-blur-md transition hover:border-[var(--t-accent)]/65 hover:bg-[var(--t-elevated)]',
  menu:
    `absolute right-0 top-[calc(100%+0.5rem)] z-[90] w-44 overflow-hidden rounded-2xl border p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.55)] backdrop-blur-xl ${CABINET_SURFACE_BORDER_CLASS} ${CABINET_SURFACE_BG_CLASS}`,
  item:
    `flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition hover:bg-[var(--t-elevated)] ${CABINET_TEXT_PRIMARY_CLASS}`,
  itemActive:
    'flex w-full items-center justify-between gap-2 rounded-xl bg-[var(--t-accent)]/15 px-3 py-2 text-left text-xs font-semibold text-[var(--t-accent)]',
  swatchRow: 'inline-flex items-center gap-1',
  swatchDot: 'size-2.5 rounded-full border border-white/25',
  subLabel: 'text-[10px] opacity-70',
} as const;
