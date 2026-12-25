import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  createDefaultRbacMatrix,
  type AdminAuditEntry,
  type BaseUserRole,
  type BuildingEntity,
  type CompanyEmployeeRecord,
  type CompanyRecord,
  type CrmAssignment,
  type EmployeeRole,
  type EmployeeScope,
  type ManagedTableId,
  type PlatformUser,
  type RbacPolicyMatrix,
  type ResidentEntity,
  type SystemRole,
  type TablePermissionAction,
} from '@/src/entities/organization/model/types';
import { LE_AM_178_BUILDING, INITIAL_TENANTS } from '@/src/entities/building/model/leAm178';
import { useAccount } from '@/src/app/providers/AccountProvider';
import { useFirebaseAuth } from '@/src/app/providers/FirebaseAuthProvider';
import { db as firestoreDb, isFirebaseConfigured } from '@/src/shared/lib/firebase/client';
import { generateId } from '@/src/shared/lib/format';

const STORAGE_KEY = 'le_am_platform_db_v2';

interface PlatformDbState {
  users: PlatformUser[];
  companies: CompanyRecord[];
  employees: CompanyEmployeeRecord[];
  buildings: BuildingEntity[];
  residents: ResidentEntity[];
  crmAssignments: CrmAssignment[];
  activeCompanyId: string;
  rbacMatrix: RbacPolicyMatrix;
  auditLogs: AdminAuditEntry[];
}

const DEFAULT_COMPANY_ID = 'cmp-leam-danang';
const DEFAULT_BUILDING_ID = LE_AM_178_BUILDING.id;

function nowIsoShort(): string {
  const d = new Date();
  return `${d.toISOString().slice(0, 10)} ${d.toTimeString().slice(0, 8)}`;
}

function seedInitialPlatformDb(): PlatformDbState {
  const users: PlatformUser[] = [
    {
      id: 'usr-owner-1',
      name: 'Алексей Медведев',
      email: 'medvedev.vue@gmail.com',
      phone: '+84 236 390 1780',
      authProvider: 'google',
      baseRole: 'admin',
      createdAt: '2025-11-01',
    },
    {
      id: 'usr-rep-1',
      name: 'Nguyễn Minh Trang',
      email: 'trang.manager@leam178.vn',
      phone: '+84 905 224 890',
      authProvider: 'email',
      baseRole: 'user',
      createdAt: '2026-01-10',
    },
    {
      id: 'usr-sup-1',
      name: 'Дмитрий Орлов',
      email: 'support@leam178.vn',
      phone: '+84 905 771 312',
      authProvider: 'telegram',
      baseRole: 'user',
      createdAt: '2026-02-14',
    },
    ...INITIAL_TENANTS.map((t, i) => ({
      id: `usr-ten-${i + 1}`,
      name: t.fullName,
      email: t.email,
      phone: t.phone,
      authProvider: (i % 2 === 0 ? 'email' : 'google') as 'email' | 'google',
      baseRole: 'user' as BaseUserRole,
      createdAt: t.leaseStart,
    })),
  ];

  const companies: CompanyRecord[] = [
    {
      id: DEFAULT_COMPANY_ID,
      name: 'Lê Am Property',
      legalName: 'Công ty TNHH Quản lý BĐS Lê Am Đà Nẵng',
      taxCode: '0402198472',
      ownerUserId: 'usr-owner-1',
      city: 'Дананг, Вьетнам',
      email: LE_AM_178_BUILDING.contactEmail,
      phone: LE_AM_178_BUILDING.contactPhone,
      status: 'active',
      createdAt: '2025-11-01',
    },
  ];

  const employees: CompanyEmployeeRecord[] = [
    {
      id: 'emp-1',
      companyId: DEFAULT_COMPANY_ID,
      userId: 'usr-owner-1',
      userName: 'Алексей Медведев',
      userEmail: 'medvedev.vue@gmail.com',
      role: 'owner',
      scope: 'all',
      buildingIds: [DEFAULT_BUILDING_ID],
      status: 'active',
      addedAt: '2025-11-01',
    },
    {
      id: 'emp-2',
      companyId: DEFAULT_COMPANY_ID,
      userId: 'usr-rep-1',
      userName: 'Nguyễn Minh Trang',
      userEmail: 'trang.manager@leam178.vn',
      role: 'representative',
      scope: 'apartments',
      buildingIds: [DEFAULT_BUILDING_ID],
      status: 'active',
      addedAt: '2026-01-10',
    },
    {
      id: 'emp-3',
      companyId: DEFAULT_COMPANY_ID,
      userId: 'usr-sup-1',
      userName: 'Дмитрий Орлов',
      userEmail: 'support@leam178.vn',
      role: 'support',
      scope: 'tickets',
      buildingIds: [DEFAULT_BUILDING_ID],
      status: 'active',
      addedAt: '2026-02-14',
    },
  ];

  const buildings: BuildingEntity[] = [
    {
      id: DEFAULT_BUILDING_ID,
      companyId: DEFAULT_COMPANY_ID,
      name: LE_AM_178_BUILDING.name,
      address: LE_AM_178_BUILDING.address,
      district: LE_AM_178_BUILDING.district,
      city: LE_AM_178_BUILDING.city,
      floorsCount: LE_AM_178_BUILDING.floorsCount,
      unitsCount: 10,
      yearBuilt: LE_AM_178_BUILDING.yearBuilt,
      status: 'active',
    },
  ];

  const residents: ResidentEntity[] = INITIAL_TENANTS.map((t, i) => ({
    id: t.id,
    userId: `usr-ten-${i + 1}`,
    companyId: DEFAULT_COMPANY_ID,
    buildingId: DEFAULT_BUILDING_ID,
    apartmentId: t.apartmentId,
    apartmentCode: t.apartmentCode,
    fullName: t.fullName,
    email: t.email,
    phone: t.phone,
    leaseStart: t.leaseStart,
    leaseEnd: t.leaseEnd,
    monthlyRentVnd: Math.round(t.monthlyRentUsd * 25400),
    monthlyRentUsd: t.monthlyRentUsd,
    paymentStatus: t.paymentStatus,
    depositStatus: t.depositStatus,
    status: 'active',
  }));

  const crmAssignments: CrmAssignment[] = [
    { ticketId: 'tkt-1', companyId: DEFAULT_COMPANY_ID, buildingId: DEFAULT_BUILDING_ID, assigneeEmployeeId: 'emp-3' },
    { ticketId: 'tkt-2', companyId: DEFAULT_COMPANY_ID, buildingId: DEFAULT_BUILDING_ID, assigneeEmployeeId: 'emp-2' },
    { ticketId: 'tkt-3', companyId: DEFAULT_COMPANY_ID, buildingId: DEFAULT_BUILDING_ID, assigneeEmployeeId: 'emp-3' },
  ];

  const auditLogs: AdminAuditEntry[] = [
    {
      id: 'aud-init-1',
      timestamp: '2026-03-01 09:00:00',
      actor: 'system',
      action: 'rbac',
      table: 'rbacPolicies',
      targetId: 'default-matrix',
      summary: 'Инициализирована ролевая матрица RBAC (5 ролей × 12 таблиц).',
    },
  ];

  return {
    users,
    companies,
    employees,
    buildings,
    residents,
    crmAssignments,
    activeCompanyId: DEFAULT_COMPANY_ID,
    rbacMatrix: createDefaultRbacMatrix(),
    auditLogs,
  };
}

