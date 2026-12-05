import { useCallback, useEffect, useRef, useState } from 'react';
import { LibraryProfileView } from './components/LibraryProfileView';
import { LoginView } from './components/LoginView';
import { PaymentSettingsView } from './components/PaymentSettingsView';
import { PaymentsView } from './components/PaymentsView';
import {
  AllocateSeatModal,
  ChangeSeatModal,
  ChangeSlotModal,
} from './components/SeatActionModals';
import { SeatMapView } from './components/SeatMapView';
import { Sidebar } from './components/Sidebar';
import { SlotsSeatsView } from './components/SlotsSeatsView';
import { StudentsView } from './components/StudentsView';
import {
  INITIAL_LIBRARY_PROFILE,
  INITIAL_PAYMENTS,
  INITIAL_PAYMENT_SETTINGS,
  INITIAL_SEATS,
  INITIAL_SLOTS,
} from './data/initialData';
import {
  Booking,
  LibraryProfile,
  NavTab,
  PaymentRecord,
  PaymentSettings,
  PlanType,
  Role,
  Seat,
  SlotDefinition,
  SlotId,
} from './types';
import {
  addPlanDuration,
  computeSeatStatus,
  formatDisplayDate,
  getPlanFee,
  numberToIndianWords,
} from './utils/seatUtils';

const STORAGE_KEY = 'study_library_seat_manager_v1';

interface PersistedState {
  seats: Seat[];
  slots: SlotDefinition[];
  payments: PaymentRecord[];
  profile: LibraryProfile;
  paymentSettings: PaymentSettings;
  role: Role;
}

function loadPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        seats: parsed.seats && parsed.seats.length > 0 ? parsed.seats : INITIAL_SEATS,
        slots: parsed.slots && parsed.slots.length > 0 ? parsed.slots : INITIAL_SLOTS,
        payments:
          parsed.payments && parsed.payments.length > 0
            ? parsed.payments
            : INITIAL_PAYMENTS,
        profile: parsed.profile || INITIAL_LIBRARY_PROFILE,
        paymentSettings: parsed.paymentSettings || INITIAL_PAYMENT_SETTINGS,
        role: parsed.role === 'staff' ? 'staff' : 'owner',
      };
    }
  } catch {
    // Fallback to initial seed data
  }
  return {
    seats: INITIAL_SEATS,
    slots: INITIAL_SLOTS,
    payments: INITIAL_PAYMENTS,
    profile: INITIAL_LIBRARY_PROFILE,
    paymentSettings: INITIAL_PAYMENT_SETTINGS,
    role: 'owner',
  };
}

