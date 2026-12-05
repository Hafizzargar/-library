import React, { useState } from 'react';
import { LibraryProfile } from '../types';

interface BrandLogoProps {
  profile: LibraryProfile;
  sizeClass?: string;
  textSizeClass?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  profile,
  sizeClass = 'w-10 h-10',
  textSizeClass = 'text-headline-md',
}) => {
  const [imgError, setImgError] = useState(false);

  const showImage = profile.hasLogo && Boolean(profile.logoUrl) && !imgError;

  if (showImage) {
    return (
      <img
        src={profile.logoUrl}
        alt={`${profile.name} logo`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClass} rounded object-cover border border-light-outline-variant shrink-0 bg-light-surface-container-lowest`}
      />
    );
  }

  const initial = (profile.name.trim().charAt(0) || 'S').toUpperCase();
  return (
    <div
      className={`${sizeClass} rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <span className={`font-headline ${textSizeClass}`}>{initial}</span>
    </div>
  );
};
