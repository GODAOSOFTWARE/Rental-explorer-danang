/**
 * @module pages/organization/OrganizationCabinetPage
 * @layer Frontend Workspace (PlayStation Gaming Console CRM)
 * @responsibility Кабинет управляющей компании / организации (CRM) в игровом консольном стиле:
 * единая обсидиановая оболочка ConsoleWorkspaceShell (изумрудный акцент),
 * вкладки Q/E с ролевым доступом (Обзор, Дома, Квартиры, Жильцы, Сотрудники, Обращения)
 * и живой правый Инспектор компании и прав RBAC.
 */

import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Building2,
  CreditCard,
  Home,
  LayoutDashboard,
  Plus,
  ShieldCheck,
  Trash2,
  User,
  UserPlus,
  Users,
  Wrench,
} from 'lucide-react';
import { useI18n } from '@/src/shared/lib/i18n';
import { useCurrency } from '@/src/shared/lib/currency';
import { useAccount } from '@/src/app/providers/AccountProvider';
import { usePlatformStore } from '@/src/app/providers/PlatformStore';
import { useResidenceStore } from '@/src/app/providers/ResidenceStore';
import {
  EMPLOYEE_ROLE_LABELS,
  EMPLOYEE_SCOPE_LABELS,
  ROLE_PERMISSIONS,
  type EmployeeRole,
  type EmployeeScope,
  type ResidentEntity,
} from '@/src/entities/organization/model/types';
import type { ApartmentStatus } from '@/src/entities/apartment/model/types';
import type { TicketStatus } from '@/src/entities/operations/model/types';
import {
  CONSOLE_CARD_CLS,
  CONSOLE_INPUT_CLS,
  CONSOLE_ROW_CLS,
  CONSOLE_SELECT_CLS,
  ConsoleWorkspaceShell,
  type ConsoleInspectorData,
  type ConsoleTabItem,
} from '@/src/shared/ui/ConsoleWorkspaceShell';

type OrgTab = 'overview' | 'buildings' | 'units' | 'residents' | 'employees' | 'tickets';

interface OrganizationCabinetPageProps {
  onBackHome?: () => void;
  onOpenAccount?: () => void;
}

