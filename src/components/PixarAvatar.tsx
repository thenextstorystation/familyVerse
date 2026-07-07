import type { CSSProperties } from "react";
import type { Member } from "@/lib/types";

/**
 * Procedurally drawn Pixar-style character bust.
 * Deterministic per member (id + avatar spec + variant), so the same person
 * looks identical everywhere: tree, feed, RSVPs, polls.
 * Swap seam: replace the SVG with the AI-generated character image once the
 * image pipeline is connected — the component API stays the same.
 */

const SKINS = ["#ffd9b8", "#f2bd90", "#dfa06e", "#c08050", "#9c6238"];
const SKIN_SHADE = ["#f3c49b", "#e0a877", "#c98a58", "#a96a3e", "#82502d"];
const HAIR_COLORS = ["#3c2a1e", "#241a12", "#5a3a22", "#7a4a28", "#8c6a4a", "#b9b3ab"];
const SHIRTS = ["#ff6b57", "#14998c", "#ffb13d", "#5b8def", "#b56fc4", "#7c9e3f", "#e8794a", "#4aa8c0"];
const BGS = ["#ffe3dd", "#d8f0ec", "#ffefd4", "#e2ebfb", "#f3e4f7", "#ecf3da", "#fde8d8", "#ddf0f6"];

function hash(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h;
}

export interface PixarAvatarProps {
  member: Member;
  size?: number;
  /** party hat + confetti for birthday/anniversary moments */
  celebrating?: boolean;
  ring?: string; // generation ring color
  className?: string;
  style?: CSSProperties;
  title?: string;
}

