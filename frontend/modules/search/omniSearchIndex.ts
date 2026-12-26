/**
 * @module frontend/modules/search/omniSearchIndex
 * Сквозной поисковый движок по всей платформе и 3D-карте Дананга.
 *
 * Объединяет единый живой индекс:
 * - Квартиры и резиденция (`INITIAL_APARTMENTS`, `LE_AM_178_BUILDING`)
 * - Рестораны и кафе с карты (`DANANG_CITY_POIS` — `restaurant`, `cafe`)
 * - Супермаркеты, торговые центры и рынки (`DANANG_CITY_POIS` — `supermarket`, `shop`)
 * - Больницы и клиники (`DANANG_CITY_POIS` — `hospital`)
 * - Достопримечательности, горы, порт и аэропорт DAD (`DANANG_CITY_POIS`, `DANANG_MOUNTAIN_MASSIFS`)
 * - Районы и улицы Дананга (`DANANG_DISTRICTS`)
 * - Разделы и 3D-инструменты приложения (`3D-карта`, `3D-здание`, `FPS-тур`, `Check-in`, `Кабинет`, `Движок & API`)
 */
import {
  DANANG_CITY_POIS,
  DANANG_DISTRICTS,
  DANANG_MOUNTAIN_MASSIFS,
  distanceKm,
  HERO_COORDS,
  type GtaPoiCategory,
} from '@engine/index';
import type { ApartmentRecord } from '@frontend/entities/apartment';
import type { BuildingProfile } from '@frontend/entities/building';
import type { AppLanguage } from '@frontend/i18n';

export type SearchSectionId =
  | 'apartments'
  | 'dining'
  | 'shopping'
  | 'medical'
  | 'places'
  | 'pages';

export type SearchFilterTabId = 'all' | SearchSectionId;

export type SearchIconKind =
  | 'apartment'
  | 'building'
  | 'restaurant'
  | 'cafe'
  | 'supermarket'
  | 'shop'
  | 'hospital'
  | 'landmark'
  | 'mountain'
  | 'port'
  | 'airport'
  | 'district'
  | 'map'
  | 'fps'
  | 'checkin'
  | 'account'
  | 'admin';

export interface MapFocusTarget {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  coords: [number, number];
  zoom: number;
  distanceKm?: number;
}

export type OmniSearchAction =
  | { type: 'apartment'; apartmentId: string }
  | { type: 'map-focus'; target: MapFocusTarget }
  | { type: 'navigate'; route: 'home' | 'map' | 'building' | 'account' | 'crm' | 'admin' }
  | { type: 'open-checkin' }
  | { type: 'open-fps-tour'; apartmentId?: string };

export interface OmniSearchItem {
  id: string;
  section: SearchSectionId;
  icon: SearchIconKind;
  title: string;
  categoryLabel: string;
  meta: string;
  actionHint: string;
  searchBlob: string;
  priority: number;
  action: OmniSearchAction;
}

export interface OmniSearchSection {
  id: SearchSectionId;
  title: string;
  items: OmniSearchItem[];
}

export interface OmniSearchResultSet {
  topResults: OmniSearchItem[];
  sections: OmniSearchSection[];
  totalMatches: number;
}

const SECTION_TITLES: Record<SearchSectionId, Record<AppLanguage, string>> = {
  apartments: {
    ru: 'Апартаменты и жильё',
    en: 'Residences & Apartments',
    vi: 'Căn hộ & Lưu trú',
  },
  dining: {
    ru: 'Рестораны и кафе на карте',
    en: 'Restaurants & Cafes',
    vi: 'Nhà hàng & Quán cà phê',
  },
  shopping: {
    ru: 'Магазины, ТЦ и супермаркеты',
    en: 'Shops, Malls & Supermarkets',
    vi: 'Siêu thị, Chợ & Mua sắm',
  },
  medical: {
    ru: 'Больницы и клиники',
    en: 'Hospitals & Clinics',
    vi: 'Bệnh viện & Phòng khám',
  },
  places: {
    ru: 'Достопримечательности, горы и районы',
    en: 'Landmarks, Mountains & Districts',
    vi: 'Danh thắng, Núi & Quận',
  },
  pages: {
    ru: 'Разделы и 3D-инструменты',
    en: 'Pages & 3D Tools',
    vi: 'Trang & Công cụ 3D',
  },
};