function mergeRbacMatrix(raw: unknown): RbacPolicyMatrix {
  const base = createDefaultRbacMatrix();
  if (!raw || typeof raw !== 'object') return base;
  const src = raw as Partial<RbacPolicyMatrix>;
  (Object.keys(base) as SystemRole[]).forEach((role) => {
    const roleSrc = src[role];
    if (!roleSrc || typeof roleSrc !== 'object') return;
    (Object.keys(base[role]) as ManagedTableId[]).forEach((tbl) => {
      const cell = roleSrc[tbl];
      if (!cell || typeof cell !== 'object') return;
      base[role][tbl] = {
        read: Boolean(cell.read),
        create: Boolean(cell.create),
        update: Boolean(cell.update),
        delete: Boolean(cell.delete),
        export: Boolean(cell.export),
      };
    });
  });
  return base;
}

function loadPlatformDb(): PlatformDbState {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem('le_am_platform_db_v1');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PlatformDbState>;
      if (Array.isArray(parsed.users) && Array.isArray(parsed.companies) && parsed.companies.length > 0) {
        return {
          users: parsed.users,
          companies: parsed.companies,
          employees: Array.isArray(parsed.employees) ? parsed.employees : [],
          buildings: Array.isArray(parsed.buildings) ? parsed.buildings : [],
          residents: Array.isArray(parsed.residents) ? parsed.residents : [],
          crmAssignments: Array.isArray(parsed.crmAssignments) ? parsed.crmAssignments : [],
          activeCompanyId: parsed.activeCompanyId || parsed.companies[0].id,
          rbacMatrix: mergeRbacMatrix(parsed.rbacMatrix),
          auditLogs: Array.isArray(parsed.auditLogs) && parsed.auditLogs.length > 0
            ? parsed.auditLogs.slice(0, 120)
            : seedInitialPlatformDb().auditLogs,
        };
      }
    }
  } catch {
    // Fallback to seed data
  }
  return seedInitialPlatformDb();
}

