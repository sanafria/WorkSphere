import React from 'react';

export type DividerVariant = 'wave' | 'curve' | 'splash' | 'tilt';

interface SectionDividerProps {
  /** Background color of the upper section to blend from */
  fromColor?: string;
  /** Background color of the lower section to blend into */
  toColor?: string;
  /** Shape style of the transition */
  variant?: DividerVariant;
  /** Invert vertical orientation */
  flip?: boolean;
  className?: string;
}

/**
 * Modern SVG Section Divider with Organic Waves & Color Splash Accents
 * Inspired by React Bits & Vengeance UI design aesthetics.
 */
export const SectionDivider: React.FC<SectionDividerProps> = ({
  toColor = 'var(--color-bg-canvas)',
  variant = 'wave',
  flip = false,
  className = '',
}) => {
  return (
    <div
      className={`relative w-full overflow-hidden leading-none pointer-events-none select-none ${
        flip ? 'rotate-180' : ''
      } ${className}`}
      aria-hidden="true"
    >
      {variant === 'wave' && (
        <svg
          viewBox="0 0 1440 68"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          className="block w-full h-8 sm:h-12 md:h-16"
        >
          {/* Subtle translucent ambient splash underlayer */}
          <path
            d="M0,28 C280,56 460,8 720,38 C980,68 1180,20 1440,42 L1440,68 L0,68 Z"
            fill={toColor}
            opacity="0.35"
          />
          {/* Second rhythmic ripple wave */}
          <path
            d="M0,38 C320,12 520,54 800,28 C1080,2 1260,48 1440,32 L1440,68 L0,68 Z"
            fill={toColor}
            opacity="0.65"
          />
          {/* Main crisp crest */}
          <path
            d="M0,48 C240,24 480,58 720,34 C960,10 1200,44 1440,24 L1440,68 L0,68 Z"
            fill={toColor}
          />
        </svg>
      )}

      {variant === 'splash' && (
        <svg
          viewBox="0 0 1440 76"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          className="block w-full h-9 sm:h-14 md:h-18"
        >
          <path
            d="M0,32 C180,62 340,16 520,44 C700,72 860,22 1060,54 C1240,82 1360,30 1440,46 L1440,76 L0,76 Z"
            fill={toColor}
            opacity="0.4"
          />
          <path
            d="M0,45 C220,18 420,60 680,32 C940,4 1160,52 1440,36 L1440,76 L0,76 Z"
            fill={toColor}
          />
        </svg>
      )}

      {variant === 'curve' && (
        <svg
          viewBox="0 0 1440 54"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          className="block w-full h-7 sm:h-10 md:h-14"
        >
          <path
            d="M0,18 Q720,62 1440,18 L1440,54 L0,54 Z"
            fill={toColor}
            opacity="0.5"
          />
          <path
            d="M0,28 Q720,58 1440,28 L1440,54 L0,54 Z"
            fill={toColor}
          />
        </svg>
      )}

      {variant === 'tilt' && (
        <svg
          viewBox="0 0 1440 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          className="block w-full h-6 sm:h-9 md:h-12"
        >
          <polygon points="0,48 1440,0 1440,48" fill={toColor} />
        </svg>
      )}
    </div>
  );
};