export const SEARCH_FILTER_TABS: Array<{ id: SearchFilterTabId; label: Record<AppLanguage, string> }> = [
  { id: 'all', label: { ru: 'Все', en: 'All', vi: 'Tất cả' } },
  { id: 'apartments', label: { ru: 'Жильё', en: 'Stays', vi: 'Căn hộ' } },
  { id: 'dining', label: { ru: 'Рестораны и кафе', en: 'Dining', vi: 'Ẩm thực' } },
  { id: 'shopping', label: { ru: 'Магазины', en: 'Shops', vi: 'Mua sắm' } },
  { id: 'medical', label: { ru: 'Больницы', en: 'Medical', vi: 'Y tế' } },
  { id: 'places', label: { ru: 'Места и районы', en: 'Places', vi: 'Địa điểm' } },
  { id: 'pages', label: { ru: 'Разделы', en: 'Tools', vi: 'Công cụ' } },
];

const CATEGORY_SYNONYMS: Record<GtaPoiCategory | 'airport' | 'district', string> = {
  hospital: 'больница клиника врач медицина госпиталь аптека hospital clinic medical doctor benh vien y te',
  supermarket: 'супермаркет продукты магазин еда маркет supermarket grocery store market sieu thi',
  shop: 'магазин рынок торговый центр тц шопинг сувениры shop mall market shopping cho tttm',
  restaurant: 'ресторан поесть еда ужин обед морепродукты кухня restaurant dining food seafood nha hang hai san',
  cafe: 'кафе кофейня кофе завтрак чай бар cafe coffee espresso breakfast ca phe',
  port: 'порт гавань марина яхты море причал port harbor marina boats cang ben du thuyen',
  mountain: 'горы гора вершина перевал пещеры пагоды природа трекинг mountain peak ridge pass caves nui deo',
  landmark: 'достопримечательность мост колесо парк центр развлечения landmark attraction bridge downtown wheel cau rong',
  airport: 'аэропорт самолет вылет прилет впп рейс dad airport runway terminal flight san bay',
  district: 'район квартал улица пляж море центр district ward street beach ocean quan phuong duong',
};

function formatDistance(coords: [number, number], lang: AppLanguage): string {
  const km = distanceKm(HERO_COORDS, coords);
  const rounded = km < 10 ? km.toFixed(1) : Math.round(km).toString();
  if (lang === 'en') return `${rounded} km from Lê Am`;
  if (lang === 'vi') return `Cách Lê Am ${rounded} km`;
  return `${rounded} км от Lê Am`;
}

function poiSection(category: GtaPoiCategory): SearchSectionId {
  if (category === 'restaurant' || category === 'cafe') return 'dining';
  if (category === 'supermarket' || category === 'shop') return 'shopping';
  if (category === 'hospital') return 'medical';
  return 'places';
}

function poiCategoryLabel(category: GtaPoiCategory, lang: AppLanguage): string {
  const map: Record<GtaPoiCategory, Record<AppLanguage, string>> = {
    hospital: { ru: 'Больница', en: 'Hospital', vi: 'Bệnh viện' },
    supermarket: { ru: 'Супермаркет', en: 'Supermarket', vi: 'Siêu thị' },
    shop: { ru: 'Магазин / ТЦ', en: 'Mall & Market', vi: 'Mua sắm / Chợ' },
    restaurant: { ru: 'Ресторан', en: 'Restaurant', vi: 'Nhà hàng' },
    cafe: { ru: 'Кафе / Кофейня', en: 'Cafe & Coffee', vi: 'Quán cà phê' },
    port: { ru: 'Порт / Марина', en: 'Port & Marina', vi: 'Cảng / Bến thuyền' },
    mountain: { ru: 'Горы / Природа', en: 'Mountain & Nature', vi: 'Núi & Thiên nhiên' },
    landmark: { ru: 'Достопримечательность', en: 'Landmark', vi: 'Danh thắng' },
  };
  return map[category][lang];
}

