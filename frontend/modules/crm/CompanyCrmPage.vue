<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import {
  Bell,
  Briefcase,
  Building2,
  CheckCheck,
  Cpu,
  CreditCard,
  Eye,
  Send,
  Shield,
  ShieldCheck,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-vue-next';
import {
  EMPLOYEE_ROLE_LABELS,
  EMPLOYEE_SCOPE_LABELS,
  MANAGED_TABLES_CATALOG,
  ROLE_PERMISSIONS,
  createDefaultRbacMatrix,
  type CompanyEmployeeRecord,
  type EmployeeRole,
} from '@frontend/entities/organization';
import type { ApartmentStatus } from '@frontend/entities/apartment';
import type { PaymentRecord, TicketStatus } from '@frontend/entities/operations';
import { useResidenceStore } from '@frontend/stores/useResidenceStore';
import { useCurrencyStore } from '@frontend/stores/useCurrencyStore';
import { companyCrmClasses } from '@frontend/modules/crm/companyCrmClasses';

type CrmTabId = 'units' | 'tenants' | 'tickets' | 'payments' | 'team' | 'chat';

const emit = defineEmits<{
  (e: 'openResidentCabinet'): void;
  (e: 'openFpsTour', id?: string): void;
  (e: 'openAdmin'): void;
  (e: 'backHome'): void;
}>();

const {
  building,
  apartments,
  tenants,
  payments,
  tickets,
  notifications,
  chatMessages,
  occupiedCount,
  unreadNotificationsCount,
  setApartmentStatus,
  updateTicketStatus,
  updatePaymentStatus,
  sendChatMessage,
  markNotificationRead,
  markAllNotificationsRead,
} = useResidenceStore();

const { formatUsd } = useCurrencyStore();

const TAB_ORDER: CrmTabId[] = ['units', 'tenants', 'tickets', 'payments', 'team', 'chat'];
const activeTab = ref<CrmTabId>('units');
const activeRole = ref<EmployeeRole>('owner');
const ownerReply = ref('');

const permissions = computed(() => ROLE_PERMISSIONS[activeRole.value]);
const rbacMatrix = createDefaultRbacMatrix();

const monthlyRevenueUsd = computed(() =>
  tenants.value.reduce((sum, t) => sum + t.monthlyRentUsd, 0),
);

const openTicketsCount = computed(
  () => tickets.value.filter((t) => t.status !== 'resolved').length,
);

const companyEmployees: CompanyEmployeeRecord[] = [
  {
    id: 'emp-1',
    companyId: 'cmp-leam',
    userId: 'usr-owner',
    userName: 'Нгуен Минь Ань',
    userEmail: 'owner@leam178.vn',
    role: 'owner',
    scope: 'all',
    buildingIds: ['le-am-178'],
    status: 'active',
    addedAt: '2025-03-01',
  },
  {
    id: 'emp-2',
    companyId: 'cmp-leam',
    userId: 'usr-rep',
    userName: 'Дмитрий Волков',
    userEmail: 'manager@leam178.vn',
    role: 'representative',
    scope: 'apartments',
    buildingIds: ['le-am-178'],
    status: 'active',
    addedAt: '2025-08-14',
  },
  {
    id: 'emp-3',
    companyId: 'cmp-leam',
    userId: 'usr-sup',
    userName: 'Чан Тхи Лан',
    userEmail: 'support@leam178.vn',
    role: 'support',
    scope: 'tickets',
    buildingIds: ['le-am-178'],
    status: 'active',
    addedAt: '2026-01-10',
  },
];

const roles: EmployeeRole[] = ['owner', 'representative', 'support'];

const inspectorMeta = computed(() => {
  switch (activeTab.value) {
    case 'units':
      return { tag: 'UNITS', title: 'Фонд апартаментов', desc: 'Оперативное управление статусами квартир (Свободна / Бронь / Занята) и мгновенный переход в 3D-тур.' };
    case 'tenants':
      return { tag: 'RESIDENTS', title: 'Реестр жильцов', desc: 'Активные договоры аренды, проверка паспортов, депозиты и статусы ежемесячных оплат.' };
    case 'tickets':
      return { tag: 'CRM DESK', title: 'Обращения жильцов', desc: 'Заявки на ремонт и предложения из Синего кабинета жильца с мгновенной сменой статуса.' };
    case 'payments':
      return { tag: 'LEDGER', title: 'Финансы и платежи', desc: 'Учёт аренды, депозитов и коммунальных счетов по методам SEPA/Wise, VN QR и USDT.' };
    case 'team':
      return { tag: 'RBAC', title: 'Сотрудники и права', desc: 'Матрица ролевого доступа по таблицам CRM для Владельца, Представителя и Техподдержки.' };
    default:
      return { tag: 'LIVE CHAT', title: 'Уведомления и чат', desc: 'Лента событий компании и прямые ответы жильцам с синхронизацией в их личный кабинет.' };
  }
});

function sendOwnerMessage(): void {
  if (!ownerReply.value.trim()) return;
  sendChatMessage({
    sender: 'owner',
    authorName: `CRM · ${EMPLOYEE_ROLE_LABELS[activeRole.value].ru}`,
    text: ownerReply.value,
  });
  ownerReply.value = '';
}

function stepTab(delta: -1 | 1): void {
  const idx = TAB_ORDER.indexOf(activeTab.value);
  const next = (idx + delta + TAB_ORDER.length) % TAB_ORDER.length;
  activeTab.value = TAB_ORDER[next];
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
});

