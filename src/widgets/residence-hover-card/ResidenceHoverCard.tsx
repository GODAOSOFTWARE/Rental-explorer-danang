import { MessageSquare, Play, X } from 'lucide-react';
import { LE_AM_178_BUILDING } from '@/src/entities/building/model/leAm178';
import { SafeImage } from '@/src/shared/ui/SafeImage';
import { useI18n } from '@/src/shared/lib/i18n';
import { useCurrency } from '@/src/shared/lib/currency';

interface ResidenceHoverCardProps {
  visible: boolean;
  totalUnits: number;
  availableUnits: number;
  minPriceUsd: number;
  maxPriceUsd: number;
  onDismiss: () => void;
  onSelectBuilding: () => void;
  onOpenMediaTour: () => void;
  onOpenChat: () => void;
}

export function ResidenceHoverCard({
  visible,
  totalUnits,
  availableUnits,
  minPriceUsd,
  maxPriceUsd,
  onDismiss,
  onSelectBuilding,
  onOpenMediaTour,
  onOpenChat,
}: ResidenceHoverCardProps) {
  const { t, lang } = useI18n();
  const { formatUsdSeed } = useCurrency();
  if (!visible) return null;

  const minBundle = formatUsdSeed(minPriceUsd, lang);
  const maxBundle = formatUsdSeed(maxPriceUsd, lang);

  return (
    <aside
      className="absolute right-4 bottom-24 sm:right-6 z-20 w-[calc(100%-32px)] max-w-[320px] max-h-[calc(100%-132px)] overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-[0_14px_38px_rgba(15,23,42,0.14)] transition-opacity duration-200"
      aria-label="Lê Am 178"
    >
      <div className="relative h-32">
        <SafeImage
          src={LE_AM_178_BUILDING.heroPhoto}
          alt={`${LE_AM_178_BUILDING.name} — ${LE_AM_178_BUILDING.address}`}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/20 to-transparent" />
        <button
          type="button"
          onClick={onDismiss}
          className="absolute top-2.5 right-2.5 w-7 h-7 flex items-center justify-center rounded-md bg-slate-900/60 text-white hover:bg-slate-900/80 transition-colors cursor-pointer"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
        <div className="absolute bottom-2.5 left-3.5 right-3.5 text-white">
          <h2 className="text-base font-semibold leading-tight">{t('explorer.address')}</h2>
          <p className="text-xs text-slate-200 mt-0.5">
            {LE_AM_178_BUILDING.district} · {LE_AM_178_BUILDING.floorsCount} {t('explorer.floors')} · {t('hover.openRoofNote')}
          </p>
        </div>
      </div>

      <div className="p-4 space-y-3.5">
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>
            {t('hover.units')}: <strong className="text-slate-900 tabular-nums">{totalUnits}</strong>
            {' · '}
            {t('hover.available')}: <strong className="text-emerald-700 tabular-nums">{availableUnits}</strong>
          </span>
        </div>

        <div className="flex items-start justify-between gap-2 border-t border-b border-slate-100 py-2.5">
          <span className="text-xs text-slate-500 pt-0.5">{t('hover.monthly')}</span>
          <div className="text-right font-mono tabular-nums">
            <div className="text-sm font-semibold text-slate-900">
              {minBundle.primary} – {maxBundle.primary}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {minBundle.secondary}
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-600 flex items-center justify-between">
          <span>{lang === 'vi' ? 'Zalo / Hotline' : t('hover.contact')}</span>
          <span className="font-mono text-slate-800">
            {lang === 'vi' ? LE_AM_178_BUILDING.contactPhone : LE_AM_178_BUILDING.contactTelegram}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenMediaTour}
            className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            <span>{t('hover.media')}</span>
          </button>
          <button
            type="button"
            onClick={onOpenChat}
            className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{t('hover.chat')}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onSelectBuilding}
          className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#0F52BA] rounded-lg hover:bg-[#0B3E8C] transition-colors cursor-pointer"
        >
          {t('hover.pickRoom')}
        </button>
      </div>
    </aside>
  );
}
