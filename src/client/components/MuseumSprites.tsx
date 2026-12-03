import type { Direction, GuardKind, RelicIconKind } from '../../shared/types';

export function MarblePillarSvg({ className = 'w-full h-full' }: { readonly className?: string | undefined }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Subtle architectural drop shadow */}
      <rect x="9" y="11" width="48" height="47" rx="6" fill="rgba(35,30,26,0.18)" />
      {/* Base plinth */}
      <rect x="7" y="7" width="50" height="50" rx="6" fill="#E6DEC8" stroke="#231E1A" strokeWidth="2.2" />
      <rect x="11" y="11" width="42" height="42" rx="4" fill="#F4EFE2" stroke="#B7A88E" strokeWidth="1.4" />
      {/* Fluted Ionic column top */}
      <circle cx="32" cy="32" r="14.5" fill="#EDE5D2" stroke="#231E1A" strokeWidth="1.8" />
      <circle cx="32" cy="32" r="10" fill="#FAF6EC" stroke="#C5B69B" strokeWidth="1.2" />
      {/* Corner Ionic volutes */}
      <circle cx="15" cy="15" r="3" fill="#D8CEB6" stroke="#231E1A" strokeWidth="1.3" />
      <circle cx="49" cy="15" r="3" fill="#D8CEB6" stroke="#231E1A" strokeWidth="1.3" />
      <circle cx="15" cy="49" r="3" fill="#D8CEB6" stroke="#231E1A" strokeWidth="1.3" />
      <circle cx="49" cy="49" r="3" fill="#D8CEB6" stroke="#231E1A" strokeWidth="1.3" />
      {/* Marble veining */}
      <path d="M25 27c3 2 5 1 8 4s4 5 6 5" stroke="#C5B69B" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function HideoutCurtainSvg({
  occupied = false,
  className = 'w-full h-full',
}: {
  readonly occupied?: boolean | undefined;
  readonly className?: string | undefined;
}) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Shadowy velvet alcove niche */}
      <rect
        x="6"
        y="6"
        width="52"
        height="52"
        rx="7"
        fill={occupied ? '#1D2421' : '#2C2221'}
        stroke="#231E1A"
        strokeWidth="1.8"
      />
      {/* Brass curtain rod */}
      <line x1="6" y1="11" x2="58" y2="11" stroke="#B6863A" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="7" cy="11" r="2.6" fill="#F6C453" stroke="#231E1A" strokeWidth="1.2" />
      <circle cx="57" cy="11" r="2.6" fill="#F6C453" stroke="#231E1A" strokeWidth="1.2" />
      {/* Left & right draped burgundy velvet curtains */}
      <path
        d="M8 12h18c-1 13-5 24-11 33l-7 11V12Z"
        fill="#9E2A2B"
        stroke="#231E1A"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M56 12H38c1 13 5 24 11 33l7 11V12Z"
        fill="#9E2A2B"
        stroke="#231E1A"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* Gold tie-backs */}
      <path d="M8 35c4 1 8 0 11-2M56 35c-4 1-8 0-11-2" stroke="#F6C453" strokeWidth="2.2" strokeLinecap="round" />
      {!occupied && (
        <text
          x="32"
          y="53"
          textAnchor="middle"
          fontSize="8.5"
          fontWeight="700"
          fill="#EAD7B7"
          letterSpacing="0.06em"
        >
          HIDE
        </text>
      )}
    </svg>
  );
}

