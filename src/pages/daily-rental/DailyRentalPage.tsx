import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  Compass,
  Droplets,
  Heart,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  User,
  VolumeX,
  Wifi,
  Zap,
} from 'lucide-react';
import { ApartmentEntity, type RoomCategory } from '@/src/entities/apartment/model/types';
import { useResidenceStore } from '@/src/app/providers/ResidenceStore';
import { useI18n } from '@/src/shared/lib/i18n';
import { useCurrency } from '@/src/shared/lib/currency';
import { useAccount } from '@/src/app/providers/AccountProvider';
import { formatArea } from '@/src/shared/lib/format';
import { SafeImage } from '@/src/shared/ui/SafeImage';
import { bookingBarPresets } from '@/src/shared/lib/presets/layout';

interface DailyRentalPageProps {
  onSelectApartment: (apartmentId: string) => void;
  onOpenFpsTour: (apartmentId?: string) => void;
  onOpenCheckIn: () => void;
  onOpenCurrency: () => void;
  onBackHome: () => void;
}

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function diffNights(checkInIso: string, checkOutIso: string): number {
  const a = new Date(`${checkInIso}T00:00:00`);
  const b = new Date(`${checkOutIso}T00:00:00`);
  const diff = Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
  return Number.isFinite(diff) && diff > 0 ? diff : 1;
}

