/* All exercises & warm-ups mapped to real TalktoFit MIT 3D clips (data/clips/*)
 * Source routine: gym_exercise_tracker (1).md
 */

export interface MuscleShare {
  name: string;
  share: number;
}

export interface MistakeInfo {
  id: string;
  label: string;
  region: string;
}

export interface ExerciseVariant {
  label: string;
  clipId: string;
}

export interface ExerciseItem {
  id: string;
  clipId: string;
  group: 'triceps' | 'abs' | 'chest' | 'back' | 'biceps' | 'shoulders' | 'legs' | 'cardio' | 'warmup';
  area: string;
  name: string;
  cue: string;
  tip: string;
  steps: string[];
  variants?: ExerciseVariant[];
  isWarmup?: boolean;
}

export interface GroupInfo {
  id: 'triceps' | 'abs' | 'chest' | 'back' | 'biceps' | 'shoulders' | 'legs' | 'cardio';
  name: string;
  description: string;
  warmupIds: { id: string; dose: string }[];
}

export interface ClipCatalogMeta {
  muscles: MuscleShare[];
  mistakes: MistakeInfo[];
  frames: number;
  fps: number;
}

export const GROUPS: GroupInfo[] = [
  {
    id: 'triceps',
    name: 'Triceps',
    description: 'Long, lateral, and medial head isolation & pushdowns.',
    warmupIds: [
      { id: 'wu-cardio', dose: '3–5 min' },
      { id: 'wu-arm-circles', dose: '15 fwd · 15 back' },
      { id: 'wu-pushdown', dose: '1–2 × 15 reps' },
    ],
  },
  {
    id: 'abs',
    name: 'Abs',
    description: 'Lower abs, core stability, upper abs, and obliques.',
    warmupIds: [
      { id: 'wu-cardio', dose: '3–5 min' },
      { id: 'wu-cat-cow', dose: '8–10 slow reps' },
      { id: 'wu-bird-dog', dose: '8 reps / side' },
      { id: 'wu-dead-bug', dose: '8 reps / side' },
    ],
  },
  {
    id: 'chest',
    name: 'Chest',
    description: 'Upper clavicular, middle sternal, and lower costal pressing & flies.',
    warmupIds: [
      { id: 'wu-cardio', dose: '3–5 min' },
      { id: 'wu-arm-circles', dose: '15 fwd · 15 back' },
      { id: 'wu-pushups', dose: '1 × 8–12 reps' },
    ],
  },
  {
    id: 'back',
    name: 'Back',
    description: 'Upper back, lats width & vertical pull, middle row, and lower back.',
    warmupIds: [
      { id: 'wu-cardio', dose: '3–5 min' },
      { id: 'wu-arm-circles', dose: '15 fwd · 15 back' },
      { id: 'wu-scapular-pullup', dose: '1–2 × 8–10 reps' },
      { id: 'wu-straight-arm-pulldown', dose: '1 × 15 reps' },
    ],
  },
  {
    id: 'biceps',
    name: 'Biceps',
    description: 'Long head, short head peak, and brachialis thickness.',
    warmupIds: [
      { id: 'wu-cardio', dose: '3–5 min' },
      { id: 'wu-arm-circles', dose: '15 fwd · 15 back' },
      { id: 'wu-light-curls', dose: '1–2 × 15 reps' },
    ],
  },
  {
    id: 'shoulders',
    name: 'Shoulders',
    description: 'Front, side, and rear deltoid machine work.',
    warmupIds: [
      { id: 'wu-cardio', dose: '3–5 min' },
      { id: 'wu-arm-circles', dose: '15 fwd · 15 back' },
      { id: 'wu-external-rotation', dose: '1 × 12–15 reps' },
    ],
  },
  {
    id: 'legs',
    name: 'Legs',
    description: 'Quads, hamstrings, calves, and compound leg press.',
    warmupIds: [
      { id: 'wu-cardio', dose: '3–5 min' },
      { id: 'wu-leg-swings', dose: '10 reps / side' },
      { id: 'wu-bw-squat', dose: '1–2 × 10–12 reps' },
    ],
  },
  {
    id: 'cardio',
    name: 'Cardio',
    description: 'Steady-state running and conditioning.',
    warmupIds: [
      { id: 'wu-leg-swings', dose: '10 reps / side' },
    ],
  },
];

