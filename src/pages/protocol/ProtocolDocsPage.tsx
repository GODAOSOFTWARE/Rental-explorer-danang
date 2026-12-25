import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Copy,
  ExternalLink,
  KeyRound,
  Play,
  Radio,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useI18n } from '@/src/shared/lib/i18n';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'WS';

interface EndpointParam {
  name: string;
  in: 'path' | 'query';
  type: string;
  required?: boolean;
  defaultValue: string;
  description: string;
  options?: string[];
}

interface ProtocolEndpoint {
  id: string;
  group: 'public' | 'crud' | 'schema' | 'realtime' | 'auth' | 'admin';
  method: HttpMethod;
  path: string;
  title: string;
  summary: string;
  access: string;
  params: EndpointParam[];
  defaultBody?: string;
  defaultHeaders?: string;
  rustHandler: string;
  responseNotes: Array<{ field: string; type: string; desc: string }>;
}

const SAMPLE_APARTMENT_BODY = JSON.stringify(
  {
    id: 'apt-502',
    buildingId: 'le-am-198',
    companyId: 'comp-le-am',
    ownerId: 'own-nguyen-minh-duc',
    code: '502',
    floor: 5,
    title: 'Террасная студия с видом на реку',
    category: 'studio',
    rooms: 1,
    bedrooms: 1,
    bathrooms: 1,
    areaSqm: 44,
    priceMonthlyVnd: 17500000,
    priceMonthlyUsd: 700,
    priceNightlyUsd: 49,
    depositUsd: 700,
    electricRateVnd: 3800,
    waterRateVnd: 100000,
    wifiMbps: 300,
    noiseLevel: 'quiet',
    status: 'available',
    stayTypes: ['daily', 'monthly', 'long_term'],
    maxGuests: 2,
    exposure: 'Восток',
    verifiedAt: '2026-12',
    viewLabel: 'Река Хан и панорама заката',
    amenities: ['Wi-Fi 300 Мбит/с', 'Терраса', 'Смарт-замок'],
  },
  null,
  2,
);

