/**
 * Tailwind v4 Lego-словарь классов для единой шапки HAVILAND · RENTAL EXPLORER.
 *
 * Как работает:
 * - Высота `<header>` строго фиксирована (`h-[72px]`) в обоих состояниях (над фото и прилипшем),
 *   поэтому при скролле ничего не прыгает.
 * - Все плашки и сама капсула используют переменные активной темы (`--t-surface`, `--t-elevated`,
 *   `--t-border`, `--t-accent`), поэтому на Новогодней теме они елово-зелёные как карточки.
 * - Кнопка Search сделана в акцентной обводке (контурной), чтобы акцентная заливка оставалась на Online Check-in.
 */
export const topBarClasses = {
  headerBase:
    'pointer-events-none sticky top-0 z-50 flex h-[72px] w-full shrink-0 items-center bg-transparent',
  headerDocked:
    'bg-transparent',
  headerFloating:
    'bg-transparent',
  overHeroOffset: '-mt-[72px]',
  inner:
    'mx-auto flex w-full max-w-[1440px] items-center justify-between gap-2.5 px-4 sm:px-6 lg:px-8',
  searchShell:
    'pointer-events-auto flex h-[52px] min-w-0 flex-1 items-center gap-2 rounded-full border border-[var(--t-accent)]/60 bg-[var(--t-surface)]/95 p-1.5 pl-2.5 text-[var(--t-ink)] shadow-[0_12px_32px_rgba(0,0,0,0.24)] backdrop-blur-xl transition-colors duration-200 sm:gap-3 sm:pl-3',
  brandBtn:
    'group inline-flex shrink-0 items-center gap-2.5 rounded-full pr-1 text-left transition hover:opacity-95',
  brandMark:
    'inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-[var(--t-accent)]/55 bg-[var(--t-accent)]/12 text-[var(--t-accent)]',
  brandTitle:
    'text-[12.5px] font-extrabold leading-none tracking-[0.06em] text-[var(--t-ink)] uppercase',
  brandSub:
    'mt-1 text-[8.5px] font-bold leading-none tracking-[0.15em] text-[var(--t-accent)] uppercase',
  divider:
    'hidden h-6 w-px shrink-0 bg-[var(--t-border)] lg:block',
  dividerSm:
    'hidden h-6 w-px shrink-0 bg-[var(--t-border)] sm:block',
  filterGroup:
    'flex min-w-0 flex-1 items-center justify-evenly gap-1 px-1',
  dateField:
    'hidden shrink-0 flex-col justify-center rounded-full px-2 py-1 text-left transition hover:bg-[var(--t-elevated)]/70 lg:inline-flex',
  dateLabel:
    'block text-[10px] font-medium leading-none text-[var(--t-muted)]',
  dateInput:
    'mt-0.5 w-[102px] shrink-0 bg-transparent text-xs font-semibold text-[var(--t-ink)] focus:outline-none',
  guestsWrap:
    'relative hidden shrink-0 md:block',
  guestsBtn:
    'inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold text-[var(--t-ink)] transition hover:bg-[var(--t-elevated)]/70 sm:text-[13px]',
  filterWrap:
    'relative hidden shrink-0 md:block',
  filterBtn:
    'inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-semibold text-[var(--t-ink)] transition hover:bg-[var(--t-elevated)]/70 sm:text-[13px]',
  filterBtnActive:
    'inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--t-accent)]/15 px-2.5 text-xs font-bold text-[var(--t-accent)] transition sm:text-[13px]',
  filterBadge:
    'inline-flex size-4 items-center justify-center rounded-full bg-[var(--t-accent)] font-mono text-[10px] font-bold text-[#0B0D12]',
  searchCta:
    'inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full border-2 border-[var(--t-accent)] bg-transparent px-4 text-xs font-bold text-[var(--t-accent)] transition hover:bg-[var(--t-accent)]/15 active:scale-[0.98] xl:px-5 sm:text-[13px]',
  actionsRow:
    'pointer-events-auto flex shrink-0 items-center gap-2',
  pillWrap:
    'relative',
  pillBtn:
    'inline-flex h-[52px] items-center gap-2 rounded-full border border-[var(--t-accent)]/60 bg-[var(--t-surface)]/95 px-4 text-xs font-semibold text-[var(--t-ink)] shadow-[0_12px_32px_rgba(0,0,0,0.24)] backdrop-blur-xl transition hover:border-[var(--t-accent)] hover:bg-[var(--t-elevated)]/95 sm:text-[13px]',
  pillBtnActive:
    'inline-flex h-[52px] items-center gap-2 rounded-full border border-[var(--t-accent)] bg-[var(--t-elevated)]/95 px-4 text-xs font-semibold text-[var(--t-accent)] shadow-[0_12px_32px_rgba(0,0,0,0.28)] backdrop-blur-xl sm:text-[13px]',
  iconPillBtn:
    'hidden size-[52px] shrink-0 items-center justify-center rounded-full border border-[var(--t-accent)]/60 bg-[var(--t-surface)]/95 text-[var(--t-ink)] shadow-[0_12px_32px_rgba(0,0,0,0.24)] backdrop-blur-xl transition hover:border-[var(--t-accent)] hover:bg-[var(--t-elevated)]/95 hover:text-[var(--t-accent)] xl:inline-flex',
  iconPillBtnActive:
    'hidden size-[52px] shrink-0 items-center justify-center rounded-full border border-[var(--t-accent)] bg-[var(--t-elevated)]/95 text-[var(--t-accent)] shadow-[0_12px_32px_rgba(0,0,0,0.28)] backdrop-blur-xl xl:inline-flex',
  dropdownMenu:
    'absolute right-0 top-[calc(100%+0.5rem)] z-[60] w-72 rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)]/98 p-2 text-[var(--t-ink)] shadow-[0_20px_50px_rgba(0,0,0,0.45)] backdrop-blur-xl',
  dropdownMenuUp:
    'absolute right-0 bottom-[calc(100%+0.5rem)] z-[60] w-72 rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)]/98 p-2 text-[var(--t-ink)] shadow-[0_-18px_48px_rgba(0,0,0,0.45)] backdrop-blur-xl',
  filterPopover:
    'absolute right-0 top-[calc(100%+0.5rem)] z-[60] w-[390px] max-w-[90vw] rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)]/98 p-3.5 text-[var(--t-ink)] shadow-[0_24px_60px_rgba(0,0,0,0.5)] backdrop-blur-xl',
  filterPopoverUp:
    'absolute right-0 bottom-[calc(100%+0.5rem)] z-[60] w-[390px] max-w-[90vw] rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)]/98 p-3.5 text-[var(--t-ink)] shadow-[0_-24px_60px_rgba(0,0,0,0.5)] backdrop-blur-xl',
  dropdownItem:
    'flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[var(--t-ink)] transition hover:bg-[var(--t-elevated)]',
  dropdownItemActive:
    'flex w-full items-center justify-between gap-2.5 rounded-xl bg-[var(--t-accent)]/15 px-3 py-2 text-left text-xs font-semibold text-[var(--t-accent)]',
  dropdownSectionTitle:
    'px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--t-muted)]',
  dropdownDivider:
    'my-1.5 h-px w-full bg-[var(--t-border)]',
  counterRow:
    'flex items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-xs text-[var(--t-ink)]',
  counterControls:
    'inline-flex items-center gap-2',
  counterBtn:
    'inline-flex size-6 items-center justify-center rounded-full border border-[var(--t-border)] bg-[var(--t-elevated)] text-xs font-bold text-[var(--t-ink)] transition hover:border-[var(--t-accent)]/60 disabled:opacity-35',
} as const;