export function PixarAvatar({ member, size = 64, celebrating, ring, className, style, title }: PixarAvatarProps) {
  const a = member.avatar;
  const h = hash(member.id + ":" + a.variant);
  const deceased = Boolean(member.deathDate);
  const skin = SKINS[a.skin % SKINS.length];
  const shade = SKIN_SHADE[a.skin % SKIN_SHADE.length];
  const hairC = a.elder ? HAIR_COLORS[5] : HAIR_COLORS[(a.hairColor + a.variant) % 5];
  const shirt = SHIRTS[(h >>> 3) % SHIRTS.length];
  const bg = BGS[(h >>> 6) % BGS.length];
  const uid = `av${(h % 100000).toString(36)}${a.variant}`;
  const female = member.gender === "female";
  const child = Boolean(a.child);

  // face geometry
  const cx = 60;
  const headY = child ? 56 : 52;
  const headRx = child ? 25 : 24;
  const headRy = child ? 24 : 26;
  const eyeY = headY + (child ? 1 : 0);
  const eyeDx = 10.5;
  const eyeR = child ? 5.4 : 4.8;
  const style7 = (a.hairStyle + (a.variant % 3)) % 7;
  const hairStyle = a.elder ? (female ? 6 : 5) : style7 === 5 || style7 === 6 ? style7 % 5 : style7;

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={className}
      style={style}
      role="img"
      aria-label={title ?? member.fullName}
    >
      {title ? <title>{title}</title> : null}
      <defs>
        <clipPath id={`${uid}c`}>
          <circle cx="60" cy="60" r="56" />
        </clipPath>
        <linearGradient id={`${uid}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={bg} />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.6" />
        </linearGradient>
        {deceased && (
          <filter id={`${uid}s`}>
            <feColorMatrix type="matrix" values="0.393 0.769 0.189 0 0  0.349 0.686 0.168 0 0  0.272 0.534 0.131 0 0  0 0 0 1 0" />
          </filter>
        )}
      </defs>

      {/* backdrop */}
      <circle cx="60" cy="60" r="56" fill={`url(#${uid}b)`} />
      <circle cx="60" cy="60" r="56" fill="none" stroke={ring ?? "rgba(51,38,29,0.08)"} strokeWidth={ring ? 5 : 2} />

      {/* halo for late members */}
      {deceased && (
        <ellipse cx={cx} cy={headY - headRy - 7} rx="15" ry="4.5" fill="none" stroke="#e7b93c" strokeWidth="3" opacity="0.9" />
      )}

      <g clipPath={`url(#${uid}c)`} filter={deceased ? `url(#${uid}s)` : undefined}>
        {/* shoulders / shirt */}
        <path
          d={`M ${cx - 34} 122 Q ${cx - 32} ${child ? 92 : 86} ${cx} ${child ? 90 : 84} Q ${cx + 32} ${child ? 92 : 86} ${cx + 34} 122 Z`}
          fill={shirt}
        />
        <path d={`M ${cx - 8} ${child ? 92 : 87} q 8 7 16 0 l -2 10 q -6 4 -12 0 Z`} fill="#ffffff" opacity="0.25" />

        {/* neck */}
        <rect x={cx - 7} y={headY + headRy - 8} width="14" height="14" rx="6" fill={shade} />

        {/* ears */}
        <circle cx={cx - headRx + 1} cy={eyeY + 3} r="4.5" fill={skin} />
        <circle cx={cx + headRx - 1} cy={eyeY + 3} r="4.5" fill={skin} />

        {/* head */}
        <ellipse cx={cx} cy={headY} rx={headRx} ry={headRy} fill={skin} />
        <ellipse cx={cx} cy={headY + headRy * 0.55} rx={headRx * 0.82} ry={headRy * 0.5} fill={shade} opacity="0.25" />

        {/* hair */}
        <Hair style={hairStyle} color={hairC} cx={cx} headY={headY} rx={headRx} ry={headRy} female={female} child={child} uid={uid} />

        {/* brows */}
        <path d={`M ${cx - eyeDx - 4.5} ${eyeY - 8.5} q 4.5 -3 9 -0.5`} stroke={hairC} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d={`M ${cx + eyeDx - 4.5} ${eyeY - 9} q 4.5 -2.5 9 0.5`} stroke={hairC} strokeWidth="2.4" fill="none" strokeLinecap="round" />

        {/* eyes */}
        <g>
          <ellipse cx={cx - eyeDx} cy={eyeY} rx={eyeR} ry={eyeR * 1.15} fill="#fff" />
          <ellipse cx={cx + eyeDx} cy={eyeY} rx={eyeR} ry={eyeR * 1.15} fill="#fff" />
          <circle cx={cx - eyeDx + 1} cy={eyeY + 1} r={eyeR * 0.62} fill="#3a2a1c" />
          <circle cx={cx + eyeDx + 1} cy={eyeY + 1} r={eyeR * 0.62} fill="#3a2a1c" />
          <circle cx={cx - eyeDx + 2.2} cy={eyeY - 0.6} r={eyeR * 0.22} fill="#fff" />
          <circle cx={cx + eyeDx + 2.2} cy={eyeY - 0.6} r={eyeR * 0.22} fill="#fff" />
        </g>

        {/* elder eyelid + wrinkles */}
        {a.elder && (
          <g stroke={shade} strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.8">
            <path d={`M ${cx - eyeDx - 5} ${eyeY + 8} q 5 2.5 10 0.5`} />
            <path d={`M ${cx + eyeDx - 5} ${eyeY + 8.5} q 5 2 10 0`} />
          </g>
        )}

        {/* glasses */}
        {a.glasses && (
          <g stroke="#4a3a2c" strokeWidth="2.2" fill="none" opacity="0.9">
            <circle cx={cx - eyeDx} cy={eyeY} r={eyeR + 3.4} />
            <circle cx={cx + eyeDx} cy={eyeY} r={eyeR + 3.4} />
            <path d={`M ${cx - eyeDx + eyeR + 3.4} ${eyeY} L ${cx + eyeDx - eyeR - 3.4} ${eyeY}`} />
          </g>
        )}

        {/* nose */}
        <path d={`M ${cx - 2.5} ${eyeY + 8} q 2.5 3.5 5 0`} stroke={shade} strokeWidth="2.2" fill="none" strokeLinecap="round" />

        {/* mustache */}
        {a.facialHair && !female && (
          <path d={`M ${cx - 9} ${eyeY + 13.5} q 9 ${child ? 4 : 6} 18 0 q -4.5 4.5 -9 4.2 q -4.5 0.3 -9 -4.2 Z`} fill={hairC} />
        )}

        {/* mouth */}
        {a.facialHair && !female ? null : (
          <path
            d={`M ${cx - (child ? 8 : 6.5)} ${eyeY + (child ? 13 : 14)} q ${child ? 8 : 6.5} ${child ? 8 : 6} ${child ? 16 : 13} 0`}
            stroke="#8c4a3a"
            strokeWidth="2.6"
            fill="none"
            strokeLinecap="round"
          />
        )}

        {/* blush */}
        <circle cx={cx - headRx + 7} cy={eyeY + 9} r="4" fill="#ff9c86" opacity="0.45" />
        <circle cx={cx + headRx - 7} cy={eyeY + 9} r="4" fill="#ff9c86" opacity="0.45" />
      </g>

      {/* celebration overlay */}
      {celebrating && !deceased && (
        <g>
          <path d={`M ${cx - 12} ${headY - headRy + 2} L ${cx} ${headY - headRy - 16} L ${cx + 12} ${headY - headRy + 2} Z`} fill="#ff6b57" />
          <path d={`M ${cx - 12} ${headY - headRy + 2} L ${cx} ${headY - headRy - 16} L ${cx + 4} ${headY - headRy - 10} Z`} fill="#ffb13d" />
          <circle cx={cx} cy={headY - headRy - 17} r="3.4" fill="#14998c" />
          <circle cx="22" cy="30" r="2.6" fill="#ffb13d" />
          <circle cx="97" cy="24" r="2.4" fill="#ff6b57" />
          <circle cx="102" cy="52" r="2.2" fill="#14998c" />
          <circle cx="16" cy="58" r="2" fill="#5b8def" />
          <rect x="88" y="86" width="5" height="5" rx="1" transform="rotate(24 90 88)" fill="#b56fc4" />
          <rect x="24" y="84" width="5" height="5" rx="1" transform="rotate(-18 26 86)" fill="#7c9e3f" />
        </g>
      )}
    </svg>
  );
}

function Hair({ style: s, color, cx, headY, rx, ry, female, child, uid }: {
  style: number; color: string; cx: number; headY: number; rx: number; ry: number;
  female: boolean; child: boolean; uid: string;
}) {
  const top = headY - ry;
  void uid;
  switch (s) {
    case 0: // short crop
      return (
        <path
          d={`M ${cx - rx} ${headY - 2} Q ${cx - rx - 2} ${top - 4} ${cx} ${top - 6} Q ${cx + rx + 2} ${top - 4} ${cx + rx} ${headY - 2}
             Q ${cx + rx - 3} ${headY - ry * 0.55} ${cx + rx * 0.55} ${top + 6}
             Q ${cx} ${top + (child ? 10 : 8)} ${cx - rx * 0.55} ${top + 6}
             Q ${cx - rx + 3} ${headY - ry * 0.55} ${cx - rx} ${headY - 2} Z`}
          fill={color}
        />
      );
    case 1: // long straight, side part
      return (
        <g fill={color}>
          <path d={`M ${cx - rx - 4} ${headY + ry * 0.9} Q ${cx - rx - 6} ${top - 2} ${cx} ${top - 7} Q ${cx + rx + 6} ${top - 2} ${cx + rx + 4} ${headY + ry * 0.9} L ${cx + rx - 2} ${headY + ry * 0.9} Q ${cx + rx} ${headY - 4} ${cx + rx * 0.4} ${top + 5} Q ${cx - rx * 0.7} ${top + 9} ${cx - rx + 1} ${headY + 2} L ${cx - rx + 2} ${headY + ry * 0.9} Z`} />
        </g>
      );
    case 2: // wavy shoulder
      return (
        <g fill={color}>
          <path d={`M ${cx - rx - 5} ${headY + ry} q -3 -14 1 -24 Q ${cx - rx} ${top - 5} ${cx} ${top - 7} Q ${cx + rx} ${top - 5} ${cx + rx + 4} ${headY - ry * 0.2} q 4 10 1 24 q -4 3 -6 -1 Q ${cx + rx - 1} ${headY - 6} ${cx + rx * 0.5} ${top + 5} Q ${cx - rx * 0.6} ${top + 9} ${cx - rx + 1} ${headY - 2} q -1 14 -2 18 q -2 4 -4 0 Z`} />
        </g>
      );
    case 3: // ponytail / braid
      return (
        <g fill={color}>
          <path d={`M ${cx - rx} ${headY} Q ${cx - rx - 3} ${top - 3} ${cx} ${top - 6} Q ${cx + rx + 3} ${top - 3} ${cx + rx} ${headY} Q ${cx + rx - 3} ${headY - ry * 0.5} ${cx + rx * 0.5} ${top + 5} Q ${cx - rx * 0.6} ${top + 9} ${cx - rx + 3} ${headY - ry * 0.4} Z`} />
          <path d={`M ${cx + rx - 2} ${headY - 6} q 12 2 10 20 q -1 10 -7 14 q 3 -12 -1 -18 q -3 -6 -2 -16 Z`} />
          <circle cx={cx + rx + 5} cy={headY + 6} r="3.2" fill="#e8503c" />
        </g>
      );
    case 4: // curly mop
      return (
        <g fill={color}>
          <circle cx={cx - rx * 0.62} cy={top + 4} r="7.5" />
          <circle cx={cx - rx * 0.22} cy={top - 1.5} r="8" />
          <circle cx={cx + rx * 0.22} cy={top - 1.5} r="8" />
          <circle cx={cx + rx * 0.62} cy={top + 4} r="7.5" />
          <circle cx={cx - rx * 0.88} cy={top + 11} r="6" />
          <circle cx={cx + rx * 0.88} cy={top + 11} r="6" />
        </g>
      );
    case 5: // elder male: bald crown, side tufts
      return (
        <g fill={color}>
          <path d={`M ${cx - rx - 1} ${headY - 3} q -1 -8 4 -12 q 1 6 0 12 Z`} />
          <path d={`M ${cx + rx + 1} ${headY - 3} q 1 -8 -4 -12 q -1 6 0 12 Z`} />
        </g>
      );
    case 6: // elder female: bun
    default:
      return (
        <g fill={color}>
          <path d={`M ${cx - rx} ${headY + 2} Q ${cx - rx - 3} ${top - 2} ${cx} ${top - 5} Q ${cx + rx + 3} ${top - 2} ${cx + rx} ${headY + 2} Q ${cx + rx - 4} ${headY - ry * 0.45} ${cx + rx * 0.45} ${top + 5} Q ${cx - rx * 0.55} ${top + 8} ${cx - rx + 4} ${headY - ry * 0.42} Z`} />
          <circle cx={cx} cy={top - 6} r="7" />
          <circle cx={cx} cy={top - 6} r="2.6" fill="#e8503c" opacity={female ? 1 : 0} />
        </g>
      );
  }
}
