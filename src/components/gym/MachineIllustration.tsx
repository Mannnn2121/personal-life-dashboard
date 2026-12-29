import React from 'react';
import type { MachineIllustrationKey } from '../../types';

interface MachineIllustrationProps {
  illustrationKey: MachineIllustrationKey;
  className?: string;
}

export function MachineIllustration({
  illustrationKey,
  className = 'w-full h-full',
}: MachineIllustrationProps) {
  const teal = '#285B59';
  const sage = '#A9C4B5';
  const sageLight = '#D7E5DC';
  const metal = '#708389';

  const renderArtwork = () => {
    switch (illustrationKey) {
      case 'chest_press':
        return (
          <g>
            {/* Base */}
            <rect x="24" y="102" width="112" height="6" rx="3" fill={metal} />
            {/* Weight stack tower */}
            <rect x="34" y="28" width="24" height="74" rx="4" fill={sageLight} stroke={teal} strokeWidth="2.5" />
            <rect x="38" y="38" width="16" height="6" rx="2" fill={teal} />
            <rect x="38" y="48" width="16" height="6" rx="2" fill={teal} />
            <rect x="38" y="58" width="16" height="6" rx="2" fill={teal} />
            <rect x="38" y="68" width="16" height="6" rx="2" fill={sage} />
            <rect x="38" y="78" width="16" height="6" rx="2" fill={sage} />
            {/* Back pad & seat */}
            <path d="M74 42 L82 42 L88 78 L78 78 Z" fill={teal} rx="4" />
            <rect x="78" y="78" width="26" height="9" rx="4" fill={teal} />
            <line x1="86" y1="87" x2="86" y2="102" stroke={metal} strokeWidth="5" strokeLinecap="round" />
            {/* Pressing lever arm */}
            <path d="M58 34 L108 34 L120 62" fill="none" stroke={teal} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="115" y="58" width="14" height="6" rx="3" fill={teal} />
            <line x1="108" y1="56" x2="128" y2="56" stroke={sage} strokeWidth="3" strokeDasharray="4 4" />
            <circle cx="108" cy="34" r="5" fill={sage} stroke={teal} strokeWidth="2" />
          </g>
        );
      case 'incline_dumbbell':
        return (
          <g>
            {/* Floor */}
            <line x1="22" y1="104" x2="138" y2="104" stroke={metal} strokeWidth="4" strokeLinecap="round" />
            {/* Incline bench */}
            <line x1="48" y1="102" x2="64" y2="78" stroke={metal} strokeWidth="5" strokeLinecap="round" />
            <line x1="108" y1="102" x2="98" y2="82" stroke={metal} strokeWidth="5" strokeLinecap="round" />
            <rect x="44" y="42" width="44" height="10" rx="5" fill={teal} transform="rotate(-38 66 47)" />
            <rect x="74" y="74" width="32" height="9" rx="4" fill={teal} transform="rotate(-8 90 78)" />
            {/* Pair of dumbbells */}
            <g transform="translate(88 26)">
              <rect x="0" y="6" width="38" height="4" rx="2" fill={metal} />
              <rect x="0" y="0" width="8" height="16" rx="3" fill={teal} />
              <rect x="30" y="0" width="8" height="16" rx="3" fill={teal} />
              <rect x="8" y="3" width="4" height="10" rx="1.5" fill={sage} />
              <rect x="26" y="3" width="4" height="10" rx="1.5" fill={sage} />
            </g>
          </g>
        );
      case 'lat_pulldown':
        return (
          <g>
            <rect x="28" y="102" width="104" height="6" rx="3" fill={metal} />
            {/* Tall frame */}
            <path d="M56 102 L56 22 L106 22" fill="none" stroke={teal} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            {/* Weight stack */}
            <rect x="38" y="40" width="22" height="62" rx="4" fill={sageLight} stroke={teal} strokeWidth="2.5" />
            <rect x="42" y="52" width="14" height="5" rx="2" fill={teal} />
            <rect x="42" y="61" width="14" height="5" rx="2" fill={teal} />
            <rect x="42" y="70" width="14" height="5" rx="2" fill={sage} />
            <rect x="42" y="79" width="14" height="5" rx="2" fill={sage} />
            {/* Pulley cable & wide bar */}
            <circle cx="104" cy="22" r="5" fill={sage} stroke={teal} strokeWidth="2" />
            <line x1="104" y1="27" x2="104" y2="44" stroke={metal} strokeWidth="2.5" />
            <path d="M80 46 Q104 40 128 46" fill="none" stroke={teal} strokeWidth="5" strokeLinecap="round" />
            {/* Seat & knee pad */}
            <rect x="90" y="78" width="28" height="8" rx="4" fill={teal} />
            <line x1="104" y1="86" x2="104" y2="102" stroke={metal} strokeWidth="5" />
            <circle cx="94" cy="68" r="5" fill={sage} stroke={teal} strokeWidth="2" />
          </g>
        );
      case 'seated_row':
        return (
          <g>
            <rect x="20" y="102" width="120" height="6" rx="3" fill={metal} />
            {/* Stack tower */}
            <rect x="26" y="30" width="22" height="72" rx="4" fill={sageLight} stroke={teal} strokeWidth="2.5" />
            <rect x="30" y="42" width="14" height="5" rx="2" fill={teal} />
            <rect x="30" y="51" width="14" height="5" rx="2" fill={teal} />
            <rect x="30" y="60" width="14" height="5" rx="2" fill={sage} />
            {/* Footplates */}
            <path d="M58 102 L68 74" stroke={teal} strokeWidth="6" strokeLinecap="round" />
            {/* Cable & triangle grip */}
            <line x1="48" y1="68" x2="86" y2="68" stroke={metal} strokeWidth="2.5" strokeDasharray="3 2" />
            <polygon points="84,61 95,68 84,75" fill="none" stroke={teal} strokeWidth="3.5" strokeLinejoin="round" />
            {/* Long bench */}
            <rect x="78" y="80" width="52" height="9" rx="4" fill={teal} />
            <line x1="118" y1="89" x2="118" y2="102" stroke={metal} strokeWidth="5" />
            <line x1="88" y1="89" x2="88" y2="102" stroke={metal} strokeWidth="5" />
          </g>
        );
      case 'shoulder_press':
        return (
          <g>
            <rect x="28" y="102" width="104" height="6" rx="3" fill={metal} />
            {/* Upright stack */}
            <rect x="42" y="28" width="22" height="74" rx="4" fill={sageLight} stroke={teal} strokeWidth="2.5" />
            <rect x="46" y="42" width="14" height="6" rx="2" fill={teal} />
            <rect x="46" y="52" width="14" height="6" rx="2" fill={teal} />
            <rect x="46" y="62" width="14" height="6" rx="2" fill={sage} />
            {/* Vertical back pad & seat */}
            <rect x="78" y="44" width="9" height="36" rx="4" fill={teal} />
            <rect x="78" y="78" width="30" height="9" rx="4" fill={teal} />
            <line x1="90" y1="87" x2="90" y2="102" stroke={metal} strokeWidth="5" />
            {/* Overhead press arm */}
            <path d="M58 28 L92 28 L104 42" fill="none" stroke={teal} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="92" cy="28" r="5" fill={sage} stroke={teal} strokeWidth="2" />
            <line x1="98" y1="42" x2="118" y2="42" stroke={teal} strokeWidth="5" strokeLinecap="round" />
            {/* Up arrow hint */}
            <path d="M114 32 L114 18 M109 23 L114 18 L119 23" fill="none" stroke={sage} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      case 'lateral_raise':
        return (
          <g>
            <circle cx="80" cy="30" r="10" fill={sageLight} stroke={teal} strokeWidth="2.5" />
            <path d="M80 42 L80 80 M80 80 L68 106 M80 80 L92 106" stroke={teal} strokeWidth="5" strokeLinecap="round" />
            {/* Arms raised sideways */}
            <path d="M40 48 L80 50 L120 48" stroke={teal} strokeWidth="5" strokeLinecap="round" />
            {/* Dumbbells */}
            <rect x="30" y="40" width="10" height="16" rx="3" fill={teal} />
            <rect x="120" y="40" width="10" height="16" rx="3" fill={teal} />
            {/* Motion arcs */}
            <path d="M35 66 Q30 78 46 86" fill="none" stroke={sage} strokeWidth="2.5" strokeDasharray="3 3" strokeLinecap="round" />
            <path d="M125 66 Q130 78 114 86" fill="none" stroke={sage} strokeWidth="2.5" strokeDasharray="3 3" strokeLinecap="round" />
          </g>
        );
      case 'bicep_curl':
        return (
          <g>
            <rect x="24" y="102" width="112" height="6" rx="3" fill={metal} />
            {/* Cable column */}
            <rect x="32" y="24" width="16" height="78" rx="4" fill={sageLight} stroke={teal} strokeWidth="2.5" />
            <circle cx="48" cy="88" r="5" fill={sage} stroke={teal} strokeWidth="2" />
            <line x1="53" y1="88" x2="108" y2="54" stroke={metal} strokeWidth="2.5" />
            {/* EZ curl bar */}
            <path d="M98 46 L106 54 L118 46 L126 54" fill="none" stroke={teal} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M108 38 Q122 32 128 44" fill="none" stroke={sage} strokeWidth="2.5" strokeDasharray="3 3" />
          </g>
        );
      case 'tricep_pushdown':
        return (
          <g>
            <rect x="26" y="102" width="108" height="6" rx="3" fill={metal} />
            <path d="M44 102 L44 22 L100 22" fill="none" stroke={teal} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="34" y="42" width="20" height="60" rx="4" fill={sageLight} stroke={teal} strokeWidth="2.5" />
            <circle cx="96" cy="22" r="5" fill={sage} stroke={teal} strokeWidth="2" />
            <line x1="96" y1="27" x2="96" y2="54" stroke={metal} strokeWidth="2.5" />
            {/* Rope attachment */}
            <path d="M96 54 L84 68 M96 54 L108 68" stroke={teal} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="83" cy="70" r="4" fill={teal} />
            <circle cx="109" cy="70" r="4" fill={teal} />
            <path d="M96 76 L96 92 M91 87 L96 92 L101 87" fill="none" stroke={sage} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      case 'leg_press':
        return (
          <g>
            <rect x="20" y="102" width="120" height="6" rx="3" fill={metal} />
            {/* Inclined rail */}
            <line x1="34" y1="88" x2="118" y2="28" stroke={metal} strokeWidth="6" strokeLinecap="round" />
            {/* Heavy angled foot sled */}
            <rect x="86" y="26" width="14" height="44" rx="4" fill={teal} transform="rotate(-35 93 48)" />
            {/* Weight plate circles */}
            <circle cx="114" cy="40" r="13" fill={sage} stroke={teal} strokeWidth="3" />
            <circle cx="114" cy="40" r="4" fill="#FAF9F5" />
            {/* Reclined seat */}
            <rect x="30" y="56" width="10" height="32" rx="4" fill={teal} transform="rotate(-22 35 72)" />
            <rect x="42" y="84" width="32" height="9" rx="4" fill={teal} />
            <line x1="56" y1="93" x2="56" y2="102" stroke={metal} strokeWidth="5" />
          </g>
        );
      case 'leg_extension':
        return (
          <g>
            <rect x="26" y="102" width="108" height="6" rx="3" fill={metal} />
            <rect x="34" y="34" width="20" height="68" rx="4" fill={sageLight} stroke={teal} strokeWidth="2.5" />
            <rect x="66" y="46" width="10" height="36" rx="4" fill={teal} transform="rotate(-10 71 64)" />
            <rect x="72" y="76" width="34" height="9" rx="4" fill={teal} />
            <line x1="88" y1="85" x2="88" y2="102" stroke={metal} strokeWidth="5" />
            {/* Pivot & ankle roller */}
            <circle cx="106" cy="80" r="6" fill={sage} stroke={teal} strokeWidth="2.5" />
            <line x1="106" y1="80" x2="122" y2="62" stroke={metal} strokeWidth="5" strokeLinecap="round" />
            <rect x="114" y="54" width="16" height="10" rx="5" fill={teal} />
          </g>
        );
      case 'cable_crunch':
        return (
          <g>
            <rect x="24" y="102" width="112" height="6" rx="3" fill={metal} />
            <path d="M40 102 L40 22 L76 22" fill="none" stroke={teal} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="30" y="44" width="20" height="58" rx="4" fill={sageLight} stroke={teal} strokeWidth="2.5" />
            <circle cx="74" cy="22" r="5" fill={sage} stroke={teal} strokeWidth="2" />
            <line x1="74" y1="27" x2="88" y2="64" stroke={metal} strokeWidth="2.5" />
            {/* Kneeling mat & crunch curve */}
            <rect x="76" y="96" width="46" height="6" rx="3" fill={sage} />
            <path d="M88 64 Q108 66 112 94" fill="none" stroke={teal} strokeWidth="5" strokeLinecap="round" />
            <circle cx="88" cy="56" r="7" fill={sageLight} stroke={teal} strokeWidth="2.5" />
          </g>
        );
      case 'treadmill':
        return (
          <g>
            {/* Running deck */}
            <rect x="22" y="88" width="116" height="12" rx="6" fill={teal} />
            <rect x="28" y="92" width="104" height="4" rx="2" fill={sage} />
            {/* Front console uprights */}
            <line x1="112" y1="88" x2="124" y2="30" stroke={metal} strokeWidth="6" strokeLinecap="round" />
            <rect x="104" y="22" width="28" height="14" rx="4" fill={teal} transform="rotate(-12 118 29)" />
            <line x1="90" y1="54" x2="118" y2="54" stroke={teal} strokeWidth="4" strokeLinecap="round" />
            {/* Motion lines */}
            <line x1="34" y1="68" x2="62" y2="68" stroke={sage} strokeWidth="3" strokeLinecap="round" />
            <line x1="42" y1="77" x2="72" y2="77" stroke={sageLight} strokeWidth="3" strokeLinecap="round" />
          </g>
        );
      default:
        return (
          <g>
            <rect x="28" y="54" width="104" height="10" rx="5" fill={metal} />
            <rect x="34" y="36" width="14" height="46" rx="4" fill={teal} />
            <rect x="22" y="42" width="10" height="34" rx="3" fill={sage} />
            <rect x="112" y="36" width="14" height="46" rx="4" fill={teal} />
            <rect x="128" y="42" width="10" height="34" rx="3" fill={sage} />
          </g>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 160 120"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      {renderArtwork()}
    </svg>
  );
}
