import React, { useState } from 'react';

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'SU';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface AvatarInitialsProps {
  name: string;
  photoUrl?: string;
  className?: string;
  textClassName?: string;
  imgClassName?: string;
}

export const AvatarInitials: React.FC<AvatarInitialsProps> = ({
  name,
  photoUrl,
  className = 'w-16 h-16 rounded-full',
  textClassName = 'text-lg font-bold',
  imgClassName = 'w-full h-full object-cover object-top',
}) => {
  const [imgError, setImgError] = useState(false);

  if (photoUrl && !imgError) {
    return (
      <div
        className={`overflow-hidden bg-[#E0F2FE] border border-[#E2E8F0] shrink-0 ${className}`}
      >
        <img
          src={photoUrl}
          alt={name}
          onError={() => setImgError(true)}
          className={imgClassName}
        />
      </div>
    );
  }

  return (
    <div
      aria-label={name}
      className={`flex items-center justify-center bg-gradient-to-br from-[#0B2241] to-[#132F57] text-[#E0F2FE] font-display tracking-wide select-none border border-[#00AEEF]/30 shrink-0 ${className}`}
    >
      <span className={textClassName}>{getInitials(name)}</span>
    </div>
  );
};

