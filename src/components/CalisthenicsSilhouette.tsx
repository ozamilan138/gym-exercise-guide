'use client';

import type { CaliPoseKey } from '@/data/calisthenics';

interface CalisthenicsSilhouetteProps {
  pose: CaliPoseKey;
  className?: string;
}

/** Crisp athletic white-on-dark pose silhouettes matching the Calisthenics Tier List chart */
export default function CalisthenicsSilhouette({
  pose,
  className = 'w-full h-full',
}: CalisthenicsSilhouetteProps) {
  const fig = '#f4f4f6';
  const app = 'rgba(255,255,255,0.38)';

  return (
    <svg
      viewBox="0 0 160 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Floor line for floor poses */}
      {pose !== 'front-lever' &&
        pose !== 'one-arm-pull-up' &&
        pose !== 'human-flag' &&
        pose !== 'iron-cross' && (
          <line x1="22" y1="98" x2="138" y2="98" stroke={app} strokeWidth="2" strokeLinecap="round" />
        )}

      {pose === 'crow-pose' && (
        <g stroke={fig} strokeLinecap="round" strokeLinejoin="round">
          <circle cx="105" cy="48" r="8" fill={fig} stroke="none" />
          {/* Torso */}
          <path d="M98 56 L68 50" strokeWidth="13" />
          {/* Bent legs tucked high on elbows */}
          <path d="M68 52 L82 68 L54 64" strokeWidth="9" />
          {/* Arms planted on ground */}
          <path d="M92 58 L86 78 L88 96" strokeWidth="7" />
        </g>
      )}

      {pose === 'wall-handstand' && (
        <g stroke={fig} strokeLinecap="round" strokeLinejoin="round">
          {/* Wall */}
          <rect x="98" y="12" width="6" height="86" rx="2" fill={app} stroke="none" />
          {/* Body vertical against wall */}
          <circle cx="80" cy="78" r="7" fill={fig} stroke="none" />
          <path d="M84 96 L84 72 L86 42 L88 18" strokeWidth="8" />
          <path d="M84 42 L84 18" strokeWidth="7" opacity="0.65" />
          <path d="M80 72 L80 96" strokeWidth="7" />
        </g>
      )}

      {pose === 'human-flag' && (
        <g stroke={fig} strokeLinecap="round" strokeLinejoin="round">
          {/* Vertical pole */}
          <rect x="38" y="12" width="5" height="96" rx="2" fill={app} stroke="none" />
          {/* Arms */}
          <path d="M43 34 L70 50" strokeWidth="6" />
          <path d="M43 82 L68 62" strokeWidth="6" />
          {/* Head & horizontal body */}
          <circle cx="58" cy="49" r="7" fill={fig} stroke="none" />
          <path d="M68 56 L104 56" strokeWidth="12" />
          {/* Straight legs */}
          <path d="M104 53 L138 50" strokeWidth="6.5" />
          <path d="M104 59 L138 62" strokeWidth="6.5" />
        </g>
      )}

      {pose === 'handstand' && (
        <g stroke={fig} strokeLinecap="round" strokeLinejoin="round">
          <circle cx="80" cy="74" r="7.5" fill={fig} stroke="none" />
          {/* Stacked arms */}
          <path d="M74 96 L74 68" strokeWidth="6" />
          <path d="M86 96 L86 68" strokeWidth="6" />
          {/* Torso */}
          <path d="M80 68 L80 42" strokeWidth="13" />
          {/* Straight joined legs */}
          <path d="M77 42 L76 14" strokeWidth="6.5" />
          <path d="M83 42 L84 14" strokeWidth="6.5" />
        </g>
      )}

      {pose === 'wall-hspu' && (
        <g stroke={fig} strokeLinecap="round" strokeLinejoin="round">
          <rect x="104" y="12" width="6" height="86" rx="2" fill={app} stroke="none" />
          {/* Bent arms lowering head toward floor */}
          <circle cx="76" cy="84" r="7" fill={fig} stroke="none" />
          <path d="M70 96 L64 80 L78 72" strokeWidth="6" />
          <path d="M84 96 L90 80 L84 72" strokeWidth="6" opacity="0.65" />
          {/* Torso angled lightly into wall */}
          <path d="M82 70 L90 42 L98 18" strokeWidth="11" />
        </g>
      )}

      {pose === 'front-lever' && (
        <g stroke={fig} strokeLinecap="round" strokeLinejoin="round">
          {/* Pull-up bar */}
          <rect x="36" y="18" width="88" height="4" rx="2" fill={app} stroke="none" />
          {/* Support posts */}
          <rect x="36" y="18" width="4" height="88" rx="1.5" fill={app} stroke="none" />
          {/* Straight arm hanging */}
          <path d="M58 22 L66 64" strokeWidth="6.5" />
          {/* Head & flat horizontal body */}
          <circle cx="48" cy="64" r="7.5" fill={fig} stroke="none" />
          <path d="M58 64 L96 64" strokeWidth="12" />
          {/* Legs horizontal */}
          <path d="M96 64 L132 64" strokeWidth="7.5" />
        </g>
      )}

      {pose === 'straddle-planche' && (
        <g stroke={fig} strokeLinecap="round" strokeLinejoin="round">
          {/* Head forward */}
          <circle cx="114" cy="54" r="7.5" fill={fig} stroke="none" />
          {/* Angled locked arms */}
          <path d="M92 96 L98 62" strokeWidth="6.5" />
          {/* Body parallel */}
          <path d="M104 60 L66 60" strokeWidth="12" />
          {/* Straddled legs */}
          <path d="M66 58 L34 46" strokeWidth="6.5" />
          <path d="M66 62 L38 72" strokeWidth="6.5" />
        </g>
      )}

      {pose === 'one-arm-pull-up' && (
        <g stroke={fig} strokeLinecap="round" strokeLinejoin="round">
          {/* Bar */}
          <rect x="30" y="20" width="100" height="4" rx="2" fill={app} stroke="none" />
          {/* Working bent arm */}
          <path d="M84 22 L92 38 L82 48" strokeWidth="6.5" />
          {/* Free arm */}
          <path d="M72 48 L60 72" strokeWidth="5.5" />
          {/* Head & torso */}
          <circle cx="80" cy="34" r="7.5" fill={fig} stroke="none" />
          <path d="M78 44 L78 72" strokeWidth="13" />
          {/* Legs */}
          <path d="M74 72 L72 104" strokeWidth="6.5" />
          <path d="M82 72 L84 104" strokeWidth="6.5" />
        </g>
      )}

      {pose === 'freestanding-hspu' && (
        <g stroke={fig} strokeLinecap="round" strokeLinejoin="round">
          {/* Bent press arms */}
          <circle cx="80" cy="83" r="7.5" fill={fig} stroke="none" />
          <path d="M70 96 L64 80 L74 70" strokeWidth="6" />
          <path d="M90 96 L96 80 L86 70" strokeWidth="6" />
          {/* Vertical torso */}
          <path d="M80 70 L80 42" strokeWidth="13" />
          {/* Vertical legs */}
          <path d="M77 42 L76 14" strokeWidth="6.5" />
          <path d="M83 42 L84 14" strokeWidth="6.5" />
        </g>
      )}

      {pose === 'full-planche' && (
        <g stroke={fig} strokeLinecap="round" strokeLinejoin="round">
          <circle cx="116" cy="56" r="7.5" fill={fig} stroke="none" />
          {/* Straight leaning arms */}
          <path d="M94 96 L100 62" strokeWidth="6.5" />
          {/* Full horizontal body & joined legs */}
          <path d="M106 60 L66 60" strokeWidth="12" />
          <path d="M66 60 L30 60" strokeWidth="7.5" />
        </g>
      )}

      {pose === 'maltese' && (
        <g stroke={fig} strokeLinecap="round" strokeLinejoin="round">
          {/* Wide hands hovering low */}
          <circle cx="118" cy="70" r="7.5" fill={fig} stroke="none" />
          <path d="M90 96 L90 74" strokeWidth="6" />
          <path d="M104 96 L104 74" strokeWidth="6" opacity="0.55" />
          {/* Very low horizontal body */}
          <path d="M108 72 L66 72" strokeWidth="12" />
          <path d="M66 72 L28 72" strokeWidth="7.5" />
        </g>
      )}

      {pose === 'iron-cross' && (
        <g stroke={fig} strokeLinecap="round" strokeLinejoin="round">
          {/* Ring straps */}
          <line x1="36" y1="10" x2="36" y2="48" stroke={app} strokeWidth="2" />
          <line x1="124" y1="10" x2="124" y2="48" stroke={app} strokeWidth="2" />
          <circle cx="36" cy="50" r="5" stroke={app} strokeWidth="2" fill="none" />
          <circle cx="124" cy="50" r="5" stroke={app} strokeWidth="2" fill="none" />
          {/* Straight horizontal arms forming T */}
          <path d="M38 50 L122 50" strokeWidth="6.5" />
          {/* Head & torso */}
          <circle cx="80" cy="36" r="7.5" fill={fig} stroke="none" />
          <path d="M80 46 L80 76" strokeWidth="13" />
          {/* Joined legs */}
          <path d="M76 76 L76 106" strokeWidth="6.5" />
          <path d="M84 76 L84 106" strokeWidth="6.5" />
        </g>
      )}

      {pose === 'one-arm-handstand' && (
        <g stroke={fig} strokeLinecap="round" strokeLinejoin="round">
          {/* Single supporting locked arm */}
          <path d="M80 96 L80 64" strokeWidth="6.5" />
          {/* Free arm out for balance */}
          <path d="M78 60 L54 74" strokeWidth="5.5" />
          {/* Head & vertical torso */}
          <circle cx="82" cy="70" r="7" fill={fig} stroke="none" />
          <path d="M80 62 L80 40" strokeWidth="12" />
          {/* Wide V straddle legs overhead */}
          <path d="M77 40 L52 16" strokeWidth="6.5" />
          <path d="M83 40 L108 16" strokeWidth="6.5" />
        </g>
      )}
    </svg>
  );
}