export const EXERCISES: ExerciseItem[] = [
  /* ===== TRICEPS ===== */
  {
    id: 'overhead-db-ext',
    clipId: 'dumbbell-seated-overhead-tricep-extension',
    group: 'triceps',
    area: 'Long head',
    name: 'Overhead dumbbell extension',
    cue: 'Keep elbows pointing up and close beside your ears.',
    tip: 'Avoid flaring your elbows wide or arching your lower back. Brace your core before lowering.',
    steps: [
      'Sit tall and cup your hands underneath the inner top plate of one dumbbell.',
      'Keep your upper arms fixed pointing straight up near your ears.',
      'Lower the dumbbell smoothly behind your head until you feel a deep stretch.',
      'Extend your forearms straight up and squeeze your triceps.',
    ],
  },
  {
    id: 'straight-bar-pushdown',
    clipId: 'cable-bar-pushdown',
    group: 'triceps',
    area: 'Lateral head',
    name: 'Straight-bar pushdown',
    cue: 'Pin your elbows at your ribs and press straight down.',
    tip: 'Do not lean heavily over the bar to move the weight. Only your forearms should hinge.',
    steps: [
      'Grip the straight bar overhand with palms facing down.',
      'Tuck your elbows tight against your sides.',
      'Push down smoothly until your arms straighten cleanly.',
      'Return slowly to chest height with steady tension.',
    ],
  },
  {
    id: 'rope-pushdown',
    clipId: 'cable-rope-pushdown',
    group: 'triceps',
    area: 'Medial head',
    name: 'Rope pushdown',
    cue: 'Split the rope ends outward beside your hips at the bottom.',
    tip: 'Keep your elbows anchored next to your ribs rather than drifting forward.',
    steps: [
      'Hold the rope attachment with palms facing each other.',
      'Anchor your elbows firmly beside your torso.',
      'Push down and pull the rope ends apart beside your hips.',
      'Pause briefly at lockout, then raise under control.',
    ],
  },

  /* ===== ABS ===== */
  {
    id: 'captains-chair',
    clipId: 'captains-chair-knee-raise',
    group: 'abs',
    area: 'Lower abs',
    name: "Captain's chair raises",
    cue: 'Curl your pelvis upward at the top, not just your knees.',
    tip: 'Do not swing your legs for momentum. Lower slowly to a dead stop.',
    steps: [
      'Press your lower back firmly against the vertical backrest pad.',
      'Rest your forearms solidly on the armrests and let legs hang.',
      'Lift your knees toward your chest while tucking your hips up.',
      'Lower slowly with full control before the next rep.',
    ],
  },
  {
    id: 'plank',
    clipId: 'front-plank-on-elbows',
    group: 'abs',
    area: 'Middle / core',
    name: 'Plank',
    cue: 'Hold one straight line from head to heels and breathe steadily.',
    tip: 'Avoid sagging your hips down or piking your hips high.',
    steps: [
      'Set your forearms flat on the mat directly under your shoulders.',
      'Step feet back so your body forms a straight line.',
      'Brace your abs and squeeze your glutes gently.',
      'Hold steadily while breathing calmly.',
    ],
  },
  {
    id: 'decline-crunch',
    clipId: 'decline-crunch',
    group: 'abs',
    area: 'Upper abs',
    name: 'Decline crunch',
    cue: 'Curl your ribcage toward your hips with a controlled exhale.',
    tip: 'Do not yank on your neck with your hands. Keep chin slightly tucked.',
    steps: [
      'Secure your ankles under the roller pads on the decline bench.',
      'Cross arms on your chest or touch fingertips lightly near your ears.',
      'Curl your upper torso upward by contracting your upper abs.',
      'Lower back slowly while maintaining tension.',
    ],
  },
  {
    id: 'cable-woodchoppers',
    clipId: 'cable-wood-chopper',
    group: 'abs',
    area: 'Obliques',
    name: 'Cable woodchoppers',
    cue: 'Rotate through your torso while keeping your arms long.',
    tip: 'Do not pull solely with your arms. Turn smoothly through your hips and waist.',
    steps: [
      'Stand sideways to the cable stack with feet wider than shoulder width.',
      'Grip the handle with both hands and keep arms mostly straight.',
      'Rotate diagonally across your torso with smooth core control.',
      'Pause at the end range, then return slowly.',
    ],
  },

  /* ===== CHEST ===== */
  {
    id: 'incline-bench-press',
    clipId: 'barbell-incline-bench-press',
    group: 'chest',
    area: 'Upper chest',
    name: 'Incline bench press',
    cue: 'Lower the bar smoothly to your upper chest below the collarbone.',
    tip: 'Avoid flaring your elbows completely flat out or bouncing off your chest.',
    steps: [
      'Set the bench to a moderate incline and plant both feet flat.',
      'Grip the bar slightly wider than shoulder width.',
      'Lower the bar slowly to your upper chest.',
      'Press straight upward until your arms extend.',
    ],
  },
  {
    id: 'flat-bench-press',
    clipId: 'barbell-bench-press',
    group: 'chest',
    area: 'Middle chest',
    name: 'Flat (straight) bench press',
    cue: 'Pin shoulder blades back and press in a smooth slight arc.',
    tip: 'Keep your hips firmly on the bench and feet planted throughout.',
    steps: [
      'Lie flat with your eyes directly beneath the racked barbell.',
      'Retract your shoulder blades back and down into the bench.',
      'Lower the bar under control to mid-chest.',
      'Press smoothly back up over your shoulders.',
    ],
  },
  {
    id: 'cable-fly-high-low',
    clipId: 'cable-high-to-low-fly',
    group: 'chest',
    area: 'Lower chest',
    name: 'Cable fly (high to low)',
    cue: 'Keep a soft bend in your elbows and hug downward.',
    tip: 'Do not turn this into a press. Let your chest pull hands down and together.',
    steps: [
      'Set both pulleys high and step forward into a staggered stance.',
      'Lean slightly forward with soft elbows.',
      'Sweep both hands downward and inward until they meet low.',
      'Squeeze your lower chest, then open slowly to a comfortable stretch.',
    ],
  },

  /* ===== BACK ===== */
  {
    id: 'cable-face-pull',
    clipId: 'cable-rope-face-pulls',
    group: 'back',
    area: 'Upper back',
    name: 'Cable face pull',
    cue: 'Pull the rope toward your eyes with elbows high and wide.',
    tip: 'Use controlled weight. Avoid leaning far back or shrugging shoulders up.',
    steps: [
      'Set the pulley at face height and grip the rope.',
      'Step back with straight arms to build cable tension.',
      'Pull rope ends beside your ears while rotating thumbs back.',
      'Pause briefly, then return slowly.',
    ],
  },
  {
    id: 'pull-ups',
    clipId: 'pull-ups',
    group: 'back',
    area: 'Latissimus dorsi (lats)',
    name: 'Pull-ups',
    cue: 'Drive your elbows down toward your hips to lift your chest.',
    tip: 'Avoid swinging or kicking your legs. Lower fully with control.',
    steps: [
      'Grip the overhead bar slightly wider than shoulder width.',
      'Start from a controlled hang with shoulders engaged.',
      'Pull your upper chest toward the bar driving elbows downward.',
      'Lower smoothly until arms straighten again.',
    ],
  },
  {
    id: 'wide-grip-lat-pulldown',
    clipId: 'wide-grip-lat-pulldown',
    group: 'back',
    area: 'Lats (width)',
    name: 'Wide-grip lat pulldown',
    cue: 'Lean back slightly (10–15°) and pull the bar to your upper chest.',
    tip: 'Do not pull behind your neck or swing backward. Keep hands gripping the bar smoothly throughout.',
    steps: [
      'Lock thighs beneath the pads and grip the bar about 1.5× shoulder width.',
      'Lean back 10–15° with your chest lifted up.',
      'Pull the bar down in front of your face to your upper chest by driving elbows down.',
      'Control the bar back up until your arms fully straighten with shoulders engaged.',
    ],
  },
  {
    id: 'seated-cable-row',
    clipId: 'machine-seated-cable-row',
    group: 'back',
    area: 'Middle back',
    name: 'Seated cable row',
    cue: 'Sit tall and squeeze your shoulder blades together at the back.',
    tip: 'Do not rock far forward and backward. Keep your torso steady.',
    steps: [
      'Sit upright with knees slightly bent and feet flat on plates.',
      'Grip the handle with arms extended and chest lifted.',
      'Pull the handle to your lower ribs while tucking elbows back.',
      'Pause briefly, then extend forward smoothly.',
    ],
  },
  {
    id: 'back-extensions',
    clipId: 'machine-45-degree-back-extension',
    group: 'back',
    area: 'Lower back',
    name: 'Back extensions',
    cue: 'Stop when your body forms a straight line—do not over-arch.',
    tip: 'Hinge cleanly at your hips and keep your neck neutral.',
    steps: [
      'Adjust the hip pad just below your hip crease and lock ankles.',
      'Cross your arms gently over your chest.',
      'Hinge forward smoothly with a straight back.',
      'Extend back up to a straight, neutral line.',
    ],
  },

  /* ===== BICEPS ===== */
  {
    id: 'hammer-curls',
    clipId: 'dumbbell-hammer-curl',
    group: 'biceps',
    area: 'Long head',
    name: 'Hammer curls',
    cue: 'Keep palms facing each other and elbows quietly at your ribs.',
    tip: 'Avoid swinging your torso or pushing your elbows forward.',
    steps: [
      'Stand tall holding dumbbells at your sides with thumbs forward.',
      'Pin your upper arms beside your ribs.',
      'Curl both weights upward with neutral wrists.',
      'Lower slowly to full arm length.',
    ],
  },
  {
    id: 'preacher-curl',
    clipId: 'ez-bar-preacher-curl',
    group: 'biceps',
    area: 'Short head',
    name: 'Preacher curl',
    cue: 'Keep upper arms pressed flat against the angled pad.',
    tip: 'Do not snap your elbows straight at the bottom. Maintain steady control.',
    steps: [
      'Sit with armpits resting over the top edge of the pad.',
      'Rest the backs of your upper arms flat on the pad.',
      'Curl the EZ-bar smoothly upward toward your shoulders.',
      'Lower slowly to a controlled near-straight arm.',
    ],
  },
  {
    id: 'rope-hammer-reverse-curl',
    clipId: 'cable-rope-hammer-curl',
    group: 'biceps',
    area: 'Brachialis',
    name: 'Rope hammer curls or reverse EZ-bar curl',
    cue: 'Keep wrists strong and lift smoothly with elbows locked in place.',
    tip: 'Avoid hip momentum. Control the lowering phase slowly.',
    steps: [
      'Attach a rope to the low pulley (or switch tab to Reverse EZ-bar).',
      'Stand tall with elbows tucked beside your waist.',
      'Curl up smoothly while keeping wrists straight.',
      'Lower carefully back to the stretch.',
    ],
    variants: [
      { label: 'Rope hammer curl', clipId: 'cable-rope-hammer-curl' },
      { label: 'Reverse EZ-bar', clipId: 'ez-bar-reverse-preacher-curl' },
    ],
  },

  /* ===== SHOULDERS ===== */
  {
    id: 'seated-shoulder-press',
    clipId: 'selectorized-overhead-press-machine',
    group: 'shoulders',
    area: 'Front delts (anterior deltoid)',
    name: 'Seated Shoulder Press Machine',
    cue: 'Keep your back firmly against the pad as you press overhead.',
    tip: 'Avoid harsh elbow lockout or arching your lower back off the pad.',
    steps: [
      'Adjust the seat so handles start near ear or shoulder height.',
      'Plant feet flat and press your back into the pad.',
      'Drive the handles smoothly upward overhead.',
      'Lower under control back to starting height.',
    ],
  },
  {
    id: 'lever-lateral-raise',
    clipId: 'machine-lateral-raise',
    group: 'shoulders',
    area: 'Side delts (lateral deltoid)',
    name: 'Standing Lever Lateral Raise Machine',
    cue: 'Lead the raise outward with your elbows to shoulder height.',
    tip: 'Keep shoulders relaxed down—do not shrug toward your ears.',
    steps: [
      'Stand or sit upright with arms resting against the side lever pads.',
      'Relax your traps and keep shoulders down.',
      'Raise both arms out to the sides until level with shoulders.',
      'Lower slowly with steady tension.',
    ],
  },
  {
    id: 'reverse-pec-deck',
    clipId: 'reverse-pec-deck',
    group: 'shoulders',
    area: 'Rear delts (posterior deltoid)',
    name: 'Reverse Pec Deck Machine',
    cue: 'Sweep handles wide while keeping your chest against the pad.',
    tip: 'Do not arch backward or yank the handles with momentum.',
    steps: [
      'Face the machine with your chest resting on the front pad.',
      'Grip the handles in front with slightly bent elbows.',
      'Sweep both arms wide outward until aligned with shoulders.',
      'Squeeze your rear delts, then return slowly.',
    ],
  },

  /* ===== LEGS ===== */
  {
    id: 'leg-extension',
    clipId: 'machine-leg-extension',
    group: 'legs',
    area: 'Quadriceps',
    name: 'Leg extension machine',
    cue: 'Align knees with the machine pivot and squeeze at the top.',
    tip: 'Avoid kicking upward rapidly. Pause briefly, then lower smoothly.',
    steps: [
      'Set the backrest so your knees line up with the machine pivot.',
      'Position the shin roller just above your ankles.',
      'Extend your legs smoothly straight ahead.',
      'Hold a short squeeze, then lower slowly.',
    ],
  },
  {
    id: 'lying-leg-curl',
    clipId: 'lying-leg-curl',
    group: 'legs',
    area: 'Hamstrings',
    name: 'Lying leg curl machine',
    cue: 'Keep your hips pressed flat into the bench pad as you curl.',
    tip: 'Do not lift your hips off the pad to yank the weight up.',
    steps: [
      'Lie face down with the roller pad behind your lower calves.',
      'Grip the front handles lightly and press hips down.',
      'Curl heels smoothly upward toward your glutes.',
      'Lower slowly back to a near-straight leg.',
    ],
  },
  {
    id: 'seated-calf-raise',
    clipId: 'machine-seated-calf-raise',
    group: 'legs',
    area: 'Calves',
    name: 'Seated calf raise',
    cue: 'Pause at the bottom stretch and drive high onto your toes.',
    tip: 'Avoid bouncing at the bottom. Use a slow full range of motion.',
    steps: [
      'Place the balls of your feet firmly on the footplate edge.',
      'Lower the knee pad snugly onto your lower thighs.',
      'Drop heels down below the edge for a gentle stretch.',
      'Press up high through your toes and squeeze your calves.',
    ],
  },
  {
    id: 'seated-leg-press',
    clipId: 'machine-horizontal-leg-press',
    group: 'legs',
    area: 'Compound / overall legs',
    name: 'Seated leg press machine',
    cue: 'Press through your whole foot and keep lower back on the pad.',
    tip: 'Do not snap your knees straight at lockout. Track knees over toes.',
    steps: [
      'Sit firmly against the backrest with hips planted.',
      'Place feet shoulder-width apart on the footplate.',
      'Press smoothly until legs are nearly straight.',
      'Return carefully until knees reach about 90 degrees.',
    ],
  },

  /* ===== CARDIO ===== */
  {
    id: 'treadmill-run',
    clipId: 'incline-treadmill-walk',
    group: 'cardio',
    area: 'Cardio / stamina',
    name: 'Treadmill run',
    cue: 'Keep a steady pace (e.g. 7 km/h) with relaxed shoulders and smooth breathing.',
    tip: 'Walk 2 minutes before and after to warm up and cool down. Track your session in minutes.',
    steps: [
      'Start with an easy walk for 1–2 minutes.',
      'Set your steady running speed (for example, 7 km/h).',
      'Land softly under your hips with short, steady steps.',
      'Slow down to a walk for 1–2 minutes before stopping.',
    ],
  },
];

