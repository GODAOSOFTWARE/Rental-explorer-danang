/**
 * @module pages/admin/AdminConsolePage
 * @layer Frontend Workspace (PlayStation Gaming Console Admin & RBAC Center)
 * @responsibility Админ-консоль платформы в игровом стиле ConsoleWorkspaceShell (янтарный акцент):
 * 1. Таблицы БД — единый CRUD-реестр всех 11 таблиц данных (Platform, CRM, Rust World Engine Biomes & Zones)
 *    с поиском, добавлением записей, инлайн-редактированием, удалением и экспортом в JSON.
 * 2. Права доступа (RBAC) — интерактивная матрица 5 ролей × 12 таблиц × 5 операций (READ/CREATE/UPDATE/DELETE/EXPORT),
 *    защита от самоблокировки администратора и облачная синхронизация в Firestore `/rbacPolicies`.
 * 3. Роли и доступы — управление глобальными ролями (`user` ↔ `admin`) и привязкой сотрудников к компаниям.
 * 4. Движок мира (Rust) — живое состояние `GET /api/v1/engine/config`: 8 биомов, 7 округов Дананга и Altitude Fly-In LOD.
 * 5. Аудит и защита — хронологический журнал операций + статус восьмиступенчатых правил `firestore.rules`.
 */

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Check,
  CloudUpload,
  Cpu,
  Database,
  Download,
  History,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  UserCog,
} from 'lucide-react';
import { usePlatformStore } from '@/src/app/providers/PlatformStore';
import { useResidenceStore } from '@/src/app/providers/ResidenceStore';
import { useCurrency } from '@/src/shared/lib/currency';
import {
  EMPLOYEE_ROLE_LABELS,
  EMPLOYEE_SCOPE_LABELS,
  MANAGED_TABLES_CATALOG,
  SYSTEM_ROLE_META,
  TABLE_ACTION_LABELS,
  type BaseUserRole,
  type BuildingEntity,
  type CompanyRecord,
  type EmployeeRole,
  type EmployeeScope,
  type ManagedTableId,
  type PlatformUser,
  type ResidentEntity,
  type SystemRole,
  type TablePermissionAction,
} from '@/src/entities/organization/model/types';
import type { ApartmentStatus } from '@/src/entities/apartment/model/types';
import type { TicketStatus } from '@/src/entities/operations/model/types';
import {
  DEFAULT_ALTITUDE_LOD,
  worldBiomeRegistry,
  type BiomeTableRow,
  type DistrictZoneTableRow,
  type WorldEngineConfigDto,
} from '@/src/engine';
import { DANANG_DISTRICTS } from '@/src/entities/district/model/danangDistricts';
import {
  CONSOLE_CARD_CLS,
  CONSOLE_INPUT_CLS,
  CONSOLE_ROW_CLS,
  CONSOLE_SELECT_CLS,
  ConsoleWorkspaceShell,
  consoleSegBtnCls,
  type ConsoleInspectorData,
  type ConsoleTabItem,
} from '@/src/shared/ui/ConsoleWorkspaceShell';

type AdminConsoleTab = 'tables' | 'rbac' | 'access' | 'engine' | 'audit';
type ExplorerTableId = Exclude<ManagedTableId, 'rbacPolicies'>;

interface AdminConsolePageProps {
  onBackHome?: () => void;
}

const ALL_ROLES: SystemRole[] = ['admin', 'owner', 'representative', 'support', 'resident'];
const ALL_ACTIONS: TablePermissionAction[] = ['read', 'create', 'update', 'delete', 'export'];

const FALLBACK_BIOMES_TABLE: BiomeTableRow[] = [
  {
    id: 'bio-1',
    key: 'roadsAsphalt',
    layerGroup: 'roads',
    textureId: 'biome-road-asphalt-v1',
    textureKind: 'road_asphalt',
    titleRu: 'Дороги и асфальт',
    titleEn: 'Roads & Asphalt',
    titleVi: 'Đường nhựa',
    descriptionRu: 'Процедурный асфальт 3D-улицы, тротуарный бордюр и жёлтая осевая разметка.',
    descriptionEn: 'Procedural 3D street asphalt, curb and dashed yellow centerline.',
    baseHex: '#3A3F47',
    accentHex: '#E4BD48',
    minZoom: 11,
    maxOpacity: 0.98,
    defaultEnabled: true,
    sortOrder: 1,
  },
  {
    id: 'bio-2',
    key: 'blocksSidewalk',
    layerGroup: 'surface',
    textureId: 'biome-sidewalk-tile-v1',
    textureKind: 'sidewalk_tile',
    titleRu: 'Кварталы и плитка',
    titleEn: 'Residential Sidewalk',
    titleVi: 'Vỉa hè khu dân cư',
    descriptionRu: 'Тротуарная бетонная плитка жилых кварталов Дананга.',
    descriptionEn: 'Concrete sidewalk pavers across residential city blocks.',
    baseHex: '#D9D6CE',
    accentHex: '#B6B1A6',
    minZoom: 11.5,
    maxOpacity: 0.88,
    defaultEnabled: true,
    sortOrder: 2,
  },
  {
    id: 'bio-3',
    key: 'concreteIndustrial',
    layerGroup: 'surface',
    textureId: 'biome-concrete-slab-v1',
    textureKind: 'concrete_slab',
    titleRu: 'Бетон и Аэропорт (DAD)',
    titleEn: 'Concrete & Airport DAD',
    titleVi: 'Bê tông & Sân bay DAD',
    descriptionRu: 'Бетонные плиты промзон, а также детальные ВПП 35R/17L & 35L/17R и рулёжки аэропорта DAD.',
    descriptionEn: 'Industrial concrete slabs and detailed Da Nang Airport (DAD) concrete runways & taxiways.',
    baseHex: '#B8BDC4',
    accentHex: '#FACC15',
    minZoom: 11,
    maxOpacity: 0.96,
    defaultEnabled: true,
    sortOrder: 3,
  },
  {
    id: 'bio-4',
    key: 'parksGrass',
    layerGroup: 'nature',
    textureId: 'biome-grass-park-v1',
    textureKind: 'grass_park',
    titleRu: 'Парки и газоны',
    titleEn: 'Parks & Grass',
    titleVi: 'Công viên & Cỏ',
    descriptionRu: 'Тропический ухоженный газон парков и зелёных скверов.',
    descriptionEn: 'Tropical landscaped park turf and lawns.',
    baseHex: '#7BC47F',
    accentHex: '#4E9F57',
    minZoom: 11,
    maxOpacity: 0.94,
    defaultEnabled: true,
    sortOrder: 4,
  },
  {
    id: 'bio-5',
    key: 'forestCanopy',
    layerGroup: 'nature',
    textureId: 'biome-forest-canopy-v1',
    textureKind: 'forest_canopy',
    titleRu: 'Тропический лес',
    titleEn: 'Tropical Forest',
    titleVi: 'Rừng nhiệt đới',
    descriptionRu: 'Густые кроны тропических джунглей полуострова Sơn Trà и горных склонов.',
    descriptionEn: 'Dense tropical rainforest canopy across Son Tra peninsula and hills.',
    baseHex: '#2F6F4E',
    accentHex: '#1B4B33',
    minZoom: 10.5,
    maxOpacity: 0.96,
    defaultEnabled: true,
    sortOrder: 5,
  },
  {
    id: 'bio-6',
    key: 'sandBeach',
    layerGroup: 'coast',
    textureId: 'biome-sand-beach-v1',
    textureKind: 'sand_beach',
    titleRu: 'Пляжи и песок',
    titleEn: 'Beach Sand',
    titleVi: 'Bãi cát biển',
    descriptionRu: 'Золотистый пляжный песок Mỹ Khê, Phạm Văn Đồng, Non Nước, Bãi Bụt и залива.',
    descriptionEn: 'Golden sand shoreline for My Khe, Non Nuoc and Da Nang bay beaches.',
    baseHex: '#EED6A4',
    accentHex: '#D4A359',
    minZoom: 10.5,
    maxOpacity: 0.96,
    defaultEnabled: true,
    sortOrder: 6,
  },
  {
    id: 'bio-7',
    key: 'waterRiver',
    layerGroup: 'coast',
    textureId: 'biome-water-river-v1',
    textureKind: 'water_river',
    titleRu: 'Река Хан и 3 км моря',
    titleEn: 'Han River & 3 km Sea',
    titleVi: 'Sông Hàn & Biển Đông 3km',
    descriptionRu: 'Водная рябь реки Хан, каналов и открытая 3-км акватория Восточного моря с прибоем.',
    descriptionEn: 'Han River ripples and 3 km open East Sea bathymetry and surf waves.',
    baseHex: '#3A89BA',
    accentHex: '#BAE6FD',
    minZoom: 10,
    maxOpacity: 0.96,
    defaultEnabled: true,
    sortOrder: 7,
  },
  {
    id: 'bio-8',
    key: 'buildingsMaterial',
    layerGroup: 'buildings',
    textureId: 'biome-building-roof-v1',
    textureKind: 'building_roof',
    titleRu: 'Здания и кровли 3D',
    titleEn: '3D Buildings & Roofs',
    titleVi: 'Tòa nhà 3D & Mái',
    descriptionRu: 'Кровельная текстура на 2D-контурах и тёплая вьетнамская палитра 3D-экструзии.',
    descriptionEn: 'Roof textures on 2D footprints and warm Vietnamese 3D extrusion palette.',
    baseHex: '#DECDB8',
    accentHex: '#A78B6E',
    minZoom: 12,
    maxOpacity: 0.95,
    defaultEnabled: true,
    sortOrder: 8,
  },
];

