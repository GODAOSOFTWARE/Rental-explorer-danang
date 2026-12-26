import {
  ACCENT_CTA_BTN_CLASS,
  CABINET_SURFACE_BORDER_CLASS,
  CABINET_TEXT_PRIMARY_CLASS,
  SECONDARY_OUTLINE_BTN_CLASS,
} from '@frontend/base/themeStore';

export const uiButtonClasses = {
  base: 'inline-flex items-center justify-center gap-2 font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--t-accent)]/50 disabled:pointer-events-none disabled:opacity-45',
  sizes: {
    sm: 'h-8 rounded-lg px-2.5 text-xs',
    md: 'h-9 rounded-xl px-3.5 text-xs',
    lg: 'h-11 rounded-xl px-5 text-sm',
  },
  variants: {
    primary: ACCENT_CTA_BTN_CLASS,
    secondary: SECONDARY_OUTLINE_BTN_CLASS,
    ghost: `rounded-lg bg-transparent hover:bg-black/5 dark:hover:bg-white/10 ${CABINET_TEXT_PRIMARY_CLASS}`,
    danger: `rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20`,
    subtle: `rounded-xl border ${CABINET_SURFACE_BORDER_CLASS} bg-[var(--t-elevated)] ${CABINET_TEXT_PRIMARY_CLASS} hover:border-[var(--t-accent)]/50`,
  },
} as const;
