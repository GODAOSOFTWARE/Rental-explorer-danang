export type BaseUserRole = 'user' | 'admin';

export type EmployeeRole = 'owner' | 'representative' | 'support';

export type EmployeeScope = 'all' | 'buildings' | 'apartments' | 'tickets';

export type SystemRole = 'admin' | 'owner' | 'representative' | 'support' | 'resident';

export type ManagedTableId =
  | 'users'
  | 'companies'
  | 'companyEmployees'
  | 'buildings'
  | 'apartments'
  | 'residents'
  | 'bookings'
  | 'payments'
  | 'tickets'
  | 'worldBiomes'
  | 'worldZones'
  | 'rbacPolicies';

export type TablePermissionAction = 'read' | 'create' | 'update' | 'delete' | 'export';

export type TableActionSet = Record<TablePermissionAction, boolean>;

export type RbacRoleMatrix = Record<ManagedTableId, TableActionSet>;

export type RbacPolicyMatrix = Record<SystemRole, RbacRoleMatrix>;

export interface ManagedTableMeta {
  id: ManagedTableId;
  labelRu: string;
  labelEn: string;
  category: 'platform' | 'crm' | 'engine' | 'security';
  storage: string;
  description: string;
  firestoreCollection?: string;
  primaryKey: string;
  columns: string[];
}

export interface AdminAuditEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: 'create' | 'update' | 'delete' | 'rbac' | 'export' | 'role';
  table: ManagedTableId | 'system';
  targetId: string;
  summary: string;
}

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  authProvider: 'email' | 'google' | 'yandex' | 'vk' | 'telegram' | 'facebook' | 'instagram' | 'threads';
  baseRole: BaseUserRole;
  createdAt: string;
}

export interface CompanyRecord {
  id: string;
  name: string;
  legalName: string;
  taxCode: string;
  ownerUserId: string;
  city: string;
  email: string;
  phone: string;
  status: 'active' | 'pending' | 'suspended';
  createdAt: string;
}

export interface CompanyEmployeeRecord {
  id: string;
  companyId: string;
  userId: string;
  userName: string;
  userEmail: string;
  role: EmployeeRole;
  scope: EmployeeScope;
  buildingIds: string[];
  status: 'active' | 'invited';
  addedAt: string;
}

export interface BuildingEntity {
  id: string;
  companyId: string;
  name: string;
  address: string;
  district: string;
  city: string;
  floorsCount: number;
  unitsCount: number;
  yearBuilt: number;
  status: 'active' | 'draft' | 'maintenance';
}

export interface ResidentEntity {
  id: string;
  userId: string;
  companyId: string;
  buildingId: string;
  apartmentId: string;
  apartmentCode: string;
  fullName: string;
  email: string;
  phone: string;
  leaseStart: string;
  leaseEnd: string;
  monthlyRentVnd: number;
  monthlyRentUsd: number;
  paymentStatus: 'paid' | 'due_soon' | 'overdue';
  depositStatus: 'paid' | 'pending';
  status: 'active' | 'pending' | 'moved_out';
}

export interface CrmAssignment {
  ticketId: string;
  companyId: string;
  buildingId: string;
  assigneeEmployeeId?: string;
}

export const SYSTEM_ROLE_META: Record<
  SystemRole,
  { labelRu: string; labelEn: string; descriptionRu: string; accent: string }
> = {
  admin: {
    labelRu: 'Администратор платформы',
    labelEn: 'Platform Admin',
    descriptionRu: 'Полный доступ ко всем таблицам БД, движку карты, аудиту и матрице прав.',
    accent: 'text-amber-300 border-amber-400/50 bg-amber-400/10',
  },
  owner: {
    labelRu: 'Владелец компании (CRM)',
    labelEn: 'Company Owner',
    descriptionRu: 'Управление домами, фондом квартир, жильцами, сотрудниками, финансами и заявками.',
    accent: 'text-emerald-300 border-emerald-400/50 bg-emerald-400/10',
  },
  representative: {
    labelRu: 'Представитель / Менеджер',
    labelEn: 'Manager',
    descriptionRu: 'Операционное управление домами, заселением жильцов, ценами и оплатами.',
    accent: 'text-sky-300 border-sky-400/50 bg-sky-400/10',
  },
  support: {
    labelRu: 'Техподдержка',
    labelEn: 'Tech Support',
    descriptionRu: 'Обработка обращений, сервисных заявок и коммуникация с жильцами.',
    accent: 'text-cyan-300 border-cyan-400/50 bg-cyan-400/10',
  },
  resident: {
    labelRu: 'Жилец / Гость',
    labelEn: 'Resident / Guest',
    descriptionRu: 'Просмотр каталога, свои бронирования, личный профиль, 3D-аватар и обращения.',
    accent: 'text-slate-300 border-slate-600 bg-slate-800/70',
  },
};

