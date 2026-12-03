import type { BadgeId, Direction, HeistBeat } from '../../shared/types';

type IconProps = {
  readonly className?: string | undefined;
};

export function WaitIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="13" r="8" stroke="currentColor" strokeWidth="2" />
      <path
        d="M9.5 3h5M12 3v2M12 9v4l2.6 1.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function YarnIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="10.5" cy="11.5" r="7" stroke="currentColor" strokeWidth="2" />
      <path
        d="M5.5 9.5c3-1.5 6.5-.5 9 2.5M6.5 14c2.8-1 6-.2 8.2 2M8.5 5.5c1.8 2.2 2.4 5.2 1.2 8.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M16 15.5c2.2.8 4.2 2.5 5 1 .8-1.4-.6-2.8 1-3.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function UndoIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M8 7L4 11l4 4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.5 11H14a5.5 5.5 0 1 1 0 11h-3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ResetIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.5 12a7.5 7.5 0 1 1 2.1 5.2M4.5 7v5h5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HintIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M2.5 12S6.2 6 12 6s9.5 6 9.5 6-3.7 6-9.5 6-9.5-6-9.5-6Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <ellipse cx="12" cy="12" rx="1.6" ry="3.2" fill="currentColor" />
      <path d="M12 2.5v1.8M18.5 4.2l-1 1.4M5.5 4.2l1 1.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function ArchiveIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="4" width="18" height="4.5" rx="1" stroke="currentColor" strokeWidth="2" />
      <path
        d="M5 8.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V8.5M9.5 13h5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function VaultIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3.5" y="4" width="17" height="16" rx="2.5" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.9" />
      <path
        d="M12 8v1.5M12 14.5V16M8 12h1.5M14.5 12H16M7 8v2M7 14v2"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SoundOnIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 9.5h3.6L12.5 5v14l-4.9-4.5H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M16 9a4.5 4.5 0 0 1 0 6M18.8 6.5a8 8 0 0 1 0 11"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SoundOffIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 9.5h3.6L12.5 5v14l-4.9-4.5H4a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M16.5 9.5l4.5 5M21 9.5l-4.5 5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ShareIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 3.5V17H6.5A2.5 2.5 0 0 1 4 14.5v-8Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M8.5 9.5h7M8.5 13h4.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

export function CopyIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="8.5" y="8.5" width="11" height="11" rx="2" stroke="currentColor" strokeWidth="2" />
      <path
        d="M5.5 15.5H5a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 5 3.5h9A1.5 1.5 0 0 1 15.5 5v.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CloseIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function CheckIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M5 12.5l4.5 4.5L19 7.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FlairIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 7.5A2 2 0 0 1 6 5.5h8.6a2 2 0 0 1 1.5.68l4.1 4.5a2 2 0 0 1 0 2.64l-4.1 4.5a2 2 0 0 1-1.5.68H6a2 2 0 0 1-2-2v-9Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="8.5" cy="12" r="1.5" fill="currentColor" />
    </svg>
  );
}

export function SealIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path
        d="M16 2.5l3.2 2.1 3.8-.6 1.8 3.4 3.6 1.2-.2 3.8 2.4 3-2.4 3 .2 3.8-3.6 1.2-1.8 3.4-3.8-.6L16 29.5l-3.2-2.1-3.8.6-1.8-3.4-3.6-1.2.2-3.8-2.4-3 2.4-3-.2-3.8 3.6-1.2 1.8-3.4 3.8.6L16 2.5Z"
        fill="#9E2A2B"
        stroke="#231E1A"
        strokeWidth="1.8"
      />
      <circle cx="16" cy="16" r="8.2" stroke="#F6C453" strokeWidth="1.3" strokeDasharray="2 1.5" />
      {/* Mini paw emboss */}
      <ellipse cx="16" cy="18" rx="3" ry="2.3" fill="#F7F1E5" />
      <circle cx="12.6" cy="14.2" r="1.2" fill="#F7F1E5" />
      <circle cx="15" cy="12.8" r="1.2" fill="#F7F1E5" />
      <circle cx="17.5" cy="12.8" r="1.2" fill="#F7F1E5" />
      <circle cx="19.6" cy="14.4" r="1.2" fill="#F7F1E5" />
    </svg>
  );
}

