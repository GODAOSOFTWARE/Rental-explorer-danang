<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue';
import {
  Activity,
  Briefcase,
  CheckCircle2,
  Cpu,
  Database,
  Download,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Server,
  Shield,
  ShieldCheck,
  Table2,
  Trash2,
} from 'lucide-vue-next';
import type { WorldEngineConfigDto } from '@engine/types/world';
import { DANANG_DISTRICTS } from '@engine/world/danangDistricts';
import type { ApartmentStatus, RoomCategory } from '@frontend/entities/apartment';
import type { PaymentRecord, TicketKind, TicketStatus } from '@frontend/entities/operations';
import {
  MANAGED_TABLES_CATALOG,
  SYSTEM_ROLE_META,
  TABLE_ACTION_LABELS,
  createDefaultRbacMatrix,
  type AdminAuditEntry,
  type ManagedTableId,
  type RbacPolicyMatrix,
  type SystemRole,
  type TablePermissionAction,
} from '@frontend/entities/organization';
import { isFirebaseConfigured } from '@frontend/lib/firebase';
import { useAccountStore } from '@frontend/stores/useAccountStore';
import { useResidenceStore } from '@frontend/stores/useResidenceStore';
import { adminClasses } from '@frontend/modules/admin/adminClasses';

type AdminTabId = 'tables' | 'rbac' | 'system' | 'audit';

const emit = defineEmits<{
  (e: 'openResidentCabinet'): void;
  (e: 'openCrm'): void;
  (e: 'backHome'): void;
}>();

const { user, providerStatus } = useAccountStore();
const {
  building,
  apartments,
  tenants,
  bookings,
  checkIns,
  payments,
  tickets,
  setApartmentStatus,
  addApartment,
  addTenant,
  addPayment,
  createBooking,
  createTicket,
  updateTicketStatus,
  updatePaymentStatus,
} = useResidenceStore();

const TAB_ORDER: AdminTabId[] = ['tables', 'rbac', 'system', 'audit'];
const SYSTEM_ROLES: SystemRole[] = ['admin', 'owner', 'representative', 'support', 'resident'];
const PERM_ACTIONS: TablePermissionAction[] = ['read', 'create', 'update', 'delete', 'export'];

const RBAC_STORAGE_KEY = 'leam_rbac_matrix_v1';
const SYS_FLAGS_KEY = 'leam_admin_sys_flags_v1';

interface SystemFlags {
  maintenanceMode: boolean;
  openRegistration: boolean;
  autoBiomeSync: boolean;
  strictFirestoreRules: boolean;
}

function loadRbacMatrix(): RbacPolicyMatrix {
  const base = createDefaultRbacMatrix();
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(RBAC_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<RbacPolicyMatrix>;
    const merged = { ...base };
    for (const role of SYSTEM_ROLES) {
      if (parsed[role]) {
        merged[role] = { ...base[role], ...parsed[role] };
      }
    }
    return merged;
  } catch {
    return base;
  }
}

function loadSysFlags(): SystemFlags {
  const defaults: SystemFlags = {
    maintenanceMode: false,
    openRegistration: true,
    autoBiomeSync: true,
    strictFirestoreRules: true,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(SYS_FLAGS_KEY);
    if (!raw) return defaults;
    return { ...defaults, ...(JSON.parse(raw) as Partial<SystemFlags>) };
  } catch {
    return defaults;
  }
}

const activeTab = ref<AdminTabId>('tables');
const selectedTableId = ref<ManagedTableId>('buildings');
const tableSearch = ref('');
const selectedRow = ref<Record<string, unknown> | null>(null);
const selectedRbacRole = ref<SystemRole>('owner');
const rbacMatrix = ref<RbacPolicyMatrix>(loadRbacMatrix());
const sysFlags = ref<SystemFlags>(loadSysFlags());

const engineConfig = ref<WorldEngineConfigDto | null>(null);
const healthStatus = ref<string>('checking...');
const refreshingHealth = ref(false);
const cacheClearedNotice = ref(false);
const createToast = ref('');

// Extra live rows created inside Admin Console for tables that don't have a separate store yet
const extraBuildings = ref<Array<Record<string, unknown>>>([]);
const extraUsers = ref<Array<Record<string, unknown>>>([]);
const extraCompanies = ref<Array<Record<string, unknown>>>([]);
const extraEmployees = ref<Array<Record<string, unknown>>>([]);
const extraBiomes = ref<Array<Record<string, unknown>>>([]);
const extraZones = ref<Array<Record<string, unknown>>>([]);

// Left-column Create Forms (styled identically to the Green CRM "ДОБАВИТЬ ДОМ" panel)
const formBuilding = reactive({
  name: '',
  address: '',
  district: 'Hòa Xuân',
  floorsCount: 5,
  unitsCount: 12,
});

const formApartment = reactive({
  code: '',
  title: '',
  floor: 3,
  areaSqm: 54,
  priceMonthlyUsd: 720,
  category: '1br' as RoomCategory,
});

const formUser = reactive({
  name: '',
  email: '',
  authProvider: 'google',
  baseRole: 'user',
});

const formCompany = reactive({
  name: '',
  legalName: '',
  taxCode: '',
  city: 'Đà Nẵng',
});

const formEmployee = reactive({
  userName: '',
  userEmail: '',
  role: 'representative' as SystemRole,
  scope: 'apartments',
});

const formResident = reactive({
  fullName: '',
  apartmentCode: '201',
  leaseStart: new Date().toISOString().slice(0, 10),
  leaseEnd: new Date(Date.now() + 86_400_000 * 180).toISOString().slice(0, 10),
  paymentStatus: 'paid' as 'paid' | 'due_soon' | 'overdue',
});

const formBooking = reactive({
  guestName: '',
  apartmentCode: '201',
  checkIn: new Date(Date.now() + 86_400_000 * 3).toISOString().slice(0, 10),
  checkOut: new Date(Date.now() + 86_400_000 * 10).toISOString().slice(0, 10),
  totalUsd: 420,
});

const formPayment = reactive({
  tenantName: '',
  apartmentCode: '201',
  amountUsd: 680,
  type: 'rent' as PaymentRecord['type'],
  status: 'completed' as PaymentRecord['status'],
});

const formTicket = reactive({
  title: '',
  apartmentCode: '201',
  kind: 'maintenance' as TicketKind,
  priority: 'medium' as 'low' | 'medium' | 'high',
});

const formBiome = reactive({
  key: '',
  titleRu: '',
  textureKind: 'asphalt',
  minZoom: 11,
});

const formZone = reactive({
  id: '',
  name: '',
  badgeHex: '#F59E0B',
  center: '16.0124, 108.2215',
});

const formQuickRbac = reactive({
  role: 'owner' as SystemRole,
  table: 'apartments' as ManagedTableId,
  action: 'create' as TablePermissionAction,
});

function showCreateToast(msg: string): void {
  createToast.value = msg;
  setTimeout(() => {
    if (createToast.value === msg) createToast.value = '';
  }, 2600);
}

const auditLog = ref<AdminAuditEntry[]>([
  {
    id: 'aud-init-1',
    timestamp: new Date().toLocaleTimeString(),
    actor: user.value?.email || 'medvedev.vue@gmail.com',
    action: 'role',
    table: 'rbacPolicies',
    targetId: 'admin',
    summary: 'Открыта сессия Admin Command Console (полный доступ к 12 таблицам)',
  },
]);

function pushAudit(
  action: AdminAuditEntry['action'],
  table: AdminAuditEntry['table'],
  targetId: string,
  summary: string,
): void {
  auditLog.value = [
    {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleTimeString(),
      actor: user.value?.email || 'medvedev.vue@gmail.com',
      action,
      table,
      targetId,
      summary,
    },
    ...auditLog.value.slice(0, 49),
  ];
}

async function fetchSystemStatus(): Promise<void> {
  refreshingHealth.value = true;
  try {
    const [hRes, cfgRes] = await Promise.all([
      fetch('/api/health'),
      fetch('/api/v1/engine/config'),
    ]);
    if (hRes.ok) {
      const h = (await hRes.json()) as { status: string; engine?: string };
      healthStatus.value = `${h.status.toUpperCase()} (${h.engine || 'rust-loco-axum'})`;
    } else {
      healthStatus.value = 'ONLINE (preview bridge)';
    }
    if (cfgRes.ok) {
      engineConfig.value = (await cfgRes.json()) as WorldEngineConfigDto;
    }
  } catch {
    healthStatus.value = 'PREVIEW MODE (local store + bridge)';
  } finally {
    refreshingHealth.value = false;
  }
}

