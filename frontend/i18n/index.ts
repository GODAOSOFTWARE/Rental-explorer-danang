/**
 * Конфигурация `vue-i18n` (v11 Composition API, `legacy: false`) для языков RU / EN / VI.
 */
import { computed } from 'vue';
import { createI18n, useI18n } from 'vue-i18n';
import {
  LANGUAGE_LABELS,
  LANGUAGE_SHORT,
  TRANSLATIONS,
  type AppLanguage,
} from '@frontend/i18n/translations';

export { LANGUAGE_LABELS, LANGUAGE_SHORT, type AppLanguage };

const LANG_STORAGE_KEY = 'leam_lang_v1';

function detectInitialLocale(): AppLanguage {
  if (typeof window === 'undefined') return 'ru';
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'ru' || saved === 'en' || saved === 'vi') return saved;
  } catch {
    // ignore
  }
  return 'ru';
}

const EXTRA_MESSAGES: Record<AppLanguage, Record<string, string>> = {
  ru: {
    'nav.home': 'Главная',
    'nav.street': 'Улица 3D',
    'nav.checkin': 'Check-in',
    'nav.account': 'Кабинет',
    'nav.admin': 'Движок & API',
    'nav.signIn': 'Войти',
    'home.badge': 'Danang Rental Explorer',
    'home.heroTitle': 'Аренда в Дананге с понятным договором, прозрачной коммуналкой и поддержкой 24/7',
    'home.heroDesc': 'Посуточно, на 1–3 месяца или на год — напрямую у владельцев, которые сами хотят спокойных долгосрочных жильцов из России и Европы. Без отказов и смены условий, а перед оплатой можно пройтись по квартире в 3D.',
    'home.ctaMap': 'Открыть 3D-карту',
    'home.ctaBuilding': 'Квартиры и этажи 3D',
    'home.ctaCheckIn': 'Online Check-in',
    'home.availableTitle': 'Квартиры в резиденции 178 Lê Am',
    'home.availableSubtitle': 'Базовая стоимость хранится в донгах (VND), с автоматическим пересчётом в RUB, USD и EUR по честному курсу',
    'map.biomesTitle': 'Биомы GTA VI (12 слоёв)',
    'map.gridLabel': 'Метрическая сетка',
    'map.altitude': 'Высота подлёта (LOD)',
    'map.tools': 'Инструменты: Зоны и Проезды',
    'map.allOn': 'Все 12',
    'map.schemaOnly': 'Схема',
    'auth.title': 'Вход через ID-аккаунт',
    'auth.subtitle': 'Бронирования, избранные квартиры, обращения и Check-in Online',
    'auth.googleBtn': 'Войти через Google ID',
    'auth.otherIds': 'Или войти через другой ID',
    'auth.euIds': 'Европейские цифровые ID (в разработке)',
    'checkin.title': 'Онлайн Check-in в Lê Am Residence',
    'checkin.subtitle': 'Быстрая регистрация заезда и выдача цифрового PIN-кода умного замка',
    'checkin.submit': 'Завершить Check-in',
    'checkin.success': 'Check-in подтверждён! Цифровой код доступа готов.',
    'account.title': 'Личный кабинет жильца',
    'account.favorites': 'Избранные квартиры',
    'account.bookings': 'Мои бронирования',
    'account.checkins': 'История Check-in',
    'account.logout': 'Выйти из аккаунта',
    'admin.title': 'Архитектура: Backend · Engine · Vue Frontend',
    'admin.subtitle': 'Живой реестр 12 биомов, таблицы LOD движка и управление фондом апартаментов',
  },
  en: {
    'nav.home': 'Home',
    'nav.street': '3D Street',
    'nav.checkin': 'Check-in',
    'nav.account': 'Account',
    'nav.admin': 'Engine & API',
    'nav.signIn': 'Sign In',
    'home.badge': 'Danang Rental Explorer',
    'home.heroTitle': 'Da Nang Rentals with a Clear Lease, Transparent Utilities & 24/7 Support',
    'home.heroDesc': 'Daily, 1–3 months, or annual — directly from owners welcoming long-term expat residents. Zero broker markup, clear meter rates, and a live 3D walkthrough before you pay.',
    'home.ctaMap': 'Open 3D Map',
    'home.ctaBuilding': '3D Units & Floors',
    'home.ctaCheckIn': 'Online Check-in',
    'home.availableTitle': 'Apartments at 178 Lê Am Residence',
    'home.availableSubtitle': 'Base rates stored in VND with instant conversion to USD, RUB & EUR',
    'map.biomesTitle': 'GTA VI Biomes (12 layers)',
    'map.gridLabel': 'Metric Grid',
    'map.altitude': 'Flight Altitude (LOD)',
    'map.tools': 'Tools: Zones & Corridors',
    'map.allOn': 'All 12',
    'map.schemaOnly': 'Schema',
    'auth.title': 'Sign in with ID Account',
    'auth.subtitle': 'Bookings, favorite apartments, owner chat, and Check-in Online',
    'auth.googleBtn': 'Continue with Google ID',
    'auth.otherIds': 'Or continue with another ID',
    'auth.euIds': 'European Digital IDs (In Development)',
    'checkin.title': 'Online Check-in — Lê Am Residence',
    'checkin.subtitle': 'Fast digital arrival registration and smart-lock PIN issuance',
    'checkin.submit': 'Complete Check-in',
    'checkin.success': 'Check-in confirmed! Your smart-lock PIN is ready.',
    'account.title': 'Resident Personal Account',
    'account.favorites': 'Saved Apartments',
    'account.bookings': 'My Bookings',
    'account.checkins': 'Check-in History',
    'account.logout': 'Sign Out',
    'admin.title': 'Architecture: Backend · Engine · Vue Frontend',
    'admin.subtitle': 'Live 12-biome registry, engine LOD tables, and apartment inventory control',
  },
  vi: {
    'nav.home': 'Trang chủ',
    'nav.street': 'Phố 3D',
    'nav.checkin': 'Check-in',
    'nav.account': 'Tài khoản',
    'nav.admin': 'Engine & API',
    'nav.signIn': 'Đăng nhập',
    'home.badge': 'Danang Rental Explorer',
    'home.heroTitle': 'Thuê căn hộ Đà Nẵng hợp đồng rõ ràng, điện nước minh bạch & hỗ trợ 24/7',
    'home.heroDesc': 'Theo ngày, 1–3 tháng hoặc dài hạn trực tiếp từ chủ nhà. Không phí môi giới, xem trước căn hộ bằng 3D và Check-in trực tuyến.',
    'home.ctaMap': 'Mở bản đồ 3D',
    'home.ctaBuilding': 'Căn hộ & Tầng 3D',
    'home.ctaCheckIn': 'Check-in Online',
    'home.availableTitle': 'Căn hộ tại Lê Am Residence 178',
    'home.availableSubtitle': 'Giá gốc bằng VND · tự động quy đổi sang USD, RUB và EUR',
    'map.biomesTitle': 'Sinh cảnh GTA VI (12 lớp)',
    'map.gridLabel': 'Lưới mét',
    'map.altitude': 'Độ cao bay (LOD)',
    'map.tools': 'Công cụ: Phân khu & Lối đi',
    'map.allOn': 'Cả 12 lớp',
    'map.schemaOnly': 'Sơ đồ',
    'auth.title': 'Đăng nhập qua tài khoản ID',
    'auth.subtitle': 'Đặt phòng, căn hộ yêu thích, hỗ trợ và Check-in Online',
    'auth.googleBtn': 'Đăng nhập bằng Google ID',
    'auth.otherIds': 'Hoặc đăng nhập qua ID khác',
    'auth.euIds': 'Định danh số Châu Âu (Đang phát triển)',
    'checkin.title': 'Check-in trực tuyến — Lê Am Residence',
    'checkin.subtitle': 'Đăng ký nhận phòng nhanh và cấp mã khóa thông minh',
    'checkin.submit': 'Hoàn tất Check-in',
    'checkin.success': 'Check-in thành công! Mã khóa thông minh đã sẵn sàng.',
    'account.title': 'Tài khoản cư dân',
    'account.favorites': 'Căn hộ đã lưu',
    'account.bookings': 'Lịch đặt phòng',
    'account.checkins': 'Lịch sử Check-in',
    'account.logout': 'Đăng xuất',
    'admin.title': 'Kiến trúc: Backend · Engine · Vue Frontend',
    'admin.subtitle': 'Bảng 12 sinh cảnh, cấu hình LOD động cơ và quản lý căn hộ',
  },
};

export const i18n = createI18n({
  legacy: false,
  locale: detectInitialLocale(),
  fallbackLocale: 'ru',
  messages: {
    ru: { ...TRANSLATIONS.ru, ...EXTRA_MESSAGES.ru },
    en: { ...TRANSLATIONS.en, ...EXTRA_MESSAGES.en },
    vi: { ...TRANSLATIONS.vi, ...EXTRA_MESSAGES.vi },
  },
});

export function useAppI18n() {
  const { t, locale } = useI18n();
  const lang = computed<AppLanguage>({
    get: () => (locale.value as AppLanguage) || 'ru',
    set: (next: AppLanguage) => {
      locale.value = next;
      if (typeof document !== 'undefined') {
        document.documentElement.lang = next;
      }
      try {
        window.localStorage.setItem(LANG_STORAGE_KEY, next);
      } catch {
        // ignore
      }
    },
  });

  function setLanguage(next: AppLanguage): void {
    lang.value = next;
  }

  return { t, lang, locale: lang, setLanguage };
}
