/**
 * Tailwind v4 Lego-словарь классов для мобильного нижнего меню и шторки бронирования/навигации.
 */
export const mobileDockClasses = {
  dock:
    'fixed inset-x-0 bottom-0 z-50 flex items-center justify-around border-t border-[var(--t-border)] bg-[var(--t-surface)]/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-12px_36px_rgba(0,0,0,0.42)] backdrop-blur-xl md:hidden',
  tabIdle:
    'flex min-w-[58px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 text-[10px] font-medium text-[var(--t-muted)] transition active:scale-95',
  tabActive:
    'flex min-w-[58px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 text-[10px] font-bold text-[var(--t-accent)] transition active:scale-95',
  centerBookBtn:
    'flex -mt-5 flex-col items-center justify-center gap-0.5 rounded-2xl bg-[image:var(--t-btn-bg)] bg-[color:var(--t-btn-bg)] px-4 py-2.5 text-[10px] font-bold text-[var(--t-btn-ink)] shadow-[0_8px_24px_rgba(0,0,0,0.45)] ring-4 ring-[var(--t-canvas)] transition active:scale-95',
  sheetBackdrop:
    'fixed inset-0 z-[70] flex items-end bg-black/65 backdrop-blur-sm md:hidden',
  sheetPanel:
    'flex max-h-[86vh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-ink)] shadow-2xl',
  sheetHandle: 'mx-auto my-2.5 h-1.5 w-12 rounded-full bg-[var(--t-border)]',
  sheetHeader:
    'flex items-center justify-between border-b border-[var(--t-border)] px-5 pb-3.5',
  sheetTitle: 'text-base font-bold text-[var(--t-ink)]',
  sheetClose:
    'inline-flex size-8 items-center justify-center rounded-full border border-[var(--t-border)] bg-[var(--t-elevated)] text-[var(--t-muted)]',
  sheetBody: 'flex flex-col gap-4 overflow-y-auto px-5 py-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]',
  fieldCard:
    'flex flex-col gap-1.5 rounded-2xl border border-[var(--t-border)] bg-[var(--t-elevated)] p-3.5',
  fieldLabel: 'text-[11px] font-semibold uppercase tracking-wider text-[var(--t-muted)]',
  dateInput:
    'w-full bg-transparent text-sm font-bold text-[var(--t-ink)] focus:outline-none',
  counterRow:
    'flex items-center justify-between rounded-2xl border border-[var(--t-border)] bg-[var(--t-elevated)] px-4 py-3 text-sm font-semibold text-[var(--t-ink)]',
  counterBtn:
    'inline-flex size-8 items-center justify-center rounded-full border border-[var(--t-border)] bg-[var(--t-surface)] text-sm font-bold text-[var(--t-ink)] disabled:opacity-35',
  primaryBtn:
    'inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[image:var(--t-btn-bg)] bg-[color:var(--t-btn-bg)] text-sm font-bold text-[var(--t-btn-ink)] shadow-lg active:scale-[0.98]',
  outlineBtn:
    'inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl border-2 border-[var(--t-accent)] bg-transparent text-sm font-bold text-[var(--t-accent)] active:scale-[0.98]',
  menuGrid: 'grid grid-cols-2 gap-2.5',
  menuTile:
    'flex flex-col items-start gap-2 rounded-2xl border border-[var(--t-border)] bg-[var(--t-elevated)] p-3.5 text-left text-xs font-semibold text-[var(--t-ink)] transition active:scale-[0.98]',
  sectionTitle:
    'text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--t-muted)]',
} as const;