export const TABLE_ACTION_LABELS: Record<TablePermissionAction, { short: string; ru: string }> = {
  read: { short: 'READ', ru: 'Чтение' },
  create: { short: 'CREATE', ru: 'Создание' },
  update: { short: 'UPDATE', ru: 'Правка' },
  delete: { short: 'DELETE', ru: 'Удаление' },
  export: { short: 'EXPORT', ru: 'Экспорт' },
};

export const MANAGED_TABLES_CATALOG: ManagedTableMeta[] = [
  {
    id: 'users',
    labelRu: 'Пользователи',
    labelEn: 'Users',
    category: 'platform',
    storage: 'Firestore /users + Store',
    firestoreCollection: 'users',
    primaryKey: 'id',
    description: 'Учётные записи пользователей платформы, провайдеры входа и глобальная роль.',
    columns: ['id', 'name', 'email', 'authProvider', 'baseRole', 'createdAt'],
  },
  {
    id: 'companies',
    labelRu: 'Компании (Юрлица)',
    labelEn: 'Companies',
    category: 'platform',
    storage: 'Firestore /companies + Store',
    firestoreCollection: 'companies',
    primaryKey: 'id',
    description: 'Управляющие компании и собственники недвижимости в Дананге.',
    columns: ['id', 'name', 'legalName', 'taxCode', 'city', 'status'],
  },
  {
    id: 'companyEmployees',
    labelRu: 'Сотрудники и роли',
    labelEn: 'Company Employees',
    category: 'platform',
    storage: 'Firestore /companyEmployees',
    firestoreCollection: 'companyEmployees',
    primaryKey: 'id',
    description: 'Привязка пользователей к компаниям с ролью и областью доступа (scope).',
    columns: ['id', 'userName', 'userEmail', 'companyId', 'role', 'scope'],
  },
  {
    id: 'buildings',
    labelRu: 'Дома и 3D-объекты',
    labelEn: 'Buildings',
    category: 'crm',
    storage: 'Firestore /buildings',
    firestoreCollection: 'buildings',
    primaryKey: 'id',
    description: 'Реестр жилых комплексов, этажности, координат и привязки к компаниям.',
    columns: ['id', 'name', 'address', 'district', 'floorsCount', 'unitsCount', 'status'],
  },
  {
    id: 'apartments',
    labelRu: 'Квартиры и тарифы',
    labelEn: 'Apartments',
    category: 'crm',
    storage: 'Firestore /apartments',
    firestoreCollection: 'apartments',
    primaryKey: 'id',
    description: 'Фонд юнитов с базовыми ставками в VND, площадью и статусом занятости.',
    columns: ['id', 'code', 'floor', 'areaSqm', 'priceMonthlyVnd', 'status'],
  },
  {
    id: 'residents',
    labelRu: 'Жильцы и аренда',
    labelEn: 'Residents',
    category: 'crm',
    storage: 'Firestore /residents',
    firestoreCollection: 'residents',
    primaryKey: 'id',
    description: 'Активные договоры проживания, даты аренды, депозиты и статусы оплат.',
    columns: ['id', 'fullName', 'apartmentCode', 'leaseStart', 'leaseEnd', 'paymentStatus'],
  },
  {
    id: 'bookings',
    labelRu: 'Бронирования 3D',
    labelEn: 'Bookings',
    category: 'crm',
    storage: 'Firestore /bookings',
    firestoreCollection: 'bookings',
    primaryKey: 'id',
    description: 'Онлайн-заявки на бронирование квартир с 3D-карты и каталога.',
    columns: ['id', 'guestName', 'apartmentCode', 'checkIn', 'checkOut', 'totalUsd', 'status'],
  },
  {
    id: 'payments',
    labelRu: 'Платежи и депозиты',
    labelEn: 'Payments',
    category: 'crm',
    storage: 'ResidenceStore Ledger',
    primaryKey: 'id',
    description: 'Журнал начислений аренды, коммунальных платежей и страховых депозитов.',
    columns: ['id', 'date', 'tenantName', 'apartmentCode', 'type', 'amountUsd', 'status'],
  },
  {
    id: 'tickets',
    labelRu: 'Обращения (CRM)',
    labelEn: 'Tickets',
    category: 'crm',
    storage: 'Firestore /tickets',
    firestoreCollection: 'tickets',
    primaryKey: 'id',
    description: 'Заявки на ремонт, жалобы и предложения жильцов с переводом на вьетнамский.',
    columns: ['id', 'title', 'apartmentCode', 'kind', 'priority', 'status'],
  },
  {
    id: 'worldBiomes',
    labelRu: 'Биомы карты (8)',
    labelEn: 'World Biomes',
    category: 'engine',
    storage: 'Rust API /api/v1/engine/biomes',
    primaryKey: 'key',
    description: 'Таблица биомов игрового движка: асфальт, плитка, бетон/аэропорт, парки, лес, песок, вода/море, крыши.',
    columns: ['key', 'titleRu', 'textureKind', 'enabledByDefault', 'minZoom', 'baseOpacity'],
  },
  {
    id: 'worldZones',
    labelRu: 'Зоны районов (7)',
    labelEn: 'World Zones',
    category: 'engine',
    storage: 'Rust API /api/v1/engine/zones',
    primaryKey: 'id',
    description: 'Таблица округов Дананга, цветов бейджей и параметров Altitude Fly-In LOD.',
    columns: ['id', 'name', 'badgeHex', 'center', 'zoom', 'priority'],
  },
  {
    id: 'rbacPolicies',
    labelRu: 'Права доступа (RBAC)',
    labelEn: 'RBAC Policies',
    category: 'security',
    storage: 'Firestore /rbacPolicies + Rules',
    firestoreCollection: 'rbacPolicies',
    primaryKey: 'role',
    description: 'Матрица ролевых разрешений по операциям CRUD и экспорту для каждой таблицы.',
    columns: ['role', 'table', 'read', 'create', 'update', 'delete', 'export'],
  },
];

