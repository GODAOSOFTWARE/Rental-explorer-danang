import { computed, ref } from 'vue';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import {
  auth,
  db,
  isFirebaseConfigured,
} from '@frontend/lib/firebase';
import {
  INITIAL_APARTMENTS,
  INITIAL_CHAT_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PAYMENTS,
  INITIAL_TENANTS,
  INITIAL_TICKETS,
  LE_AM_178_BUILDING,
} from '@frontend/entities/building';
import type { ApartmentRecord, ApartmentStatus } from '@frontend/entities/apartment';
import type {
  ChatMessage,
  NotificationRecord,
  PaymentRecord,
  TenantRecord,
  TicketKind,
  TicketRecord,
  TicketStatus,
} from '@frontend/entities/operations';

export interface BookingEntry {
  id: string;
  apartmentId: string;
  apartmentCode: string;
  guestName: string;
  email: string;
  contact: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  totalUsd: number;
  createdAt: number;
}

export interface CheckInEntry {
  id: string;
  apartmentCode: string;
  fullName: string;
  passportNumber: string;
  nationality: string;
  arrivalDate: string;
  contact: string;
  pinCode: string;
  createdAt: number;
}

const BOOKINGS_KEY = 'leam_bookings_vue_v1';
const CHECKINS_KEY = 'leam_checkins_vue_v1';

