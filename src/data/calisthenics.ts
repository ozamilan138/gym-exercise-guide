import type { ExerciseItem } from '@/data/exercises';

export type CaliTier = 'D' | 'C' | 'B' | 'A' | 'S';
export type CaliMetric = 'reps' | 'sec';

export type CaliPoseKey =
  | 'crow-pose'
  | 'wall-handstand'
  | 'human-flag'
  | 'handstand'
  | 'wall-hspu'
  | 'front-lever'
  | 'straddle-planche'
  | 'one-arm-pull-up'
  | 'freestanding-hspu'
  | 'full-planche'
  | 'maltese'
  | 'iron-cross'
  | 'one-arm-handstand';

export interface CaliSkill {
  id: string;
  tier: CaliTier;
  order: number; // 0..19 progression order (D -> C -> B -> A -> S)
  name: string;
  metric: CaliMetric;
  targetSets: number;
  targetValue: number; // Reps or seconds per set
  minDays: number; // Minimum distinct days to lock in before leveling up
  standardLabel: string;
  cue: string;
  steps: string[];
  tip: string;
  clipId?: string;
  renderUrl?: string;
  poseKey?: CaliPoseKey;
}

export interface CaliTierMeta {
  tier: CaliTier;
  title: string;
  subtitle: string;
  tileBg: string;
  badgeBg: string;
  badgeText: string;
  softBg: string;
  accentText: string;
}

export const CALI_TIERS: CaliTierMeta[] = [
  {
    tier: 'D',
    title: 'Basics',
    subtitle: 'Build push, pull, dip, and grip strength first.',
    tileBg: '#3b82f6',
    badgeBg: 'bg-[#3b82f6]',
    badgeText: 'text-white',
    softBg: 'bg-[#3b82f6]/15 border-[#3b82f6]/35',
    accentText: 'text-[#60a5fa]',
  },
  {
    tier: 'C',
    title: 'Foundation',
    subtitle: 'Core compression, balance control, and overhead push.',
    tileBg: '#10b981',
    badgeBg: 'bg-[#10b981]',
    badgeText: 'text-neutral-950',
    softBg: 'bg-[#10b981]/15 border-[#10b981]/35',
    accentText: 'text-[#34d399]',
  },
  {
    tier: 'B',
    title: 'Intermediate',
    subtitle: 'Explosive pulling, inverted strength, and side leverage.',
    tileBg: '#eab308',
    badgeBg: 'bg-[#eab308]',
    badgeText: 'text-neutral-950',
    softBg: 'bg-[#eab308]/15 border-[#eab308]/35',
    accentText: 'text-[#facc15]',
  },
  {
    tier: 'A',
    title: 'Advanced',
    subtitle: 'Straight-arm levers, unilateral pulling, and strict pressing.',
    tileBg: '#f97316',
    badgeBg: 'bg-[#f97316]',
    badgeText: 'text-white',
    softBg: 'bg-[#f97316]/15 border-[#f97316]/35',
    accentText: 'text-[#fb923c]',
  },
  {
    tier: 'S',
    title: 'Elite',
    subtitle: 'World-class isometric mastery and balance.',
    tileBg: '#ef4444',
    badgeBg: 'bg-[#ef4444]',
    badgeText: 'text-white',
    softBg: 'bg-[#ef4444]/15 border-[#ef4444]/35',
    accentText: 'text-[#f87171]',
  },
];

