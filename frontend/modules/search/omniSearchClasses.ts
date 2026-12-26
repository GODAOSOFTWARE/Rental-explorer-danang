/**
 * Tailwind v4 Lego-словарь стилей для сквозного поиска (`OmniSearchPanel.vue`).
 *
 * Визуальный ориентир: тёмная графитовая командная панель в стиле Google Cloud Console Search:
 * верхняя строка ввода с крестиком очистки и пристыкованной кнопкой `Search`,
 * сгруппированные секции (`Лучшие совпадения`, `Апартаменты`, `Рестораны и кафе`, `Магазины`, `Больницы`, `Места и районы`)
 * с раскрытием `Show more` / `Show less` и чистыми метаданными без лишних пилюль.
 */
export const omniSearchClasses = {
  backdrop:
    'fixed inset-0 z-[90] flex items-start justify-center bg-black/55 px-3 pt-4 backdrop-blur-[2px] sm:px-6 sm:pt-12',
  panel:
    'flex w-full max-w-[780px] flex-col overflow-hidden rounded-xl border border-white/15 bg-[#1F2430] text-zinc-100 shadow-[0_28px_72px_rgba(0,0,0,0.72)]',
  topBar:
    'flex items-stretch border-b border-white/12 bg-[#2B3140]',
  inputWrap:
    'flex min-w-0 flex-1 items-center gap-2.5 px-4 py-3',
  input:
    'w-full min-w-0 bg-transparent text-sm font-medium text-white placeholder:text-zinc-400 focus:outline-none',
  clearBtn:
    'inline-flex size-7 shrink-0 items-center justify-center rounded-md text-zinc-300 transition hover:bg-white/10 hover:text-white',
  searchSubmitBtn:
    'inline-flex shrink-0 items-center gap-2 border-l border-white/12 bg-[#2A3B59] px-5 text-sm font-semibold text-[#A8C7FA] transition hover:bg-[#33486C] hover:text-white',
  filterRow:
    'flex items-center gap-1 overflow-x-auto border-b border-white/10 bg-[#1B202B] px-3 py-2',
  filterTab:
    'shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium text-zinc-400 transition hover:bg-white/6 hover:text-zinc-100',
  filterTabActive:
    'shrink-0 whitespace-nowrap rounded-md bg-[#2A3B59] px-2.5 py-1 text-xs font-semibold text-[#A8C7FA]',
  resultsScroll:
    'max-h-[min(68vh,560px)] overflow-y-auto divide-y divide-white/10 bg-[#1F2430]',
  sectionBlock:
    'py-2',
  sectionHeader:
    'flex items-center justify-between gap-3 px-4 pb-1.5 pt-1.5',
  sectionTitle:
    'text-[12px] font-medium text-zinc-400',
  showMoreBtn:
    'inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium text-[#8AB4F8] transition hover:bg-white/6 hover:text-[#AECBFA]',
  rowBtn:
    'group flex w-full items-center gap-3.5 px-4 py-2.5 text-left transition-colors hover:bg-white/7 focus:outline-none',
  rowBtnActive:
    'group flex w-full items-center gap-3.5 bg-[#2B3447] px-4 py-2.5 text-left transition-colors focus:outline-none',
  iconSlot:
    'inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-white/6 text-zinc-200',
  textCol:
    'min-w-0 flex-1',
  rowTitle:
    'truncate text-[13.5px] font-medium text-[#E8EAED] underline decoration-zinc-500/70 underline-offset-2 group-hover:text-white group-hover:decoration-white',
  rowTitleActive:
    'truncate text-[13.5px] font-medium text-white underline decoration-[#8AB4F8] underline-offset-2',
  rowMeta:
    'mt-0.5 truncate text-xs text-zinc-400 tabular-nums',
  rowHint:
    'hidden shrink-0 text-[11px] font-medium text-zinc-400 transition group-hover:text-[#A8C7FA] sm:inline-flex items-center gap-1',
  emptyBox:
    'flex flex-col items-center justify-center gap-2.5 px-6 py-12 text-center',
  emptyTitle:
    'text-sm font-semibold text-zinc-200',
  emptySub:
    'max-w-md text-xs text-zinc-400',
  emptyResetBtn:
    'mt-1 inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/6 px-3.5 py-1.5 text-xs font-semibold text-[#A8C7FA] transition hover:bg-white/12',
  footerBar:
    'flex items-center justify-between gap-3 border-t border-white/10 bg-[#191D27] px-4 py-2 text-[11px] text-zinc-400',
  kbd:
    'rounded border border-white/15 bg-white/6 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300',
} as const;
