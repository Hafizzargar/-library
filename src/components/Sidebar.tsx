import React from 'react';
import { LibraryProfile, NavTab, Role } from '../types';
import { BrandLogo } from './BrandLogo';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  role: Role;
  onChangeRole: (role: Role) => void;
  profile: LibraryProfile;
  onSignOut: () => void;
}

interface NavItem {
  id: NavTab;
  label: string;
  icon: string;
  ownerOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'seat-map', label: 'Seat Map', icon: 'grid_view' },
  { id: 'students', label: 'Students', icon: 'group' },
  { id: 'slots', label: 'Slots & Seats', icon: 'schedule' },
  { id: 'payments', label: 'Payments', icon: 'payments' },
  { id: 'payment-settings', label: 'Payment Settings', icon: 'tune', ownerOnly: true },
  { id: 'library-profile', label: 'Library Profile', icon: 'storefront' },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  role,
  onChangeRole,
  profile,
  onSignOut,
}) => {
  const isOwner = role === 'owner';
  const visibleItems = NAV_ITEMS.filter((item) => !item.ownerOnly || isOwner);

  return (
    <aside className="w-full lg:w-56 shrink-0 bg-light-surface-container-lowest border-b lg:border-b-0 lg:border-r border-light-outline-variant flex flex-col justify-between">
      <div className="p-4 flex flex-col gap-6">
        {/* Brand */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo profile={profile} sizeClass="w-10 h-10" textSizeClass="text-headline-md" />
            <div className="min-w-0">
              <p className="font-headline text-title-md text-light-on-surface leading-tight truncate">
                {profile.name}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">Seat Manager</p>
            </div>
          </div>

          {/* Mobile/Tablet Role Badge & Sign Out */}
          <div className="flex lg:hidden items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onChangeRole(isOwner ? 'staff' : 'owner')}
              className="px-2 py-1 rounded-full bg-status-booked-bg text-status-booked font-label text-label-sm cursor-pointer"
              title="Tap to switch Owner/Staff role"
            >
              {isOwner ? 'Owner' : 'Staff'}
            </button>
            <button
              type="button"
              onClick={onSignOut}
              className="px-2 py-1 rounded-sm border border-light-outline-variant text-light-on-surface-variant font-label text-label-sm cursor-pointer hover:bg-light-surface-container-low"
            >
              Sign out
            </button>
          </div>
        </div>

        {/* Primary Navigation */}
        <nav aria-label="Main navigation" className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
          {visibleItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex items-center gap-3 px-3 py-2 rounded text-left transition-colors duration-state-change cursor-pointer shrink-0 ${
                  active
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {item.icon}
                </span>
                <span className="font-label text-label-lg whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Role Switcher & Room Info (Desktop Sidebar Footer) */}
      <div className="hidden lg:flex p-4 border-t border-light-outline-variant flex-col gap-3">
        <div className="bg-light-surface-container-low rounded p-3 flex flex-col gap-1">
          <div className="flex items-center justify-between gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Active role
            </span>
            <span className="px-2 py-1 rounded-full bg-status-booked-bg text-status-booked font-label text-label-sm">
              {isOwner ? 'Owner' : 'Staff'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1 pt-1">
            <button
              type="button"
              onClick={() => onChangeRole('owner')}
              className={`px-2 py-1 rounded-sm font-label text-label-sm cursor-pointer transition-colors duration-state-change ${
                isOwner
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant'
              }`}
            >
              Owner
            </button>
            <button
              type="button"
              onClick={() => onChangeRole('staff')}
              className={`px-2 py-1 rounded-sm font-label text-label-sm cursor-pointer transition-colors duration-state-change ${
                !isOwner
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant'
              }`}
            >
              Staff
            </button>
          </div>
        </div>

        <p className="font-body text-body-sm text-light-on-surface-variant">
          {isOwner
            ? 'Full access: UPI settings, hidden logs & seat setup.'
            : 'Staff view: Payment Settings & owner totals hidden.'}
        </p>

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-light-outline-variant">
          <span className="font-body text-body-sm text-light-on-surface-variant truncate">
            {isOwner ? profile.ownerName : 'Desk Staff'}
          </span>
          <button
            type="button"
            onClick={onSignOut}
            className="font-label text-label-sm text-light-primary hover:underline cursor-pointer shrink-0"
          >
            Sign out
          </button>
        </div>
      </div>
    </aside>
  );
};
