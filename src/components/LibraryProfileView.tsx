import React, { useRef, useState } from 'react';
import { LibraryProfile, Role } from '../types';
import { BrandLogo } from './BrandLogo';

interface LibraryProfileViewProps {
  profile: LibraryProfile;
  role: Role;
  onUpdateProfile: (next: LibraryProfile) => void;
  onToast: (msg: string) => void;
}

export const LibraryProfileView: React.FC<LibraryProfileViewProps> = ({
  profile,
  role,
  onUpdateProfile,
  onToast,
}) => {
  const [draft, setDraft] = useState<LibraryProfile>(profile);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const stampInputRef = useRef<HTMLInputElement>(null);
  const sigInputRef = useRef<HTMLInputElement>(null);

  const handleFieldChange = <K extends keyof LibraryProfile>(
    key: K,
    value: LibraryProfile[K]
  ) => {
    const updated = { ...draft, [key]: value };
    if (key === 'address' && typeof value === 'string') {
      const parts = value.split(',');
      updated.shortAddress =
        parts.length >= 2 ? parts.slice(-2).join(',').trim() : value;
    }
    setDraft(updated);
  };

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'logoUrl' | 'stampUrl' | 'signatureUrl',
    label: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const updated: LibraryProfile = {
          ...draft,
          [target]: reader.result,
          ...(target === 'logoUrl' ? { hasLogo: true } : {}),
          ...(target === 'stampUrl' ? { useAutoStamp: false } : {}),
        };
        setDraft(updated);
        onUpdateProfile(updated);
        onToast(`${label} updated`);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSetLogoMode = (hasLogo: boolean) => {
    const updated = { ...draft, hasLogo };
    setDraft(updated);
    onUpdateProfile(updated);
  };

  const handleSave = () => {
    if (!draft.name.trim()) {
      onToast('Library name is required');
      return;
    }
    onUpdateProfile(draft);
    onToast('Library profile updated across headers & PDF receipts');
  };

  const previewMeta = [draft.address, draft.phone, draft.email]
    .filter(Boolean)
    .join(' · ');

  return (
    <main className="flex-1 min-w-0 flex flex-col">
      {/* Top Header */}
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Library Profile &amp; Branding
          </h1>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Settings &gt; Library Profile · Shown in the login header and on every student PDF receipt
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              handleFieldChange('showFirstLoginPrompt', !draft.showFirstLoginPrompt)
            }
            className="px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low cursor-pointer transition-colors duration-state-change"
          >
            Preview first-login prompt
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg cursor-pointer transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              save
            </span>
            <span>Save profile</span>
          </button>
        </div>
      </header>

      <div className="p-6 flex flex-col gap-6 max-w-5xl">
        {/* Optional First-Login Setup Banner */}
        {draft.showFirstLoginPrompt && (
          <section className="bg-status-partly-bg border border-light-outline-variant rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className="material-symbols-outlined text-headline-md text-status-partly"
                aria-hidden="true"
              >
                info
              </span>
              <div>
                <p className="font-title text-title-md text-status-partly">
                  Add your library name and logo to get started.
                </p>
                <p className="font-body text-body-sm text-status-partly">
                  First-login setup: enter your reading room details below so receipts and headers display your brand.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const updated = { ...draft, showFirstLoginPrompt: false };
                setDraft(updated);
                onUpdateProfile(updated);
              }}
              className="px-3 py-1 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-sm cursor-pointer"
            >
              Dismiss
            </button>
          </section>
        )}

        {/* Live Header Branding Preview */}
        <section
          aria-label="Header branding preview"
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-4 flex flex-col gap-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Live Header Preview
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                When a logo is uploaded, it appears beside the library name. If no logo is uploaded, a coloured monogram circle and large library name are shown instead.
              </p>
            </div>
            <div className="flex items-center gap-1 bg-light-surface-container-low p-1 rounded">
              <button
                type="button"
                onClick={() => handleSetLogoMode(true)}
                className={`px-3 py-1 rounded-sm font-label text-label-sm cursor-pointer transition-colors duration-state-change ${
                  draft.hasLogo
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-light-on-surface-variant'
                }`}
              >
                With logo
              </button>
              <button
                type="button"
                onClick={() => handleSetLogoMode(false)}
                className={`px-3 py-1 rounded-sm font-label text-label-sm cursor-pointer transition-colors duration-state-change ${
                  !draft.hasLogo
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-light-on-surface-variant'
                }`}
              >
                No logo fallback
              </button>
            </div>
          </div>

          <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <BrandLogo
                profile={draft}
                sizeClass="w-12 h-12"
                textSizeClass="text-headline-lg"
              />
              <div className="min-w-0">
                <p className="font-headline text-headline-lg text-light-on-surface truncate">
                  {draft.name || 'Study Library'}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {previewMeta}
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-status-booked-bg text-status-booked font-label text-label-sm">
              {role === 'owner' ? 'Owner signed in' : 'Staff signed in'}
            </span>
          </div>
        </section>

        {/* Library Details & Uploads Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Text Details Form */}
          <section
            aria-label="Library details"
            className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-6 flex flex-col gap-4"
          >
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Library &amp; Owner Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-label text-label-sm text-light-on-surface">
                  Library name (required)
                </span>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => handleFieldChange('name', e.target.value)}
                  className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">
                  Owner name
                </span>
                <input
                  type="text"
                  value={draft.ownerName}
                  onChange={(e) => handleFieldChange('ownerName', e.target.value)}
                  className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">
                  Phone number
                </span>
                <input
                  type="tel"
                  value={draft.phone}
                  onChange={(e) => handleFieldChange('phone', e.target.value)}
                  className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">
                  Email address
                </span>
                <input
                  type="email"
                  value={draft.email}
                  onChange={(e) => handleFieldChange('email', e.target.value)}
                  className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">
                  GSTIN / Registration No. (optional)
                </span>
                <input
                  type="text"
                  value={draft.gstin}
                  onChange={(e) => handleFieldChange('gstin', e.target.value)}
                  className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-mono text-mono-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-label text-label-sm text-light-on-surface">Address</span>
                <input
                  type="text"
                  value={draft.address}
                  onChange={(e) => handleFieldChange('address', e.target.value)}
                  className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1 sm:col-span-2">
                <span className="font-label text-label-sm text-light-on-surface">
                  Receipt footer note
                </span>
                <input
                  type="text"
                  value={draft.footerNote}
                  onChange={(e) => handleFieldChange('footerNote', e.target.value)}
                  className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>
            </div>
          </section>

          {/* Right: Brand Assets (Logo, Stamp, Signature) */}
          <section
            aria-label="Logo, stamp, and signature uploads"
            className="lg:col-span-5 flex flex-col gap-4"
          >
            {/* Logo upload */}
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-title text-title-md text-light-on-surface">
                    Library Logo (optional)
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Used in app header &amp; PDF receipt
                  </p>
                </div>
                <BrandLogo
                  profile={draft}
                  sizeClass="w-14 h-14"
                  textSizeClass="text-headline-md"
                />
              </div>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileUpload(e, 'logoUrl', 'Library logo')}
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="px-3 py-1 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-label text-label-sm cursor-pointer hover:bg-light-surface-container"
                >
                  Replace logo
                </button>
                <button
                  type="button"
                  onClick={() => handleSetLogoMode(false)}
                  className="px-3 py-1 rounded-sm text-light-error font-label text-label-sm cursor-pointer hover:bg-light-error-container"
                >
                  Remove (use text)
                </button>
              </div>
            </div>

            {/* Stamp upload */}
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-title text-title-md text-light-on-surface">
                    Library Stamp (optional)
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    PNG with transparent background. If omitted, a circular PAID stamp is drawn automatically.
                  </p>
                </div>
                {!draft.useAutoStamp && draft.stampUrl ? (
                  <img
                    src={draft.stampUrl}
                    alt="Uploaded library stamp"
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-full object-cover border border-light-outline-variant shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full border-2 border-light-primary flex flex-col items-center justify-center shrink-0">
                    <span className="font-label text-label-sm text-light-primary">PAID</span>
                  </div>
                )}
              </div>
              <input
                ref={stampInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileUpload(e, 'stampUrl', 'Library stamp')}
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => stampInputRef.current?.click()}
                  className="px-3 py-1 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-label text-label-sm cursor-pointer hover:bg-light-surface-container"
                >
                  Upload PNG stamp
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const updated = { ...draft, useAutoStamp: !draft.useAutoStamp };
                    setDraft(updated);
                    onUpdateProfile(updated);
                  }}
                  className="px-3 py-1 rounded-sm text-light-primary font-label text-label-sm cursor-pointer hover:underline"
                >
                  {draft.useAutoStamp ? 'Use uploaded image' : 'Use auto PAID stamp'}
                </button>
              </div>
            </div>

            {/* Signature upload */}
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-title text-title-md text-light-on-surface">
                    Authorised Signature (optional)
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Printed above “Authorised Signatory” on receipts
                  </p>
                </div>
                <img
                  src={draft.signatureUrl}
                  alt="Uploaded owner signature"
                  referrerPolicy="no-referrer"
                  className="w-24 h-12 rounded object-contain bg-light-surface-container-lowest border border-light-outline-variant shrink-0"
                />
              </div>
              <input
                ref={sigInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileUpload(e, 'signatureUrl', 'Owner signature')}
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => sigInputRef.current?.click()}
                  className="px-3 py-1 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-label text-label-sm cursor-pointer hover:bg-light-surface-container"
                >
                  Replace signature
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
};