export function BrassPlateSvg({
  lasersActive,
  className = 'w-full h-full',
}: {
  readonly lasersActive: boolean;
  readonly className?: string | undefined;
}) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect
        x="10"
        y="12"
        width="44"
        height="40"
        rx="7"
        fill="#886022"
        stroke="#231E1A"
        strokeWidth="2"
      />
      <rect
        x="13"
        y={lasersActive ? '14' : '16'}
        width="38"
        height="34"
        rx="5"
        fill="#D6A856"
        stroke="#231E1A"
        strokeWidth="1.6"
      />
      {/* Corner rivets */}
      <circle cx="18" cy="20" r="1.8" fill="#231E1A" />
      <circle cx="46" cy="20" r="1.8" fill="#231E1A" />
      <circle cx="18" cy="42" r="1.8" fill="#231E1A" />
      <circle cx="46" cy="42" r="1.8" fill="#231E1A" />
      {/* Center indicator jewel */}
      <circle
        cx="32"
        cy="31"
        r="6.5"
        fill={lasersActive ? '#C92A2A' : '#235E4E'}
        stroke="#231E1A"
        strokeWidth="1.6"
      />
      <circle cx="30" cy="29" r="1.8" fill="rgba(255,255,255,0.65)" />
    </svg>
  );
}

export function LaserEmitterSvg({
  active,
  className = 'w-full h-full',
}: {
  readonly active: boolean;
  readonly className?: string | undefined;
}) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Left & right brass wall mounts */}
      <rect x="3" y="23" width="9" height="18" rx="2.5" fill="#B6863A" stroke="#231E1A" strokeWidth="1.8" />
      <rect x="52" y="23" width="9" height="18" rx="2.5" fill="#B6863A" stroke="#231E1A" strokeWidth="1.8" />
      {active ? (
        <g>
          {/* Glowing ruby security beams */}
          <line x1="12" y1="28" x2="52" y2="28" stroke="rgba(224,49,49,0.34)" strokeWidth="7" />
          <line x1="12" y1="36" x2="52" y2="36" stroke="rgba(224,49,49,0.34)" strokeWidth="7" />
          <line x1="12" y1="28" x2="52" y2="28" stroke="#E03131" strokeWidth="2.6" />
          <line x1="12" y1="36" x2="52" y2="36" stroke="#E03131" strokeWidth="2.6" />
          <circle cx="12" cy="28" r="2.3" fill="#FF8787" />
          <circle cx="52" cy="28" r="2.3" fill="#FF8787" />
          <circle cx="12" cy="36" r="2.3" fill="#FF8787" />
          <circle cx="52" cy="36" r="2.3" fill="#FF8787" />
        </g>
      ) : (
        <g opacity="0.55">
          <line
            x1="13"
            y1="32"
            x2="51"
            y2="32"
            stroke="#5D5145"
            strokeWidth="1.6"
            strokeDasharray="3 4"
          />
          <circle cx="10" cy="32" r="2" fill="#235E4E" />
          <circle cx="54" cy="32" r="2" fill="#235E4E" />
        </g>
      )}
    </svg>
  );
}

export function SkylightRopeSvg({
  unlocked,
  className = 'w-full h-full',
}: {
  readonly unlocked: boolean;
  readonly className?: string | undefined;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={`${className} ${unlocked ? 'animate-rope-gleam' : ''}`}
      aria-hidden="true"
    >
      {/* Skylight moonbeam frame on floor */}
      <rect
        x="9"
        y="9"
        width="46"
        height="46"
        rx="8"
        fill={unlocked ? 'rgba(35, 94, 78, 0.24)' : 'rgba(182, 134, 58, 0.12)'}
        stroke={unlocked ? '#235E4E' : '#886022'}
        strokeWidth={unlocked ? '2.4' : '1.6'}
        strokeDasharray={unlocked ? undefined : '4 3'}
      />
      {/* Skylight window crossbars */}
      <path d="M16 14h32l-4 8H20l-4-8Z" fill={unlocked ? '#FCE79C' : '#EDE3CF'} stroke="#231E1A" strokeWidth="1.5" />
      {/* Velvet knotted rope dropping from top */}
      <path d="M32 4v36" stroke={unlocked ? '#F6C453' : '#9E2A2B'} strokeWidth="4.4" strokeLinecap="round" />
      <path d="M32 4v36" stroke="#231E1A" strokeWidth="1.4" strokeDasharray="3 4" />
      {/* Rope knots */}
      <ellipse cx="32" cy="21" rx="4.2" ry="2.4" fill="#B6863A" stroke="#231E1A" strokeWidth="1.4" />
      <ellipse cx="32" cy="32" rx="4.2" ry="2.4" fill="#B6863A" stroke="#231E1A" strokeWidth="1.4" />
      {/* Brass grappling hook / tassel */}
      <path
        d="M26 42c2 4 10 4 12 0M32 39v9"
        stroke={unlocked ? '#235E4E' : '#886022'}
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <text
        x="32"
        y="53.5"
        textAnchor="middle"
        fontSize="8"
        fontWeight="800"
        fill={unlocked ? '#174236' : '#5D5145'}
        letterSpacing="0.06em"
      >
        {unlocked ? 'ESCAPE!' : 'EXIT'}
      </text>
    </svg>
  );
}

