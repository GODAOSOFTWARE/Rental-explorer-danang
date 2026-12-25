/**
 * @module pages/owner-dashboard/OwnerDashboardPage
 * @layer Frontend Workspace (PlayStation Gaming Console Owner CRM)
 * @responsibility Консоль собственника 178 Lê Am (CRM) в игровом стиле ConsoleWorkspaceShell:
 * KPI-метрики, жильцы, базовые ставки в VND, реестр платежей, обращения, бронирования/чат и лента событий.
 */

import { useMemo, useState, type FormEvent } from 'react';
import {
  Bell,
  Building2,
  Check,
  CreditCard,
  LayoutDashboard,
  MessageSquare,
  Send,
  Wrench,
} from 'lucide-react';
import { useResidenceStore } from '@/src/app/providers/ResidenceStore';
import { ApartmentEntity, type ApartmentStatus } from '@/src/entities/apartment/model/types';
import { LE_AM_178_BUILDING } from '@/src/entities/building/model/leAm178';
import type { TicketStatus } from '@/src/entities/operations/model/types';
import { formatDateRu } from '@/src/shared/lib/format';
import { useI18n } from '@/src/shared/lib/i18n';
import { useCurrency } from '@/src/shared/lib/currency';
import {
  CONSOLE_CARD_CLS,
  CONSOLE_INPUT_CLS,
  CONSOLE_ROW_CLS,
  CONSOLE_SELECT_CLS,
  ConsoleWorkspaceShell,
  type ConsoleInspectorData,
  type ConsoleTabItem,
} from '@/src/shared/ui/ConsoleWorkspaceShell';

type OwnerTab = 'overview' | 'payments' | 'tickets' | 'chat' | 'notifications';

interface OwnerDashboardPageProps {
  onBackHome?: () => void;
}