const ENDPOINTS: ProtocolEndpoint[] = [
  {
    id: 'building-apartments',
    group: 'public',
    method: 'GET',
    path: '/api/v1/public/buildings/{buildingId}/apartments',
    title: 'Квартиры по дому',
    summary:
      'Публичная ручка: возвращает юридическое лицо (Company), владельца (Owner), паспорт дома (Building), сводку доступности и полный список квартир этого дома с тарифами, шумом и статусом.',
    access: 'Публичный (без токена)',
    rustHandler: 'controllers/catalog.rs::public_building_apartments',
    params: [
      {
        name: 'buildingId',
        in: 'path',
        type: 'string',
        required: true,
        defaultValue: 'le-am-198',
        description: 'ID дома или алиас (поддерживаются `le-am-198` и `le-am-178`).',
      },
      {
        name: 'category',
        in: 'query',
        type: 'enum',
        defaultValue: '',
        options: ['', 'studio', '1br', '2br', 'penthouse'],
        description: 'Фильтр по типу планировки.',
      },
      {
        name: 'status',
        in: 'query',
        type: 'enum',
        defaultValue: '',
        options: ['', 'available', 'reserved', 'occupied'],
        description: 'Статус доступности юнита.',
      },
      {
        name: 'stayType',
        in: 'query',
        type: 'enum',
        defaultValue: '',
        options: ['', 'daily', 'monthly', 'long_term'],
        description: 'Формат аренды (посуточно, помесячно, долгосрочно).',
      },
    ],
    responseNotes: [
      { field: 'company', type: 'CompanyPublicDto', desc: 'Юридическое лицо (название, ИНН/taxCode, статус верификации).' },
      { field: 'owner', type: 'OwnerPublicDto', desc: 'Владелец или официальный представитель с языками и контактами.' },
      { field: 'building', type: 'BuildingPublicDto', desc: 'Паспорт дома, адрес, координаты и этажность.' },
      { field: 'summary', type: 'PortfolioSummary', desc: 'Кол-во свободных/занятых юнитов и диапазон цен.' },
      { field: 'apartments[]', type: 'ApartmentCatalogDto[]', desc: 'Список квартир дома с тарифами кВт·ч / м³, Wi-Fi, шумом и удобствами.' },
    ],
  },
  {
    id: 'full-catalog',
    group: 'public',
    method: 'GET',
    path: '/api/v1/public/catalog',
    title: 'Полный каталог и связи',
    summary:
      'Единый снимок всей иерархии владения: компании, владельцы, дома, сводка и все квартиры с поддержкой реляционных фильтров.',
    access: 'Публичный (без токена)',
    rustHandler: 'controllers/catalog.rs::public_catalog',
    params: [
      { name: 'companyId', in: 'query', type: 'string', defaultValue: '', description: 'Фильтр по юрлицу (например `comp-le-am`).' },
      { name: 'ownerId', in: 'query', type: 'string', defaultValue: '', description: 'Фильтр по владельцу (`own-nguyen-minh-duc`).' },
      { name: 'buildingId', in: 'query', type: 'string', defaultValue: '', description: 'Фильтр по дому (`le-am-198`).' },
      {
        name: 'status',
        in: 'query',
        type: 'enum',
        defaultValue: '',
        options: ['', 'available', 'reserved', 'occupied'],
        description: 'Фильтр по статусу квартиры.',
      },
    ],
    responseNotes: [
      { field: 'ownershipChain', type: 'string[]', desc: 'Строгий порядок связей: company → owner → building → apartment.' },
      { field: 'companies[]', type: 'CompanyPublicDto[]', desc: 'Зарегистрированные компании.' },
      { field: 'owners[]', type: 'OwnerPublicDto[]', desc: 'Верифицированные собственники.' },
      { field: 'buildings[]', type: 'BuildingPublicDto[]', desc: 'Дома и 3D-модели.' },
      { field: 'apartments[]', type: 'ApartmentCatalogDto[]', desc: 'Отфильтрованные квартиры.' },
    ],
  },
  {
    id: 'owner-portfolio',
    group: 'public',
    method: 'GET',
    path: '/api/v1/public/owners/{ownerId}/portfolio',
    title: 'Портфель владельца',
    summary:
      'Возвращает карточку собственника, его юрлицо, все дома и квартиры в управлении с расчётом свободного фонда.',
    access: 'Публичный (без токена)',
    rustHandler: 'controllers/catalog.rs::public_owner_portfolio',
    params: [
      {
        name: 'ownerId',
        in: 'path',
        type: 'string',
        required: true,
        defaultValue: 'own-nguyen-minh-duc',
        description: 'Идентификатор владельца.',
      },
    ],
    responseNotes: [
      { field: 'owner', type: 'OwnerPublicDto', desc: 'Данные владельца и список buildingIds.' },
      { field: 'company', type: 'CompanyPublicDto', desc: 'Связанное юридическое лицо.' },
      { field: 'buildings[]', type: 'BuildingPublicDto[]', desc: 'Все дома владельца.' },
      { field: 'apartments[]', type: 'ApartmentCatalogDto[]', desc: 'Все квартиры владельца.' },
    ],
  },
  {
    id: 'companies',
    group: 'public',
    method: 'GET',
    path: '/api/v1/public/companies',
    title: 'Список юрлиц',
    summary: 'Публичный реестр проверенных управляющих компаний и их владельцев.',
    access: 'Публичный (без токена)',
    rustHandler: 'controllers/catalog.rs::public_companies',
    params: [],
    responseNotes: [
      { field: 'data[]', type: 'CompanyPublicDto[]', desc: 'Массив верифицированных юридических лиц.' },
    ],
  },
  {
    id: 'apt-create',
    group: 'crud',
    method: 'POST',
    path: '/api/v1/apartments',
    title: 'Создать квартиру',
    summary:
      'Создаёт новый объект квартиры в состоянии Rust-сервера. Требуется активная HttpOnly-сессия администратора (`POST /api/admin/login`).',
    access: 'Admin Cookie (leam_admin_session)',
    rustHandler: 'controllers/catalog.rs::create_apartment',
    params: [],
    defaultBody: SAMPLE_APARTMENT_BODY,
    responseNotes: [
      { field: 'created', type: 'boolean', desc: '`true` при успешном создании (HTTP 201).' },
      { field: 'apartment', type: 'ApartmentCatalogDto', desc: 'Созданный объект квартиры.' },
      { field: 'error', type: 'string', desc: '401 без админ-сессии, 400 при ошибке валидации, 409 при дубликате ID.' },
    ],
  },
  {
    id: 'apt-replace',
    group: 'crud',
    method: 'PUT',
    path: '/api/v1/apartments/{apartmentId}',
    title: 'Заменить квартиру целиком',
    summary:
      'Полностью заменяет данные существующей квартиры по `apartmentId`. Подходит для синхронизации полной карточки объекта из CRM.',
    access: 'Admin Cookie (leam_admin_session)',
    rustHandler: 'controllers/catalog.rs::replace_apartment',
    params: [
      {
        name: 'apartmentId',
        in: 'path',
        type: 'string',
        required: true,
        defaultValue: 'apt-502',
        description: 'ID квартиры для полной замены.',
      },
    ],
    defaultBody: SAMPLE_APARTMENT_BODY,
    responseNotes: [
      { field: 'replaced', type: 'boolean', desc: '`true` при замене (HTTP 200).' },
      { field: 'apartment', type: 'ApartmentCatalogDto', desc: 'Обновлённый объект квартиры.' },
    ],
  },
  {
    id: 'apt-patch',
    group: 'crud',
    method: 'PATCH',
    path: '/api/v1/apartments/{apartmentId}',
    title: 'Частично обновить квартиру',
    summary:
      'Точечно меняет статус (`available | reserved | occupied`), цену, депозит, название или лимит гостей без отправки всей карточки.',
    access: 'Admin Cookie (leam_admin_session)',
    rustHandler: 'controllers/catalog.rs::patch_apartment',
    params: [
      {
        name: 'apartmentId',
        in: 'path',
        type: 'string',
        required: true,
        defaultValue: 'apt-301',
        description: 'ID квартиры для частичного обновления.',
      },
    ],
    defaultBody: JSON.stringify(
      {
        status: 'reserved',
        priceMonthlyUsd: 690,
        priceNightlyUsd: 48,
      },
      null,
      2,
    ),
    responseNotes: [
      { field: 'updated', type: 'boolean', desc: '`true` при успешном изменении.' },
      { field: 'apartment', type: 'ApartmentCatalogDto', desc: 'Результирующий объект квартиры.' },
    ],
  },
  {
    id: 'apt-delete',
    group: 'crud',
    method: 'DELETE',
    path: '/api/v1/apartments/{apartmentId}',
    title: 'Удалить квартиру',
    summary:
      'Удаляет квартиру из оперативного каталога Rust-сервера по идентификатору `apartmentId`.',
    access: 'Admin Cookie (leam_admin_session)',
    rustHandler: 'controllers/catalog.rs::delete_apartment',
    params: [
      {
        name: 'apartmentId',
        in: 'path',
        type: 'string',
        required: true,
        defaultValue: 'apt-502',
        description: 'ID квартиры для удаления.',
      },
    ],
    responseNotes: [
      { field: 'deleted', type: 'boolean', desc: '`true` при удалении (HTTP 200).' },
      { field: 'id', type: 'string', desc: 'Идентификатор удалённой квартиры.' },
    ],
  },
  {
    id: 'auth-providers',
    group: 'auth',
    method: 'GET',
    path: '/api/auth/providers',
    title: 'Справочник провайдеров входа',
    summary:
      'Возвращает список способов регистрации и входа (`email`, `google`, `apple`, `telegram`, `phone`, `yandex`, `vk`), синхронизированный со схемой Firestore `authProviders`, плюс legacy-флаги ключей и callback URI.',
    access: 'Публичный',
    rustHandler: 'controllers/auth.rs::providers',
    params: [],
    responseNotes: [
      { field: 'providers[]', type: 'AuthProvider[]', desc: 'Поля `id`, `name`, `isEnabled`, `sortOrder`, `configured`, `authFlow`.' },
      { field: 'yandex / vk / telegram', type: 'boolean', desc: 'Готовность серверных OAuth/Bot ключей.' },
      { field: 'callbacks', type: 'object', desc: 'Зарегистрированные redirect URI.' },
    ],
  },
  {
    id: 'auth-login',
    group: 'auth',
    method: 'POST',
    path: '/api/auth/login',
    title: 'Унифицированный вход',
    summary:
      'Обменивает клиентский токен подтверждения выбранного провайдера (`email`, `google`, `apple`, `telegram`, `phone`, `yandex`, `vk`) на защищённую HttpOnly-сессию. Сырые пароли и токены никогда не сохраняются в Firestore.',
    access: 'Origin check (CSRF)',
    rustHandler: 'controllers/auth.rs::login',
    params: [],
    defaultBody: JSON.stringify(
      {
        providerId: 'google',
        token: 'demo_firebase_id_token_123456',
        providerUid: 'google_uid_001',
        displayName: 'Alex Petrov',
        email: 'alex@example.com',
      },
      null,
      2,
    ),
    responseNotes: [
      { field: 'authenticated', type: 'boolean', desc: '`true` при выдаче HttpOnly cookie `oauth_session`.' },
      { field: 'providerId', type: 'string', desc: 'Подтверждённый способ входа.' },
      { field: 'linkedProvider', type: 'LinkedProviderMeta', desc: 'Метаданные для подколлекции `users/{uid}/linkedProviders/{providerId}`.' },
    ],
  },
  {
    id: 'auth-logout',
    group: 'auth',
    method: 'POST',
    path: '/api/auth/logout',
    title: 'Выход из аккаунта',
    summary: 'Удаляет активную пользовательскую сессию и очищает cookie `oauth_session`.',
    access: 'Origin check (CSRF)',
    rustHandler: 'controllers/auth.rs::logout',
    params: [],
    defaultBody: '{}',
    responseNotes: [{ field: 'ok', type: 'boolean', desc: '`true` после сброса сессии.' }],
  },
  {
    id: 'schema',
    group: 'schema',
    method: 'GET',
    path: '/api/schema',
    title: 'Схема БД (16 сущностей)',
    summary: 'Метаданные всех коллекций Firestore (включая `authProviders` и `linkedProviders`), их уровней доступа и ссылки на WebSocket и OpenAPI.',
    access: 'Публичный',
    rustHandler: 'controllers/health.rs::schema',
    params: [],
    responseNotes: [
      { field: 'ownershipChain', type: 'string[]', desc: 'Цепочка владения.' },
      { field: 'collections[]', type: 'SchemaCollectionInfo[]', desc: 'Пути, правила доступа и назначение всех коллекций.' },
      { field: 'openApiSpec', type: 'string', desc: 'Ссылка на OpenAPI 3.1.0 JSON.' },
    ],
  },
  {
    id: 'openapi',
    group: 'schema',
    method: 'GET',
    path: '/api/openapi.json',
    title: 'Спецификация OpenAPI 3.1',
    summary: 'Живой JSON-документ OpenAPI 3.1.0 со всеми HTTP-методами для импорта в Postman, Insomnia, Scalar или генерации SDK.',
    access: 'Публичный',
    rustHandler: 'controllers/health.rs::openapi_json',
    params: [],
    responseNotes: [
      { field: 'openapi', type: 'string', desc: 'Версия стандарта (`3.1.0`).' },
      { field: 'paths', type: 'object', desc: 'Описания всех GET/POST/PUT/PATCH/DELETE ручек.' },
    ],
  },
  {
    id: 'health',
    group: 'schema',
    method: 'GET',
    path: '/api/health',
    title: 'Проверка бэкенда Rust',
    summary: 'Возвращает статус рантайма `rust-axum`, архитектуру и подключённую базу Firestore.',
    access: 'Публичный',
    rustHandler: 'controllers/health.rs::health',
    params: [],
    responseNotes: [
      { field: 'runtime', type: 'string', desc: 'Всегда `rust-axum`.' },
      { field: 'architecture', type: 'string', desc: '`laravel-modular`.' },
    ],
  },
  {
    id: 'ws-world',
    group: 'realtime',
    method: 'WS',
    path: '/api/ws/world',
    title: 'WebSocket 3D-мира',
    summary:
      'Полнодуплексный канал (Axum + Tokio broadcast) для синхронизации координат игроков в 3D-улице и турах с серверным clamping от читов и NaN.',
    access: 'WebSocket upgrade',
    rustHandler: 'controllers/world.rs::ws_upgrade',
    params: [],
    responseNotes: [
      { field: 'snapshot', type: 'server → client', desc: 'Начальный список активных игроков при подключении.' },
      { field: 'join / move / ping', type: 'client → server', desc: 'Интенты игрока (throttled ~15 Гц на фронтенде).' },
      { field: 'player_moved / player_left', type: 'server → client', desc: 'Широковещательное обновление мира.' },
    ],
  },
  {
    id: 'world-players',
    group: 'realtime',
    method: 'GET',
    path: '/api/world/players',
    title: 'Снимок игроков онлайн',
    summary: 'HTTP-снимок текущего состояния `world_players` из памяти Rust-сервера.',
    access: 'Публичный',
    rustHandler: 'controllers/world.rs::list_players',
    params: [],
    responseNotes: [{ field: 'data[]', type: 'WorldPlayerState[]', desc: 'Координаты x/y/z/yaw и активная сцена.' }],
  },
  {
    id: 'admin-status',
    group: 'admin',
    method: 'GET',
    path: '/api/admin/status',
    title: 'Статус сессии админа',
    summary: 'Проверяет HttpOnly scrypt-сессию администратора и режим первичной настройки (`unclaimed | claimed | env`).',
    access: 'Cookie (leam_admin_session)',
    rustHandler: 'controllers/admin.rs::status',
    params: [],
    responseNotes: [
      { field: 'setupMode', type: 'string', desc: 'Источник учётных данных администратора.' },
      { field: 'authenticated', type: 'boolean', desc: 'Флаг активной сессии.' },
    ],
  },
  {
    id: 'admin-login',
    group: 'admin',
    method: 'POST',
    path: '/api/admin/login',
    title: 'Вход администратора',
    summary: 'Проверяет логин и пароль (`scrypt` / env) и выдаёт HttpOnly cookie `leam_admin_session` для вызова `POST`/`PUT`/`PATCH`/`DELETE`.',
    access: 'Origin check (CSRF)',
    rustHandler: 'controllers/admin.rs::login',
    params: [],
    defaultBody: JSON.stringify({ login: 'admin', password: 'your_password_here' }, null, 2),
    responseNotes: [
      { field: 'authenticated', type: 'boolean', desc: '`true` при верных данных.' },
      { field: 'login', type: 'string', desc: 'Активный логин администратора.' },
    ],
  },
  {
    id: 'admin-logout',
    group: 'admin',
    method: 'POST',
    path: '/api/admin/logout',
    title: 'Выход администратора',
    summary: 'Аннулирует cookie `leam_admin_session` и удаляет сессию на сервере.',
    access: 'Origin check (CSRF)',
    rustHandler: 'controllers/admin.rs::logout',
    params: [],
    defaultBody: '{}',
    responseNotes: [{ field: 'ok', type: 'boolean', desc: '`true` после сброса админ-сессии.' }],
  },
];

