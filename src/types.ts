export type Role = 'owner' | 'staff';

export type NavTab =
  | 'seat-map'
  | 'students'
  | 'slots'
  | 'payments'
  | 'payment-settings'
  | 'library-profile';

export type SlotId = 'morning' | 'day' | 'evening' | 'night' | 'fulltime';

export type SeatStatus = 'booked' | 'partly' | 'empty' | 'expiring' | 'overdue';

export type PlanType = 'Monthly' | 'Quarterly' | 'Half-Yearly' | 'Yearly';

export interface SlotDefinition {
  id: SlotId;
  name: string;
  range: string;
  startMin: number;
  endMin: number;
  price: number;
}

export interface Booking {
  id: string;
  slotId: SlotId;
  slotName: string;
  range: string;
  student: string;
  phone: string;
  email: string;
  plan: PlanType;
  startDate: string;
  expiry: string;
  paid: boolean;
  due: number;
  expiringSoon?: boolean;
}

export interface AllocationHistoryEntry {
  student: string;
  slot: string;
  dates: string;
}

export interface Seat {
  id: string;
  label: string;
  status: SeatStatus;
  bookings: Booking[];
  history: AllocationHistoryEntry[];
}

export interface PaymentRecord {
  receiptNo: string;
  student: string;
  phone: string;
  email: string;
  seatId: string;
  slotLabel: string;
  plan: PlanType;
  startDate: string;
  expiryDate: string;
  planFee: number;
  amountPaid: number;
  balanceDue: number;
  mode: string;
  utr: string;
  date: string;
  note: string;
  emailStatus: 'sent' | 'failed';
  hiddenUpi?: boolean;
  amountWords: string;
}

export interface LibraryProfile {
  name: string;
  ownerName: string;
  phone: string;
  email: string;
  gstin: string;
  address: string;
  shortAddress: string;
  footerNote: string;
  logoUrl: string;
  hasLogo: boolean;
  stampUrl: string;
  useAutoStamp: boolean;
  signatureUrl: string;
  showFirstLoginPrompt: boolean;
}

export interface PaymentSettings {
  upiId: string;
  merchantName: string;
  receiptPrefix: string;
  nextReceiptSeq: number;
  ccEmail: string;
  autoSendPdf: boolean;
  hideHiddenUpiFromStaff: boolean;
  quarterlyMultiplier: number;
  halfYearlyMultiplier: number;
  yearlyMultiplier: number;
}