function aptStatusText(status: ApartmentRecord['status'], lang: AppLanguage): string {
  if (lang === 'en') {
    return status === 'available' ? 'Available' : status === 'reserved' ? 'Reserved' : 'Occupied';
  }
  if (lang === 'vi') {
    return status === 'available' ? 'Còn trống' : status === 'reserved' ? 'Đã giữ chỗ' : 'Đang thuê';
  }
  return status === 'available' ? 'Свободна' : status === 'reserved' ? 'Бронь' : 'Заселена';
}

/**
 * Собирает полный сквозной поисковый корпус для выбранного языка интерфейса.
 */
export function buildOmniSearchCorpus(
  apartments: ApartmentRecord[],
  building: BuildingProfile,
  lang: AppLanguage,
  formatUsd: (usd: number) => string,
): OmniSearchItem[] {
  const items: OmniSearchItem[] = [];
  const mapHint = lang === 'en' ? 'Show on 3D map' : lang === 'vi' ? 'Xem trên bản đồ 3D' : 'На 3D-карте';
  const cardHint = lang === 'en' ? 'Open unit' : lang === 'vi' ? 'Mở căn hộ' : 'Открыть карточку';
  const openHint = lang === 'en' ? 'Open' : lang === 'vi' ? 'Mở' : 'Перейти';

  // 1. Главная резиденция 178 / 198 Lê Ấm
  items.push({
    id: `building-${building.id}`,
    section: 'apartments',
    icon: 'building',
    title: `${building.name} · ${building.address}`,
    categoryLabel: lang === 'en' ? '3D Residence' : lang === 'vi' ? 'Tòa nhà 3D' : 'Резиденция 3D',
    meta: `${building.district} · ${building.floorsCount} эт. · ${apartments.length} апартаментов`,
    actionHint: lang === 'en' ? 'Open 3D Building' : lang === 'vi' ? 'Mở tòa nhà 3D' : 'Открыть 3D-дом',
    searchBlob: `${building.name} ${building.address} ${building.district} ${building.city} дом здание резиденция апартаменты отель le am 178 198 haviland`.toLowerCase(),
    priority: 100,
    action: { type: 'navigate', route: 'building' },
  });

  // 2. Все квартиры резиденции
  for (const apt of apartments) {
    const floorLabel = lang === 'en' ? `Floor ${apt.floor}` : lang === 'vi' ? `Tầng ${apt.floor}` : `Этаж ${apt.floor}`;
    const priceLabel = `${formatUsd(apt.priceMonthlyUsd)}/${lang === 'en' ? 'mo' : lang === 'vi' ? 'tháng' : 'мес'}`;
    items.push({
      id: `apt-${apt.id}`,
      section: 'apartments',
      icon: 'apartment',
      title: `Unit ${apt.code} — ${apt.title}`,
      categoryLabel: lang === 'en' ? 'Apartment' : lang === 'vi' ? 'Căn hộ' : 'Квартира',
      meta: `${floorLabel} · ${apt.areaSqm} м² · ${priceLabel} · ${aptStatusText(apt.status, lang)}`,
      actionHint: cardHint,
      searchBlob: [
        apt.code,
        apt.title,
        apt.category,
        apt.viewLabel,
        apt.description,
        apt.amenities.join(' '),
        building.name,
        building.district,
        'квартира апартаменты жилье аренда студия пентхаус лофт apartment studio penthouse flat unit rent',
      ]
        .join(' ')
        .toLowerCase(),
      priority: apt.status === 'available' ? 92 : 76,
      action: { type: 'apartment', apartmentId: apt.id },
    });
  }

  // 3. Все городские POI с 3D-карты (Больницы, Супермаркеты, Магазины, Рестораны, Кафе, Порт, Достопримечательности)
  for (const poi of DANANG_CITY_POIS) {
    const title = lang === 'ru' ? poi.ru : lang === 'vi' ? poi.vi : poi.en;
    const catLabel = poiCategoryLabel(poi.category, lang);
    const dist = formatDistance(poi.coords, lang);
    const km = distanceKm(HERO_COORDS, poi.coords);
    items.push({
      id: poi.id,
      section: poiSection(poi.category),
      icon: poi.category,
      title,
      categoryLabel: catLabel,
      meta: `${dist} · 3D-карта Дананга`,
      actionHint: mapHint,
      searchBlob: [poi.ru, poi.en, poi.vi, poi.category, catLabel, CATEGORY_SYNONYMS[poi.category]]
        .join(' ')
        .toLowerCase(),
      priority: poi.tier === 'major' ? 88 : 74,
      action: {
        type: 'map-focus',
        target: {
          id: poi.id,
          title,
          subtitle: `${catLabel} · ${dist}`,
          category: catLabel,
          coords: poi.coords,
          zoom: poi.tier === 'major' ? 15.2 : 15.8,
          distanceKm: Number(km.toFixed(1)),
        },
      },
    });
  }

  // 4. Международный аэропорт Дананга (ВПП DAD 35R/17L & 35L/17R)
  const airportCoords: [number, number] = [108.2002, 16.0445];
  const airportTitle =
    lang === 'en'
      ? 'Da Nang International Airport (DAD)'
      : lang === 'vi'
        ? 'Sân bay Quốc tế Đà Nẵng (DAD)'
        : 'Аэропорт Дананга (DAD · ВПП 35R/17L)';
  const airportCat = lang === 'en' ? 'Airport' : lang === 'vi' ? 'Sân bay' : 'Аэропорт';
  const airportDist = formatDistance(airportCoords, lang);
  items.push({
    id: 'poi-airport-dad',
    section: 'places',
    icon: 'airport',
    title: airportTitle,
    categoryLabel: airportCat,
    meta: `2 ВПП · ALSF-2 / PAPI · ${airportDist}`,
    actionHint: mapHint,
    searchBlob: `аэропорт дананг dad впп взлетная полоса самолет airport runway danang san bay ${CATEGORY_SYNONYMS.airport}`.toLowerCase(),
    priority: 90,
    action: {
      type: 'map-focus',
      target: {
        id: 'poi-airport-dad',
        title: airportTitle,
        subtitle: `${airportCat} · ${airportDist}`,
        category: airportCat,
        coords: airportCoords,
        zoom: 14.4,
        distanceKm: Number(distanceKm(HERO_COORDS, airportCoords).toFixed(1)),
      },
    },
  });

  // 5. Все горные массивы Дананга с карты
  for (const m of DANANG_MOUNTAIN_MASSIFS) {
    const title = lang === 'ru' ? m.titleRu : lang === 'vi' ? m.titleVi : m.titleEn;
    const sub = lang === 'ru' ? m.subRu : lang === 'vi' ? m.subVi : m.subEn;
    const coords: [number, number] = [m.lng, m.lat];
    const dist = formatDistance(coords, lang);
    const catLabel = poiCategoryLabel('mountain', lang);
    items.push({
      id: `mtn-${m.id}`,
      section: 'places',
      icon: 'mountain',
      title,
      categoryLabel: catLabel,
      meta: `${sub} · ${m.peakMeters} м · ${dist}`,
      actionHint: mapHint,
      searchBlob: [m.titleRu, m.titleEn, m.titleVi, m.subRu, m.subEn, m.subVi, CATEGORY_SYNONYMS.mountain]
        .join(' ')
        .toLowerCase(),
      priority: m.id === 'marble-mountains' || m.id === 'son-tra-peak' ? 85 : 70,
      action: {
        type: 'map-focus',
        target: {
          id: `mtn-${m.id}`,
          title,
          subtitle: `${sub} · ${dist}`,
          category: catLabel,
          coords,
          zoom: 13.6,
          distanceKm: Number(distanceKm(HERO_COORDS, coords).toFixed(1)),
        },
      },
    });
  }

  // 6. Все административные районы и ключевые улицы Дананга
  for (const dist of DANANG_DISTRICTS) {
    if (dist.id === 'all-danang' || dist.id === 'all-10km') continue;
    const title = dist.name[lang];
    const catLabel =
      dist.tier === 'ward'
        ? lang === 'en'
          ? 'Ward'
          : lang === 'vi'
            ? 'Phường'
            : 'Квартал'
        : lang === 'en'
          ? 'District'
          : lang === 'vi'
            ? 'Quận'
            : 'Район';
    const streetsPreview = dist.streets.slice(0, 3).join(', ');
    items.push({
      id: `dist-${dist.id}`,
      section: 'places',
      icon: 'district',
      title,
      categoryLabel: catLabel,
      meta: `${streetsPreview} · ${formatDistance(dist.center, lang)}`,
      actionHint: mapHint,
      searchBlob: [
        dist.name.ru,
        dist.name.en,
        dist.name.vi,
        dist.streets.join(' '),
        CATEGORY_SYNONYMS.district,
      ]
        .join(' ')
        .toLowerCase(),
      priority: dist.hasHeroResidence ? 84 : 75,
      action: {
        type: 'map-focus',
        target: {
          id: `dist-${dist.id}`,
          title,
          subtitle: `${catLabel} · ${streetsPreview}`,
          category: catLabel,
          coords: dist.center,
          zoom: dist.zoom,
          distanceKm: Number(distanceKm(HERO_COORDS, dist.center).toFixed(1)),
        },
      },
    });
  }

  // 7. Разделы и 3D-инструменты платформы
  const pages: OmniSearchItem[] = [
    {
      id: 'page-map',
      section: 'pages',
      icon: 'map',
      title: lang === 'en' ? 'Da Nang 3D Map (12 GTA Biomes)' : lang === 'vi' ? 'Bản đồ 3D Đà Nẵng (12 sinh cảnh)' : '3D-карта Дананга (12 биомов)',
      categoryLabel: lang === 'en' ? '3D Map' : lang === 'vi' ? 'Bản đồ 3D' : 'Интерактивная карта',
      meta: 'MapLibre 3D · ВПП DAD · Метрическая сетка · WASD',
      actionHint: openHint,
      searchBlob: 'карта 3d дананг биомы maplibre слои сетка map biomes layers districts'.toLowerCase(),
      priority: 86,
      action: { type: 'navigate', route: 'map' },
    },
    {
      id: 'page-fps',
      section: 'pages',
      icon: 'fps',
      title: lang === 'en' ? '3D First-Person Apartment Tour' : lang === 'vi' ? 'Tham quan căn hộ 3D góc nhìn thứ nhất' : '3D-прогулка от 1-го лица (FPS Tour)',
      categoryLabel: lang === 'en' ? '3D Tour' : lang === 'vi' ? 'Tour 3D' : '3D-тур',
      meta: 'Three.js · Просмотр интерьеров и балконов вживую',
      actionHint: openHint,
      searchBlob: '3d тур прогулка fps интерьер осмотр three.js tour walkthrough interior'.toLowerCase(),
      priority: 82,
      action: { type: 'open-fps-tour' },
    },
    {
      id: 'page-checkin',
      section: 'pages',
      icon: 'checkin',
      title: lang === 'en' ? 'Online Check-in & Smart Lock PIN' : lang === 'vi' ? 'Check-in trực tuyến & Mã khóa' : 'Онлайн Check-in и PIN-код замка',
      categoryLabel: 'Check-in',
      meta: lang === 'en' ? 'Fast digital arrival registration' : lang === 'vi' ? 'Đăng ký nhận phòng nhanh' : 'Быстрая регистрация заезда и выдача PIN-кода',
      actionHint: openHint,
      searchBlob: 'check-in чекин заселение замок пин код регистрация arrival smart lock pin'.toLowerCase(),
      priority: 80,
      action: { type: 'open-checkin' },
    },
    {
      id: 'page-account',
      section: 'pages',
      icon: 'account',
      title: lang === 'en' ? 'Blue Resident Cabinet' : lang === 'vi' ? 'Cổng cư dân xanh' : 'Синий кабинет жильца',
      categoryLabel: lang === 'en' ? 'Resident' : lang === 'vi' ? 'Cư dân' : 'Кабинет жильца',
      meta: lang === 'en' ? 'Lease, payments, maintenance tickets & owner chat' : lang === 'vi' ? 'Hợp đồng, thanh toán, yêu cầu & trò chuyện' : 'Договор, PIN Check-in, платежи, заявки и чат с собственником',
      actionHint: openHint,
      searchBlob: 'синий кабинет жильца аккаунт профиль избранное бронирования платежи чат resident account profile favorites bookings'.toLowerCase(),
      priority: 74,
      action: { type: 'navigate', route: 'account' },
    },
    {
      id: 'page-crm',
      section: 'pages',
      icon: 'building',
      title: lang === 'en' ? 'Company CRM Cabinet' : lang === 'vi' ? 'Cổng công ty (CRM)' : 'Кабинет компании (CRM)',
      categoryLabel: 'CRM',
      meta: lang === 'en' ? 'Landlord CRM: units, tenants, payments, tickets & staff RBAC' : lang === 'vi' ? 'Quản lý căn hộ, cư dân, thanh toán & nhân sự' : 'CRM арендодателя: фонд квартир, жильцы, финансы, обращения и команда',
      actionHint: openHint,
      searchBlob: 'кабинет компании crm црм арендодатель собственник жильцы платежи заявки сотрудники company landlord manager'.toLowerCase(),
      priority: 73,
      action: { type: 'navigate', route: 'crm' },
    },
    {
      id: 'page-admin',
      section: 'pages',
      icon: 'admin',
      title: lang === 'en' ? 'Engine & Rust API Console' : lang === 'vi' ? 'Bảng điều khiển Engine & Rust API' : 'Движок 12 биомов & Rust API',
      categoryLabel: 'Engine & API',
      meta: 'Rust Loco-style + Axum 0.8 · Реестр 12 биомов и фонд квартир',
      actionHint: openHint,
      searchBlob: 'админка движок api rust биомы консоль admin engine backend status'.toLowerCase(),
      priority: 68,
      action: { type: 'navigate', route: 'admin' },
    },
  ];
  items.push(...pages);

  return items;
}

