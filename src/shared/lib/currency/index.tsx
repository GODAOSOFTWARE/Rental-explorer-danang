import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AppLanguage } from '@/src/shared/lib/i18n/translations';

const FX_STORAGE_KEY = 'le_am_178_fx_rates_v1';

export interface ExchangeRates {
  /** Official CBR RUB per 1 USD */
  rubPerUsd: number;
  /** Official CBR RUB per 1 VND */
  rubPerVnd: number;
  /** Derived VND per 1 USD */
  vndPerUsd: number;
  /** ISO date string returned by CBR API */
  dateLabel: string;
  /** Whether loaded live from CBR API or fallback cache */
  source: 'cbr-live' | 'cache' | 'fallback';
}

// Safe baseline reflecting realistic CBR daily rates (RUB per 1 USD & RUB per 10,000 VND)
const FALLBACK_RATES: ExchangeRates = {
  rubPerUsd: 92.4,
  rubPerVnd: 92.4 / 25400,
  vndPerUsd: 25400,
  dateLabel: 'ЦБ РФ (офлайн)',
  source: 'fallback',
};

function loadCachedRates(): ExchangeRates {
  try {
    const raw = window.localStorage.getItem(FX_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ExchangeRates;
      if (parsed.rubPerUsd > 0 && parsed.rubPerVnd > 0 && parsed.vndPerUsd > 0) {
        return { ...parsed, source: 'cache' };
      }
    }
  } catch {
    // ignore storage errors
  }
  return FALLBACK_RATES;
}

export interface FormattedPriceBundle {
  primary: string;
  secondary: string;
  vnd: number;
  rub: number;
  usd: number;
}

interface CurrencyContextValue {
  rates: ExchangeRates;
  loading: boolean;
  refreshRates: () => Promise<void>;
  /** Convert VND (source of truth) to RUB and USD */
  convertFromVnd: (vnd: number) => { vnd: number; rub: number; usd: number };
  /** Convert legacy USD apartment seed value to VND source value */
  usdToVnd: (usd: number) => number;
  /** Format a VND price with primary currency matching active language + dual secondary currencies */
  formatByLanguage: (vnd: number, lang: AppLanguage) => FormattedPriceBundle;
  /** Convenience helper when starting from stored USD seed */
  formatUsdSeed: (usd: number, lang: AppLanguage) => FormattedPriceBundle;
  formatVndExact: (vnd: number) => string;
  formatRubExact: (rub: number) => string;
  formatUsdExact: (usd: number) => string;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [rates, setRates] = useState<ExchangeRates>(loadCachedRates);
  const [loading, setLoading] = useState(false);

  const refreshRates = useCallback(async () => {
    setLoading(true);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    try {
      // Public CORS-enabled mirror of official Central Bank of Russia daily XML feed
      const res = await fetch('https://www.cbr-xml-daily.ru/daily_json.js', {
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        Date?: string;
        Valute?: {
          USD?: { Value?: number; Nominal?: number };
          VND?: { Value?: number; Nominal?: number };
        };
      };
      const usdVal = data.Valute?.USD?.Value;
      const usdNom = data.Valute?.USD?.Nominal ?? 1;
      const vndVal = data.Valute?.VND?.Value;
      const vndNom = data.Valute?.VND?.Nominal ?? 10000;

      if (typeof usdVal === 'number' && usdVal > 0) {
        const rubPerUsd = usdVal / usdNom;
        const rubPerVnd =
          typeof vndVal === 'number' && vndVal > 0 ? vndVal / vndNom : rubPerUsd / 25400;
        const vndPerUsd = rubPerUsd / rubPerVnd;
        const next: ExchangeRates = {
          rubPerUsd,
          rubPerVnd,
          vndPerUsd,
          dateLabel: data.Date ? data.Date.slice(0, 10) : new Date().toISOString().slice(0, 10),
          source: 'cbr-live',
        };
        setRates(next);
        try {
          window.localStorage.setItem(FX_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota
        }
      }
    } catch {
      // Silently keep cached/fallback rates
    } finally {
      window.clearTimeout(timer);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshRates();
  }, [refreshRates]);

  const formatVndExact = useCallback((vnd: number) => {
    return `${Math.round(vnd).toLocaleString('vi-VN')} ₫`;
  }, []);

  const formatRubExact = useCallback((rub: number) => {
    return `${Math.round(rub).toLocaleString('ru-RU')} ₽`;
  }, []);

  const formatUsdExact = useCallback((usd: number) => {
    return `$${Math.round(usd).toLocaleString('en-US')}`;
  }, []);

  const convertFromVnd = useCallback(
    (vnd: number) => {
      const rub = vnd * rates.rubPerVnd;
      const usd = vnd / rates.vndPerUsd;
      return { vnd, rub, usd };
    },
    [rates],
  );

  const usdToVnd = useCallback(
    (usd: number) => {
      return Math.round((usd * rates.vndPerUsd) / 10000) * 10000;
    },
    [rates.vndPerUsd],
  );

  const formatByLanguage = useCallback(
    (vnd: number, lang: AppLanguage): FormattedPriceBundle => {
      const { rub, usd } = convertFromVnd(vnd);
      const vndStr = formatVndExact(vnd);
      const rubStr = formatRubExact(rub);
      const usdStr = formatUsdExact(usd);

      if (lang === 'ru') {
        return {
          primary: rubStr,
          secondary: `${vndStr} · ${usdStr}`,
          vnd,
          rub,
          usd,
        };
      }
      if (lang === 'vi') {
        const trieu = vnd / 1_000_000;
        const primaryTrieu =
          vnd >= 1_000_000
            ? `${trieu.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} triệu ₫`
            : vndStr;
        return {
          primary: primaryTrieu,
          secondary: `${vndStr} · ${usdStr}`,
          vnd,
          rub,
          usd,
        };
      }
      return {
        primary: usdStr,
        secondary: `${vndStr} · ${rubStr}`,
        vnd,
        rub,
        usd,
      };
    },
    [convertFromVnd, formatVndExact, formatRubExact, formatUsdExact],
  );

  const formatUsdSeed = useCallback(
    (usd: number, lang: AppLanguage): FormattedPriceBundle => {
      return formatByLanguage(usdToVnd(usd), lang);
    },
    [formatByLanguage, usdToVnd],
  );

  const value = useMemo<CurrencyContextValue>(
    () => ({
      rates,
      loading,
      refreshRates,
      convertFromVnd,
      usdToVnd,
      formatByLanguage,
      formatUsdSeed,
      formatVndExact,
      formatRubExact,
      formatUsdExact,
    }),
    [rates, loading, refreshRates, convertFromVnd, usdToVnd, formatByLanguage, formatUsdSeed, formatVndExact, formatRubExact, formatUsdExact],
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error('useCurrency must be used within CurrencyProvider');
  return ctx;
}
