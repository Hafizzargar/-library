import React, { useState } from 'react';
import { LibraryProfile, Role } from '../types';
import { BrandLogo } from './BrandLogo';

interface LoginViewProps {
  profile: LibraryProfile;
  onSignIn: (role: Role) => void;
  onCreateAccount: (data: {
    libraryName: string;
    ownerName: string;
    phone: string;
    email: string;
  }) => void;
  onToast: (msg: string) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  profile,
  onSignIn,
  onCreateAccount,
  onToast,
}) => {
  const [authTab, setAuthTab] = useState<'signin' | 'signup'>('signin');
  const [role, setRole] = useState<Role>('owner');
  const [method, setMethod] = useState<'email' | 'otp'>('email');
  const [showSignInPass, setShowSignInPass] = useState(false);
  const [showSignUpPass, setShowSignUpPass] = useState(false);

  const [signInEmail, setSignInEmail] = useState('rajesh@sankalpstudy.in');
  const [signInPassword, setSignInPassword] = useState('sankalp@2026');
  const [otpPhone, setOtpPhone] = useState('+91 98200 11223');
  const [otpCode, setOtpCode] = useState('');

  const [libName, setLibName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [signUpPhone, setSignUpPhone] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');

  const handleSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (method === 'email' && (!signInEmail.trim() || !signInPassword.trim())) {
      onToast('Enter your email and password');
      return;
    }
    if (method === 'otp' && !otpPhone.trim()) {
      onToast('Enter your mobile number');
      return;
    }
    onToast(`Signed in as ${role === 'owner' ? 'Owner' : 'Staff'} — loading Seat Map`);
    onSignIn(role);
  };

  const handleSignUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!libName.trim()) {
      onToast('Please enter your library or reading room name');
      return;
    }
    if (signUpPassword.length > 0 && signUpPassword.length < 8) {
      onToast('Password must be at least 8 characters');
      return;
    }
    onCreateAccount({
      libraryName: libName.trim(),
      ownerName: ownerName.trim() || 'Library Owner',
      phone: signUpPhone.trim() || '+91 98200 11223',
      email: signUpEmail.trim() || 'owner@studylibrary.in',
    });
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-3 sm:p-6 bg-light-surface">
      <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-4 sm:p-8 flex flex-col gap-6">
        {/* Brand Header */}
        <header className="flex items-center gap-3">
          <BrandLogo profile={profile} sizeClass="w-12 h-12" textSizeClass="text-headline-md" />
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Study Library Seat Manager
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Seat allocations, time slots &amp; fee receipts
            </p>
          </div>
        </header>

        {/* Auth Mode Tabs */}
        <div
          className="grid grid-cols-2 gap-1 bg-light-surface-container-low p-1 rounded"
          role="tablist"
          aria-label="Authentication mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={authTab === 'signin'}
            onClick={() => setAuthTab('signin')}
            className={`py-2 rounded-sm font-label text-label-lg cursor-pointer transition-colors duration-state-change ${
              authTab === 'signin'
                ? 'bg-light-primary text-light-on-primary'
                : 'text-light-on-surface-variant'
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={authTab === 'signup'}
            onClick={() => setAuthTab('signup')}
            className={`py-2 rounded-sm font-label text-label-lg cursor-pointer transition-colors duration-state-change ${
              authTab === 'signup'
                ? 'bg-light-primary text-light-on-primary'
                : 'text-light-on-surface-variant'
            }`}
          >
            Create account
          </button>
        </div>

        {/* SIGN IN PANEL */}
        {authTab === 'signin' ? (
          <form onSubmit={handleSignInSubmit} className="flex flex-col gap-4" aria-label="Sign in">
            {/* Role selector */}
            <div className="flex items-center justify-between gap-3">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Signing in as
              </span>
              <div className="flex items-center gap-1 bg-light-surface-container-low p-1 rounded">
                <button
                  type="button"
                  onClick={() => setRole('owner')}
                  className={`px-3 py-1 rounded-sm font-label text-label-sm cursor-pointer ${
                    role === 'owner'
                      ? 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface'
                      : 'text-light-on-surface-variant'
                  }`}
                >
                  Owner
                </button>
                <button
                  type="button"
                  onClick={() => setRole('staff')}
                  className={`px-3 py-1 rounded-sm font-label text-label-sm cursor-pointer ${
                    role === 'staff'
                      ? 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface'
                      : 'text-light-on-surface-variant'
                  }`}
                >
                  Staff
                </button>
              </div>
            </div>

            {/* Method toggle */}
            <div className="flex items-center gap-3 border-b border-light-outline-variant pb-2">
              <button
                type="button"
                onClick={() => setMethod('email')}
                className={`font-label text-label-sm pb-1 cursor-pointer ${
                  method === 'email'
                    ? 'text-light-primary border-b-2 border-light-primary'
                    : 'text-light-on-surface-variant'
                }`}
              >
                Email &amp; password
              </button>
              <button
                type="button"
                onClick={() => setMethod('otp')}
                className={`font-label text-label-sm pb-1 cursor-pointer ${
                  method === 'otp'
                    ? 'text-light-primary border-b-2 border-light-primary'
                    : 'text-light-on-surface-variant'
                }`}
              >
                Phone OTP
              </button>
            </div>

            {method === 'email' ? (
              <div className="flex flex-col gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Email address
                  </span>
                  <input
                    type="email"
                    value={signInEmail}
                    onChange={(e) => setSignInEmail(e.target.value)}
                    placeholder="owner@yourlibrary.in"
                    className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-sm text-light-on-surface">
                      Password
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onToast(`Password reset link sent to ${signInEmail || 'your email'}`)
                      }
                      className="font-label text-label-sm text-light-primary hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative flex items-center">
                    <input
                      type={showSignInPass ? 'text' : 'password'}
                      value={signInPassword}
                      onChange={(e) => setSignInPassword(e.target.value)}
                      className="w-full pl-3 pr-10 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSignInPass((v) => !v)}
                      aria-label="Toggle password visibility"
                      className="absolute right-3 text-light-on-surface-variant cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        {showSignInPass ? 'visibility_off' : 'visibility'}
                      </span>
                    </button>
                  </div>
                </label>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Mobile number
                  </span>
                  <div className="flex gap-2">
                    <input
                      type="tel"
                      value={otpPhone}
                      onChange={(e) => setOtpPhone(e.target.value)}
                      placeholder="+91 98200 00000"
                      className="flex-1 px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setOtpCode('482910');
                        onToast('6-digit OTP sent via SMS (482910)');
                      }}
                      className="px-3 py-2 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-label text-label-sm text-light-on-surface cursor-pointer shrink-0 hover:bg-light-surface-container-low"
                    >
                      Send OTP
                    </button>
                  </div>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface">
                    Enter 6-digit OTP
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="482910"
                    className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-md tracking-widest focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                  />
                </label>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg cursor-pointer transition-colors duration-state-change"
            >
              Sign in to Seat Map
            </button>
          </form>
        ) : (
          /* SIGN UP PANEL */
          <form onSubmit={handleSignUpSubmit} className="flex flex-col gap-3" aria-label="Create account">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                Library / Reading room name
              </span>
              <input
                type="text"
                value={libName}
                onChange={(e) => setLibName(e.target.value)}
                placeholder="e.g. Sankalp Study Hall"
                className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">Owner name</span>
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="Rajesh Kulkarni"
                  className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">Phone</span>
                <input
                  type="tel"
                  value={signUpPhone}
                  onChange={(e) => setSignUpPhone(e.target.value)}
                  placeholder="98200 11223"
                  className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                Email address
              </span>
              <input
                type="email"
                value={signUpEmail}
                onChange={(e) => setSignUpEmail(e.target.value)}
                placeholder="owner@sankalpstudy.in"
                className="w-full px-3 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                Create password
              </span>
              <div className="relative flex items-center">
                <input
                  type={showSignUpPass ? 'text' : 'password'}
                  value={signUpPassword}
                  onChange={(e) => setSignUpPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full pl-3 pr-10 py-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowSignUpPass((v) => !v)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 text-light-on-surface-variant cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {showSignUpPass ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </label>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              After sign up, you can upload your library logo, stamp, and signature in Library Profile.
            </p>
            <button
              type="submit"
              className="w-full py-3 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg cursor-pointer transition-colors duration-state-change"
            >
              Create library account
            </button>
          </form>
        )}
      </div>
    </main>
  );
};
