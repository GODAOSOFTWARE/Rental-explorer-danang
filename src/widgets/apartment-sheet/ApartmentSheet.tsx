import { useState } from 'react';
import { ChevronLeft, ChevronRight, Compass, MessageSquare, Play, X } from 'lucide-react';
import { ApartmentEntity, type ApartmentRecord } from '@/src/entities/apartment/model/types';
import { BookingForm } from '@/src/features/book-apartment/BookingForm';
import { formatArea } from '@/src/shared/lib/format';
import { SafeImage } from '@/src/shared/ui/SafeImage';
import { useI18n } from '@/src/shared/lib/i18n';
import { useCurrency } from '@/src/shared/lib/currency';

interface ApartmentSheetProps {
  apartment: ApartmentRecord | null;
  onClose: () => void;
  onOpenChat: (apartmentCode: string) => void;
  onOpenVideo: (apartment: ApartmentRecord) => void;
  onOpenFpsTour: (apartmentId: string) => void;
}

export function ApartmentSheet({ apartment, onClose, onOpenChat, onOpenVideo, onOpenFpsTour }: ApartmentSheetProps) {
  const { t, lang } = useI18n();
  const { formatByLanguage, formatUsdSeed, usdToVnd } = useCurrency();
  const [photoIdx, setPhotoIdx] = useState(0);

  if (!apartment) return null;

  const baseVnd = apartment.priceMonthlyVnd ?? usdToVnd(apartment.priceMonthlyUsd);
  const priceBundle = formatByLanguage(baseVnd, lang);
  const nightlyBundle = formatUsdSeed(apartment.priceNightlyUsd, lang);
  const depositBundle = formatUsdSeed(apartment.depositUsd, lang);

  const entity = new ApartmentEntity(apartment);
  const safeIdx = photoIdx % apartment.photos.length;
  const activePhoto = apartment.photos[safeIdx];

  const statusTone =
    apartment.status === 'available'
      ? 'text-emerald-700'
      : apartment.status === 'reserved'
        ? 'text-amber-700'
        : 'text-slate-600';

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/25" onClick={onClose}>
      <aside
        className="w-full max-w-[500px] h-full bg-white border-l border-slate-200 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        aria-label={`Apartment ${apartment.code}`}
      >
        {/* Top bar */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="min-w-0">
            <div className="text-xs text-slate-500">
              <span>
                {t('dock.floor')} {apartment.floor}
              </span>
              <span aria-hidden="true"> · </span>
              <span>{entity.getCategoryLabel(lang)}</span>
              <span aria-hidden="true"> · </span>
              <span className={`font-medium ${statusTone}`}>{t(`apt.status.${apartment.status}`)}</span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 truncate">
              {t('tour.unitLabel')} {apartment.code} — {apartment.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors shrink-0 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Gallery */}
          <div className="relative h-60 rounded-xl overflow-hidden bg-slate-100">
            <SafeImage src={activePhoto} alt={`Apartment ${apartment.code}`} className="w-full h-full object-cover" />
            {apartment.photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setPhotoIdx((p) => (p - 1 + apartment.photos.length) % apartment.photos.length)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg bg-white/90 text-slate-900 shadow hover:bg-white cursor-pointer"
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPhotoIdx((p) => (p + 1) % apartment.photos.length)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg bg-white/90 text-slate-900 shadow hover:bg-white cursor-pointer"
                  aria-label="Next photo"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}
            <div className="absolute bottom-3 left-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenVideo(apartment)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900/80 rounded-lg hover:bg-slate-900 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{t('apt.watchOverview')}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenFpsTour(apartment.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F52BA] rounded-lg hover:bg-[#0B3E8C] transition-colors cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{t('apt.fpsTour')}</span>
              </button>
            </div>
            <div className="absolute bottom-3 right-3 px-2 py-1 text-xs font-mono text-white bg-slate-900/70 rounded-md tabular-nums">
              {safeIdx + 1} / {apartment.photos.length}
            </div>
          </div>

          {/* Core metrics strip */}
          <div className="grid grid-cols-4 gap-3 border-y border-slate-100 py-4 text-center">
            <div>
              <div className="text-xs text-slate-500">{t('apt.area')}</div>
              <div className="text-sm font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                {formatArea(apartment.areaSqm)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">{t('apt.bedrooms')}</div>
              <div className="text-sm font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                {apartment.bedrooms}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">{t('apt.bathrooms')}</div>
              <div className="text-sm font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                {apartment.bathrooms}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">{t('apt.exposure')}</div>
              <div className="text-sm font-semibold text-slate-900 mt-0.5 truncate">{apartment.exposure}</div>
            </div>
          </div>

          {/* Pricing & description */}
          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <span className="text-2xl font-bold text-slate-900 font-mono tabular-nums">
                  {priceBundle.primary}
                </span>
                <span className="text-xs text-slate-500 ml-1.5">{t('apt.perMonth')}</span>
                <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                  {priceBundle.secondary}
                </div>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-600 shrink-0">
                {nightlyBundle.primary} {t('apt.perNight')}
              </span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{apartment.description}</p>
            <div className="text-xs text-slate-500">
              {t('apt.view')}: <span className="text-slate-800">{apartment.viewLabel}</span> · {t('apt.deposit')}:{' '}
              <span className="font-mono tabular-nums text-slate-800">{depositBundle.primary}</span>
            </div>
          </div>

          {/* Amenities */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">{t('apt.amenities')}</h3>
            <div className="grid grid-cols-2 gap-y-1.5 gap-x-4 text-xs text-slate-700">
              {apartment.amenities.map((item) => (
                <div key={item} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300 shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Booking form */}
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">{t('apt.bookingTitle')}</h3>
              <button
                type="button"
                onClick={() => onOpenChat(apartment.code)}
                className="flex items-center gap-1.5 text-xs font-medium text-[#0F52BA] hover:text-[#0B3E8C] cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{t('apt.askQuestion')}</span>
              </button>
            </div>
            <BookingForm apartment={apartment} />
          </div>
        </div>
      </aside>
    </div>
  );
}
