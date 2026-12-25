import { useMemo, useState } from 'react';
import { ArrowRight, Phone, Play } from 'lucide-react';
import { ApartmentEntity, type RoomCategory } from '@/src/entities/apartment/model/types';
import { LE_AM_178_BUILDING } from '@/src/entities/building/model/leAm178';
import { useResidenceStore } from '@/src/app/providers/ResidenceStore';
import { filterApartments, getPriceBounds } from '@/src/features/filter-apartments/model';
import { formatArea } from '@/src/shared/lib/format';
import { SafeImage } from '@/src/shared/ui/SafeImage';
import { useI18n } from '@/src/shared/lib/i18n';
import { useCurrency } from '@/src/shared/lib/currency';

interface ResidenceOverviewPageProps {
  onSelectApartment: (apartmentId: string) => void;
  onGoTo3D: () => void;
  onOpenBuildingTour: () => void;
  onOpenChat: () => void;
}

export function ResidenceOverviewPage({
  onSelectApartment,
  onGoTo3D,
  onOpenBuildingTour,
  onOpenChat,
}: ResidenceOverviewPageProps) {
  const { apartments } = useResidenceStore();
  const { lang } = useI18n();
  const { formatByLanguage, formatUsdSeed, usdToVnd } = useCurrency();
  const [floorFilter, setFloorFilter] = useState<number | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'available'>('all');
  const [categoryFilter, setCategoryFilter] = useState<RoomCategory | 'all'>('all');

  const filtered = useMemo(() => {
    const base = filterApartments(apartments, {
      floor: floorFilter,
      status: statusFilter,
      rooms: 'all',
    });
    return categoryFilter === 'all' ? base : base.filter((a) => a.category === categoryFilter);
  }, [apartments, floorFilter, statusFilter, categoryFilter]);

  const { minUsd, maxUsd } = useMemo(() => getPriceBounds(apartments), [apartments]);
  const minBundle = formatByLanguage(usdToVnd(minUsd), lang);
  const maxBundle = formatByLanguage(usdToVnd(maxUsd), lang);
  const availableCount = apartments.filter((a) => a.status === 'available').length;

  const copy =
    lang === 'vi'
      ? {
          kicker: `Đà Nẵng · Quận Cẩm Lệ · ${LE_AM_178_BUILDING.district} · ${LE_AM_178_BUILDING.yearBuilt}`,
          title: 'Căn hộ dịch vụ 178 Lê Am — thuê trực tiếp chủ nhà',
          desc: 'Hệ thống căn hộ dịch vụ đầy đủ nội thất, không phí môi giới, khóa cửa thông minh, hồ bơi sân thượng và hỗ trợ 24/7 qua Zalo. Tham khảo tiêu chuẩn vận hành như các hệ thống lớn tại Đà Nẵng.',
          mediaBtn: 'Ảnh & Video thực tế',
          priceLabel: 'Giá thuê tháng',
          availLabel: 'Tình trạng phòng',
          availText: `${availableCount}/${apartments.length} căn trống`,
          phoneLabel: 'Hotline / Zalo',
          secondaryLabel: 'Email / Hỗ trợ',
          open3d: 'Xem mô hình 3D',
          contactBtn: 'Tư vấn Zalo',
          catalogTitle: 'Danh sách căn hộ & bảng giá',
          allFloors: 'Tất cả tầng',
          floorUnit: 'Tầng',
          onlyAvail: 'Chỉ căn trống',
          allCats: 'Tất cả loại phòng',
          perMonth: '/ tháng',
          unitPrefix: 'Căn',
          trustBanner: 'Cam kết vận hành tại Đà Nẵng: Giá niêm yết bằng VND · Đặt lịch xem trực tiếp · Không phí trung gian',
          emptyState: 'Không có căn hộ phù hợp bộ lọc hiện tại.',
        }
      : lang === 'en'
        ? {
            kicker: `Da Nang · ${LE_AM_178_BUILDING.district} · Built ${LE_AM_178_BUILDING.yearBuilt}`,
            title: `${LE_AM_178_BUILDING.address} — boutique serviced residence`,
            desc: 'Fully furnished serviced apartments with smart locks, rooftop pool, transparent VND-first pricing, and direct owner support without broker fees.',
            mediaBtn: 'Photos & video tour',
            priceLabel: 'Monthly rent',
            availLabel: 'Availability',
            availText: `${availableCount} of ${apartments.length} available`,
            phoneLabel: 'Phone',
            secondaryLabel: 'Telegram',
            open3d: 'Open in 3D',
            contactBtn: 'Message owner',
            catalogTitle: 'Apartments & floorplans',
            allFloors: 'All floors',
            floorUnit: 'Fl.',
            onlyAvail: 'Available only',
            allCats: 'All types',
            perMonth: '/ month',
            unitPrefix: 'Unit',
            trustBanner: 'Direct Da Nang rentals: VND base pricing · Instant 3D viewing · Zero commission',
            emptyState: 'No units match the selected filters.',
          }
        : {
            kicker: `${LE_AM_178_BUILDING.city} · р-н ${LE_AM_178_BUILDING.district} · ${LE_AM_178_BUILDING.yearBuilt} г.`,
            title: `${LE_AM_178_BUILDING.address} — бутик-резиденция`,
            desc: LE_AM_178_BUILDING.description,
            mediaBtn: 'Фото и видео-обзор дома',
            priceLabel: 'Стоимость в месяц',
            availLabel: 'Доступность',
            availText: `${availableCount} из ${apartments.length} свободны`,
            phoneLabel: 'Телефон',
            secondaryLabel: 'Telegram',
            open3d: 'Открыть в 3D',
            contactBtn: 'Написать',
            catalogTitle: 'Квартиры и планировки',
            allFloors: 'Все этажи',
            floorUnit: 'эт.',
            onlyAvail: 'Только свободные',
            allCats: 'Все типы',
            perMonth: '/ мес',
            unitPrefix: 'Кв.',
            trustBanner: 'Прямая аренда без посредников · базовая цена в донгах (VND), пересчёт в рубли по курсу ЦБ РФ',
            emptyState: 'По выбранным фильтрам квартир нет.',
          };

  const catOptions: Array<{ id: RoomCategory | 'all'; label: string }> =
    lang === 'vi'
      ? [
          { id: 'all', label: 'Tất cả loại phòng' },
          { id: 'studio', label: 'Studio' },
          { id: '1br', label: '1 phòng ngủ' },
          { id: '2br', label: '2 phòng ngủ' },
          { id: 'penthouse', label: 'Penthouse' },
        ]
      : lang === 'en'
        ? [
            { id: 'all', label: 'All types' },
            { id: 'studio', label: 'Studio' },
            { id: '1br', label: '1 BR' },
            { id: '2br', label: '2 BR' },
            { id: 'penthouse', label: 'Penthouse' },
          ]
        : [
            { id: 'all', label: 'Все типы' },
            { id: 'studio', label: 'Студия' },
            { id: '1br', label: '1 спальня' },
            { id: '2br', label: '2 спальни' },
            { id: 'penthouse', label: 'Пентхаус' },
          ];

  return (
    <main className="flex-1 overflow-y-auto bg-[#F4F6F9]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Vietnamese serviced-apartment style trust bar (inspired by local Da Nang operators) */}
        <div className="bg-[#0F52BA] text-white rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium">{copy.trustBanner}</span>
          <a
            href={`tel:${LE_AM_178_BUILDING.contactPhone.replace(/\s+/g, '')}`}
            className="inline-flex items-center gap-1.5 font-mono font-semibold text-white hover:underline shrink-0"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>{LE_AM_178_BUILDING.contactPhone}</span>
          </a>
        </div>

        {/* Hero Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="lg:col-span-7 relative min-h-[280px] lg:min-h-[380px]">
            <SafeImage
              src={LE_AM_178_BUILDING.heroPhoto}
              alt={`${LE_AM_178_BUILDING.name} — ${LE_AM_178_BUILDING.address}`}
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={onOpenBuildingTour}
              className="absolute bottom-4 left-4 flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900/80 rounded-lg hover:bg-slate-900 transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{copy.mediaBtn}</span>
            </button>
          </div>

          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="text-xs text-slate-500">{copy.kicker}</div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                {copy.title}
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">{copy.desc}</p>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 py-4 border-y border-slate-100 text-xs">
                <div>
                  <div className="text-slate-500">{copy.priceLabel}</div>
                  <div className="text-base font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                    {minBundle.primary} – {maxBundle.primary}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                    {minBundle.secondary}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">{copy.availLabel}</div>
                  <div className="text-base font-semibold text-emerald-700 font-mono tabular-nums mt-0.5">
                    {copy.availText}
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-600 space-y-1">
                <div>
                  {copy.phoneLabel}: <span className="font-mono text-slate-900">{LE_AM_178_BUILDING.contactPhone}</span>
                </div>
                <div>
                  {copy.secondaryLabel}:{' '}
                  <span className="font-mono text-slate-900">
                    {lang === 'vi' ? 'booking@leam178.vn' : LE_AM_178_BUILDING.contactTelegram}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={onGoTo3D}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0F52BA] rounded-lg hover:bg-[#0B3E8C] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>{copy.open3d}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenChat}
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {copy.contactBtn}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Units catalog */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-xl font-bold text-slate-900">{copy.catalogTitle}</h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-full">
                {catOptions.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      categoryFilter === cat.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                {(['all', 1, 2, 3, 4, 5] as const).map((fl) => (
                  <button
                    key={String(fl)}
                    type="button"
                    onClick={() => setFloorFilter(fl)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors tabular-nums cursor-pointer whitespace-nowrap ${
                      floorFilter === fl ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {fl === 'all' ? copy.allFloors : lang === 'vi' ? `${copy.floorUnit} ${fl}` : `${fl} ${copy.floorUnit}`}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setStatusFilter((s) => (s === 'available' ? 'all' : 'available'))}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                  statusFilter === 'available'
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {copy.onlyAvail}
              </button>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
              {copy.emptyState}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filtered.map((apt) => {
                const entity = new ApartmentEntity(apt);
                const statusColor =
                  apt.status === 'available'
                    ? 'text-emerald-700'
                    : apt.status === 'reserved'
                      ? 'text-amber-700'
                      : 'text-slate-500';
                const bundle = apt.priceMonthlyVnd
                  ? formatByLanguage(apt.priceMonthlyVnd, lang)
                  : formatUsdSeed(apt.priceMonthlyUsd, lang);

                return (
                  <article
                    key={apt.id}
                    onClick={() => onSelectApartment(apt.id)}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-slate-300 hover:shadow-md transition-all cursor-pointer flex flex-col"
                  >
                    <div className="h-44 overflow-hidden bg-slate-100">
                      <SafeImage
                        src={apt.photos[0]}
                        alt={`${copy.unitPrefix} ${apt.code}`}
                        className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <div className="text-xs text-slate-500">
                          {copy.unitPrefix} {apt.code} · {lang === 'vi' ? `${copy.floorUnit} ${apt.floor}` : `${apt.floor} ${copy.floorUnit}`} ·{' '}
                          <span className={`font-medium ${statusColor}`}>{entity.getStatusLabel(lang)}</span>
                        </div>
                        <h3 className="text-base font-semibold text-slate-900 mt-1">{apt.title}</h3>
                        <p className="text-xs text-slate-500 mt-1">{apt.viewLabel}</p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-baseline justify-between gap-2">
                        <span className="text-xs font-mono tabular-nums text-slate-600 shrink-0">
                          {formatArea(apt.areaSqm)} · {entity.getCategoryLabel(lang)}
                        </span>
                        <div className="text-right">
                          <div className="text-sm font-bold font-mono tabular-nums text-[#0F52BA]">
                            {bundle.primary}
                            <span className="text-[10px] font-normal text-slate-500 ml-0.5">{copy.perMonth}</span>
                          </div>
                          <div className="text-[10px] font-mono tabular-nums text-slate-500">
                            {bundle.secondary}
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