const DEFAULT_BIOMES_ROWS: Array<Record<string, unknown>> = [
  { key: 'roadsAsphalt', titleRu: 'Главные магистрали (Асфальт)', textureKind: 'asphalt', enabledByDefault: true, minZoom: 10.5, baseOpacity: 0.99 },
  { key: 'secondaryRoads', titleRu: 'Второстепенные улицы и переулки', textureKind: 'secondary', enabledByDefault: true, minZoom: 11.0, baseOpacity: 0.97 },
  { key: 'blocksSidewalk', titleRu: 'Кварталы и тротуарная плитка', textureKind: 'sidewalk', enabledByDefault: true, minZoom: 11.2, baseOpacity: 0.84 },
  { key: 'concreteIndustrial', titleRu: 'Бетон промзон и ВПП DAD', textureKind: 'concrete', enabledByDefault: true, minZoom: 11.0, baseOpacity: 0.95 },
  { key: 'parksGrass', titleRu: 'Парки и тропические газоны', textureKind: 'grass', enabledByDefault: true, minZoom: 10.8, baseOpacity: 0.95 },
  { key: 'forestCanopy', titleRu: 'Тропический лес Sơn Trà', textureKind: 'forest', enabledByDefault: true, minZoom: 10.4, baseOpacity: 0.96 },
  { key: 'mountainsTerrain', titleRu: 'Горы и изогипсы Дананга', textureKind: 'mountain', enabledByDefault: true, minZoom: 10.0, baseOpacity: 0.92 },
  { key: 'sandBeach', titleRu: 'Пляжи Mỹ Khê и Non Nước', textureKind: 'sand', enabledByDefault: true, minZoom: 10.2, baseOpacity: 0.96 },
  { key: 'waterRiver', titleRu: 'Река Хан и 3 км моря', textureKind: 'water', enabledByDefault: true, minZoom: 10.0, baseOpacity: 0.95 },
  { key: 'buildingsMaterial', titleRu: '3D-здания и кровли Vice City', textureKind: 'roof', enabledByDefault: true, minZoom: 12.2, baseOpacity: 0.94 },
  { key: 'streetPropsLighting', titleRu: 'Фонари и дорожные щиты', textureKind: 'lighting', enabledByDefault: true, minZoom: 11.6, baseOpacity: 0.95 },
  { key: 'cityPoiBiomes', titleRu: 'Городские POI и значки', textureKind: 'poi', enabledByDefault: true, minZoom: 10.8, baseOpacity: 1.0 },
];

const realTablesData = computed<Record<ManagedTableId, Array<Record<string, unknown>>>>(() => {
  const activeUserRow: Record<string, unknown> = {
    id: user.value?.uid || 'usr-admin-01',
    name: user.value?.displayName || 'Konstantin Medvedev',
    email: user.value?.email || 'medvedev.vue@gmail.com',
    authProvider: user.value?.authProvider || 'google',
    baseRole: user.value?.role || 'admin',
    createdAt: '2025-03-01',
  };

  const usersRows: Array<Record<string, unknown>> = [
    ...extraUsers.value,
    activeUserRow,
    { id: 'usr-owner', name: 'Нгуен Минь Ань', email: 'owner@leam178.vn', authProvider: 'email', baseRole: 'admin', createdAt: '2025-03-01' },
    { id: 'usr-rep', name: 'Дмитрий Волков', email: 'manager@leam178.vn', authProvider: 'yandex', baseRole: 'user', createdAt: '2025-08-14' },
    { id: 'usr-sup', name: 'Чан Тхи Лан', email: 'support@leam178.vn', authProvider: 'telegram', baseRole: 'user', createdAt: '2026-01-10' },
  ];

  const companiesRows: Array<Record<string, unknown>> = [
    ...extraCompanies.value,
    {
      id: 'cmp-leam',
      name: 'Lê Am Residence Management',
      legalName: 'CÔNG TY TNHH LÊ ẤM RESIDENCE ĐÀ NẴNG',
      taxCode: '0402198178',
      city: 'Đà Nẵng',
      status: 'active',
    },
  ];

  const employeesRows: Array<Record<string, unknown>> = [
    ...extraEmployees.value,
    { id: 'emp-1', userName: 'Нгуен Минь Ань', userEmail: 'owner@leam178.vn', companyId: 'cmp-leam', role: 'owner', scope: 'all' },
    { id: 'emp-2', userName: 'Дмитрий Волков', userEmail: 'manager@leam178.vn', companyId: 'cmp-leam', role: 'representative', scope: 'apartments' },
    { id: 'emp-3', userName: 'Чан Тхи Лан', userEmail: 'support@leam178.vn', companyId: 'cmp-leam', role: 'support', scope: 'tickets' },
  ];

  const buildingsRows: Array<Record<string, unknown>> = [
    ...extraBuildings.value,
    {
      id: building.id,
      name: building.name,
      address: building.address,
      district: building.district,
      floorsCount: building.floorsCount,
      unitsCount: apartments.value.length,
      status: 'active',
    },
  ];

  const apartmentsRows: Array<Record<string, unknown>> = apartments.value.map((a) => ({
    id: a.id,
    code: a.code,
    floor: a.floor,
    areaSqm: a.areaSqm,
    priceMonthlyVnd: `${Math.round(a.priceMonthlyUsd * 25400).toLocaleString('ru-RU')} ₫ ($${a.priceMonthlyUsd})`,
    status: a.status,
  }));

  const residentsRows: Array<Record<string, unknown>> = tenants.value.map((t) => ({
    id: t.id,
    fullName: t.fullName,
    apartmentCode: t.apartmentCode,
    leaseStart: t.leaseStart,
    leaseEnd: t.leaseEnd,
    paymentStatus: t.paymentStatus,
  }));

  const bookingsRows: Array<Record<string, unknown>> = [
    ...bookings.value.map((b) => ({
      id: b.id,
      guestName: b.guestName,
      apartmentCode: b.apartmentCode,
      checkIn: b.checkIn,
      checkOut: b.checkOut,
      totalUsd: `$${b.totalUsd}`,
      status: 'confirmed',
    })),
    ...checkIns.value.map((c) => ({
      id: c.id,
      guestName: c.fullName,
      apartmentCode: c.apartmentCode,
      checkIn: c.arrivalDate,
      checkOut: 'Online Check-in',
      totalUsd: `PIN ${c.pinCode}`,
      status: 'checked_in',
    })),
  ];

  const paymentsRows: Array<Record<string, unknown>> = payments.value.map((p) => ({
    id: p.id,
    date: p.date,
    tenantName: p.tenantName,
    apartmentCode: p.apartmentCode,
    type: p.type,
    amountUsd: `$${p.amountUsd}`,
    status: p.status,
  }));

  const ticketsRows: Array<Record<string, unknown>> = tickets.value.map((t) => ({
    id: t.id,
    title: t.title,
    apartmentCode: t.apartmentCode,
    kind: t.kind,
    priority: t.priority,
    status: t.status,
  }));

  const biomesRows: Array<Record<string, unknown>> = [
    ...extraBiomes.value,
    ...(engineConfig.value?.biomes?.length
      ? engineConfig.value.biomes.map((b) => ({
          key: b.key,
          titleRu: b.titleRu,
          textureKind: b.baseHex,
          enabledByDefault: true,
          minZoom: b.minZoom,
          baseOpacity: 0.95,
        }))
      : DEFAULT_BIOMES_ROWS),
  ];

  const zonesRows: Array<Record<string, unknown>> = [
    ...extraZones.value,
    ...DANANG_DISTRICTS.map((d, idx) => ({
      id: d.id,
      name: d.name.ru,
      badgeHex: d.accentHex,
      center: `${d.center[1].toFixed(4)}, ${d.center[0].toFixed(4)}`,
      zoom: d.zoom,
      priority: idx + 1,
    })),
  ];

  const rbacRows: Array<Record<string, unknown>> = [];
  for (const role of SYSTEM_ROLES) {
    for (const tbl of MANAGED_TABLES_CATALOG) {
      const p = rbacMatrix.value[role][tbl.id];
      rbacRows.push({
        role,
        table: tbl.id,
        read: p.read ? 'ALLOW' : 'DENY',
        create: p.create ? 'ALLOW' : 'DENY',
        update: p.update ? 'ALLOW' : 'DENY',
        delete: p.delete ? 'ALLOW' : 'DENY',
        export: p.export ? 'ALLOW' : 'DENY',
      });
    }
  }

  return {
    users: usersRows,
    companies: companiesRows,
    companyEmployees: employeesRows,
    buildings: buildingsRows,
    apartments: apartmentsRows,
    residents: residentsRows,
    bookings: bookingsRows,
    payments: paymentsRows,
    tickets: ticketsRows,
    worldBiomes: biomesRows,
    worldZones: zonesRows,
    rbacPolicies: rbacRows,
  };
});

const activeTableMeta = computed(
  () => MANAGED_TABLES_CATALOG.find((t) => t.id === selectedTableId.value) ?? MANAGED_TABLES_CATALOG[0],
);