export const WARMUPS: Record<string, ExerciseItem> = {
  'wu-cardio': {
    id: 'wu-cardio',
    clipId: 'incline-treadmill-walk',
    group: 'warmup',
    area: 'General warm-up',
    name: 'Light cardio',
    cue: 'Keep an easy conversational pace for 3–5 minutes.',
    tip: 'Do not fatigue yourself. The goal is raising heart rate and joint warmth.',
    steps: ['Walk, cycle, or row lightly for 3–5 minutes.', 'Relax your shoulders and breathe smoothly.'],
    isWarmup: true,
  },
  'wu-arm-circles': {
    id: 'wu-arm-circles',
    clipId: 'arm-circles-front-back',
    group: 'warmup',
    area: 'Shoulder mobility',
    name: 'Arm circles',
    cue: 'Smooth circles forward and backward to warm shoulders.',
    tip: 'Avoid shrugging your neck toward your ears.',
    steps: ['Raise arms out wide.', 'Make 15 slow circles forward, then 15 backward.'],
    isWarmup: true,
  },
  'wu-pushdown': {
    id: 'wu-pushdown',
    clipId: 'cable-bar-pushdown',
    group: 'warmup',
    area: 'Elbow & triceps prep',
    name: 'Light cable pushdowns',
    cue: 'Very light weight to warm elbow tendons smoothly.',
    tip: 'Stop far short of fatigue.',
    steps: ['Select a light load.', 'Complete 1–2 sets of 15 crisp reps.'],
    isWarmup: true,
  },
  'wu-cat-cow': {
    id: 'wu-cat-cow',
    clipId: 'cat-camel',
    group: 'warmup',
    area: 'Spine mobility',
    name: 'Cat-cow',
    cue: 'Alternate gently between rounding and arching your spine.',
    tip: 'Move smoothly with your breath and avoid forcing end range.',
    steps: ['Start on hands and knees.', 'Inhale to gently arch, exhale to round slowly.'],
    isWarmup: true,
  },
  'wu-bird-dog': {
    id: 'wu-bird-dog',
    clipId: 'bird-dog',
    group: 'warmup',
    area: 'Core stability',
    name: 'Bird dog',
    cue: 'Extend opposite arm and leg long while keeping hips level.',
    tip: 'Do not arch your lower back as your leg reaches behind.',
    steps: ['Start on hands and knees with core braced.', 'Reach opposite arm and leg out, hold 1s, switch.'],
    isWarmup: true,
  },
  'wu-dead-bug': {
    id: 'wu-dead-bug',
    clipId: 'dead-bug',
    group: 'warmup',
    area: 'Core bracing',
    name: 'Dead bug',
    cue: 'Keep your lower back pressed flat against the floor.',
    tip: 'Only lower your leg as far as your back stays flat.',
    steps: ['Lie on your back with arms up and knees bent 90°.', 'Lower opposite arm and leg slowly, then return.'],
    isWarmup: true,
  },
  'wu-pushups': {
    id: 'wu-pushups',
    clipId: 'push-up',
    group: 'warmup',
    area: 'Chest & shoulder prep',
    name: 'Light push-ups',
    cue: 'Controlled tempo with a rigid core line.',
    tip: 'Use an incline bench if floor push-ups feel challenging.',
    steps: ['Place hands slightly wider than shoulders.', 'Lower smoothly and press back up for 8–12 reps.'],
    isWarmup: true,
  },
  'wu-scapular-pullup': {
    id: 'wu-scapular-pullup',
    clipId: 'scapular-pull-up',
    group: 'warmup',
    area: 'Scapular activation',
    name: 'Scapular pull-ups / active hang',
    cue: 'Keep arms straight and depress shoulder blades gently.',
    tip: 'Do not bend your elbows into a full pull-up.',
    steps: ['Hang from the bar with straight arms.', 'Pull shoulder blades down away from ears, pause, relax.'],
    isWarmup: true,
  },
  'wu-straight-arm-pulldown': {
    id: 'wu-straight-arm-pulldown',
    clipId: 'straight-arm-lat-pulldown',
    group: 'warmup',
    area: 'Lat activation',
    name: 'Light straight-arm pulldowns',
    cue: 'Sweep the bar down cleanly with nearly straight arms.',
    tip: 'Use light weight to feel lats engage.',
    steps: ['Face high pulley with straight arms.', 'Sweep bar down toward thighs for 15 light reps.'],
    isWarmup: true,
  },
  'wu-light-curls': {
    id: 'wu-light-curls',
    clipId: 'dumbbell-curl',
    group: 'warmup',
    area: 'Biceps & elbow prep',
    name: 'Light curls',
    cue: 'Easy controlled curls to warm elbows and biceps.',
    tip: 'Use far lighter weight than working sets.',
    steps: ['Hold light dumbbells at sides.', 'Complete 1–2 easy sets of 15 smooth reps.'],
    isWarmup: true,
  },
  'wu-external-rotation': {
    id: 'wu-external-rotation',
    clipId: 'band-external-rotation',
    group: 'warmup',
    area: 'Rotator cuff prep',
    name: 'Light band external rotations',
    cue: 'Pin elbows against ribs as your forearm rotates out.',
    tip: 'Use a very light band with zero shoulder shrugging.',
    steps: ['Bend elbow 90° anchored at side.', 'Rotate forearm outward smoothly 12–15 reps per side.'],
    isWarmup: true,
  },
  'wu-leg-swings': {
    id: 'wu-leg-swings',
    clipId: 'leg-swings-front-to-back',
    group: 'warmup',
    area: 'Hip mobility',
    name: 'Leg swings',
    cue: 'Hold a sturdy support and swing smoothly.',
    tip: 'Stay tall without forcing the height.',
    steps: ['Hold a wall or rack.', 'Swing one leg gently forward and back 10 reps per side.'],
    isWarmup: true,
  },
  'wu-bw-squat': {
    id: 'wu-bw-squat',
    clipId: 'bodyweight-squat',
    group: 'warmup',
    area: 'Knee & hip prep',
    name: 'Bodyweight squats',
    cue: 'Keep heels flat and knees tracking over toes.',
    tip: 'Lower only to a comfortable pain-free depth.',
    steps: ['Stand shoulder-width apart.', 'Sit hips back and down smoothly for 10–12 reps.'],
    isWarmup: true,
  },
};

export const NOTES: string[] = [
  'Warm up before working sets; warm-up sets should be lighter than working sets.',
  'Use controlled form and a pain-free range of motion.',
  'Exercise-to-area labels show primary emphasis, not complete isolation. Compound moves train multiple muscles.',
  'Add sets, reps, loads, and any substitutions as your routine progresses.',
];

export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';