export default function App() {
  const initial = useRef(loadPersistedState()).current;

  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [activeTab, setActiveTab] = useState<NavTab>('seat-map');
  const [role, setRole] = useState<Role>(initial.role);
  const [seats, setSeats] = useState<Seat[]>(initial.seats);
  const [slots, setSlots] = useState<SlotDefinition[]>(initial.slots);
  const [payments, setPayments] = useState<PaymentRecord[]>(initial.payments);
  const [profile, setProfile] = useState<LibraryProfile>(initial.profile);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(
    initial.paymentSettings
  );

  const [selectedSeatId, setSelectedSeatId] = useState<string>('S-04');
  const [preselectedBookingId, setPreselectedBookingId] = useState<string | null>(null);

  // Modals
  const [allocateModal, setAllocateModal] = useState<{
    open: boolean;
    seatId?: string;
    slotId?: SlotId;
  }>({ open: false });
  const [changeSlotModal, setChangeSlotModal] = useState<{
    open: boolean;
    seatId?: string;
    booking?: Booking;
  }>({ open: false });
  const [changeSeatModal, setChangeSeatModal] = useState<{
    open: boolean;
    seatId?: string;
    booking?: Booking;
  }>({ open: false });

  // Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2800);
  }, []);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        seats,
        slots,
        payments,
        profile,
        paymentSettings,
        role,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [seats, slots, payments, profile, paymentSettings, role]);

  const handleRoleChange = (nextRole: Role) => {
    setRole(nextRole);
    if (nextRole === 'staff' && activeTab === 'payment-settings') {
      setActiveTab('seat-map');
    }
    showToast(
      nextRole === 'owner'
        ? 'Switched to Owner role (full access)'
        : 'Switched to Staff role (UPI settings & totals hidden)'
    );
  };

  const handleAllocate = (payload: {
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
  }) => {
    const slotDef = slots.find((s) => s.id === payload.slotId) || slots[0];
    const startDisplay = formatDisplayDate(payload.startDateIso);
    const expiryDisplay = addPlanDuration(payload.startDateIso, payload.plan);
    const planFee = getPlanFee(slotDef.price, payload.plan, {
      quarterly: paymentSettings.quarterlyMultiplier,
      halfYearly: paymentSettings.halfYearlyMultiplier,
      yearly: paymentSettings.yearlyMultiplier,
    });
    const balanceDue = payload.paidNow ? Math.max(0, planFee - payload.amountPaid) : planFee;

    const newBooking: Booking = {
      id: `b-${Date.now()}`,
      slotId: payload.slotId,
      slotName: slotDef.name,
      range: slotDef.range,
      student: payload.student,
      phone: payload.phone,
      email: payload.email,
      plan: payload.plan,
      startDate: startDisplay,
      expiry: expiryDisplay,
      paid: payload.paidNow && balanceDue === 0,
      due: balanceDue,
    };

    setSeats((prev) =>
      prev.map((seat) => {
        if (seat.id !== payload.seatId) return seat;
        const updated: Seat = {
          ...seat,
          bookings: [...seat.bookings, newBooking],
        };
        updated.status = computeSeatStatus(updated);
        return updated;
      })
    );

    if (payload.paidNow && payload.amountPaid > 0) {
      const receiptNo = `${paymentSettings.receiptPrefix}${String(
        paymentSettings.nextReceiptSeq
      ).padStart(4, '0')}`;
      const newRec: PaymentRecord = {
        receiptNo,
        student: payload.student,
        phone: payload.phone,
        email: payload.email,
        seatId: payload.seatId,
        slotLabel: `${slotDef.name} (${slotDef.range})`,
        plan: payload.plan,
        startDate: startDisplay,
        expiryDate: expiryDisplay,
        planFee,
        amountPaid: payload.amountPaid,
        balanceDue,
        mode: payload.paymentMode,
        utr: payload.utr,
        date: startDisplay,
        note: 'New seat allocation fee',
        emailStatus: 'sent',
        hiddenUpi: false,
        amountWords: numberToIndianWords(payload.amountPaid),
      };
      setPayments((prev) => [newRec, ...prev]);
      setPaymentSettings((prev) => ({ ...prev, nextReceiptSeq: prev.nextReceiptSeq + 1 }));
    }

    setSelectedSeatId(payload.seatId);
    showToast(`Allocated ${slotDef.name} on ${payload.seatId} to ${payload.student}`);
  };

  const handleChangeSlotConfirm = (
    seatId: string,
    bookingId: string,
    newSlot: SlotDefinition
  ) => {
    setSeats((prev) =>
      prev.map((seat) => {
        if (seat.id !== seatId) return seat;
        const updatedBookings = seat.bookings.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                slotId: newSlot.id,
                slotName: newSlot.name,
                range: newSlot.range,
              }
            : b
        );
        const updated: Seat = { ...seat, bookings: updatedBookings };
        updated.status = computeSeatStatus(updated);
        return updated;
      })
    );
    showToast(`Updated slot to ${newSlot.name} on ${seatId}`);
  };

  const handleChangeSeatConfirm = (
    fromSeatId: string,
    toSeatId: string,
    bookingId: string
  ) => {
    let movedBooking: Booking | undefined;
    setSeats((prev) => {
      const source = prev.find((s) => s.id === fromSeatId);
      movedBooking = source?.bookings.find((b) => b.id === bookingId);
      if (!movedBooking) return prev;

      return prev.map((seat) => {
        if (seat.id === fromSeatId) {
          const updated: Seat = {
            ...seat,
            bookings: seat.bookings.filter((b) => b.id !== bookingId),
          };
          updated.status = computeSeatStatus(updated);
          return updated;
        }
        if (seat.id === toSeatId && movedBooking) {
          const updated: Seat = {
            ...seat,
            bookings: [...seat.bookings, movedBooking],
          };
          updated.status = computeSeatStatus(updated);
          return updated;
        }
        return seat;
      });
    });
    setSelectedSeatId(toSeatId);
    showToast(`Transferred booking from ${fromSeatId} to ${toSeatId}`);
  };

  const handleReleaseBooking = (seatId: string, booking: Booking) => {
    setSeats((prev) =>
      prev.map((seat) => {
        if (seat.id !== seatId) return seat;
        const updated: Seat = {
          ...seat,
          bookings: seat.bookings.filter((b) => b.id !== booking.id),
          history: [
            {
              student: booking.student,
              slot: `${booking.slotName} (${booking.range})`,
              dates: `${booking.startDate}–${booking.expiry}`,
            },
            ...seat.history,
          ],
        };
        updated.status = computeSeatStatus(updated);
        return updated;
      })
    );
    showToast(`Released ${booking.slotName} on ${seatId}`);
  };

  const handleRecordPayment = (
    bookingId: string,
    seatId: string,
    amount: number,
    mode: string,
    utr: string,
    dateIso: string,
    note: string,
    isHiddenUpi: boolean
  ): PaymentRecord => {
    const targetSeat = seats.find((s) => s.id === seatId);
    const targetBooking = targetSeat?.bookings.find((b) => b.id === bookingId);

    const receiptNo = `${paymentSettings.receiptPrefix}${String(
      paymentSettings.nextReceiptSeq
    ).padStart(4, '0')}`;
    const displayDate = formatDisplayDate(dateIso);

    const slotDef = slots.find((s) => s.id === targetBooking?.slotId);
    const baseMonthly = slotDef?.price ?? 1400;
    const plan = targetBooking?.plan ?? 'Monthly';
    const planFee =
      targetBooking && !targetBooking.paid && targetBooking.due > 0
        ? targetBooking.due
        : getPlanFee(baseMonthly, plan, {
            quarterly: paymentSettings.quarterlyMultiplier,
            halfYearly: paymentSettings.halfYearlyMultiplier,
            yearly: paymentSettings.yearlyMultiplier,
          });

    const balanceDue = Math.max(0, planFee - amount);
    const isRenewal = targetBooking?.paid ?? false;
    const newExpiry = isRenewal
      ? addPlanDuration(dateIso, plan)
      : targetBooking?.expiry || addPlanDuration(dateIso, plan);

    const newRecord: PaymentRecord = {
      receiptNo,
      student: targetBooking?.student || 'Student',
      phone: targetBooking?.phone || '',
      email: targetBooking?.email || 'student@example.in',
      seatId,
      slotLabel: targetBooking
        ? `${targetBooking.slotName} (${targetBooking.range})`
        : 'Day (10:00 AM–5:00 PM)',
      plan,
      startDate: isRenewal ? displayDate : targetBooking?.startDate || displayDate,
      expiryDate: newExpiry,
      planFee,
      amountPaid: amount,
      balanceDue,
      mode,
      utr,
      date: displayDate,
      note,
      emailStatus: 'sent',
      hiddenUpi: isHiddenUpi,
      amountWords: numberToIndianWords(amount),
    };

    setPayments((prev) => [newRecord, ...prev]);
    setPaymentSettings((prev) => ({
      ...prev,
      nextReceiptSeq: prev.nextReceiptSeq + 1,
    }));

    setSeats((prev) =>
      prev.map((seat) => {
        if (seat.id !== seatId) return seat;
        const updated: Seat = {
          ...seat,
          bookings: seat.bookings.map((b) =>
            b.id === bookingId
              ? {
                  ...b,
                  paid: balanceDue === 0,
                  due: balanceDue,
                  expiringSoon: false,
                  expiry: newExpiry,
                }
              : b
          ),
        };
        updated.status = computeSeatStatus(updated);
        return updated;
      })
    );

    return newRecord;
  };

  const handleResendEmail = (receiptNo: string, email: string) => {
    setPayments((prev) =>
      prev.map((p) => (p.receiptNo === receiptNo ? { ...p, emailStatus: 'sent' } : p))
    );
    showToast(`Receipt ${receiptNo} sent to ${email}`);
  };

  if (!isAuthenticated) {
    return (
      <>
        <LoginView
          profile={profile}
          onSignIn={(chosenRole) => {
            setRole(chosenRole);
            setIsAuthenticated(true);
            setActiveTab('seat-map');
          }}
          onCreateAccount={(data) => {
            setProfile((prev) => ({
              ...prev,
              name: data.libraryName,
              ownerName: data.ownerName,
              phone: data.phone,
              email: data.email,
              showFirstLoginPrompt: true,
            }));
            setRole('owner');
            setIsAuthenticated(true);
            setActiveTab('library-profile');
            showToast('Account created — opening first-login Library Profile setup');
          }}
          onToast={showToast}
        />
        {toastMsg && (
          <div
            role="status"
            aria-live="polite"
            className="fixed top-4 right-6 z-50 bg-light-primary text-light-on-primary px-4 py-2 rounded-md shadow-sm flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              check_circle
            </span>
            <span className="font-body text-body-md">{toastMsg}</span>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface text-light-on-surface">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        role={role}
        onChangeRole={handleRoleChange}
        profile={profile}
        onSignOut={() => {
          setIsAuthenticated(false);
          showToast('Signed out');
        }}
      />

      {activeTab === 'seat-map' && (
        <SeatMapView
          seats={seats}
          slots={slots}
          profile={profile}
          role={role}
          selectedSeatId={selectedSeatId}
          onSelectSeat={setSelectedSeatId}
          onOpenAllocateModal={(seatId, slotId) =>
            setAllocateModal({ open: true, seatId, slotId })
          }
          onOpenChangeSlotModal={(seatId, booking) =>
            setChangeSlotModal({ open: true, seatId, booking })
          }
          onOpenChangeSeatModal={(seatId, booking) =>
            setChangeSeatModal({ open: true, seatId, booking })
          }
          onPayOrRenew={(_seatId, booking) => {
            setPreselectedBookingId(booking.id);
            setActiveTab('payments');
          }}
          onReleaseBooking={handleReleaseBooking}
        />
      )}

      {activeTab === 'students' && (
        <StudentsView
          seats={seats}
          role={role}
          onInspectSeat={(seatId) => {
            setSelectedSeatId(seatId);
            setActiveTab('seat-map');
          }}
          onRecordPaymentForBooking={(_seatId, booking) => {
            setPreselectedBookingId(booking.id);
            setActiveTab('payments');
          }}
          onOpenAllocateModal={() => setAllocateModal({ open: true })}
        />
      )}

      {activeTab === 'slots' && (
        <SlotsSeatsView
          seats={seats}
          slots={slots}
          onUpdateSlotPrice={(slotId, newPrice) => {
            setSlots((prev) =>
              prev.map((s) => (s.id === slotId ? { ...s, price: newPrice } : s))
            );
            showToast('Slot rate updated');
          }}
          onAddSeat={(seatId, label) => {
            if (seats.some((s) => s.id === seatId)) {
              showToast(`Seat ${seatId} already exists`);
              return;
            }
            setSeats((prev) => [
              ...prev,
              { id: seatId, label, status: 'empty', bookings: [], history: [] },
            ]);
            showToast(`Added seat ${seatId}`);
          }}
          onUpdateSeatLabel={(seatId, label) => {
            setSeats((prev) =>
              prev.map((s) => (s.id === seatId ? { ...s, label } : s))
            );
            showToast(`Updated tags for ${seatId}`);
          }}
          onRemoveSeat={(seatId) => {
            setSeats((prev) => prev.filter((s) => s.id !== seatId));
            if (selectedSeatId === seatId && seats[0]) {
              setSelectedSeatId(seats[0].id);
            }
            showToast(`Removed empty seat ${seatId}`);
          }}
          onInspectSeat={(seatId) => {
            setSelectedSeatId(seatId);
            setActiveTab('seat-map');
          }}
        />
      )}

      {activeTab === 'payments' && (
        <PaymentsView
          seats={seats}
          slots={slots}
          payments={payments}
          profile={profile}
          paymentSettings={paymentSettings}
          role={role}
          preselectedBookingId={preselectedBookingId}
          onRecordPayment={handleRecordPayment}
          onResendEmail={handleResendEmail}
          onToggleAutoStamp={() =>
            setProfile((prev) => ({ ...prev, useAutoStamp: !prev.useAutoStamp }))
          }
          onToast={showToast}
        />
      )}

      {activeTab === 'payment-settings' && role === 'owner' && (
        <PaymentSettingsView
          settings={paymentSettings}
          onSaveSettings={(updated) => {
            setPaymentSettings(updated);
            showToast('Payment settings saved');
          }}
        />
      )}

      {activeTab === 'library-profile' && (
        <LibraryProfileView
          profile={profile}
          role={role}
          onUpdateProfile={setProfile}
          onToast={showToast}
        />
      )}

      {/* Modals */}
      <AllocateSeatModal
        open={allocateModal.open}
        seats={seats}
        slots={slots}
        paymentSettings={paymentSettings}
        initialSeatId={allocateModal.seatId}
        initialSlotId={allocateModal.slotId}
        onClose={() => setAllocateModal({ open: false })}
        onAllocate={handleAllocate}
      />

      <ChangeSlotModal
        open={changeSlotModal.open}
        seat={seats.find((s) => s.id === changeSlotModal.seatId)}
        booking={changeSlotModal.booking}
        slots={slots}
        onClose={() => setChangeSlotModal({ open: false })}
        onConfirm={handleChangeSlotConfirm}
      />

      <ChangeSeatModal
        open={changeSeatModal.open}
        fromSeatId={changeSeatModal.seatId}
        booking={changeSeatModal.booking}
        seats={seats}
        onClose={() => setChangeSeatModal({ open: false })}
        onConfirm={handleChangeSeatConfirm}
      />

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 right-6 z-50 bg-light-primary text-light-on-primary px-4 py-2 rounded-md shadow-sm flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            check_circle
          </span>
          <span className="font-body text-body-md">{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