export interface CreatePlatformUserInput {
  name: string;
  email: string;
  phone: string;
  authProvider: PlatformUser['authProvider'];
  baseRole: BaseUserRole;
}

export interface RegisterCompanyInput {
  name: string;
  legalName: string;
  taxCode: string;
  city: string;
  email: string;
  phone: string;
}

export interface AddEmployeeInput {
  companyId: string;
  userName: string;
  userEmail: string;
  role: EmployeeRole;
  scope: EmployeeScope;
  buildingIds: string[];
}

export interface AddBuildingInput {
  companyId: string;
  name: string;
  address: string;
  district: string;
  city: string;
  floorsCount: number;
  unitsCount: number;
  yearBuilt: number;
}

export interface AddResidentInput {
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
  vndPerUsd: number;
}

interface AdminSessionState {
  checked: boolean;
  setupMode: 'env' | 'claimed' | 'unclaimed';
  configuredLoginHint: string | null;
  authenticated: boolean;
  login: string | null;
}

interface PlatformStoreValue {
  users: PlatformUser[];
  companies: CompanyRecord[];
  employees: CompanyEmployeeRecord[];
  buildings: BuildingEntity[];
  residents: ResidentEntity[];
  crmAssignments: CrmAssignment[];
  activeCompanyId: string;
  setActiveCompanyId: (companyId: string) => void;
  // RBAC & Audit
  rbacMatrix: RbacPolicyMatrix;
  auditLogs: AdminAuditEntry[];
  toggleRbacPermission: (role: SystemRole, table: ManagedTableId, action: TablePermissionAction) => void;
  resetRbacMatrix: () => void;
  canRolePerform: (role: SystemRole, table: ManagedTableId, action: TablePermissionAction) => boolean;
  syncRbacToFirestore: () => Promise<{ ok: boolean; message: string }>;
  appendAuditLog: (
    action: AdminAuditEntry['action'],
    table: AdminAuditEntry['table'],
    targetId: string,
    summary: string,
  ) => void;
  clearAuditLogs: () => void;
  // Role helpers
  myMemberships: CompanyEmployeeRecord[];
  myCompanies: CompanyRecord[];
  isAnyEmployee: boolean;
  getMyRoleInCompany: (companyId: string) => EmployeeRole | null;
  getMyResidentRecord: () => ResidentEntity | null;
  // Full CRUD Mutations
  createPlatformUser: (input: CreatePlatformUserInput) => PlatformUser;
  updatePlatformUser: (userId: string, patch: Partial<Omit<PlatformUser, 'id'>>) => void;
  deletePlatformUser: (userId: string) => void;
  registerCompany: (input: RegisterCompanyInput) => CompanyRecord;
  updateCompanyStatus: (companyId: string, status: CompanyRecord['status']) => void;
  deleteCompany: (companyId: string) => void;
  toggleUserBaseRole: (userId: string) => void;
  addEmployee: (input: AddEmployeeInput) => CompanyEmployeeRecord;
  updateEmployeeRole: (employeeId: string, role: EmployeeRole, scope: EmployeeScope) => void;
  removeEmployee: (employeeId: string) => void;
  addBuilding: (input: AddBuildingInput) => BuildingEntity;
  updateBuildingStatus: (buildingId: string, status: BuildingEntity['status']) => void;
  deleteBuilding: (buildingId: string) => void;
  addResident: (input: AddResidentInput) => ResidentEntity;
  updateResidentPayment: (residentId: string, paymentStatus: ResidentEntity['paymentStatus']) => void;
  updateResidentStatus: (residentId: string, status: ResidentEntity['status']) => void;
  deleteResident: (residentId: string) => void;
  assignTicketEmployee: (ticketId: string, companyId: string, buildingId: string, assigneeEmployeeId?: string) => void;
  // Admin Console Auth
  adminSession: AdminSessionState;
  refreshAdminStatus: () => Promise<void>;
  bootstrapAdmin: (login: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  loginAdmin: (login: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => Promise<void>;
}

const PlatformContext = createContext<PlatformStoreValue | null>(null);

export function PlatformStoreProvider({ children }: { children: ReactNode }) {
  const { account } = useAccount();
  const { isAdmin: isFirebaseAdmin, user: firebaseUser } = useFirebaseAuth();
  const [db, setDb] = useState<PlatformDbState>(loadPlatformDb);
  const [adminSession, setAdminSession] = useState<AdminSessionState>({
    checked: false,
    setupMode: 'unclaimed',
    configuredLoginHint: null,
    authenticated: false,
    login: null,
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore quota errors
    }
  }, [db]);

  const currentActor = adminSession.login || account?.email || account?.displayName || 'operator';

  const appendAuditLog = useCallback(
    (
      action: AdminAuditEntry['action'],
      table: AdminAuditEntry['table'],
      targetId: string,
      summary: string,
    ) => {
      const entry: AdminAuditEntry = {
        id: generateId('aud'),
        timestamp: nowIsoShort(),
        actor: currentActor,
        action,
        table,
        targetId,
        summary,
      };
      setDb((prev) => ({
        ...prev,
        auditLogs: [entry, ...prev.auditLogs].slice(0, 120),
      }));

      if (isFirebaseConfigured && isFirebaseAdmin && firebaseUser && firestoreDb) {
        void setDoc(doc(firestoreDb, 'auditLogs', entry.id), {
          id: entry.id,
          actor: entry.actor.slice(0, 120),
          action: entry.action,
          table: entry.table,
          targetId: entry.targetId.slice(0, 120),
          summary: entry.summary.slice(0, 300),
          createdAt: serverTimestamp(),
        }).catch(() => undefined);
      }
    },
    [currentActor, firebaseUser, isFirebaseAdmin],
  );

  // Automatically register/sync current logged-in user into normalized `users` table
  useEffect(() => {
    if (!account) return;
    setDb((prev) => {
      const emailLower = (account.email || '').toLowerCase();
      const existingIdx = prev.users.findIndex(
        (u) => u.id === account.uid || (emailLower && u.email.toLowerCase() === emailLower),
      );
      if (existingIdx >= 0) {
        const existing = prev.users[existingIdx];
        if (existing.name === account.displayName && (!account.phone || existing.phone === account.phone)) {
          return prev;
        }
        const nextUsers = [...prev.users];
        nextUsers[existingIdx] = {
          ...existing,
          name: account.displayName || existing.name,
          phone: account.phone || existing.phone,
        };
        return { ...prev, users: nextUsers };
      }
      const created: PlatformUser = {
        id: account.uid,
        name: account.displayName,
        email: account.email || `${account.username || account.uid}@telegram.local`,
        phone: account.phone || '',
        authProvider: account.provider,
        baseRole: emailLower === 'medvedev.vue@gmail.com' ? 'admin' : 'user',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      return { ...prev, users: [created, ...prev.users] };
    });
  }, [account]);

  const refreshAdminStatus = useCallback(async () => {
    try {
      const resp = await fetch('/api/admin/status', { credentials: 'include' });
      if (!resp.ok) return;
      const data = (await resp.json()) as {
        setupMode: 'env' | 'claimed' | 'unclaimed';
        configuredLoginHint: string | null;
        authenticated: boolean;
        login: string | null;
      };
      setAdminSession({
        checked: true,
        setupMode: data.setupMode,
        configuredLoginHint: data.configuredLoginHint,
        authenticated: data.authenticated,
        login: data.login,
      });
    } catch {
      setAdminSession((prev) => ({ ...prev, checked: true }));
    }
  }, []);

  useEffect(() => {
    void refreshAdminStatus();
  }, [refreshAdminStatus]);

  const bootstrapAdmin = useCallback(async (login: string, password: string) => {
    try {
      const resp = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login, password }),
      });
      const data = (await resp.json()) as { authenticated?: boolean; login?: string; error?: string };
      if (!resp.ok || !data.authenticated) {
        return { ok: false, error: data.error || 'Не удалось создать администратора.' };
      }
      setAdminSession({
        checked: true,
        setupMode: 'claimed',
        configuredLoginHint: data.login || login,
        authenticated: true,
        login: data.login || login,
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Ошибка соединения с сервером.' };
    }
  }, []);