const ALL_TRUE: TableActionSet = { read: true, create: true, update: true, delete: true, export: true };
const READ_ONLY: TableActionSet = { read: true, create: false, update: false, delete: false, export: false };
const NONE: TableActionSet = { read: false, create: false, update: false, delete: false, export: false };
const CRUD_NO_DEL: TableActionSet = { read: true, create: true, update: true, delete: false, export: true };
const READ_UPDATE: TableActionSet = { read: true, create: false, update: true, delete: false, export: false };

export function createDefaultRbacMatrix(): RbacPolicyMatrix {
  return {
    admin: {
      users: { ...ALL_TRUE },
      companies: { ...ALL_TRUE },
      companyEmployees: { ...ALL_TRUE },
      buildings: { ...ALL_TRUE },
      apartments: { ...ALL_TRUE },
      residents: { ...ALL_TRUE },
      bookings: { ...ALL_TRUE },
      payments: { ...ALL_TRUE },
      tickets: { ...ALL_TRUE },
      worldBiomes: { ...ALL_TRUE },
      worldZones: { ...ALL_TRUE },
      rbacPolicies: { ...ALL_TRUE },
    },
    owner: {
      users: { ...READ_ONLY },
      companies: { read: true, create: true, update: true, delete: false, export: true },
      companyEmployees: { ...ALL_TRUE },
      buildings: { ...ALL_TRUE },
      apartments: { ...ALL_TRUE },
      residents: { ...ALL_TRUE },
      bookings: { ...CRUD_NO_DEL },
      payments: { ...CRUD_NO_DEL },
      tickets: { ...ALL_TRUE },
      worldBiomes: { ...READ_ONLY },
      worldZones: { ...READ_ONLY },
      rbacPolicies: { ...READ_ONLY },
    },
    representative: {
      users: { ...READ_ONLY },
      companies: { ...READ_ONLY },
      companyEmployees: { ...READ_ONLY },
      buildings: { ...CRUD_NO_DEL },
      apartments: { ...CRUD_NO_DEL },
      residents: { ...CRUD_NO_DEL },
      bookings: { ...CRUD_NO_DEL },
      payments: { ...READ_UPDATE },
      tickets: { ...CRUD_NO_DEL },
      worldBiomes: { ...READ_ONLY },
      worldZones: { ...READ_ONLY },
      rbacPolicies: { ...NONE },
    },
    support: {
      users: { ...NONE },
      companies: { ...READ_ONLY },
      companyEmployees: { ...NONE },
      buildings: { ...READ_ONLY },
      apartments: { ...READ_ONLY },
      residents: { ...READ_ONLY },
      bookings: { ...READ_ONLY },
      payments: { ...NONE },
      tickets: { read: true, create: true, update: true, delete: false, export: false },
      worldBiomes: { ...READ_ONLY },
      worldZones: { ...READ_ONLY },
      rbacPolicies: { ...NONE },
    },
    resident: {
      users: { ...NONE },
      companies: { ...NONE },
      companyEmployees: { ...NONE },
      buildings: { ...READ_ONLY },
      apartments: { ...READ_ONLY },
      residents: { ...READ_ONLY },
      bookings: { read: true, create: true, update: false, delete: false, export: false },
      payments: { ...READ_ONLY },
      tickets: { read: true, create: true, update: false, delete: false, export: false },
      worldBiomes: { ...READ_ONLY },
      worldZones: { ...READ_ONLY },
      rbacPolicies: { ...NONE },
    },
  };
}

