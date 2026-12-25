import { useState } from 'react';
import { ArrowLeftRight, RefreshCw, X } from 'lucide-react';
import { useCurrency } from '@/src/shared/lib/currency';
import { useI18n } from '@/src/shared/lib/i18n';

interface CurrencyConverterModalProps {
  open: boolean;
  onClose: () => void;
}

export function CurrencyConverterModal({ open, onClose }: CurrencyConverterModalProps) {
  const { lang } = useI18n();
  const { rates, loading, refreshRates, formatVndExact, formatRubExact, formatUsdExact } = useCurrency();
  const [vndInput, setVndInput] = useState('15000000');

  if (!open) return null;

  const vndNum = Math.max(0, Number(vndInput.replace(/\s+/g, '')) || 0);
  const rubVal = vndNum * rates.rubPerVnd;
  const usdVal = vndNum / rates.vndPerUsd;

  const quickPresets = [10000000, 15000000, 20000000, 30000000];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fx-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-[#0F52BA]" />
            <div>
              <h2 id="fx-modal-title" className="text-base font-bold text-slate-900">
                {lang === 'ru' ? 'Конвертер валют (курс ЦБ РФ)' : lang === 'vi' ? 'Chuyển đổi tiền tệ (VND / RUB / USD)' : 'Currency Converter (CBR Official)'}
              </h2>
              <p className="text-[11px] text-slate-500">
                {lang === 'ru'
                  ? 'Базовая валюта всех объектов — донги (VND)'
                  : lang === 'vi'
                    ? 'Giá gốc của mọi căn hộ luôn tính bằng VND'
                    : 'Base property pricing is always stored in VND'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* VND Base input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {lang === 'ru' ? 'Стоимость в донгах (VND — база)' : lang === 'vi' ? 'Số tiền gốc (VND)' : 'Base amount (VND)'}
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={vndInput}
              onChange={(e) => setVndInput(e.target.value.replace(/[^0-9]/g, ''))}
              className="w-full h-11 px-3.5 text-lg font-bold font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F52BA]"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {quickPresets.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setVndInput(String(p))}
                  className="px-2.5 py-1 text-[11px] font-mono tabular-nums bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 cursor-pointer"
                >
                  {(p / 1_000_000).toFixed(0)} млн ₫
                </button>
              ))}
            </div>
          </div>

          {/* Converted outputs */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl">
              <div className="text-[11px] font-medium text-slate-600">RUB · ЦБ РФ</div>
              <div className="text-lg font-bold text-[#0F52BA] font-mono tabular-nums mt-0.5">
                {formatRubExact(rubVal)}
              </div>
            </div>
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="text-[11px] font-medium text-slate-600">USD · Dollar</div>
              <div className="text-lg font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                {formatUsdExact(usdVal)}
              </div>
            </div>
          </div>

          {/* Rate summary */}
          <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs text-slate-600">
            <div className="font-mono tabular-nums space-y-0.5">
              <div>1 USD = {rates.rubPerUsd.toFixed(2)} ₽</div>
              <div>10 000 ₫ = {(rates.rubPerVnd * 10000).toFixed(2)} ₽</div>
              <div className="text-[11px] text-slate-400">
                {rates.source === 'cbr-live' ? 'ЦБ РФ (онлайн)' : rates.dateLabel} · {formatVndExact(rates.vndPerUsd)} / $1
              </div>
            </div>
            <button
              type="button"
              onClick={() => void refreshRates()}
              disabled={loading}
              className="h-9 px-3 flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 cursor-pointer shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{lang === 'ru' ? 'Обновить' : lang === 'vi' ? 'Cập nhật' : 'Refresh'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