export function ArrowDirIcon({
  dir,
  className = 'w-4 h-4',
}: {
  readonly dir: Direction;
  readonly className?: string | undefined;
}) {
  const rot = dir === 'N' ? 0 : dir === 'E' ? 90 : dir === 'S' ? 180 : 270;
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      style={{ transform: `rotate(${rot}deg)` }}
      aria-hidden="true"
    >
      <path
        d="M12 5l6 6.5M12 5L6 11.5M12 5v14"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BadgeEmblemSvg({
  badge,
  earned,
  className = 'w-7 h-7',
}: {
  readonly badge: BadgeId;
  readonly earned: boolean;
  readonly className?: string | undefined;
}) {
  const bg = earned
    ? badge === 'phantom'
      ? '#235E4E'
      : badge === 'speedpaw'
        ? '#B6863A'
        : badge === 'gourmet'
          ? '#D19326'
          : '#9E2A2B'
    : '#E2D6C1';
  const fg = earned ? '#FDF9F0' : '#8A7C6A';
  const ring = earned ? '#231E1A' : '#B7A78E';

  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <circle cx="16" cy="16" r="13.5" fill={bg} stroke={ring} strokeWidth="1.8" />
      <circle
        cx="16"
        cy="16"
        r="10.6"
        stroke={earned ? 'rgba(255,255,255,0.42)' : 'rgba(35,30,26,0.12)'}
        strokeWidth="1"
      />
      {badge === 'phantom' && (
        <g>
          {/* Gentleman domino mask + crescent */}
          <path
            d="M7.5 14.5c2-2.2 4.8-2.2 6.8-.4.9.8 2.5.8 3.4 0 2-1.8 4.8-1.8 6.8.4-.7 3.8-3.6 5.4-6.4 4.2-.8-.3-1.4-.9-2.1-.9-.7 0-1.3.6-2.1.9-2.8 1.2-5.7-.4-6.4-4.2Z"
            fill={fg}
          />
          <ellipse cx="12" cy="15.8" rx="1.6" ry="1" fill={bg} />
          <ellipse cx="20" cy="15.8" rx="1.6" ry="1" fill={bg} />
        </g>
      )}
      {badge === 'speedpaw' && (
        <g>
          {/* Winged lightning bolt */}
          <path
            d="M17.5 7.5L10.5 17h5l-1 7.5 7-9.5h-5l1-7.5Z"
            fill={fg}
            stroke={earned ? '#231E1A' : 'none'}
            strokeWidth="0.8"
            strokeLinejoin="round"
          />
        </g>
      )}
      {badge === 'gourmet' && (
        <g>
          {/* Dapper golden sardine */}
          <path
            d="M7.5 16c3.2-4 8.5-4.4 12.2-1.4L23.5 12v8l-3.8-2.6C16 20.4 10.7 20 7.5 16Z"
            fill={fg}
          />
          <circle cx="11.2" cy="15.4" r="1" fill={bg} />
        </g>
      )}
      {badge === 'trickster' && (
        <g>
          {/* Comic starburst bonk emblem */}
          <path
            d="M16 7.5l2.2 4.6 5-.7-3.2 4 3.6 3.7-5 .4-1.6 4.8-2.4-4.4-4.9 1.1 2.7-4.3-3.6-3.5 4.9.5L16 7.5Z"
            fill={fg}
          />
        </g>
      )}
    </svg>
  );
}

export function BeatGlyphSvg({
  beat,
  className = 'w-4 h-4',
}: {
  readonly beat: HeistBeat;
  readonly className?: string | undefined;
}) {
  switch (beat) {
    case 'step':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <ellipse cx="10" cy="12.5" rx="3.4" ry="2.6" fill="#231E1A" />
          <circle cx="6.2" cy="8.4" r="1.4" fill="#231E1A" />
          <circle cx="8.8" cy="6.8" r="1.4" fill="#231E1A" />
          <circle cx="11.5" cy="6.8" r="1.4" fill="#231E1A" />
          <circle cx="14" cy="8.4" r="1.4" fill="#231E1A" />
        </svg>
      );
    case 'wait':
      return <WaitIcon className={className} />;
    case 'yarn':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <circle cx="9.5" cy="10" r="5.5" fill="#9E2A2B" stroke="#231E1A" strokeWidth="1.4" />
          <path d="M6 8.5c2.2-1 4.8-.3 6.5 1.8M14.5 13c1.6.6 2.8 1.6 3.5.4" stroke="#F7F1E5" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'vase':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path d="M7 4h6l-1 3c2.2 1.6 2.6 5.2.8 7.8H7.2C5.4 12.2 5.8 8.6 8 7L7 4Z" fill="#2A5C8A" stroke="#231E1A" strokeWidth="1.3" />
          <path d="M9.5 7l1.5 3-2 2 1.5 2.5" stroke="#F7F1E5" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'plate':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <rect x="3" y="6" width="14" height="8" rx="2" fill="#B6863A" stroke="#231E1A" strokeWidth="1.4" />
          <circle cx="7" cy="10" r="1.2" fill="#231E1A" />
          <circle cx="13" cy="10" r="1.2" fill="#231E1A" />
        </svg>
      );
    case 'bonk':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path
            d="M10 2.5l2 4.2 4.6.5-3.4 3.1.9 4.5L10 12.6l-4.1 2.2.9-4.5-3.4-3.1 4.6-.5L10 2.5Z"
            fill="#F6C453"
            stroke="#231E1A"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'anchovy':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path
            d="M3.5 10c2.5-3.2 6.8-3.5 9.8-1L16.5 7v6l-3.2-2c-3 2.5-7.3 2.2-9.8-1Z"
            fill="#F6C453"
            stroke="#231E1A"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'relic':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path
            d="M6.5 4.5h7l3.5 4.5-7 7.5L3 9l3.5-4.5Z"
            fill="#F6C453"
            stroke="#231E1A"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'escape':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path d="M10 2v11" stroke="#B6863A" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="10" cy="14.5" r="2.6" fill="#235E4E" stroke="#231E1A" strokeWidth="1.3" />
        </svg>
      );
    case 'busted':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <circle cx="10" cy="10" r="7" fill="#9E2A2B" stroke="#231E1A" strokeWidth="1.4" />
          <path d="M10 6v4.5M10 13.5v.5" stroke="#FDF9F0" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}