export function OrganizationCabinetPage({ onBackHome, onOpenAccount }: OrganizationCabinetPageProps) {
  const { lang } = useI18n();
  const { formatByLanguage, formatUsdSeed, rates } = useCurrency();
  const { account, openAuthModal } = useAccount();
  const {
    users,
    companies,
    employees,
    buildings,
    residents,
    crmAssignments,
    activeCompanyId,
    setActiveCompanyId,
    myCompanies,
    getMyRoleInCompany,
    registerCompany,
    addEmployee,
    updateEmployeeRole,
    removeEmployee,
    addBuilding,
    addResident,
    updateResidentPayment,
    assignTicketEmployee,
    adminSession,
    canRolePerform,
  } = usePlatformStore();
  const {
    apartments,
    tickets,
    payments,
    updateApartmentStatus,
    updateApartmentPriceVnd,
    updateTicketStatus,
  } = useResidenceStore();

  const [tab, setTab] = useState<OrgTab>('overview');
  const [showNewCompany, setShowNewCompany] = useState(false);
  const [hoveredInspector, setHoveredInspector] = useState<ConsoleInspectorData | null>(null);

  // Register Company Form
  const [cmpName, setCmpName] = useState('');
  const [cmpLegal, setCmpLegal] = useState('');
  const [cmpTax, setCmpTax] = useState('');
  const [cmpCity, setCmpCity] = useState('Дананг, Вьетнам');
  const [cmpEmail, setCmpEmail] = useState(account?.email || '');
  const [cmpPhone, setCmpPhone] = useState(account?.phone || '');

  // Add Building Form
  const [bldName, setBldName] = useState('');
  const [bldAddr, setBldAddr] = useState('');
  const [bldDistrict, setBldDistrict] = useState('Hòa Xuân');
  const [bldFloors, setBldFloors] = useState(5);
  const [bldUnits, setBldUnits] = useState(12);

  // Add Employee Form
  const [empUserPick, setEmpUserPick] = useState('');
  const [empName, setEmpName] = useState('');
  const [empEmail, setEmpEmail] = useState('');
  const [empRole, setEmpRole] = useState<EmployeeRole>('support');
  const [empScope, setEmpScope] = useState<EmployeeScope>('tickets');

  // Add Resident Form
  const [resName, setResName] = useState('');
  const [resEmail, setResEmail] = useState('');
  const [resPhone, setResPhone] = useState('');
  const [resAptId, setResAptId] = useState(apartments[0]?.id ?? 'apt-101');
  const [resRentVnd, setResRentVnd] = useState(15000000);
  const [resStart, setResStart] = useState(new Date().toISOString().slice(0, 10));
  const [resEnd, setResEnd] = useState('2027-06-30');

  // Inline VND price edit state
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  const activeCompany = useMemo(
    () => myCompanies.find((c) => c.id === activeCompanyId) ?? myCompanies[0] ?? null,
    [myCompanies, activeCompanyId],
  );

  const myRole: EmployeeRole | null = activeCompany ? getMyRoleInCompany(activeCompany.id) : null;
  const effectiveSystemRole = adminSession.authenticated ? 'admin' : myRole ?? 'resident';
  const perms = myRole ? ROLE_PERMISSIONS[myRole] : null;

  const companyBuildings = useMemo(
    () => (activeCompany ? buildings.filter((b) => b.companyId === activeCompany.id) : []),
    [buildings, activeCompany],
  );

  const companyEmployees = useMemo(
    () => (activeCompany ? employees.filter((e) => e.companyId === activeCompany.id) : []),
    [employees, activeCompany],
  );

  const companyResidents = useMemo(
    () => (activeCompany ? residents.filter((r) => r.companyId === activeCompany.id) : []),
    [residents, activeCompany],
  );

  const openTicketsCount = useMemo(
    () => tickets.filter((t) => t.status !== 'resolved').length,
    [tickets],
  );

  const monthlyRevenueUsd = useMemo(
    () => companyResidents.reduce((acc, r) => acc + (r.status === 'active' ? r.monthlyRentUsd : 0), 0),
    [companyResidents],
  );

  const handleCreateCompany = (e: FormEvent) => {
    e.preventDefault();
    if (!cmpName.trim()) return;
    registerCompany({
      name: cmpName,
      legalName: cmpLegal,
      taxCode: cmpTax,
      city: cmpCity,
      email: cmpEmail,
      phone: cmpPhone,
    });
    setCmpName('');
    setCmpLegal('');
    setCmpTax('');
    setShowNewCompany(false);
    setTab('overview');
  };

  const handleCreateBuilding = (e: FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !bldName.trim() || !bldAddr.trim()) return;
    addBuilding({
      companyId: activeCompany.id,
      name: bldName,
      address: bldAddr,
      district: bldDistrict,
      city: activeCompany.city,
      floorsCount: bldFloors,
      unitsCount: bldUnits,
      yearBuilt: new Date().getFullYear(),
    });
    setBldName('');
    setBldAddr('');
  };

  const handleAddEmployee = (e: FormEvent) => {
    e.preventDefault();
    if (!activeCompany) return;
    const pickedUser = users.find((u) => u.id === empUserPick);
    const finalEmail = pickedUser?.email || empEmail.trim();
    const finalName = pickedUser?.name || empName.trim() || finalEmail.split('@')[0];
    if (!finalEmail) return;
    addEmployee({
      companyId: activeCompany.id,
      userName: finalName,
      userEmail: finalEmail,
      role: empRole,
      scope: empScope,
      buildingIds: companyBuildings.map((b) => b.id),
    });
    setEmpUserPick('');
    setEmpName('');
    setEmpEmail('');
  };

  const handleAddResident = (e: FormEvent) => {
    e.preventDefault();
    if (!activeCompany || !resName.trim() || !resEmail.trim()) return;
    const apt = apartments.find((a) => a.id === resAptId);
    const bld = companyBuildings[0];
    if (!apt || !bld) return;
    addResident({
      companyId: activeCompany.id,
      buildingId: bld.id,
      apartmentId: apt.id,
      apartmentCode: apt.code,
      fullName: resName,
      email: resEmail,
      phone: resPhone,
      leaseStart: resStart,
      leaseEnd: resEnd,
      monthlyRentVnd: resRentVnd,
      vndPerUsd: rates.vndPerUsd,
    });
    setResName('');
    setResEmail('');
    setResPhone('');
  };

  // 1. Auth Gate — Obsidian Console Style
  if (!account && !adminSession.authenticated) {
    return (
      <main className="flex-1 min-h-0 overflow-y-auto bg-[#090C12] text-slate-100 p-6 flex items-center justify-center">
        <div className="w-full max-w-lg bg-[#0D111A] border border-slate-800 p-8 text-center space-y-5">
          <div className="w-12 h-12 bg-emerald-500 text-[#070B12] flex items-center justify-center mx-auto">
            <Building2 className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-emerald-400">
              CRM Console · HAVILAND
            </div>
            <h1 className="text-xl font-bold text-white">Кабинет организации (CRM)</h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Войдите в свой аккаунт, чтобы управлять компанией, домами, квартирами, жильцами, сотрудниками и обращениями — или зарегистрируйте новое юрлицо.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {onBackHome && (
              <button
                type="button"
                onClick={onBackHome}
                className="h-10 px-4 text-xs font-semibold text-slate-200 bg-[#151C2B] hover:bg-slate-800 border border-slate-700 inline-flex items-center gap-2 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>На главную</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => openAuthModal('login')}
              className="h-10 px-6 text-xs font-bold text-[#070B12] bg-emerald-500 hover:bg-emerald-400 cursor-pointer transition-colors"
            >
              Войти / Зарегистрироваться
            </button>
          </div>
        </div>
      </main>
    );
  }

  // 2. Register New Company Screen — Obsidian Console Style
  if (!activeCompany || showNewCompany) {
    return (
      <main className="flex-1 min-h-0 overflow-y-auto bg-[#090C12] text-slate-100 p-4 sm:p-8 flex items-center justify-center">
        <div className="w-full max-w-xl bg-[#0D111A] border border-slate-800 overflow-hidden">
          <div className="bg-[#111726] border-b border-slate-800 px-6 py-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 bg-emerald-500 text-[#070B12] flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base font-bold text-white">Регистрация компании (юрлица)</h1>
                <p className="text-xs text-slate-400 mt-0.5">
                  Вы автоматически получите роль «Владелец» в таблице сотрудников и доступ к CRM.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!activeCompany && onOpenAccount && (
                <button
                  type="button"
                  onClick={onOpenAccount}
                  className="h-8 px-3 text-xs font-semibold text-slate-200 bg-[#151C2B] hover:bg-slate-800 border border-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>В кабинет</span>
                </button>
              )}
              {activeCompany && (
                <button
                  type="button"
                  onClick={() => setShowNewCompany(false)}
                  className="h-8 px-3 text-xs font-semibold text-slate-200 bg-[#151C2B] hover:bg-slate-800 border border-slate-700 cursor-pointer"
                >
                  Отмена
                </button>
              )}
            </div>
          </div>

          <form onSubmit={handleCreateCompany} className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-400">Название бренда *</span>
                <input
                  type="text"
                  required
                  value={cmpName}
                  onChange={(e) => setCmpName(e.target.value)}
                  placeholder="Lê Am Property"
                  className={CONSOLE_INPUT_CLS}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-400">Юридическое название</span>
                <input
                  type="text"
                  value={cmpLegal}
                  onChange={(e) => setCmpLegal(e.target.value)}
                  placeholder="Công ty TNHH..."
                  className={CONSOLE_INPUT_CLS}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-400">ИНН / Tax Code</span>
                <input
                  type="text"
                  value={cmpTax}
                  onChange={(e) => setCmpTax(e.target.value)}
                  placeholder="0402198472"
                  className={`${CONSOLE_INPUT_CLS} font-mono`}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-400">Город</span>
                <input
                  type="text"
                  value={cmpCity}
                  onChange={(e) => setCmpCity(e.target.value)}
                  className={CONSOLE_INPUT_CLS}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-400">Рабочий email</span>
                <input
                  type="email"
                  required
                  value={cmpEmail}
                  onChange={(e) => setCmpEmail(e.target.value)}
                  className={CONSOLE_INPUT_CLS}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-400">Телефон / Zalo</span>
                <input
                  type="tel"
                  value={cmpPhone}
                  onChange={(e) => setCmpPhone(e.target.value)}
                  placeholder="+84 ..."
                  className={CONSOLE_INPUT_CLS}
                />
              </label>
            </div>

            <button
              type="submit"
              className="w-full h-10 text-xs font-bold text-[#070B12] bg-emerald-500 hover:bg-emerald-400 cursor-pointer transition-colors"
            >
              Зарегистрировать компанию и открыть CRM
            </button>
            <div className="text-[11px] text-slate-500 text-center">
              Всего компаний на платформе: <span className="font-mono text-slate-300">{companies.length}</span>. Если вас уже добавили как сотрудника — войдите под той же почтой.
            </div>
          </form>
        </div>
      </main>
    );
  }

  const roleInfo = myRole ? EMPLOYEE_ROLE_LABELS[myRole] : EMPLOYEE_ROLE_LABELS.support;
  const revenueBundle = formatUsdSeed(monthlyRevenueUsd, lang);

  const rawOrgTabs: Array<ConsoleTabItem<OrgTab> & { show: boolean }> = [
    { id: 'overview', label: 'Обзор', icon: LayoutDashboard, show: true },
    {
      id: 'buildings',
      label: 'Дома',
      icon: Building2,
      badge: companyBuildings.length,
      show: Boolean(perms?.canManageBuildings || perms?.canManageTickets),
    },
    {
      id: 'units',
      label: 'Квартиры',
      icon: Home,
      badge: apartments.length,
      show: Boolean(perms?.canManageUnits),
    },
    {
      id: 'residents',
      label: 'Жильцы',
      icon: Users,
      badge: companyResidents.length,
      show: Boolean(perms?.canManageResidents || perms?.canManageTickets),
    },
    {
      id: 'employees',
      label: 'Сотрудники',
      icon: UserPlus,
      badge: companyEmployees.length,
      show: Boolean(perms?.canManageEmployees),
    },
    {
      id: 'tickets',
      label: 'Обращения',
      icon: Wrench,
      badge: openTicketsCount,
      show: Boolean(perms?.canManageTickets),
    },
  ];
  const visibleTabs: Array<ConsoleTabItem<OrgTab>> = rawOrgTabs
    .filter((item) => item.show)
    .map(({ id, label, icon, badge }) => ({ id, label, icon, badge }));

  const defaultInspector: ConsoleInspectorData = {
    title: activeCompany.name,
    subtitle: `${activeCompany.legalName} · ${activeCompany.city}`,
    badge: adminSession.authenticated ? 'ADMIN OVERRIDE' : roleInfo[lang],
    description:
      'Изолированная CRM-консоль управляющей компании. Права операций синхронизируются с ролевой матрицей RBAC из Админ-панели.',
    metaRows: [
      { label: 'Tax ID', value: activeCompany.taxCode || '—' },
      { label: 'Статус', value: activeCompany.status },
      { label: 'Домов', value: String(companyBuildings.length) },
      { label: 'Жильцов', value: String(companyResidents.length) },
      { label: 'Сотрудников', value: String(companyEmployees.length) },
      { label: 'Выручка / мес', value: revenueBundle.primary },
    ],
  };

  return (
    <ConsoleWorkspaceShell<OrgTab>
      accent="emerald"
      icon={Building2}
      title={activeCompany.name}
      subtitle={`${activeCompany.legalName} · Tax ID: ${activeCompany.taxCode || '—'} · ${activeCompany.city}`}
      badgeText={adminSession.authenticated ? 'CRM · Режим Админа' : `CRM · ${roleInfo[lang]}`}
      tabs={visibleTabs}
      activeTab={tab}
      onChangeTab={setTab}
      onBack={onBackHome}
      backLabel="На главную"
      headerActions={
        <>
          {myCompanies.length > 1 && (
            <select
              value={activeCompany.id}
              onChange={(e) => setActiveCompanyId(e.target.value)}
              className="h-9 px-3 text-xs font-semibold bg-[#151C2B] border border-slate-700 text-slate-100 cursor-pointer"
            >
              {myCompanies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
          {onOpenAccount && (
            <button
              type="button"
              onClick={onOpenAccount}
              className="h-9 px-3 bg-[#151C2B] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-sky-300 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <User className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Личный кабинет</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowNewCompany(true)}
            className="h-9 px-3 bg-emerald-500 hover:bg-emerald-400 text-[#070B12] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Новая компания</span>
          </button>
        </>
      }
      inspector={hoveredInspector ?? defaultInspector}
      inspectorExtra={
        <div className={`${CONSOLE_CARD_CLS} p-4 space-y-2.5`}>
          <div className="flex items-center gap-2 text-xs font-bold text-white">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Эффективные права ({effectiveSystemRole})</span>
          </div>
          <div className="space-y-1.5 text-[11px]">
            {(
              [
                ['buildings', 'Дома'],
                ['apartments', 'Квартиры'],
                ['residents', 'Жильцы'],
                ['companyEmployees', 'Сотрудники'],
                ['tickets', 'Обращения'],
              ] as const
            ).map(([tbl, title]) => {
              const r = canRolePerform(effectiveSystemRole, tbl, 'read');
              const c = canRolePerform(effectiveSystemRole, tbl, 'create');
              const u = canRolePerform(effectiveSystemRole, tbl, 'update');
              const d = canRolePerform(effectiveSystemRole, tbl, 'delete');
              return (
                <div key={tbl} className="flex items-center justify-between gap-2 py-1 border-b border-slate-800/70 last:border-b-0">
                  <span className="text-slate-300">{title}</span>
                  <span className="font-mono text-[10px] tracking-wider">
                    <span className={r ? 'text-emerald-400' : 'text-slate-600'}>R</span>{' '}
                    <span className={c ? 'text-emerald-400' : 'text-slate-600'}>C</span>{' '}
                    <span className={u ? 'text-emerald-400' : 'text-slate-600'}>U</span>{' '}
                    <span className={d ? 'text-amber-400' : 'text-slate-600'}>D</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      }
      footerRight={
        <span className="font-mono text-[11px] text-slate-400">
          VND/USD: <strong className="text-slate-200">{Math.round(rates.vndPerUsd).toLocaleString('ru-RU')} ₫</strong>
        </span>
      }
    >
      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className={`${CONSOLE_CARD_CLS} p-4`}>
              <div className="text-[11px] text-slate-400">Домов в управлении</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-white mt-1">
                {companyBuildings.length}
              </div>
            </div>
            <div className={`${CONSOLE_CARD_CLS} p-4`}>
              <div className="text-[11px] text-slate-400">Активных жильцов</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-emerald-400 mt-1">
                {companyResidents.length}
              </div>
            </div>
            <div className={`${CONSOLE_CARD_CLS} p-4`}>
              <div className="text-[11px] text-slate-400">Открытых обращений</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-amber-400 mt-1">
                {openTicketsCount}
              </div>
            </div>
            <div className={`${CONSOLE_CARD_CLS} p-4`}>
              <div className="text-[11px] text-slate-400">Выручка в месяц</div>
              <div className="text-xl font-bold font-mono tabular-nums text-emerald-300 mt-1">
                {revenueBundle.primary}
              </div>
              <div className="text-[10px] font-mono tabular-nums text-slate-500 mt-0.5">
                {revenueBundle.secondary}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className={`${CONSOLE_CARD_CLS} p-4 space-y-3`}>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-400" />
                <span>Последние платежи</span>
              </h2>
              <div className="space-y-1.5">
                {payments.slice(0, 6).map((p) => {
                  const b = formatUsdSeed(p.amountUsd, lang);
                  return (
                    <div
                      key={p.id}
                      onMouseEnter={() =>
                        setHoveredInspector({
                          title: `Платёж · ${p.tenantName}`,
                          subtitle: `Кв. №${p.apartmentCode} · ${p.date}`,
                          badge: p.status.toUpperCase(),
                          description: `Способ оплаты: ${p.method}. Назначение: ${p.type}.`,
                          metaRows: [
                            { label: 'Сумма', value: b.primary },
                            { label: 'Эквивалент', value: b.secondary },
                          ],
                        })
                      }
                      onMouseLeave={() => setHoveredInspector(null)}
                      className={CONSOLE_ROW_CLS}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{p.tenantName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          №{p.apartmentCode} · {p.date}
                        </div>
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0">
                        <div className="text-xs font-bold text-emerald-300">{b.primary}</div>
                        <div className="text-[10px] text-slate-400">{p.status}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className={`${CONSOLE_CARD_CLS} p-4 space-y-3`}>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-400" />
                <span>Команда организации</span>
              </h2>
              <div className="space-y-1.5">
                {companyEmployees.map((emp) => (
                  <div
                    key={emp.id}
                    onMouseEnter={() =>
                      setHoveredInspector({
                        title: emp.userName,
                        subtitle: emp.userEmail,
                        badge: EMPLOYEE_ROLE_LABELS[emp.role][lang],
                        description: `Зона ответственности: ${EMPLOYEE_SCOPE_LABELS[emp.scope][lang]}.`,
                        metaRows: [
                          { label: 'Статус', value: emp.status },
                          { label: 'В команде с', value: emp.addedAt },
                        ],
                      })
                    }
                    onMouseLeave={() => setHoveredInspector(null)}
                    className={CONSOLE_ROW_CLS}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{emp.userName}</div>
                      <div className="text-[11px] text-slate-400 truncate">{emp.userEmail}</div>
                    </div>
                    <span className={`px-2 py-0.5 text-[10px] font-semibold border shrink-0 ${EMPLOYEE_ROLE_LABELS[emp.role].badge}`}>
                      {EMPLOYEE_ROLE_LABELS[emp.role][lang]}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* BUILDINGS */}
      {tab === 'buildings' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {perms?.canManageBuildings && (
            <form onSubmit={handleCreateBuilding} className={`lg:col-span-4 ${CONSOLE_CARD_CLS} p-4 space-y-3 h-fit`}>
              <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-300">Добавить дом</h2>
              <input
                type="text"
                required
                value={bldName}
                onChange={(e) => setBldName(e.target.value)}
                placeholder="Название дома"
                className={CONSOLE_INPUT_CLS}
              />
              <input
                type="text"
                required
                value={bldAddr}
                onChange={(e) => setBldAddr(e.target.value)}
                placeholder="Адрес (улица, дом)"
                className={CONSOLE_INPUT_CLS}
              />
              <input
                type="text"
                value={bldDistrict}
                onChange={(e) => setBldDistrict(e.target.value)}
                placeholder="Район"
                className={CONSOLE_INPUT_CLS}
              />
              <div className="grid grid-cols-2 gap-2">
                <label className="text-[11px] text-slate-400 space-y-1 block">
                  <span>Этажей</span>
                  <input
                    type="number"
                    min={1}
                    value={bldFloors}
                    onChange={(e) => setBldFloors(Number(e.target.value))}
                    className={`${CONSOLE_INPUT_CLS} font-mono`}
                  />
                </label>
                <label className="text-[11px] text-slate-400 space-y-1 block">
                  <span>Квартир</span>
                  <input
                    type="number"
                    min={1}
                    value={bldUnits}
                    onChange={(e) => setBldUnits(Number(e.target.value))}
                    className={`${CONSOLE_INPUT_CLS} font-mono`}
                  />
                </label>
              </div>
              <button
                type="submit"
                className="w-full h-9 text-xs font-bold text-[#070B12] bg-emerald-500 hover:bg-emerald-400 cursor-pointer"
              >
                Создать дом
              </button>
            </form>
          )}

          <div className={`${perms?.canManageBuildings ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-2`}>
            {companyBuildings.map((b) => (
              <div
                key={b.id}
                onMouseEnter={() =>
                  setHoveredInspector({
                    title: b.name,
                    subtitle: `${b.address}, ${b.district}`,
                    badge: b.status.toUpperCase(),
                    description: `Объект жилого фонда компании ${activeCompany.name} в городе ${b.city}.`,
                    metaRows: [
                      { label: 'ID', value: b.id },
                      { label: 'Этажность', value: `${b.floorsCount} эт.` },
                      { label: 'Квартир', value: `${b.unitsCount} шт.` },
                      { label: 'Год постройки', value: String(b.yearBuilt) },
                    ],
                  })
                }
                onMouseLeave={() => setHoveredInspector(null)}
                className={CONSOLE_ROW_CLS}
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white">{b.name}</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {b.address} · {b.district} · {b.city}
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums text-xs shrink-0">
                  <div className="font-bold text-emerald-400">{b.unitsCount} кв.</div>
                  <div className="text-slate-400">
                    {b.floorsCount} эт. · {b.yearBuilt}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* UNITS */}
      {tab === 'units' && perms?.canManageUnits && (
        <div className={`${CONSOLE_CARD_CLS} overflow-x-auto`}>
          <table className="w-full text-left text-xs min-w-[700px]">
            <thead className="bg-[#111726] text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-4 py-3 font-semibold">Квартира</th>
                <th className="px-4 py-3 font-semibold">Этаж / Площадь</th>
                <th className="px-4 py-3 font-semibold">Статус</th>
                <th className="px-4 py-3 font-semibold">Цена (VND базово)</th>
                <th className="px-4 py-3 font-semibold">На сайте</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {apartments.map((apt) => {
                const baseVnd = apt.priceMonthlyVnd ?? Math.round(apt.priceMonthlyUsd * rates.vndPerUsd);
                const draft = priceDrafts[apt.id] ?? String(baseVnd);
                const bundle = formatByLanguage(baseVnd, lang);
                return (
                  <tr key={apt.id} className="hover:bg-[#141B2B]">
                    <td className="px-4 py-3">
                      <div className="font-bold text-white font-mono">№{apt.code}</div>
                      <div className="text-slate-400">{apt.title}</div>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-300">
                      {apt.floor} эт. · {apt.areaSqm} м²
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={apt.status}
                        onChange={(e) => updateApartmentStatus(apt.id, e.target.value as ApartmentStatus)}
                        className={CONSOLE_SELECT_CLS}
                      >
                        <option value="available">Свободна</option>
                        <option value="occupied">Заселена</option>
                        <option value="reserved">Бронь</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          value={draft}
                          onChange={(e) => setPriceDrafts((p) => ({ ...p, [apt.id]: e.target.value }))}
                          className="w-32 px-2 py-1 text-xs font-mono tabular-nums bg-[#0B0F18] border border-slate-700 text-slate-100"
                        />
                        <button
                          type="button"
                          onClick={() => updateApartmentPriceVnd(apt.id, Number(draft) || baseVnd, rates.vndPerUsd)}
                          className="px-2.5 py-1 text-[11px] font-bold bg-emerald-500 hover:bg-emerald-400 text-[#070B12] cursor-pointer"
                        >
                          ОК
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums">
                      <div className="font-semibold text-emerald-300">{bundle.primary}</div>
                      <div className="text-[10px] text-slate-500">{bundle.secondary}</div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* RESIDENTS */}
      {tab === 'residents' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {perms?.canManageResidents && (
            <form onSubmit={handleAddResident} className={`lg:col-span-4 ${CONSOLE_CARD_CLS} p-4 space-y-3 h-fit`}>
              <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-300">Заселить жильца</h2>
              <input
                type="text"
                required
                value={resName}
                onChange={(e) => setResName(e.target.value)}
                placeholder="ФИО жильца"
                className={CONSOLE_INPUT_CLS}
              />
              <input
                type="email"
                required
                value={resEmail}
                onChange={(e) => setResEmail(e.target.value)}
                placeholder="Email жильца"
                className={CONSOLE_INPUT_CLS}
              />
              <input
                type="tel"
                value={resPhone}
                onChange={(e) => setResPhone(e.target.value)}
                placeholder="Телефон / Zalo"
                className={CONSOLE_INPUT_CLS}
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={resAptId}
                  onChange={(e) => setResAptId(e.target.value)}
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
                  value={resRentVnd}
                  onChange={(e) => setResRentVnd(Number(e.target.value))}
                  placeholder="VND / мес"
                  className={`${CONSOLE_INPUT_CLS} font-mono`}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={resStart}
                  onChange={(e) => setResStart(e.target.value)}
                  className={CONSOLE_INPUT_CLS}
                />
                <input
                  type="date"
                  value={resEnd}
                  onChange={(e) => setResEnd(e.target.value)}
                  className={CONSOLE_INPUT_CLS}
                />
              </div>
              <button
                type="submit"
                className="w-full h-9 text-xs font-bold text-[#070B12] bg-emerald-500 hover:bg-emerald-400 cursor-pointer"
              >
                Добавить жильца
              </button>
            </form>
          )}

          <div className={`${perms?.canManageResidents ? 'lg:col-span-8' : 'lg:col-span-12'} ${CONSOLE_CARD_CLS} overflow-x-auto`}>
            <table className="w-full text-left text-xs min-w-[600px]">
              <thead className="bg-[#111726] text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3 font-semibold">Жилец</th>
                  <th className="px-4 py-3 font-semibold">Кв.</th>
                  <th className="px-4 py-3 font-semibold">Договор</th>
                  <th className="px-4 py-3 font-semibold">Ставка</th>
                  <th className="px-4 py-3 font-semibold">Оплата</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {companyResidents.map((r) => {
                  const b = formatByLanguage(r.monthlyRentVnd, lang);
                  return (
                    <tr key={r.id} className="hover:bg-[#141B2B]">
                      <td className="px-4 py-3">
                        <div className="font-bold text-white">{r.fullName}</div>
                        <div className="text-slate-400">{r.email}</div>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-emerald-400">№{r.apartmentCode}</td>
                      <td className="px-4 py-3 font-mono text-slate-400">
                        {r.leaseStart} → {r.leaseEnd}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums font-semibold text-slate-200">{b.primary}</td>
                      <td className="px-4 py-3">
                        {perms?.canManagePayments ? (
                          <select
                            value={r.paymentStatus}
                            onChange={(e) =>
                              updateResidentPayment(r.id, e.target.value as ResidentEntity['paymentStatus'])
                            }
                            className={CONSOLE_SELECT_CLS}
                          >
                            <option value="paid">Оплачено</option>
                            <option value="due_soon">Скоро срок</option>
                            <option value="overdue">Просрочено</option>
                          </select>
                        ) : (
                          <span className="text-slate-300">{r.paymentStatus}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EMPLOYEES & ROLES */}
      {tab === 'employees' && perms?.canManageEmployees && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form onSubmit={handleAddEmployee} className={`lg:col-span-4 ${CONSOLE_CARD_CLS} p-4 space-y-3 h-fit`}>
            <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-300">Добавить сотрудника</h2>
            <label className="block text-[11px] text-slate-400 space-y-1">
              <span>Выбрать из таблицы Пользователи</span>
              <select
                value={empUserPick}
                onChange={(e) => {
                  const id = e.target.value;
                  setEmpUserPick(id);
                  const u = users.find((x) => x.id === id);
                  if (u) {
                    setEmpName(u.name);
                    setEmpEmail(u.email);
                  }
                }}
                className={`${CONSOLE_SELECT_CLS} w-full`}
              >
                <option value="">— Или введите нового вручную —</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
            </label>
            <input
              type="text"
              value={empName}
              onChange={(e) => setEmpName(e.target.value)}
              placeholder="Имя сотрудника"
              className={CONSOLE_INPUT_CLS}
            />
            <input
              type="email"
              required={!empUserPick}
              value={empEmail}
              onChange={(e) => setEmpEmail(e.target.value)}
              placeholder="Email сотрудника"
              className={CONSOLE_INPUT_CLS}
            />
            <div className="grid grid-cols-2 gap-2">
              <label className="text-[11px] text-slate-400 space-y-1 block">
                <span>Роль</span>
                <select
                  value={empRole}
                  onChange={(e) => setEmpRole(e.target.value as EmployeeRole)}
                  className={`${CONSOLE_SELECT_CLS} w-full`}
                >
                  <option value="owner">Владелец</option>
                  <option value="representative">Представитель</option>
                  <option value="support">Техподдержка</option>
                </select>
              </label>
              <label className="text-[11px] text-slate-400 space-y-1 block">
                <span>Зона доступа</span>
                <select
                  value={empScope}
                  onChange={(e) => setEmpScope(e.target.value as EmployeeScope)}
                  className={`${CONSOLE_SELECT_CLS} w-full`}
                >
                  <option value="all">Вся компания</option>
                  <option value="buildings">Дома</option>
                  <option value="apartments">Квартиры и жильцы</option>
                  <option value="tickets">Обращения (CRM)</option>
                </select>
              </label>
            </div>
            <button
              type="submit"
              className="w-full h-9 text-xs font-bold text-[#070B12] bg-emerald-500 hover:bg-emerald-400 cursor-pointer"
            >
              Добавить в сотрудники
            </button>
          </form>

          <div className={`lg:col-span-8 ${CONSOLE_CARD_CLS} overflow-x-auto`}>
            <table className="w-full text-left text-xs min-w-[600px]">
              <thead className="bg-[#111726] text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3 font-semibold">Сотрудник</th>
                  <th className="px-4 py-3 font-semibold">Роль</th>
                  <th className="px-4 py-3 font-semibold">Зона доступа</th>
                  <th className="px-4 py-3 font-semibold text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {companyEmployees.map((emp) => (
                  <tr key={emp.id} className="hover:bg-[#141B2B]">
                    <td className="px-4 py-3">
                      <div className="font-bold text-white">{emp.userName}</div>
                      <div className="text-slate-400">{emp.userEmail}</div>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={emp.role}
                        onChange={(e) => updateEmployeeRole(emp.id, e.target.value as EmployeeRole, emp.scope)}
                        className={CONSOLE_SELECT_CLS}
                      >
                        <option value="owner">Владелец</option>
                        <option value="representative">Представитель</option>
                        <option value="support">Техподдержка</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={emp.scope}
                        onChange={(e) => updateEmployeeRole(emp.id, emp.role, e.target.value as EmployeeScope)}
                        className={CONSOLE_SELECT_CLS}
                      >
                        <option value="all">Вся компания</option>
                        <option value="buildings">Дома</option>
                        <option value="apartments">Квартиры и жильцы</option>
                        <option value="tickets">Обращения (CRM)</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {emp.role !== 'owner' || companyEmployees.filter((x) => x.role === 'owner').length > 1 ? (
                        <button
                          type="button"
                          onClick={() => removeEmployee(emp.id)}
                          className="p-1.5 text-rose-400 hover:bg-rose-500/15 border border-transparent hover:border-rose-500/40 cursor-pointer"
                          aria-label="Удалить сотрудника"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      ) : (
                        <span className="text-[10px] font-mono text-slate-500">PRIMARY</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CRM TICKETS */}
      {tab === 'tickets' && perms?.canManageTickets && (
        <div className="space-y-2.5">
          {tickets.map((tkt) => {
            const assignment = crmAssignments.find((a) => a.ticketId === tkt.id);
            return (
              <div
                key={tkt.id}
                onMouseEnter={() =>
                  setHoveredInspector({
                    title: tkt.title,
                    subtitle: `Кв. №${tkt.apartmentCode} · ${tkt.authorName}`,
                    badge: tkt.status.toUpperCase(),
                    description: tkt.message,
                    metaRows: [
                      { label: 'Тип', value: tkt.kind },
                      { label: 'Приоритет', value: tkt.priority },
                      { label: 'Дата', value: tkt.createdAt },
                    ],
                  })
                }
                onMouseLeave={() => setHoveredInspector(null)}
                className={CONSOLE_ROW_CLS}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-white">{tkt.title}</span>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-[#151C2B] border border-slate-700 text-emerald-300">
                      №{tkt.apartmentCode}
                    </span>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-amber-500/15 text-amber-300 border border-amber-500/40">
                      {tkt.kind}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{tkt.message}</p>
                  <div className="text-[11px] text-slate-500">
                    Автор: {tkt.authorName} · {tkt.createdAt}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    value={assignment?.assigneeEmployeeId || ''}
                    onChange={(e) =>
                      assignTicketEmployee(
                        tkt.id,
                        activeCompany.id,
                        companyBuildings[0]?.id || 'le-am-178',
                        e.target.value || undefined,
                      )
                    }
                    className={CONSOLE_SELECT_CLS}
                  >
                    <option value="">Без ответственного</option>
                    {companyEmployees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.userName} ({EMPLOYEE_ROLE_LABELS[emp.role].ru})
                      </option>
                    ))}
                  </select>
                  <select
                    value={tkt.status}
                    onChange={(e) => updateTicketStatus(tkt.id, e.target.value as TicketStatus)}
                    className={CONSOLE_SELECT_CLS}
                  >
                    <option value="new">Новая</option>
                    <option value="in_progress">В работе</option>
                    <option value="resolved">Решена</option>
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </ConsoleWorkspaceShell>
  );
}