function loadList<T>(key: string): T[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

const apartments = ref<ApartmentRecord[]>(INITIAL_APARTMENTS.map((a) => ({ ...a })));
const bookings = ref<BookingEntry[]>(loadList<BookingEntry>(BOOKINGS_KEY));
const checkIns = ref<CheckInEntry[]>(loadList<CheckInEntry>(CHECKINS_KEY));
const tenants = ref<TenantRecord[]>(INITIAL_TENANTS.map((item) => ({ ...item })));
const payments = ref<PaymentRecord[]>(INITIAL_PAYMENTS.map((item) => ({ ...item })));
const tickets = ref<TicketRecord[]>(INITIAL_TICKETS.map((item) => ({ ...item })));
const notifications = ref<NotificationRecord[]>(INITIAL_NOTIFICATIONS.map((item) => ({ ...item })));
const chatMessages = ref<ChatMessage[]>(INITIAL_CHAT_MESSAGES.map((item) => ({ ...item })));

export function useResidenceStore() {
  const availableCount = computed(() => apartments.value.filter((a) => a.status === 'available').length);
  const occupiedCount = computed(() => apartments.value.filter((a) => a.status === 'occupied').length);
  const unreadNotificationsCount = computed(() => notifications.value.filter((n) => !n.read).length);

  function setApartmentStatus(apartmentId: string, status: ApartmentStatus): void {
    apartments.value = apartments.value.map((apt) =>
      apt.id === apartmentId ? { ...apt, status } : apt,
    );
  }

  function createTicket(payload: {
    kind: TicketKind;
    title: string;
    message: string;
    authorName: string;
    apartmentCode: string;
    priority?: 'low' | 'medium' | 'high';
  }): TicketRecord {
    const entry: TicketRecord = {
      id: `tkt-${Date.now()}`,
      kind: payload.kind,
      status: 'new',
      title: payload.title.trim(),
      message: payload.message.trim(),
      authorName: payload.authorName.trim() || 'Жилец',
      apartmentCode: payload.apartmentCode.trim() || '201',
      createdAt: new Date().toISOString().slice(0, 10),
      priority: payload.priority ?? 'medium',
    };
    tickets.value = [entry, ...tickets.value];
    notifications.value = [
      {
        id: `ntf-${Date.now()}`,
        title: `Новое обращение · кв. ${entry.apartmentCode}`,
        detail: `${entry.authorName}: ${entry.title}`,
        timestamp: 'Только что',
        category: 'ticket',
        read: false,
      },
      ...notifications.value,
    ];
    return entry;
  }

  function updateTicketStatus(ticketId: string, status: TicketStatus): void {
    tickets.value = tickets.value.map((tkt) =>
      tkt.id === ticketId ? { ...tkt, status } : tkt,
    );
  }

  function updatePaymentStatus(paymentId: string, status: PaymentRecord['status']): void {
    payments.value = payments.value.map((pay) =>
      pay.id === paymentId ? { ...pay, status } : pay,
    );
  }

  function sendChatMessage(payload: {
    sender: 'guest' | 'owner';
    authorName: string;
    text: string;
    apartmentCode?: string;
  }): ChatMessage {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const msg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: payload.sender,
      authorName: payload.authorName,
      apartmentCode: payload.apartmentCode,
      text: payload.text.trim(),
      timestamp: `${hh}:${mm}`,
    };
    chatMessages.value = [...chatMessages.value, msg];
    if (payload.sender === 'guest') {
      notifications.value = [
        {
          id: `ntf-chat-${Date.now()}`,
          title: `Сообщение от жильца · кв. ${payload.apartmentCode || '201'}`,
          detail: msg.text.slice(0, 90),
          timestamp: `${hh}:${mm}`,
          category: 'chat',
          read: false,
        },
        ...notifications.value,
      ];
    }
    return msg;
  }

  function markNotificationRead(id: string): void {
    notifications.value = notifications.value.map((n) =>
      n.id === id ? { ...n, read: true } : n,
    );
  }

  function markAllNotificationsRead(): void {
    notifications.value = notifications.value.map((n) => ({ ...n, read: true }));
  }

  async function createBooking(payload: Omit<BookingEntry, 'id' | 'createdAt'>): Promise<BookingEntry> {
    const entry: BookingEntry = {
      ...payload,
      id: `bk-${Date.now()}`,
      createdAt: Date.now(),
    };
    bookings.value = [entry, ...bookings.value];
    setApartmentStatus(payload.apartmentId, 'reserved');
    try {
      window.localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings.value));
    } catch {
      // ignore
    }

    if (isFirebaseConfigured && auth.currentUser) {
      try {
        await addDoc(collection(db, 'bookings'), {
          ...entry,
          userId: auth.currentUser.uid,
          createdAtServer: serverTimestamp(),
        });
      } catch (err) {
        console.warn('[ResidenceStore] Booking saved locally; Firestore sync skipped:', err);
      }
    }
    return entry;
  }

  async function createCheckIn(payload: Omit<CheckInEntry, 'id' | 'pinCode' | 'createdAt'>): Promise<CheckInEntry> {
    const pinCode = String(Math.floor(100000 + Math.random() * 900000));
    const entry: CheckInEntry = {
      ...payload,
      id: `ci-${Date.now()}`,
      pinCode,
      createdAt: Date.now(),
    };
    checkIns.value = [entry, ...checkIns.value];
    try {
      window.localStorage.setItem(CHECKINS_KEY, JSON.stringify(checkIns.value));
    } catch {
      // ignore
    }

    if (isFirebaseConfigured && auth.currentUser) {
      try {
        await addDoc(collection(db, 'checkins'), {
          ...entry,
          userId: auth.currentUser.uid,
          createdAtServer: serverTimestamp(),
        });
      } catch (err) {
        console.warn('[ResidenceStore] Check-in saved locally; Firestore sync skipped:', err);
      }
    }
    return entry;
  }

  function addApartment(payload: {
    code: string;
    title: string;
    floor: number;
    areaSqm: number;
    priceMonthlyUsd: number;
    category: ApartmentRecord['category'];
  }): ApartmentRecord {
    const cleanCode = payload.code.trim() || String(500 + apartments.value.length + 1);
    const rooms = payload.category === 'studio' ? 1 : payload.category === '1br' ? 1 : payload.category === '2br' ? 2 : 3;
    const entry: ApartmentRecord = {
      id: `apt-${cleanCode.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now().toString(36).slice(-3)}`,
      code: cleanCode,
      floor: Math.max(1, Math.min(25, Number(payload.floor) || 1)),
      title: payload.title.trim() || `Апартаменты ${cleanCode}`,
      category: payload.category,
      rooms,
      bedrooms: rooms,
      bathrooms: rooms >= 2 ? 2 : 1,
      areaSqm: Math.max(20, Number(payload.areaSqm) || 45),
      priceMonthlyUsd: Math.max(200, Number(payload.priceMonthlyUsd) || 680),
      priceNightlyUsd: Math.max(25, Math.round((Number(payload.priceMonthlyUsd) || 680) / 18)),
      depositUsd: Math.max(200, Number(payload.priceMonthlyUsd) || 680),
      status: 'available',
      viewLabel: 'Река Хан и панорама Дананга',
      exposure: 'Восток · Юг',
      maxGuests: Math.max(2, rooms * 2),
      description: 'Добавлено через Admin Command Console. Прямая аренда без комиссии.',
      amenities: ['Wi-Fi 1 Gbps', 'Кондиционер', 'Кухня', 'Балкон', 'Smart Lock'],
      photos: [apartments.value[0]?.photos[0] || '/assets/aistudio/unit-101.jpg'],
      videoSummary: '3D-тур доступен',
      slot: { x: 0, z: 0, width: 6, depth: 7, balconySide: 'south' },
    };
    apartments.value = [entry, ...apartments.value];
    return entry;
  }

  function addTenant(payload: {
    fullName: string;
    apartmentCode: string;
    leaseStart: string;
    leaseEnd: string;
    paymentStatus: TenantRecord['paymentStatus'];
  }): TenantRecord {
    const entry: TenantRecord = {
      id: `ten-${Date.now()}`,
      fullName: payload.fullName.trim() || 'Новый жилец',
      nationality: 'RU',
      apartmentId: apartments.value.find((a) => a.code === payload.apartmentCode)?.id || apartments.value[0]?.id || 'apt-101',
      apartmentCode: payload.apartmentCode.trim() || '101',
      phone: '+84 90 000 0000',
      email: 'resident@leam178.vn',
      leaseStart: payload.leaseStart || new Date().toISOString().slice(0, 10),
      leaseEnd: payload.leaseEnd || new Date(Date.now() + 86_400_000 * 180).toISOString().slice(0, 10),
      monthlyRentUsd: 680,
      depositStatus: 'paid',
      paymentStatus: payload.paymentStatus,
      passportVerified: true,
      notes: 'Добавлено через Admin Console',
    };
    tenants.value = [entry, ...tenants.value];
    return entry;
  }

  function addPayment(payload: {
    tenantName: string;
    apartmentCode: string;
    amountUsd: number;
    type: PaymentRecord['type'];
    status: PaymentRecord['status'];
  }): PaymentRecord {
    const entry: PaymentRecord = {
      id: `pay-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      tenantName: payload.tenantName.trim() || 'Жилец',
      apartmentCode: payload.apartmentCode.trim() || '101',
      type: payload.type,
      method: 'Банк VN (QR)',
      amountUsd: Math.max(10, Number(payload.amountUsd) || 680),
      status: payload.status,
    };
    payments.value = [entry, ...payments.value];
    return entry;
  }

  return {
    building: LE_AM_178_BUILDING,
    apartments,
    bookings,
    checkIns,
    tenants,
    payments,
    tickets,
    notifications,
    chatMessages,
    availableCount,
    occupiedCount,
    unreadNotificationsCount,
    setApartmentStatus,
    addApartment,
    addTenant,
    addPayment,
    createTicket,
    updateTicketStatus,
    updatePaymentStatus,
    sendChatMessage,
    markNotificationRead,
    markAllNotificationsRead,
    createBooking,
    createCheckIn,
  };
}
