import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { ApartmentRecord, ApartmentStatus } from '@/src/entities/apartment/model/types';
import {
  INITIAL_APARTMENTS,
  INITIAL_CHAT_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PAYMENTS,
  INITIAL_TENANTS,
  INITIAL_TICKETS,
} from '@/src/entities/building/model/leAm178';
import type {
  BookingRecord,
  ChatMessage,
  NotificationRecord,
  PaymentRecord,
  TenantRecord,
  TicketKind,
  TicketRecord,
  TicketStatus,
} from '@/src/entities/operations/model/types';
import { generateId } from '@/src/shared/lib/format';

const STORAGE_KEY = 'le_am_178_state_v1';

interface PersistedState {
  apartments: ApartmentRecord[];
  tenants: TenantRecord[];
  payments: PaymentRecord[];
  tickets: TicketRecord[];
  bookings: BookingRecord[];
  notifications: NotificationRecord[];
  chatMessages: ChatMessage[];
}

function loadInitialState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (Array.isArray(parsed.apartments) && parsed.apartments.length > 0) {
        return {
          apartments: parsed.apartments,
          tenants: Array.isArray(parsed.tenants) ? parsed.tenants : INITIAL_TENANTS,
          payments: Array.isArray(parsed.payments) ? parsed.payments : INITIAL_PAYMENTS,
          tickets: Array.isArray(parsed.tickets) ? parsed.tickets : INITIAL_TICKETS,
          bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
          notifications: Array.isArray(parsed.notifications) ? parsed.notifications : INITIAL_NOTIFICATIONS,
          chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : INITIAL_CHAT_MESSAGES,
        };
      }
    }
  } catch {
    // Fallback to seed data if storage is unavailable
  }
  return {
    apartments: INITIAL_APARTMENTS,
    tenants: INITIAL_TENANTS,
    payments: INITIAL_PAYMENTS,
    tickets: INITIAL_TICKETS,
    bookings: [],
    notifications: INITIAL_NOTIFICATIONS,
    chatMessages: INITIAL_CHAT_MESSAGES,
  };
}

interface CreateBookingInput {
  apartmentId: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  totalUsd: number;
}

interface CreateTicketInput {
  kind: TicketKind;
  title: string;
  message: string;
  authorName: string;
  apartmentCode: string;
  priority: 'low' | 'medium' | 'high';
}

interface ResidenceStoreValue {
  apartments: ApartmentRecord[];
  tenants: TenantRecord[];
  payments: PaymentRecord[];
  tickets: TicketRecord[];
  bookings: BookingRecord[];
  notifications: NotificationRecord[];
  chatMessages: ChatMessage[];
  unreadNotificationsCount: number;
  createBooking: (input: CreateBookingInput) => BookingRecord;
  updateApartmentStatus: (apartmentId: string, status: ApartmentStatus) => void;
  updateApartmentPriceVnd: (apartmentId: string, priceVnd: number, vndPerUsd: number) => void;
  createTicket: (input: CreateTicketInput) => void;
  updateTicketStatus: (ticketId: string, status: TicketStatus) => void;
  markPaymentCompleted: (paymentId: string) => void;
  markAllNotificationsRead: () => void;
  sendChatMessage: (sender: 'guest' | 'owner', authorName: string, text: string, apartmentCode?: string) => void;
}

const ResidenceContext = createContext<ResidenceStoreValue | null>(null);

function currentTimeShort(): string {
  return new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(new Date());
}