function RelicArtifactGlyph({ kind }: { readonly kind: RelicIconKind }) {
  switch (kind) {
    case 'crown':
      return (
        <path
          d="M20 36l2-11 6.5 5 3.5-7 3.5 7 6.5-5 2 11H20Z"
          fill="#F6C453"
          stroke="#231E1A"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      );
    case 'diamond':
      return (
        <path
          d="M24 23h16l5 6.5L32 41 19 29.5 24 23Z"
          fill="#74C0FC"
          stroke="#231E1A"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      );
    case 'chalice':
      return (
        <g>
          <path
            d="M23 22h18c0 7-4 11-9 11s-9-4-9-11Z"
            fill="#F6C453"
            stroke="#231E1A"
            strokeWidth="1.8"
          />
          <path d="M32 33v6M26 39h12" stroke="#231E1A" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'scarab':
      return (
        <g>
          <ellipse cx="32" cy="31" rx="7" ry="8.5" fill="#235E4E" stroke="#231E1A" strokeWidth="1.8" />
          <path d="M32 23v16M25 28h14M22 25l3 3M42 25l-3 3M22 36l3-2M42 36l-3-2" stroke="#F6C453" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    case 'pearl':
      return (
        <g>
          <path d="M21 34c2 4 20 4 22 0" stroke="#B6863A" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="32" cy="29.5" r="6.8" fill="#FFFDF9" stroke="#231E1A" strokeWidth="1.8" />
          <circle cx="29.8" cy="27.5" r="2" fill="#F6C453" opacity="0.65" />
        </g>
      );
    case 'astrolabe':
      return (
        <g>
          <circle cx="32" cy="31" r="8.5" fill="#F6C453" stroke="#231E1A" strokeWidth="1.8" />
          <circle cx="32" cy="31" r="4.5" fill="none" stroke="#231E1A" strokeWidth="1.4" />
          <path d="M24 31h16M32 21v20" stroke="#231E1A" strokeWidth="1.4" />
        </g>
      );
    case 'mask':
      return (
        <g>
          <path
            d="M20 27c3.5-3 8-3 12 0 4-3 8.5-3 12 0-1 7-6 10-12 8-6 2-11-1-12-8Z"
            fill="#F6C453"
            stroke="#231E1A"
            strokeWidth="1.8"
          />
          <ellipse cx="26.5" cy="29.5" rx="2" ry="1.2" fill="#231E1A" />
          <ellipse cx="37.5" cy="29.5" rx="2" ry="1.2" fill="#231E1A" />
        </g>
      );
    case 'sardine':
    default:
      return (
        <g>
          <path
            d="M19 31c4.5-6 12-6.5 17.5-2l5.5-3.5v11L36.5 33c-5.5 4.5-13 4-17.5-2Z"
            fill="#F6C453"
            stroke="#231E1A"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <circle cx="24.5" cy="30" r="1.4" fill="#231E1A" />
          <path d="M29 27.5c1.2 2 1.2 5 0 7" stroke="#9E2A2B" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );
  }
}

export function RelicSvg({
  kind,
  stolen,
  className = 'w-full h-full',
}: {
  readonly kind: RelicIconKind;
  readonly stolen: boolean;
  readonly className?: string | undefined;
}) {
  if (stolen) {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        {/* Empty velvet display plinth + calling-card pawprint */}
        <rect x="14" y="42" width="36" height="11" rx="3" fill="#EDE3CF" stroke="#231E1A" strokeWidth="1.8" />
        <path d="M17 42h30l-3-5H20l-3 5Z" fill="#9E2A2B" stroke="#231E1A" strokeWidth="1.5" />
        {/* Tilted open dome */}
        <path
          d="M18 35c0-10 6-17 14-17s14 7 14 17"
          stroke="rgba(35,30,26,0.28)"
          strokeWidth="1.5"
          strokeDasharray="3 3"
        />
        {/* Tiny Lupaw calling card on the plinth */}
        <rect x="26" y="31" width="12" height="8" rx="1.5" transform="rotate(-8 26 31)" fill="#FDF9F0" stroke="#231E1A" strokeWidth="1.3" />
        <circle cx="32" cy="34.5" r="1.8" fill="#9E2A2B" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Golden aura */}
      <circle cx="32" cy="30" r="21" fill="rgba(246, 196, 83, 0.25)" />
      {/* Display plinth & burgundy cushion */}
      <rect x="13" y="44" width="38" height="10" rx="3" fill="#EDE3CF" stroke="#231E1A" strokeWidth="1.9" />
      <path d="M16 44h32l-3-5H19l-3 5Z" fill="#9E2A2B" stroke="#231E1A" strokeWidth="1.6" />
      {/* Glass display cloche dome */}
      <path
        d="M16 41V27c0-8.8 7.2-16 16-16s16 7.2 16 16v14"
        fill="rgba(255, 253, 245, 0.55)"
        stroke="#231E1A"
        strokeWidth="1.8"
      />
      <circle cx="32" cy="9.5" r="2.4" fill="#B6863A" stroke="#231E1A" strokeWidth="1.4" />
      {/* Artifact inside dome */}
      <RelicArtifactGlyph kind={kind} />
      {/* Glass highlight */}
      <path d="M21 25c0-5 3.5-9 8-10" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
    </svg>
  );
}

export function AnchovyTinSvg({
  collected,
  className = 'w-full h-full',
}: {
  readonly collected: boolean;
  readonly className?: string | undefined;
}) {
  if (collected) return null;
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <ellipse cx="32" cy="40" rx="18" ry="8" fill="rgba(35,30,26,0.16)" />
      {/* Golden sardine tin body */}
      <rect
        x="14"
        y="22"
        width="34"
        height="22"
        rx="6"
        fill="#E5AE3C"
        stroke="#231E1A"
        strokeWidth="2"
      />
      <rect x="17" y="25" width="28" height="16" rx="4" fill="#F6C453" stroke="#886022" strokeWidth="1.2" />
      {/* Rolled brass key */}
      <path d="M48 33h7M54 28v10" stroke="#B6863A" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="55" cy="27" r="2.5" stroke="#231E1A" strokeWidth="1.6" fill="#F6C453" />
      {/* Tiny crimson fish emblem */}
      <path
        d="M22 33c3-3.5 8-3.8 11.5-1l3.5-2.5v7l-3.5-2.5c-3.5 2.8-8.5 2.5-11.5-1Z"
        fill="#9E2A2B"
      />
    </svg>
  );
}