onUnmounted(() => {
  window.removeEventListener('keydown', onConsoleKeyDown);
});
</script>

<template>
  <section :class="companyCrmClasses.shell">
    <!-- Top Console Header -->
    <header :class="companyCrmClasses.topBar">
      <div class="flex items-center gap-3.5">
        <div :class="companyCrmClasses.avatarIcon">
          <Briefcase class="size-5" />
        </div>
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <h1 :class="companyCrmClasses.title">Lê Am Hospitality Co., Ltd</h1>
            <span :class="companyCrmClasses.roleBadge">{{ EMPLOYEE_ROLE_LABELS[activeRole].ru }}</span>
          </div>
          <p :class="companyCrmClasses.sub">
            {{ building.name }} · {{ building.address }} · Company CRM Console
          </p>
        </div>
      </div>

      <div :class="companyCrmClasses.topActions">
        <button type="button" :class="companyCrmClasses.btnBlue" @click="emit('openResidentCabinet')">
          <UserCheck class="size-3.5" />
          <span>Синий кабинет жильца</span>
        </button>
        <button type="button" :class="companyCrmClasses.btnDark" @click="emit('openAdmin')">
          <Cpu class="size-3.5 text-amber-400" />
          <span>Админ 3D/API</span>
        </button>
        <button type="button" :class="companyCrmClasses.btnDark" @click="emit('backHome')">
          <span :class="companyCrmClasses.keycap">ESC</span>
          <span>На главную</span>
        </button>
      </div>
    </header>

    <!-- Telemetry & Role Switcher Strip -->
    <div :class="companyCrmClasses.telemetryBar">
      <div class="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span>Загрузка: <strong class="font-mono text-white">{{ occupiedCount }} / {{ apartments.length }}</strong></span>
        <span>·</span>
        <span>Выручка/мес: <strong class="font-mono text-emerald-400">{{ formatUsd(monthlyRevenueUsd) }}</strong></span>
        <span>·</span>
        <span>Жильцы: <strong class="font-mono text-white">{{ tenants.length }}</strong></span>
        <span>·</span>
        <span>Открытые заявки: <strong class="font-mono text-amber-300">{{ openTicketsCount }}</strong></span>
      </div>

      <div :class="companyCrmClasses.roleSwitchWrap" aria-label="Роль CRM">
        <button
          v-for="role in roles"
          :key="role"
          type="button"
          :class="activeRole === role ? companyCrmClasses.roleBtnActive : companyCrmClasses.roleBtnIdle"
          @click="activeRole = role"
        >
          {{ EMPLOYEE_ROLE_LABELS[role].ru }}
        </button>
      </div>
    </div>

    <!-- Console Tab Navigation (L1 / Q ... E / R1) -->
    <nav :class="companyCrmClasses.tabsBar" aria-label="Разделы CRM">
      <button type="button" :class="companyCrmClasses.shoulderBtn" @click="stepTab(-1)">L1 / Q</button>

      <div :class="companyCrmClasses.tabsTrack">
        <button
          type="button"
          :class="activeTab === 'units' ? companyCrmClasses.tabBtnActive : companyCrmClasses.tabBtnIdle"
          @click="activeTab = 'units'"
        >
          <Building2 class="size-3.5" />
          <span>Фонд квартир</span>
          <span class="font-mono opacity-75">{{ apartments.length }}</span>
        </button>
        <button
          type="button"
          :class="activeTab === 'tenants' ? companyCrmClasses.tabBtnActive : companyCrmClasses.tabBtnIdle"
          @click="activeTab = 'tenants'"
        >
          <Users class="size-3.5" />
          <span>Жильцы</span>
          <span class="font-mono opacity-75">{{ tenants.length }}</span>
        </button>
        <button
          type="button"
          :class="activeTab === 'tickets' ? companyCrmClasses.tabBtnActive : companyCrmClasses.tabBtnIdle"
          @click="activeTab = 'tickets'"
        >
          <Wrench class="size-3.5" />
          <span>Обращения CRM</span>
          <span class="font-mono opacity-75">{{ tickets.length }}</span>
        </button>
        <button
          type="button"
          :class="activeTab === 'payments' ? companyCrmClasses.tabBtnActive : companyCrmClasses.tabBtnIdle"
          @click="activeTab = 'payments'"
        >
          <CreditCard class="size-3.5" />
          <span>Финансы</span>
          <span class="font-mono opacity-75">{{ payments.length }}</span>
        </button>
        <button
          type="button"
          :class="activeTab === 'team' ? companyCrmClasses.tabBtnActive : companyCrmClasses.tabBtnIdle"
          @click="activeTab = 'team'"
        >
          <Shield class="size-3.5" />
          <span>Сотрудники и RBAC</span>
        </button>
        <button
          type="button"
          :class="activeTab === 'chat' ? companyCrmClasses.tabBtnActive : companyCrmClasses.tabBtnIdle"
          @click="activeTab = 'chat'"
        >
          <Bell class="size-3.5" />
          <span>Чат и события</span>
          <span class="font-mono opacity-75">{{ unreadNotificationsCount }}</span>
        </button>
      </div>

      <button type="button" :class="companyCrmClasses.shoulderBtn" @click="stepTab(1)">E / R1</button>
    </nav>

    <!-- Main 2-Column Console Split -->
    <div :class="companyCrmClasses.bodySplit">
      <!-- LEFT PANE -->
      <div :class="companyCrmClasses.leftPane">
        <template v-if="activeTab === 'units'">
          <div :class="companyCrmClasses.sectionHeader">ФОНД АПАРТАМЕНТОВ ({{ apartments.length }})</div>
          <div v-for="apt in apartments" :key="apt.id" :class="companyCrmClasses.consoleRow">
            <div>
              <div class="text-sm font-bold text-white">
                <span class="font-mono text-emerald-400">Unit {{ apt.code }}</span> · {{ apt.title }}
              </div>
              <div class="mt-0.5 text-xs text-slate-400">Этаж {{ apt.floor }} · {{ apt.areaSqm }} m² · {{ apt.viewLabel }}</div>
            </div>
            <div class="flex items-center gap-2.5">
              <span class="font-mono text-xs font-bold text-white">{{ formatUsd(apt.priceMonthlyUsd) }}/мес</span>
              <button type="button" :class="companyCrmClasses.btnDark" @click="emit('openFpsTour', apt.id)">
                <Eye class="size-3.5" />
                <span>3D</span>
              </button>
              <select
                :value="apt.status"
                :disabled="!permissions.canManageUnits"
                :class="companyCrmClasses.select"
                @change="setApartmentStatus(apt.id, ($event.target as HTMLSelectElement).value as ApartmentStatus)"
              >
                <option value="available">Свободна</option>
                <option value="reserved">Бронь</option>
                <option value="occupied">Занята</option>
              </select>
            </div>
          </div>
        </template>

        <template v-else-if="activeTab === 'tenants'">
          <div :class="companyCrmClasses.sectionHeader">АКТИВНЫЕ ЖИЛЬЦЫ И ДОГОВОРЫ</div>
          <div v-for="ten in tenants" :key="ten.id" :class="companyCrmClasses.consoleRow">
            <div class="max-w-xl">
              <div class="text-sm font-bold text-white">
                Кв. {{ ten.apartmentCode }} · {{ ten.fullName }}
                <span class="ml-1 font-normal text-slate-400">({{ ten.nationality }})</span>
              </div>
              <div class="mt-0.5 text-xs text-slate-400">{{ ten.email }} · {{ ten.phone }} · {{ ten.leaseStart }} → {{ ten.leaseEnd }}</div>
              <div class="mt-1 text-xs text-emerald-300/85">{{ ten.notes }}</div>
            </div>
            <div class="flex items-center gap-2.5">
              <span class="font-mono text-xs font-bold text-white">{{ formatUsd(ten.monthlyRentUsd) }}</span>
              <span
                :class="
                  ten.paymentStatus === 'paid'
                    ? companyCrmClasses.paidPill
                    : ten.paymentStatus === 'overdue'
                      ? companyCrmClasses.dangerPill
                      : companyCrmClasses.warnPill
                "
              >
                {{ ten.paymentStatus === 'paid' ? 'Оплачено' : ten.paymentStatus === 'overdue' ? 'Просрочка' : 'Скоро оплата' }}
              </span>
            </div>
          </div>
        </template>

        <template v-else-if="activeTab === 'tickets'">
          <div :class="companyCrmClasses.sectionHeader">ОБРАЩЕНИЯ И ЗАЯВКИ ЖИЛЬЦОВ</div>
          <div v-for="tkt in tickets" :key="tkt.id" :class="companyCrmClasses.consoleRow">
            <div class="max-w-xl">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-mono text-xs font-bold text-emerald-400">Кв. {{ tkt.apartmentCode }}</span>
                <span class="text-sm font-bold text-white">{{ tkt.title }}</span>
                <span
                  :class="
                    tkt.priority === 'high'
                      ? companyCrmClasses.dangerPill
                      : tkt.priority === 'medium'
                        ? companyCrmClasses.warnPill
                        : companyCrmClasses.infoPill
                  "
                >
                  {{ tkt.priority }}
                </span>
              </div>
              <p class="mt-1 text-xs text-slate-400">{{ tkt.message }}</p>
              <div class="mt-1 text-[11px] text-slate-500">{{ tkt.authorName }} · {{ tkt.createdAt }}</div>
            </div>
            <select
              :value="tkt.status"
              :disabled="!permissions.canManageTickets"
              :class="companyCrmClasses.select"
              @change="updateTicketStatus(tkt.id, ($event.target as HTMLSelectElement).value as TicketStatus)"
            >
              <option value="new">Новое</option>
              <option value="in_progress">В работе</option>
              <option value="resolved">Решено</option>
            </select>
          </div>
        </template>

        <template v-else-if="activeTab === 'payments'">
          <div :class="companyCrmClasses.sectionHeader">ЖУРНАЛ ПЛАТЕЖЕЙ И ДЕПОЗИТОВ</div>
          <div v-for="pay in payments" :key="pay.id" :class="companyCrmClasses.consoleRow">
            <div>
              <div class="text-sm font-bold text-white">Кв. {{ pay.apartmentCode }} · {{ pay.tenantName }}</div>
              <div class="mt-0.5 text-xs text-slate-400">{{ pay.date }} · {{ pay.method }} · {{ pay.type }}</div>
            </div>
            <div class="flex items-center gap-3">
              <span class="font-mono text-xs font-bold text-white">{{ formatUsd(pay.amountUsd) }}</span>
              <select
                :value="pay.status"
                :disabled="!permissions.canManagePayments"
                :class="companyCrmClasses.select"
                @change="updatePaymentStatus(pay.id, ($event.target as HTMLSelectElement).value as PaymentRecord['status'])"
              >
                <option value="completed">Оплачено</option>
                <option value="pending">Ожидает</option>
                <option value="overdue">Просрочено</option>
              </select>
            </div>
          </div>
        </template>

        <template v-else-if="activeTab === 'team'">
          <div :class="companyCrmClasses.sectionHeader">СОТРУДНИКИ УПРАВЛЯЮЩЕЙ КОМПАНИИ</div>
          <div v-for="emp in companyEmployees" :key="emp.id" :class="companyCrmClasses.consoleRow">
            <div>
              <div class="text-sm font-bold text-white">{{ emp.userName }}</div>
              <div class="mt-0.5 text-xs text-slate-400">{{ emp.userEmail }} · {{ EMPLOYEE_SCOPE_LABELS[emp.scope].ru }}</div>
            </div>
            <span class="rounded-[3px] border px-2.5 py-1 text-[11px] font-bold" :class="EMPLOYEE_ROLE_LABELS[emp.role].badge">
              {{ EMPLOYEE_ROLE_LABELS[emp.role].ru }}
            </span>
          </div>

          <div :class="companyCrmClasses.sectionHeader" class="pt-3">МАТРИЦА ПРАВ RBAC ({{ EMPLOYEE_ROLE_LABELS[activeRole].ru }})</div>
          <div
            v-for="tbl in MANAGED_TABLES_CATALOG.filter((item) => item.category === 'crm')"
            :key="tbl.id"
            :class="companyCrmClasses.consoleRow"
          >
            <span class="text-xs font-bold text-white">{{ tbl.labelRu }}</span>
            <div class="flex items-center gap-1.5 font-mono text-[10px]">
              <span :class="rbacMatrix[activeRole][tbl.id].read ? companyCrmClasses.paidPill : companyCrmClasses.dangerPill">READ</span>
              <span :class="rbacMatrix[activeRole][tbl.id].create ? companyCrmClasses.paidPill : companyCrmClasses.dangerPill">CREATE</span>
              <span :class="rbacMatrix[activeRole][tbl.id].update ? companyCrmClasses.paidPill : companyCrmClasses.dangerPill">UPDATE</span>
              <span :class="rbacMatrix[activeRole][tbl.id].delete ? companyCrmClasses.paidPill : companyCrmClasses.dangerPill">DELETE</span>
            </div>
          </div>
        </template>

        <template v-else>
          <div class="flex items-center justify-between">
            <span :class="companyCrmClasses.sectionHeader">УВЕДОМЛЕНИЯ КОМПАНИИ ({{ unreadNotificationsCount }})</span>
            <button
              type="button"
              class="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 hover:underline"
              @click="markAllNotificationsRead"
            >
              <CheckCheck class="size-3.5" />
              <span>Прочитать все</span>
            </button>
          </div>
          <button
            v-for="ntf in notifications"
            :key="ntf.id"
            type="button"
            :class="companyCrmClasses.consoleRow"
            class="w-full text-left"
            @click="markNotificationRead(ntf.id)"
          >
            <div>
              <div class="flex items-center gap-2 text-xs font-bold text-white">
                <span v-if="!ntf.read" class="size-2 rounded-full bg-emerald-400" />
                <span>{{ ntf.title }}</span>
              </div>
              <div class="mt-0.5 text-xs text-slate-400">{{ ntf.detail }}</div>
            </div>
            <span class="text-[11px] text-slate-500">{{ ntf.timestamp }}</span>
          </button>

          <div :class="companyCrmClasses.sectionHeader" class="pt-3">ОТВЕТ В ЧАТ ЖИЛЬЦАМ</div>
          <div :class="companyCrmClasses.consoleRow" class="flex-col items-stretch gap-3">
            <div class="flex max-h-56 flex-col gap-2 overflow-y-auto pr-1">
              <div
                v-for="msg in chatMessages"
                :key="msg.id"
                class="rounded-[3px] border px-3.5 py-2 text-xs"
                :class="
                  msg.sender === 'owner'
                    ? 'border-emerald-500/40 bg-emerald-500/12 text-white'
                    : 'border-[#1E473B] bg-[#06110E] text-slate-200'
                "
              >
                <div class="mb-0.5 text-[10px] font-bold text-emerald-300">{{ msg.authorName }} · {{ msg.timestamp }}</div>
                <p>{{ msg.text }}</p>
              </div>
            </div>
            <form class="flex items-center gap-2" @submit.prevent="sendOwnerMessage">
              <input v-model="ownerReply" type="text" placeholder="Ответить жильцу..." :class="companyCrmClasses.input" />
              <button type="submit" :class="companyCrmClasses.btnEmerald" :disabled="!ownerReply.trim()">
                <Send class="size-3.5" />
                <span>Отправить</span>
              </button>
            </form>
          </div>
        </template>
      </div>

      <!-- RIGHT INSPECTOR COLUMN -->
      <aside :class="companyCrmClasses.rightPane">
        <div :class="companyCrmClasses.inspectorCard">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-bold text-emerald-400">Инспектор CRM</span>
            <span :class="companyCrmClasses.inspectorTag">{{ inspectorMeta.tag }}</span>
          </div>
          <h2 class="mt-2 font-serif text-base font-bold text-white">{{ inspectorMeta.title }}</h2>
          <div class="text-[11px] text-slate-400">Company Console · {{ EMPLOYEE_ROLE_LABELS[activeRole].ru }}</div>
          <p class="mt-2.5 text-xs leading-relaxed text-slate-300">{{ inspectorMeta.desc }}</p>
        </div>

        <div :class="companyCrmClasses.inspectorCard">
          <div class="text-xs font-bold text-emerald-400">Сводка по объекту</div>
          <div class="mt-3 divide-y divide-[#132E26] text-xs">
            <div class="flex justify-between py-2">
              <span class="text-slate-400">Здание</span>
              <span class="font-semibold text-white">{{ building.name }}</span>
            </div>
            <div class="flex justify-between py-2">
              <span class="text-slate-400">Занято / Всего</span>
              <span class="font-mono font-bold text-emerald-400">{{ occupiedCount }} / {{ apartments.length }}</span>
            </div>
            <div class="flex justify-between py-2">
              <span class="text-slate-400">Месячный оборот</span>
              <span class="font-mono font-bold text-white">{{ formatUsd(monthlyRevenueUsd) }}</span>
            </div>
            <div class="flex justify-between py-2">
              <span class="text-slate-400">Права правки юнитов</span>
              <span :class="permissions.canManageUnits ? 'text-emerald-400 font-bold' : 'text-rose-400'">
                {{ permissions.canManageUnits ? 'Да' : 'Нет' }}
              </span>
            </div>
            <div class="flex justify-between py-2">
              <span class="text-slate-400">Права финансов</span>
              <span :class="permissions.canManagePayments ? 'text-emerald-400 font-bold' : 'text-rose-400'">
                {{ permissions.canManagePayments ? 'Да' : 'Нет' }}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </div>

    <!-- Bottom Console Keybindings Bar -->
    <footer :class="companyCrmClasses.footerBar">
      <div class="flex flex-wrap items-center gap-4">
        <span class="inline-flex items-center gap-1.5">
          <span :class="companyCrmClasses.keycap">Q / E</span>
          <span>Разделы</span>
        </span>
        <span class="inline-flex items-center gap-1.5">
          <span :class="companyCrmClasses.keycap">ESC</span>
          <span>На главную</span>
        </span>
      </div>
      <span class="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
        <ShieldCheck class="size-3.5" />
        <span>CRM Активна · {{ EMPLOYEE_ROLE_LABELS[activeRole].ru }}</span>
      </span>
    </footer>
  </section>
</template>