const FALLBACK_ZONES_TABLE: DistrictZoneTableRow[] = DANANG_DISTRICTS.map((d, idx) => ({
  id: d.id,
  osmRelationId: d.osmRelationId ?? null,
  nameRu: d.name.ru,
  nameEn: d.name.en,
  nameVi: d.name.vi,
  badgeHex: d.accentHex,
  selectedDarkHex: d.accentHex,
  hasHeroResidence: Boolean(d.hasHeroResidence),
  sortOrder: idx + 1,
}));

export function AdminConsolePage({ onBackHome }: AdminConsolePageProps) {
  const {
    users,
    companies,
    employees,
    buildings,
    residents,
    rbacMatrix,
    auditLogs,
    adminSession,
    bootstrapAdmin,
    loginAdmin,
    logoutAdmin,
    createPlatformUser,
    toggleUserBaseRole,
    deletePlatformUser,
    registerCompany,
    updateCompanyStatus,
    deleteCompany,
    addEmployee,
    updateEmployeeRole,
    removeEmployee,
    addBuilding,
    updateBuildingStatus,
    deleteBuilding,
    addResident,
    updateResidentPayment,
    updateResidentStatus,
    deleteResident,
    toggleRbacPermission,
    resetRbacMatrix,
    syncRbacToFirestore,
    appendAuditLog,
    clearAuditLogs,
  } = usePlatformStore();

  const {
    apartments,
    bookings,
    payments,
    tickets,
    updateApartmentStatus,
    updateApartmentPriceVnd,
    updateTicketStatus,
    markPaymentCompleted,
  } = useResidenceStore();
  const { rates } = useCurrency();

  // Auth Gate state
  const [loginInput, setLoginInput] = useState('');
  const [passInput, setPassInput] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Console tabs & explorer state
  const [tab, setTab] = useState<AdminConsoleTab>('tables');
  const [activeTable, setActiveTable] = useState<ExplorerTableId>('users');
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateRow, setShowCreateRow] = useState(false);
  const [hoveredInspector, setHoveredInspector] = useState<ConsoleInspectorData | null>(null);

  // RBAC tab state
  const [selectedRole, setSelectedRole] = useState<SystemRole>('owner');
  const [rbacSyncMsg, setRbacSyncMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [rbacSyncBusy, setRbacSyncBusy] = useState(false);

  // Rust Engine Live Config state
  const [engineConfig, setEngineConfig] = useState<WorldEngineConfigDto | null>(null);
  const [engineLoading, setEngineLoading] = useState(false);

  // Quick Create forms for Tables Explorer
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPhone, setNewUserPhone] = useState('');
  const [newUserProvider, setNewUserProvider] = useState<PlatformUser['authProvider']>('email');
  const [newUserRole, setNewUserRole] = useState<BaseUserRole>('user');

  const [newCmpName, setNewCmpName] = useState('');
  const [newCmpLegal, setNewCmpLegal] = useState('');
  const [newCmpTax, setNewCmpTax] = useState('');
  const [newCmpEmail, setNewCmpEmail] = useState('');

  const [newBldCompanyId, setNewBldCompanyId] = useState(companies[0]?.id ?? 'cmp-leam-danang');
  const [newBldName, setNewBldName] = useState('');
  const [newBldAddress, setNewBldAddress] = useState('');
  const [newBldDistrict, setNewBldDistrict] = useState('Hòa Xuân');
  const [newBldFloors, setNewBldFloors] = useState(5);
  const [newBldUnits, setNewBldUnits] = useState(12);

  const [newResName, setNewResName] = useState('');
  const [newResEmail, setNewResEmail] = useState('');
  const [newResAptId, setNewResAptId] = useState(apartments[0]?.id ?? 'apt-101');
  const [newResRentVnd, setNewResRentVnd] = useState(15000000);

  // Role Assignment form (Access tab + Employees table)
  const [assignCompanyId, setAssignCompanyId] = useState(companies[0]?.id ?? 'cmp-leam-danang');
  const [assignUserId, setAssignUserId] = useState('');
  const [assignRole, setAssignRole] = useState<EmployeeRole>('representative');
  const [assignScope, setAssignScope] = useState<EmployeeScope>('apartments');

  // Audit filter
  const [auditFilter, setAuditFilter] = useState<string>('all');

  const loadEngineConfig = useCallback(async () => {
    setEngineLoading(true);
    const data = await worldBiomeRegistry.hydrateFromBackend();
    if (data) setEngineConfig(data);
    setEngineLoading(false);
  }, []);

  useEffect(() => {
    if (adminSession.authenticated) {
      void loadEngineConfig();
    }
  }, [adminSession.authenticated, loadEngineConfig]);

  const biomesRows = engineConfig?.biomes ?? FALLBACK_BIOMES_TABLE;
  const zonesRows = engineConfig?.districtZones ?? FALLBACK_ZONES_TABLE;
  const lodProfile = engineConfig?.lodProfile ?? DEFAULT_ALTITUDE_LOD;

  const tableCounts: Record<ExplorerTableId, number> = useMemo(
    () => ({
      users: users.length,
      companies: companies.length,
      companyEmployees: employees.length,
      buildings: buildings.length,
      apartments: apartments.length,
      residents: residents.length,
      bookings: bookings.length,
      payments: payments.length,
      tickets: tickets.length,
      worldBiomes: biomesRows.length,
      worldZones: zonesRows.length,
    }),
    [
      users.length,
      companies.length,
      employees.length,
      buildings.length,
      apartments.length,
      residents.length,
      bookings.length,
      payments.length,
      tickets.length,
      biomesRows.length,
      zonesRows.length,
    ],
  );

  const explorerTables = useMemo(
    () => MANAGED_TABLES_CATALOG.filter((m): m is typeof m & { id: ExplorerTableId } => m.id !== 'rbacPolicies'),
    [],
  );

  const activeTableMeta = useMemo(
    () => MANAGED_TABLES_CATALOG.find((m) => m.id === activeTable) ?? MANAGED_TABLES_CATALOG[0],
    [activeTable],
  );

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (adminSession.setupMode === 'unclaimed' && passInput !== confirmPass) {
      setAuthError('Пароли не совпадают.');
      return;
    }
    setAuthBusy(true);
    const res =
      adminSession.setupMode === 'unclaimed'
        ? await bootstrapAdmin(loginInput, passInput)
        : await loginAdmin(loginInput, passInput);
    setAuthBusy(false);
    if (!res.ok) {
      setAuthError(res.error || 'Ошибка входа');
      return;
    }
    setPassInput('');
    setConfirmPass('');
  };

  const handleExportTableJson = () => {
    const datasetMap: Record<ExplorerTableId, unknown> = {
      users,
      companies,
      companyEmployees: employees,
      buildings,
      apartments,
      residents,
      bookings,
      payments,
      tickets,
      worldBiomes: biomesRows,
      worldZones: zonesRows,
    };
    const payload = {
      table: activeTable,
      exportedAt: new Date().toISOString(),
      count: tableCounts[activeTable],
      rows: datasetMap[activeTable],
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `haviland_${activeTable}_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    appendAuditLog('export', activeTable, activeTable, `Экспорт таблицы "${activeTable}" (${tableCounts[activeTable]} записей) в JSON.`);
  };

  const handleCreateRecord = (e: FormEvent) => {
    e.preventDefault();
    if (activeTable === 'users') {
      if (!newUserName.trim() || !newUserEmail.trim()) return;
      createPlatformUser({
        name: newUserName,
        email: newUserEmail,
        phone: newUserPhone,
        authProvider: newUserProvider,
        baseRole: newUserRole,
      });
      setNewUserName('');
      setNewUserEmail('');
      setNewUserPhone('');
      setShowCreateRow(false);
      return;
    }
    if (activeTable === 'companies') {
      if (!newCmpName.trim()) return;
      registerCompany({
        name: newCmpName,
        legalName: newCmpLegal || newCmpName,
        taxCode: newCmpTax,
        city: 'Дананг, Вьетнам',
        email: newCmpEmail || 'office@haviland.vn',
        phone: '+84 236 390 1780',
      });
      setNewCmpName('');
      setNewCmpLegal('');
      setNewCmpTax('');
      setNewCmpEmail('');
      setShowCreateRow(false);
      return;
    }
    if (activeTable === 'buildings') {
      if (!newBldName.trim() || !newBldAddress.trim()) return;
      addBuilding({
        companyId: newBldCompanyId || companies[0]?.id || 'cmp-leam-danang',
        name: newBldName,
        address: newBldAddress,
        district: newBldDistrict,
        city: 'Дананг, Вьетнам',
        floorsCount: newBldFloors,
        unitsCount: newBldUnits,
        yearBuilt: new Date().getFullYear(),
      });
      setNewBldName('');
      setNewBldAddress('');
      setShowCreateRow(false);
      return;
    }
    if (activeTable === 'residents') {
      if (!newResName.trim() || !newResEmail.trim()) return;
      const apt = apartments.find((a) => a.id === newResAptId) ?? apartments[0];
      if (!apt) return;
      addResident({
        companyId: companies[0]?.id ?? 'cmp-leam-danang',
        buildingId: buildings[0]?.id ?? 'le-am-178',
        apartmentId: apt.id,
        apartmentCode: apt.code,
        fullName: newResName,
        email: newResEmail,
        phone: '',
        leaseStart: new Date().toISOString().slice(0, 10),
        leaseEnd: '2027-06-30',
        monthlyRentVnd: newResRentVnd,
        vndPerUsd: rates.vndPerUsd,
      });
      setNewResName('');
      setNewResEmail('');
      setShowCreateRow(false);
      return;
    }
    if (activeTable === 'companyEmployees') {
      const picked = users.find((u) => u.id === assignUserId);
      if (!picked) return;
      addEmployee({
        companyId: assignCompanyId || companies[0]?.id || 'cmp-leam-danang',
        userName: picked.name,
        userEmail: picked.email,
        role: assignRole,
        scope: assignScope,
        buildingIds: buildings.filter((b) => b.companyId === assignCompanyId).map((b) => b.id),
      });
      setAssignUserId('');
      setShowCreateRow(false);
    }
  };

  const handleAssignStaff = (e: FormEvent) => {
    e.preventDefault();
    const picked = users.find((u) => u.id === assignUserId);
    if (!picked) return;
    addEmployee({
      companyId: assignCompanyId || companies[0]?.id || 'cmp-leam-danang',
      userName: picked.name,
      userEmail: picked.email,
      role: assignRole,
      scope: assignScope,
      buildingIds: buildings.filter((b) => b.companyId === assignCompanyId).map((b) => b.id),
    });
    setAssignUserId('');
  };

  const handleSyncRbac = async () => {
    setRbacSyncBusy(true);
    setRbacSyncMsg(null);
    const res = await syncRbacToFirestore();
    setRbacSyncBusy(false);
    setRbacSyncMsg({ ok: res.ok, text: res.message });
  };

  // =========================================================================
  // AUTH GATE (Obsidian Gaming Console Style)
  // =========================================================================
  if (!adminSession.authenticated) {
    const isBootstrap = adminSession.setupMode === 'unclaimed';
    return (
      <main className="flex-1 min-h-0 overflow-y-auto bg-[#090C12] text-slate-100 p-4 sm:p-8 flex items-center justify-center">
        <div className="w-full max-w-md bg-[#0D111A] border border-slate-800 overflow-hidden">
          <div className="px-6 py-5 bg-[#111726] border-b border-slate-800 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 bg-amber-400 text-[#070B12] flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-amber-400">
                  Admin Console · Zero-Trust
                </div>
                <h1 className="text-base font-bold text-white leading-tight truncate">
                  {isBootstrap ? 'Первичная настройка Админки' : 'Вход в Админ-панель'}
                </h1>
              </div>
            </div>
            {onBackHome && (
              <button
                type="button"
                onClick={onBackHome}
                className="h-8 px-2.5 bg-[#151C2B] hover:bg-slate-800 border border-slate-700 text-xs text-slate-300 inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Назад</span>
              </button>
            )}
          </div>

          <form onSubmit={handleAuthSubmit} className="p-6 space-y-4">
            {isBootstrap && (
              <div className="p-3 bg-amber-400/10 border border-amber-400/40 text-[11px] text-amber-200 leading-relaxed">
                Переменные <code className="font-mono text-amber-300">ADMIN_LOGIN</code> и{' '}
                <code className="font-mono text-amber-300">ADMIN_PASSWORD</code> пока не заданы. Задайте
                пароль администратора (минимум 8 символов) — на сервере используется хеширование{' '}
                <code className="font-mono text-amber-300">scrypt</code>.
              </div>
            )}

            {authError && (
              <div className="p-3 bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
                {authError}
              </div>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-300">Логин администратора</span>
              <input
                type="text"
                required
                minLength={3}
                autoComplete="username"
                value={loginInput}
                onChange={(e) => setLoginInput(e.target.value)}
                placeholder={adminSession.configuredLoginHint || 'admin'}
                className={CONSOLE_INPUT_CLS}
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-300">Пароль</span>
              <input
                type="password"
                required
                minLength={isBootstrap ? 8 : 6}
                autoComplete={isBootstrap ? 'new-password' : 'current-password'}
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
                placeholder="••••••••"
                className={CONSOLE_INPUT_CLS}
              />
            </label>

            {isBootstrap && (
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-300">Повторите пароль</span>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPass}
                  onChange={(e) => setConfirmPass(e.target.value)}
                  placeholder="••••••••"
                  className={CONSOLE_INPUT_CLS}
                />
              </label>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full h-10 text-xs font-bold text-[#070B12] bg-amber-400 hover:bg-amber-300 disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              {isBootstrap ? <KeyRound className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              <span>{isBootstrap ? 'Сохранить и войти в Админку' : 'Войти в Админку'}</span>
            </button>

            <div className="flex items-center gap-2 text-[11px] text-slate-400 pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Сессия администратора изолирована в HttpOnly cookie.</span>
            </div>
          </form>
        </div>
      </main>
    );
  }

  // =========================================================================
  // AUTHENTICATED ADMIN CONSOLE (PlayStation Gaming Console Shell)
  // =========================================================================
  const q = searchQuery.trim().toLowerCase();

  const canCreateInActiveTable =
    activeTable === 'users' ||
    activeTable === 'companies' ||
    activeTable === 'companyEmployees' ||
    activeTable === 'buildings' ||
    activeTable === 'residents';

  const tabs: Array<ConsoleTabItem<AdminConsoleTab>> = [
    { id: 'tables', label: 'Таблицы БД', icon: Database, badge: 11 },
    { id: 'rbac', label: 'Права доступа (RBAC)', icon: Shield, badge: '5×12' },
    { id: 'access', label: 'Роли и доступы', icon: UserCog, badge: employees.length },
    { id: 'engine', label: 'Движок мира (Rust)', icon: Cpu, badge: `${biomesRows.length}B/${zonesRows.length}Z` },
    { id: 'audit', label: 'Аудит и защита', icon: History, badge: auditLogs.length },
  ];

  const defaultInspector: ConsoleInspectorData =
    tab === 'tables'
      ? {
          title: activeTableMeta.labelRu,
          subtitle: activeTableMeta.storage,
          badge: `${tableCounts[activeTable]} ROWS`,
          description: activeTableMeta.description,
          metaRows: [
            { label: 'ID таблицы', value: activeTableMeta.id },
            { label: 'Категория', value: activeTableMeta.category },
            { label: 'Primary Key', value: activeTableMeta.primaryKey },
            { label: 'Поля', value: `${activeTableMeta.columns.length} колонок` },
          ],
        }
      : tab === 'rbac'
        ? {
            title: SYSTEM_ROLE_META[selectedRole].labelRu,
            subtitle: `Роль: ${selectedRole}`,
            badge: 'RBAC MATRIX',
            description: SYSTEM_ROLE_META[selectedRole].descriptionRu,
            metaRows: [
              { label: 'Таблиц в матрице', value: String(MANAGED_TABLES_CATALOG.length) },
              {
                label: 'Активных прав',
                value: `${Object.values(rbacMatrix[selectedRole]).reduce(
                  (acc, cell) => acc + Object.values(cell).filter(Boolean).length,
                  0,
                )} / ${MANAGED_TABLES_CATALOG.length * 5}`,
              },
              { label: 'Коллекция Firestore', value: '/rbacPolicies/{roleId}' },
            ],
          }
        : tab === 'engine'
          ? {
              title: 'Rust World Engine',
              subtitle: engineConfig ? `API v${engineConfig.version}` : 'Local Fallback',
              badge: engineConfig ? 'LIVE RUST' : 'FALLBACK',
              description:
                'Конфигурация 8 процедурных биомов, 7 округов Дананга, 3-км морской акватории и аэропорта DAD, синхронизируемая из Rust-бэкенда.',
              metaRows: [
                { label: 'Endpoint', value: '/api/v1/engine/config' },
                { label: 'Биомов', value: String(biomesRows.length) },
                { label: 'Зон районов', value: String(zonesRows.length) },
                { label: 'Fly-In Zoom', value: `${lodProfile.farZoom} → ${lodProfile.groundZoom}` },
              ],
            }
          : {
              title: `Администратор: ${adminSession.login}`,
              subtitle: 'Изолированное АДМ-окружение',
              badge: 'ROOT ACCESS',
              description:
                'Полный контроль над 12 таблицами платформы, матрицей ролевых прав RBAC, Rust-движком карты и журналом безопасности.',
              metaRows: [
                { label: 'Пользователей', value: String(users.length) },
                { label: 'Компаний', value: String(companies.length) },
                { label: 'Сотрудников', value: String(employees.length) },
                { label: 'Записей аудита', value: String(auditLogs.length) },
              ],
            };

  const filteredAuditLogs =
    auditFilter === 'all' ? auditLogs : auditLogs.filter((entry) => entry.action === auditFilter);

  return (
    <ConsoleWorkspaceShell<AdminConsoleTab>
      accent="amber"
      icon={Shield}
      title="АДМИН-ПАНЕЛЬ · ТАБЛИЦЫ И ПРАВА"
      subtitle={`Оператор: ${adminSession.login} · Единый реестр 12 таблиц БД, RBAC-матрица и Rust World Engine`}
      badgeText="SYSTEM ADMIN"
      tabs={tabs}
      activeTab={tab}
      onChangeTab={setTab}
      onBack={onBackHome}
      backLabel="На главную"
      headerActions={
        <button
          type="button"
          onClick={() => void logoutAdmin()}
          className="h-9 px-3 bg-[#151C2B] hover:bg-rose-500/20 border border-slate-700 hover:border-rose-500/50 text-xs font-semibold text-slate-200 hover:text-rose-200 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Выйти</span>
        </button>
      }
      inspector={hoveredInspector ?? defaultInspector}
      inspectorExtra={
        <div className={`${CONSOLE_CARD_CLS} p-4 space-y-2.5`}>
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
            Схема колонок ({activeTableMeta.id})
          </div>
          <div className="flex flex-wrap gap-1.5">
            {activeTableMeta.columns.map((col) => (
              <span
                key={col}
                className="px-2 py-0.5 text-[10px] font-mono bg-[#141B2B] border border-slate-800 text-slate-300"
              >
                {col}
              </span>
            ))}
          </div>
          <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Firestore Rules</span>
            <span className="font-mono text-emerald-400">8-PILLAR ACTIVE</span>
          </div>
        </div>
      }
      footerRight={
        <span className="font-mono text-[11px] text-slate-400">
          Таблиц: <strong className="text-amber-300">12</strong> · Аудит:{' '}
          <strong className="text-slate-200">{auditLogs.length}</strong>
        </span>
      }
    >
      {/* =================================================================== */}
      {/* TAB 1: ALL 11 DATA TABLES EXPLORER (CRUD + SEARCH + EXPORT JSON)    */}
      {/* =================================================================== */}
      {tab === 'tables' && (
        <div className="space-y-4">
          {/* Table Selector Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {explorerTables.map((tbl) => {
              const active = activeTable === tbl.id;
              return (
                <button
                  key={tbl.id}
                  type="button"
                  onClick={() => {
                    setActiveTable(tbl.id);
                    setShowCreateRow(false);
                    setSearchQuery('');
                  }}
                  onMouseEnter={() =>
                    setHoveredInspector({
                      title: tbl.labelRu,
                      subtitle: tbl.storage,
                      badge: `${tableCounts[tbl.id]} ROWS`,
                      description: tbl.description,
                      metaRows: [
                        { label: 'Категория', value: tbl.category },
                        { label: 'Ключ', value: tbl.primaryKey },
                      ],
                    })
                  }
                  onMouseLeave={() => setHoveredInspector(null)}
                  className={`p-3 text-left border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#171E2E] border-amber-400 text-white'
                      : 'bg-[#0D111A] border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      {tbl.category}
                    </span>
                    <span
                      className={`text-sm font-mono font-bold tabular-nums ${
                        active ? 'text-amber-300' : 'text-slate-200'
                      }`}
                    >
                      {tableCounts[tbl.id]}
                    </span>
                  </div>
                  <div className="text-xs font-bold mt-1 truncate">{tbl.labelRu}</div>
                  <div className="text-[10px] font-mono text-slate-500 truncate mt-0.5">{tbl.id}</div>
                </button>
              );
            })}
          </div>

          {/* Toolbar: Search + Add Record + Export JSON */}
          <div className={`${CONSOLE_CARD_CLS} p-3 flex flex-wrap items-center justify-between gap-2.5`}>
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Поиск по таблице «${activeTableMeta.labelRu}»...`}
                className={`${CONSOLE_INPUT_CLS} pl-8`}
              />
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {canCreateInActiveTable && (
                <button
                  type="button"
                  onClick={() => setShowCreateRow((v) => !v)}
                  className="h-9 px-3 bg-amber-400 hover:bg-amber-300 text-[#070B12] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{showCreateRow ? 'Скрыть форму' : 'Добавить запись'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleExportTableJson}
                className="h-9 px-3 bg-[#151C2B] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-amber-400" />
                <span>Экспорт JSON</span>
              </button>
            </div>
          </div>

          {/* Inline Create Form */}
          {showCreateRow && canCreateInActiveTable && (
            <form onSubmit={handleCreateRecord} className={`${CONSOLE_CARD_CLS} border-amber-400/50 p-4 space-y-3`}>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Новая запись → {activeTableMeta.labelRu} ({activeTable})
              </div>

              {activeTable === 'users' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  <input
                    type="text"
                    required
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    placeholder="Имя *"
                    className={CONSOLE_INPUT_CLS}
                  />
                  <input
                    type="email"
                    required
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    placeholder="Email *"
                    className={CONSOLE_INPUT_CLS}
                  />
                  <input
                    type="tel"
                    value={newUserPhone}
                    onChange={(e) => setNewUserPhone(e.target.value)}
                    placeholder="Телефон"
                    className={CONSOLE_INPUT_CLS}
                  />
                  <select
                    value={newUserProvider}
                    onChange={(e) => setNewUserProvider(e.target.value as PlatformUser['authProvider'])}
                    className={CONSOLE_SELECT_CLS}
                  >
                    <option value="email">email</option>
                    <option value="google">google</option>
                    <option value="telegram">telegram</option>
                    <option value="yandex">yandex</option>
                    <option value="vk">vk</option>
                  </select>
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value as BaseUserRole)}
                    className={CONSOLE_SELECT_CLS}
                  >
                    <option value="user">user</option>
                    <option value="admin">admin</option>
                  </select>
                </div>
              )}

              {activeTable === 'companies' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  <input
                    type="text"
                    required
                    value={newCmpName}
                    onChange={(e) => setNewCmpName(e.target.value)}
                    placeholder="Название бренда *"
                    className={CONSOLE_INPUT_CLS}
                  />
                  <input
                    type="text"
                    value={newCmpLegal}
                    onChange={(e) => setNewCmpLegal(e.target.value)}
                    placeholder="Юридическое название"
                    className={CONSOLE_INPUT_CLS}
                  />
                  <input
                    type="text"
                    value={newCmpTax}
                    onChange={(e) => setNewCmpTax(e.target.value)}
                    placeholder="Tax ID"
                    className={`${CONSOLE_INPUT_CLS} font-mono`}
                  />
                  <input
                    type="email"
                    value={newCmpEmail}
                    onChange={(e) => setNewCmpEmail(e.target.value)}
                    placeholder="Email компании"
                    className={CONSOLE_INPUT_CLS}
                  />
                </div>
              )}

              {activeTable === 'companyEmployees' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  <select
                    required
                    value={assignUserId}
                    onChange={(e) => setAssignUserId(e.target.value)}
                    className={CONSOLE_SELECT_CLS}
                  >
                    <option value="">Выберите пользователя *</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.email})
                      </option>
                    ))}
                  </select>
                  <select
                    value={assignCompanyId}
                    onChange={(e) => setAssignCompanyId(e.target.value)}
                    className={CONSOLE_SELECT_CLS}
                  >
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={assignRole}
                    onChange={(e) => setAssignRole(e.target.value as EmployeeRole)}
                    className={CONSOLE_SELECT_CLS}
                  >
                    <option value="owner">Владелец</option>
                    <option value="representative">Представитель</option>
                    <option value="support">Техподдержка</option>
                  </select>
                  <select
                    value={assignScope}
                    onChange={(e) => setAssignScope(e.target.value as EmployeeScope)}
                    className={CONSOLE_SELECT_CLS}
                  >
                    <option value="all">Вся компания</option>
                    <option value="buildings">Дома</option>
                    <option value="apartments">Квартиры и жильцы</option>
                    <option value="tickets">Обращения</option>
                  </select>
                </div>
              )}

              {activeTable === 'buildings' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
                  <select
                    value={newBldCompanyId}
                    onChange={(e) => setNewBldCompanyId(e.target.value)}
                    className={CONSOLE_SELECT_CLS}
                  >
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={newBldName}
                    onChange={(e) => setNewBldName(e.target.value)}
                    placeholder="Название дома *"
                    className={CONSOLE_INPUT_CLS}
                  />
                  <input
                    type="text"
                    required
                    value={newBldAddress}
                    onChange={(e) => setNewBldAddress(e.target.value)}
                    placeholder="Адрес *"
                    className={CONSOLE_INPUT_CLS}
                  />
                  <input
                    type="text"
                    value={newBldDistrict}
                    onChange={(e) => setNewBldDistrict(e.target.value)}
                    placeholder="Район"
                    className={CONSOLE_INPUT_CLS}
                  />
                  <input
                    type="number"
                    min={1}
                    value={newBldFloors}
                    onChange={(e) => setNewBldFloors(Number(e.target.value))}
                    placeholder="Этажей"
                    className={`${CONSOLE_INPUT_CLS} font-mono`}
                  />
                  <input
                    type="number"
                    min={1}
                    value={newBldUnits}
                    onChange={(e) => setNewBldUnits(Number(e.target.value))}
                    placeholder="Квартир"
                    className={`${CONSOLE_INPUT_CLS} font-mono`}
                  />
                </div>
              )}

              {activeTable === 'residents' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  <input
                    type="text"
                    required
                    value={newResName}
                    onChange={(e) => setNewResName(e.target.value)}
                    placeholder="ФИО жильца *"
                    className={CONSOLE_INPUT_CLS}
                  />
                  <input
                    type="email"
                    required
                    value={newResEmail}
                    onChange={(e) => setNewResEmail(e.target.value)}
                    placeholder="Email *"
                    className={CONSOLE_INPUT_CLS}
                  />
                  <select
                    value={newResAptId}
                    onChange={(e) => setNewResAptId(e.target.value)}
                    className={`${CONSOLE_SELECT_CLS} font-mono`}
                  >
                    {apartments.map((a) => (
                      <option key={a.id} value={a.id}>
                        Кв. №{a.code}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={0}
                    value={newResRentVnd}
                    onChange={(e) => setNewResRentVnd(Number(e.target.value))}
                    placeholder="Ставка VND"
                    className={`${CONSOLE_INPUT_CLS} font-mono`}
                  />
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateRow(false)}
                  className="h-8 px-3 text-xs text-slate-300 bg-[#151C2B] border border-slate-700 cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  className="h-8 px-4 text-xs font-bold text-[#070B12] bg-amber-400 hover:bg-amber-300 cursor-pointer"
                >
                  Создать запись
                </button>
              </div>
            </form>
          )}

          {/* Active Table Data Grid */}
          <div className={`${CONSOLE_CARD_CLS} overflow-x-auto`}>
            {activeTable === 'users' && (
              <table className="w-full text-left text-xs min-w-[700px]">
                <thead className="bg-[#111726] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-semibold">ID / Имя</th>
                    <th className="px-4 py-3 font-semibold">Email / Тел.</th>
                    <th className="px-4 py-3 font-semibold">Провайдер</th>
                    <th className="px-4 py-3 font-semibold">Базовая роль</th>
                    <th className="px-4 py-3 font-semibold text-right">Действия</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {users
                    .filter((u) => !q || `${u.name} ${u.email} ${u.id}`.toLowerCase().includes(q))
                    .map((u) => (
                      <tr key={u.id} className="hover:bg-[#141B2B]">
                        <td className="px-4 py-3">
                          <div className="font-bold text-white">{u.name}</div>
                          <div className="text-[10px] font-mono text-slate-500">{u.id}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-slate-200">{u.email}</div>
                          <div className="text-[11px] text-slate-500 font-mono">{u.phone || '—'}</div>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-400">{u.authProvider}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 text-[10px] font-mono font-bold border ${
                              u.baseRole === 'admin'
                                ? 'bg-amber-400/15 text-amber-300 border-amber-400/40'
                                : 'bg-slate-800 text-slate-300 border-slate-700'
                            }`}
                          >
                            {u.baseRole.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => toggleUserBaseRole(u.id)}
                              className="px-2.5 py-1 text-[11px] font-semibold bg-[#151C2B] hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
                            >
                              {u.baseRole === 'admin' ? '→ user' : '→ admin'}
                            </button>
                            <button
                              type="button"
                              onClick={() => deletePlatformUser(u.id)}
                              className="p-1.5 text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                              aria-label="Удалить пользователя"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}

            {activeTable === 'companies' && (
              <table className="w-full text-left text-xs min-w-[700px]">
                <thead className="bg-[#111726] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Компания</th>
                    <th className="px-4 py-3 font-semibold">Tax ID / Город</th>
                    <th className="px-4 py-3 font-semibold">Контакты</th>
                    <th className="px-4 py-3 font-semibold">Статус</th>
                    <th className="px-4 py-3 font-semibold text-right">Удаление</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {companies
                    .filter((c) => !q || `${c.name} ${c.legalName} ${c.taxCode}`.toLowerCase().includes(q))
                    .map((c) => (
                      <tr key={c.id} className="hover:bg-[#141B2B]">
                        <td className="px-4 py-3">
                          <div className="font-bold text-white">{c.name}</div>
                          <div className="text-slate-400">{c.legalName}</div>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-300">
                          {c.taxCode || '—'} · {c.city}
                        </td>
                        <td className="px-4 py-3 text-slate-300">
                          {c.email} · {c.phone}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={c.status}
                            onChange={(e) => updateCompanyStatus(c.id, e.target.value as CompanyRecord['status'])}
                            className={CONSOLE_SELECT_CLS}
                          >
                            <option value="active">active</option>
                            <option value="pending">pending</option>
                            <option value="suspended">suspended</option>
                          </select>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => deleteCompany(c.id)}
                            className="p-1.5 text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                            aria-label="Удалить компанию"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}

            {activeTable === 'companyEmployees' && (
              <table className="w-full text-left text-xs min-w-[700px]">
                <thead className="bg-[#111726] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Сотрудник</th>
                    <th className="px-4 py-3 font-semibold">Компания</th>
                    <th className="px-4 py-3 font-semibold">Роль</th>
                    <th className="px-4 py-3 font-semibold">Область (Scope)</th>
                    <th className="px-4 py-3 font-semibold text-right">Отозвать</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {employees
                    .filter((e) => !q || `${e.userName} ${e.userEmail} ${e.role}`.toLowerCase().includes(q))
                    .map((e) => {
                      const cmp = companies.find((c) => c.id === e.companyId);
                      return (
                        <tr key={e.id} className="hover:bg-[#141B2B]">
                          <td className="px-4 py-3">
                            <div className="font-bold text-white">{e.userName}</div>
                            <div className="text-slate-400">{e.userEmail}</div>
                          </td>
                          <td className="px-4 py-3 text-slate-200">{cmp?.name || e.companyId}</td>
                          <td className="px-4 py-3">
                            <select
                              value={e.role}
                              onChange={(ev) => updateEmployeeRole(e.id, ev.target.value as EmployeeRole, e.scope)}
                              className={CONSOLE_SELECT_CLS}
                            >
                              <option value="owner">Владелец</option>
                              <option value="representative">Представитель</option>
                              <option value="support">Техподдержка</option>
                            </select>
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={e.scope}
                              onChange={(ev) => updateEmployeeRole(e.id, e.role, ev.target.value as EmployeeScope)}
                              className={CONSOLE_SELECT_CLS}
                            >
                              <option value="all">all</option>
                              <option value="buildings">buildings</option>
                              <option value="apartments">apartments</option>
                              <option value="tickets">tickets</option>
                            </select>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => removeEmployee(e.id)}
                              className="p-1.5 text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                              aria-label="Удалить сотрудника"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            )}

            {activeTable === 'buildings' && (
              <table className="w-full text-left text-xs min-w-[700px]">
                <thead className="bg-[#111726] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Дом</th>
                    <th className="px-4 py-3 font-semibold">Компания</th>
                    <th className="px-4 py-3 font-semibold">Адрес / Район</th>
                    <th className="px-4 py-3 font-semibold">Параметры</th>
                    <th className="px-4 py-3 font-semibold">Статус</th>
                    <th className="px-4 py-3 font-semibold text-right">Удалить</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {buildings
                    .filter((b) => !q || `${b.name} ${b.address} ${b.district}`.toLowerCase().includes(q))
                    .map((b) => {
                      const cmp = companies.find((c) => c.id === b.companyId);
                      return (
                        <tr key={b.id} className="hover:bg-[#141B2B]">
                          <td className="px-4 py-3 font-bold text-white">{b.name}</td>
                          <td className="px-4 py-3 text-slate-300">{cmp?.name || b.companyId}</td>
                          <td className="px-4 py-3 text-slate-300">
                            {b.address}, {b.district}
                          </td>
                          <td className="px-4 py-3 font-mono tabular-nums text-slate-400">
                            {b.floorsCount} эт. · {b.unitsCount} кв.
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={b.status}
                              onChange={(ev) => updateBuildingStatus(b.id, ev.target.value as BuildingEntity['status'])}
                              className={CONSOLE_SELECT_CLS}
                            >
                              <option value="active">active</option>
                              <option value="draft">draft</option>
                              <option value="maintenance">maintenance</option>
                            </select>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => deleteBuilding(b.id)}
                              className="p-1.5 text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            )}

            {activeTable === 'apartments' && (
              <table className="w-full text-left text-xs min-w-[700px]">
                <thead className="bg-[#111726] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Кв. / Название</th>
                    <th className="px-4 py-3 font-semibold">Этаж / м²</th>
                    <th className="px-4 py-3 font-semibold">Ставка (VND)</th>
                    <th className="px-4 py-3 font-semibold">Статус</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {apartments
                    .filter((a) => !q || `${a.code} ${a.title} ${a.status}`.toLowerCase().includes(q))
                    .map((a) => {
                      const baseVnd = a.priceMonthlyVnd ?? Math.round(a.priceMonthlyUsd * rates.vndPerUsd);
                      return (
                        <tr key={a.id} className="hover:bg-[#141B2B]">
                          <td className="px-4 py-3">
                            <span className="font-mono font-bold text-amber-300">№{a.code}</span>{' '}
                            <span className="text-white font-semibold">{a.title}</span>
                          </td>
                          <td className="px-4 py-3 font-mono tabular-nums text-slate-300">
                            {a.floor} эт. · {a.areaSqm} м²
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="number"
                              step={500000}
                              value={baseVnd}
                              onChange={(ev) => {
                                const v = Number(ev.target.value);
                                if (Number.isFinite(v) && v >= 0) {
                                  updateApartmentPriceVnd(a.id, v, rates.vndPerUsd);
                                }
                              }}
                              className="w-32 px-2 py-1 text-xs font-mono tabular-nums bg-[#0B0F18] border border-slate-700 text-slate-100"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={a.status}
                              onChange={(ev) => updateApartmentStatus(a.id, ev.target.value as ApartmentStatus)}
                              className={CONSOLE_SELECT_CLS}
                            >
                              <option value="available">available</option>
                              <option value="reserved">reserved</option>
                              <option value="occupied">occupied</option>
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            )}

            {activeTable === 'residents' && (
              <table className="w-full text-left text-xs min-w-[700px]">
                <thead className="bg-[#111726] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Жилец</th>
                    <th className="px-4 py-3 font-semibold">Кв.</th>
                    <th className="px-4 py-3 font-semibold">Срок</th>
                    <th className="px-4 py-3 font-semibold">Оплата</th>
                    <th className="px-4 py-3 font-semibold">Статус</th>
                    <th className="px-4 py-3 font-semibold text-right">Удалить</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {residents
                    .filter((r) => !q || `${r.fullName} ${r.email} ${r.apartmentCode}`.toLowerCase().includes(q))
                    .map((r) => (
                      <tr key={r.id} className="hover:bg-[#141B2B]">
                        <td className="px-4 py-3">
                          <div className="font-bold text-white">{r.fullName}</div>
                          <div className="text-slate-400">{r.email}</div>
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-amber-300">№{r.apartmentCode}</td>
                        <td className="px-4 py-3 font-mono text-slate-400">
                          {r.leaseStart} → {r.leaseEnd}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={r.paymentStatus}
                            onChange={(ev) =>
                              updateResidentPayment(r.id, ev.target.value as ResidentEntity['paymentStatus'])
                            }
                            className={CONSOLE_SELECT_CLS}
                          >
                            <option value="paid">paid</option>
                            <option value="due_soon">due_soon</option>
                            <option value="overdue">overdue</option>
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={r.status}
                            onChange={(ev) => updateResidentStatus(r.id, ev.target.value as ResidentEntity['status'])}
                            className={CONSOLE_SELECT_CLS}
                          >
                            <option value="active">active</option>
                            <option value="pending">pending</option>
                            <option value="moved_out">moved_out</option>
                          </select>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => deleteResident(r.id)}
                            className="p-1.5 text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}

            {activeTable === 'bookings' && (
              <table className="w-full text-left text-xs min-w-[650px]">
                <thead className="bg-[#111726] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Гость</th>
                    <th className="px-4 py-3 font-semibold">Кв.</th>
                    <th className="px-4 py-3 font-semibold">Даты</th>
                    <th className="px-4 py-3 font-semibold">Сумма USD</th>
                    <th className="px-4 py-3 font-semibold">Статус</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {bookings.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                        Записей бронирования пока нет.
                      </td>
                    </tr>
                  ) : (
                    bookings
                      .filter((b) => !q || `${b.guestName} ${b.apartmentCode} ${b.guestEmail}`.toLowerCase().includes(q))
                      .map((b) => (
                        <tr key={b.id} className="hover:bg-[#141B2B]">
                          <td className="px-4 py-3">
                            <div className="font-bold text-white">{b.guestName}</div>
                            <div className="text-slate-400">{b.guestEmail}</div>
                          </td>
                          <td className="px-4 py-3 font-mono font-bold text-amber-300">№{b.apartmentCode}</td>
                          <td className="px-4 py-3 font-mono text-slate-300">
                            {b.checkIn} → {b.checkOut}
                          </td>
                          <td className="px-4 py-3 font-mono tabular-nums text-emerald-400">${b.totalUsd}</td>
                          <td className="px-4 py-3 font-mono text-slate-300">{b.status}</td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            )}

            {activeTable === 'payments' && (
              <table className="w-full text-left text-xs min-w-[680px]">
                <thead className="bg-[#111726] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Дата</th>
                    <th className="px-4 py-3 font-semibold">Плательщик</th>
                    <th className="px-4 py-3 font-semibold">Кв.</th>
                    <th className="px-4 py-3 font-semibold">Тип / Способ</th>
                    <th className="px-4 py-3 font-semibold">Сумма USD</th>
                    <th className="px-4 py-3 font-semibold text-right">Статус</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {payments
                    .filter((p) => !q || `${p.tenantName} ${p.apartmentCode} ${p.type}`.toLowerCase().includes(q))
                    .map((p) => (
                      <tr key={p.id} className="hover:bg-[#141B2B]">
                        <td className="px-4 py-3 font-mono text-slate-400">{p.date}</td>
                        <td className="px-4 py-3 font-bold text-white">{p.tenantName}</td>
                        <td className="px-4 py-3 font-mono text-amber-300">№{p.apartmentCode}</td>
                        <td className="px-4 py-3 text-slate-300">
                          {p.type} · {p.method}
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-white">${p.amountUsd}</td>
                        <td className="px-4 py-3 text-right">
                          {p.status === 'completed' ? (
                            <span className="text-emerald-400 font-mono">completed</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => markPaymentCompleted(p.id)}
                              className="px-2.5 py-1 text-[11px] font-bold bg-amber-400 text-[#070B12] cursor-pointer"
                            >
                              Подтвердить
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}

            {activeTable === 'tickets' && (
              <table className="w-full text-left text-xs min-w-[680px]">
                <thead className="bg-[#111726] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Обращение</th>
                    <th className="px-4 py-3 font-semibold">Кв.</th>
                    <th className="px-4 py-3 font-semibold">Автор</th>
                    <th className="px-4 py-3 font-semibold">Статус</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {tickets
                    .filter((t) => !q || `${t.title} ${t.authorName} ${t.apartmentCode}`.toLowerCase().includes(q))
                    .map((t) => (
                      <tr key={t.id} className="hover:bg-[#141B2B]">
                        <td className="px-4 py-3">
                          <div className="font-bold text-white">{t.title}</div>
                          <div className="text-slate-400 line-clamp-1">{t.message}</div>
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-amber-300">№{t.apartmentCode}</td>
                        <td className="px-4 py-3 text-slate-300">{t.authorName}</td>
                        <td className="px-4 py-3">
                          <select
                            value={t.status}
                            onChange={(ev) => updateTicketStatus(t.id, ev.target.value as TicketStatus)}
                            className={CONSOLE_SELECT_CLS}
                          >
                            <option value="new">new</option>
                            <option value="in_progress">in_progress</option>
                            <option value="resolved">resolved</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}

            {activeTable === 'worldBiomes' && (
              <table className="w-full text-left text-xs min-w-[700px]">
                <thead className="bg-[#111726] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Key / Биом</th>
                    <th className="px-4 py-3 font-semibold">Текстура</th>
                    <th className="px-4 py-3 font-semibold">Палитра</th>
                    <th className="px-4 py-3 font-semibold">Zoom / Opacity</th>
                    <th className="px-4 py-3 font-semibold">По умолчанию</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {biomesRows
                    .filter((b) => !q || `${b.key} ${b.titleRu} ${b.textureKind}`.toLowerCase().includes(q))
                    .map((b) => (
                      <tr key={b.key} className="hover:bg-[#141B2B]">
                        <td className="px-4 py-3">
                          <div className="font-bold text-white">{b.titleRu}</div>
                          <div className="text-[10px] font-mono text-amber-300">{b.key}</div>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-300">{b.textureKind}</td>
                        <td className="px-4 py-3">
                          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-300">
                            <span className="w-3.5 h-3.5 border border-slate-600" style={{ backgroundColor: b.baseHex }} />
                            <span>{b.baseHex}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-slate-300">
                          z{b.minZoom} · {Math.round(b.maxOpacity * 100)}%
                        </td>
                        <td className="px-4 py-3 font-mono text-emerald-400">
                          {b.defaultEnabled ? 'ON' : 'OFF'}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}

            {activeTable === 'worldZones' && (
              <table className="w-full text-left text-xs min-w-[650px]">
                <thead className="bg-[#111726] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-semibold">ID / Район</th>
                    <th className="px-4 py-3 font-semibold">Вьетнамское название</th>
                    <th className="px-4 py-3 font-semibold">Цвет бейджа / Карты</th>
                    <th className="px-4 py-3 font-semibold">OSM Relation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {zonesRows
                    .filter((z) => !q || `${z.id} ${z.nameRu} ${z.nameVi}`.toLowerCase().includes(q))
                    .map((z) => (
                      <tr key={z.id} className="hover:bg-[#141B2B]">
                        <td className="px-4 py-3">
                          <div className="font-bold text-white">{z.nameRu}</div>
                          <div className="text-[10px] font-mono text-slate-500">{z.id}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-300">{z.nameVi}</td>
                        <td className="px-4 py-3">
                          <div className="inline-flex items-center gap-2 font-mono text-slate-200">
                            <span className="w-4 h-4 border border-white/30" style={{ backgroundColor: z.badgeHex }} />
                            <span>{z.badgeHex}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-400">{z.osmRelationId || '—'}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: INTERACTIVE RBAC PERMISSIONS MATRIX (5 ROLES × 12 TABLES)    */}
      {/* =================================================================== */}
      {tab === 'rbac' && (
        <div className="space-y-4">
          <div className={`${CONSOLE_CARD_CLS} p-4 flex flex-wrap items-center justify-between gap-3`}>
            <div className="flex flex-wrap items-center gap-1.5">
              {ALL_ROLES.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setSelectedRole(role)}
                  className={consoleSegBtnCls(selectedRole === role, 'amber')}
                >
                  {SYSTEM_ROLE_META[role].labelRu}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetRbacMatrix}
                className="h-8 px-3 bg-[#151C2B] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Сбросить</span>
              </button>
              <button
                type="button"
                disabled={rbacSyncBusy}
                onClick={() => void handleSyncRbac()}
                className="h-8 px-3.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-[#070B12] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <CloudUpload className="w-3.5 h-3.5" />
                <span>{rbacSyncBusy ? 'Синхронизация...' : 'Сохранить в Firestore'}</span>
              </button>
            </div>
          </div>

          {rbacSyncMsg && (
            <div
              className={`px-4 py-2.5 text-xs border ${
                rbacSyncMsg.ok
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                  : 'bg-amber-400/10 border-amber-400/40 text-amber-200'
              }`}
            >
              {rbacSyncMsg.text}
            </div>
          )}

          <div className={`${CONSOLE_CARD_CLS} overflow-x-auto`}>
            <table className="w-full text-left text-xs min-w-[720px]">
              <thead className="bg-[#111726] text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3 font-semibold">Таблица БД (12)</th>
                  <th className="px-3 py-3 font-semibold">Хранилище</th>
                  {ALL_ACTIONS.map((action) => (
                    <th key={action} className="px-3 py-3 font-semibold text-center font-mono">
                      {TABLE_ACTION_LABELS[action].short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {MANAGED_TABLES_CATALOG.map((tbl) => {
                  const rowPerms = rbacMatrix[selectedRole][tbl.id];
                  return (
                    <tr key={tbl.id} className="hover:bg-[#141B2B]">
                      <td className="px-4 py-3">
                        <div className="font-bold text-white">{tbl.labelRu}</div>
                        <div className="text-[10px] font-mono text-slate-500">{tbl.id}</div>
                      </td>
                      <td className="px-3 py-3 font-mono text-[11px] text-slate-400">{tbl.storage}</td>
                      {ALL_ACTIONS.map((action) => {
                        const enabled = rowPerms[action];
                        const locked =
                          selectedRole === 'admin' &&
                          tbl.id === 'rbacPolicies' &&
                          (action === 'read' || action === 'update');
                        return (
                          <td key={action} className="px-3 py-3 text-center">
                            <button
                              type="button"
                              disabled={locked}
                              onClick={() => toggleRbacPermission(selectedRole, tbl.id, action)}
                              title={
                                locked
                                  ? 'Защита от самоблокировки администратора'
                                  : `${selectedRole} → ${tbl.id} → ${TABLE_ACTION_LABELS[action].ru}`
                              }
                              className={`w-9 h-7 inline-flex items-center justify-center border font-mono text-[10px] font-bold transition-colors ${
                                locked
                                  ? 'bg-amber-400/20 border-amber-400/50 text-amber-300 cursor-not-allowed'
                                  : enabled
                                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300 hover:bg-emerald-500/30 cursor-pointer'
                                    : 'bg-[#0B0F18] border-slate-800 text-slate-600 hover:border-slate-600 cursor-pointer'
                              }`}
                            >
                              {enabled ? <Check className="w-3.5 h-3.5" /> : '—'}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: ROLE & COMPANY STAFF ASSIGNMENT CENTER                       */}
      {/* =================================================================== */}
      {tab === 'access' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form onSubmit={handleAssignStaff} className={`lg:col-span-4 ${CONSOLE_CARD_CLS} p-4 space-y-3 h-fit`}>
            <h2 className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Назначить роль в компании
            </h2>
            <label className="block space-y-1 text-[11px] text-slate-400">
              <span>Пользователь</span>
              <select
                required
                value={assignUserId}
                onChange={(e) => setAssignUserId(e.target.value)}
                className={`${CONSOLE_SELECT_CLS} w-full`}
              >
                <option value="">Выберите пользователя...</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-[11px] text-slate-400">
              <span>Компания</span>
              <select
                value={assignCompanyId}
                onChange={(e) => setAssignCompanyId(e.target.value)}
                className={`${CONSOLE_SELECT_CLS} w-full`}
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1 text-[11px] text-slate-400">
                <span>CRM Роль</span>
                <select
                  value={assignRole}
                  onChange={(e) => setAssignRole(e.target.value as EmployeeRole)}
                  className={`${CONSOLE_SELECT_CLS} w-full`}
                >
                  <option value="owner">Владелец</option>
                  <option value="representative">Представитель</option>
                  <option value="support">Техподдержка</option>
                </select>
              </label>
              <label className="block space-y-1 text-[11px] text-slate-400">
                <span>Область</span>
                <select
                  value={assignScope}
                  onChange={(e) => setAssignScope(e.target.value as EmployeeScope)}
                  className={`${CONSOLE_SELECT_CLS} w-full`}
                >
                  <option value="all">Вся компания</option>
                  <option value="buildings">Дома</option>
                  <option value="apartments">Квартиры</option>
                  <option value="tickets">Обращения</option>
                </select>
              </label>
            </div>
            <button
              type="submit"
              className="w-full h-9 bg-amber-400 hover:bg-amber-300 text-[#070B12] text-xs font-bold cursor-pointer"
            >
              Выдать доступ в CRM
            </button>
          </form>

          <div className="lg:col-span-8 space-y-3">
            <div className={`${CONSOLE_CARD_CLS} p-4 space-y-2.5`}>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Активные назначения сотрудников ({employees.length})
              </div>
              <div className="space-y-1.5">
                {employees.map((emp) => {
                  const cmp = companies.find((c) => c.id === emp.companyId);
                  return (
                    <div key={emp.id} className={CONSOLE_ROW_CLS}>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white">{emp.userName}</div>
                        <div className="text-[11px] text-slate-400">
                          {emp.userEmail} · {cmp?.name || emp.companyId}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`px-2 py-0.5 text-[10px] font-semibold border ${EMPLOYEE_ROLE_LABELS[emp.role].badge}`}>
                          {EMPLOYEE_ROLE_LABELS[emp.role].ru}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {EMPLOYEE_SCOPE_LABELS[emp.scope].ru}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeEmployee(emp.id)}
                          className="p-1.5 text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                          aria-label="Отозвать доступ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 4: RUST WORLD ENGINE TABLES & ALTITUDE FLY-IN LOD               */}
      {/* =================================================================== */}
      {tab === 'engine' && (
        <div className="space-y-4">
          <div className={`${CONSOLE_CARD_CLS} p-4 flex flex-wrap items-center justify-between gap-3`}>
            <div>
              <div className="text-xs font-bold text-white">
                Rust Engine Registry · <span className="font-mono text-amber-300">/api/v1/engine/config</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Источник: <span className="font-mono text-emerald-400">{engineConfig?.source || 'engine-local-fallback'}</span> ·
                Altitude LOD: z{lodProfile.farZoom} ({Math.round(lodProfile.zoneFarOpacity * 100)}%) → z{lodProfile.groundZoom} ({Math.round(lodProfile.zoneGroundOpacity * 100)}%)
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadEngineConfig()}
              disabled={engineLoading}
              className="h-9 px-3 bg-[#151C2B] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${engineLoading ? 'animate-spin' : ''}`} />
              <span>Обновить из Rust API</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section className={`${CONSOLE_CARD_CLS} p-4 space-y-2.5`}>
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Таблица биомов ({biomesRows.length})
              </h3>
              <div className="space-y-1.5">
                {biomesRows.map((b) => (
                  <div key={b.key} className={CONSOLE_ROW_CLS}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-4 h-4 shrink-0 border border-white/25"
                        style={{ backgroundColor: b.baseHex }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{b.titleRu}</div>
                        <div className="text-[10px] font-mono text-slate-400 truncate">{b.key}</div>
                      </div>
                    </div>
                    <div className="font-mono text-[11px] text-slate-300 shrink-0">
                      z{b.minZoom} · {Math.round(b.maxOpacity * 100)}%
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className={`${CONSOLE_CARD_CLS} p-4 space-y-2.5`}>
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Таблица округов Дананга ({zonesRows.length})
              </h3>
              <div className="space-y-1.5">
                {zonesRows.map((z) => (
                  <div key={z.id} className={CONSOLE_ROW_CLS}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-4 h-4 shrink-0 border border-white/25"
                        style={{ backgroundColor: z.badgeHex }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{z.nameRu}</div>
                        <div className="text-[10px] text-slate-400 truncate">{z.nameVi}</div>
                      </div>
                    </div>
                    <div className="font-mono text-[11px] text-slate-300 shrink-0">{z.badgeHex}</div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 5: CHRONOLOGICAL SECURITY AUDIT LOG & RULES CHECKLIST           */}
      {/* =================================================================== */}
      {tab === 'audit' && (
        <div className="space-y-4">
          <div className={`${CONSOLE_CARD_CLS} p-3 flex flex-wrap items-center justify-between gap-2`}>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'rbac', 'create', 'update', 'delete', 'role', 'export'] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setAuditFilter(kind)}
                  className={consoleSegBtnCls(auditFilter === kind, 'amber')}
                >
                  {kind === 'all' ? 'Все события' : kind.toUpperCase()}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={clearAuditLogs}
              className="h-8 px-3 bg-[#151C2B] hover:bg-rose-500/20 border border-slate-700 text-xs text-slate-300 hover:text-rose-200 cursor-pointer"
            >
              Очистить журнал
            </button>
          </div>

          <div className={`${CONSOLE_CARD_CLS} divide-y divide-slate-800/80`}>
            {filteredAuditLogs.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">Записей аудита по выбранному фильтру нет.</div>
            ) : (
              filteredAuditLogs.map((entry) => (
                <div key={entry.id} className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#141B2B]">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-amber-400/15 text-amber-300 border border-amber-400/35">
                        {entry.action.toUpperCase()}
                      </span>
                      <span className="text-[11px] font-mono text-sky-300">{entry.table}</span>
                      <span className="text-[11px] text-slate-500">· {entry.actor}</span>
                    </div>
                    <div className="text-xs text-slate-200">{entry.summary}</div>
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500 shrink-0">{entry.timestamp}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </ConsoleWorkspaceShell>
  );
}
