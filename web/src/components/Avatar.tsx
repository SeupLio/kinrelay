import React from 'react';

export interface PresetAvatarOption {
  id: string;
  label: string;
  role: 'elder' | 'child';
  bg: string;
  svg: React.ReactNode;
}

export const ELDER_AVATAR_PRESETS: PresetAvatarOption[] = [
  {
    id: 'preset:elder_grandpa',
    label: '慈祥银发爷爷',
    role: 'elder',
    bg: '#E5F1EC',
    svg: (
      <svg viewBox="0 0 80 80" className="h-full w-full">
        <rect width="80" height="80" fill="#DDECE6" />
        <path d="M14 80 C16 61 28 54 40 54 C52 54 64 61 66 80 Z" fill="#185B50" />
        <path d="M34 54 L40 65 L46 54 Z" fill="#F6F1E7" />
        <circle cx="40" cy="36" r="17" fill="#F6D5B8" />
        <path d="M23 33 C23 20 31 15 40 15 C49 15 57 20 57 33 C53 26 47 23 40 23 C33 23 27 26 23 33 Z" fill="#ECEAE6" />
        <circle cx="33.5" cy="36" r="4.8" fill="none" stroke="#4A5550" strokeWidth="1.6" />
        <circle cx="46.5" cy="36" r="4.8" fill="none" stroke="#4A5550" strokeWidth="1.6" />
        <line x1="38.3" y1="36" x2="41.7" y2="36" stroke="#4A5550" strokeWidth="1.5" />
        <circle cx="33.5" cy="36" r="1.4" fill="#2A332E" />
        <circle cx="46.5" cy="36" r="1.4" fill="#2A332E" />
        <path d="M35 44 Q40 48.5 45 44" fill="none" stroke="#8C543A" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    )
  },
  {
    id: 'preset:elder_grandma',
    label: '温柔银发奶奶',
    role: 'elder',
    bg: '#FAF0E2',
    svg: (
      <svg viewBox="0 0 80 80" className="h-full w-full">
        <rect width="80" height="80" fill="#F7E8D4" />
        <circle cx="40" cy="17" r="9" fill="#E6E3DF" />
        <path d="M14 80 C17 61 28 54 40 54 C52 54 63 61 66 80 Z" fill="#C96B28" />
        <circle cx="40" cy="37" r="17" fill="#F7D8BC" />
        <path d="M22 36 C22 21 31 16 40 16 C49 16 58 21 58 36 C54 28 47 25 40 25 C33 25 26 28 22 36 Z" fill="#EAE7E3" />
        <circle cx="34" cy="37" r="1.6" fill="#2A332E" />
        <circle cx="46" cy="37" r="1.6" fill="#2A332E" />
        <circle cx="29" cy="41" r="2.6" fill="#EB9C8E" opacity="0.55" />
        <circle cx="51" cy="41" r="2.6" fill="#EB9C8E" opacity="0.55" />
        <path d="M35 45 Q40 49.5 45 45" fill="none" stroke="#9B563E" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    )
  },
  {
    id: 'preset:elder_scholar',
    label: '儒雅书香长辈',
    role: 'elder',
    bg: '#E8EDF5',
    svg: (
      <svg viewBox="0 0 80 80" className="h-full w-full">
        <rect width="80" height="80" fill="#E4EAF2" />
        <path d="M15 80 C18 60 28 54 40 54 C52 54 62 60 65 80 Z" fill="#354B6E" />
        <path d="M33 54 L40 66 L47 54 Z" fill="#FFFDF8" />
        <circle cx="40" cy="36" r="16.5" fill="#F4D3B4" />
        <path d="M23 31 C24 19 32 15 40 15 C48 15 56 19 57 31 C52 24 45 22 40 22 C35 22 28 24 23 31 Z" fill="#D4D4D8" />
        <rect x="28" y="32" width="10" height="7" rx="3" fill="none" stroke="#2D3748" strokeWidth="1.6" />
        <rect x="42" y="32" width="10" height="7" rx="3" fill="none" stroke="#2D3748" strokeWidth="1.6" />
        <line x1="38" y1="35.5" x2="42" y2="35.5" stroke="#2D3748" strokeWidth="1.5" />
        <circle cx="33" cy="35.5" r="1.4" fill="#1F2937" />
        <circle cx="47" cy="35.5" r="1.4" fill="#1F2937" />
        <path d="M35.5 44 Q40 47.5 44.5 44" fill="none" stroke="#8C543A" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    )
  },
  {
    id: 'preset:elder_tea',
    label: '爱茶乐天老顽童',
    role: 'elder',
    bg: '#EEF3E4',
    svg: (
      <svg viewBox="0 0 80 80" className="h-full w-full">
        <rect width="80" height="80" fill="#E9F0DD" />
        <path d="M14 80 C16 61 28 54 40 54 C52 54 64 61 66 80 Z" fill="#5D7043" />
        <circle cx="40" cy="37" r="17" fill="#F5D3B3" />
        <path d="M23 28 C25 18 33 15 40 15 C47 15 55 18 57 28 Z" fill="#185B50" />
        <path d="M21 28 H59" stroke="#12453D" strokeWidth="3" strokeLinecap="round" />
        <path d="M31 37 Q34 34 37 37" fill="none" stroke="#2A332E" strokeWidth="2" strokeLinecap="round" />
        <path d="M43 37 Q46 34 49 37" fill="none" stroke="#2A332E" strokeWidth="2" strokeLinecap="round" />
        <path d="M34 45 Q40 50.5 46 45" fill="none" stroke="#8C543A" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  }
];

export const CHILD_AVATAR_PRESETS: PresetAvatarOption[] = [
  {
    id: 'preset:child_son',
    label: '暖心儿子',
    role: 'child',
    bg: '#E2EFEA',
    svg: (
      <svg viewBox="0 0 80 80" className="h-full w-full">
        <rect width="80" height="80" fill="#DFECE7" />
        <path d="M14 80 C17 61 28 54 40 54 C52 54 63 61 66 80 Z" fill="#1D3B36" />
        <path d="M35 54 L40 64 L45 54 Z" fill="#F5D6A7" />
        <circle cx="40" cy="36" r="16.5" fill="#F6D5B8" />
        <path d="M23 34 C23 20 31 15 40 15 C50 15 57 21 57 34 C53 25 46 22 39 22 C31 22 27 26 23 34 Z" fill="#2A2F2D" />
        <circle cx="34" cy="36.5" r="1.6" fill="#1D2521" />
        <circle cx="46" cy="36.5" r="1.6" fill="#1D2521" />
        <path d="M35.5 44 Q40 48 44.5 44" fill="none" stroke="#8C543A" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    )
  },
  {
    id: 'preset:child_daughter',
    label: '贴心女儿',
    role: 'child',
    bg: '#FBF0E6',
    svg: (
      <svg viewBox="0 0 80 80" className="h-full w-full">
        <rect width="80" height="80" fill="#F8EADF" />
        <path d="M21 56 C19 32 25 16 40 16 C55 16 61 32 59 56 Z" fill="#3B2E2A" />
        <path d="M15 80 C18 61 28 54 40 54 C52 54 62 61 65 80 Z" fill="#C96B28" />
        <circle cx="40" cy="37" r="15.5" fill="#F8D9BE" />
        <path d="M25 34 C27 24 34 21 40 21 C47 21 53 24 55 34 C50 28 45 27 40 27 C35 27 30 28 25 34 Z" fill="#3B2E2A" />
        <circle cx="34.5" cy="37.5" r="1.5" fill="#2A2523" />
        <circle cx="45.5" cy="37.5" r="1.5" fill="#2A2523" />
        <circle cx="30" cy="41.5" r="2.3" fill="#F09B8E" opacity="0.5" />
        <circle cx="50" cy="41.5" r="2.3" fill="#F09B8E" opacity="0.5" />
        <path d="M36 45 Q40 48.5 44 45" fill="none" stroke="#9A533D" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    )
  },
  {
    id: 'preset:child_sunny',
    label: '活力青年',
    role: 'child',
    bg: '#E8F0F8',
    svg: (
      <svg viewBox="0 0 80 80" className="h-full w-full">
        <rect width="80" height="80" fill="#E3EDF7" />
        <path d="M14 80 C17 61 28 54 40 54 C52 54 63 61 66 80 Z" fill="#2B5E7E" />
        <circle cx="40" cy="36" r="16" fill="#F6D5B8" />
        <path d="M24 32 C24 19 32 14 41 14 C50 14 56 20 56 32 C51 24 44 21 38 22 C31 23 27 27 24 32 Z" fill="#46362C" />
        <circle cx="34" cy="36.5" r="1.6" fill="#1F2937" />
        <circle cx="46" cy="36.5" r="1.6" fill="#1F2937" />
        <path d="M35 44 Q40 49 45 44" fill="none" stroke="#8C543A" strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    )
  },
  {
    id: 'preset:child_family',
    label: '温馨家徽',
    role: 'child',
    bg: '#F7EEDB',
    svg: (
      <svg viewBox="0 0 80 80" className="h-full w-full">
        <rect width="80" height="80" fill="#F4E9D5" />
        <path d="M40 16 L62 34 V60 H18 V34 Z" fill="#185B50" />
        <path d="M40 48 C40 48 29 41 29 34.5 C29 30.8 32 28.5 35.2 28.5 C37.3 28.5 39 29.8 40 31.3 C41 29.8 42.7 28.5 44.8 28.5 C48 28.5 51 30.8 51 34.5 C51 41 40 48 40 48 Z" fill="#F5D6A7" />
      </svg>
    )
  }
];

const ALL_PRESETS = [...ELDER_AVATAR_PRESETS, ...CHILD_AVATAR_PRESETS];

interface AvatarProps {
  value?: string;
  role?: 'elder' | 'child' | 'ai';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  onClick?: () => void;
  title?: string;
  className?: string;
}

const SIZE_MAP = {
  xs: 'h-7 w-7',
  sm: 'h-9 w-9',
  md: 'h-11 w-11',
  lg: 'h-14 w-14',
  xl: 'h-16 w-16'
};

export const UserAvatar: React.FC<AvatarProps> = ({
  value,
  role = 'elder',
  size = 'md',
  onClick,
  title,
  className = ''
}) => {
  const sizeCls = SIZE_MAP[size];
  const interactive = onClick ? 'cursor-pointer transition-transform hover:scale-105 active:scale-95' : '';

  if (role === 'ai') {
    return (
      <div
        title={title || '小护 · AI 亲声管家'}
        className={`relative shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-[#1C675A] to-[#12453D] p-1.5 shadow-sm ring-2 ring-[#F5D6A7]/70 ${sizeCls} ${className}`}
      >
        <svg viewBox="0 0 40 40" className="h-full w-full">
          <path d="M20 4L33 9.5V19.5C33 28 27.5 33.8 20 36.2C12.5 33.8 7 28 7 19.5V9.5L20 4Z" fill="#FFFDF8" fillOpacity="0.2" stroke="#FFFDF8" strokeWidth="2" />
          <path d="M20 26.5C20 26.5 13.5 22 13.5 17.5C13.5 15 15.6 13.2 17.8 13.2C19 13.2 19.7 14 20 14.6C20.3 14 21 13.2 22.2 13.2C24.4 13.2 26.5 15 26.5 17.5C26.5 22 20 26.5 20 26.5Z" fill="#F5D6A7" />
        </svg>
      </div>
    );
  }

  const isCustomDataUrl = value && (value.startsWith('data:image/') || value.startsWith('http'));
  const preset =
    ALL_PRESETS.find((p) => p.id === value) ||
    (role === 'child' ? CHILD_AVATAR_PRESETS[0] : ELDER_AVATAR_PRESETS[0]);

  return (
    <div
      onClick={onClick}
      title={title || (onClick ? '点击自定义头像' : undefined)}
      className={`relative shrink-0 overflow-hidden rounded-full ring-2 ring-white shadow-md ${sizeCls} ${interactive} ${className}`}
    >
      {isCustomDataUrl ? (
        <img src={value} alt={role} className="h-full w-full object-cover" />
      ) : (
        preset.svg
      )}
    </div>
  );
};