export function MingVaseSvg({
  smashed,
  className = 'w-full h-full',
}: {
  readonly smashed: boolean;
  readonly className?: string | undefined;
}) {
  if (smashed) {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={`${className} animate-vase-shake`} aria-hidden="true">
        {/* Comic dust cloud + scattered porcelain shards */}
        <circle cx="28" cy="36" r="12" fill="rgba(247, 241, 229, 0.65)" />
        <path d="M16 42l9-6 4 8-13-2Z" fill="#FDF9F0" stroke="#231E1A" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M20 40l4-2" stroke="#2A5C8A" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M34 33l12 3-5 9-7-12Z" fill="#FDF9F0" stroke="#231E1A" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M37 37l5 2" stroke="#2A5C8A" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M25 25l8-3 2 7-10-4Z" fill="#2A5C8A" stroke="#231E1A" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M43 46l7-3-2 6-5-3Z" fill="#FDF9F0" stroke="#231E1A" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Wooden stand */}
      <ellipse cx="32" cy="50" rx="12" ry="3.5" fill="#741B1C" stroke="#231E1A" strokeWidth="1.6" />
      {/* Ming porcelain body */}
      <path
        d="M25 16h14l-2.2 6c6.5 3.6 8.5 13 4.2 22.5a4 4 0 0 1-3.6 2.3H26.6a4 4 0 0 1-3.6-2.3C18.7 35 20.7 25.6 27.2 22L25 16Z"
        fill="#FDF9F0"
        stroke="#231E1A"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Cobalt blue Ming bands & floral motif */}
      <path d="M25.8 19h12.4M23.5 43h17" stroke="#2A5C8A" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="32" cy="32.5" r="4.5" stroke="#2A5C8A" strokeWidth="1.8" />
      <circle cx="32" cy="32.5" r="1.5" fill="#2A5C8A" />
      <path d="M26 29c2 1 2 5 0 6M38 29c-2 1-2 5 0 6" stroke="#2A5C8A" strokeWidth="1.4" strokeLinecap="round" />
      {/* Gloss highlight */}
      <path d="M25.5 26c-1.5 4-1.5 9 0 13" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function YarnBallSvg({ className = 'w-full h-full' }: { readonly className?: string | undefined }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <ellipse cx="30" cy="46" rx="13" ry="4.5" fill="rgba(35,30,26,0.2)" />
      <circle cx="29" cy="33" r="13" fill="#9E2A2B" stroke="#231E1A" strokeWidth="2" />
      <path
        d="M20 27c6-3 13-1 17 5M20 35c5-2 11 0 15 4M25 21c3 4 4 10 2 16"
        stroke="#F5B8B8"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      {/* Trailing curly crimson thread */}
      <path
        d="M40 40c5 2 6 7 10 5 3.5-1.6 1.5-6 6-6"
        stroke="#9E2A2B"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function GuardSvg({
  dir,
  kind,
  alertTurns,
  stunTurns,
  isBustingCat = false,
  className = 'w-full h-full',
}: {
  readonly dir: Direction;
  readonly kind: GuardKind;
  readonly alertTurns: number;
  readonly stunTurns: number;
  readonly isBustingCat?: boolean | undefined;
  readonly className?: string | undefined;
}) {
  const isStunned = stunTurns > 0;
  const isAlert = !isStunned && alertTurns > 0;

  // Flashlight hand offset by facing direction
  const torchPos =
    dir === 'N'
      ? { x: 45, y: 20, beamDx: 0, beamDy: -8 }
      : dir === 'S'
        ? { x: 45, y: 42, beamDx: 0, beamDy: 8 }
        : dir === 'E'
          ? { x: 49, y: 34, beamDx: 9, beamDy: 0 }
          : { x: 15, y: 34, beamDx: -9, beamDy: 0 };

  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Sentry brass swivel ring on floor */}
      {kind === 'sentry' && (
        <ellipse
          cx="32"
          cy="51"
          rx="16"
          ry="5.5"
          fill="rgba(182,134,58,0.28)"
          stroke="#886022"
          strokeWidth="1.6"
          strokeDasharray="3 2"
        />
      )}
      {kind !== 'sentry' && <ellipse cx="32" cy="51" rx="14" ry="4.5" fill="rgba(35,30,26,0.2)" />}

      {/* French Gendarme coat */}
      <path
        d="M19 48c1-9 5-14 13-14s12 5 13 14H19Z"
        fill="#22334B"
        stroke="#231E1A"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Brass coat buttons */}
      <circle cx="29" cy="40" r="1.4" fill="#F6C453" />
      <circle cx="35" cy="40" r="1.4" fill="#F6C453" />
      <circle cx="29" cy="44.5" r="1.4" fill="#F6C453" />
      <circle cx="35" cy="44.5" r="1.4" fill="#F6C453" />

      {/* Guard head */}
      <circle cx="32" cy="27" r="9.5" fill="#F5D3B3" stroke="#231E1A" strokeWidth="2" />

      {/* Eyes */}
      {isStunned ? (
        <g stroke="#231E1A" strokeWidth="1.6" strokeLinecap="round">
          <path d="M27 25.5l3 2.5M30 25.5L27 28" />
          <path d="M34 25.5l3 2.5M37 25.5L34 28" />
        </g>
      ) : (
        <g>
          <circle
            cx={dir === 'W' ? 27.5 : dir === 'E' ? 29.5 : 28.5}
            cy={dir === 'N' ? 25.5 : 26.8}
            r="1.5"
            fill="#231E1A"
          />
          <circle
            cx={dir === 'W' ? 34.5 : dir === 'E' ? 36.5 : 35.5}
            cy={dir === 'N' ? 25.5 : 26.8}
            r="1.5"
            fill="#231E1A"
          />
        </g>
      )}

      {/* Magnificent handlebar mustache! */}
      <path
        d="M32 30.5c-3-1.4-6.5.2-8.5-1.2 1 2.8 5 3.6 8.5 2.2 3.5 1.4 7.5.6 8.5-2.2-2 1.4-5.5-.2-8.5 1.2Z"
        fill="#4A3525"
        stroke="#231E1A"
        strokeWidth="1"
        strokeLinejoin="round"
      />

      {/* French Kepi Cap (tilted jauntily when BONKED!) */}
      <g transform={isStunned ? 'rotate(16 32 18)' : undefined}>
        <path
          d="M21 19.5h22l-1.8-6.5H22.8L21 19.5Z"
          fill="#22334B"
          stroke="#231E1A"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <rect x="22.4" y="13" width="19.2" height="2.8" fill="#9E2A2B" />
        {/* Brass cap band & visor */}
        <line x1="21" y1="19" x2="43" y2="19" stroke="#F6C453" strokeWidth="2" />
        <path d="M20 20c5 2 19 2 24 0" stroke="#231E1A" strokeWidth="2.4" strokeLinecap="round" />
      </g>

      {/* Brass Flashlight pointed in facing direction (dimmed when stunned) */}
      {!isStunned && (
        <g>
          <path
            d={`M${torchPos.x} ${torchPos.y} l${torchPos.beamDx * 1.1} ${torchPos.beamDy * 1.1}`}
            stroke="#F6C453"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.85"
          />
          <circle
            cx={torchPos.x}
            cy={torchPos.y}
            r="3.4"
            fill="#B6863A"
            stroke="#231E1A"
            strokeWidth="1.6"
          />
          <circle
            cx={torchPos.x + torchPos.beamDx * 0.45}
            cy={torchPos.y + torchPos.beamDy * 0.45}
            r="2.2"
            fill="#FFF3BF"
          />
        </g>
      )}

      {/* Orbiting comic gold stars when BONKED! */}
      {isStunned && (
        <g className="animate-bonk-spin">
          <path
            d="M17 12l1.6 3.2 3.4.5-2.5 2.4.6 3.4L17 19.8l-3.1 1.7.6-3.4-2.5-2.4 3.4-.5L17 12Z"
            fill="#F6C453"
            stroke="#231E1A"
            strokeWidth="1.1"
          />
          <path
            d="M47 11l1.5 3 3.2.5-2.3 2.2.5 3.2-2.9-1.5-2.9 1.5.5-3.2-2.3-2.2 3.2-.5L47 11Z"
            fill="#F6C453"
            stroke="#231E1A"
            strokeWidth="1.1"
          />
        </g>
      )}

      {/* Stun countdown badge */}
      {isStunned && (
        <g>
          <rect x="39" y="42" width="19" height="13" rx="4" fill="#F6C453" stroke="#231E1A" strokeWidth="1.5" />
          <text x="48.5" y="51.2" textAnchor="middle" fontSize="8.5" fontWeight="800" fill="#231E1A">
            {stunTurns}t
          </text>
        </g>
      )}

      {/* Comic '?' speech bubble when lured by noise */}
      {isAlert && !isBustingCat && (
        <g>
          <rect x="40" y="5" width="18" height="16" rx="5" fill="#FDF9F0" stroke="#231E1A" strokeWidth="1.7" />
          <text x="49" y="16.5" textAnchor="middle" fontSize="12" fontWeight="900" fill="#9E2A2B">
            ?
          </text>
        </g>
      )}

      {/* Crimson '!' alarm badge when spotting Lupaw */}
      {isBustingCat && (
        <g>
          <rect x="40" y="4" width="18" height="17" rx="5" fill="#9E2A2B" stroke="#231E1A" strokeWidth="1.8" />
          <text x="49" y="16.2" textAnchor="middle" fontSize="12.5" fontWeight="900" fill="#FDF9F0">
            !
          </text>
        </g>
      )}
    </svg>
  );
}