/**
 * Оценивает релевантность элемента для запроса (многословный поиск с бонусом за точное совпадение заголовка).
 */
function scoreItem(item: OmniSearchItem, tokens: string[], rawQuery: string): number {
  if (tokens.length === 0) return item.priority;

  const titleLow = item.title.toLowerCase();
  const catLow = item.categoryLabel.toLowerCase();
  const metaLow = item.meta.toLowerCase();

  let score = 0;
  for (const token of tokens) {
    if (titleLow.startsWith(token)) {
      score += 45;
    } else if (titleLow.includes(token)) {
      score += 32;
    } else if (catLow.includes(token)) {
      score += 24;
    } else if (metaLow.includes(token)) {
      score += 16;
    } else if (item.searchBlob.includes(token)) {
      score += 11;
    } else {
      return 0;
    }
  }

  if (titleLow.includes(rawQuery)) score += 28;
  return score + item.priority * 0.25;
}

/**
 * Выполняет сквозной поиск с группировкой по секциям и блоком «Лучшие совпадения» (`Top results`).
 */
export function runOmniSearch(
  corpus: OmniSearchItem[],
  query: string,
  activeFilter: SearchFilterTabId,
  lang: AppLanguage,
): OmniSearchResultSet {
  const normalized = query.trim().toLowerCase();
  const tokens = normalized ? normalized.split(/\s+/).filter(Boolean) : [];

  const scored: Array<{ item: OmniSearchItem; score: number }> = [];
  for (const item of corpus) {
    if (activeFilter !== 'all' && item.section !== activeFilter) continue;
    const s = scoreItem(item, tokens, normalized);
    if (s > 0) scored.push({ item, score: s });
  }

  scored.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title));

  const topResults = scored.slice(0, 3).map((x) => x.item);

  const sectionOrder: SearchSectionId[] = ['apartments', 'dining', 'shopping', 'medical', 'places', 'pages'];
  const grouped = new Map<SearchSectionId, OmniSearchItem[]>();
  for (const sec of sectionOrder) grouped.set(sec, []);
  for (const entry of scored) {
    grouped.get(entry.item.section)?.push(entry.item);
  }

  const sections: OmniSearchSection[] = [];
  for (const secId of sectionOrder) {
    const list = grouped.get(secId) || [];
    if (list.length > 0) {
      sections.push({
        id: secId,
        title: SECTION_TITLES[secId][lang],
        items: list,
      });
    }
  }

  return {
    topResults,
    sections,
    totalMatches: scored.length,
  };
}