const GROUP_LABELS: Record<ProtocolEndpoint['group'], string> = {
  public: 'Публичный каталог (GET)',
  crud: 'CRUD квартир (POST/PUT/PATCH/DELETE)',
  auth: 'Авторизация и провайдеры',
  schema: 'Схема БД и OpenAPI',
  realtime: 'Realtime 3D (WS)',
  admin: 'Админка и CRM',
};

const METHOD_BADGE: Record<HttpMethod, string> = {
  GET: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  POST: 'text-sky-700 bg-sky-50 border-sky-200',
  PUT: 'text-amber-700 bg-amber-50 border-amber-200',
  PATCH: 'text-violet-700 bg-violet-50 border-violet-200',
  DELETE: 'text-rose-700 bg-rose-50 border-rose-200',
  WS: 'text-indigo-700 bg-indigo-50 border-indigo-200',
};

const METHOD_TEXT_SIDEBAR: Record<HttpMethod, string> = {
  GET: 'text-emerald-700',
  POST: 'text-sky-700',
  PUT: 'text-amber-700',
  PATCH: 'text-violet-700',
  DELETE: 'text-rose-700',
  WS: 'text-indigo-600',
};

interface ProtocolDocsPageProps {
  onBackHome: () => void;
}

type CodeLang = 'curl' | 'ts' | 'rust';