export function LupawCatSvg({
  dir = 'E',
  inHideout = false,
  hasRelic = false,
  isBusted = false,
  className = 'w-full h-full',
}: {
  readonly dir?: Direction | undefined;
  readonly inHideout?: boolean | undefined;
  readonly hasRelic?: boolean | undefined;
  readonly isBusted?: boolean | undefined;
  readonly className?: string | undefined;
}) {
  const eyeShiftX = dir === 'W' ? -1.4 : dir === 'E' ? 1.4 : 0;
  const eyeShiftY = dir === 'N' ? -1 : dir === 'S' ? 0.8 : 0;

  // Special peekaboo pose tucked inside a Velvet Alcove!
  if (inHideout && !isBusted) {
    return (
      <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
        {/* Crouched tuxedo silhouette peeking between curtains */}
        <path d="M21 26l4-10 6 7h2l6-7 4 10" fill="#231E1A" stroke="#FDF9F0" strokeWidth="1.2" strokeLinejoin="round" />
        <ellipse cx="32" cy="34" rx="12" ry="9.5" fill="#231E1A" stroke="#FDF9F0" strokeWidth="1.2" />
        {/* Gleaming emerald-gold eyes in the dark */}
        <ellipse cx={27.5 + eyeShiftX * 0.6} cy="33" rx="3.2" ry="2.5" fill="#F6C453" />
        <ellipse cx={36.5 + eyeShiftX * 0.6} cy="33" rx="3.2" ry="2.5" fill="#F6C453" />
        <ellipse cx={27.5 + eyeShiftX} cy="33" rx="1.1" ry="2.1" fill="#231E1A" />
        <ellipse cx={36.5 + eyeShiftX} cy="33" rx="1.1" ry="2.1" fill="#231E1A" />
        {/* White whiskers & crimson bowtie */}
        <path d="M16 36h6M17 38.5h5M42 36h6M42 38.5h5" stroke="#FDF9F0" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M27 43l5 2.5 5-2.5v5l-5-2.5-5 2.5v-5Z" fill="#9E2A2B" stroke="#FDF9F0" strokeWidth="1" />
        {/* White paws resting on sill */}
        <ellipse cx="26" cy="49" rx="3.6" ry="2.2" fill="#FDF9F0" stroke="#231E1A" strokeWidth="1.3" />
        <ellipse cx="38" cy="49" rx="3.6" ry="2.2" fill="#FDF9F0" stroke="#231E1A" strokeWidth="1.3" />
        {hasRelic && <circle cx="45" cy="44" r="5" fill="#F6C453" stroke="#231E1A" strokeWidth="1.4" />}
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <ellipse cx="32" cy="52" rx="14" ry="4.5" fill="rgba(35,30,26,0.22)" />

      {/* Expressive curling tuxedo tail (puffed straight up if busted!) */}
      {isBusted ? (
        <path
          d="M42 45c6-4 9-14 6-23"
          stroke="#231E1A"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M41 46c8 0 12-6 10-12-.8-2.6-3.8-3.2-4.8-1"
          stroke="#231E1A"
          strokeWidth="4.4"
          strokeLinecap="round"
        />
      )}

      {/* Golden loot sack slung over shoulder once Relic is stolen! */}
      {hasRelic && (
        <g>
          <circle cx="44" cy="39" r="8.5" fill="#E5AE3C" stroke="#231E1A" strokeWidth="1.8" />
          <path d="M41 31l3-3 3 3" stroke="#9E2A2B" strokeWidth="2" strokeLinecap="round" />
          <path d="M42 38h4M44 36v4" stroke="#FFF9DB" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}

      {/* Tuxedo body & crisp white gentleman shirt-front bib */}
      <path
        d="M21 49c1-10 4.5-15 11-15s10 5 11 15H21Z"
        fill="#231E1A"
        stroke="#231E1A"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M27.5 36h9l-1.8 11h-5.4L27.5 36Z" fill="#FDF9F0" />

      {/* White velvet spats / paws */}
      <ellipse cx="25.5" cy="50" rx="4" ry="2.5" fill="#FDF9F0" stroke="#231E1A" strokeWidth="1.5" />
      <ellipse cx="38.5" cy="50" rx="4" ry="2.5" fill="#FDF9F0" stroke="#231E1A" strokeWidth="1.5" />

      {/* Perky cat ears + head */}
      <path
        d="M19.5 24L21 11.5l8 6.5h6l8-6.5L44.5 24"
        fill="#231E1A"
        stroke="#231E1A"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Pink/burgundy inner ears */}
      <path d="M22.2 21L23 14.8l4.5 3.8M41.8 21L41 14.8l-4.5 3.8" fill="#C97A7A" />

      <ellipse cx="32" cy="26.5" rx="12.5" ry="10.2" fill="#231E1A" />

      {/* Gentleman domino cheek blaze */}
      <path d="M27.5 30.5c2-1.8 7-1.8 9 0-1 3.2-8 3.2-9 0Z" fill="#FDF9F0" />

      {/* Expressive eyes */}
      {isBusted ? (
        <g>
          <circle cx="27" cy="25.5" r="3.8" fill="#FFF9DB" />
          <circle cx="37" cy="25.5" r="3.8" fill="#FFF9DB" />
          <circle cx="27" cy="25.5" r="1.4" fill="#231E1A" />
          <circle cx="37" cy="25.5" r="1.4" fill="#231E1A" />
        </g>
      ) : (
        <g>
          <ellipse cx="27" cy="25.8" rx="3.4" ry="2.8" fill="#F6C453" />
          <ellipse cx="37" cy="25.8" rx="3.4" ry="2.8" fill="#F6C453" />
          <ellipse cx={27 + eyeShiftX} cy={25.8 + eyeShiftY} rx="1.2" ry="2.3" fill="#231E1A" />
          <ellipse cx={37 + eyeShiftX} cy={25.8 + eyeShiftY} rx="1.2" ry="2.3" fill="#231E1A" />
          <circle cx={26.2 + eyeShiftX * 0.4} cy="24.8" r="0.8" fill="#FFFFFF" />
          <circle cx={36.2 + eyeShiftX * 0.4} cy="24.8" r="0.8" fill="#FFFFFF" />
        </g>
      )}

      {/* Pink nose & crisp white whiskers */}
      <path d="M30.6 29.2h2.8L32 30.8l-1.4-1.6Z" fill="#E5989B" />
      <path
        d="M14 27.5h6.5M14.5 30.5h6M43.5 27.5H50M43.5 30.5h6"
        stroke="#FDF9F0"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Signature Crimson Velvet Bowtie */}
      <path
        d="M26.5 34.5l5.5 2.7 5.5-2.7v5.4L32 37.2l-5.5 2.7v-5.4Z"
        fill="#9E2A2B"
        stroke="#FDF9F0"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="37.2" r="1.6" fill="#F6C453" />
    </svg>
  );
}
