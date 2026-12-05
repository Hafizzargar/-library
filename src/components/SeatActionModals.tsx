import React, { useEffect, useMemo, useState } from 'react';
import { Booking, PaymentSettings, PlanType, Seat, SlotDefinition, SlotId } from '../types';
import {
  addPlanDuration,
  formatDisplayDate,
  getPlanFee,
  isSlotOccupiedOnSeat,
} from '../utils/seatUtils';

interface AllocateModalProps {
  open: boolean;
  seats: Seat[];
  slots: SlotDefinition[];
  paymentSettings: PaymentSettings;
  initialSeatId?: string;
  initialSlotId?: SlotId;
  onClose: () => void;
  onAllocate: (payload: {
    seatId: string;
    slotId: SlotId;
    student: string;
    phone: string;
    email: string;
    plan: PlanType;
    startDateIso: string;
    paidNow: boolean;
    amountPaid: number;
    paymentMode: string;
    utr: string;
  }) => void;
}

export const AllocateSeatModal: React.FC<AllocateModalProps> = ({
  open,
  seats,
  slots,
  paymentSettings,
  initialSeatId,
  initialSlotId,
  onClose,
  onAllocate,
}) => {
  const [seatId, setSeatId] = useState(initialSeatId || 'S-08');
  const [slotId, setSlotId] = useState<SlotId>(initialSlotId || 'day');
  const [student, setStudent] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [plan, setPlan] = useState<PlanType>('Monthly');
  const [startDateIso, setStartDateIso] = useState('2026-12-05');
  const [paidNow, setPaidNow] = useState(true);
  const [paymentMode, setPaymentMode] = useState('UPI');
  const [utr, setUtr] = useState('');

  useEffect(() => {
    if (open) {
      const targetSeat = seats.find((s) => s.id === (initialSeatId || seatId)) || seats[0];
      if (targetSeat) setSeatId(targetSeat.id);
      if (initialSlotId) {
        setSlotId(initialSlotId);
      } else if (targetSeat) {
        const firstFree = slots.find((sl) => !isSlotOccupiedOnSeat(targetSeat, sl.id));
        if (firstFree) setSlotId(firstFree.id);
      }
      setStudent('');
      setPhone('');
      setEmail('');
      setPlan('Monthly');
      setStartDateIso('2026-12-05');
      setPaidNow(true);
      setUtr('');
    }
  }, [open, initialSeatId, initialSlotId]);

  const currentSeat = seats.find((s) => s.id === seatId);
  const slotOccupied = currentSeat ? isSlotOccupiedOnSeat(currentSeat, slotId) : false;
  const selectedSlotDef = slots.find((s) => s.id === slotId) || slots[0];
  const fee = getPlanFee(selectedSlotDef.price, plan, {
    quarterly: paymentSettings.quarterlyMultiplier,
    halfYearly: paymentSettings.halfYearlyMultiplier,
    yearly: paymentSettings.yearlyMultiplier,
  });

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!student.trim() || !phone.trim() || slotOccupied) return;
    onAllocate({
      seatId,
      slotId,
      student: student.trim(),
      phone: phone.trim(),
      email: email.trim() || `${student.trim().toLowerCase().replace(/\s+/g, '.')}@gmail.com`,
      plan,
      startDateIso,
      paidNow,
      amountPaid: paidNow ? fee : 0,
      paymentMode,
      utr: utr.trim() || '—',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-3"
      role="dialog"
      aria-modal="true"
      aria-labelledby="allocate-modal-title"
    >
      <div className="w-full max-w-lg bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
        <header className="flex items-center justify-between gap-3 pb-3 border-b border-light-outline-variant">
          <div>
            <h2 id="allocate-modal-title" className="font-headline text-headline-md text-light-on-surface">
              Allocate Seat &amp; Time Slot
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Assign a student to an open seat slot and optionally issue an instant PDF receipt.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">Seat</span>
              <select
                value={seatId}
                onChange={(e) => setSeatId(e.target.value)}
                className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-md focus:border-light-primary focus:outline-none"
              >
                {seats.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id} {s.label ? `(${s.label})` : ''}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">Time slot</span>
              <select
                value={slotId}
                onChange={(e) => setSlotId(e.target.value as SlotId)}
                className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-body text-body-md focus:border-light-primary focus:outline-none"
              >
                {slots.map((sl) => {
                  const busy = currentSeat ? isSlotOccupiedOnSeat(currentSeat, sl.id) : false;
                  return (
                    <option key={sl.id} value={sl.id}>
                      {sl.name} ({sl.range}) {busy ? '— Occupied' : ''}
                    </option>
                  );
                })}
              </select>
            </label>
          </div>

          {slotOccupied && (
            <p className="px-3 py-2 rounded-sm bg-status-overdue-bg text-status-overdue font-body text-body-sm">
              {selectedSlotDef.name} overlaps with an existing booking on {seatId}. Choose another slot or seat.
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                Student full name *
              </span>
              <input
                type="text"
                required
                value={student}
                onChange={(e) => setStudent(e.target.value)}
                placeholder="e.g. Siddharth Kulkarni"
                className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-body text-body-md focus:border-light-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                Mobile number *
              </span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9820012345"
                className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-md focus:border-light-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="font-label text-label-sm text-light-on-surface">
                Email (for PDF receipt)
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@gmail.com"
                className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-body text-body-md focus:border-light-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">Plan</span>
              <select
                value={plan}
                onChange={(e) => setPlan(e.target.value as PlanType)}
                className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-body text-body-md focus:border-light-primary focus:outline-none"
              >
                <option value="Monthly">Monthly</option>
                <option value="Quarterly">Quarterly (3 mo)</option>
                <option value="Half-Yearly">Half-Yearly (6 mo)</option>
                <option value="Yearly">Yearly (12 mo)</option>
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">Start date</span>
              <input
                type="date"
                value={startDateIso}
                onChange={(e) => setStartDateIso(e.target.value)}
                className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-body text-body-md focus:border-light-primary focus:outline-none"
              />
            </label>
          </div>

          <div className="bg-light-surface-container-low rounded-md p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Calculated fee ({formatDisplayDate(startDateIso)} →{' '}
                {addPlanDuration(startDateIso, plan)})
              </span>
              <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                ₹{fee.toLocaleString('en-IN')}
              </span>
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={paidNow}
                onChange={(e) => setPaidNow(e.target.checked)}
                className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
              />
              <span className="font-label text-label-sm text-light-on-surface">
                Mark fee as paid now &amp; generate receipt
              </span>
            </label>

            {paidNow && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <select
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                  className="px-3 py-1 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-sm"
                >
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
                <input
                  type="text"
                  value={utr}
                  onChange={(e) => setUtr(e.target.value)}
                  placeholder="UTR / Ref (optional)"
                  className="px-3 py-1 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm"
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-light-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-label text-label-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={slotOccupied}
              className="px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-50 font-label text-label-lg cursor-pointer"
            >
              Confirm allocation
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface ChangeSlotModalProps {
  open: boolean;
  seat: Seat | undefined;
  booking: Booking | undefined;
  slots: SlotDefinition[];
  onClose: () => void;
  onConfirm: (seatId: string, bookingId: string, newSlot: SlotDefinition) => void;
}

export const ChangeSlotModal: React.FC<ChangeSlotModalProps> = ({
  open,
  seat,
  booking,
  slots,
  onClose,
  onConfirm,
}) => {
  const [targetSlotId, setTargetSlotId] = useState<SlotId>('morning');

  const availableSlots = useMemo(() => {
    if (!seat || !booking) return [];
    const seatWithoutBooking: Seat = {
      ...seat,
      bookings: seat.bookings.filter((b) => b.id !== booking.id),
    };
    return slots.filter(
      (sl) => sl.id !== booking.slotId && !isSlotOccupiedOnSeat(seatWithoutBooking, sl.id)
    );
  }, [seat, booking, slots]);

  useEffect(() => {
    if (open && availableSlots.length > 0) {
      setTargetSlotId(availableSlots[0].id);
    }
  }, [open, availableSlots]);

  if (!open || !seat || !booking) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-3"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
        <header className="flex items-center justify-between">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Change Time Slot · {seat.id}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </header>

        <p className="font-body text-body-md text-light-on-surface-variant">
          Moving <strong className="text-light-on-surface">{booking.student}</strong> from{' '}
          <span className="font-mono text-mono-sm">
            {booking.slotName} ({booking.range})
          </span>
        </p>

        {availableSlots.length === 0 ? (
          <p className="px-3 py-2 rounded bg-status-partly-bg text-status-partly font-body text-body-sm">
            No other empty slots available on {seat.id}. Try changing seat instead.
          </p>
        ) : (
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">
              Select new slot on {seat.id}
            </span>
            <select
              value={targetSlotId}
              onChange={(e) => setTargetSlotId(e.target.value as SlotId)}
              className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-body text-body-md"
            >
              {availableSlots.map((sl) => (
                <option key={sl.id} value={sl.id}>
                  {sl.name} ({sl.range}) — ₹{sl.price}/mo
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-light-outline-variant">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded bg-light-surface-container-low border border-light-outline-variant font-label text-label-sm cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={availableSlots.length === 0}
            onClick={() => {
              const slotObj = slots.find((s) => s.id === targetSlotId);
              if (slotObj) {
                onConfirm(seat.id, booking.id, slotObj);
                onClose();
              }
            }}
            className="px-4 py-2 rounded bg-light-primary text-light-on-primary disabled:opacity-50 font-label text-label-sm cursor-pointer"
          >
            Update slot
          </button>
        </div>
      </div>
    </div>
  );
};

interface ChangeSeatModalProps {
  open: boolean;
  fromSeatId: string | undefined;
  booking: Booking | undefined;
  seats: Seat[];
  onClose: () => void;
  onConfirm: (fromSeatId: string, toSeatId: string, bookingId: string) => void;
}

export const ChangeSeatModal: React.FC<ChangeSeatModalProps> = ({
  open,
  fromSeatId,
  booking,
  seats,
  onClose,
  onConfirm,
}) => {
  const [targetSeatId, setTargetSeatId] = useState('');

  const availableSeats = useMemo(() => {
    if (!fromSeatId || !booking) return [];
    return seats.filter(
      (s) => s.id !== fromSeatId && !isSlotOccupiedOnSeat(s, booking.slotId)
    );
  }, [fromSeatId, booking, seats]);

  useEffect(() => {
    if (open && availableSeats.length > 0) {
      setTargetSeatId(availableSeats[0].id);
    }
  }, [open, availableSeats]);

  if (!open || !fromSeatId || !booking) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-3"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
        <header className="flex items-center justify-between">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Move to Another Seat
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </header>

        <p className="font-body text-body-md text-light-on-surface-variant">
          Transferring <strong className="text-light-on-surface">{booking.student}</strong> (
          {booking.slotName}) from <span className="font-mono">{fromSeatId}</span>
        </p>

        {availableSeats.length === 0 ? (
          <p className="px-3 py-2 rounded bg-status-overdue-bg text-status-overdue font-body text-body-sm">
            No other seats have the {booking.slotName} slot free right now.
          </p>
        ) : (
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">
              Destination seat ({availableSeats.length} available)
            </span>
            <select
              value={targetSeatId}
              onChange={(e) => setTargetSeatId(e.target.value)}
              className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-md"
            >
              {availableSeats.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id} {s.label ? `· ${s.label}` : '· Standard desk'}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-light-outline-variant">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded bg-light-surface-container-low border border-light-outline-variant font-label text-label-sm cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={availableSeats.length === 0}
            onClick={() => {
              if (targetSeatId) {
                onConfirm(fromSeatId, targetSeatId, booking.id);
                onClose();
              }
            }}
            className="px-4 py-2 rounded bg-light-primary text-light-on-primary disabled:opacity-50 font-label text-label-sm cursor-pointer"
          >
            Transfer seat
          </button>
        </div>
      </div>
    </div>
  );
};