const activeTableRows = computed(() => {
  const rows = realTablesData.value[selectedTableId.value] ?? [];
  const q = tableSearch.value.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter((row) =>
    Object.values(row).some((v) => String(v ?? '').toLowerCase().includes(q)),
  );
});

const totalRealRecords = computed(() =>
  Object.values(realTablesData.value).reduce((sum, list) => sum + list.length, 0),
);

function selectTable(id: ManagedTableId): void {
  selectedTableId.value = id;
  selectedRow.value = null;
  tableSearch.value = '';
}

// Left-Form Submit Handlers (mirrors CRM "ДОБАВИТЬ ДОМ" workflow for all 12 tables)
function handleCreateBuilding(): void {
  if (!formBuilding.name.trim()) return;
  const row: Record<string, unknown> = {
    id: `bld-${Date.now().toString(36).slice(-4)}`,
    name: formBuilding.name.trim(),
    address: formBuilding.address.trim() || 'Đà Nẵng, Vietnam',
    district: formBuilding.district,
    floorsCount: Math.max(1, Number(formBuilding.floorsCount) || 5),
    unitsCount: Math.max(1, Number(formBuilding.unitsCount) || 12),
    status: 'active',
  };
  extraBuildings.value = [row, ...extraBuildings.value];
  selectedRow.value = row;
  pushAudit('create', 'buildings', String(row.id), `Создан дом «${row.name}» (${row.district})`);
  formBuilding.name = '';
  formBuilding.address = '';
  showCreateToast(`Дом «${row.name}» добавлен`);
}

function handleCreateApartment(): void {
  if (!formApartment.code.trim() && !formApartment.title.trim()) return;
  const created = addApartment({
    code: formApartment.code,
    title: formApartment.title,
    floor: formApartment.floor,
    areaSqm: formApartment.areaSqm,
    priceMonthlyUsd: formApartment.priceMonthlyUsd,
    category: formApartment.category,
  });
  pushAudit('create', 'apartments', created.id, `Добавлена квартира Unit ${created.code} (${created.areaSqm} м²)`);
  formApartment.code = '';
  formApartment.title = '';
  showCreateToast(`Unit ${created.code} добавлен в каталог`);
}

function handleCreateUser(): void {
  if (!formUser.name.trim() || !formUser.email.trim()) return;
  const row: Record<string, unknown> = {
    id: `usr-${Date.now().toString(36).slice(-4)}`,
    name: formUser.name.trim(),
    email: formUser.email.trim(),
    authProvider: formUser.authProvider,
    baseRole: formUser.baseRole,
    createdAt: new Date().toISOString().slice(0, 10),
  };
  extraUsers.value = [row, ...extraUsers.value];
  selectedRow.value = row;
  pushAudit('create', 'users', String(row.id), `Создан пользователь ${row.name} (${row.email})`);
  formUser.name = '';
  formUser.email = '';
  showCreateToast(`Пользователь ${row.name} создан`);
}

function handleCreateCompany(): void {
  if (!formCompany.name.trim()) return;
  const row: Record<string, unknown> = {
    id: `cmp-${Date.now().toString(36).slice(-4)}`,
    name: formCompany.name.trim(),
    legalName: formCompany.legalName.trim() || formCompany.name.trim(),
    taxCode: formCompany.taxCode.trim() || '0402000001',
    city: formCompany.city.trim() || 'Đà Nẵng',
    status: 'active',
  };
  extraCompanies.value = [row, ...extraCompanies.value];
  selectedRow.value = row;
  pushAudit('create', 'companies', String(row.id), `Зарегистрирована компания «${row.name}»`);
  formCompany.name = '';
  formCompany.legalName = '';
  formCompany.taxCode = '';
  showCreateToast(`Компания «${row.name}» создана`);
}

function handleCreateEmployee(): void {
  if (!formEmployee.userName.trim()) return;
  const row: Record<string, unknown> = {
    id: `emp-${Date.now().toString(36).slice(-4)}`,
    userName: formEmployee.userName.trim(),
    userEmail: formEmployee.userEmail.trim() || 'staff@leam178.vn',
    companyId: 'cmp-leam',
    role: formEmployee.role,
    scope: formEmployee.scope,
  };
  extraEmployees.value = [row, ...extraEmployees.value];
  selectedRow.value = row;
  pushAudit('create', 'companyEmployees', String(row.id), `Назначен сотрудник ${row.userName} (${row.role})`);
  formEmployee.userName = '';
  formEmployee.userEmail = '';
  showCreateToast(`Сотрудник ${row.userName} добавлен`);
}

function handleCreateResident(): void {
  if (!formResident.fullName.trim()) return;
  const created = addTenant({
    fullName: formResident.fullName,
    apartmentCode: formResident.apartmentCode,
    leaseStart: formResident.leaseStart,
    leaseEnd: formResident.leaseEnd,
    paymentStatus: formResident.paymentStatus,
  });
  pushAudit('create', 'residents', created.id, `Заселён жилец ${created.fullName} (кв. ${created.apartmentCode})`);
  formResident.fullName = '';
  showCreateToast(`Жилец ${created.fullName} добавлен`);
}

async function handleCreateBooking(): Promise<void> {
  if (!formBooking.guestName.trim()) return;
  const apt = apartments.value.find((a) => a.code === formBooking.apartmentCode) ?? apartments.value[0];
  const created = await createBooking({
    apartmentId: apt?.id || 'apt-201',
    apartmentCode: formBooking.apartmentCode || apt?.code || '201',
    guestName: formBooking.guestName.trim(),
    email: 'guest@leam178.vn',
    contact: '+84 90 123 4567',
    checkIn: formBooking.checkIn,
    checkOut: formBooking.checkOut,
    guests: 2,
    totalUsd: Number(formBooking.totalUsd) || 420,
  });
  pushAudit('create', 'bookings', created.id, `Создана бронь для ${created.guestName} (кв. ${created.apartmentCode})`);
  formBooking.guestName = '';
  showCreateToast(`Бронь ${created.guestName} создана`);
}

function handleCreatePayment(): void {
  if (!formPayment.tenantName.trim()) return;
  const created = addPayment({
    tenantName: formPayment.tenantName,
    apartmentCode: formPayment.apartmentCode,
    amountUsd: formPayment.amountUsd,
    type: formPayment.type,
    status: formPayment.status,
  });
  pushAudit('create', 'payments', created.id, `Добавлен платёж $${created.amountUsd} (${created.tenantName})`);
  formPayment.tenantName = '';
  showCreateToast(`Платёж $${created.amountUsd} записан`);
}

function handleCreateTicket(): void {
  if (!formTicket.title.trim()) return;
  const created = createTicket({
    title: formTicket.title,
    message: 'Создано из Admin Command Console',
    authorName: user.value?.displayName || 'Admin',
    apartmentCode: formTicket.apartmentCode,
    kind: formTicket.kind,
    priority: formTicket.priority,
  });
  pushAudit('create', 'tickets', created.id, `Создана заявка «${created.title}» (кв. ${created.apartmentCode})`);
  formTicket.title = '';
  showCreateToast(`Заявка «${created.title}» создана`);
}

function handleCreateBiome(): void {
  if (!formBiome.key.trim() || !formBiome.titleRu.trim()) return;
  const row: Record<string, unknown> = {
    key: formBiome.key.trim(),
    titleRu: formBiome.titleRu.trim(),
    textureKind: formBiome.textureKind,
    enabledByDefault: true,
    minZoom: Number(formBiome.minZoom) || 11,
    baseOpacity: 0.94,
  };
  extraBiomes.value = [row, ...extraBiomes.value];
  selectedRow.value = row;
  pushAudit('create', 'worldBiomes', String(row.key), `Добавлен биом «${row.titleRu}»`);
  formBiome.key = '';
  formBiome.titleRu = '';
  showCreateToast(`Биом «${row.titleRu}» добавлен`);
}

function handleCreateZone(): void {
  if (!formZone.id.trim() || !formZone.name.trim()) return;
  const row: Record<string, unknown> = {
    id: formZone.id.trim(),
    name: formZone.name.trim(),
    badgeHex: formZone.badgeHex,
    center: formZone.center.trim() || '16.0124, 108.2215',
    zoom: 14,
    priority: DANANG_DISTRICTS.length + extraZones.value.length + 1,
  };
  extraZones.value = [row, ...extraZones.value];
  selectedRow.value = row;
  pushAudit('create', 'worldZones', String(row.id), `Добавлена зона карты «${row.name}»`);
  formZone.id = '';
  formZone.name = '';
  showCreateToast(`Зона «${row.name}» добавлена`);
}