export function DailyRentalPage({
  onSelectApartment,
  onOpenFpsTour,
  onOpenCheckIn,
  onOpenCurrency,
  onBackHome,
}: DailyRentalPageProps) {
  const { apartments } = useResidenceStore();
  const { lang } = useI18n();
  const { formatByLanguage, rates } = useCurrency();
  const { isFavorite, toggleFavorite } = useAccount();

  const checkInRef = useRef<HTMLInputElement | null>(null);
  const checkOutRef = useRef<HTMLInputElement | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [checkIn, setCheckIn] = useState(addDaysIso(2));
  const [checkOut, setCheckOut] = useState(addDaysIso(5));
  const [guests, setGuests] = useState(1);
  const [guestsOpen, setGuestsOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<RoomCategory | 'all'>('all');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [expandedCalcId, setExpandedCalcId] = useState<string | null>(null);

  const nights = useMemo(() => diffNights(checkIn, checkOut), [checkIn, checkOut]);

  const filteredApartments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return apartments.filter((apt) => {
      if (categoryFilter !== 'all' && apt.category !== categoryFilter) return false;
      if (onlyAvailable && apt.status !== 'available') return false;
      if (apt.maxGuests < guests) return false;
      if (q) {
        const hay = `${apt.code} ${apt.title} ${apt.viewLabel} ${apt.description} 178 le am 198 hoa xuan da nang`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [apartments, categoryFilter, onlyAvailable, guests, searchQuery]);

  const openPicker = (ref: React.RefObject<HTMLInputElement | null>) => {
    const el = ref.current;
    if (!el) return;
    try {
      if (typeof el.showPicker === 'function') {
        el.showPicker();
        return;
      }
    } catch {
      // Fallback below
    }
    el.focus();
    el.click();
  };

  const formatShortDate = (iso: string): string => {
    const parts = iso.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    const day = d.getDate();
    if (lang === 'vi') {
      const wk = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()];
      return `${wk} ${day} Th${d.getMonth() + 1}`;
    }
    if (lang === 'en') {
      const wk = ['S', 'M', 'T', 'W', 'T', 'F', 'S'][d.getDay()];
      const mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()];
      return `${wk} ${day} ${mo}`;
    }
    const wk = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'][d.getDay()];
    const mo = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'][d.getMonth()];
    return `${wk} ${day} ${mo}`;
  };

  const nightsLabel = (n: number) => {
    if (lang === 'vi') return `${n} đêm`;
    if (lang === 'en') return n === 1 ? '1 night' : `${n} nights`;
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return `${n} ночь`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return `${n} ночи`;
    return `${n} ночей`;
  };

  const catOptions: Array<{ id: RoomCategory | 'all'; label: string }> =
    lang === 'vi'
      ? [
          { id: 'all', label: 'Tất cả' },
          { id: 'studio', label: 'Studio' },
          { id: '1br', label: '1 phòng ngủ' },
          { id: '2br', label: '2 phòng ngủ' },
          { id: 'penthouse', label: 'Penthouse' },
        ]
      : lang === 'en'
        ? [
            { id: 'all', label: 'All' },
            { id: 'studio', label: 'Studio' },
            { id: '1br', label: '1 BR' },
            { id: '2br', label: '2 BR' },
            { id: 'penthouse', label: 'Penthouse' },
          ]
        : [
            { id: 'all', label: 'Все' },
            { id: 'studio', label: 'Студия' },
            { id: '1br', label: '1 спальня' },
            { id: '2br', label: '2 спальни' },
            { id: 'penthouse', label: 'Пентхаус' },
          ];

  const c =
    lang === 'vi'
      ? {
          back: 'Trang chủ',
          kicker: 'Thuê ngắn hạn trực tiếp chủ nhà · Đà Nẵng',
          title: 'Thuê theo ngày & theo tuần',
          sub: 'Đặt trực tiếp từ chủ nhà riêng: tự Check-in bằng khóa thông minh, ảnh thật đã kiểm tra, giảm 10% từ 7 đêm và hỗ trợ RU / EN / VI.',
          whereTitle: 'Tìm căn hộ',
          wherePh: 'Mã căn, hướng nhìn...',
          checkIn: 'Nhận phòng',
          checkOut: 'Trả phòng',
          guest: 'Khách',
          guests: 'Khách',
          onlyAvail: 'Chỉ căn trống',
          emptyMsg: 'Không có căn hộ phù hợp bộ lọc hiện tại.',
          unitPrefix: 'Căn',
          floorUnit: 'Tầng',
          perNight: '/ đêm',
          tourBtn: 'Tour 3D',
          bookBtn: 'Chi tiết & đặt',
          checkinBtn: 'Check-in Online',
          calcToggle: `Chi tiết ${nightsLabel(nights)}`,
          discountNote: 'Giảm 10% cho kỳ ở từ 7 đêm',
          subtotal: 'Tiền phòng',
          discount: 'Giảm giá',
          cleaning: 'Dọn phòng',
          total: 'Tổng cộng',
          includedNote: 'Bao gồm điện nước sinh hoạt, Wi-Fi tốc độ cao và hỗ trợ 24/7 cho kỳ ở ngắn ngày.',
        }
      : lang === 'en'
        ? {
            back: 'Home',
            kicker: 'Short-term owner-direct stays · Da Nang',
            title: 'Daily & Weekly Rental Catalog',
            sub: 'Book straight from verified private owners: smart-lock self check-in, verified real photos, 10% off 7+ nights, and RU / EN / VI support.',
            whereTitle: 'Filter units',
            wherePh: 'Unit code, view...',
            checkIn: 'Check-in',
            checkOut: 'Check-out',
            guest: 'Guest',
            guests: 'Guests',
            onlyAvail: 'Available only',
            emptyMsg: 'No apartments match your current filters.',
            unitPrefix: 'Unit',
            floorUnit: 'Fl.',
            perNight: '/ night',
            tourBtn: '3D Tour',
            bookBtn: 'Details & book',
            checkinBtn: 'Online Check-in',
            calcToggle: `Breakdown for ${nightsLabel(nights)}`,
            discountNote: '10% off automatically applied for 7+ nights',
            subtotal: 'Room subtotal',
            discount: 'Weekly discount',
            cleaning: 'Cleaning fee',
            total: 'Total stay',
            includedNote: 'Includes utilities, fast fiber Wi-Fi, and 24/7 support during your short stay.',
          }
        : {
            back: 'На главную',
            kicker: 'Посуточно и от недели напрямую от собственников · Дананг',
            title: 'Каталог посуточной аренды',
            sub: 'Прямое бронирование у владельцев без посредников: Check-in Online со смарт-замком, реальная съёмка, скидка 10% от 7 ночей и поддержка на RU / EN / VI.',
            whereTitle: 'Поиск по каталогу',
            wherePh: 'Номер квартиры, вид...',
            checkIn: 'Заезд',
            checkOut: 'Выезд',
            guest: 'Гость',
            guests: 'Гости',
            onlyAvail: 'Только свободные',
            emptyMsg: 'По заданным фильтрам и количеству гостей квартир не найдено.',
            unitPrefix: 'Кв.',
            floorUnit: 'эт.',
            perNight: '/ ночь',
            tourBtn: '3D-тур',
            bookBtn: 'Подробнее и бронь',
            checkinBtn: 'Check-in Online',
            calcToggle: `Расчёт за ${nightsLabel(nights)}`,
            discountNote: 'Скидка 10% действует автоматически от 7 ночей',
            subtotal: 'Проживание',
            discount: 'Скидка от 7 ночей',
            cleaning: 'Уборка',
            total: 'Итого за период',
            includedNote: 'В посуточный тариф уже входят быстрый Wi-Fi, коммуналка без счётчиков и поддержка 24/7.',
          };

  return (
    <main className="flex-1 overflow-y-auto bg-[#F8FAFC]">
      {/* Page Header */}
      <section className="bg-white border-b border-slate-200/80">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#1A2024] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{c.back}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenCheckIn}
                className="px-3.5 py-1.5 text-xs font-semibold text-[#0E6F3F] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-full cursor-pointer"
              >
                {c.checkinBtn}
              </button>
              <button
                type="button"
                onClick={onOpenCurrency}
                className="px-3.5 py-1.5 text-xs font-mono font-semibold text-[#1A2024] bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-full cursor-pointer"
              >
                1$ = {rates.rubPerUsd.toFixed(1)}₽ / {Math.round(rates.vndPerUsd).toLocaleString('en-US')}₫
              </button>
            </div>
          </div>

          <div className="max-w-3xl space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0E6F3F]">
              {c.kicker}
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold text-[#1A2024] tracking-tight">
              {c.title}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">{c.sub}</p>
          </div>

          {/* Haviland-style Pill Search & Dates Bar */}
          <div className={bookingBarPresets.pill}>
            <label className={bookingBarPresets.searchInputBox}>
              <Search className="w-4 h-4 text-[#475569] shrink-0" />
              <div className="min-w-0 flex-1 leading-tight">
                <div className="text-[12px] font-bold text-[#1A2024]">{c.whereTitle}</div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={c.wherePh}
                  className="w-full bg-transparent text-[12.5px] text-[#475569] placeholder:text-[#7C8794] outline-none truncate"
                />
              </div>
            </label>

            <div className={bookingBarPresets.divider} />

            <div className="relative">
              <button
                type="button"
                onClick={() => openPicker(checkInRef)}
                className={bookingBarPresets.segmentBtn}
              >
                <Calendar className="w-[18px] h-[18px] text-[#1A2024] shrink-0" strokeWidth={1.75} />
                <div className="leading-tight">
                  <div className="text-[12px] font-medium text-[#475569]">{c.checkIn}</div>
                  <div className="text-[12.5px] font-medium text-[#64748B] tabular-nums">
                    {formatShortDate(checkIn)}
                  </div>
                </div>
              </button>
              <input
                ref={checkInRef}
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                aria-label={c.checkIn}
                className="sr-only"
              />
            </div>

            <div className={bookingBarPresets.divider} />

            <div className="relative">
              <button
                type="button"
                onClick={() => openPicker(checkOutRef)}
                className={bookingBarPresets.segmentBtn}
              >
                <Calendar className="w-[18px] h-[18px] text-[#1A2024] shrink-0" strokeWidth={1.75} />
                <div className="leading-tight">
                  <div className="text-[12px] font-medium text-[#475569]">{c.checkOut}</div>
                  <div className="text-[12.5px] font-medium text-[#64748B] tabular-nums">
                    {formatShortDate(checkOut)}
                  </div>
                </div>
              </button>
              <input
                ref={checkOutRef}
                type="date"
                value={checkOut}
                min={checkIn}
                onChange={(e) => setCheckOut(e.target.value)}
                aria-label={c.checkOut}
                className="sr-only"
              />
            </div>

            <div className={bookingBarPresets.divider} />

            <div className="relative">
              <button
                type="button"
                onClick={() => setGuestsOpen((v) => !v)}
                className={bookingBarPresets.segmentBtn}
              >
                <User className="w-[18px] h-[18px] text-[#1A2024] shrink-0" strokeWidth={1.75} />
                <span className="text-[13px] font-medium text-[#1A2024] tabular-nums">
                  {guests} {guests === 1 ? c.guest : c.guests} · {nightsLabel(nights)}
                </span>
              </button>

              {guestsOpen && (
                <div className="absolute right-0 top-full mt-3 w-[220px] bg-white border border-slate-200 rounded-2xl shadow-[0_14px_38px_rgba(15,23,42,0.14)] p-4 z-40">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-semibold text-[#1A2024]">{c.guests}</span>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setGuests((g) => Math.max(1, g - 1))}
                        className="w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer"
                        aria-label="Decrease guests"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-5 text-center text-sm font-semibold tabular-nums">{guests}</span>
                      <button
                        type="button"
                        onClick={() => setGuests((g) => Math.min(6, g + 1))}
                        className="w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer"
                        aria-label="Increase guests"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
                {catOptions.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      categoryFilter === cat.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setOnlyAvailable((v) => !v)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                  onlyAvailable
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {c.onlyAvail}
              </button>
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs text-[#0E6F3F] font-medium">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{c.discountNote}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Grid (identical card structure to main portal) */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-8 py-10 space-y-6">
        <div className="text-xs text-slate-500 bg-white border border-slate-200/80 rounded-xl px-4 py-2.5">
          {c.includedNote}
        </div>

        {filteredApartments.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
            {c.emptyMsg}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredApartments.map((apt) => {
              const entity = new ApartmentEntity(apt);
              const nightlyVnd = Math.round(apt.priceNightlyUsd * rates.vndPerUsd);
              const nightlyBundle = formatByLanguage(nightlyVnd, lang);
              const stay = entity.estimateStay(nights);
              const totalVnd = Math.round(stay.totalUsd * rates.vndPerUsd);
              const subtotalVnd = Math.round(stay.subtotalUsd * rates.vndPerUsd);
              const discountVnd = Math.round(stay.discountUsd * rates.vndPerUsd);
              const cleaningVnd = Math.round(stay.cleaningUsd * rates.vndPerUsd);
              const calcOpen = expandedCalcId === apt.id;

              const statusCls =
                apt.status === 'available'
                  ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                  : apt.status === 'reserved'
                    ? 'text-amber-700 bg-amber-50 border-amber-200'
                    : 'text-slate-600 bg-slate-100 border-slate-200';

              return (
                <article
                  key={apt.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-slate-300 hover:shadow-lg transition-all flex flex-col"
                >
                  <div className="relative h-48 bg-slate-100 cursor-pointer" onClick={() => onSelectApartment(apt.id)}>
                    <SafeImage
                      src={apt.photos[0]}
                      alt={`${c.unitPrefix} ${apt.code}`}
                      className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                    />
                    <span
                      className={`absolute top-3 left-3 px-2.5 py-1 text-[11px] font-semibold rounded-md border ${statusCls}`}
                    >
                      {entity.getStatusLabel(lang)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(apt.id);
                      }}
                      aria-label={isFavorite(apt.id) ? 'Remove from favorites' : 'Save to favorites'}
                      className={`absolute top-3 right-3 w-8 h-8 rounded-full shadow flex items-center justify-center transition-colors cursor-pointer ${
                        isFavorite(apt.id)
                          ? 'bg-white text-rose-500'
                          : 'bg-white/90 text-slate-500 hover:text-rose-500'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isFavorite(apt.id) ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="text-xs text-slate-500 font-mono tabular-nums">
                        {c.unitPrefix} {apt.code} · {lang === 'vi' ? `${c.floorUnit} ${apt.floor}` : `${apt.floor} ${c.floorUnit}`} · {formatArea(apt.areaSqm)} · {entity.getCategoryLabel(lang)}
                      </div>
                      <h3 className="text-base font-bold text-slate-900 mt-1">{apt.title}</h3>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2">{apt.viewLabel}</p>
                    </div>

                    <div className="space-y-2.5 pt-3 border-t border-slate-100">
                      <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10.5px] text-slate-700">
                        <div className="flex items-center gap-1.5 truncate">
                          <Zap className="w-3 h-3 text-amber-600 shrink-0" />
                          <span className="truncate">
                            {lang === 'vi' ? 'Điện nước trọn gói' : lang === 'en' ? 'Utilities incl.' : 'Свет включён'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 truncate">
                          <Droplets className="w-3 h-3 text-sky-600 shrink-0" />
                          <span className="truncate">
                            {lang === 'vi' ? 'Dọn phòng định kỳ' : lang === 'en' ? 'Cleaning ready' : 'Свежее бельё'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 truncate">
                          <Wifi className="w-3 h-3 text-[#0E6F3F] shrink-0" />
                          <span className="truncate">Wi-Fi 250 Mbps</span>
                        </div>
                        <div className="flex items-center gap-1.5 truncate">
                          <VolumeX className="w-3 h-3 text-emerald-700 shrink-0" />
                          <span className="truncate">
                            {lang === 'vi' ? 'Khu yên tĩnh' : lang === 'en' ? 'Quiet street' : 'Тихий квартал'}
                          </span>
                        </div>
                        <div className="col-span-2 flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70 text-[10px] text-slate-500">
                          <span>
                            {lang === 'vi'
                              ? 'Chụp thật · Đã kiểm tra 2026'
                              : lang === 'en'
                                ? 'Verified real photos · 2026'
                                : 'Реальная съёмка · проверено 2026'}
                          </span>
                          <span className="font-semibold text-[#0E6F3F] whitespace-nowrap">
                            {lang === 'vi' ? 'Tự Check-in' : lang === 'en' ? 'Smart Lock' : 'Смарт-замок'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-baseline justify-between gap-2">
                        <div className="font-mono tabular-nums">
                          <span className="text-lg font-bold text-[#1A2024]">{nightlyBundle.primary}</span>
                          <span className="text-[11px] text-slate-500 ml-1">{c.perNight}</span>
                        </div>
                        <div className="text-[10px] font-mono tabular-nums text-slate-500 text-right">
                          {nightlyBundle.secondary}
                        </div>
                      </div>

                      <div>
                        <button
                          type="button"
                          onClick={() => setExpandedCalcId(calcOpen ? null : apt.id)}
                          className="w-full py-1.5 px-2.5 text-[11px] font-medium text-[#0E6F3F] bg-emerald-50/70 hover:bg-emerald-50 border border-emerald-200/80 rounded-lg flex items-center justify-between gap-2 cursor-pointer transition-colors"
                        >
                          <span>
                            {c.calcToggle}: <strong className="font-mono">{formatByLanguage(totalVnd, lang).primary}</strong>
                          </span>
                          <ChevronDown className={`w-3.5 h-3.5 transition-transform ${calcOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {calcOpen && (
                          <div className="mt-1.5 rounded-lg border border-emerald-200/80 bg-white p-2.5 space-y-1 text-[10.5px] font-mono tabular-nums text-slate-600">
                            <div className="flex justify-between">
                              <span className="font-sans">{c.subtotal} ({nightsLabel(nights)})</span>
                              <span>{formatByLanguage(subtotalVnd, lang).primary}</span>
                            </div>
                            {discountVnd > 0 && (
                              <div className="flex justify-between text-[#0E6F3F]">
                                <span className="font-sans">{c.discount}</span>
                                <span>−{formatByLanguage(discountVnd, lang).primary}</span>
                              </div>
                            )}
                            <div className="flex justify-between">
                              <span className="font-sans">{c.cleaning}</span>
                              <span>{formatByLanguage(cleaningVnd, lang).primary}</span>
                            </div>
                            <div className="flex justify-between pt-1 border-t border-slate-200 font-bold text-[#1A2024]">
                              <span className="font-sans">{c.total}</span>
                              <span className="text-[#0E6F3F]">{formatByLanguage(totalVnd, lang).primary}</span>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() => onOpenFpsTour(apt.id)}
                          className="py-2 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Compass className="w-3.5 h-3.5" />
                          <span>{c.tourBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectApartment(apt.id)}
                          className="py-2 px-3 text-xs font-semibold text-white bg-[#1A2024] hover:bg-[#0D1114] rounded-lg cursor-pointer"
                        >
                          {c.bookBtn}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
