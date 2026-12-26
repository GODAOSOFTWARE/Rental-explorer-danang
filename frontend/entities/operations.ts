export interface TenantRecord {
  id: string;
  fullName: string;
  nationality: string;
  email: string;
  phone: string;
  apartmentId: string;
  apartmentCode: string;
  leaseStart: string;
  leaseEnd: string;
  monthlyRentUsd: number;
  depositStatus: 'paid' | 'pending';
  paymentStatus: 'paid' | 'due_soon' | 'overdue';
  passportVerified: boolean;
  notes: string;
}

export interface PaymentRecord {
  id: string;
  tenantName: string;
  apartmentCode: string;
  date: string;
  amountUsd: number;
  type: 'rent' | 'deposit' | 'utilities' | 'booking';
  method: 'SEPA / Wise' | 'Банк VN (QR)' | 'Карта Visa/MC' | 'USDT TRC-20';
  status: 'completed' | 'pending' | 'overdue';
}

export type TicketKind = 'complaint' | 'suggestion' | 'maintenance';
export type TicketStatus = 'new' | 'in_progress' | 'resolved';

export interface TicketRecord {
  id: string;
  kind: TicketKind;
  status: TicketStatus;
  title: string;
  message: string;
  authorName: string;
  apartmentCode: string;
  createdAt: string;
  priority: 'low' | 'medium' | 'high';
}

export interface BookingRecord {
  id: string;
  apartmentId: string;
  apartmentCode: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  totalUsd: number;
  createdAt: string;
  status: 'confirmed' | 'awaiting_checkin';
}

export interface NotificationRecord {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  category: 'booking' | 'payment' | 'ticket' | 'chat';
  read: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'guest' | 'owner';
  authorName: string;
  apartmentCode?: string;
  text: string;
  timestamp: string;
}
