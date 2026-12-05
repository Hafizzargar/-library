import { PlanType, Seat, SeatStatus, SlotDefinition, SlotId } from '../types';

export const STATUS_STYLES: Record<
  SeatStatus,
  { bg: string; text: string; dot: string; label: string }
> = {
  booked: {
    bg: 'bg-status-booked-bg',
    text: 'text-status-booked',
    dot: 'bg-status-booked',
    label: 'Fully booked',
  },
  partly: {
    bg: 'bg-status-partly-bg',
    text: 'text-status-partly',
    dot: 'bg-status-partly',
    label: 'Partly booked',
  },
  empty: {
    bg: 'bg-status-empty-bg',
    text: 'text-status-empty',
    dot: 'bg-status-empty',
    label: 'Empty',
  },
  expiring: {
    bg: 'bg-status-expiring-bg',
    text: 'text-status-expiring',
    dot: 'bg-status-expiring',
    label: 'Expiring in 7d',
  },
  overdue: {
    bg: 'bg-status-overdue-bg',
    text: 'text-status-overdue',
    dot: 'bg-status-overdue',
    label: 'Expired / unpaid',
  },
};

export function computeSeatStatus(seat: Seat): SeatStatus {
  if (seat.bookings.some((b) => !b.paid || b.due > 0)) {
    return 'overdue';
  }
  if (seat.bookings.some((b) => b.expiringSoon)) {
    return 'expiring';
  }
  if (seat.bookings.length === 0) {
    return 'empty';
  }
  const hasFullTime = seat.bookings.some((b) => b.slotId === 'fulltime');
  const hasMorning = seat.bookings.some((b) => b.slotId === 'morning');
  const hasDay = seat.bookings.some((b) => b.slotId === 'day');
  const hasEvening = seat.bookings.some((b) => b.slotId === 'evening');
  if (hasFullTime || (hasMorning && hasDay && hasEvening)) {
    return 'booked';
  }
  return 'partly';
}

export function isSlotOccupiedOnSeat(seat: Seat, slotId: SlotId): boolean {
  const hasFullTime = seat.bookings.some((b) => b.slotId === 'fulltime');
  if (slotId === 'fulltime') {
    return seat.bookings.some(
      (b) =>
        b.slotId === 'morning' ||
        b.slotId === 'day' ||
        b.slotId === 'evening' ||
        b.slotId === 'fulltime'
    );
  }
  if (hasFullTime && (slotId === 'morning' || slotId === 'day' || slotId === 'evening')) {
    return true;
  }
  return seat.bookings.some((b) => b.slotId === slotId);
}

export function isSeatEmptyAtTime(
  seat: Seat,
  timeStr: string,
  slots: SlotDefinition[]
): boolean {
  if (!timeStr) return true;
  const [hh, mm] = timeStr.split(':').map(Number);
  let min = hh * 60 + mm;
  if (hh < 5) min += 1440;
  for (const b of seat.bookings) {
    if (b.slotId === 'fulltime' && min >= 360 && min < 1320) return false;
    const slot = slots.find((s) => s.id === b.slotId);
    if (slot && min >= slot.startMin && min < slot.endMin) return false;
  }
  return true;
}

export function getSeatSummaryLine(seat: Seat): string {
  if (seat.status === 'empty') return 'Available';
  if (seat.status === 'overdue') {
    const due = seat.bookings.reduce((acc, b) => acc + (b.due || 0), 0);
    return due > 0 ? `Due ₹${due.toLocaleString('en-IN')}` : 'Expired';
  }
  if (seat.status === 'expiring') return 'Exp. in 7d';
  if (seat.bookings.some((b) => b.slotId === 'fulltime')) return 'Full Time';
  return `${seat.bookings.length}/4 slots`;
}

export function getPlanFee(
  monthlyPrice: number,
  plan: PlanType,
  multipliers?: { quarterly: number; halfYearly: number; yearly: number }
): number {
  const q = multipliers?.quarterly ?? 2.8;
  const h = multipliers?.halfYearly ?? 5.4;
  const y = multipliers?.yearly ?? 10.0;
  switch (plan) {
    case 'Monthly':
      return monthlyPrice;
    case 'Quarterly':
      return Math.round((monthlyPrice * q) / 50) * 50;
    case 'Half-Yearly':
      return Math.round((monthlyPrice * h) / 50) * 50;
    case 'Yearly':
      return Math.round((monthlyPrice * y) / 50) * 50;
  }
}

export function formatDisplayDate(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return String(isoOrDate);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = String(d.getDate()).padStart(2, '0');
  return `${day} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export function addPlanDuration(startIso: string, plan: PlanType): string {
  const d = new Date(startIso);
  if (Number.isNaN(d.getTime())) return '05 Jan 2027';
  const monthsToAdd =
    plan === 'Monthly' ? 1 : plan === 'Quarterly' ? 3 : plan === 'Half-Yearly' ? 6 : 12;
  d.setMonth(d.getMonth() + monthsToAdd);
  return formatDisplayDate(d);
}

export function numberToIndianWords(num: number): string {
  const n = Math.floor(Math.abs(num));
  if (n === 0) return 'Zero Rupees Only';

  const ones = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (x: number): string => {
    if (x === 0) return '';
    if (x < 20) return ones[x];
    const t = Math.floor(x / 10);
    const o = x % 10;
    return o ? `${tens[t]} ${ones[o]}` : tens[t];
  };

  const threeDigits = (x: number): string => {
    const h = Math.floor(x / 100);
    const rem = x % 100;
    const parts: string[] = [];
    if (h) parts.push(`${ones[h]} Hundred`);
    if (rem) parts.push(twoDigits(rem));
    return parts.join(' ');
  };

  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const rest = n % 1000;

  const parts: string[] = [];
  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (rest) parts.push(threeDigits(rest));

  return `${parts.join(' ').trim()} Rupees Only`;
}