function handleQuickGrantRbac(): void {
  const { role, table, action } = formQuickRbac;
  rbacMatrix.value = {
    ...rbacMatrix.value,
    [role]: {
      ...rbacMatrix.value[role],
      [table]: {
        ...rbacMatrix.value[role][table],
        [action]: true,
      },
    },
  };
  try {
    window.localStorage.setItem(RBAC_STORAGE_KEY, JSON.stringify(rbacMatrix.value));
  } catch {
    // ignore
  }
  pushAudit('rbac', table, `${role}:${action}`, `Выдано право ${action.toUpperCase()} для ${role} на ${table}`);
  showCreateToast(`ALLOW: ${role} → ${table} (${action})`);
}

function handleInlineApartmentStatus(id: string, next: ApartmentStatus): void {
  setApartmentStatus(id, next);
  pushAudit('update', 'apartments', id, `Статус квартиры ${id} изменён на «${next}»`);
}

function handleInlineTicketStatus(id: string, next: TicketStatus): void {
  updateTicketStatus(id, next);
  pushAudit('update', 'tickets', id, `Статус заявки ${id} изменён на «${next}»`);
}

function handleInlinePaymentStatus(id: string, next: PaymentRecord['status']): void {
  updatePaymentStatus(id, next);
  pushAudit('update', 'payments', id, `Статус платежа ${id} изменён на «${next}»`);
}

function toggleRbacPerm(role: SystemRole, tableId: ManagedTableId, action: TablePermissionAction): void {
  if (role === 'admin' && tableId === 'rbacPolicies' && (action === 'read' || action === 'update')) {
    return;
  }
  const current = rbacMatrix.value[role][tableId][action];
  rbacMatrix.value = {
    ...rbacMatrix.value,
    [role]: {
      ...rbacMatrix.value[role],
      [tableId]: {
        ...rbacMatrix.value[role][tableId],
        [action]: !current,
      },
    },
  };
  try {
    window.localStorage.setItem(RBAC_STORAGE_KEY, JSON.stringify(rbacMatrix.value));
  } catch {
    // ignore
  }
  pushAudit(
    'rbac',
    tableId,
    `${role}:${action}`,
    `Право ${action.toUpperCase()} для роли ${role} на таблице ${tableId} → ${!current ? 'ALLOW' : 'DENY'}`,
  );
}

function resetRbacMatrix(): void {
  rbacMatrix.value = createDefaultRbacMatrix();
  try {
    window.localStorage.removeItem(RBAC_STORAGE_KEY);
  } catch {
    // ignore
  }
  pushAudit('rbac', 'rbacPolicies', 'reset', 'Матрица прав RBAC сброшена к базовой политике');
}

function toggleSysFlag(key: keyof SystemFlags): void {
  sysFlags.value = { ...sysFlags.value, [key]: !sysFlags.value[key] };
  try {
    window.localStorage.setItem(SYS_FLAGS_KEY, JSON.stringify(sysFlags.value));
  } catch {
    // ignore
  }
  pushAudit('update', 'system', key, `Системный флаг ${key} → ${sysFlags.value[key] ? 'ON' : 'OFF'}`);
}

function clearMapCache(): void {
  try {
    window.localStorage.removeItem('leam_map_biomes_v3');
    window.localStorage.removeItem('leam_osm_buildings_1km_v1');
    window.localStorage.removeItem('leam_osm_roads_1km_v1');
  } catch {
    // ignore
  }
  cacheClearedNotice.value = true;
  pushAudit('delete', 'worldBiomes', 'local-cache', 'Очищен локальный кэш биомов и OSM-геометрии карты');
  setTimeout(() => {
    cacheClearedNotice.value = false;
  }, 2400);
}

function exportActiveTableJson(): void {
  const data = activeTableRows.value;
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${selectedTableId.value}-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  pushAudit('export', selectedTableId.value, `${data.length}-rows`, `Экспорт таблицы ${selectedTableId.value} (${data.length} записей) в JSON`);
}

const inspectorMeta = computed(() => {
  if (activeTab.value === 'tables') {
    return {
      tag: activeTableMeta.value.id.toUpperCase(),
      title: activeTableMeta.value.labelRu,
      sub: activeTableMeta.value.storage,
      desc: activeTableMeta.value.description,
    };
  }
  if (activeTab.value === 'rbac') {
    const r = SYSTEM_ROLE_META[selectedRbacRole.value];
    return {
      tag: `RBAC · ${selectedRbacRole.value.toUpperCase()}`,
      title: r.labelRu,
      sub: 'Политика безопасности',
      desc: r.descriptionRu,
    };
  }
  if (activeTab.value === 'system') {
    return {
      tag: 'SYSTEM ENGINE',
      title: 'Ядро платформы и 3D-движок',
      sub: healthStatus.value,
      desc: 'Управление параметрами Rust API, Firebase Firestore, OAuth-провайдерами и кэшем 12 GTA-биомов карты Дананга.',
    };
  }
  return {
    tag: 'AUDIT TRAIL',
    title: 'Журнал действий администратора',
    sub: `${auditLog.value.length} событий`,
    desc: 'Каждое изменение прав RBAC, создание записей, экспорт JSON и системное действие фиксируется в журнале в реальном времени.',
  };
});

function stepTab(delta: -1 | 1): void {
  const idx = TAB_ORDER.indexOf(activeTab.value);
  activeTab.value = TAB_ORDER[(idx + delta + TAB_ORDER.length) % TAB_ORDER.length];
}

function onConsoleKeyDown(e: KeyboardEvent): void {
  const target = e.target as HTMLElement | null;
  const isTyping =
    target &&
    (target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT' ||
      target.isContentEditable);

  if (e.key === 'Escape') {
    e.preventDefault();
    emit('backHome');
    return;
  }
  if (isTyping) return;
  if (e.key === 'q' || e.key === 'Q' || e.key === 'й' || e.key === 'Й') {
    e.preventDefault();
    stepTab(-1);
  } else if (e.key === 'e' || e.key === 'E' || e.key === 'у' || e.key === 'У') {
    e.preventDefault();
    stepTab(1);
  }
}

onMounted(() => {
  window.addEventListener('keydown', onConsoleKeyDown);
  void fetchSystemStatus();
});

onUnmounted(() => {
  window.removeEventListener('keydown', onConsoleKeyDown);
});
</script>