export const EMPLOYEE_ROLE_LABELS: Record<
  EmployeeRole,
  { ru: string; en: string; vi: string; badge: string }
> = {
  owner: {
    ru: 'Владелец',
    en: 'Owner',
    vi: 'Chủ sở hữu',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
  },
  representative: {
    ru: 'Представитель',
    en: 'Representative',
    vi: 'Đại diện quản lý',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/40',
  },
  support: {
    ru: 'Техническая поддержка',
    en: 'Tech Support',
    vi: 'Hỗ trợ kỹ thuật',
    badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40',
  },
};

export const EMPLOYEE_SCOPE_LABELS: Record<EmployeeScope, { ru: string; en: string; vi: string }> = {
  all: { ru: 'Вся компания', en: 'Entire company', vi: 'Toàn công ty' },
  buildings: { ru: 'Дома', en: 'Buildings', vi: 'Tòa nhà' },
  apartments: { ru: 'Квартиры и жильцы', en: 'Units & residents', vi: 'Căn hộ & cư dân' },
  tickets: { ru: 'Обращения (CRM)', en: 'CRM Tickets', vi: 'Yêu cầu hỗ trợ' },
};

export const ROLE_PERMISSIONS: Record<
  EmployeeRole,
  {
    canManageCompany: boolean;
    canManageEmployees: boolean;
    canManageBuildings: boolean;
    canManageUnits: boolean;
    canManageResidents: boolean;
    canManageTickets: boolean;
    canManagePayments: boolean;
  }
> = {
  owner: {
    canManageCompany: true,
    canManageEmployees: true,
    canManageBuildings: true,
    canManageUnits: true,
    canManageResidents: true,
    canManageTickets: true,
    canManagePayments: true,
  },
  representative: {
    canManageCompany: false,
    canManageEmployees: false,
    canManageBuildings: true,
    canManageUnits: true,
    canManageResidents: true,
    canManageTickets: true,
    canManagePayments: true,
  },
  support: {
    canManageCompany: false,
    canManageEmployees: false,
    canManageBuildings: false,
    canManageUnits: false,
    canManageResidents: false,
    canManageTickets: true,
    canManagePayments: false,
  },
};