export function ProtocolDocsPage({ onBackHome }: ProtocolDocsPageProps) {
  const { lang } = useI18n();
  const [activeId, setActiveId] = useState<string>('building-apartments');
  const [paramValues, setParamValues] = useState<Record<string, Record<string, string>>>({});
  const [bodyDrafts, setBodyDrafts] = useState<Record<string, string>>({});
  const [customHeaders, setCustomHeaders] = useState<Record<string, string>>({});
  const [codeLang, setCodeLang] = useState<CodeLang>('curl');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [liveState, setLiveState] = useState<{
    loading: boolean;
    status: number | null;
    ms: number | null;
    body: string;
    error: string | null;
  }>({
    loading: false,
    status: null,
    ms: null,
    body: '',
    error: null,
  });

  const activeEndpoint = useMemo(
    () => ENDPOINTS.find((e) => e.id === activeId) ?? ENDPOINTS[0],
    [activeId],
  );

  const hasBody = activeEndpoint.method === 'POST' || activeEndpoint.method === 'PUT' || activeEndpoint.method === 'PATCH';
  const currentBody = bodyDrafts[activeEndpoint.id] ?? activeEndpoint.defaultBody ?? '{}';
  const currentHeadersText = customHeaders[activeEndpoint.id] ?? activeEndpoint.defaultHeaders ?? '';

  const currentValues = useMemo(() => {
    const saved = paramValues[activeEndpoint.id] ?? {};
    const merged: Record<string, string> = {};
    for (const p of activeEndpoint.params) {
      merged[p.name] = saved[p.name] !== undefined ? saved[p.name] : p.defaultValue;
    }
    return merged;
  }, [activeEndpoint, paramValues]);

  const resolvedPath = useMemo(() => {
    let p = activeEndpoint.path;
    const qs = new URLSearchParams();
    for (const param of activeEndpoint.params) {
      const val = (currentValues[param.name] ?? '').trim();
      if (param.in === 'path') {
        p = p.replace(`{${param.name}}`, encodeURIComponent(val || param.defaultValue));
      } else if (val) {
        qs.set(param.name, val);
      }
    }
    const q = qs.toString();
    return q ? `${p}?${q}` : p;
  }, [activeEndpoint, currentValues]);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
  const fullUrl =
    activeEndpoint.method === 'WS'
      ? `${origin.replace(/^http/, 'ws')}${resolvedPath}`
      : `${origin}${resolvedPath}`;

  const parsedHeaders = useMemo(() => {
    const result: Record<string, string> = { Accept: 'application/json' };
    if (hasBody) {
      result['Content-Type'] = 'application/json';
    }
    for (const line of currentHeadersText.split('\n')) {
      const idx = line.indexOf(':');
      if (idx > 0) {
        const k = line.slice(0, idx).trim();
        const v = line.slice(idx + 1).trim();
        if (k && v) result[k] = v;
      }
    }
    return result;
  }, [currentHeadersText, hasBody]);

  const codeSnippet = useMemo(() => {
    if (activeEndpoint.method === 'WS') {
      if (codeLang === 'curl') {
        return `wscat -c "${fullUrl}"\n# После подключения отправьте:\n{"type":"join","uid":"guest_01","display_name":"Alex","scene":"le_am_street"}`;
      }
      if (codeLang === 'ts') {
        return `import { WorldRealtimeClient } from '@/src/shared/api/worldSocket';\n\nconst ws = new WorldRealtimeClient();\nws.connect();\nws.join({ uid: 'guest_01', displayName: 'Alex', scene: 'le_am_street' });`;
      }
      return `// ${activeEndpoint.rustHandler}\nlet (world_tx, _) = broadcast::channel::<String>(256);\n// Axum route: .route("/api/ws/world", get(world::ws_upgrade))`;
    }

    if (codeLang === 'curl') {
      const headerFlags = Object.entries(parsedHeaders)
        .map(([k, v]) => `  -H "${k}: ${v}"`)
        .join(' \\\n');
      const bodyFlag = hasBody ? ` \\\n  -d '${currentBody.replace(/\n\s*/g, ' ')}'` : '';
      return `curl -sS -X ${activeEndpoint.method} "${fullUrl}" \\\n${headerFlags}${bodyFlag} | jq`;
    }

    if (codeLang === 'ts') {
      if (activeEndpoint.id === 'building-apartments') {
        const bId = currentValues.buildingId || 'le-am-198';
        return `import { fetchBuildingApartments } from '@/src/shared/api/client';\n\nconst res = await fetchBuildingApartments('${bId}', {\n  category: ${currentValues.category ? `'${currentValues.category}'` : 'undefined'},\n  status: ${currentValues.status ? `'${currentValues.status}'` : 'undefined'},\n  stayType: ${currentValues.stayType ? `'${currentValues.stayType}'` : 'undefined'},\n});\nconsole.log(res.owner, res.building, res.apartments);`;
      }
      const opts = hasBody
        ? `,\n  body: JSON.stringify(${currentBody}),`
        : '';
      return `const res = await fetch('${resolvedPath}', {\n  method: '${activeEndpoint.method}',\n  credentials: 'include',\n  headers: ${JSON.stringify(parsedHeaders, null, 2)}${opts}\n});\nconst data = await res.json();`;
    }

    const axumFn = activeEndpoint.method.toLowerCase();
    return `// backend-rust/src/${activeEndpoint.rustHandler}\n.route("${activeEndpoint.path}", ${axumFn}(/* handler */))\n\n// client example with reqwest\nlet client = reqwest::Client::new();\nlet body = client.${axumFn}("${fullUrl}")\n    .send().await?.text().await?;`;
  }, [activeEndpoint, codeLang, fullUrl, resolvedPath, currentValues, parsedHeaders, hasBody, currentBody]);

  const setParam = (name: string, val: string) => {
    setParamValues((prev) => ({
      ...prev,
      [activeEndpoint.id]: {
        ...(prev[activeEndpoint.id] ?? {}),
        [name]: val,
      },
    }));
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const runLiveRequest = async () => {
    if (activeEndpoint.method === 'WS') return;
    setLiveState({ loading: true, status: null, ms: null, body: '', error: null });
    const started = performance.now();
    try {
      const init: RequestInit = {
        method: activeEndpoint.method,
        credentials: 'include',
        headers: parsedHeaders,
      };
      if (hasBody) {
        init.body = currentBody;
      }
      const res = await fetch(resolvedPath, init);
      const ms = Math.round(performance.now() - started);
      const raw = await res.text();
      let formatted = raw;
      try {
        formatted = JSON.stringify(JSON.parse(raw), null, 2);
      } catch {
        // leave raw text
      }
      setLiveState({
        loading: false,
        status: res.status,
        ms,
        body: formatted,
        error: null,
      });
    } catch (err) {
      setLiveState({
        loading: false,
        status: null,
        ms: null,
        body: '',
        error: err instanceof Error ? err.message : 'Request failed',
      });
    }
  };

  const grouped = useMemo(() => {
    const order: ProtocolEndpoint['group'][] = ['public', 'crud', 'auth', 'schema', 'realtime', 'admin'];
    return order.map((g) => ({
      group: g,
      label: GROUP_LABELS[g],
      items: ENDPOINTS.filter((e) => e.group === g),
    }));
  }, []);

  return (
    <main className="flex-1 min-h-0 overflow-y-auto bg-[#F8FAFC] text-[#111827]">
      {/* Protocol Hero Strip */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 py-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-2 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Back to Portal' : lang === 'vi' ? 'Quay lại trang chủ' : 'На главную'}</span>
              </button>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                API Protocol · Lê Am Residence
              </h1>
              <p className="mt-1 text-sm text-slate-600 max-w-2xl">
                {lang === 'en'
                  ? 'Interactive REST (GET, POST, PUT, PATCH, DELETE) & WebSocket specification powered by modular Rust.'
                  : 'Интерактивная документация всех HTTP-методов (GET, POST, PUT, PATCH, DELETE) и WebSocket поверх модульного Rust-бэкенда.'}
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <a
                href="/api/openapi.json"
                target="_blank"
                rel="noreferrer"
                className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <span>OpenAPI 3.1 JSON</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => handleCopy('base', origin)}
                className="h-9 px-3.5 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                {copiedKey === 'base' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'base' ? 'Base URL скопирован' : 'Копировать Base URL'}</span>
              </button>
            </div>
          </div>

          {/* Ownership Model Hierarchy Strip */}
          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs text-slate-700">
            <span className="font-semibold text-slate-500 mr-1">Цепочка владения:</span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
              <Building2 className="w-3.5 h-3.5 text-[#0E6F3F]" />
              Company (юрлицо)
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
              <UserCheck className="w-3.5 h-3.5 text-[#0E6F3F]" />
              Owner (владелец)
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
              <ShieldCheck className="w-3.5 h-3.5 text-[#0E6F3F]" />
              Building (дом)
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
              <KeyRound className="w-3.5 h-3.5 text-[#0E6F3F]" />
              Apartment (квартира)
            </span>
          </div>
        </div>
      </div>

      {/* 3-Column Scalar / Postman Interactive Docs Workspace */}
      <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)_440px] min-h-[calc(100vh-220px)]">
        {/* Left Navigation Sidebar */}
        <aside className="bg-white border-r border-slate-200 p-4 space-y-5">
          {grouped.map(({ group, label, items }) => (
            <div key={group}>
              <div className="px-2 mb-1.5 text-[11px] font-semibold text-slate-400 tracking-wide">
                {label}
              </div>
              <div className="space-y-0.5">
                {items.map((ep) => {
                  const active = ep.id === activeEndpoint.id;
                  return (
                    <button
                      key={ep.id}
                      type="button"
                      onClick={() => {
                        setActiveId(ep.id);
                        setLiveState({ loading: false, status: null, ms: null, body: '', error: null });
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center gap-2 transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white font-semibold'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span
                        className={`font-mono text-[10px] font-bold w-12 shrink-0 ${
                          active ? 'text-emerald-300' : METHOD_TEXT_SIDEBAR[ep.method]
                        }`}
                      >
                        {ep.method}
                      </span>
                      <span className="truncate">{ep.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </aside>

        {/* Center Specification, Parameters, Headers & Body Editor */}
        <section className="p-6 sm:p-8 bg-white lg:border-r border-slate-200 space-y-7">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className={`font-mono font-bold px-2 py-0.5 rounded border ${METHOD_BADGE[activeEndpoint.method]}`}>
                {activeEndpoint.method}
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-slate-600">{activeEndpoint.access}</span>
            </div>
            <h2 className="mt-2.5 text-2xl font-bold text-slate-900">{activeEndpoint.title}</h2>
            <div className="mt-2 font-mono text-xs sm:text-[13px] text-slate-800 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 break-all">
              {resolvedPath}
            </div>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">{activeEndpoint.summary}</p>
            <div className="mt-2 text-[11px] font-mono text-slate-400">
              Rust handler: backend-rust/src/{activeEndpoint.rustHandler}
            </div>
          </div>

          {activeEndpoint.params.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-3">Параметры запроса</h3>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                {activeEndpoint.params.map((p) => (
                  <div key={p.name} className="p-3.5 bg-white flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="sm:w-44 shrink-0">
                      <div className="flex items-center gap-1.5">
                        <code className="font-mono text-xs font-bold text-slate-900">{p.name}</code>
                        {p.required && <span className="text-[10px] font-semibold text-rose-600">обяз.</span>}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {p.in} · {p.type}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      {p.options ? (
                        <select
                          value={currentValues[p.name] ?? ''}
                          onChange={(e) => setParam(p.name, e.target.value)}
                          className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0E6F3F]/30"
                        >
                          {p.options.map((opt) => (
                            <option key={opt || '__all'} value={opt}>
                              {opt || '(все)'}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={currentValues[p.name] ?? ''}
                          onChange={(e) => setParam(p.name, e.target.value)}
                          placeholder={p.defaultValue || 'не задано'}
                          className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0E6F3F]/30"
                        />
                      )}
                      <p className="text-[11px] text-slate-500">{p.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {hasBody && (
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-2">Тело запроса (JSON Body)</h3>
              <textarea
                value={currentBody}
                onChange={(e) =>
                  setBodyDrafts((prev) => ({
                    ...prev,
                    [activeEndpoint.id]: e.target.value,
                  }))
                }
                rows={10}
                spellCheck={false}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0E6F3F]/30"
              />
            </div>
          )}

          {activeEndpoint.method !== 'WS' && (
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-2">Дополнительные заголовки (опционально)</h3>
              <textarea
                value={currentHeadersText}
                onChange={(e) =>
                  setCustomHeaders((prev) => ({
                    ...prev,
                    [activeEndpoint.id]: e.target.value,
                  }))
                }
                rows={2}
                placeholder={'Authorization: Bearer <token>\nX-Request-Id: demo-1'}
                spellCheck={false}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0E6F3F]/30"
              />
            </div>
          )}

          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3">Структура ответа</h3>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2.5 px-3.5 font-semibold">Поле</th>
                    <th className="py-2.5 px-3.5 font-semibold">Тип</th>
                    <th className="py-2.5 px-3.5 font-semibold">Описание</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeEndpoint.responseNotes.map((row) => (
                    <tr key={row.field} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3.5 font-mono font-semibold text-slate-900 whitespace-nowrap">
                        {row.field}
                      </td>
                      <td className="py-2.5 px-3.5 font-mono text-slate-500 whitespace-nowrap">
                        {row.type}
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-600">{row.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Right Dark Interactive Console (Postman / Scalar Try-It Panel) */}
        <section className="bg-[#0F172A] text-slate-100 p-5 sm:p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-800 border border-slate-700">
              {(['curl', 'ts', 'rust'] as CodeLang[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCodeLang(c)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold uppercase transition-colors cursor-pointer ${
                    codeLang === c ? 'bg-white text-slate-900' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => handleCopy('code', codeSnippet)}
              className="text-[11px] font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              {copiedKey === 'code' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey === 'code' ? 'Скопировано' : 'Копировать'}</span>
            </button>
          </div>

          <pre className="font-mono text-[11.5px] leading-relaxed bg-slate-950 border border-slate-800 rounded-xl p-4 overflow-x-auto text-emerald-200 whitespace-pre-wrap break-all">
            {codeSnippet}
          </pre>

          {activeEndpoint.method !== 'WS' ? (
            <button
              type="button"
              disabled={liveState.loading}
              onClick={() => void runLiveRequest()}
              className="w-full h-10 rounded-lg bg-[#0E6F3F] hover:bg-[#0B5A33] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>
                {liveState.loading
                  ? 'Выполняем запрос...'
                  : `Выполнить ${activeEndpoint.method}`}
              </span>
            </button>
          ) : (
            <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/40 p-3.5 text-xs text-indigo-100 flex items-start gap-2.5">
              <Radio className="w-4 h-4 mt-0.5 shrink-0 text-indigo-300" />
              <span>
                WebSocket доступен на <code className="font-mono">{fullUrl}</code> и обслуживается напрямую через Axum + Tokio broadcast.
              </span>
            </div>
          )}

          {/* Live Response Output */}
          <div className="flex-1 min-h-[240px] flex flex-col">
            <div className="flex items-center justify-between text-[11px] mb-2">
              <span className="font-semibold text-slate-300">Ответ сервера</span>
              {liveState.status !== null && (
                <span
                  className={`font-mono tabular-nums ${
                    liveState.status >= 400 ? 'text-rose-300' : 'text-emerald-300'
                  }`}
                >
                  HTTP {liveState.status} · {liveState.ms} ms
                </span>
              )}
            </div>
            <div className="flex-1 rounded-xl bg-slate-950 border border-slate-800 p-3.5 overflow-auto max-h-[520px]">
              {liveState.error ? (
                <div className="font-mono text-xs text-rose-400">{liveState.error}</div>
              ) : liveState.body ? (
                <pre className="font-mono text-[11px] leading-relaxed text-slate-200 whitespace-pre">
                  {liveState.body}
                </pre>
              ) : (
                <div className="text-xs text-slate-500 leading-relaxed">
                  Нажмите «Выполнить {activeEndpoint.method}», чтобы получить реальный ответ от Rust-бэкенда (`{resolvedPath}`).
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
