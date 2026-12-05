import React, { useMemo, useState } from 'react';
import { Booking, Role, Seat } from '../types';

interface StudentsViewProps {
  seats: Seat[];
  role: Role;
  onInspectSeat: (seatId: string) => void;
  onRecordPaymentForBooking: (seatId: string, booking: Booking) => void;
  onOpenAllocateModal: () => void;
}

export const StudentsView: React.FC<StudentsViewProps> = ({
  seats,
  role,
  onInspectSeat,
  onRecordPaymentForBooking,
  onOpenAllocateModal,
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'paid' | 'expiring' | 'overdue'>('all');

  const allEntries = useMemo(() => {
    const rows: Array<{ seatId: string; seatLabel: string; booking: Booking }> = [];
    seats.forEach((seat) => {
      seat.bookings.forEach((booking) => {
        rows.push({ seatId: seat.id, seatLabel: seat.label, booking });
      });
    });
    return rows;
  }, [seats]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allEntries.filter(({ seatId, booking }) => {
      if (filter === 'paid' && (!booking.paid || booking.expiringSoon)) return false;
      if (filter === 'expiring' && !booking.expiringSoon) return false;
      if (filter === 'overdue' && booking.paid) return false;
      if (q) {
        return (
          booking.student.toLowerCase().includes(q) ||
          booking.phone.includes(q) ||
          booking.email.toLowerCase().includes(q) ||
          seatId.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allEntries, search, filter]);

  return (
    <main className="flex-1 min-w-0 flex flex-col">
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Students</h1>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Active memberships, slot schedules, expiry dates, and fee status across all seats
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAllocateModal}
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg cursor-pointer transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            person_add
          </span>
          <span>Allocate student</span>
        </button>
      </header>

      <div className="p-6 flex flex-col gap-6 max-w-6xl">
        {/* Search & Filter */}
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex items-center flex-1 min-w-[240px]">
            <span
              className="material-symbols-outlined text-title-md text-light-on-surface-variant absolute left-3 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name, phone, email, or seat (e.g. S-04)..."
              className="w-full pl-10 pr-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                ['all', `All (${allEntries.length})`],
                ['paid', 'Active & Paid'],
                ['expiring', 'Expiring (7d)'],
                ['overdue', 'Due / Unpaid'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`px-3 py-1 rounded-full font-label text-label-sm cursor-pointer transition-colors duration-state-change ${
                  filter === id
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        {/* Students Table */}
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-6 text-center">
              <p className="font-title text-title-md text-light-on-surface mb-1">
                No students match your filter
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Clear the search box or switch status tabs to view all active students.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                    <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">
                      Student
                    </th>
                    <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">
                      Seat &amp; Slot
                    </th>
                    <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">
                      Plan &amp; Expiry
                    </th>
                    <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant">
                      Fee Status
                    </th>
                    <th className="px-4 py-3 font-label text-label-sm text-light-on-surface-variant text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {filtered.map(({ seatId, seatLabel, booking }) => {
                    const badgeClass = !booking.paid
                      ? 'bg-status-overdue-bg text-status-overdue'
                      : booking.expiringSoon
                      ? 'bg-status-expiring-bg text-status-expiring'
                      : 'bg-status-booked-bg text-status-booked';
                    const badgeText = !booking.paid
                      ? role === 'owner'
                        ? `Due ₹${booking.due.toLocaleString('en-IN')}`
                        : 'Unpaid'
                      : booking.expiringSoon
                      ? 'Expiring soon'
                      : 'Paid';

                    return (
                      <tr
                        key={booking.id}
                        className="hover:bg-light-surface-container-low/60 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <p className="font-title text-title-md text-light-on-surface">
                            {booking.student}
                          </p>
                          <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                            {booking.phone} · {booking.email}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-mono text-mono-md text-light-on-surface tabular-nums">
                            {seatId}
                            {seatLabel ? ` · ${seatLabel}` : ''}
                          </p>
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            {booking.slotName} ({booking.range})
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-body text-body-md text-light-on-surface">
                            {booking.plan}
                          </p>
                          <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                            Exp: {booking.expiry}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex px-2 py-1 rounded-full font-label text-label-sm ${badgeClass}`}
                          >
                            {badgeText}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onInspectSeat(seatId)}
                              className="px-3 py-1 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-label text-label-sm hover:bg-light-surface-container cursor-pointer"
                            >
                              View seat
                            </button>
                            <button
                              type="button"
                              onClick={() => onRecordPaymentForBooking(seatId, booking)}
                              className="px-3 py-1 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container cursor-pointer"
                            >
                              {!booking.paid ? 'Collect fee' : 'Renew'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
};