<template>
  <section :class="adminClasses.shell">
    <!-- Top Command Console Header -->
    <header :class="adminClasses.topBar">
      <div class="flex items-center gap-3.5">
        <div :class="adminClasses.avatarIcon">
          <Cpu class="size-5" />
        </div>
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <h1 :class="adminClasses.title">Admin Command Console</h1>
            <span :class="adminClasses.roleBadge">SUPER ADMIN · RBAC</span>
          </div>
          <p :class="adminClasses.sub">
            {{ user?.email || 'medvedev.vue@gmail.com' }} · Управление системой, матрицей прав и 12 реальными таблицами
          </p>
        </div>
      </div>

      <div :class="adminClasses.topActions">
        <button type="button" :class="adminClasses.btnBlue" @click="emit('openResidentCabinet')">
          <ShieldCheck class="size-3.5" />
          <span>Синий кабинет</span>
        </button>
        <button type="button" :class="adminClasses.btnEmerald" @click="emit('openCrm')">
          <Briefcase class="size-3.5" />
          <span>Кабинет CRM</span>
        </button>
        <button type="button" :class="adminClasses.btnDark" @click="emit('backHome')">
          <span :class="adminClasses.keycap">ESC</span>
          <span>На главную</span>
        </button>
      </div>
    </header>

    <!-- System Telemetry Strip -->
    <div :class="adminClasses.telemetryBar">
      <div class="flex flex-wrap items-center gap-3">
        <span>Таблиц БД: <strong class="font-mono text-white">{{ MANAGED_TABLES_CATALOG.length }}</strong></span>
        <span>·</span>
        <span>Всего записей: <strong class="font-mono text-amber-300">{{ totalRealRecords }}</strong></span>
        <span>·</span>
        <span>Ролей RBAC: <strong class="font-mono text-white">{{ SYSTEM_ROLES.length }}</strong></span>
        <span>·</span>
        <span>
          Firestore:
          <strong :class="isFirebaseConfigured ? 'text-emerald-400' : 'text-amber-300'">
            {{ isFirebaseConfigured ? 'Connected' : 'Local Store' }}
          </strong>
        </span>
      </div>
      <div class="flex items-center gap-2 font-mono text-[11px] text-amber-300/90">
        <Server class="size-3.5" />
        <span>{{ healthStatus }}</span>
      </div>
    </div>

    <!-- Console Tab Navigation (L1 / Q ... E / R1) -->
    <nav :class="adminClasses.tabsBar" aria-label="Разделы админ-консоли">
      <button type="button" :class="adminClasses.shoulderBtn" @click="stepTab(-1)">L1 / Q</button>

      <div :class="adminClasses.tabsTrack">
        <button
          type="button"
          :class="activeTab === 'tables' ? adminClasses.tabBtnActive : adminClasses.tabBtnIdle"
          @click="activeTab = 'tables'"
        >
          <Table2 class="size-3.5" />
          <span>Реальные таблицы</span>
          <span class="font-mono opacity-75">{{ MANAGED_TABLES_CATALOG.length }}</span>
        </button>
        <button
          type="button"
          :class="activeTab === 'rbac' ? adminClasses.tabBtnActive : adminClasses.tabBtnIdle"
          @click="activeTab = 'rbac'"
        >
          <Shield class="size-3.5" />
          <span>Права и роли (RBAC)</span>
          <span class="font-mono opacity-75">{{ SYSTEM_ROLES.length }}</span>
        </button>
        <button
          type="button"
          :class="activeTab === 'system' ? adminClasses.tabBtnActive : adminClasses.tabBtnIdle"
          @click="activeTab = 'system'"
        >
          <Database class="size-3.5" />
          <span>Система и движок</span>
        </button>
        <button
          type="button"
          :class="activeTab === 'audit' ? adminClasses.tabBtnActive : adminClasses.tabBtnIdle"
          @click="activeTab = 'audit'"
        >
          <Activity class="size-3.5" />
          <span>Аудит и логи</span>
          <span class="font-mono opacity-75">{{ auditLog.length }}</span>
        </button>
      </div>

      <button type="button" :class="adminClasses.shoulderBtn" @click="stepTab(1)">E / R1</button>
    </nav>

    <!-- Main 2-Column Console Split (becomes 3-column with Left Create Form inside Tables tab!) -->
    <div :class="adminClasses.bodySplit">
      <!-- LEFT + CENTER MAIN WORKSPACE -->
      <div :class="adminClasses.leftPane">
        <!-- TAB 1: REAL TABLES EXPLORER WITH LEFT CREATION FORM -->
        <template v-if="activeTab === 'tables'">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div :class="adminClasses.sectionHeader">
              ПРОСМОТР И СОЗДАНИЕ ЗАПИСЕЙ В 12 РЕАЛЬНЫХ ТАБЛИЦАХ
            </div>
            <div
              v-if="createToast"
              class="inline-flex items-center gap-1.5 rounded-[3px] border border-emerald-400/50 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300"
            >
              <CheckCircle2 class="size-3.5" />
              <span>{{ createToast }}</span>
            </div>
          </div>

          <!-- Table Selector Bar -->
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="tbl in MANAGED_TABLES_CATALOG"
              :key="tbl.id"
              type="button"
              :class="selectedTableId === tbl.id ? adminClasses.tableChipActive : adminClasses.tableChipIdle"
              @click="selectTable(tbl.id)"
            >
              <span>{{ tbl.labelRu }}</span>
              <span class="rounded-[2px] bg-black/35 px-1 font-mono text-[10px] opacity-85">
                {{ realTablesData[tbl.id].length }}
              </span>
            </button>
          </div>

          <!-- CRM-Style Split: Left Creation Form Card + Center Live Table -->
          <div :class="adminClasses.tableWorkspaceSplit">
            <!-- LEFT CREATE FORM PANEL (Matches CRM "ДОБАВИТЬ ДОМ" card!) -->
            <div :class="adminClasses.createCard">
              <!-- Buildings Create Form -->
              <form v-if="selectedTableId === 'buildings'" class="flex flex-col gap-3" @submit.prevent="handleCreateBuilding">
                <div :class="adminClasses.createCardTitle">ДОБАВИТЬ ДОМ</div>
                <input v-model="formBuilding.name" type="text" placeholder="Название дома" :class="adminClasses.input" required />
                <input v-model="formBuilding.address" type="text" placeholder="Адрес (улица, дом)" :class="adminClasses.input" />
                <select v-model="formBuilding.district" :class="adminClasses.input">
                  <option value="Hòa Xuân">Hòa Xuân</option>
                  <option value="Mỹ An · Ngũ Hành Sơn">Mỹ An · Ngũ Hành Sơn</option>
                  <option value="Sơn Trà">Sơn Trà</option>
                  <option value="Hải Châu">Hải Châu</option>
                  <option value="Thanh Khê">Thanh Khê</option>
                  <option value="Cẩm Lệ">Cẩm Lệ</option>
                </select>
                <div class="grid grid-cols-2 gap-2.5">
                  <div>
                    <label :class="adminClasses.fieldLabel">Этажей</label>
                    <input v-model.number="formBuilding.floorsCount" type="number" min="1" max="50" :class="adminClasses.input" />
                  </div>
                  <div>
                    <label :class="adminClasses.fieldLabel">Квартир</label>
                    <input v-model.number="formBuilding.unitsCount" type="number" min="1" max="300" :class="adminClasses.input" />
                  </div>
                </div>
                <button type="submit" :class="adminClasses.createSubmitBtn">
                  <Plus class="size-4" />
                  <span>Создать дом</span>
                </button>
              </form>

              <!-- Apartments Create Form -->
              <form v-else-if="selectedTableId === 'apartments'" class="flex flex-col gap-3" @submit.prevent="handleCreateApartment">
                <div :class="adminClasses.createCardTitle">ДОБАВИТЬ КВАРТИРУ</div>
                <input v-model="formApartment.code" type="text" placeholder="Номер / код (напр. 502)" :class="adminClasses.input" required />
                <input v-model="formApartment.title" type="text" placeholder="Название (Студия / Вилла)" :class="adminClasses.input" required />
                <select v-model="formApartment.category" :class="adminClasses.input">
                  <option value="studio">Студия (studio)</option>
                  <option value="1br">1 BR · Лофт (1br)</option>
                  <option value="2br">2 BR · Резиденция (2br)</option>
                  <option value="penthouse">Вилла / Пентхаус (penthouse)</option>
                </select>
                <div class="grid grid-cols-2 gap-2.5">
                  <div>
                    <label :class="adminClasses.fieldLabel">Этаж</label>
                    <input v-model.number="formApartment.floor" type="number" min="1" max="30" :class="adminClasses.input" />
                  </div>
                  <div>
                    <label :class="adminClasses.fieldLabel">Площадь м²</label>
                    <input v-model.number="formApartment.areaSqm" type="number" min="18" max="400" :class="adminClasses.input" />
                  </div>
                </div>
                <div>
                  <label :class="adminClasses.fieldLabel">Цена в месяц ($ USD)</label>
                  <input v-model.number="formApartment.priceMonthlyUsd" type="number" min="150" max="15000" :class="adminClasses.input" />
                </div>
                <button type="submit" :class="adminClasses.createSubmitBtn">
                  <Plus class="size-4" />
                  <span>Создать квартиру</span>
                </button>
              </form>

              <!-- Users Create Form -->
              <form v-else-if="selectedTableId === 'users'" class="flex flex-col gap-3" @submit.prevent="handleCreateUser">
                <div :class="adminClasses.createCardTitle">ДОБАВИТЬ ПОЛЬЗОВАТЕЛЯ</div>
                <input v-model="formUser.name" type="text" placeholder="ФИО пользователя" :class="adminClasses.input" required />
                <input v-model="formUser.email" type="email" placeholder="Email" :class="adminClasses.input" required />
                <div class="grid grid-cols-2 gap-2.5">
                  <div>
                    <label :class="adminClasses.fieldLabel">Провайдер</label>
                    <select v-model="formUser.authProvider" :class="adminClasses.input">
                      <option value="google">google</option>
                      <option value="yandex">yandex</option>
                      <option value="telegram">telegram</option>
                      <option value="facebook">facebook</option>
                      <option value="email">email</option>
                    </select>
                  </div>
                  <div>
                    <label :class="adminClasses.fieldLabel">Роль</label>
                    <select v-model="formUser.baseRole" :class="adminClasses.input">
                      <option value="user">user</option>
                      <option value="admin">admin</option>
                    </select>
                  </div>
                </div>
                <button type="submit" :class="adminClasses.createSubmitBtn">
                  <Plus class="size-4" />
                  <span>Создать пользователя</span>
                </button>
              </form>

              <!-- Companies Create Form -->
              <form v-else-if="selectedTableId === 'companies'" class="flex flex-col gap-3" @submit.prevent="handleCreateCompany">
                <div :class="adminClasses.createCardTitle">ДОБАВИТЬ КОМПАНИЮ</div>
                <input v-model="formCompany.name" type="text" placeholder="Название компании" :class="adminClasses.input" required />
                <input v-model="formCompany.legalName" type="text" placeholder="Юр. наименование" :class="adminClasses.input" />
                <div class="grid grid-cols-2 gap-2.5">
                  <div>
                    <label :class="adminClasses.fieldLabel">Tax ID</label>
                    <input v-model="formCompany.taxCode" type="text" placeholder="0402198..." :class="adminClasses.input" />
                  </div>
                  <div>
                    <label :class="adminClasses.fieldLabel">Город</label>
                    <input v-model="formCompany.city" type="text" :class="adminClasses.input" />
                  </div>
                </div>
                <button type="submit" :class="adminClasses.createSubmitBtn">
                  <Plus class="size-4" />
                  <span>Создать компанию</span>
                </button>
              </form>

              <!-- Employees Create Form -->
              <form v-else-if="selectedTableId === 'companyEmployees'" class="flex flex-col gap-3" @submit.prevent="handleCreateEmployee">
                <div :class="adminClasses.createCardTitle">ДОБАВИТЬ СОТРУДНИКА</div>
                <input v-model="formEmployee.userName" type="text" placeholder="Имя сотрудника" :class="adminClasses.input" required />
                <input v-model="formEmployee.userEmail" type="email" placeholder="Email сотрудника" :class="adminClasses.input" />
                <div class="grid grid-cols-2 gap-2.5">
                  <div>
                    <label :class="adminClasses.fieldLabel">Роль RBAC</label>
                    <select v-model="formEmployee.role" :class="adminClasses.input">
                      <option value="owner">owner</option>
                      <option value="representative">representative</option>
                      <option value="support">support</option>
                    </select>
                  </div>
                  <div>
                    <label :class="adminClasses.fieldLabel">Зона</label>
                    <input v-model="formEmployee.scope" type="text" :class="adminClasses.input" />
                  </div>
                </div>
                <button type="submit" :class="adminClasses.createSubmitBtn">
                  <Plus class="size-4" />
                  <span>Добавить сотрудника</span>
                </button>
              </form>

              <!-- Residents Create Form -->
              <form v-else-if="selectedTableId === 'residents'" class="flex flex-col gap-3" @submit.prevent="handleCreateResident">
                <div :class="adminClasses.createCardTitle">ДОБАВИТЬ ЖИЛЬЦА</div>
                <input v-model="formResident.fullName" type="text" placeholder="ФИО жильца" :class="adminClasses.input" required />
                <input v-model="formResident.apartmentCode" type="text" placeholder="Квартира (напр. 201)" :class="adminClasses.input" />
                <div class="grid grid-cols-2 gap-2.5">
                  <div>
                    <label :class="adminClasses.fieldLabel">Заезд</label>
                    <input v-model="formResident.leaseStart" type="date" :class="adminClasses.input" />
                  </div>
                  <div>
                    <label :class="adminClasses.fieldLabel">Выезд</label>
                    <input v-model="formResident.leaseEnd" type="date" :class="adminClasses.input" />
                  </div>
                </div>
                <select v-model="formResident.paymentStatus" :class="adminClasses.input">
                  <option value="paid">Оплачено (paid)</option>
                  <option value="due_soon">Скоро оплата (due_soon)</option>
                  <option value="overdue">Просрочено (overdue)</option>
                </select>
                <button type="submit" :class="adminClasses.createSubmitBtn">
                  <Plus class="size-4" />
                  <span>Создать жильца</span>
                </button>
              </form>

              <!-- Bookings Create Form -->
              <form v-else-if="selectedTableId === 'bookings'" class="flex flex-col gap-3" @submit.prevent="handleCreateBooking">
                <div :class="adminClasses.createCardTitle">ДОБАВИТЬ БРОНИРОВАНИЕ</div>
                <input v-model="formBooking.guestName" type="text" placeholder="Имя гостя" :class="adminClasses.input" required />
                <div class="grid grid-cols-2 gap-2.5">
                  <div>
                    <label :class="adminClasses.fieldLabel">Квартира</label>
                    <input v-model="formBooking.apartmentCode" type="text" :class="adminClasses.input" />
                  </div>
                  <div>
                    <label :class="adminClasses.fieldLabel">Сумма ($)</label>
                    <input v-model.number="formBooking.totalUsd" type="number" min="30" :class="adminClasses.input" />
                  </div>
                </div>
                <div class="grid grid-cols-2 gap-2.5">
                  <div>
                    <label :class="adminClasses.fieldLabel">Check-in</label>
                    <input v-model="formBooking.checkIn" type="date" :class="adminClasses.input" />
                  </div>
                  <div>
                    <label :class="adminClasses.fieldLabel">Check-out</label>
                    <input v-model="formBooking.checkOut" type="date" :class="adminClasses.input" />
                  </div>
                </div>
                <button type="submit" :class="adminClasses.createSubmitBtn">
                  <Plus class="size-4" />
                  <span>Создать бронь</span>
                </button>
              </form>

              <!-- Payments Create Form -->
              <form v-else-if="selectedTableId === 'payments'" class="flex flex-col gap-3" @submit.prevent="handleCreatePayment">
                <div :class="adminClasses.createCardTitle">ДОБАВИТЬ ПЛАТЁЖ</div>
                <input v-model="formPayment.tenantName" type="text" placeholder="ФИО жильца" :class="adminClasses.input" required />
                <div class="grid grid-cols-2 gap-2.5">
                  <div>
                    <label :class="adminClasses.fieldLabel">Квартира</label>
                    <input v-model="formPayment.apartmentCode" type="text" :class="adminClasses.input" />
                  </div>
                  <div>
                    <label :class="adminClasses.fieldLabel">Сумма ($)</label>
                    <input v-model.number="formPayment.amountUsd" type="number" min="10" :class="adminClasses.input" />
                  </div>
                </div>
                <div class="grid grid-cols-2 gap-2.5">
                  <div>
                    <label :class="adminClasses.fieldLabel">Тип</label>
                    <select v-model="formPayment.type" :class="adminClasses.input">
                      <option value="rent">rent</option>
                      <option value="utilities">utilities</option>
                      <option value="deposit">deposit</option>
                    </select>
                  </div>
                  <div>
                    <label :class="adminClasses.fieldLabel">Статус</label>
                    <select v-model="formPayment.status" :class="adminClasses.input">
                      <option value="completed">completed</option>
                      <option value="pending">pending</option>
                      <option value="overdue">overdue</option>
                    </select>
                  </div>
                </div>
                <button type="submit" :class="adminClasses.createSubmitBtn">
                  <Plus class="size-4" />
                  <span>Создать платёж</span>
                </button>
              </form>

              <!-- Tickets Create Form -->
              <form v-else-if="selectedTableId === 'tickets'" class="flex flex-col gap-3" @submit.prevent="handleCreateTicket">
                <div :class="adminClasses.createCardTitle">ДОБАВИТЬ ОБРАЩЕНИЕ</div>
                <input v-model="formTicket.title" type="text" placeholder="Тема заявки / ремонта" :class="adminClasses.input" required />
                <input v-model="formTicket.apartmentCode" type="text" placeholder="Квартира (напр. 201)" :class="adminClasses.input" />
                <div class="grid grid-cols-2 gap-2.5">
                  <div>
                    <label :class="adminClasses.fieldLabel">Тип</label>
                    <select v-model="formTicket.kind" :class="adminClasses.input">
                      <option value="maintenance">maintenance</option>
                      <option value="complaint">complaint</option>
                      <option value="suggestion">suggestion</option>
                    </select>
                  </div>
                  <div>
                    <label :class="adminClasses.fieldLabel">Приоритет</label>
                    <select v-model="formTicket.priority" :class="adminClasses.input">
                      <option value="low">low</option>
                      <option value="medium">medium</option>
                      <option value="high">high</option>
                    </select>
                  </div>
                </div>
                <button type="submit" :class="adminClasses.createSubmitBtn">
                  <Plus class="size-4" />
                  <span>Создать заявку</span>
                </button>
              </form>

              <!-- Biomes Create Form -->
              <form v-else-if="selectedTableId === 'worldBiomes'" class="flex flex-col gap-3" @submit.prevent="handleCreateBiome">
                <div :class="adminClasses.createCardTitle">ДОБАВИТЬ БИОМ КАРТЫ</div>
                <input v-model="formBiome.key" type="text" placeholder="Ключ (напр. nightMarket)" :class="adminClasses.input" required />
                <input v-model="formBiome.titleRu" type="text" placeholder="Название биома (RU)" :class="adminClasses.input" required />
                <div class="grid grid-cols-2 gap-2.5">
                  <div>
                    <label :class="adminClasses.fieldLabel">Текстура</label>
                    <input v-model="formBiome.textureKind" type="text" :class="adminClasses.input" />
                  </div>
                  <div>
                    <label :class="adminClasses.fieldLabel">Min Zoom</label>
                    <input v-model.number="formBiome.minZoom" type="number" step="0.5" min="8" max="18" :class="adminClasses.input" />
                  </div>
                </div>
                <button type="submit" :class="adminClasses.createSubmitBtn">
                  <Plus class="size-4" />
                  <span>Добавить биом</span>
                </button>
              </form>

              <!-- World Zones Create Form -->
              <form v-else-if="selectedTableId === 'worldZones'" class="flex flex-col gap-3" @submit.prevent="handleCreateZone">
                <div :class="adminClasses.createCardTitle">ДОБАВИТЬ ЗОНУ / РАЙОН</div>
                <input v-model="formZone.id" type="text" placeholder="ID зоны (напр. an-thuong)" :class="adminClasses.input" required />
                <input v-model="formZone.name" type="text" placeholder="Название района" :class="adminClasses.input" required />
                <div class="grid grid-cols-2 gap-2.5">
                  <div>
                    <label :class="adminClasses.fieldLabel">Цвет HEX</label>
                    <input v-model="formZone.badgeHex" type="text" :class="adminClasses.input" />
                  </div>
                  <div>
                    <label :class="adminClasses.fieldLabel">Центр (lat, lng)</label>
                    <input v-model="formZone.center" type="text" :class="adminClasses.input" />
                  </div>
                </div>
                <button type="submit" :class="adminClasses.createSubmitBtn">
                  <Plus class="size-4" />
                  <span>Добавить зону</span>
                </button>
              </form>

              <!-- RBAC Quick Grant Form -->
              <form v-else class="flex flex-col gap-3" @submit.prevent="handleQuickGrantRbac">
                <div :class="adminClasses.createCardTitle">ВЫДАТЬ ПРАВО RBAC</div>
                <div>
                  <label :class="adminClasses.fieldLabel">Роль</label>
                  <select v-model="formQuickRbac.role" :class="adminClasses.input">
                    <option v-for="r in SYSTEM_ROLES" :key="r" :value="r">{{ SYSTEM_ROLE_META[r].labelRu }}</option>
                  </select>
                </div>
                <div>
                  <label :class="adminClasses.fieldLabel">Таблица</label>
                  <select v-model="formQuickRbac.table" :class="adminClasses.input">
                    <option v-for="tbl in MANAGED_TABLES_CATALOG" :key="tbl.id" :value="tbl.id">{{ tbl.labelRu }}</option>
                  </select>
                </div>
                <div>
                  <label :class="adminClasses.fieldLabel">Действие</label>
                  <select v-model="formQuickRbac.action" :class="adminClasses.input">
                    <option v-for="act in PERM_ACTIONS" :key="act" :value="act">{{ act.toUpperCase() }}</option>
                  </select>
                </div>
                <button type="submit" :class="adminClasses.createSubmitBtn">
                  <Plus class="size-4" />
                  <span>Выдать ALLOW</span>
                </button>
              </form>
            </div>

            <!-- CENTER LIVE TABLE + SEARCH + EXPORT -->
            <div class="flex min-w-0 flex-col gap-3">
              <!-- Search + Export Toolbar -->
              <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div class="relative flex-1">
                  <Search class="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-500" />
                  <input
                    v-model="tableSearch"
                    type="text"
                    :placeholder="`Фильтр по таблице «${activeTableMeta.labelRu}»...`"
                    :class="adminClasses.input"
                    class="!pl-9"
                  />
                </div>
                <button type="button" :class="adminClasses.btnAmber" @click="exportActiveTableJson">
                  <Download class="size-3.5" />
                  <span>JSON ({{ activeTableRows.length }})</span>
                </button>
              </div>

              <!-- Real Data Table -->
              <div :class="adminClasses.dataTableWrap">
                <table :class="adminClasses.dataTable">
                  <thead>
                    <tr>
                      <th v-for="col in activeTableMeta.columns" :key="col" :class="adminClasses.dataTh">
                        {{ col }}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-if="activeTableRows.length === 0">
                      <td :colspan="activeTableMeta.columns.length" class="px-4 py-8 text-center text-xs text-slate-500">
                        Записи в таблице «{{ activeTableMeta.labelRu }}» не найдены.
                      </td>
                    </tr>
                    <tr
                      v-for="(row, rIdx) in activeTableRows"
                      :key="rIdx"
                      :class="selectedRow === row ? adminClasses.dataTrActive : adminClasses.dataTrIdle"
                      @click="selectedRow = row"
                    >
                      <td v-for="col in activeTableMeta.columns" :key="col" :class="adminClasses.dataTd">
                        <select
                          v-if="selectedTableId === 'apartments' && col === 'status'"
                          :value="String(row[col])"
                          :class="adminClasses.select"
                          @click.stop
                          @change="handleInlineApartmentStatus(String(row.id), ($event.target as HTMLSelectElement).value as ApartmentStatus)"
                        >
                          <option value="available">available</option>
                          <option value="reserved">reserved</option>
                          <option value="occupied">occupied</option>
                        </select>

                        <select
                          v-else-if="selectedTableId === 'tickets' && col === 'status'"
                          :value="String(row[col])"
                          :class="adminClasses.select"
                          @click.stop
                          @change="handleInlineTicketStatus(String(row.id), ($event.target as HTMLSelectElement).value as TicketStatus)"
                        >
                          <option value="new">new</option>
                          <option value="in_progress">in_progress</option>
                          <option value="resolved">resolved</option>
                        </select>

                        <select
                          v-else-if="selectedTableId === 'payments' && col === 'status'"
                          :value="String(row[col])"
                          :class="adminClasses.select"
                          @click.stop
                          @change="handleInlinePaymentStatus(String(row.id), ($event.target as HTMLSelectElement).value as PaymentRecord['status'])"
                        >
                          <option value="completed">completed</option>
                          <option value="pending">pending</option>
                          <option value="overdue">overdue</option>
                        </select>

                        <span v-else-if="row[col] === 'ALLOW'" class="font-bold text-emerald-400">
                          ALLOW
                        </span>
                        <span v-else-if="row[col] === 'DENY'" class="text-slate-500">
                          DENY
                        </span>
                        <span v-else>{{ row[col] ?? '—' }}</span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </template>

        <!-- TAB 2: INTERACTIVE RBAC PERMISSIONS MATRIX -->
        <template v-else-if="activeTab === 'rbac'">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div :class="adminClasses.sectionHeader">
              МАТРИЦА ПРАВ ДОСТУПА (RBAC) ПО ВСЕМ 12 ТАБЛИЦАМ
            </div>
            <button type="button" :class="adminClasses.btnDark" @click="resetRbacMatrix">
              <RotateCcw class="size-3.5 text-amber-400" />
              <span>Сбросить права</span>
            </button>
          </div>

          <div :class="adminClasses.roleSwitchWrap">
            <button
              v-for="r in SYSTEM_ROLES"
              :key="r"
              type="button"
              :class="selectedRbacRole === r ? adminClasses.roleBtnActive : adminClasses.roleBtnIdle"
              @click="selectedRbacRole = r"
            >
              {{ SYSTEM_ROLE_META[r].labelRu }}
            </button>
          </div>

          <div class="space-y-2">
            <div
              v-for="tbl in MANAGED_TABLES_CATALOG"
              :key="tbl.id"
              :class="adminClasses.consoleRow"
            >
              <div class="min-w-0">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-semibold text-white">{{ tbl.labelRu }}</span>
                  <span class="font-mono text-[10px] text-amber-300/80">{{ tbl.id }}</span>
                </div>
                <div class="text-xs text-slate-400">{{ tbl.storage }}</div>
              </div>

              <div class="flex flex-wrap items-center gap-1.5">
                <button
                  v-for="act in PERM_ACTIONS"
                  :key="act"
                  type="button"
                  :class="rbacMatrix[selectedRbacRole][tbl.id][act] ? adminClasses.permOn : adminClasses.permOff"
                  @click="toggleRbacPerm(selectedRbacRole, tbl.id, act)"
                >
                  {{ TABLE_ACTION_LABELS[act].short }}
                </button>
              </div>
            </div>
          </div>
        </template>

        <!-- TAB 3: SYSTEM & ENGINE CONTROLS -->
        <template v-else-if="activeTab === 'system'">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div :class="adminClasses.sectionHeader">УПРАВЛЕНИЕ СИСТЕМОЙ, API И 3D-ДВИЖКОМ</div>
            <button type="button" :class="adminClasses.btnDark" :disabled="refreshingHealth" @click="fetchSystemStatus">
              <RefreshCw class="size-3.5 text-amber-400" :class="refreshingHealth ? 'animate-spin' : ''" />
              <span>Проверить узлы</span>
            </button>
          </div>

          <div :class="adminClasses.consoleRow">
            <div>
              <div class="text-sm font-semibold text-white">Rust MVC Backend (/backend)</div>
              <div class="text-xs text-slate-400">Loco-style Hooks · Axum 0.8 · SeaORM Migrations · /api/v1/engine/*</div>
            </div>
            <span :class="adminClasses.okPill">{{ healthStatus }}</span>
          </div>

          <div :class="adminClasses.consoleRow">
            <div>
              <div class="text-sm font-semibold text-white">Firebase Auth & Cloud Firestore</div>
              <div class="text-xs text-slate-400">База ai-studio-3dvietnamapartme · Профили, избранное и бронирования</div>
            </div>
            <span :class="isFirebaseConfigured ? adminClasses.okPill : adminClasses.warnPill">
              {{ isFirebaseConfigured ? 'Активно' : 'Локальный режим' }}
            </span>
          </div>

          <div :class="adminClasses.consoleRow">
            <div>
              <div class="text-sm font-semibold text-white">OAuth 2.0 & Telegram Bot шлюз</div>
              <div class="text-xs text-slate-400">
                Google ({{ isFirebaseConfigured ? 'ON' : 'LOCAL' }}) · Яндекс ({{ providerStatus.yandex ? 'ON' : 'ENV' }}) · Telegram ({{ providerStatus.telegram ? 'ON' : 'ENV' }}) · Facebook ({{ providerStatus.facebook ? 'ON' : 'ENV' }})
              </div>
            </div>
            <span :class="adminClasses.infoPill">4 провайдера</span>
          </div>

          <div :class="adminClasses.sectionHeader" class="pt-2">СИСТЕМНЫЕ ПЕРЕКЛЮЧАТЕЛИ И КЭШ</div>

          <div :class="adminClasses.consoleRow">
            <div>
              <div class="text-sm font-semibold text-white">Режим технического обслуживания</div>
              <div class="text-xs text-slate-400">Блокирует новые публичные бронирования на время обновления БД</div>
            </div>
            <button
              type="button"
              :class="sysFlags.maintenanceMode ? adminClasses.btnAmber : adminClasses.btnDark"
              @click="toggleSysFlag('maintenanceMode')"
            >
              <Lock class="size-3.5" />
              <span>{{ sysFlags.maintenanceMode ? 'ВКЛЮЧЕН' : 'ВЫКЛЮЧЕН' }}</span>
            </button>
          </div>

          <div :class="adminClasses.consoleRow">
            <div>
              <div class="text-sm font-semibold text-white">Открытая регистрация жильцов</div>
              <div class="text-xs text-slate-400">Разрешить вход через Google, Яндекс, Telegram и Facebook</div>
            </div>
            <button
              type="button"
              :class="sysFlags.openRegistration ? adminClasses.permOn : adminClasses.permOff"
              @click="toggleSysFlag('openRegistration')"
            >
              {{ sysFlags.openRegistration ? 'ALLOW' : 'DENY' }}
            </button>
          </div>

          <div :class="adminClasses.consoleRow">
            <div>
              <div class="text-sm font-semibold text-white">Строгая проверка правил Firestore & RBAC</div>
              <div class="text-xs text-slate-400">Ограничивать операции записи согласно активной матрице ролей</div>
            </div>
            <button
              type="button"
              :class="sysFlags.strictFirestoreRules ? adminClasses.permOn : adminClasses.permOff"
              @click="toggleSysFlag('strictFirestoreRules')"
            >
              {{ sysFlags.strictFirestoreRules ? 'STRICT' : 'RELAXED' }}
            </button>
          </div>

          <div :class="adminClasses.consoleRow">
            <div>
              <div class="text-sm font-semibold text-white">Сброс локального кэша 3D-карты и OSM</div>
              <div class="text-xs text-slate-400">
                {{ cacheClearedNotice ? '✓ Локальный кэш 12 биомов и OSM-зданий очищен!' : 'Очищает localStorage для биомов, дорог и контуров зданий Дананга' }}
              </div>
            </div>
            <button type="button" :class="adminClasses.btnDark" @click="clearMapCache">
              <Trash2 class="size-3.5 text-rose-400" />
              <span>Очистить кэш</span>
            </button>
          </div>
        </template>

        <!-- TAB 4: LIVE AUDIT LOG -->
        <template v-else>
          <div :class="adminClasses.sectionHeader">ЖУРНАЛ ДЕЙСТВИЙ И АУДИТА ({{ auditLog.length }})</div>
          <div v-for="entry in auditLog" :key="entry.id" :class="adminClasses.consoleRow">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span :class="adminClasses.inspectorTag">{{ entry.action }}</span>
                <span class="font-mono text-xs font-bold text-amber-300">{{ entry.table }}</span>
                <span class="font-mono text-[11px] text-slate-500">#{{ entry.targetId }}</span>
              </div>
              <div class="mt-1 text-xs text-slate-200">{{ entry.summary }}</div>
            </div>
            <div class="shrink-0 text-right font-mono text-[11px] text-slate-400">
              <div>{{ entry.timestamp }}</div>
              <div class="text-[10px] text-slate-500">{{ entry.actor }}</div>
            </div>
          </div>
        </template>
      </div>

      <!-- RIGHT LIVE INSPECTOR COLUMN -->
      <aside :class="adminClasses.rightPane">
        <div :class="adminClasses.inspectorCard">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-bold tracking-wider text-amber-400 uppercase">Инспектор</span>
            <span :class="adminClasses.inspectorTag">{{ inspectorMeta.tag }}</span>
          </div>
          <h2 class="mt-2 font-serif text-base font-bold text-white">{{ inspectorMeta.title }}</h2>
          <div class="text-[11px] font-mono text-slate-400">{{ inspectorMeta.sub }}</div>
          <p class="mt-2.5 text-xs leading-relaxed text-slate-300">
            {{ inspectorMeta.desc }}
          </p>
        </div>

        <div v-if="activeTab === 'tables' && selectedRow" :class="adminClasses.inspectorCard">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-bold text-amber-300">Выбранная запись</span>
            <button
              type="button"
              class="text-[11px] text-slate-400 hover:text-white"
              @click="selectedRow = null"
            >
              Сброс
            </button>
          </div>
          <div class="mt-2.5 space-y-1.5 text-xs">
            <div
              v-for="(val, key) in selectedRow"
              :key="String(key)"
              class="flex items-start justify-between gap-2 border-b border-[#241B0E] pb-1.5 last:border-none"
            >
              <span class="font-mono text-[10px] text-slate-400">{{ key }}</span>
              <span class="max-w-[180px] break-all text-right font-mono text-[11px] text-slate-100">
                {{ String(val ?? '—') }}
              </span>
            </div>
          </div>
        </div>

        <div v-else-if="activeTab === 'tables'" :class="adminClasses.inspectorCard">
          <div class="text-xs font-bold text-amber-300">Схема таблицы</div>
          <div class="mt-2 space-y-1.5 text-xs">
            <div class="flex justify-between">
              <span class="text-slate-400">Primary Key</span>
              <span class="font-mono font-bold text-white">{{ activeTableMeta.primaryKey }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-400">Категория</span>
              <span class="font-mono text-amber-300 uppercase">{{ activeTableMeta.category }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-400">Записей</span>
              <span class="font-mono font-bold text-white">{{ activeTableRows.length }}</span>
            </div>
          </div>
          <div class="mt-3 flex flex-wrap gap-1">
            <span
              v-for="col in activeTableMeta.columns"
              :key="col"
              class="rounded-[2px] border border-[#342714] bg-[#0E0B06] px-1.5 py-0.5 font-mono text-[10px] text-slate-300"
            >
              {{ col }}
            </span>
          </div>
        </div>

        <div :class="adminClasses.inspectorCard">
          <div class="text-xs font-bold text-amber-300">Сводка платформы</div>
          <div class="mt-2.5 space-y-1.5 text-xs text-slate-300">
            <div class="flex justify-between">
              <span class="text-slate-400">Объект</span>
              <span class="font-semibold text-white">{{ building.name }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-400">Квартир / Заявок</span>
              <span class="font-mono text-white">{{ apartments.length }} / {{ tickets.length }}</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-400">12 GTA Биомов</span>
              <span class="font-mono text-emerald-400">Mounted</span>
            </div>
            <div class="flex justify-between">
              <span class="text-slate-400">Аудит событий</span>
              <span class="font-mono text-amber-300">{{ auditLog.length }}</span>
            </div>
          </div>
        </div>
      </aside>
    </div>

    <!-- Bottom Console Keybindings Bar -->
    <footer :class="adminClasses.footerBar">
      <div class="flex flex-wrap items-center gap-4">
        <span class="inline-flex items-center gap-1.5">
          <span :class="adminClasses.keycap">Q / E</span>
          <span>Разделы</span>
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span :class="adminClasses.keycap">ESC</span>
          <span>На главную</span>
        </span>
      </div>
      <span class="inline-flex items-center gap-1.5 font-semibold text-amber-400">
        <Shield class="size-3.5" />
        <span>Admin Command · 12 Tables Live</span>
      </span>
    </footer>
  </section>
</template>
