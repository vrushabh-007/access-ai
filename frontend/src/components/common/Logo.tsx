import React from 'react';

interface LogoMarkProps {
  className?: string;
  size?: number | string;
  color?: string;
}

export const LogoMark: React.FC<LogoMarkProps> = ({
  className = 'w-5 h-5',
  size,
  color = 'currentColor',
}) => {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={size ? { width: size, height: size } : undefined}
      aria-label="Access AI Mark"
    >
      <path
        d="M 30 76 L 47 28"
        stroke={color}
        strokeWidth="11"
        strokeLinecap="round"
      />
      <path
        d="M 70 76 L 53 28"
        stroke={color}
        strokeWidth="11"
        strokeLinecap="round"
      />
      <circle cx="50" cy="27" r="8" fill={color} />
    </svg>
  );
};

interface LogoTileProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  variant?: 'gradient' | 'translucent';
}

export const LogoTile: React.FC<LogoTileProps> = ({
  size = 'md',
  className = '',
  variant = 'gradient',
}) => {
  const sizeMap = {
    sm: { container: 'w-7 h-7 rounded-lg', mark: 'w-4 h-4' },
    md: { container: 'w-8 h-8 rounded-lg', mark: 'w-4.5 h-4.5' },
    lg: { container: 'w-10 h-10 rounded-xl', mark: 'w-6 h-6' },
    xl: { container: 'w-12 h-12 rounded-2xl', mark: 'w-7 h-7' },
  };

  const bgStyle =
    variant === 'gradient'
      ? 'bg-gradient-to-tr from-primary to-[#5B7FE0] text-white shadow-lg shadow-primary/30'
      : 'bg-white/15 text-white border border-white/10 backdrop-blur-sm';

  const { container, mark } = sizeMap[size];

  return (
    <div
      className={`${container} ${bgStyle} flex items-center justify-center shrink-0 transition-transform ${className}`}
    >
      <LogoMark className={mark} color="#FFFFFF" />
    </div>
  );
};

interface LogoProps {
  showSubtitle?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({
  showSubtitle = true,
  size = 'md',
  className = '',
}) => {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <LogoTile size={size} />
      <div>
        <span className="font-extrabold text-foreground text-sm tracking-tight block leading-tight">
          Access AI
        </span>
        {showSubtitle && (
          <span className="text-[10px] text-primary font-semibold tracking-wider uppercase block leading-none">
            Gateway Platform
          </span>
        )}
      </div>
    </div>
  );
};
