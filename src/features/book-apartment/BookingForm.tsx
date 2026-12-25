import { useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { ApartmentEntity, type ApartmentRecord } from '@/src/entities/apartment/model/types';
import { useResidenceStore } from '@/src/app/providers/ResidenceStore';
import { calcNights, formatDateRu } from '@/src/shared/lib/format';
import { useI18n } from '@/src/shared/lib/i18n';
import { useCurrency } from '@/src/shared/lib/currency';

interface BookingFormProps {
  apartment: ApartmentRecord;
}

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function BookingForm({ apartment }: BookingFormProps) {
  const { createBooking } = useResidenceStore();
  const { lang } = useI18n();
  const { formatUsdSeed } = useCurrency();
  const entity = new ApartmentEntity(apartment);

  const [checkIn, setCheckIn] = useState(addDaysIso(3));
  const [checkOut, setCheckOut] = useState(addDaysIso(33));
  const [guests, setGuests] = useState(1);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmedId, setConfirmedId] = useState<string | null>(null);

  const nights = calcNights(checkIn, checkOut);
  const estimate = entity.estimateStay(nights);

  const copy =
    lang === 'vi'
      ? {
          errDates: 'Ngày trả phòng phải sau ngày nhận phòng.',
          errContact: 'Vui lòng nhập họ tên và email hoặc Zalo để nhận hợp đồng.',
          confirmedTitle: 'Đã giữ chỗ thành công',
          confirmedBody: `Yêu cầu cho căn ${apartment.code} (${checkIn} — ${checkOut}) đã gửi trực tiếp đến chủ nhà. Trạng thái căn hộ trên mô hình 3D đã cập nhật sang "Đã giữ chỗ".`,
          dueOnArrival: 'Thanh toán khi nhận phòng',
          checkIn: 'Nhận phòng',
          checkOut: 'Trả phòng',
          guests: `Số khách (tối đa ${apartment.maxGuests})`,
          guestUnit: 'khách',
          fullName: 'Họ và tên',
          namePh: 'Ví dụ: Nguyễn Minh Anh',
          email: 'Email',
          phone: 'Số điện thoại / Zalo',
          phonePh: '0905 xxx xxx',
          stay: `Tiền thuê (${nights} đêm)`,
          discountMonth: 'Ưu đãi thuê tháng (8%)',
          discountWeek: 'Ưu đãi từ 7 đêm (10%)',
          cleaning: 'Phí vệ sinh cuối kỳ',
          total: 'Tổng cộng',
          occupiedBtn: 'Đang có khách — liên hệ Zalo / Chat',
          submitBtn: 'Đặt lịch xem & giữ chỗ',
        }
      : lang === 'en'
        ? {
            errDates: 'Check-out date must be after check-in date.',
            errContact: 'Please enter your name and email to receive the contract.',
            confirmedTitle: 'Dates pre-reserved',
            confirmedBody: `Request for unit ${apartment.code} (${checkIn} — ${checkOut}) is now visible in the owner console. The 3D status has updated to "Reserved".`,
            dueOnArrival: 'Due at check-in',
            checkIn: 'Check-in',
            checkOut: 'Check-out',
            guests: `Guests (max ${apartment.maxGuests})`,
            guestUnit: 'guests',
            fullName: 'Full name',
            namePh: 'e.g. Alex Nguyen',
            email: 'Email',
            phone: 'Telegram / WhatsApp',
            phonePh: '@username or +84...',
            stay: `Stay (${nights} nights)`,
            discountMonth: 'Monthly discount (8%)',
            discountWeek: '7+ nights discount (10%)',
            cleaning: 'Final cleaning',
            total: 'Total',
            occupiedBtn: 'Occupied — ask in chat',
            submitBtn: 'Reserve dates',
          }
        : {
            errDates: 'Дата выезда должна быть позже даты заезда.',
            errContact: 'Укажите имя и email для отправки договора и смарт-кода.',
            confirmedTitle: 'Даты предварительно забронированы',
            confirmedBody: `Заявка на квартиру №${apartment.code} (${formatDateRu(checkIn)} — ${formatDateRu(checkOut)}) сразу отобразилась в кабинете собственника. Статус квартиры на 3D-макете обновлён на «Бронь».`,
            dueOnArrival: 'К оплате при заселении',
            checkIn: 'Заезд',
            checkOut: 'Выезд',
            guests: `Количество гостей (макс. ${apartment.maxGuests})`,
            guestUnit: 'гост.',
            fullName: 'Имя и фамилия',
            namePh: 'Например, Анна Кравцова',
            email: 'Email',
            phone: 'Telegram / WhatsApp',
            phonePh: '@username или +84...',
            stay: `Проживание (${nights} ${nights === 1 ? 'ночь' : nights < 5 ? 'ночи' : 'ночей'})`,
            discountMonth: 'Скидка за месяц (8%)',
            discountWeek: 'Скидка от 7 ночей (10%)',
            cleaning: 'Финальная уборка',
            total: 'Итого',
            occupiedBtn: 'Сейчас заселена — уточните даты в чате',
            submitBtn: 'Забронировать даты',
          };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (nights <= 0) {
      setError(copy.errDates);
      return;
    }
    if (!guestName.trim() || !guestEmail.trim()) {
      setError(copy.errContact);
      return;
    }
    const created = createBooking({
      apartmentId: apartment.id,
      guestName,
      guestEmail,
      guestPhone,
      checkIn,
      checkOut,
      guests,
      totalUsd: estimate.totalUsd,
    });
    setConfirmedId(created.id);
  };

  const totalBundle = formatUsdSeed(estimate.totalUsd, lang);
  const subBundle = formatUsdSeed(estimate.subtotalUsd, lang);
  const discBundle = formatUsdSeed(estimate.discountUsd, lang);
  const cleanBundle = formatUsdSeed(estimate.cleaningUsd, lang);

  if (confirmedId) {
    return (
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 space-y-2.5">
        <div className="flex items-center gap-2 text-emerald-800">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <h4 className="text-sm font-semibold">{copy.confirmedTitle}</h4>
        </div>
        <p className="text-xs text-emerald-900/80 leading-relaxed">{copy.confirmedBody}</p>
        <div className="pt-2 flex items-center justify-between text-xs border-t border-emerald-200/80">
          <span className="text-emerald-800">{copy.dueOnArrival}</span>
          <span className="font-mono font-semibold text-emerald-950 tabular-nums">
            {totalBundle.primary}
          </span>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-xs font-medium text-slate-600">{copy.checkIn}</span>
          <input
            type="date"
            value={checkIn}
            onChange={(e) => setCheckIn(e.target.value)}
            className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F52BA]/30 focus:border-[#0F52BA] tabular-nums"
          />
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-600">{copy.checkOut}</span>
          <input
            type="date"
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
            className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F52BA]/30 focus:border-[#0F52BA] tabular-nums"
          />
        </label>
      </div>

      <label className="block">
        <span className="text-xs font-medium text-slate-600">{copy.guests}</span>
        <select
          value={guests}
          onChange={(e) => setGuests(Number(e.target.value))}
          className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F52BA]/30 focus:border-[#0F52BA]"
        >
          {Array.from({ length: apartment.maxGuests }, (_, idx) => idx + 1).map((n) => (
            <option key={n} value={n}>
              {n} {copy.guestUnit}
            </option>
          ))}
        </select>
      </label>

      <div className="space-y-3">
        <label className="block">
          <span className="text-xs font-medium text-slate-600">{copy.fullName}</span>
          <input
            type="text"
            placeholder={copy.namePh}
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F52BA]/30 focus:border-[#0F52BA]"
          />
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-medium text-slate-600">{copy.email}</span>
            <input
              type="email"
              placeholder="name@example.com"
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F52BA]/30 focus:border-[#0F52BA]"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">{copy.phone}</span>
            <input
              type="text"
              placeholder={copy.phonePh}
              value={guestPhone}
              onChange={(e) => setGuestPhone(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0F52BA]/30 focus:border-[#0F52BA]"
            />
          </label>
        </div>
      </div>

      {/* Price breakdown */}
      <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 space-y-2 text-xs">
        <div className="flex justify-between text-slate-600">
          <span>{copy.stay}</span>
          <span className="font-mono tabular-nums text-slate-900">{subBundle.primary}</span>
        </div>
        {estimate.discountUsd > 0 && (
          <div className="flex justify-between text-emerald-700">
            <span>{nights >= 28 ? copy.discountMonth : copy.discountWeek}</span>
            <span className="font-mono tabular-nums">−{discBundle.primary}</span>
          </div>
        )}
        <div className="flex justify-between text-slate-600">
          <span>{copy.cleaning}</span>
          <span className="font-mono tabular-nums text-slate-900">{cleanBundle.primary}</span>
        </div>
        <div className="pt-2 border-t border-slate-200 flex items-baseline justify-between">
          <span className="text-sm font-semibold text-slate-900">{copy.total}</span>
          <div className="text-right">
            <div className="text-base font-bold font-mono tabular-nums text-slate-900">
              {totalBundle.primary}
            </div>
            <div className="text-[11px] font-mono tabular-nums text-slate-500">
              {totalBundle.secondary}
            </div>
          </div>
        </div>
      </div>

      {error && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>
      )}

      <button
        type="submit"
        disabled={apartment.status === 'occupied'}
        className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0F52BA] rounded-lg hover:bg-[#0B3E8C] disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed transition-colors cursor-pointer"
      >
        {apartment.status === 'occupied' ? copy.occupiedBtn : copy.submitBtn}
      </button>
    </form>
  );
}
