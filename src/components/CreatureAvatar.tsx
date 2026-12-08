import type { Avatar } from '../types/game';

interface CreatureAvatarProps {
  avatar: Avatar;
  className?: string;
  animated?: boolean;
}

/**
 * Hand-drawn SVG creatures, one distinct living being per avatar.
 * Every creature uses the avatar's own palette so the identity stays coherent
 * across the gallery, the HUD and the leaderboard.
 */
export default function CreatureAvatar({ avatar, className = 'w-8 h-8', animated = false }: CreatureAvatarProps) {
  const { color, accentColor, id } = avatar;
  const eye = '#0c0a09';

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label={avatar.name}
      style={animated ? { animation: 'creature-bob 2.4s ease-in-out infinite' } : undefined}
    >
      {id === 'astro_fox' && (
        <g>
          {/* bushy tail */}
          <path d="M46 46c8-2 12-8 10-15-4 2-8 0-10 5-1 3 0 7 0 10z" fill={accentColor} />
          <path d="M54 33c2-2 3-5 2-8-4 2-8 1-10 6 3 0 6 1 8 2z" fill="#fef3c7" />
          {/* body */}
          <ellipse cx="30" cy="46" rx="16" ry="11" fill={color} />
          <ellipse cx="30" cy="48" rx="9" ry="7" fill="#fef3c7" />
          {/* head */}
          <circle cx="28" cy="27" r="13" fill={color} />
          {/* ears */}
          <path d="M17 20 14 6l11 8z" fill={color} />
          <path d="M17 18l-1.5-7 5.5 4z" fill={accentColor} />
          <path d="M38 18 42 6l8 10z" fill={color} />
          <path d="M40 16l2-6 4 5z" fill={accentColor} />
          {/* muzzle */}
          <ellipse cx="29" cy="33" rx="7" ry="5" fill="#fef3c7" />
          <circle cx="29" cy="31" r="1.8" fill={eye} />
          {/* eyes */}
          <circle cx="23" cy="26" r="2.2" fill={eye} />
          <circle cx="34" cy="26" r="2.2" fill={eye} />
          <circle cx="23.7" cy="25.3" r="0.8" fill="#fff" />
          <circle cx="34.7" cy="25.3" r="0.8" fill="#fff" />
        </g>
      )}

      {id === 'quantum_ghost' && (
        <g>
          {/* wavy ghost body */}
          <path
            d="M14 54V30a18 18 0 0 1 36 0v24l-6-5-6 5-6-5-6 5-6-5z"
            fill={color}
            opacity="0.95"
          />
          <path d="M20 54V30a12 12 0 0 1 24 0v24l-4-4-4 4-4-4-4 4-4-4z" fill={accentColor} opacity="0.35" />
          {/* little arms */}
          <ellipse cx="12" cy="36" rx="4" ry="6" fill={color} transform="rotate(20 12 36)" />
          <ellipse cx="52" cy="36" rx="4" ry="6" fill={color} transform="rotate(-20 52 36)" />
          {/* face */}
          <ellipse cx="25" cy="28" rx="3.5" ry="5" fill={eye} />
          <ellipse cx="39" cy="28" rx="3.5" ry="5" fill={eye} />
          <circle cx="26" cy="26.5" r="1.2" fill="#fff" />
          <circle cx="40" cy="26.5" r="1.2" fill="#fff" />
          <path d="M27 39q5 4 10 0" stroke={eye} strokeWidth="2" fill="none" strokeLinecap="round" />
        </g>
      )}

      {id === 'solar_phoenix' && (
        <g>
          {/* tail feathers */}
          <path d="M32 48 26 60l6-4 6 4z" fill={accentColor} />
          {/* wings */}
          <path d="M26 36C16 32 8 36 4 46c8 2 16 0 22-4z" fill={accentColor} />
          <path d="M38 36c10-4 18 0 22 10-8 2-16 0-22-4z" fill={accentColor} />
          <path d="M22 38C14 36 9 39 7 45" stroke="#fef3c7" strokeWidth="1.5" fill="none" />
          <path d="M42 38c8-2 13 1 15 7" stroke="#fef3c7" strokeWidth="1.5" fill="none" />
          {/* body */}
          <ellipse cx="32" cy="36" rx="10" ry="13" fill={color} />
          <ellipse cx="32" cy="38" rx="5.5" ry="8" fill="#fef3c7" />
          {/* head */}
          <circle cx="32" cy="17" r="8" fill={color} />
          {/* crest */}
          <path d="M32 9 29 2l4 4 2-5 2 6 4-3-3 7z" fill={accentColor} />
          {/* beak */}
          <path d="M40 17l6 2-6 3z" fill="#fbbf24" />
          {/* eyes */}
          <circle cx="35" cy="15" r="2" fill={eye} />
          <circle cx="35.6" cy="14.4" r="0.7" fill="#fff" />
        </g>
      )}

      {id === 'mecha_dino' && (
        <g>
          {/* tail */}
          <path d="M12 44C4 44 2 50 4 56l10-4z" fill={accentColor} />
          {/* body + head silhouette */}
          <path
            d="M12 46c0-12 6-20 16-22l4-12c2-5 12-6 16 0 4 6 2 12 0 16-2 4-6 6-8 8l-2 12z"
            fill={color}
          />
          {/* back spikes */}
          <path d="M20 30l-5-6 9 1zM27 22l-3-8 8 4z" fill={accentColor} />
          {/* belly */}
          <path d="M20 46c0-6 3-11 8-13l-2 13z" fill="#fef3c7" opacity="0.6" />
          {/* eye */}
          <circle cx="44" cy="14" r="3" fill="#fff" />
          <circle cx="45" cy="14" r="1.4" fill={eye} />
          {/* arm */}
          <path d="M36 34l6 2-2 5-5-3z" fill={accentColor} />
          {/* legs */}
          <rect x="22" y="46" width="8" height="10" rx="3" fill={accentColor} />
          <rect x="34" y="46" width="8" height="10" rx="3" fill={accentColor} />
        </g>
      )}

      {id === 'neon_valkyrie' && (
        <g>
          {/* halo */}
          <ellipse cx="32" cy="7" rx="9" ry="3" stroke="#fef3c7" strokeWidth="2" fill="none" />
          {/* wings */}
          <path d="M24 30C14 20 6 22 2 30c8 0 12 4 16 10z" fill={accentColor} />
          <path d="M40 30c10-10 18-8 22 0-8 0-12 4-16 10z" fill={accentColor} />
          <path d="M20 30C13 25 8 26 5 31" stroke="#0c0a09" strokeWidth="1" opacity="0.25" fill="none" />
          <path d="M44 30c7-5 12-4 15 1" stroke="#0c0a09" strokeWidth="1" opacity="0.25" fill="none" />
          {/* torso */}
          <path d="M32 22l10 10-6 20H28l-6-20z" fill={color} />
          <path d="M32 26l5 6-3 16h-4l-3-16z" fill="#fef3c7" opacity="0.5" />
          {/* head + helmet */}
          <circle cx="32" cy="16" r="8" fill={color} />
          <path d="M24 14h16l-2-5H26z" fill={accentColor} />
          {/* eyes */}
          <circle cx="29" cy="18" r="1.8" fill={eye} />
          <circle cx="35" cy="18" r="1.8" fill={eye} />
          <circle cx="29.5" cy="17.5" r="0.6" fill="#fff" />
          <circle cx="35.5" cy="17.5" r="0.6" fill="#fff" />
          {/* spear */}
          <path d="M48 16v36" stroke={accentColor} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M48 12l4 6h-8z" fill="#fef3c7" />
        </g>
      )}

      {id === 'cyber_runner' && (
        <g>
          {/* tail */}
          <path d="M44 44c10-2 14 6 10 14-6-2-10-6-12-10z" fill={accentColor} />
          {/* body */}
          <ellipse cx="30" cy="46" rx="15" ry="11" fill={color} />
          {/* head */}
          <circle cx="27" cy="26" r="13" fill={color} />
          {/* ears with tufts */}
          <path d="M16 18 12 4l12 7z" fill={color} />
          <path d="M16 16l-3-8 6 4z" fill={accentColor} />
          <path d="M38 18 44 5l6 11z" fill={color} />
          <path d="M40 16l3-7 3 6z" fill={accentColor} />
          {/* cyber visor */}
          <rect x="17" y="23" width="21" height="7" rx="3.5" fill={accentColor} />
          <circle cx="23" cy="26.5" r="1.6" fill="#fff" />
          <circle cx="32" cy="26.5" r="1.6" fill="#fff" />
          {/* muzzle */}
          <ellipse cx="27" cy="35" rx="5" ry="3.5" fill="#fef3c7" />
          <path d="M27 37v3M27 40q-3 2-5 0M27 40q3 2 5 0" stroke={eye} strokeWidth="1.2" fill="none" strokeLinecap="round" />
          {/* whiskers */}
          <path d="M20 34 10 32M20 36l-10 2M34 34l10-2M34 36l10 2" stroke="#fef3c7" strokeWidth="1" strokeLinecap="round" opacity="0.7" />
        </g>
      )}
    </svg>
  );
}
