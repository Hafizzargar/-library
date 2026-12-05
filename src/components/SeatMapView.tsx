import React, { useMemo, useState } from 'react';
import {
  Booking,
  LibraryProfile,
  Role,
  Seat,
  SeatStatus,
  SlotDefinition,
  SlotId,
} from '../types';
import {
  getSeatSummaryLine,
  isSeatEmptyAtTime,
  isSlotOccupiedOnSeat,
  STATUS_STYLES,
} from '../utils/seatUtils';

interface SeatMapViewProps {
  seats: Seat[];
  slots: SlotDefinition[];
  profile: LibraryProfile;
  role: Role;
  selectedSeatId: string;
  onSelectSeat: (seatId: string) => void;
  onOpenAllocateModal: (seatId?: string, slotId?: SlotId) => void;
  onOpenChangeSlotModal: (seatId: string, booking: Booking) => void;
  onOpenChangeSeatModal: (seatId: string, booking: Booking) => void;
  onPayOrRenew: (seatId: string, booking: Booking) => void;
  onReleaseBooking: (seatId: string, booking: Booking) => void;
}

export const SeatMapView: React.FC<SeatMapViewProps> = ({
  seats,
  slots,
  profile,
  role,
  selectedSeatId,
  onSelectSeat,
  onOpenAllocateModal,
  onOpenChangeSlotModal,
  onOpenChangeSeatModal,
  onPayOrRenew,
  onReleaseBooking,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [timeFilter, setTimeFilter] = useState('');
  const [slotFilter, setSlotFilter] = useState<'' | SlotId>('');
  const [statusFilter, setStatusFilter] = useState<'all' | SeatStatus>('all');

  const isOwner = role === 'owner';

  const metrics = useMemo(() => {
    const total = seats.length;
    const occupied = seats.filter((s) => s.status === 'booked').length;
    const partly = seats.filter((s) => s.status === 'partly').length;
    const empty = seats.filter((s) => s.status === 'empty').length;
    const expiring = seats.filter((s) => s.status === 'expiring').length;
    const pendingMoney = seats.reduce(
      (acc, seat) =>
        acc + seat.bookings.reduce((bAcc, b) => bAcc + (b.paid ? 0 : b.due || 0), 0),
      0
    );
    return { total, occupied, partly, empty, expiring, pendingMoney };
  }, [seats]);

  const filteredSeats = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return seats.filter((seat) => {
      if (statusFilter !== 'all' && seat.status !== statusFilter) return false;
      if (timeFilter && !isSeatEmptyAtTime(seat, timeFilter, slots)) return false;
      if (slotFilter && isSlotOccupiedOnSeat(seat, slotFilter)) return false;
      if (q) {
        const seatMatch =
          seat.id.toLowerCase().includes(q) ||
          (seat.label && seat.label.toLowerCase().includes(q));
        const studentMatch = seat.bookings.some(
          (b) => b.student.toLowerCase().includes(q) || b.phone.includes(q)
        );
        if (!seatMatch && !studentMatch) return false;
      }
      return true;
    });
  }, [seats, slots, searchQuery, timeFilter, slotFilter, statusFilter]);

  const hasActiveFilter =
    searchQuery.trim() !== '' ||
    timeFilter !== '' ||
    slotFilter !== '' ||
    statusFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setTimeFilter('');
    setSlotFilter('');
    setStatusFilter('all');
  };

  const selectedSeat = useMemo(
    () => seats.find((s) => s.id === selectedSeatId) || seats[0],
    [seats, selectedSeatId]
  );

  const regularSlots = useMemo(
    () => slots.filter((s) => s.id !== 'fulltime'),
    [slots]
  );

  const renderBookingCard = (b: Booking, seatId: string) => {
    const badgeClass = !b.paid
      ? 'bg-status-overdue-bg text-status-overdue'
      : b.expiringSoon
      ? 'bg-status-expiring-bg text-status-expiring'
      : 'bg-status-booked-bg text-status-booked';
    const badgeText = !b.paid
      ? `Due ₹${b.due.toLocaleString('en-IN')}`
      : b.expiringSoon
      ? 'Expiring'
      : 'Paid';

    return (
      <article
        key={b.id}
        className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-3 flex flex-col gap-2"
      >
        <header className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h4 className="font-title text-title-md text-light-on-surface truncate">
              {b.student}
            </h4>
            <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {b.range} · {b.slotName}
            </p>
          </div>
          <span
            className={`px-2 py-1 rounded-full ${badgeClass} font-label text-label-sm shrink-0`}
          >
            {badgeText}
          </span>
        </header>
        <div className="flex items-center justify-between gap-2 font-body text-body-sm text-light-on-surface-variant">
          <span>
            {b.plan} · Exp {b.expiry}
          </span>
          <span className="font-mono text-mono-sm tabular-nums">{b.phone}</span>
        </div>
        <footer className="flex flex-wrap items-center gap-1 pt-2 border-t border-light-outline-variant">
          <button
            type="button"
            onClick={() => onOpenChangeSlotModal(seatId, b)}
            className="px-2 py-1 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-sm hover:bg-light-surface-container cursor-pointer transition-colors duration-state-change"
          >
            Change slot
          </button>
          <button
            type="button"
            onClick={() => onOpenChangeSeatModal(seatId, b)}
            className="px-2 py-1 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-sm hover:bg-light-surface-container cursor-pointer transition-colors duration-state-change"
          >
            Change seat
          </button>
          <button
            type="button"
            onClick={() => onPayOrRenew(seatId, b)}
            className="px-2 py-1 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container cursor-pointer transition-colors duration-state-change"
          >
            {!b.paid ? 'Mark paid' : 'Renew'}
          </button>
          <button
            type="button"
            onClick={() => onReleaseBooking(seatId, b)}
            className="ml-auto px-2 py-1 rounded-sm text-light-error hover:bg-light-error-container font-label text-label-sm cursor-pointer transition-colors duration-state-change"
            title="Vacate this slot"
          >
            Release
          </button>
        </footer>
      </article>
    );
  };

  const renderEmptySlotRow = (slot: SlotDefinition, seatId: string) => (
    <div
      key={slot.id}
      className="bg-light-surface-container-lowest border border-dashed border-light-outline-variant rounded-md p-3 flex items-center justify-between gap-2"
    >
      <div>
        <p className="font-mono text-mono-sm text-light-on-surface tabular-nums">
          {slot.range}
        </p>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          {slot.name} · Empty (₹{slot.price.toLocaleString('en-IN')}/mo)
        </p>
      </div>
      <button
        type="button"
        onClick={() => onOpenAllocateModal(seatId, slot.id)}
        className="px-3 py-1 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container cursor-pointer transition-colors duration-state-change shrink-0"
      >
        + Allocate
      </button>
    </div>
  );

  return (
    <main className="flex-1 min-w-0 flex flex-col">
      {/* Top Header */}
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Seat Map</h1>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {profile.name} · {profile.shortAddress || profile.address} · {profile.phone} · Sat, 5 Dec 2026
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onOpenAllocateModal(selectedSeat?.id)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              person_add
            </span>
            <span className="font-label text-label-lg">Allocate seat</span>
          </button>
        </div>
      </header>

      {/* Content + Right Inspector Split */}
      <div className="flex-1 flex flex-col xl:flex-row min-w-0">
        {/* Left/Center: Summary Cards + Filters + Seat Grid */}
        <div className="flex-1 min-w-0 p-6 flex flex-col gap-6">
          {/* 6 Summary Cards */}
          <section
            aria-label="Seat summary metrics"
            className={`grid grid-cols-2 sm:grid-cols-3 ${
              isOwner ? 'lg:grid-cols-6' : 'lg:grid-cols-5'
            } gap-3`}
          >
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-3 flex flex-col gap-1">
              <header className="flex items-center justify-between gap-1">
                <h2 className="font-label text-label-sm text-light-on-surface-variant">
                  Total seats
                </h2>
                <span
                  className="material-symbols-outlined text-title-md text-light-on-surface-variant"
                  aria-hidden="true"
                >
                  chair
                </span>
              </header>
              <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                {metrics.total}
              </p>
            </article>

            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-3 flex flex-col gap-1">
              <header className="flex items-center justify-between gap-1">
                <h2 className="font-label text-label-sm text-light-on-surface-variant">
                  Occupied
                </h2>
                <span className="w-2.5 h-2.5 rounded-full bg-status-booked" aria-hidden="true" />
              </header>
              <p className="font-headline text-headline-lg text-status-booked tabular-nums">
                {metrics.occupied}
              </p>
            </article>

            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-3 flex flex-col gap-1">
              <header className="flex items-center justify-between gap-1">
                <h2 className="font-label text-label-sm text-light-on-surface-variant">
                  Partly free
                </h2>
                <span className="w-2.5 h-2.5 rounded-full bg-status-partly" aria-hidden="true" />
              </header>
              <p className="font-headline text-headline-lg text-status-partly tabular-nums">
                {metrics.partly}
              </p>
            </article>

            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-3 flex flex-col gap-1">
              <header className="flex items-center justify-between gap-1">
                <h2 className="font-label text-label-sm text-light-on-surface-variant">Empty</h2>
                <span className="w-2.5 h-2.5 rounded-full bg-status-empty" aria-hidden="true" />
              </header>
              <p className="font-headline text-headline-lg text-status-empty tabular-nums">
                {metrics.empty}
              </p>
            </article>

            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-3 flex flex-col gap-1">
              <header className="flex items-center justify-between gap-1">
                <h2 className="font-label text-label-sm text-light-on-surface-variant">
                  Expiring (7d)
                </h2>
                <span className="w-2.5 h-2.5 rounded-full bg-status-expiring" aria-hidden="true" />
              </header>
              <p className="font-headline text-headline-lg text-status-expiring tabular-nums">
                {metrics.expiring}
              </p>
            </article>

            {isOwner && (
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-3 flex flex-col gap-1">
                <header className="flex items-center justify-between gap-1">
                  <h2 className="font-label text-label-sm text-light-on-surface-variant">
                    Pending money
                  </h2>
                  <span
                    className="w-2.5 h-2.5 rounded-full bg-status-overdue"
                    aria-hidden="true"
                  />
                </header>
                <p className="font-headline text-headline-lg text-status-overdue tabular-nums">
                  ₹{metrics.pendingMoney.toLocaleString('en-IN')}
                </p>
              </article>
            )}
          </section>

          {/* Search & Filter Bar */}
          <section
            aria-label="Search and seat filters"
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-4 flex flex-col gap-3"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-5">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Search student, phone, or seat
                  </span>
                  <div className="relative flex items-center">
                    <span
                      className="material-symbols-outlined text-title-md text-light-on-surface-variant absolute left-3 pointer-events-none"
                      aria-hidden="true"
                    >
                      search
                    </span>
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Name, 10-digit phone, or S-04..."
                      className="w-full pl-10 pr-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                    />
                  </div>
                </label>
              </div>

              <div className="md:col-span-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Show seats empty at
                  </span>
                  <select
                    value={timeFilter}
                    onChange={(e) => setTimeFilter(e.target.value)}
                    className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  >
                    <option value="">Any time</option>
                    <option value="07:00">7:00 AM (Morning)</option>
                    <option value="11:00">11:00 AM (Day)</option>
                    <option value="15:00">3:00 PM (Day)</option>
                    <option value="18:00">6:00 PM (Evening)</option>
                    <option value="23:00">11:00 PM (Night)</option>
                  </select>
                </label>
              </div>

              <div className="md:col-span-4">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Show seats empty for slot
                  </span>
                  <select
                    value={slotFilter}
                    onChange={(e) => setSlotFilter(e.target.value as '' | SlotId)}
                    className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  >
                    <option value="">All slots</option>
                    <option value="morning">Morning (6 AM–10 AM)</option>
                    <option value="day">Day (10 AM–5 PM)</option>
                    <option value="evening">Evening (5 PM–10 PM)</option>
                    <option value="fulltime">Full Time (6 AM–10 PM)</option>
                    <option value="night">Night (10 PM–5 AM)</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Interactive Status Legend Pills */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-light-outline-variant">
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by seat status">
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className={`px-3 py-1 rounded-full font-label text-label-sm cursor-pointer transition-colors duration-state-change ${
                    statusFilter === 'all'
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
                  }`}
                >
                  All ({seats.length})
                </button>
                {(
                  [
                    ['booked', 'Fully booked'],
                    ['partly', 'Partly booked'],
                    ['empty', 'Empty'],
                    ['expiring', 'Expiring in 7d'],
                    ['overdue', 'Expired / unpaid'],
                  ] as const
                ).map(([key, label]) => {
                  const st = STATUS_STYLES[key];
                  const active = statusFilter === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setStatusFilter(active ? 'all' : key)}
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full ${st.bg} ${
                        st.text
                      } font-label text-label-sm cursor-pointer transition-colors duration-state-change ${
                        active ? 'ring-2 ring-light-primary' : ''
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${st.dot}`} aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="font-label text-label-sm text-light-primary hover:underline cursor-pointer"
                >
                  Reset filters
                </button>
              )}
            </div>
          </section>

          {/* Seat Grid */}
          <section aria-label="Seat grid" className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-headline text-headline-md text-light-on-surface">All seats</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                Showing {filteredSeats.length} of {seats.length} seats
              </p>
            </div>

            {filteredSeats.length === 0 ? (
              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 text-center">
                <p className="font-title text-title-md text-light-on-surface mb-1">
                  No seats match these filters
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant mb-3">
                  Try clearing the search query or selecting a different time slot.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg cursor-pointer"
                >
                  Show all seats
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-4 2xl:grid-cols-6 gap-3">
                {filteredSeats.map((seat) => {
                  const st = STATUS_STYLES[seat.status];
                  const isSelected = seat.id === selectedSeat?.id;
                  const ringClass = isSelected
                    ? 'ring-2 ring-light-primary border-light-primary'
                    : 'border-light-outline-variant hover:ring-2 hover:ring-light-primary';
                  const slotKeys: SlotId[] = ['morning', 'day', 'evening', 'night'];

                  return (
                    <div
                      key={seat.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => onSelectSeat(seat.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectSeat(seat.id);
                        }
                      }}
                      className={`${st.bg} border ${ringClass} rounded p-3 flex flex-col justify-between gap-2 cursor-pointer transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary`}
                    >
                      <div className="flex items-center justify-between gap-1 min-w-0">
                        <span className={`font-mono text-mono-md ${st.text} tabular-nums shrink-0`}>
                          {seat.id}
                        </span>
                        {seat.label && (
                          <span className={`font-label text-label-sm ${st.text} min-w-0 truncate`}>
                            {seat.label.split(' · ')[0]}
                          </span>
                        )}
                      </div>
                      <p className={`font-body text-body-sm ${st.text}`}>
                        {getSeatSummaryLine(seat)}
                      </p>
                      <div className="flex items-center gap-1 pt-1" aria-hidden="true">
                        {slotKeys.map((k) => {
                          const used = isSlotOccupiedOnSeat(seat, k);
                          return (
                            <span
                              key={k}
                              className={`h-1.5 flex-1 rounded-full ${
                                used ? st.dot : 'bg-light-outline-variant opacity-50'
                              }`}
                            />
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Seat Timeline Inspector */}
        {selectedSeat && (
          <aside
            aria-label="Seat timeline inspector"
            className="w-full xl:w-96 shrink-0 bg-light-surface-container-lowest border-t xl:border-t-0 xl:border-l border-light-outline-variant p-6 flex flex-col gap-4"
          >
            <header className="flex items-start justify-between gap-3 pb-3 border-b border-light-outline-variant">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-headline text-headline-lg text-light-on-surface tabular-nums">
                    {selectedSeat.id}
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full ${
                      STATUS_STYLES[selectedSeat.status].bg
                    } ${STATUS_STYLES[selectedSeat.status].text}`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${STATUS_STYLES[selectedSeat.status].dot}`}
                      aria-hidden="true"
                    />
                    <span className="font-label text-label-sm">
                      {STATUS_STYLES[selectedSeat.status].label}
                    </span>
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                  {selectedSeat.label || 'Standard desk'} · Daily slot timeline
                </p>
              </div>
            </header>

            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="font-title text-title-md text-light-on-surface">Time slots</h3>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  6 AM – 5 AM
                </span>
              </div>

              <div className="flex flex-col gap-3">
                {(() => {
                  const fullTimeBooking = selectedSeat.bookings.find(
                    (b) => b.slotId === 'fulltime'
                  );
                  if (fullTimeBooking) {
                    const nightBooking = selectedSeat.bookings.find((b) => b.slotId === 'night');
                    const nightSlot = slots.find((s) => s.id === 'night')!;
                    return (
                      <>
                        {renderBookingCard(fullTimeBooking, selectedSeat.id)}
                        {nightBooking
                          ? renderBookingCard(nightBooking, selectedSeat.id)
                          : renderEmptySlotRow(nightSlot, selectedSeat.id)}
                      </>
                    );
                  }
                  return regularSlots.map((slot) => {
                    const booking = selectedSeat.bookings.find((b) => b.slotId === slot.id);
                    return booking
                      ? renderBookingCard(booking, selectedSeat.id)
                      : renderEmptySlotRow(slot, selectedSeat.id);
                  });
                })()}
              </div>
            </section>

            <section className="flex flex-col gap-2 pt-3 border-t border-light-outline-variant">
              <h3 className="font-title text-title-md text-light-on-surface">
                Allocation history
              </h3>
              {selectedSeat.history.length > 0 ? (
                <ul className="flex flex-col">
                  {selectedSeat.history.map((h, idx) => (
                    <li
                      key={`${h.student}-${idx}`}
                      className="flex items-center justify-between gap-2 py-1 border-b border-light-outline-variant last:border-b-0"
                    >
                      <div>
                        <p className="font-body text-body-sm text-light-on-surface">{h.student}</p>
                        <p className="font-mono text-mono-sm text-light-on-surface-variant">
                          {h.slot}
                        </p>
                      </div>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums shrink-0">
                        {h.dates}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  No previous allocations recorded.
                </p>
              )}
            </section>
          </aside>
        )}
      </div>
    </main>
  );
};
