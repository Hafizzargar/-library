import React, { useState } from 'react';
import { PaymentSettings } from '../types';

interface PaymentSettingsViewProps {
  settings: PaymentSettings;
  onSaveSettings: (updated: PaymentSettings) => void;
}

export const PaymentSettingsView: React.FC<PaymentSettingsViewProps> = ({
  settings,
  onSaveSettings,
}) => {
  const [draft, setDraft] = useState<PaymentSettings>(settings);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(draft);
  };

  return (
    <main className="flex-1 min-w-0 flex flex-col">
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Payment Settings
          </h1>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Owner-only controls · UPI collection ID, receipt numbering, email CC, and hidden UPI visibility
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-status-booked-bg text-status-booked font-label text-label-sm">
          Owner Access Only
        </span>
      </header>

      <form onSubmit={handleSave} className="p-6 flex flex-col gap-6 max-w-4xl">
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            UPI &amp; Receipt Configuration
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                Primary UPI ID (VPA)
              </span>
              <input
                type="text"
                value={draft.upiId}
                onChange={(e) => setDraft({ ...draft, upiId: e.target.value })}
                className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                Merchant Display Name
              </span>
              <input
                type="text"
                value={draft.merchantName}
                onChange={(e) => setDraft({ ...draft, merchantName: e.target.value })}
                className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                Receipt Number Prefix
              </span>
              <input
                type="text"
                value={draft.receiptPrefix}
                onChange={(e) => setDraft({ ...draft, receiptPrefix: e.target.value })}
                className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                Next Sequential Number
              </span>
              <input
                type="number"
                min={1}
                value={draft.nextReceiptSeq}
                onChange={(e) =>
                  setDraft({ ...draft, nextReceiptSeq: Math.max(1, Number(e.target.value)) })
                }
                className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-md tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1 sm:col-span-2">
              <span className="font-label text-label-sm text-light-on-surface">
                Owner CC Email for Automated PDF Receipts
              </span>
              <input
                type="email"
                value={draft.ccEmail}
                onChange={(e) => setDraft({ ...draft, ccEmail: e.target.value })}
                className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
            </label>
          </div>

          <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.autoSendPdf}
                onChange={(e) => setDraft({ ...draft, autoSendPdf: e.target.checked })}
                className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
              />
              <span className="font-body text-body-md text-light-on-surface">
                Automatically email stamped PDF receipt to student &amp; owner CC on payment save
              </span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.hideHiddenUpiFromStaff}
                onChange={(e) =>
                  setDraft({ ...draft, hideHiddenUpiFromStaff: e.target.checked })
                }
                className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
              />
              <span className="font-body text-body-md text-light-on-surface">
                Hide marked UPI transactions &amp; pending totals when Staff role is active
              </span>
            </label>
          </div>
        </section>

        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-4">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Multi-Month Plan Multipliers
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                Quarterly (3 mo ×)
              </span>
              <input
                type="number"
                step="0.1"
                min={1}
                value={draft.quarterlyMultiplier}
                onChange={(e) =>
                  setDraft({ ...draft, quarterlyMultiplier: Number(e.target.value) || 2.8 })
                }
                className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-md tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                Half-Yearly (6 mo ×)
              </span>
              <input
                type="number"
                step="0.1"
                min={1}
                value={draft.halfYearlyMultiplier}
                onChange={(e) =>
                  setDraft({ ...draft, halfYearlyMultiplier: Number(e.target.value) || 5.4 })
                }
                className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-md tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                Yearly (12 mo ×)
              </span>
              <input
                type="number"
                step="0.1"
                min={1}
                value={draft.yearlyMultiplier}
                onChange={(e) =>
                  setDraft({ ...draft, yearlyMultiplier: Number(e.target.value) || 10.0 })
                }
                className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-md tabular-nums"
              />
            </label>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg cursor-pointer transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              save
            </span>
            <span>Save payment settings</span>
          </button>
        </div>
      </form>
    </main>
  );
};