export function ResidenceStoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadInitialState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  const createBooking = useCallback((input: CreateBookingInput): BookingRecord => {
    const apt = state.apartments.find((item) => item.id === input.apartmentId);
    const code = apt?.code ?? '—';
    const booking: BookingRecord = {
      id: generateId('bkg'),
      apartmentId: input.apartmentId,
      apartmentCode: code,
      guestName: input.guestName.trim(),
      guestEmail: input.guestEmail.trim(),
      guestPhone: input.guestPhone.trim(),
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      guests: input.guests,
      totalUsd: input.totalUsd,
      createdAt: new Date().toISOString().slice(0, 10),
      status: 'confirmed',
    };

    const payment: PaymentRecord = {
      id: generateId('pay'),
      tenantName: booking.guestName,
      apartmentCode: code,
      date: booking.createdAt,
      amountUsd: booking.totalUsd,
      type: 'booking',
      method: 'Карта Visa/MC',
      status: 'pending',
    };

    const notification: NotificationRecord = {
      id: generateId('ntf'),
      title: `Новая бронь · кв. ${code}`,
      detail: `${booking.guestName}: ${booking.checkIn} → ${booking.checkOut} ($${booking.totalUsd})`,
      timestamp: `Сегодня, ${currentTimeShort()}`,
      category: 'booking',
      read: false,
    };

    setState((prev) => ({
      ...prev,
      apartments: prev.apartments.map((item) =>
        item.id === input.apartmentId ? { ...item, status: 'reserved' } : item,
      ),
      bookings: [booking, ...prev.bookings],
      payments: [payment, ...prev.payments],
      notifications: [notification, ...prev.notifications],
    }));

    return booking;
  }, [state.apartments]);

  const updateApartmentStatus = useCallback((apartmentId: string, status: ApartmentStatus) => {
    setState((prev) => ({
      ...prev,
      apartments: prev.apartments.map((item) =>
        item.id === apartmentId ? { ...item, status } : item,
      ),
    }));
  }, []);

  const updateApartmentPriceVnd = useCallback(
    (apartmentId: string, priceVnd: number, vndPerUsd: number) => {
      const safeVnd = Math.max(0, Math.round(priceVnd));
      const approxUsd = Math.max(1, Math.round(safeVnd / Math.max(vndPerUsd, 1)));
      setState((prev) => ({
        ...prev,
        apartments: prev.apartments.map((item) =>
          item.id === apartmentId
            ? { ...item, priceMonthlyVnd: safeVnd, priceMonthlyUsd: approxUsd }
            : item,
        ),
      }));
    },
    [],
  );

  const createTicket = useCallback((input: CreateTicketInput) => {
    const ticket: TicketRecord = {
      id: generateId('tkt'),
      kind: input.kind,
      status: 'new',
      title: input.title.trim(),
      message: input.message.trim(),
      authorName: input.authorName.trim(),
      apartmentCode: input.apartmentCode,
      createdAt: new Date().toISOString().slice(0, 10),
      priority: input.priority,
    };

    const kindLabel =
      input.kind === 'complaint' ? 'жалоба' : input.kind === 'suggestion' ? 'предложение' : 'заявка';

    const notification: NotificationRecord = {
      id: generateId('ntf'),
      title: `Новая ${kindLabel} · кв. ${input.apartmentCode}`,
      detail: `${input.authorName}: ${input.title}`,
      timestamp: `Сегодня, ${currentTimeShort()}`,
      category: 'ticket',
      read: false,
    };

    setState((prev) => ({
      ...prev,
      tickets: [ticket, ...prev.tickets],
      notifications: [notification, ...prev.notifications],
    }));
  }, []);

  const updateTicketStatus = useCallback((ticketId: string, status: TicketStatus) => {
    setState((prev) => ({
      ...prev,
      tickets: prev.tickets.map((t) => (t.id === ticketId ? { ...t, status } : t)),
    }));
  }, []);

  const markPaymentCompleted = useCallback((paymentId: string) => {
    setState((prev) => {
      const target = prev.payments.find((p) => p.id === paymentId);
      return {
        ...prev,
        payments: prev.payments.map((p) =>
          p.id === paymentId ? { ...p, status: 'completed' } : p,
        ),
        tenants: target
          ? prev.tenants.map((t) =>
              t.apartmentCode === target.apartmentCode ? { ...t, paymentStatus: 'paid' } : t,
            )
          : prev.tenants,
      };
    });
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const sendChatMessage = useCallback(
    (sender: 'guest' | 'owner', authorName: string, text: string, apartmentCode?: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const msg: ChatMessage = {
        id: generateId('msg'),
        sender,
        authorName,
        apartmentCode,
        text: trimmed,
        timestamp: currentTimeShort(),
      };
      const notificationsToAdd: NotificationRecord[] =
        sender === 'guest'
          ? [
              {
                id: generateId('ntf'),
                title: `Сообщение в чате${apartmentCode ? ` · кв. ${apartmentCode}` : ''}`,
                detail: `${authorName}: ${trimmed.slice(0, 72)}`,
                timestamp: `Сегодня, ${msg.timestamp}`,
                category: 'chat',
                read: false,
              },
            ]
          : [];

      setState((prev) => ({
        ...prev,
        chatMessages: [...prev.chatMessages, msg],
        notifications: [...notificationsToAdd, ...prev.notifications],
      }));
    },
    [],
  );

  const unreadNotificationsCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications],
  );

  const value = useMemo<ResidenceStoreValue>(
    () => ({
      apartments: state.apartments,
      tenants: state.tenants,
      payments: state.payments,
      tickets: state.tickets,
      bookings: state.bookings,
      notifications: state.notifications,
      chatMessages: state.chatMessages,
      unreadNotificationsCount,
      createBooking,
      updateApartmentStatus,
      updateApartmentPriceVnd,
      createTicket,
      updateTicketStatus,
      markPaymentCompleted,
      markAllNotificationsRead,
      sendChatMessage,
    }),
    [
      state,
      unreadNotificationsCount,
      createBooking,
      updateApartmentStatus,
      updateApartmentPriceVnd,
      createTicket,
      updateTicketStatus,
      markPaymentCompleted,
      markAllNotificationsRead,
      sendChatMessage,
    ],
  );

  return <ResidenceContext.Provider value={value}>{children}</ResidenceContext.Provider>;
}

export function useResidenceStore(): ResidenceStoreValue {
  const ctx = useContext(ResidenceContext);
  if (!ctx) throw new Error('useResidenceStore must be used inside ResidenceStoreProvider');
  return ctx;
}
