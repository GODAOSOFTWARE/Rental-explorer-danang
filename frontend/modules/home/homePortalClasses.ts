import {
  ACCENT_CTA_BTN_CLASS,
  CABINET_CANVAS_BG_CLASS,
  CABINET_CARD_CLASS,
  CABINET_SURFACE_BORDER_CLASS,
  CABINET_TEXT_MUTED_CLASS,
  CABINET_TEXT_PRIMARY_CLASS,
  SECONDARY_OUTLINE_BTN_CLASS,
} from '@frontend/base/themeStore';

/**
 * Tailwind v4 Lego-словарь классов для главной страницы портала.
 *
 * Все плашки, кнопки и акценты используют CSS-переменные активной темы
 * (`--t-surface`, `--t-elevated`, `--t-border`, `--t-accent`, `--t-btn-bg`),
 * поэтому в Новогодней теме подложки елово-зелёные (#0b2621), в Ночной — глубокий индиго,
 * в Премиум — обсидиан, в Дневной — чистый светлый тон.
 */
export const homePortalClasses = {
  page: `min-h-0 flex-1 overflow-y-auto scroll-smooth ${CABINET_CANVAS_BG_CLASS}`,
  heroViewport:
    'relative flex min-h-[78vh] w-full flex-col justify-end overflow-hidden bg-[var(--t-canvas)] pb-10 pt-24 sm:min-h-[88vh] md:min-h-[90vh] md:pb-[92px] md:pt-28',
  heroBgImg:
    'pointer-events-none absolute inset-0 h-full w-full object-cover object-center',
  heroScrim:
    'pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060A14]/82 via-[#060A14]/45 to-[#060A14]/20 after:pointer-events-none after:absolute after:inset-0 after:bg-gradient-to-t after:from-[var(--t-canvas)]/92 after:via-transparent after:to-[#060A14]/35',
  container: 'mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-4 pb-28 pt-8 sm:px-6 md:py-12 lg:px-8',
  heroGrid:
    'relative z-10 mx-auto flex w-full max-w-[1440px] flex-col justify-center px-4 sm:px-6 lg:px-8',
  heroCopyCol: 'flex max-w-3xl flex-col gap-5',
  heroEyebrow:
    'text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--t-accent)] drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]',
  heroTitle:
    'font-serif text-4xl font-bold leading-[1.08] tracking-tight text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.65)] sm:text-5xl lg:text-[54px]',
  heroDesc:
    'max-w-2xl text-sm leading-relaxed text-slate-200/95 drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)] sm:text-[15px]',
  heroActions: 'flex flex-wrap items-center gap-2.5 pt-2',
  heroActionDarkBtn:
    'inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[var(--t-accent)]/60 bg-[var(--t-surface)]/95 px-4 text-xs font-semibold text-[var(--t-ink)] shadow-[0_10px_28px_rgba(0,0,0,0.24)] backdrop-blur-xl transition hover:border-[var(--t-accent)] hover:bg-[var(--t-elevated)]/95 active:scale-[0.98] sm:text-[13px]',
  heroActionAccentBtn:
    'inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[image:var(--t-btn-bg)] bg-[color:var(--t-btn-bg)] px-5 text-xs font-bold text-[var(--t-btn-ink)] shadow-lg transition hover:brightness-110 active:scale-[0.98] sm:text-[13px]',
  sectionHeader: 'flex flex-col gap-4',
  sectionTitleRow: 'flex flex-wrap items-end justify-between gap-4',
  sectionTitle: `text-2xl font-bold tracking-tight ${CABINET_TEXT_PRIMARY_CLASS}`,
  sectionSub: `mt-1 text-sm ${CABINET_TEXT_MUTED_CLASS}`,
  catalogToolbar:
    'flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)]/85 p-2 shadow-sm backdrop-blur-md',
  categoryTabsRow:
    'flex min-w-0 flex-1 flex-wrap items-center gap-1',
  categoryTabIdle:
    `inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition ${CABINET_TEXT_MUTED_CLASS} hover:bg-[var(--t-elevated)] hover:text-[var(--t-ink)]`,
  categoryTabActive:
    'inline-flex h-9 items-center gap-1.5 rounded-xl bg-[image:var(--t-btn-bg)] bg-[color:var(--t-btn-bg)] px-3.5 text-xs font-bold text-[var(--t-btn-ink)] shadow-sm',
  categoryCountIdle:
    'rounded-md bg-[var(--t-elevated)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--t-muted)]',
  categoryCountActive:
    'rounded-md bg-black/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--t-btn-ink)]',
  toolbarRightGroup:
    'flex flex-wrap items-center gap-2',
  areaRangeWrap:
    'inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--t-border)] bg-[var(--t-elevated)] px-2.5 text-xs',
  areaRangeLabel:
    `text-[11px] font-medium ${CABINET_TEXT_MUTED_CLASS}`,
  areaRangeInput:
    'w-12 rounded-md border border-[var(--t-border)]/80 bg-[var(--t-surface)] px-1.5 py-0.5 text-center font-mono text-xs font-semibold text-[var(--t-ink)] outline-none transition focus:border-[var(--t-accent)] [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
  areaRangeClear:
    'ml-0.5 inline-flex size-5 items-center justify-center rounded-md text-[var(--t-muted)] transition hover:bg-black/10 hover:text-[var(--t-ink)]',
  currencyRow: 'inline-flex h-9 items-center gap-1 rounded-xl border border-[var(--t-border)] bg-[var(--t-elevated)] p-1',
  currencyIdle: `rounded-lg px-2.5 py-1 text-xs font-medium ${CABINET_TEXT_MUTED_CLASS} hover:text-[var(--t-ink)]`,
  currencyActive: 'rounded-lg bg-[var(--t-accent)] px-2.5 py-1 text-xs font-bold text-[#0B0D12]',
  aptGrid: 'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3',
  aptCard: `${CABINET_CARD_CLASS} group flex flex-col overflow-hidden hover:border-[var(--t-accent)]/60`,
  aptMediaWrap: 'relative h-48 w-full overflow-hidden bg-black/20',
  aptImg: 'h-full w-full object-cover transition duration-500 group-hover:scale-105',
  aptBadgeRow: 'absolute inset-x-3 top-3 flex items-center justify-between gap-2',
  statusAvail: 'rounded-lg bg-emerald-500/90 px-2.5 py-1 text-[11px] font-bold text-white shadow',
  statusReserved: 'rounded-lg bg-amber-500/90 px-2.5 py-1 text-[11px] font-bold text-black shadow',
  statusOccupied: 'rounded-lg bg-slate-800/90 px-2.5 py-1 text-[11px] font-semibold text-slate-200 shadow',
  favBtn:
    'inline-flex size-8 items-center justify-center rounded-lg bg-black/55 text-white backdrop-blur transition hover:bg-black/75',
  aptBody: 'flex flex-1 flex-col gap-3 p-4',
  aptTop: 'flex items-start justify-between gap-2',
  aptCode: 'text-xs font-mono font-semibold text-[var(--t-accent)]',
  aptTitle: `text-base font-bold leading-snug ${CABINET_TEXT_PRIMARY_CLASS}`,
  aptMeta: `flex flex-wrap items-center gap-3 text-xs ${CABINET_TEXT_MUTED_CLASS}`,
  aptPriceRow: `mt-auto flex items-end justify-between border-t pt-3 ${CABINET_SURFACE_BORDER_CLASS}`,
  aptPrice: `text-lg font-bold tabular-nums ${CABINET_TEXT_PRIMARY_CLASS}`,
  aptPriceUnit: `text-xs font-normal ${CABINET_TEXT_MUTED_CLASS}`,
  aptBtns: 'flex items-center gap-1.5',
  miniActionBtn: `${SECONDARY_OUTLINE_BTN_CLASS} h-8 px-2.5 text-xs`,
  miniPrimaryBtn: `${ACCENT_CTA_BTN_CLASS} h-8 px-3 text-xs`,
} as const;
