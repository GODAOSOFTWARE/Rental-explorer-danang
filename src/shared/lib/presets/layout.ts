/**
 * FSD Shared UI Presets (`shared/lib/presets/layout.ts`)
 * Centralized, strictly typed class presets & variant mappers inspired by UI-kit architecture.
 */

export const headerPresets = {
  base: 'relative z-50 shrink-0 w-full bg-[var(--t-canvas)] text-[var(--t-ink)] transition-colors',
  variants: {
    solid: 'border-b border-[var(--t-border)]',
    sticky: 'sticky top-0 z-50 bg-[var(--t-canvas)] border-b border-[var(--t-border)] shadow-[var(--t-header-shadow)]',
    transparent: 'bg-transparent text-[var(--t-ink)] border-b border-[var(--t-border)]',
  },
  inner: 'max-w-[1440px] mx-auto px-3 sm:px-6 h-[60px] flex items-center justify-between gap-3 sm:gap-5',
  utilityLink:
    'inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--t-muted)] hover:text-[var(--t-ink)] transition-colors whitespace-nowrap shrink-0 cursor-pointer',
  navLink: {
    base: 'relative inline-flex items-center gap-1 text-[13.5px] font-semibold whitespace-nowrap shrink-0 h-[60px] px-1 transition-colors cursor-pointer',
    active: 'text-[var(--t-ink)] after:content-[""] after:absolute after:left-1 after:right-1 after:bottom-0 after:h-[2px] after:rounded-full after:bg-[var(--t-accent)]',
    idle: 'text-[var(--t-muted)] hover:text-[var(--t-ink)]',
  },
  dropdownPanel:
    'absolute left-0 top-full mt-2 min-w-[240px] bg-[var(--t-surface)] border border-[var(--t-border)] rounded-xl shadow-[var(--t-dropdown-shadow)] py-2 z-50',
  dropdownPanelRight:
    'absolute right-0 top-full mt-2 min-w-[250px] bg-[var(--t-surface)] border border-[var(--t-border)] rounded-xl shadow-[var(--t-dropdown-shadow)] py-2 z-50',
  dropdownItem:
    'w-full px-3.5 py-2 text-left text-[13px] font-medium text-[var(--t-ink)] hover:bg-[var(--t-elevated)] hover:text-[var(--t-accent)] transition-colors flex items-center justify-between gap-3 cursor-pointer',
} as const;

export function getHeaderClass(variant: keyof typeof headerPresets.variants = 'sticky'): string {
  return `${headerPresets.base} ${headerPresets.variants[variant]}`;
}

export const bookingBarPresets = {
  wrapper: {
    base: 'sticky top-0 z-30 w-full transition-colors duration-200',
    floating: 'bg-transparent py-3 sm:py-4',
    stuck: 'bg-white border-b border-slate-200/90 shadow-[0_8px_24px_rgba(15,23,42,0.06)] py-2.5 sm:py-3',
  },
  pill: 'max-w-[1360px] mx-auto px-2 sm:px-2.5 py-1.5 bg-white border border-slate-200/90 rounded-full shadow-[0_10px_30px_rgba(15,23,42,0.10)] flex flex-col lg:flex-row items-stretch lg:items-center gap-2 lg:gap-0',
  searchInputBox:
    'flex-1 min-w-0 bg-[#F2F5F8] hover:bg-[#EAEFF4] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1A2024]/15 rounded-full px-4 py-2 flex items-center gap-3 transition-colors',
  divider: 'hidden lg:block w-px h-7 bg-slate-200 mx-3 shrink-0',
  segmentBtn:
    'flex items-center gap-2.5 px-3 py-1.5 rounded-full hover:bg-slate-50 transition-colors text-left cursor-pointer shrink-0 whitespace-nowrap',
  ctaBtn:
    'h-[46px] px-7 bg-[#1A2024] hover:bg-[#0D1114] text-white text-[13.5px] font-semibold rounded-full inline-flex items-center justify-center gap-2 transition-colors shrink-0 cursor-pointer whitespace-nowrap',
} as const;

export const pillTabPresets = {
  track: 'inline-flex items-center rounded-full border border-slate-200 bg-white p-0.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]',
  item: {
    base: 'px-6 py-2.5 text-[14px] font-medium rounded-full transition-colors cursor-pointer whitespace-nowrap',
    active: 'bg-[#1A2024] text-white font-semibold',
    idle: 'text-[#1A2024] hover:bg-slate-100',
  },
} as const;

export const showcaseCardPresets = {
  grid: 'grid grid-cols-1 md:grid-cols-2 gap-5',
  card: 'group relative overflow-hidden rounded-[20px] aspect-[16/10.5] bg-slate-200 cursor-pointer text-left w-full shadow-[0_4px_20px_rgba(15,23,42,0.06)]',
  image: 'w-full h-full object-cover transition-transform duration-500 group-hover:scale-105',
  scrim: 'absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent',
  footer: 'absolute inset-x-0 bottom-0 p-5 sm:p-6 flex items-end justify-between gap-4 text-white',
  title: 'text-[18px] sm:text-[21px] font-bold tracking-tight leading-snug',
} as const;

export const buttonPresets = {
  base: 'inline-flex items-center justify-center gap-2 font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap',
  variants: {
    primary: 'bg-[#1A2024] hover:bg-[#0D1114] text-white rounded-full',
    secondary: 'bg-white border border-slate-200 text-[#1A2024] hover:bg-slate-50 rounded-full',
    brand: 'bg-[#0E6F3F] hover:bg-[#0A5630] text-white rounded-full',
    accent: 'bg-[#0F52BA] hover:bg-[#0B3E8C] text-white rounded-xl',
    ghost: 'bg-transparent text-slate-700 hover:bg-slate-100 rounded-lg',
    danger: 'bg-red-600 hover:bg-red-700 text-white rounded-lg',
  },
  sizes: {
    sm: 'h-8 px-3.5 text-xs',
    md: 'h-10 px-5 text-sm',
    lg: 'h-12 px-7 text-[15px]',
  },
} as const;