export function OwnerDashboardPage({ onBackHome }: OwnerDashboardPageProps) {
  const {
    apartments,
    tenants,
    payments,
    tickets,
    bookings,
    notifications,
    chatMessages,
    unreadNotificationsCount,
    updateApartmentStatus,
    updateApartmentPriceVnd,
    updateTicketStatus,
    markPaymentCompleted,
    markAllNotificationsRead,
    sendChatMessage,
  } = useResidenceStore();
  const { lang, t } = useI18n();
  const { rates, formatByLanguage, formatUsdSeed, usdToVnd, formatRubExact, formatUsdExact } = useCurrency();

  const [tab, setTab] = useState<OwnerTab>('overview');
  const [replyText, setReplyText] = useState('');
  const [tenantSearch, setTenantSearch] = useState('');
  const [hoveredInspector, setHoveredInspector] = useState<ConsoleInspectorData | null>(null);

  const c =
    lang === 'vi'
      ? {
          ownerSender: 'Chủ nhà · 178 Lê Am',
          occSub: (occ: number, res: number, total: number) => `${occ} đang thuê · ${res} đã đặt · ${total} tổng`,
          ticketsSub: 'Khiếu nại, góp ý & bảo trì',
          tenantsTitle: 'Cư dân hiện tại',
          searchPh: 'Tìm theo tên, quốc tịch, căn...',
          colTenant: 'Cư dân',
          colUnit: 'Căn',
          colLeaseEnd: 'Hết hạn HĐ',
          colRent: 'Giá thuê',
          colStatus: 'Thanh toán',
          paid: 'Đã thu',
          dueSoon: 'Sắp đến hạn',
          overdue: 'Quá hạn',
          unitsTitle: 'Quỹ căn hộ · giá gốc tính bằng ₫ (VND)',
          rateNote: `1 USD = ${Math.round(rates.vndPerUsd).toLocaleString('vi-VN')} ₫`,
          unitPrefix: 'Căn',
          floorUnit: 'Tầng',
          priceLabel: 'Giá (₫):',
          sitePrice: 'Hiển thị trên web',
          paymentsTitle: 'Sổ thu chi & tiền cọc',
          colDate: 'Ngày',
          colPayer: 'Người nộp',
          colPurpose: 'Nội dung',
          colMethod: 'Hình thức',
          colAmount: 'Số tiền',
          colAction: 'Trạng thái / Thao tác',
          typeRent: 'Tiền thuê',
          typeUtil: 'Điện nước',
          typeBook: 'Giữ chỗ',
          typeDep: 'Tiền cọc',
          completed: 'Đã nhận',
          pending: 'Chờ xác nhận',
          confirmBtn: 'Xác nhận',
          kindComplaint: 'Báo sự cố',
          kindIdea: 'Góp ý',
          kindMaint: 'Bảo trì',
          stNew: 'Mới',
          stProg: 'Đang xử lý',
          stDone: 'Hoàn tất',
          bookingsTitle: 'Yêu cầu đặt từ bản đồ 3D',
          noBookings: 'Chưa có yêu cầu đặt mới. Mở căn hộ trống trên bản đồ 3D để gửi yêu cầu mẫu.',
          guestsUnit: 'khách',
          chatTitle: 'Chat trực tiếp với khách & cư dân',
          chatPh: 'Trả lời từ chủ nhà...',
          sendBtn: 'Gửi',
          notifsTitle: 'Nhật ký sự kiện tòa nhà',
          markAllRead: 'Đánh dấu đã đọc tất cả',
        }
      : lang === 'en'
        ? {
            ownerSender: 'Owner · 178 Lê Am',
            occSub: (occ: number, res: number, total: number) => `${occ} occupied · ${res} reserved · ${total} total`,
            ticketsSub: 'Issues, ideas & maintenance',
            tenantsTitle: 'Current tenants',
            searchPh: 'Search name, country, unit...',
            colTenant: 'Tenant',
            colUnit: 'Unit',
            colLeaseEnd: 'Lease end',
            colRent: 'Monthly rent',
            colStatus: 'Payment',
            paid: 'Paid',
            dueSoon: 'Due soon',
            overdue: 'Overdue',
            unitsTitle: 'Units · base price in ₫ (VND)',
            rateNote: `1 USD = ${Math.round(rates.vndPerUsd).toLocaleString('en-US')} ₫ · ${rates.rubPerUsd.toFixed(2)} ₽`,
            unitPrefix: 'Unit',
            floorUnit: 'Fl.',
            priceLabel: 'Price (₫):',
            sitePrice: 'Displayed on site',
            paymentsTitle: 'Payments & deposits ledger',
            colDate: 'Date',
            colPayer: 'Payer',
            colPurpose: 'Purpose',
            colMethod: 'Method',
            colAmount: 'Amount',
            colAction: 'Status / Action',
            typeRent: 'Rent',
            typeUtil: 'Utilities',
            typeBook: 'Booking',
            typeDep: 'Deposit',
            completed: 'Received',
            pending: 'Pending',
            confirmBtn: 'Confirm',
            kindComplaint: 'Issue',
            kindIdea: 'Idea',
            kindMaint: 'Maintenance',
            stNew: 'New',
            stProg: 'In progress',
            stDone: 'Resolved',
            bookingsTitle: 'Bookings from 3D map',
            noBookings: 'No new bookings yet. Open any available apartment in 3D to submit a test booking.',
            guestsUnit: 'guests',
            chatTitle: 'Direct chat with guests & tenants',
            chatPh: 'Reply as owner...',
            sendBtn: 'Send',
            notifsTitle: 'Property activity feed',
            markAllRead: 'Mark all as read',
          }
        : {
            ownerSender: 'Собственник · Lê Am 178',
            occSub: (occ: number, res: number, total: number) => `${occ} заселено · ${res} в брони · ${total} всего`,
            ticketsSub: 'Жалобы, идеи и обслуживание',
            tenantsTitle: 'Текущие жильцы',
            searchPh: 'Поиск по имени, стране, кв...',
            colTenant: 'Жилец',
            colUnit: 'Кв.',
            colLeaseEnd: 'Договор до',
            colRent: 'Ставка',
            colStatus: 'Оплата',
            paid: 'Оплачено',
            dueSoon: 'Скоро срок',
            overdue: 'Просрочено',
            unitsTitle: 'Фонд квартир · цена всегда в ₫ (VND)',
            rateNote: `1 USD = ${rates.rubPerUsd.toFixed(2)} ₽ · 10 000 ₫ = ${(rates.rubPerVnd * 10000).toFixed(2)} ₽`,
            unitPrefix: 'Кв.',
            floorUnit: 'эт.',
            priceLabel: 'Цена (₫):',
            sitePrice: 'На сайте',
            paymentsTitle: 'Реестр оплат и депозитов',
            colDate: 'Дата',
            colPayer: 'Плательщик',
            colPurpose: 'Назначение',
            colMethod: 'Способ',
            colAmount: 'Сумма',
            colAction: 'Статус / Действие',
            typeRent: 'Аренда',
            typeUtil: 'Коммунальные',
            typeBook: 'Бронь',
            typeDep: 'Депозит',
            completed: 'Зачислено',
            pending: 'Ожидается',
            confirmBtn: 'Подтвердить',
            kindComplaint: 'Жалоба',
            kindIdea: 'Предложение',
            kindMaint: 'Обслуживание',
            stNew: 'Новая',
            stProg: 'В работе',
            stDone: 'Решена',
            bookingsTitle: 'Брони из 3D-макета',
            noBookings:
              'Новых онлайн-броней пока нет. Откройте любую свободную квартиру на 3D-карте и оформите тестовое бронирование — оно мгновенно появится здесь.',
            guestsUnit: 'гост.',
            chatTitle: 'Прямой чат с гостями и жильцами',
            chatPh: 'Ответить от имени собственника...',
            sendBtn: 'Отправить',
            notifsTitle: 'Лента событий объекта',
            markAllRead: 'Отметить все прочитанными',
          };

  const stats = useMemo(() => {
    const occupied = apartments.filter((a) => a.status === 'occupied').length;
    const reserved = apartments.filter((a) => a.status === 'reserved').length;
    const occupancyPct = Math.round(((occupied + reserved) / Math.max(apartments.length, 1)) * 100);
    const collectedUsd = payments
      .filter((p) => p.status === 'completed')
      .reduce((acc, p) => acc + p.amountUsd, 0);
    const pendingUsd = payments
      .filter((p) => p.status !== 'completed')
      .reduce((acc, p) => acc + p.amountUsd, 0);
    const openTickets = tickets.filter((tk) => tk.status !== 'resolved').length;
    return { occupied, reserved, occupancyPct, collectedUsd, pendingUsd, openTickets };
  }, [apartments, payments, tickets]);

  const filteredTenants = useMemo(() => {
    const q = tenantSearch.trim().toLowerCase();
    if (!q) return tenants;
    return tenants.filter(
      (item) =>
        item.fullName.toLowerCase().includes(q) ||
        item.apartmentCode.toLowerCase().includes(q) ||
        item.nationality.toLowerCase().includes(q),
    );
  }, [tenants, tenantSearch]);

  const handleReply = (e: FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    sendChatMessage('owner', c.ownerSender, replyText);
    setReplyText('');
  };

  const tabs: Array<ConsoleTabItem<OwnerTab>> = [
    { id: 'overview', label: t('owner.tabOverview'), icon: LayoutDashboard },
    { id: 'payments', label: t('owner.tabPayments'), icon: CreditCard, badge: payments.length },
    { id: 'tickets', label: t('owner.tabTickets'), icon: Wrench, badge: stats.openTickets },
    { id: 'chat', label: t('owner.tabChat'), icon: MessageSquare, badge: bookings.length },
    { id: 'notifications', label: t('owner.tabNotifs'), icon: Bell, badge: unreadNotificationsCount },
  ];

  const defaultInspector: ConsoleInspectorData = {
    title: LE_AM_178_BUILDING.name,
    subtitle: `${LE_AM_178_BUILDING.address} · ${LE_AM_178_BUILDING.district}`,
    badge: `${stats.occupancyPct}% OCC`,
    description:
      'Операционная консоль собственника объекта. Мгновенная корректировка цен в донгах (VND), контроль депозитов, заявок и чата с жильцами.',
    metaRows: [
      { label: 'Заселено / Бронь', value: `${stats.occupied} / ${stats.reserved}` },
      { label: 'Всего квартир', value: String(apartments.length) },
      { label: 'Собрано', value: formatUsdSeed(stats.collectedUsd, lang).primary },
      { label: 'Ожидается', value: formatUsdSeed(stats.pendingUsd, lang).primary },
      { label: 'Открытых тикетов', value: String(stats.openTickets) },
    ],
  };

  return (
    <ConsoleWorkspaceShell<OwnerTab>
      accent="emerald"
      icon={Building2}
      title={t('owner.title')}
      subtitle={`${t('owner.kicker')} · ${LE_AM_178_BUILDING.district} · ${c.rateNote}`}
      badgeText="OWNER CRM"
      tabs={tabs}
      activeTab={tab}
      onChangeTab={setTab}
      onBack={onBackHome}
      backLabel="На главную"
      headerActions={
        <button
          type="button"
          onClick={() => {
            setTab('notifications');
            markAllNotificationsRead();
          }}
          className="h-9 px-3 bg-[#151C2B] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 inline-flex items-center gap-2 cursor-pointer"
        >
          <Bell className="w-3.5 h-3.5 text-emerald-400" />
          <span>
            {t('owner.notifications')}
            {unreadNotificationsCount > 0 ? ` (${unreadNotificationsCount})` : ''}
          </span>
        </button>
      }
      inspector={hoveredInspector ?? defaultInspector}
    >
      {/* 4-column Console KPI strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className={`${CONSOLE_CARD_CLS} p-4`}>
          <div className="text-[11px] text-slate-400">{t('owner.kpiOccupancy')}</div>
          <div className="text-2xl font-bold text-white font-mono tabular-nums mt-1">{stats.occupancyPct}%</div>
          <div className="text-[11px] text-slate-400 mt-1 tabular-nums">
            {c.occSub(stats.occupied, stats.reserved, apartments.length)}
          </div>
        </div>

        <div className={`${CONSOLE_CARD_CLS} p-4`}>
          <div className="text-[11px] text-slate-400">{t('owner.kpiCollected')}</div>
          <div className="text-xl font-bold text-emerald-400 font-mono tabular-nums mt-1">
            {formatUsdSeed(stats.collectedUsd, lang).primary}
          </div>
          <div className="text-[10px] text-slate-500 font-mono tabular-nums mt-0.5">
            {formatUsdSeed(stats.collectedUsd, lang).secondary}
          </div>
        </div>

        <div className={`${CONSOLE_CARD_CLS} p-4`}>
          <div className="text-[11px] text-slate-400">{t('owner.kpiPending')}</div>
          <div className="text-xl font-bold text-amber-400 font-mono tabular-nums mt-1">
            {formatUsdSeed(stats.pendingUsd, lang).primary}
          </div>
          <div className="text-[10px] text-slate-500 font-mono tabular-nums mt-0.5">
            {formatUsdSeed(stats.pendingUsd, lang).secondary}
          </div>
        </div>

        <div className={`${CONSOLE_CARD_CLS} p-4`}>
          <div className="text-[11px] text-slate-400">{t('owner.kpiTickets')}</div>
          <div className="text-2xl font-bold text-white font-mono tabular-nums mt-1">{stats.openTickets}</div>
          <div className="text-[11px] text-slate-400 mt-1">{c.ticketsSub}</div>
        </div>
      </section>

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className={`lg:col-span-7 ${CONSOLE_CARD_CLS} overflow-hidden`}>
            <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">{c.tenantsTitle}</h2>
              <input
                type="search"
                value={tenantSearch}
                onChange={(e) => setTenantSearch(e.target.value)}
                placeholder={c.searchPh}
                className="px-3 py-1.5 text-xs bg-[#0B0F18] border border-slate-700 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-400 w-52"
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#111726] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">{c.colTenant}</th>
                    <th className="py-2.5 px-3 font-semibold">{c.colUnit}</th>
                    <th className="py-2.5 px-3 font-semibold">{c.colLeaseEnd}</th>
                    <th className="py-2.5 px-3 font-semibold text-right">{c.colRent}</th>
                    <th className="py-2.5 px-4 font-semibold">{c.colStatus}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {filteredTenants.map((tenant) => (
                    <tr
                      key={tenant.id}
                      onMouseEnter={() =>
                        setHoveredInspector({
                          title: tenant.fullName,
                          subtitle: `${tenant.nationality} · ${tenant.phone}`,
                          badge: `№${tenant.apartmentCode}`,
                          description: `Договор аренды до ${formatDateRu(tenant.leaseEnd)}. Депозит: ${tenant.depositStatus}.`,
                          metaRows: [
                            { label: 'Ставка', value: formatUsdSeed(tenant.monthlyRentUsd, lang).primary },
                            { label: 'Оплата', value: tenant.paymentStatus },
                          ],
                        })
                      }
                      onMouseLeave={() => setHoveredInspector(null)}
                      className="hover:bg-[#141B2B]"
                    >
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">{tenant.fullName}</div>
                        <div className="text-slate-400">
                          {tenant.nationality} · {tenant.phone}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums font-bold text-emerald-400">
                        {tenant.apartmentCode}
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-slate-300">
                        {formatDateRu(tenant.leaseEnd)}
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-right text-slate-100">
                        <div>{formatUsdSeed(tenant.monthlyRentUsd, lang).primary}</div>
                        <div className="text-[10px] text-slate-500">
                          {formatUsdSeed(tenant.monthlyRentUsd, lang).secondary}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`font-semibold ${
                            tenant.paymentStatus === 'paid'
                              ? 'text-emerald-400'
                              : tenant.paymentStatus === 'due_soon'
                                ? 'text-amber-400'
                                : 'text-rose-400'
                          }`}
                        >
                          {tenant.paymentStatus === 'paid'
                            ? c.paid
                            : tenant.paymentStatus === 'due_soon'
                              ? c.dueSoon
                              : c.overdue}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className={`lg:col-span-5 ${CONSOLE_CARD_CLS} overflow-hidden`}>
            <div className="px-4 py-3 border-b border-slate-800">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">{c.unitsTitle}</h2>
              <p className="text-[11px] text-slate-400 mt-0.5 font-mono tabular-nums">{c.rateNote}</p>
            </div>
            <div className="divide-y divide-slate-800/80 max-h-[440px] overflow-y-auto">
              {apartments.map((apt) => {
                const ent = new ApartmentEntity(apt);
                const baseVnd = apt.priceMonthlyVnd ?? usdToVnd(apt.priceMonthlyUsd);
                const rubVal = baseVnd * rates.rubPerVnd;
                const usdVal = baseVnd / rates.vndPerUsd;
                return (
                  <div key={apt.id} className="px-4 py-3 space-y-2 hover:bg-[#131A29]">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white font-mono tabular-nums">
                          {c.unitPrefix} {apt.code} · {apt.areaSqm} m²
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {ent.getCategoryLabel(lang)} ·{' '}
                          {lang === 'vi' ? `${c.floorUnit} ${apt.floor}` : `${apt.floor} ${c.floorUnit}`}
                        </div>
                      </div>
                      <select
                        value={apt.status}
                        onChange={(e) => updateApartmentStatus(apt.id, e.target.value as ApartmentStatus)}
                        className={CONSOLE_SELECT_CLS}
                        aria-label={`${c.unitPrefix} ${apt.code}`}
                      >
                        <option value="available">{t('apt.status.available')}</option>
                        <option value="reserved">{t('apt.status.reserved')}</option>
                        <option value="occupied">{t('apt.status.occupied')}</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="text-[11px] text-slate-400 shrink-0">{c.priceLabel}</label>
                      <input
                        type="number"
                        step={500000}
                        min={0}
                        value={baseVnd}
                        onChange={(e) => {
                          const nextVnd = Number(e.target.value);
                          if (Number.isFinite(nextVnd) && nextVnd >= 0) {
                            updateApartmentPriceVnd(apt.id, nextVnd, rates.vndPerUsd);
                          }
                        }}
                        className="w-32 px-2 py-1 text-xs font-mono tabular-nums bg-[#0B0F18] border border-slate-700 text-slate-100"
                      />
                      <span className="text-[11px] font-mono tabular-nums text-slate-400 truncate">
                        {lang === 'vi'
                          ? formatUsdExact(usdVal)
                          : `${formatRubExact(rubVal)} · ${formatUsdExact(usdVal)}`}
                      </span>
                    </div>
                    <div className="text-[10px] font-mono tabular-nums text-emerald-400">
                      {c.sitePrice} ({lang.toUpperCase()}): {formatByLanguage(baseVnd, lang).primary}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* PAYMENTS */}
      {tab === 'payments' && (
        <section className={`${CONSOLE_CARD_CLS} overflow-hidden`}>
          <div className="px-4 py-3 border-b border-slate-800">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">{c.paymentsTitle}</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#111726] text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-semibold">{c.colDate}</th>
                  <th className="py-3 px-3 font-semibold">{c.colPayer}</th>
                  <th className="py-3 px-3 font-semibold">{c.colUnit}</th>
                  <th className="py-3 px-3 font-semibold">{c.colPurpose}</th>
                  <th className="py-3 px-3 font-semibold">{c.colMethod}</th>
                  <th className="py-3 px-3 font-semibold text-right">{c.colAmount}</th>
                  <th className="py-3 px-4 font-semibold">{c.colAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#141B2B]">
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-400">{formatDateRu(p.date)}</td>
                    <td className="py-3 px-3 font-semibold text-white">{p.tenantName}</td>
                    <td className="py-3 px-3 font-mono tabular-nums text-emerald-400">№{p.apartmentCode}</td>
                    <td className="py-3 px-3 text-slate-300">
                      {p.type === 'rent'
                        ? c.typeRent
                        : p.type === 'utilities'
                          ? c.typeUtil
                          : p.type === 'booking'
                            ? c.typeBook
                            : c.typeDep}
                    </td>
                    <td className="py-3 px-3 text-slate-400">{p.method}</td>
                    <td className="py-3 px-3 font-mono tabular-nums text-right font-semibold text-white">
                      <div>{formatUsdSeed(p.amountUsd, lang).primary}</div>
                      <div className="text-[10px] font-normal text-slate-500">
                        {formatUsdSeed(p.amountUsd, lang).secondary}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {p.status === 'completed' ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                          <Check className="w-3.5 h-3.5" />
                          {c.completed}
                        </span>
                      ) : (
                        <div className="flex items-center gap-3">
                          <span className={p.status === 'overdue' ? 'text-rose-400 font-semibold' : 'text-amber-400 font-semibold'}>
                            {p.status === 'overdue' ? c.overdue : c.pending}
                          </span>
                          <button
                            type="button"
                            onClick={() => markPaymentCompleted(p.id)}
                            className="px-2.5 py-1 text-[11px] font-bold text-[#070B12] bg-emerald-500 hover:bg-emerald-400 cursor-pointer"
                          >
                            {c.confirmBtn}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* TICKETS */}
      {tab === 'tickets' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {tickets.map((tk) => {
            const kindLabel =
              tk.kind === 'complaint' ? c.kindComplaint : tk.kind === 'suggestion' ? c.kindIdea : c.kindMaint;
            return (
              <article key={tk.id} className={`${CONSOLE_CARD_CLS} p-4 flex flex-col justify-between gap-4`}>
                <div className="space-y-1.5">
                  <div className="text-[11px] font-mono text-emerald-400">
                    {kindLabel} · {c.unitPrefix} {tk.apartmentCode} · {formatDateRu(tk.createdAt)}
                  </div>
                  <h3 className="text-sm font-bold text-white leading-snug">{tk.title}</h3>
                  <p className="text-xs text-slate-300 leading-relaxed">{tk.message}</p>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-400 truncate">{tk.authorName}</span>
                  <select
                    value={tk.status}
                    onChange={(e) => updateTicketStatus(tk.id, e.target.value as TicketStatus)}
                    className={CONSOLE_SELECT_CLS}
                  >
                    <option value="new">{c.stNew}</option>
                    <option value="in_progress">{c.stProg}</option>
                    <option value="resolved">{c.stDone}</option>
                  </select>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* BOOKINGS & CHAT */}
      {tab === 'chat' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <section className={`lg:col-span-5 ${CONSOLE_CARD_CLS} overflow-hidden`}>
            <div className="px-4 py-3 border-b border-slate-800">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">{c.bookingsTitle}</h2>
            </div>
            {bookings.length === 0 ? (
              <div className="p-5 text-xs text-slate-400 leading-relaxed">{c.noBookings}</div>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {bookings.map((b) => (
                  <div key={b.id} className="p-4 space-y-1 text-xs">
                    <div className="flex justify-between font-bold text-white">
                      <span>
                        {b.guestName} · {c.unitPrefix} {b.apartmentCode}
                      </span>
                      <span className="font-mono tabular-nums text-emerald-400">
                        {formatUsdSeed(b.totalUsd, lang).primary}
                      </span>
                    </div>
                    <div className="text-slate-300 font-mono tabular-nums">
                      {formatDateRu(b.checkIn)} — {formatDateRu(b.checkOut)} · {b.guests} {c.guestsUnit}
                    </div>
                    <div className="text-slate-500">
                      {b.guestEmail} {b.guestPhone ? `· ${b.guestPhone}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className={`lg:col-span-7 ${CONSOLE_CARD_CLS} flex flex-col h-[460px]`}>
            <div className="px-4 py-3 border-b border-slate-800">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">{c.chatTitle}</h2>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {chatMessages.map((msg) => (
                <div key={msg.id} className={`flex flex-col ${msg.sender === 'owner' ? 'items-end' : 'items-start'}`}>
                  <div className="text-[11px] text-slate-500 mb-1">
                    {msg.authorName} · {msg.timestamp}
                  </div>
                  <div
                    className={`max-w-[82%] px-3.5 py-2 text-xs sm:text-sm leading-relaxed border ${
                      msg.sender === 'owner'
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-50'
                        : 'bg-[#141B2B] border-slate-700 text-slate-100'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={handleReply} className="p-3 border-t border-slate-800 flex gap-2">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={c.chatPh}
                className={CONSOLE_INPUT_CLS}
              />
              <button
                type="submit"
                className="px-4 bg-emerald-500 hover:bg-emerald-400 text-[#070B12] flex items-center gap-1.5 text-xs font-bold cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{c.sendBtn}</span>
              </button>
            </form>
          </section>
        </div>
      )}

      {/* NOTIFICATIONS */}
      {tab === 'notifications' && (
        <section className={`${CONSOLE_CARD_CLS} overflow-hidden`}>
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">{c.notifsTitle}</h2>
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 cursor-pointer"
            >
              {c.markAllRead}
            </button>
          </div>
          <div className="divide-y divide-slate-800/80">
            {notifications.map((n) => (
              <div key={n.id} className={`${CONSOLE_ROW_CLS} border-0 ${!n.read ? 'bg-emerald-500/5' : ''}`}>
                <div>
                  <div className="text-xs sm:text-sm font-semibold text-white">{n.title}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{n.detail}</div>
                </div>
                <div className="text-xs text-slate-500 font-mono whitespace-nowrap shrink-0">{n.timestamp}</div>
              </div>
            ))}
          </div>
        </section>
      )}
    </ConsoleWorkspaceShell>
  );
}
