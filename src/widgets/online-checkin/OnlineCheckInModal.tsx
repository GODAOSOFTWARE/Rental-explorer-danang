import { useState, type FormEvent } from 'react';
import { Camera, CheckCircle2, FileText, Gauge, KeyRound, ShieldCheck, Smartphone, X } from 'lucide-react';
import { useI18n } from '@/src/shared/lib/i18n';
import { useResidenceStore } from '@/src/app/providers/ResidenceStore';

interface OnlineCheckInModalProps {
  open: boolean;
  onClose: () => void;
}

export function OnlineCheckInModal({ open, onClose }: OnlineCheckInModalProps) {
  const { lang } = useI18n();
  const { bookings } = useResidenceStore();
  const [guestName, setGuestName] = useState('');
  const [unitCode, setUnitCode] = useState('201');
  const [arrivalTime, setArrivalTime] = useState('14:00');
  const [passportNote, setPassportNote] = useState('');
  const [electricMeter, setElectricMeter] = useState('');
  const [waterMeter, setWaterMeter] = useState('');
  const [checks, setChecks] = useState({
    furniture: true,
    acLight: true,
    plumbing: true,
    noiseView: true,
    contract: false,
  });
  const [completedRef, setCompletedRef] = useState<string | null>(null);

  if (!open) return null;

  const c =
    lang === 'vi'
      ? {
          title: 'Check-in Online · Biên bản nhận phòng & khóa cửa',
          subtitle: 'Ghi nhận đồng hồ điện nước và hiện trạng căn hộ trước khi nhận chìa khóa',
          step1: 'Thông tin khách & giờ đến',
          step2: 'Chỉ số điện / nước & hiện trạng',
          step3: 'Xác nhận hợp đồng song ngữ & mã khóa',
          nameLabel: 'Họ và tên khách',
          namePh: 'Ví dụ: Nguyễn Minh Anh',
          unitLabel: 'Số căn hộ / Mã đặt phòng',
          timeLabel: 'Giờ nhận phòng dự kiến',
          idLabel: 'Số CCCD / Hộ chiếu (tùy chọn)',
          idPh: 'Dùng để đăng ký tạm trú theo quy định VN',
          meterHeading: 'Chỉ số công tơ lúc nhận phòng (lưu bằng chứng minh bạch)',
          elecLabel: 'Điện (kWh)',
          waterLabel: 'Nước (m³)',
          actHeading: 'Biên bản bàn giao kèm chụp ảnh (bạn sẽ xác nhận lại trong phòng)',
          checkItems: [
            { key: 'furniture' as const, label: 'Chụp ảnh nội thất, tường và ban công khi vào ở' },
            { key: 'acLight' as const, label: 'Kiểm tra điều hòa, đèn và tốc độ Wi-Fi' },
            { key: 'plumbing' as const, label: 'Kiểm tra vòi nước, nước nóng và thoát sàn' },
            { key: 'noiseView' as const, label: 'Đối chiếu mức độ ồn và hướng cửa sổ đúng thực tế' },
          ],
          contractCheck: 'Tôi đã xem bản tóm tắt hợp đồng song ngữ (hoàn cọc, báo trước trả phòng, bảo trì)',
          submitBtn: 'Lưu biên bản & hoàn tất Check-in',
          doneTitle: 'Đã ghi nhận biên bản nhận phòng',
          doneBody: `Thông tin căn ${unitCode} (giờ dự kiến ${arrivalTime}) kèm chỉ số điện nước đã được lưu. Chủ nhà và bộ phận hỗ trợ RU/EN/VI sẽ gửi mã khóa riêng sau khi xác nhận.`,
          pinLabel: 'Mã biên bản',
          closeBtn: 'Đóng',
          recentCount: `Đã có ${bookings.length} lượt đặt phòng trong hệ thống · hỗ trợ VI / EN / RU.`,
        }
      : lang === 'en'
        ? {
            title: 'Online Check-in · Handover Act & Smart Lock',
            subtitle: 'Record initial meters and apartment condition before taking the keys — zero deposit surprises',
            step1: 'Guest details & arrival',
            step2: 'Meter readings & photo act',
            step3: 'Bilingual terms & lock code',
            nameLabel: 'Guest full name',
            namePh: 'Full name as in passport',
            unitLabel: 'Unit code / Booking ID',
            timeLabel: 'Estimated arrival time',
            idLabel: 'Passport / ID number (optional)',
            idPh: 'For mandatory Vietnam residence registration',
            meterHeading: 'Check-in utility meter readings (your deposit baseline)',
            elecLabel: 'Electricity (kWh)',
            waterLabel: 'Water (m³)',
            actHeading: 'Move-in photo checklist (confirm in the apartment on arrival)',
            checkItems: [
              { key: 'furniture' as const, label: 'Photo walls, furniture & balcony condition on day 1' },
              { key: 'acLight' as const, label: 'Test A/C cooling, lights & Wi-Fi speed' },
              { key: 'plumbing' as const, label: 'Check faucets, hot water & shower drainage' },
              { key: 'noiseView' as const, label: 'Verify real street noise & window view match listing' },
            ],
            contractCheck: 'I reviewed the bilingual contract summary (deposit return, notice period & repair rules)',
            submitBtn: 'Save handover act & finish check-in',
            doneTitle: 'Check-in & handover act logged',
            doneBody: `Details for unit ${unitCode} (${arrivalTime})${electricMeter ? `, electric ${electricMeter} kWh` : ''}${waterMeter ? `, water ${waterMeter} m³` : ''} are recorded. Your host and RU/EN/VI support will share the smart-lock code.`,
            pinLabel: 'Handover reference',
            closeBtn: 'Close',
            recentCount: `${bookings.length} bookings tracked · Support responds in RU / EN / VI.`,
          }
        : {
            title: 'Check-in Online · Акт приёма и смарт-замок',
            subtitle: 'Зафиксируйте счётчики и состояние квартиры до передачи ключей — спокойно за депозит с первого дня',
            step1: 'Данные гостя и время заезда',
            step2: 'Счётчики и фотофиксация акта',
            step3: 'Понятный договор и код замка',
            nameLabel: 'Имя и фамилия гостя',
            namePh: 'Как в загранпаспорте',
            unitLabel: 'Номер квартиры / код брони',
            timeLabel: 'Время заезда',
            idLabel: 'Номер паспорта (необязательно)',
            idPh: 'Для официальной регистрации проживания во Вьетнаме',
            meterHeading: 'Показания счётчиков при заезде (база для честного расчёта)',
            elecLabel: 'Электричество (кВт·ч)',
            waterLabel: 'Вода (м³)',
            actHeading: 'Чек-лист акта приёма-передачи (сверяется на месте по фото)',
            checkItems: [
              { key: 'furniture' as const, label: 'Фото стен, мебели и балкона в день заезда' },
              { key: 'acLight' as const, label: 'Проверка кондиционера, света и скорости Wi-Fi' },
              { key: 'plumbing' as const, label: 'Проверка кранов, горячей воды и слива в душе' },
              { key: 'noiseView' as const, label: 'Подтверждение вида из окна и уровня шума' },
            ],
            contractCheck: 'Ознакомлен с двуязычным разбором договора (сроки возврата депозита, выезд, поломки)',
            submitBtn: 'Зафиксировать акт и отправить заселение',
            doneTitle: 'Акт приёма и данные заселения приняты',
            doneBody: `Заявка по квартире №${unitCode} (заезд ${arrivalTime})${electricMeter ? `, свет ${electricMeter} кВт·ч` : ''}${waterMeter ? `, вода ${waterMeter} м³` : ''} зафиксирована. Собственник и поддержка (RU / EN / VI) пришлют личный код смарт-замка.`,
            pinLabel: 'Номер акта',
            closeBtn: 'Закрыть',
            recentCount: `В системе: ${bookings.length} броней · Поддержка на RU / EN / VI.`,
          };

  const toggleCheck = (key: keyof typeof checks) => {
    setChecks((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!guestName.trim()) return;
    const cleanUnit = unitCode.replace(/[^0-9A-Za-z]/g, '').toUpperCase() || 'APT';
    const stamp = String(Date.now()).slice(-4);
    setCompletedRef(`LA-${cleanUnit}-${stamp}`);
  };

  const resetAndClose = () => {
    setCompletedRef(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkin-title"
      onClick={resetAndClose}
    >
      <div
        className="w-full max-w-xl max-h-[92vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-[#1A2024] text-white px-6 py-4 flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
              <Smartphone className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h2 id="checkin-title" className="text-base font-bold leading-tight">
                {c.title}
              </h2>
              <p className="text-xs text-slate-300 mt-1 leading-snug">{c.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            className="h-8 w-8 flex items-center justify-center rounded-lg text-white/80 hover:bg-white/15 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* 3-step visual bar */}
          <div className="grid grid-cols-3 gap-2 text-[11px] text-slate-600">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
              <div className="font-semibold text-[#0E6F3F] tabular-nums mb-0.5">01</div>
              <div className="leading-snug">{c.step1}</div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
              <div className="font-semibold text-[#0E6F3F] tabular-nums mb-0.5">02</div>
              <div className="leading-snug">{c.step2}</div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
              <div className="font-semibold text-[#0E6F3F] tabular-nums mb-0.5">03</div>
              <div className="leading-snug">{c.step3}</div>
            </div>
          </div>

          {completedRef ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 space-y-3 text-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h3 className="text-base font-semibold text-emerald-900">{c.doneTitle}</h3>
              <p className="text-xs text-emerald-800 leading-relaxed">{c.doneBody}</p>
              <div className="bg-white border border-emerald-200 rounded-xl px-4 py-3 inline-flex items-center gap-3 mx-auto">
                <KeyRound className="w-5 h-5 text-[#0E6F3F]" />
                <div className="text-left">
                  <div className="text-[11px] text-slate-500">{c.pinLabel}</div>
                  <div className="text-lg font-semibold font-mono tabular-nums text-slate-900">
                    {completedRef}
                  </div>
                </div>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={resetAndClose}
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#1A2024] rounded-full hover:bg-[#0D1114] cursor-pointer"
                >
                  {c.closeBtn}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <label className="block">
                <span className="text-xs font-medium text-slate-700">{c.nameLabel}</span>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder={c.namePh}
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E6F3F]/25 focus:border-[#0E6F3F]"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-slate-700">{c.unitLabel}</span>
                  <input
                    type="text"
                    value={unitCode}
                    onChange={(e) => setUnitCode(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-sm tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E6F3F]/25 focus:border-[#0E6F3F]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-slate-700">{c.timeLabel}</span>
                  <input
                    type="time"
                    value={arrivalTime}
                    onChange={(e) => setArrivalTime(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-sm tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E6F3F]/25 focus:border-[#0E6F3F]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-slate-700">{c.idLabel}</span>
                <input
                  type="text"
                  value={passportNote}
                  onChange={(e) => setPassportNote(e.target.value)}
                  placeholder={c.idPh}
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0E6F3F]/25 focus:border-[#0E6F3F]"
                />
              </label>

              {/* Meter Readings at Check-in */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1A2024]">
                  <Gauge className="w-4 h-4 text-[#0E6F3F] shrink-0" />
                  <span>{c.meterHeading}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-[11px] font-medium text-slate-600">{c.elecLabel}</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={electricMeter}
                      onChange={(e) => setElectricMeter(e.target.value)}
                      placeholder="14280"
                      className="mt-1 w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-medium text-slate-600">{c.waterLabel}</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={waterMeter}
                      onChange={(e) => setWaterMeter(e.target.value)}
                      placeholder="312"
                      className="mt-1 w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                    />
                  </label>
                </div>
              </div>

              {/* Move-in Photo Handover Checklist */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1A2024]">
                  <Camera className="w-4 h-4 text-[#0E6F3F] shrink-0" />
                  <span>{c.actHeading}</span>
                </div>
                <div className="space-y-1.5">
                  {c.checkItems.map((item) => (
                    <label key={item.key} className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checks[item.key]}
                        onChange={() => toggleCheck(item.key)}
                        className="mt-0.5 rounded border-slate-300 accent-[#0E6F3F]"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Bilingual Contract Summary Confirmation */}
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={checks.contract}
                  onChange={() => toggleCheck('contract')}
                  className="mt-0.5 rounded border-emerald-400 accent-[#0E6F3F]"
                />
                <span className="flex items-start gap-1.5 leading-snug">
                  <FileText className="w-3.5 h-3.5 text-[#0E6F3F] shrink-0 mt-0.5" />
                  <span>{c.contractCheck}</span>
                </span>
              </label>

              <div className="flex items-center gap-2 text-[11px] text-slate-500 pt-0.5">
                <ShieldCheck className="w-4 h-4 text-[#0E6F3F] shrink-0" />
                <span>{c.recentCount}</span>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#1A2024] rounded-full hover:bg-[#0D1114] transition-colors cursor-pointer"
              >
                {c.submitBtn}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
