import React, { useState } from 'react';
import { Seat, SlotDefinition } from '../types';
import { STATUS_STYLES } from '../utils/seatUtils';

interface SlotsSeatsViewProps {
  seats: Seat[];
  slots: SlotDefinition[];
  onUpdateSlotPrice: (slotId: SlotDefinition['id'], newPrice: number) => void;
  onAddSeat: (seatId: string, label: string) => void;
  onUpdateSeatLabel: (seatId: string, label: string) => void;
  onRemoveSeat: (seatId: string) => void;
  onInspectSeat: (seatId: string) => void;
}

export const SlotsSeatsView: React.FC<SlotsSeatsViewProps> = ({
  seats,
  slots,
  onUpdateSlotPrice,
  onAddSeat,
  onUpdateSeatLabel,
  onRemoveSeat,
  onInspectSeat,
}) => {
  const nextNumber = seats.length + 1;
  const suggestedId = `S-${String(nextNumber).padStart(2, '0')}`;
  const [newSeatId, setNewSeatId] = useState(suggestedId);
  const [newSeatLabel, setNewSeatLabel] = useState('AC · Cabin');

  const [editingSeatId, setEditingSeatId] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState('');

  const handleAddSeat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSeatId.trim().toUpperCase();
    if (!trimmed) return;
    onAddSeat(trimmed, newSeatLabel.trim());
    setNewSeatId(`S-${String(seats.length + 2).padStart(2, '0')}`);
  };

  return (
    <main className="flex-1 min-w-0 flex flex-col">
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Slots &amp; Seats
          </h1>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Configure daily study time slots, monthly tariff rates, and reading room seat inventory
          </p>
        </div>
      </header>

      <div className="p-6 flex flex-col gap-6 max-w-6xl">
        {/* Time Slots Pricing */}
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Time Slot Tariffs
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Monthly base fees shown when allocating an empty slot in the Seat Map inspector.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {slots.map((slot) => (
              <div
                key={slot.id}
                className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-3 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-title text-title-md text-light-on-surface">
                    {slot.name}
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">
                    {slot.range}
                  </span>
                </div>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    Monthly fee (₹)
                  </span>
                  <input
                    type="number"
                    min={100}
                    step={50}
                    value={slot.price}
                    onChange={(e) =>
                      onUpdateSlotPrice(slot.id, Math.max(0, Number(e.target.value)))
                    }
                    className="w-full px-3 py-2 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-mono text-mono-md tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </label>
              </div>
            ))}
          </div>
        </section>

        {/* Add Seat & Seat Inventory */}
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Seat Inventory ({seats.length} seats)
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Add new desks or update seat attributes like AC, Window, or Cabin.
              </p>
            </div>

            <form onSubmit={handleAddSeat} className="flex flex-wrap items-end gap-2">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">Seat ID</span>
                <input
                  type="text"
                  value={newSeatId}
                  onChange={(e) => setNewSeatId(e.target.value)}
                  placeholder="S-25"
                  className="w-24 px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">
                  Features / Tag
                </span>
                <input
                  type="text"
                  value={newSeatLabel}
                  onChange={(e) => setNewSeatLabel(e.target.value)}
                  placeholder="AC · Window"
                  className="w-44 px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg cursor-pointer transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  add
                </span>
                <span>Add seat</span>
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {seats.map((seat) => {
              const st = STATUS_STYLES[seat.status];
              const isEditing = editingSeatId === seat.id;
              return (
                <div
                  key={seat.id}
                  className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-3 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onInspectSeat(seat.id)}
                      className="font-mono text-mono-md text-light-primary hover:underline cursor-pointer tabular-nums"
                    >
                      {seat.id}
                    </button>
                    <span
                      className={`px-2 py-1 rounded-full ${st.bg} ${st.text} font-label text-label-sm`}
                    >
                      {st.label}
                    </span>
                  </div>

                  {isEditing ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={editingLabel}
                        onChange={(e) => setEditingLabel(e.target.value)}
                        placeholder="e.g. AC · Window"
                        className="flex-1 px-2 py-1 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-sm focus:border-light-primary focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateSeatLabel(seat.id, editingLabel.trim());
                          setEditingSeatId(null);
                        }}
                        className="px-2 py-1 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        {seat.label || 'Standard desk'} · {seat.bookings.length} active
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSeatId(seat.id);
                            setEditingLabel(seat.label);
                          }}
                          className="px-2 py-1 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-sm cursor-pointer"
                        >
                          Edit tag
                        </button>
                        {seat.bookings.length === 0 && (
                          <button
                            type="button"
                            onClick={() => onRemoveSeat(seat.id)}
                            className="px-2 py-1 rounded-sm text-light-error hover:bg-light-error-container font-label text-label-sm cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
};
