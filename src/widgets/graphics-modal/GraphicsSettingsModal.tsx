import { Cpu, MonitorSmartphone, Server, Sliders, X } from 'lucide-react';
import {
  GRAPHICS_PRESET_ORDER,
  GRAPHICS_PRESETS,
  type DeviceProfile,
  type GraphicsPresetId,
} from '@/src/shared/lib/graphics/presets';
import { useI18n } from '@/src/shared/lib/i18n';

interface GraphicsSettingsModalProps {
  open: boolean;
  preset: GraphicsPresetId;
  deviceProfile: DeviceProfile;
  onSelectPreset: (preset: GraphicsPresetId) => void;
  onClose: () => void;
}

export function GraphicsSettingsModal({
  open,
  preset,
  deviceProfile,
  onSelectPreset,
  onClose,
}: GraphicsSettingsModalProps) {
  const { lang, t } = useI18n();
  if (!open) return null;

  const activeConfig = GRAPHICS_PRESETS[preset];
  const req = activeConfig.requirements[lang];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gfx-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-[#0F52BA] shrink-0" />
            <div>
              <h2 id="gfx-modal-title" className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                {t('gfx.title')}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">{t('gfx.subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Detected device info */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
            <div className="flex items-center gap-2 text-slate-700 font-medium">
              <MonitorSmartphone className="w-4 h-4 text-[#0F52BA]" />
              <span>
                {t('gfx.detected')}: <strong className="text-slate-900">{deviceProfile.label}</strong>
              </span>
            </div>
            <div className="text-slate-500 font-mono tabular-nums">
              {deviceProfile.cores} cores
              {deviceProfile.deviceMemoryGb ? ` · ${deviceProfile.deviceMemoryGb} GB RAM` : ''}
            </div>
          </div>

          {/* Preset selector */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {GRAPHICS_PRESET_ORDER.map((id) => {
              const cfg = GRAPHICS_PRESETS[id];
              const isSelected = id === preset;
              const isRecommended = id === deviceProfile.recommendedPreset;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectPreset(id)}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#0F52BA] text-white border-[#0F52BA] shadow-sm'
                      : 'bg-white text-slate-900 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-sm font-semibold">{t(`gfx.preset.${id}`)}</div>
                  <div className={`text-[11px] font-mono tabular-nums mt-1 ${isSelected ? 'text-blue-100' : 'text-slate-500'}`}>
                    {cfg.targetFpsLabel}
                  </div>
                  {isRecommended && (
                    <div className={`text-[11px] mt-1.5 font-medium ${isSelected ? 'text-amber-200' : 'text-emerald-700'}`}>
                      {lang === 'ru' ? 'Рекомендуем' : lang === 'vi' ? 'Đề xuất' : 'Recommended'}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* System requirements for active preset */}
          <div className="border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Cpu className="w-4 h-4 text-[#9A6B3F]" />
                <span>
                  {t('gfx.sysReq')} — {t(`gfx.preset.${preset}`)}
                </span>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                DPR {activeConfig.pixelRatioCap}× · Shadow {activeConfig.shadows ? `${activeConfig.shadowMapSize}px` : 'Off'}
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">{req.summary}</p>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 text-xs">
              <div>
                <dt className="text-slate-500">{lang === 'ru' ? 'Устройство' : lang === 'vi' ? 'Thiết bị' : 'Device'}</dt>
                <dd className="font-medium text-slate-900 mt-0.5">{req.device}</dd>
              </div>
              <div>
                <dt className="text-slate-500">{lang === 'ru' ? 'ОЗУ (RAM)' : lang === 'vi' ? 'RAM' : 'Memory (RAM)'}</dt>
                <dd className="font-medium text-slate-900 mt-0.5 font-mono tabular-nums">{req.ram}</dd>
              </div>
              <div>
                <dt className="text-slate-500">GPU</dt>
                <dd className="font-medium text-slate-900 mt-0.5">{req.gpu}</dd>
              </div>
              <div>
                <dt className="text-slate-500">CPU</dt>
                <dd className="font-medium text-slate-900 mt-0.5">{req.cpu}</dd>
              </div>
            </dl>
          </div>

          {/* 100 concurrent sessions capacity note */}
          <div className="flex items-start gap-3 px-4 py-3 bg-blue-50/70 border border-blue-100 rounded-xl">
            <Server className="w-4 h-4 text-[#0F52BA] shrink-0 mt-0.5" />
            <p className="text-xs text-slate-700 leading-relaxed">{t('gfx.loadNote')}</p>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 text-sm font-medium text-white bg-[#0F52BA] rounded-lg hover:bg-[#0B3E8C] transition-colors cursor-pointer"
            >
              {t('gfx.apply')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
