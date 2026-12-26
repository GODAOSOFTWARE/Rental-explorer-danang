import { computed, ref } from 'vue';

export type CurrencyCode = 'VND' | 'USD' | 'RUB' | 'EUR';

const RATES_PER_USD: Record<CurrencyCode, number> = {
  USD: 1,
  VND: 25_400,
  RUB: 92,
  EUR: 0.92,
};

const STORAGE_KEY = 'leam_currency_v1';

function loadCurrency(): CurrencyCode {
  if (typeof window === 'undefined') return 'USD';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'VND' || saved === 'USD' || saved === 'RUB' || saved === 'EUR') return saved;
  } catch {
    // ignore
  }
  return 'USD';
}

const currency = ref<CurrencyCode>(loadCurrency());

export function useCurrencyStore() {
  function setCurrency(next: CurrencyCode): void {
    currency.value = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }

  function formatUsd(amountUsd: number, code: CurrencyCode = currency.value): string {
    const converted = amountUsd * RATES_PER_USD[code];
    if (code === 'VND') {
      return `${Math.round(converted / 1000).toLocaleString('ru-RU')}k ₫`;
    }
    if (code === 'RUB') {
      return `${Math.round(converted).toLocaleString('ru-RU')} ₽`;
    }
    if (code === 'EUR') {
      return `€${Math.round(converted).toLocaleString('en-US')}`;
    }
    return `$${Math.round(converted).toLocaleString('en-US')}`;
  }

  const symbol = computed(() => {
    switch (currency.value) {
      case 'VND':
        return '₫';
      case 'RUB':
        return '₽';
      case 'EUR':
        return '€';
      default:
        return '$';
    }
  });

  return {
    currency,
    symbol,
    rates: RATES_PER_USD,
    setCurrency,
    formatUsd,
  };
}
