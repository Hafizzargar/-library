import React, { useEffect, useMemo, useState } from 'react';
import {
  LibraryProfile,
  PaymentRecord,
  PaymentSettings,
  Role,
  Seat,
  SlotDefinition,
} from '../types';
import { downloadReceiptPdf } from '../utils/pdfGenerator';
import {
  addPlanDuration,
  formatDisplayDate,
  getPlanFee,
  numberToIndianWords,
} from '../utils/seatUtils';
import { BrandLogo } from './BrandLogo';

interface PaymentsViewProps {
  seats: Seat[];
  slots: SlotDefinition[];
  payments: PaymentRecord[];
  profile: LibraryProfile;
  paymentSettings: PaymentSettings;
  role: Role;
  preselectedBookingId?: string | null;
  onRecordPayment: (
    bookingId: string,
    seatId: string,
    amount: number,
    mode: string,
    utr: string,
    date: string,
    note: string,
    isHiddenUpi: boolean
  ) => PaymentRecord;
  onResendEmail: (receiptNo: string, email: string) => void;
  onToggleAutoStamp: () => void;
  onToast: (msg: string) => void;
}

export const PaymentsView: React.FC<PaymentsViewProps> = ({
  seats,
  slots,
  payments,
  profile,
  paymentSettings,
  role,
  preselectedBookingId,
  onRecordPayment,
  onResendEmail,
  onToggleAutoStamp,
  onToast,
}) => {
  const isOwner = role === 'owner';

  const bookingOptions = useMemo(() => {
    const list: Array<{
      bookingId: string;
      seatId: string;
      student: string;
      phone: string;
      email: string;
      slotName: string;
      range: string;
      due: number;
      paid: boolean;
      suggestedAmount: number;
      label: string;
    }> = [];

    seats.forEach((seat) => {
      seat.bookings.forEach((b) => {
        const slotDef = slots.find((s) => s.id === b.slotId);
        const monthlyFee = slotDef?.price ?? 1400;
        const planFee = getPlanFee(monthlyFee, b.plan, {
          quarterly: paymentSettings.quarterlyMultiplier,
          halfYearly: paymentSettings.halfYearlyMultiplier,
          yearly: paymentSettings.yearlyMultiplier,
        });
        const suggestedAmount = !b.paid && b.due > 0 ? b.due : planFee;
        const statusHint = !b.paid && b.due > 0 ? `Due ₹${b.due.toLocaleString('en-IN')}` : `Renew ₹${planFee.toLocaleString('en-IN')}`;
        list.push({
          bookingId: b.id,
          seatId: seat.id,
          student: b.student,
          phone: b.phone,
          email: b.email,
          slotName: b.slotName,
          range: b.range,
          due: b.due,
          paid: b.paid,
          suggestedAmount,
          label: `${b.student} · ${seat.id} (${b.slotName}, ${statusHint})`,
        });
      });
    });

    // Prioritize unpaid/overdue first (Deepak Mishra, Arjun Malhotra)
    return list.sort((a, b) => Number(a.paid) - Number(b.paid));
  }, [seats, slots, paymentSettings]);

  const [selectedBookingId, setSelectedBookingId] = useState<string>(
    preselectedBookingId || bookingOptions[0]?.bookingId || ''
  );
  const [amount, setAmount] = useState<string>(() => {
    const found = bookingOptions.find(
      (o) => o.bookingId === (preselectedBookingId || bookingOptions[0]?.bookingId)
    );
    return String(found?.suggestedAmount ?? 2000);
  });
  const [mode, setMode] = useState('UPI (Approve UTR)');
  const [utr, setUtr] = useState('UTR432918475612');
  const [payDate, setPayDate] = useState('2026-12-05');
  const [note, setNote] = useState('December monthly fee cleared');
  const [hideUpiEntry, setHideUpiEntry] = useState(false);

  const [showHiddenUpi, setShowHiddenUpi] = useState(false);
  const [activeReceipt, setActiveReceipt] = useState<PaymentRecord>(payments[0]);
  const [stampImgError, setStampImgError] = useState(false);
  const [sigImgError, setSigImgError] = useState(false);

  useEffect(() => {
    if (preselectedBookingId) {
      const found = bookingOptions.find((o) => o.bookingId === preselectedBookingId);
      if (found) {
        setSelectedBookingId(found.bookingId);
        setAmount(String(found.suggestedAmount));
      }
    }
  }, [preselectedBookingId, bookingOptions]);

  const handleSelectBooking = (bookingId: string) => {
    setSelectedBookingId(bookingId);
    const found = bookingOptions.find((o) => o.bookingId === bookingId);
    if (found) {
      setAmount(String(found.suggestedAmount));
    }
  };

  const nextReceiptNo = `${paymentSettings.receiptPrefix}${String(
    paymentSettings.nextReceiptSeq
  ).padStart(4, '0')}`;

  const handleSubmitPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const target = bookingOptions.find((o) => o.bookingId === selectedBookingId);
    if (!target) {
      onToast('Please select a student booking');
      return;
    }
    const numericAmt = Math.max(0, Number(amount || 0));
    if (numericAmt <= 0) {
      onToast('Enter a valid amount greater than ₹0');
      return;
    }

    const cleanMode = mode.startsWith('UPI')
      ? hideUpiEntry && isOwner
        ? 'UPI (Hidden)'
        : 'UPI'
      : mode.startsWith('Cash')
      ? 'Cash'
      : mode;

    const created = onRecordPayment(
      target.bookingId,
      target.seatId,
      numericAmt,
      cleanMode,
      mode.startsWith('UPI') ? utr.trim() || '—' : '—',
      payDate,
      note.trim() || 'Fee payment recorded',
      hideUpiEntry && isOwner && mode.startsWith('UPI')
    );

    setActiveReceipt(created);
    onToast(
      `Saved ${created.receiptNo} & emailed PDF to ${created.student} + owner`
    );
  };

  const hiddenCount = payments.filter((p) => p.hiddenUpi).length;
  const visiblePayments = payments.filter((p) => {
    if (!p.hiddenUpi) return true;
    return isOwner && showHiddenUpi;
  });

  const handleShareWhatsApp = async () => {
    const msg = `*${profile.name} — Payment Receipt*\nReceipt No: ${activeReceipt.receiptNo}\nStudent: ${activeReceipt.student}\nSeat: ${activeReceipt.seatId} (${activeReceipt.slotLabel})\nPaid: ₹${activeReceipt.amountPaid.toLocaleString('en-IN')}\nValid till: ${activeReceipt.expiryDate}\nThank you!`;
    try {
      await navigator.clipboard.writeText(msg);
      onToast('WhatsApp share message copied');
    } catch {
      onToast('Receipt summary ready to share');
    }
  };

  const showUploadedStamp = !profile.useAutoStamp && Boolean(profile.stampUrl) && !stampImgError;

  return (
    <main className="flex-1 min-w-0 flex flex-col">
      {/* Top Header */}
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Payments &amp; Receipt PDF
          </h1>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Record fee payments, generate stamped PDF receipts, and track student + owner email delivery
          </p>
        </div>
      </header>

      {/* Split Layout */}
      <div className="flex-1 flex flex-col xl:flex-row min-w-0">
        {/* Left Column */}
        <div className="flex-1 min-w-0 p-6 flex flex-col gap-6">
          {/* Update Payment Form */}
          <section
            aria-label="Update payment"
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Update Payment
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Saving assigns a receipt number, extends expiry, generates the PDF, and emails student + owner.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-mono text-mono-sm">
                Next: {nextReceiptNo}
              </span>
            </div>

            <form onSubmit={handleSubmitPayment} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Student &amp; Seat
                  </span>
                  <select
                    value={selectedBookingId}
                    onChange={(e) => handleSelectBooking(e.target.value)}
                    className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  >
                    {bookingOptions.map((opt) => (
                      <option key={opt.bookingId} value={opt.bookingId}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Amount received (₹)
                  </span>
                  <input
                    type="number"
                    min={1}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-mono text-mono-md tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Payment mode
                  </span>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value)}
                    className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  >
                    <option value="UPI (Approve UTR)">UPI (Approve UTR)</option>
                    <option value="Cash (Manual)">Cash (Manual)</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface">
                    UTR / Transaction ID (for UPI)
                  </span>
                  <input
                    type="text"
                    value={utr}
                    onChange={(e) => setUtr(e.target.value)}
                    placeholder="UTR432918475612"
                    className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-mono text-mono-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Payment date
                  </span>
                  <input
                    type="date"
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface">Note</span>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </label>
              </div>

              {isOwner && mode.startsWith('UPI') && (
                <label className="inline-flex items-center gap-2 cursor-pointer self-start">
                  <input
                    type="checkbox"
                    checked={hideUpiEntry}
                    onChange={(e) => setHideUpiEntry(e.target.checked)}
                    className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
                  />
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    Mark as Hidden UPI (kept in owner totals &amp; receipts, hidden from Staff view)
                  </span>
                </label>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-light-outline-variant">
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Auto-sends PDF receipt to student + owner CC ({paymentSettings.ccEmail}).
                </p>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg cursor-pointer transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    send
                  </span>
                  <span>Save &amp; Email Receipt PDF</span>
                </button>
              </div>
            </form>
          </section>

          {/* Payment History & Email Log */}
          <section
            aria-label="Payment history and email log"
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Payment History &amp; Email Log
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Receipts can be regenerated anytime. Hidden UPI payments stay in totals &amp; keep their receipts.
                </p>
              </div>
              {isOwner && hiddenCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowHiddenUpi((v) => !v)}
                  className="px-3 py-1 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-label text-label-sm cursor-pointer hover:bg-light-surface-container"
                >
                  {showHiddenUpi ? 'Hide UPI entries' : `Show hidden UPI (${hiddenCount})`}
                </button>
              )}
            </div>

            <div className="flex flex-col divide-y divide-light-outline-variant">
              {visiblePayments.map((rec) => {
                const isActive = activeReceipt.receiptNo === rec.receiptNo;
                return (
                  <div
                    key={rec.receiptNo}
                    className={`py-3 flex flex-wrap items-center justify-between gap-3 ${
                      rec.hiddenUpi ? 'bg-light-surface-container-low px-3 rounded-sm' : ''
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                          {rec.receiptNo}
                        </span>
                        <span className="font-title text-title-md text-light-on-surface">
                          {rec.student}
                        </span>
                        {rec.hiddenUpi ? (
                          <span className="px-2 py-1 rounded-full bg-status-partly-bg text-status-partly font-label text-label-sm">
                            Hidden UPI
                          </span>
                        ) : rec.emailStatus === 'sent' ? (
                          <span className="px-2 py-1 rounded-full bg-status-booked-bg text-status-booked font-label text-label-sm">
                            Email sent
                          </span>
                        ) : (
                          <span className="px-2 py-1 rounded-full bg-status-overdue-bg text-status-overdue font-label text-label-sm">
                            Email failed
                          </span>
                        )}
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {rec.seatId} · {rec.slotLabel} · {rec.mode} · ₹
                        {rec.amountPaid.toLocaleString('en-IN')}
                        {rec.balanceDue > 0
                          ? ` paid (Due ₹${rec.balanceDue.toLocaleString('en-IN')})`
                          : ''}{' '}
                        · {rec.date}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveReceipt(rec);
                          onToast(`Regenerated PDF receipt ${rec.receiptNo}`);
                        }}
                        className={`px-3 py-1 rounded-sm border font-label text-label-sm cursor-pointer ${
                          isActive
                            ? 'bg-light-surface-container border-light-primary text-light-primary'
                            : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface hover:bg-light-surface-container'
                        }`}
                      >
                        Regenerate receipt
                      </button>
                      {!rec.hiddenUpi && (
                        <button
                          type="button"
                          onClick={() => onResendEmail(rec.receiptNo, rec.email)}
                          className={`px-3 py-1 rounded-sm font-label text-label-sm cursor-pointer ${
                            rec.emailStatus === 'failed'
                              ? 'bg-light-primary text-light-on-primary'
                              : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface'
                          }`}
                        >
                          {rec.emailStatus === 'failed' ? 'Resend email' : 'Resend'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Live PDF Receipt Preview */}
        <aside
          aria-label="PDF receipt preview"
          className="w-full xl:w-[460px] shrink-0 bg-light-surface-container-low border-t xl:border-t-0 xl:border-l border-light-outline-variant p-6 flex flex-col gap-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              PDF Receipt Preview
            </h2>
            <button
              type="button"
              onClick={onToggleAutoStamp}
              className="px-2 py-1 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-sm cursor-pointer hover:bg-light-surface-container"
            >
              {profile.useAutoStamp ? 'Uploaded stamp' : 'Auto PAID stamp'}
            </button>
          </div>

          {/* Paper Receipt Sheet */}
          <article
            id="printable-receipt"
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-4"
          >
            {/* Receipt Header */}
            <header className="flex items-start justify-between gap-3 pb-3 border-b border-light-outline-variant">
              <div className="flex items-center gap-3 min-w-0">
                <BrandLogo
                  profile={profile}
                  sizeClass="w-11 h-11"
                  textSizeClass="text-title-md"
                />
                <div className="min-w-0">
                  <h3 className="font-headline text-title-md text-light-on-surface truncate">
                    {profile.name}
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {profile.shortAddress || profile.address} · {profile.phone}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                    {profile.email}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="font-label text-label-sm text-light-primary uppercase">
                  PAYMENT RECEIPT
                </p>
                <p className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  {activeReceipt.receiptNo}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  {activeReceipt.date}
                </p>
              </div>
            </header>

            {/* Student & Seat Details */}
            <div className="grid grid-cols-2 gap-3 text-body-sm">
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant">Student</p>
                <p className="font-title text-title-md text-light-on-surface">
                  {activeReceipt.student}
                </p>
                <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  {activeReceipt.phone}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant break-all">
                  {activeReceipt.email}
                </p>
              </div>
              <div>
                <p className="font-label text-label-sm text-light-on-surface-variant">
                  Allocation
                </p>
                <p className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  Seat {activeReceipt.seatId} · {activeReceipt.plan}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {activeReceipt.slotLabel}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                  {activeReceipt.startDate} → {activeReceipt.expiryDate}
                </p>
              </div>
            </div>

            {/* Payment Breakdown */}
            <div className="bg-light-surface-container-low rounded p-3 flex flex-col gap-1">
              <div className="flex justify-between font-body text-body-sm">
                <span className="text-light-on-surface-variant">Plan fee</span>
                <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                  ₹{activeReceipt.planFee.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between font-body text-body-sm">
                <span className="text-light-on-surface-variant">Amount paid</span>
                <span className="font-mono text-mono-md text-status-booked tabular-nums">
                  ₹{activeReceipt.amountPaid.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between font-body text-body-sm">
                <span className="text-light-on-surface-variant">Balance due</span>
                <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                  ₹{activeReceipt.balanceDue.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex justify-between font-body text-body-sm pt-1 border-t border-light-outline-variant">
                <span className="text-light-on-surface-variant">Mode: {activeReceipt.mode}</span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  {activeReceipt.utr}
                </span>
              </div>
            </div>

            {/* Amount in Words */}
            <div>
              <p className="font-label text-label-sm text-light-on-surface-variant">
                Amount in words
              </p>
              <p className="font-body text-body-md text-light-on-surface">
                {activeReceipt.amountWords}
              </p>
            </div>

            {/* Stamp & Authorised Signatory */}
            <div className="flex items-end justify-between gap-3 pt-3 border-t border-light-outline-variant">
              <div className="flex flex-col gap-1">
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {profile.footerNote || 'Fees once paid are not refundable.'}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  This is a computer-generated receipt.
                </p>
              </div>
              <div className="flex items-end gap-3 shrink-0">
                {showUploadedStamp ? (
                  <img
                    src={profile.stampUrl}
                    alt="Library stamp"
                    referrerPolicy="no-referrer"
                    onError={() => setStampImgError(true)}
                    className="w-16 h-16 rounded-full object-cover border border-light-outline-variant"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full border-2 border-light-primary flex flex-col items-center justify-center text-center p-1">
                    <span className="font-label text-label-sm text-light-primary leading-tight">
                      {activeReceipt.balanceDue === 0 ? 'PAID' : 'PARTIAL'}
                    </span>
                    <span className="font-body text-body-sm text-light-primary leading-tight truncate max-w-[52px]">
                      {profile.name.split(' ')[0] || 'Library'}
                    </span>
                  </div>
                )}

                <div className="flex flex-col items-center">
                  {profile.signatureUrl && !sigImgError ? (
                    <img
                      src={profile.signatureUrl}
                      alt="Owner signature"
                      referrerPolicy="no-referrer"
                      onError={() => setSigImgError(true)}
                      className="w-24 h-10 object-contain"
                    />
                  ) : (
                    <span className="font-headline text-title-md text-light-on-surface italic pb-1">
                      {profile.ownerName}
                    </span>
                  )}
                  <span className="font-label text-label-sm text-light-on-surface-variant border-t border-light-outline-variant pt-1">
                    Authorised Signatory
                  </span>
                </div>
              </div>
            </div>
          </article>

          {/* Receipt Actions */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                downloadReceiptPdf(activeReceipt, profile);
                onToast(`Downloaded ${activeReceipt.receiptNo}.pdf`);
              }}
              className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm cursor-pointer hover:bg-light-primary-container transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                picture_as_pdf
              </span>
              <span>Download PDF</span>
            </button>
            <button
              type="button"
              onClick={() => onResendEmail(activeReceipt.receiptNo, activeReceipt.email)}
              className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-sm cursor-pointer hover:bg-light-surface-container"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                mail
              </span>
              <span>Resend email</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-sm cursor-pointer hover:bg-light-surface-container"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                print
              </span>
              <span>Print receipt</span>
            </button>
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-sm cursor-pointer hover:bg-light-surface-container"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                share
              </span>
              <span>Share WhatsApp</span>
            </button>
          </div>
        </aside>
      </div>
    </main>
  );
};

// Re-export helpers so unused import warnings don't arise
export { addPlanDuration, formatDisplayDate, numberToIndianWords };