export const CALI_SKILLS: CaliSkill[] = [
  // D — BASICS
  {
    id: 'push-up',
    tier: 'D',
    order: 0,
    name: 'Push-up',
    metric: 'reps',
    targetSets: 3,
    targetValue: 15,
    minDays: 3,
    standardLabel: '3 × 15 reps',
    cue: 'Keep a straight line from heels to head.',
    clipId: 'push-up',
    steps: [
      'Place hands slightly wider than shoulders.',
      'Squeeze glutes and brace your core.',
      'Lower chest close to the floor with elbows at 45°.',
      'Press smoothly until your arms lock out.',
    ],
    tip: 'If 15 reps feel too hard, start with 3 × 8 clean reps and add 1 rep each day.',
  },
  {
    id: 'pull-up',
    tier: 'D',
    order: 1,
    name: 'Pull-up',
    metric: 'reps',
    targetSets: 3,
    targetValue: 8,
    minDays: 3,
    standardLabel: '3 × 8 reps',
    cue: 'Dead hang bottom, chin clearly over bar top.',
    clipId: 'pull-ups',
    steps: [
      'Grip the bar overhand slightly wider than shoulders.',
      'Pull shoulders down away from your ears.',
      'Drive elbows down until your chin clears the bar.',
      'Lower slowly to straight arms with zero swing.',
    ],
    tip: 'Zero kipping. Use controlled negatives if you cannot reach 8 strict reps yet.',
  },
  {
    id: 'dip',
    tier: 'D',
    order: 2,
    name: 'Dip',
    metric: 'reps',
    targetSets: 3,
    targetValue: 12,
    minDays: 3,
    standardLabel: '3 × 12 reps',
    cue: 'Lower with shoulders depressed and elbows tucked.',
    clipId: 'parallel-bar-dips',
    steps: [
      'Support your weight on parallel bars with locked elbows.',
      'Lean chest slightly forward.',
      'Lower until elbows bend to 90° or slightly deeper.',
      'Press strongly back to locked straight arms.',
    ],
    tip: 'Keep shoulders pushed down away from your ears at all times.',
  },
  {
    id: 'dead-hang',
    tier: 'D',
    order: 3,
    name: 'Dead hang',
    metric: 'sec',
    targetSets: 3,
    targetValue: 60,
    minDays: 3,
    standardLabel: '3 × 60s hold',
    cue: 'Build calm grip strength with straight arms.',
    clipId: 'dead-hang',
    steps: [
      'Grip the bar slightly wider than shoulders.',
      'Let feet leave the ground smoothly.',
      'Relax your neck and breathe steadily.',
      'Hold until the target seconds pass.',
    ],
    tip: 'Strong grip protects your elbows and prepares you for pulling skills.',
  },

  // C — FOUNDATION
  {
    id: 'l-sit',
    tier: 'C',
    order: 4,
    name: 'L-sit',
    metric: 'sec',
    targetSets: 3,
    targetValue: 20,
    minDays: 3,
    standardLabel: '3 × 20s hold',
    cue: 'Push shoulders hard down and keep legs horizontal.',
    clipId: 'l-sit-hold-parallel-bars',
    steps: [
      'Set hands on parallettes or the floor beside your hips.',
      'Lock elbows straight and depress shoulders.',
      'Lift hips and extend both legs straight forward.',
      'Hold knees locked with toes pointed.',
    ],
    tip: 'Start with a tucked L-sit for 15–20s if straight legs drop too fast.',
  },
  {
    id: 'crow-pose',
    tier: 'C',
    order: 5,
    name: 'Crow pose',
    metric: 'sec',
    targetSets: 3,
    targetValue: 30,
    minDays: 3,
    standardLabel: '3 × 30s hold',
    cue: 'Shift weight gently into fingertips to balance.',
    renderUrl: '/calisthenics/crow-pose.webp',
    poseKey: 'crow-pose',
    steps: [
      'Squat down and place hands shoulder-width on the floor.',
      'Set knees high against the backs of your upper arms.',
      'Lean forward until toes lift naturally.',
      'Look ahead of your fingers and balance calmly.',
    ],
    tip: 'Warm up your wrists first. Grip the floor lightly with your fingertips.',
  },
  {
    id: 'wall-handstand',
    tier: 'C',
    order: 6,
    name: 'Wall handstand',
    metric: 'sec',
    targetSets: 3,
    targetValue: 45,
    minDays: 3,
    standardLabel: '3 × 45s hold',
    cue: 'Stack wrists, shoulders, hips, and heels in one line.',
    renderUrl: '/calisthenics/wall-handstand.webp',
    poseKey: 'wall-handstand',
    steps: [
      'Face away and walk feet up the wall into a chest-to-wall hold.',
      'Walk hands close enough to keep your body straight.',
      'Squeeze glutes and push tall through your shoulders.',
      'Hold with steady breathing and no lower-back arch.',
    ],
    tip: 'Short strict vertical holds build better form than long arched holds.',
  },
  {
    id: 'pike-push-up',
    tier: 'C',
    order: 7,
    name: 'Pike push-up',
    metric: 'reps',
    targetSets: 3,
    targetValue: 12,
    minDays: 3,
    standardLabel: '3 × 12 reps',
    cue: 'Lower your head forward of your hands into a tripod.',
    clipId: 'pike-push-up',
    steps: [
      'Set hips high in an inverted V position.',
      'Look back between your feet.',
      'Bend elbows forward so your head moves ahead of your palms.',
      'Press up strongly until ears pass between arms.',
    ],
    tip: 'This builds direct vertical shoulder strength for wall HSPU.',
  },

  // B — INTERMEDIATE
  {
    id: 'muscle-up',
    tier: 'B',
    order: 8,
    name: 'Muscle-up',
    metric: 'reps',
    targetSets: 3,
    targetValue: 5,
    minDays: 3,
    standardLabel: '3 × 5 reps',
    cue: 'Pull high around the bar, then roll wrists fast.',
    clipId: 'muscle-up',
    steps: [
      'Start with a firm overhand grip on the bar.',
      'Pull explosively in a tight curve toward lower chest.',
      'Drive shoulders over the bar as elbows flip up.',
      'Press smoothly to straight-arm support.',
    ],
    tip: 'Keep both arms pulling together. Avoid chicken-winging one elbow.',
  },
  {
    id: 'human-flag',
    tier: 'B',
    order: 9,
    name: 'Human flag',
    metric: 'sec',
    targetSets: 3,
    targetValue: 10,
    minDays: 3,
    standardLabel: '3 × 10s / side',
    cue: 'Bottom arm pushes hard, top arm pulls straight.',
    renderUrl: '/calisthenics/human-flag.webp',
    poseKey: 'human-flag',
    steps: [
      'Grip a vertical pole wide with straight arms.',
      'Lock top arm pulling and bottom arm pushing away.',
      'Kick hips up smoothly until body is horizontal.',
      'Hold sideways with core squeezed rigid.',
    ],
    tip: 'Start with tuck or straddle flag holds before straight legs.',
  },
  {
    id: 'handstand',
    tier: 'B',
    order: 10,
    name: 'Handstand',
    metric: 'sec',
    targetSets: 3,
    targetValue: 30,
    minDays: 3,
    standardLabel: '3 × 30s hold',
    cue: 'Balance using small finger and palm pressure.',
    renderUrl: '/calisthenics/handstand.webp',
    poseKey: 'handstand',
    steps: [
      'Kick up gently with locked elbows and hollow core.',
      'Stack hips directly over shoulders and wrists.',
      'Press fingertips down to stop falling forward.',
      'Keep legs squeezed tight and toes pointed.',
    ],
    tip: 'Daily 10-minute fresh practice beats tired marathon sets.',
  },
  {
    id: 'wall-hspu',
    tier: 'B',
    order: 11,
    name: 'Wall HSPU',
    metric: 'reps',
    targetSets: 3,
    targetValue: 8,
    minDays: 3,
    standardLabel: '3 × 8 reps',
    cue: 'Lower forehead forward, press straight up to lockout.',
    renderUrl: '/calisthenics/wall-hspu.webp',
    poseKey: 'wall-hspu',
    steps: [
      'Hold a clean chest-to-wall handstand.',
      'Keep elbows angled slightly forward.',
      'Lower slowly until head lightly taps a mat.',
      'Drive strongly back to locked vertical arms.',
    ],
    tip: 'Brace your ribs so your lower back does not arch.',
  },

  // A — ADVANCED
  {
    id: 'front-lever',
    tier: 'A',
    order: 12,
    name: 'Front lever',
    metric: 'sec',
    targetSets: 3,
    targetValue: 12,
    minDays: 3,
    standardLabel: '3 × 12s hold',
    cue: 'Hold your entire body flat and horizontal under the bar.',
    renderUrl: '/calisthenics/front-lever.webp',
    poseKey: 'front-lever',
    steps: [
      'Grip the bar with straight locked elbows.',
      'Pull shoulders hard down toward your hips.',
      'Raise your straight body parallel to the floor.',
      'Squeeze glutes and core with zero hip drop.',
    ],
    tip: 'Bridge through tuck, advanced tuck, and straddle holds.',
  },
  {
    id: 'straddle-planche',
    tier: 'A',
    order: 13,
    name: 'Straddle planche',
    metric: 'sec',
    targetSets: 3,
    targetValue: 10,
    minDays: 3,
    standardLabel: '3 × 10s hold',
    cue: 'Lock straight elbows and lean shoulders past wrists.',
    renderUrl: '/calisthenics/straddle-planche.webp',
    poseKey: 'straddle-planche',
    steps: [
      'Place hands slightly turned out on floor or parallettes.',
      'Round upper back and depress shoulders.',
      'Lean forward until straddled legs float level.',
      'Hold straight arms with zero elbow bend.',
    ],
    tip: 'Strengthen tendons slowly with lean holds and tuck planche.',
  },
  {
    id: 'one-arm-pull-up',
    tier: 'A',
    order: 14,
    name: 'One-arm pull-up',
    metric: 'reps',
    targetSets: 3,
    targetValue: 3,
    minDays: 3,
    standardLabel: '3 × 3 / side',
    cue: 'Pack the shoulder down and pull straight without spinning.',
    renderUrl: '/calisthenics/one-arm-pull-up.webp',
    poseKey: 'one-arm-pull-up',
    steps: [
      'Start from an active straight-arm hang.',
      'Drive your elbow smoothly toward your waist.',
      'Pull until chin clearly passes the bar.',
      'Lower slowly under full single-arm control.',
    ],
    tip: 'Build up with weighted pull-ups and assisted negatives first.',
  },
  {
    id: 'freestanding-hspu',
    tier: 'A',
    order: 15,
    name: 'Freestanding HSPU',
    metric: 'reps',
    targetSets: 3,
    targetValue: 5,
    minDays: 3,
    standardLabel: '3 × 5 reps',
    cue: 'Shift hips slightly back as head travels forward.',
    renderUrl: '/calisthenics/freestanding-hspu.webp',
    poseKey: 'freestanding-hspu',
    steps: [
      'Hold a calm freestanding handstand.',
      'Lower smoothly forward while controlling balance.',
      'Tap the floor gently without losing body tension.',
      'Press back up cleanly to stacked vertical balance.',
    ],
    tip: 'Master a 30s freestanding handstand and 8 strict wall HSPU first.',
  },

  // S — ELITE
  {
    id: 'full-planche',
    tier: 'S',
    order: 16,
    name: 'Full planche',
    metric: 'sec',
    targetSets: 3,
    targetValue: 8,
    minDays: 3,
    standardLabel: '3 × 8s hold',
    cue: 'Legs together, straight arms, body perfectly parallel.',
    renderUrl: '/calisthenics/full-planche.webp',
    poseKey: 'full-planche',
    steps: [
      'Warm up wrists, biceps tendons, and shoulders fully.',
      'Set palms outward and protract shoulder blades hard.',
      'Lean forward until joined legs float horizontally.',
      'Hold locked straight arms with pointed toes.',
    ],
    tip: 'Train with long rest periods and respect tendon recovery.',
  },
  {
    id: 'maltese',
    tier: 'S',
    order: 17,
    name: 'Maltese',
    metric: 'sec',
    targetSets: 3,
    targetValue: 5,
    minDays: 3,
    standardLabel: '3 × 5s hold',
    cue: 'Wide arms inline with hips, straight body hovering low.',
    renderUrl: '/calisthenics/maltese.webp',
    poseKey: 'maltese',
    steps: [
      'Use rings or wide parallettes with solid grip.',
      'Lock elbows straight and engage chest and front delts.',
      'Lean forward and open arms wider than planche width.',
      'Hold your entire body flat at hand level.',
    ],
    tip: 'Only attempt after mastering a solid full planche hold.',
  },
  {
    id: 'iron-cross',
    tier: 'S',
    order: 18,
    name: 'Iron cross',
    metric: 'sec',
    targetSets: 3,
    targetValue: 6,
    minDays: 3,
    standardLabel: '3 × 6s hold',
    cue: 'Arms completely straight out to the sides forming a T.',
    renderUrl: '/calisthenics/iron-cross.webp',
    poseKey: 'iron-cross',
    steps: [
      'Start in a rings support hold with false grip.',
      'Lower straight arms smoothly out to horizontal.',
      'Depress shoulders forcefully downward.',
      'Hold torso completely vertical with still rings.',
    ],
    tip: 'Use thick ring straps or band assistance to condition elbows safely.',
  },
  {
    id: 'one-arm-handstand',
    tier: 'S',
    order: 19,
    name: 'One-arm handstand',
    metric: 'sec',
    targetSets: 3,
    targetValue: 10,
    minDays: 3,
    standardLabel: '3 × 10s / side',
    cue: 'Stack center of mass directly over one locked wrist.',
    renderUrl: '/calisthenics/one-arm-handstand.webp',
    poseKey: 'one-arm-handstand',
    steps: [
      'Hold a rock-solid two-arm straddle handstand.',
      'Shift weight fully over one locked arm.',
      'Push tall through the shoulder and lift opposite fingers.',
      'Balance steadily using tiny wrist and hip shifts.',
    ],
    tip: 'Patience and daily calm drills matter most here.',
  },
];

export function getTierMeta(tier: CaliTier): CaliTierMeta {
  return CALI_TIERS.find((t) => t.tier === tier) ?? CALI_TIERS[0];
}

export function getNextSkill(skillId: string): CaliSkill | null {
  const cur = CALI_SKILLS.find((s) => s.id === skillId);
  if (!cur) return null;
  return CALI_SKILLS.find((s) => s.order === cur.order + 1) ?? null;
}

export function caliSkillToExerciseItem(skill: CaliSkill): ExerciseItem | null {
  if (!skill.clipId) return null;
  const groupMap: Record<CaliTier, ExerciseItem['group']> = {
    D: 'chest',
    C: 'abs',
    B: 'back',
    A: 'shoulders',
    S: 'shoulders',
  };
  return {
    id: `cali-${skill.id}`,
    clipId: skill.clipId,
    group: groupMap[skill.tier],
    area: `Tier ${skill.tier} · ${getTierMeta(skill.tier).title}`,
    name: skill.name,
    cue: skill.cue,
    tip: skill.tip,
    steps: skill.steps,
  };
}