  const loginAdmin = useCallback(async (login: string, password: string) => {
    try {
      const resp = await fetch('/api/admin/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login, password }),
      });
      const data = (await resp.json()) as { authenticated?: boolean; login?: string; error?: string };
      if (!resp.ok || !data.authenticated) {
        return { ok: false, error: data.error || 'Неверный логин или пароль.' };
      }
      setAdminSession((prev) => ({
        ...prev,
        checked: true,
        authenticated: true,
        login: data.login || login,
      }));
      return { ok: true };
    } catch {
      return { ok: false, error: 'Ошибка соединения с сервером.' };
    }
  }, []);

  const logoutAdmin = useCallback(async () => {
    await fetch('/api/admin/logout', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    }).catch(() => undefined);
    setAdminSession((prev) => ({ ...prev, authenticated: false, login: null }));
  }, []);

  // Resolve current user's memberships in `companyEmployees`
  const myMemberships = useMemo(() => {
    if (adminSession.authenticated) {
      return db.companies.map<CompanyEmployeeRecord>((c) => ({
        id: `adm-${c.id}`,
        companyId: c.id,
        userId: 'admin',
        userName: adminSession.login || 'Admin',
        userEmail: '',
        role: 'owner',
        scope: 'all',
        buildingIds: db.buildings.filter((b) => b.companyId === c.id).map((b) => b.id),
        status: 'active',
        addedAt: c.createdAt,
      }));
    }
    if (!account) return [];
    const emailLower = (account.email || '').toLowerCase();
    return db.employees.filter(
      (e) =>
        e.status === 'active' &&
        (e.userId === account.uid || (emailLower && e.userEmail.toLowerCase() === emailLower)),
    );
  }, [account, adminSession, db.companies, db.employees, db.buildings]);

  const myCompanies = useMemo(() => {
    const ids = new Set(myMemberships.map((m) => m.companyId));
    return db.companies.filter((c) => ids.has(c.id));
  }, [db.companies, myMemberships]);

  const getMyRoleInCompany = useCallback(
    (companyId: string): EmployeeRole | null => {
      if (adminSession.authenticated) return 'owner';
      const found = myMemberships.find((m) => m.companyId === companyId);
      return found ? found.role : null;
    },
    [adminSession.authenticated, myMemberships],
  );

  const getMyResidentRecord = useCallback((): ResidentEntity | null => {
    if (!account) return null;
    const emailLower = (account.email || '').toLowerCase();
    return (
      db.residents.find(
        (r) =>
          r.status === 'active' &&
          (r.userId === account.uid || (emailLower && r.email.toLowerCase() === emailLower)),
      ) ?? null
    );
  }, [account, db.residents]);

  const setActiveCompanyId = useCallback((companyId: string) => {
    setDb((prev) => ({ ...prev, activeCompanyId: companyId }));
  }, []);

  // RBAC Policy Actions
  const toggleRbacPermission = useCallback(
    (role: SystemRole, table: ManagedTableId, action: TablePermissionAction) => {
      // Safeguard: never allow locking admin out of rbacPolicies read/update
      if (role === 'admin' && table === 'rbacPolicies' && (action === 'read' || action === 'update')) {
        return;
      }
      let nextVal = false;
      setDb((prev) => {
        const cur = prev.rbacMatrix[role][table][action];
        nextVal = !cur;
        return {
          ...prev,
          rbacMatrix: {
            ...prev.rbacMatrix,
            [role]: {
              ...prev.rbacMatrix[role],
              [table]: {
                ...prev.rbacMatrix[role][table],
                [action]: nextVal,
              },
            },
          },
        };
      });
      appendAuditLog(
        'rbac',
        'rbacPolicies',
        `${role}:${table}:${action}`,
        `Роль "${role}" → таблица "${table}" · право ${action.toUpperCase()} = ${nextVal ? 'РАЗРЕШЕНО' : 'ЗАПРЕЩЕНО'}`,
      );
    },
    [appendAuditLog],
  );

  const resetRbacMatrix = useCallback(() => {
    setDb((prev) => ({
      ...prev,
      rbacMatrix: createDefaultRbacMatrix(),
    }));
    appendAuditLog('rbac', 'rbacPolicies', 'reset', 'Сброс матрицы прав RBAC к заводскому стандарту.');
  }, [appendAuditLog]);

  const canRolePerform = useCallback(
    (role: SystemRole, table: ManagedTableId, action: TablePermissionAction): boolean => {
      return Boolean(db.rbacMatrix[role]?.[table]?.[action]);
    },
    [db.rbacMatrix],
  );

  const syncRbacToFirestore = useCallback(async (): Promise<{ ok: boolean; message: string }> => {
    if (!isFirebaseConfigured || !firestoreDb) {
      return { ok: false, message: 'Firebase не сконфигурирован — матрица сохранена локально.' };
    }
    if (!isFirebaseAdmin || !firebaseUser) {
      return {
        ok: false,
        message: 'Для облачной синхронизации войдите через Google-аккаунт администратора (medvedev.vue@gmail.com). Локально изменения уже активны.',
      };
    }
    try {
      const roles = Object.keys(db.rbacMatrix) as SystemRole[];
      await Promise.all(
        roles.map((roleId) =>
          setDoc(doc(firestoreDb, 'rbacPolicies', roleId), {
            roleId,
            updatedBy: firebaseUser.uid,
            updatedAt: serverTimestamp(),
            tablesCount: Object.keys(db.rbacMatrix[roleId]).length,
            permissions: db.rbacMatrix[roleId],
          }),
        ),
      );
      appendAuditLog('rbac', 'rbacPolicies', 'firestore-sync', 'Матрица прав RBAC синхронизирована в Cloud Firestore.');
      return { ok: true, message: 'Матрица RBAC сохранена в Cloud Firestore (/rbacPolicies).' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Ошибка записи Firestore';
      return { ok: false, message: `Не удалось записать в Firestore: ${msg}` };
    }
  }, [appendAuditLog, db.rbacMatrix, firebaseUser, isFirebaseAdmin]);

  const clearAuditLogs = useCallback(() => {
    setDb((prev) => ({ ...prev, auditLogs: [] }));
  }, []);

  // Platform Users CRUD
  const createPlatformUser = useCallback(
    (input: CreatePlatformUserInput): PlatformUser => {
      const user: PlatformUser = {
        id: generateId('usr'),
        name: input.name.trim(),
        email: input.email.trim(),
        phone: input.phone.trim(),
        authProvider: input.authProvider,
        baseRole: input.baseRole,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setDb((prev) => ({ ...prev, users: [user, ...prev.users] }));
      appendAuditLog('create', 'users', user.id, `Создан пользователь ${user.name} (${user.email}) · роль ${user.baseRole}`);
      return user;
    },
    [appendAuditLog],
  );

  const updatePlatformUser = useCallback(
    (userId: string, patch: Partial<Omit<PlatformUser, 'id'>>) => {
      setDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, ...patch } : u)),
      }));
      appendAuditLog('update', 'users', userId, `Обновлены поля пользователя ${userId}: ${Object.keys(patch).join(', ')}`);
    },
    [appendAuditLog],
  );

  const deletePlatformUser = useCallback(
    (userId: string) => {
      setDb((prev) => ({
        ...prev,
        users: prev.users.filter((u) => u.id !== userId),
        employees: prev.employees.filter((e) => e.userId !== userId),
      }));
      appendAuditLog('delete', 'users', userId, `Удалён пользователь ${userId} и связанные назначения сотрудников.`);
    },
    [appendAuditLog],
  );

  const registerCompany = useCallback(
    (input: RegisterCompanyInput): CompanyRecord => {
      const today = new Date().toISOString().slice(0, 10);
      const companyId = generateId('cmp');
      const ownerId = account?.uid || 'usr-owner-1';
      const ownerName = account?.displayName || 'Владелец';
      const ownerEmail = account?.email || input.email.trim();

      const company: CompanyRecord = {
        id: companyId,
        name: input.name.trim(),
        legalName: input.legalName.trim() || input.name.trim(),
        taxCode: input.taxCode.trim(),
        ownerUserId: ownerId,
        city: input.city.trim() || 'Дананг, Вьетнам',
        email: input.email.trim() || ownerEmail,
        phone: input.phone.trim(),
        status: 'active',
        createdAt: today,
      };

      const ownerEmp: CompanyEmployeeRecord = {
        id: generateId('emp'),
        companyId,
        userId: ownerId,
        userName: ownerName,
        userEmail: ownerEmail,
        role: 'owner',
        scope: 'all',
        buildingIds: [],
        status: 'active',
        addedAt: today,
      };

      setDb((prev) => ({
        ...prev,
        companies: [company, ...prev.companies],
        employees: [ownerEmp, ...prev.employees],
        activeCompanyId: companyId,
      }));
      appendAuditLog('create', 'companies', company.id, `Зарегистрирована компания "${company.name}"`);
      return company;
    },
    [account, appendAuditLog],
  );

  const updateCompanyStatus = useCallback(
    (companyId: string, status: CompanyRecord['status']) => {
      setDb((prev) => ({
        ...prev,
        companies: prev.companies.map((c) => (c.id === companyId ? { ...c, status } : c)),
      }));
      appendAuditLog('update', 'companies', companyId, `Статус компании ${companyId} → ${status}`);
    },
    [appendAuditLog],
  );

  const deleteCompany = useCallback(
    (companyId: string) => {
      setDb((prev) => ({
        ...prev,
        companies: prev.companies.filter((c) => c.id !== companyId),
        employees: prev.employees.filter((e) => e.companyId !== companyId),
      }));
      appendAuditLog('delete', 'companies', companyId, `Удалена компания ${companyId}`);
    },
    [appendAuditLog],
  );

  const toggleUserBaseRole = useCallback(
    (userId: string) => {
      let nextRole: BaseUserRole = 'user';
      setDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => {
          if (u.id !== userId) return u;
          nextRole = u.baseRole === 'admin' ? 'user' : 'admin';
          return { ...u, baseRole: nextRole };
        }),
      }));
      appendAuditLog('role', 'users', userId, `Базовая роль пользователя ${userId} → ${nextRole}`);
    },
    [appendAuditLog],
  );

  const addEmployee = useCallback(
    (input: AddEmployeeInput): CompanyEmployeeRecord => {
      const emailLower = input.userEmail.trim().toLowerCase();
      const today = new Date().toISOString().slice(0, 10);
      let resolvedUserId = generateId('usr');
      let resolvedName = input.userName.trim() || emailLower.split('@')[0] || 'Сотрудник';

      const matchedUser = db.users.find((u) => u.email.toLowerCase() === emailLower);
      if (matchedUser) {
        resolvedUserId = matchedUser.id;
        resolvedName = input.userName.trim() || matchedUser.name;
      }

      const emp: CompanyEmployeeRecord = {
        id: generateId('emp'),
        companyId: input.companyId,
        userId: resolvedUserId,
        userName: resolvedName,
        userEmail: input.userEmail.trim(),
        role: input.role,
        scope: input.scope,
        buildingIds: input.buildingIds,
        status: 'active',
        addedAt: today,
      };

      setDb((prev) => {
        const nextUsers = matchedUser
          ? prev.users
          : [
              {
                id: resolvedUserId,
                name: resolvedName,
                email: input.userEmail.trim(),
                phone: '',
                authProvider: 'email' as const,
                baseRole: 'user' as BaseUserRole,
                createdAt: today,
              },
              ...prev.users,
            ];
        return {
          ...prev,
          users: nextUsers,
          employees: [emp, ...prev.employees],
        };
      });
      appendAuditLog('create', 'companyEmployees', emp.id, `Назначен сотрудник ${emp.userName} (${emp.role}/${emp.scope})`);
      return emp;
    },
    [appendAuditLog, db.users],
  );

  const updateEmployeeRole = useCallback(
    (employeeId: string, role: EmployeeRole, scope: EmployeeScope) => {
      setDb((prev) => ({
        ...prev,
        employees: prev.employees.map((e) =>
          e.id === employeeId ? { ...e, role, scope } : e,
        ),
      }));
      appendAuditLog('role', 'companyEmployees', employeeId, `Сотрудник ${employeeId}: роль → ${role}, зона → ${scope}`);
    },
    [appendAuditLog],
  );

  const removeEmployee = useCallback(
    (employeeId: string) => {
      setDb((prev) => ({
        ...prev,
        employees: prev.employees.filter((e) => e.id !== employeeId),
      }));
      appendAuditLog('delete', 'companyEmployees', employeeId, `Сотрудник ${employeeId} удалён из компании.`);
    },
    [appendAuditLog],
  );

  const addBuilding = useCallback(
    (input: AddBuildingInput): BuildingEntity => {
      const bld: BuildingEntity = {
        id: generateId('bld'),
        companyId: input.companyId,
        name: input.name.trim(),
        address: input.address.trim(),
        district: input.district.trim(),
        city: input.city.trim() || 'Дананг, Вьетнам',
        floorsCount: Math.max(1, input.floorsCount),
        unitsCount: Math.max(1, input.unitsCount),
        yearBuilt: input.yearBuilt || new Date().getFullYear(),
        status: 'active',
      };
      setDb((prev) => ({
        ...prev,
        buildings: [bld, ...prev.buildings],
      }));
      appendAuditLog('create', 'buildings', bld.id, `Добавлен дом "${bld.name}" (${bld.address})`);
      return bld;
    },
    [appendAuditLog],
  );

  const updateBuildingStatus = useCallback(
    (buildingId: string, status: BuildingEntity['status']) => {
      setDb((prev) => ({
        ...prev,
        buildings: prev.buildings.map((b) => (b.id === buildingId ? { ...b, status } : b)),
      }));
      appendAuditLog('update', 'buildings', buildingId, `Статус дома ${buildingId} → ${status}`);
    },
    [appendAuditLog],
  );

  const deleteBuilding = useCallback(
    (buildingId: string) => {
      setDb((prev) => ({
        ...prev,
        buildings: prev.buildings.filter((b) => b.id !== buildingId),
      }));
      appendAuditLog('delete', 'buildings', buildingId, `Удалён объект ${buildingId}`);
    },
    [appendAuditLog],
  );

  const addResident = useCallback(
    (input: AddResidentInput): ResidentEntity => {
      const approxUsd = Math.max(1, Math.round(input.monthlyRentVnd / Math.max(input.vndPerUsd, 1)));
      const existingUser = db.users.find(
        (u) => u.email.toLowerCase() === input.email.trim().toLowerCase(),
      );
      const resident: ResidentEntity = {
        id: generateId('res'),
        userId: existingUser?.id || generateId('usr'),
        companyId: input.companyId,
        buildingId: input.buildingId,
        apartmentId: input.apartmentId,
        apartmentCode: input.apartmentCode,
        fullName: input.fullName.trim(),
        email: input.email.trim(),
        phone: input.phone.trim(),
        leaseStart: input.leaseStart,
        leaseEnd: input.leaseEnd,
        monthlyRentVnd: Math.max(0, Math.round(input.monthlyRentVnd)),
        monthlyRentUsd: approxUsd,
        paymentStatus: 'paid',
        depositStatus: 'paid',
        status: 'active',
      };
      setDb((prev) => ({
        ...prev,
        residents: [resident, ...prev.residents],
      }));
      appendAuditLog('create', 'residents', resident.id, `Заселён жилец ${resident.fullName} в кв. №${resident.apartmentCode}`);
      return resident;
    },
    [appendAuditLog, db.users],
  );

  const updateResidentPayment = useCallback(
    (residentId: string, paymentStatus: ResidentEntity['paymentStatus']) => {
      setDb((prev) => ({
        ...prev,
        residents: prev.residents.map((r) =>
          r.id === residentId ? { ...r, paymentStatus } : r,
        ),
      }));
      appendAuditLog('update', 'residents', residentId, `Статус оплаты жильца ${residentId} → ${paymentStatus}`);
    },
    [appendAuditLog],
  );

  const updateResidentStatus = useCallback(
    (residentId: string, status: ResidentEntity['status']) => {
      setDb((prev) => ({
        ...prev,
        residents: prev.residents.map((r) => (r.id === residentId ? { ...r, status } : r)),
      }));
      appendAuditLog('update', 'residents', residentId, `Статус проживания ${residentId} → ${status}`);
    },
    [appendAuditLog],
  );

  const deleteResident = useCallback(
    (residentId: string) => {
      setDb((prev) => ({
        ...prev,
        residents: prev.residents.filter((r) => r.id !== residentId),
      }));
      appendAuditLog('delete', 'residents', residentId, `Удалена запись жильца ${residentId}`);
    },
    [appendAuditLog],
  );

  const assignTicketEmployee = useCallback(
    (ticketId: string, companyId: string, buildingId: string, assigneeEmployeeId?: string) => {
      setDb((prev) => {
        const exists = prev.crmAssignments.some((a) => a.ticketId === ticketId);
        const next = exists
          ? prev.crmAssignments.map((a) =>
              a.ticketId === ticketId ? { ...a, assigneeEmployeeId } : a,
            )
          : [...prev.crmAssignments, { ticketId, companyId, buildingId, assigneeEmployeeId }];
        return { ...prev, crmAssignments: next };
      });
      appendAuditLog('update', 'tickets', ticketId, `Назначение тикета ${ticketId} → ${assigneeEmployeeId || 'без ответственного'}`);
    },
    [appendAuditLog],
  );

  const value = useMemo<PlatformStoreValue>(
    () => ({
      users: db.users,
      companies: db.companies,
      employees: db.employees,
      buildings: db.buildings,
      residents: db.residents,
      crmAssignments: db.crmAssignments,
      activeCompanyId: db.activeCompanyId,
      setActiveCompanyId,
      rbacMatrix: db.rbacMatrix,
      auditLogs: db.auditLogs,
      toggleRbacPermission,
      resetRbacMatrix,
      canRolePerform,
      syncRbacToFirestore,
      appendAuditLog,
      clearAuditLogs,
      myMemberships,
      myCompanies,
      isAnyEmployee: myMemberships.length > 0,
      getMyRoleInCompany,
      getMyResidentRecord,
      createPlatformUser,
      updatePlatformUser,
      deletePlatformUser,
      registerCompany,
      updateCompanyStatus,
      deleteCompany,
      toggleUserBaseRole,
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
      assignTicketEmployee,
      adminSession,
      refreshAdminStatus,
      bootstrapAdmin,
      loginAdmin,
      logoutAdmin,
    }),
    [
      db,
      setActiveCompanyId,
      toggleRbacPermission,
      resetRbacMatrix,
      canRolePerform,
      syncRbacToFirestore,
      appendAuditLog,
      clearAuditLogs,
      myMemberships,
      myCompanies,
      getMyRoleInCompany,
      getMyResidentRecord,
      createPlatformUser,
      updatePlatformUser,
      deletePlatformUser,
      registerCompany,
      updateCompanyStatus,
      deleteCompany,
      toggleUserBaseRole,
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
      assignTicketEmployee,
      adminSession,
      refreshAdminStatus,
      bootstrapAdmin,
      loginAdmin,
      logoutAdmin,
    ],
  );

  return <PlatformContext.Provider value={value}>{children}</PlatformContext.Provider>;
}

export function usePlatformStore(): PlatformStoreValue {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error('usePlatformStore must be used inside PlatformStoreProvider');
  return ctx;
}
