/* Exercise data sourced directly from gym_exercise_tracker (1).md */

const MUSCLE_LABELS = {
  triceps_long: 'Triceps (long head)',
  triceps_lateral: 'Triceps (lateral head)',
  triceps_medial: 'Triceps (medial head)',
  abs_lower: 'Lower abs',
  abs_middle: 'Middle abs / core',
  abs_upper: 'Upper abs',
  obliques: 'Obliques',
  chest_upper: 'Upper chest',
  chest_middle: 'Middle chest',
  chest_lower: 'Lower chest',
  back_upper: 'Upper back',
  lats: 'Lats',
  back_middle: 'Middle back',
  back_lower: 'Lower back',
  biceps_long: 'Biceps (long head)',
  biceps_short: 'Biceps (short head)',
  brachialis: 'Brachialis',
  delt_front: 'Front delts',
  delt_side: 'Side delts',
  delt_rear: 'Rear delts',
  quads: 'Quadriceps',
  hamstrings: 'Hamstrings',
  calves: 'Calves',
  glutes: 'Glutes',
  forearms: 'Forearms',
  core: 'Core'
};

const GROUPS = [
  {
    id: 'triceps',
    name: 'Triceps',
    warmupIds: [
      { id: 'wu-cardio', dose: '3–5 min' },
      { id: 'wu-arm-circles', dose: '15 fwd · 15 back' },
      { id: 'wu-pushdown', dose: '1–2 × 15 reps' },
      { id: 'wu-ramp-sets', dose: '1–2 light sets' }
    ]
  },
  {
    id: 'abs',
    name: 'Abs',
    warmupIds: [
      { id: 'wu-cardio', dose: '3–5 min' },
      { id: 'wu-cat-cow', dose: '8–10 slow reps' },
      { id: 'wu-bird-dog', dose: '8 reps / side' },
      { id: 'wu-dead-bug', dose: '8 reps / side' }
    ]
  },
  {
    id: 'chest',
    name: 'Chest',
    warmupIds: [
      { id: 'wu-cardio', dose: '3–5 min' },
      { id: 'wu-arm-circles', dose: '15 fwd · 15 back' },
      { id: 'wu-band-pull-apart', dose: '1–2 × 15 reps' },
      { id: 'wu-pushups', dose: '1 × 8–12 reps' },
      { id: 'wu-ramp-sets', dose: '1–2 light sets' }
    ]
  },
  {
    id: 'back',
    name: 'Back',
    warmupIds: [
      { id: 'wu-cardio', dose: '3–5 min' },
      { id: 'wu-arm-circles', dose: '15 fwd · 15 back' },
      { id: 'wu-scapular-pullup', dose: '1–2 × 8–10 reps' },
      { id: 'wu-straight-arm-pulldown', dose: '1 × 15 reps' }
    ]
  },
  {
    id: 'biceps',
    name: 'Biceps',
    warmupIds: [
      { id: 'wu-cardio', dose: '3–5 min' },
      { id: 'wu-arm-circles', dose: '15 fwd · 15 back' },
      { id: 'wu-wrist-circles', dose: '10–12 each way' },
      { id: 'wu-light-curls', dose: '1–2 × 15 reps' }
    ]
  },
  {
    id: 'shoulders',
    name: 'Shoulders',
    warmupIds: [
      { id: 'wu-cardio', dose: '3–5 min' },
      { id: 'wu-arm-circles', dose: '15 fwd · 15 back' },
      { id: 'wu-external-rotation', dose: '1 × 12–15 reps' },
      { id: 'wu-ramp-sets', dose: '1–2 light sets' }
    ]
  },
  {
    id: 'legs',
    name: 'Legs',
    warmupIds: [
      { id: 'wu-cardio', dose: '3–5 min' },
      { id: 'wu-leg-swings', dose: '10 reps / side' },
      { id: 'wu-bw-squat', dose: '1–2 × 10–12 reps' },
      { id: 'wu-ramp-sets', dose: '1–2 light sets' }
    ]
  }
];

const WARMUPS = {
  'wu-cardio': {
    id: 'wu-cardio',
    group: 'warmup',
    area: 'General warm-up',
    name: 'Light cardio',
    viewLabel: 'Side view',
    anatomyViews: ['front', 'back'],
    primaryMuscles: ['quads', 'calves'],
    secondaryMuscles: ['core'],
    cue: 'Keep an easy pace where you can talk comfortably.',
    tip: 'Do not push hard or tire yourself out. The goal is to raise body temperature and loosen joints.',
    steps: [
      'Choose a treadmill walk, bike, or easy rower.',
      'Move at a light, steady pace for 3–5 minutes.',
      'Breathe normally and relax your shoulders.'
    ],
    duration: 2400,
    isWarmup: true
  },
  'wu-arm-circles': {
    id: 'wu-arm-circles',
    group: 'warmup',
    area: 'Shoulder mobility',
    name: 'Arm circles',
    viewLabel: 'Front view',
    anatomyViews: ['front'],
    primaryMuscles: ['delt_side'],
    secondaryMuscles: ['delt_front', 'back_upper'],
    cue: 'Start with small circles and grow slightly wider.',
    tip: 'Keep your neck relaxed and avoid shrugging toward your ears.',
    steps: [
      'Stand tall with both arms raised out to the sides.',
      'Make 15 slow, smooth circles forward.',
      'Switch direction and make 15 circles backward.'
    ],
    duration: 2600,
    isWarmup: true
  },
  'wu-pushdown': {
    id: 'wu-pushdown',
    group: 'warmup',
    area: 'Elbow & triceps prep',
    name: 'Light cable pushdowns',
    viewLabel: 'Side view',
    anatomyViews: ['back'],
    primaryMuscles: ['triceps_lateral'],
    secondaryMuscles: ['triceps_long', 'triceps_medial'],
    cue: 'Use a very light weight and focus on smooth elbow motion.',
    tip: 'Stop well short of fatigue. Warm-up reps should feel crisp and easy.',
    steps: [
      'Set a very light load on the high cable pulley.',
      'Keep your elbows pinned gently at your sides.',
      'Press down smoothly for 15 easy reps to warm the elbows.'
    ],
    duration: 2600,
    isWarmup: true
  },
  'wu-cat-cow': {
    id: 'wu-cat-cow',
    group: 'warmup',
    area: 'Spine mobility',
    name: 'Cat-cow',
    viewLabel: 'Side view',
    anatomyViews: ['front', 'back'],
    primaryMuscles: ['abs_middle'],
    secondaryMuscles: ['back_lower', 'back_middle'],
    cue: 'Move slowly with your breath between rounding and arching.',
    tip: 'Avoid forcing the end range. Keep your neck in line with your spine.',
    steps: [
      'Start on hands and knees with wrists under shoulders.',
      'Inhale, drop your belly slightly, and lift your chest gently.',
      'Exhale, round your back upward, and tuck your tailbone lightly.'
    ],
    duration: 3200,
    isWarmup: true
  },
  'wu-bird-dog': {
    id: 'wu-bird-dog',
    group: 'warmup',
    area: 'Core stability',
    name: 'Bird dog',
    viewLabel: 'Side view',
    anatomyViews: ['front', 'back'],
    primaryMuscles: ['abs_middle'],
    secondaryMuscles: ['back_lower', 'glutes'],
    cue: 'Reach long instead of lifting high, keeping hips level.',
    tip: 'Do not twist your torso or arch your lower back when kicking behind you.',
    steps: [
      'Start on hands and knees with a flat, braced back.',
      'Extend one arm forward and the opposite leg straight back.',
      'Pause 1 second, return slowly, and switch sides.'
    ],
    duration: 3000,
    isWarmup: true
  },
  'wu-dead-bug': {
    id: 'wu-dead-bug',
    group: 'warmup',
    area: 'Core bracing',
    name: 'Dead bug',
    viewLabel: 'Side view',
    anatomyViews: ['front'],
    primaryMuscles: ['abs_lower'],
    secondaryMuscles: ['abs_middle', 'abs_upper'],
    cue: 'Press your lower back flat into the floor the entire time.',
    tip: 'Only lower your leg as far as your lower back stays flat on the mat.',
    steps: [
      'Lie on your back with arms straight up and knees bent at 90 degrees.',
      'Flatten your lower back gently against the mat.',
      'Lower one arm overhead and the opposite leg toward the floor, then return.'
    ],
    duration: 3000,
    isWarmup: true
  },
  'wu-band-pull-apart': {
    id: 'wu-band-pull-apart',
    group: 'warmup',
    area: 'Upper back activation',
    name: 'Band pull-aparts',
    viewLabel: 'Front view',
    anatomyViews: ['back'],
    primaryMuscles: ['back_upper'],
    secondaryMuscles: ['delt_rear', 'back_middle'],
    cue: 'Keep arms straight and pull the band toward your chest.',
    tip: 'Do not shrug your shoulders upward. Squeeze between your shoulder blades.',
    steps: [
      'Hold a light resistance band straight out at chest height.',
      'Pull your hands wide apart until the band touches your chest.',
      'Control the band slowly back to the start position.'
    ],
    duration: 2800,
    isWarmup: true
  },
  'wu-pushups': {
    id: 'wu-pushups',
    group: 'warmup',
    area: 'Chest & shoulder prep',
    name: 'Light push-ups',
    viewLabel: 'Side view',
    anatomyViews: ['front'],
    primaryMuscles: ['chest_middle'],
    secondaryMuscles: ['delt_front', 'triceps_long', 'core'],
    cue: 'Keep your body straight and lower smoothly.',
    tip: 'Use a bench or wall if floor push-ups feel hard during a warm-up.',
    steps: [
      'Set your hands slightly wider than shoulder width.',
      'Brace your core so your body stays in one straight line.',
      'Lower your chest under control and press smoothly back up.'
    ],
    duration: 2900,
    isWarmup: true
  },
  'wu-scapular-pullup': {
    id: 'wu-scapular-pullup',
    group: 'warmup',
    area: 'Scapular activation',
    name: 'Scapular pull-ups / active hang',
    viewLabel: 'Back view',
    anatomyViews: ['back'],
    primaryMuscles: ['lats'],
    secondaryMuscles: ['back_lower', 'back_middle', 'forearms'],
    cue: 'Keep elbows completely straight—move only your shoulder blades.',
    tip: 'Do not bend your arms into a full pull-up. Think of pulling shoulders down from ears.',
    steps: [
      'Hang from the pull-up bar with arms straight.',
      'Pull your shoulder blades down and back to lift your chest slightly.',
      'Pause 1 second, then relax gently back into the hang.'
    ],
    duration: 3000,
    isWarmup: true
  },
  'wu-straight-arm-pulldown': {
    id: 'wu-straight-arm-pulldown',
    group: 'warmup',
    area: 'Lat activation',
    name: 'Light straight-arm pulldowns',
    viewLabel: 'Side view',
    anatomyViews: ['back'],
    primaryMuscles: ['lats'],
    secondaryMuscles: ['triceps_long', 'core'],
    cue: 'Sweep the bar down in a wide arc with nearly straight arms.',
    tip: 'Use a light weight so you feel your lats tighten without straining your elbows.',
    steps: [
      'Face the high cable pulley holding the bar with straight arms.',
      'Hinge forward slightly and keep your core braced.',
      'Sweep the bar down smoothly toward your thighs, then return slowly.'
    ],
    duration: 2900,
    isWarmup: true
  },
  'wu-wrist-circles': {
    id: 'wu-wrist-circles',
    group: 'warmup',
    area: 'Wrist & elbow prep',
    name: 'Wrist & elbow circles',
    viewLabel: 'Front view',
    anatomyViews: ['front'],
    primaryMuscles: ['forearms'],
    secondaryMuscles: ['biceps_short'],
    cue: 'Rotate slowly through a pain-free range.',
    tip: 'Keep the movement gentle to prepare tendons before gripping weights.',
    steps: [
      'Hold your elbows softly near your sides with fists lightly closed.',
      'Circle both wrists 10–12 times outward.',
      'Reverse direction for 10–12 circles inward.'
    ],
    duration: 2600,
    isWarmup: true
  },
  'wu-light-curls': {
    id: 'wu-light-curls',
    group: 'warmup',
    area: 'Biceps & elbow prep',
    name: 'Light curls',
    viewLabel: 'Side view',
    anatomyViews: ['front'],
    primaryMuscles: ['biceps_short'],
    secondaryMuscles: ['biceps_long', 'forearms'],
    cue: 'Keep elbows still and move at a calm, steady tempo.',
    tip: 'Pick a weight far lighter than your working sets.',
    steps: [
      'Hold light dumbbells comfortably at your sides.',
      'Curl smoothly up toward your shoulders.',
      'Lower slowly for 15 easy reps to bring blood flow to the biceps.'
    ],
    duration: 2700,
    isWarmup: true
  },
  'wu-external-rotation': {
    id: 'wu-external-rotation',
    group: 'warmup',
    area: 'Rotator cuff prep',
    name: 'Light band external rotations',
    viewLabel: 'Front view',
    anatomyViews: ['back'],
    primaryMuscles: ['delt_rear'],
    secondaryMuscles: ['back_upper'],
    cue: 'Pin your elbows tightly to your ribs as hands rotate out.',
    tip: 'Use a very light band. Do not flare your elbows away from your waist.',
    steps: [
      'Hold a light band with elbows bent at 90 degrees against your sides.',
      'Keep your elbows anchored and rotate both forearms outward.',
      'Pause briefly, then return slowly across your front.'
    ],
    duration: 2800,
    isWarmup: true
  },
  'wu-leg-swings': {
    id: 'wu-leg-swings',
    group: 'warmup',
    area: 'Hip mobility',
    name: 'Leg swings',
    viewLabel: 'Side view',
    anatomyViews: ['front', 'back'],
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: ['quads', 'glutes'],
    cue: 'Hold a sturdy support and swing smoothly without forcing.',
    tip: 'Keep your standing leg planted firmly and torso tall.',
    steps: [
      'Place one hand on a wall, rack, or sturdy post.',
      'Swing the outside leg gently forward and backward 10 times.',
      'Switch sides and repeat smoothly.'
    ],
    duration: 2600,
    isWarmup: true
  },
  'wu-bw-squat': {
    id: 'wu-bw-squat',
    group: 'warmup',
    area: 'Knee & hip prep',
    name: 'Bodyweight squats',
    viewLabel: 'Side view',
    anatomyViews: ['front', 'back'],
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes', 'hamstrings'],
    cue: 'Keep heels flat and knees tracking over your toes.',
    tip: 'Only descend as deep as feels smooth and pain-free.',
    steps: [
      'Stand with feet roughly shoulder-width apart.',
      'Sit your hips back and down slowly under control.',
      'Drive through your whole foot back to standing.'
    ],
    duration: 3000,
    isWarmup: true
  },
  'wu-ramp-sets': {
    id: 'wu-ramp-sets',
    group: 'warmup',
    area: 'First-exercise ramp',
    name: 'Progressive warm-up sets',
    viewLabel: 'Ramp guide',
    anatomyViews: ['front', 'back'],
    primaryMuscles: [],
    secondaryMuscles: ['core'],
    cue: 'Build up weight gradually across 1–2 easy sets.',
    tip: 'Do not fatigue yourself. Stop each warm-up set feeling fresh and ready.',
    steps: [
      'Start with an empty bar or ~40–50% of your working weight for 8–10 reps.',
      'Increase to ~65–75% of your working weight for 4–6 smooth reps.',
      'Rest 60–90 seconds, then start your first working set.'
    ],
    duration: 3200,
    isWarmup: true
  }
};

const EXERCISES = [
  /* ===== TRICEPS ===== */
  {
    id: 'overhead-db-ext',
    group: 'triceps',
    area: 'Long head',
    name: 'Overhead dumbbell extension',
    viewLabel: 'Side view',
    anatomyViews: ['back'],
    primaryMuscles: ['triceps_long'],
    secondaryMuscles: ['triceps_lateral', 'triceps_medial', 'core'],
    cue: 'Keep elbows pointing up and close to your head.',
    tip: 'Do not flare your elbows wide or arch your lower back. Brace your core before you lower the weight.',
    steps: [
      'Hold one dumbbell with both hands above your head.',
      'Keep your upper arms still and close to your ears.',
      'Bend your elbows to lower the dumbbell behind your head.',
      'Extend your arms straight up and squeeze your triceps.'
    ],
    duration: 3200
  },
  {
    id: 'straight-bar-pushdown',
    group: 'triceps',
    area: 'Lateral head',
    name: 'Straight-bar pushdown',
    viewLabel: 'Side view',
    anatomyViews: ['back'],
    primaryMuscles: ['triceps_lateral'],
    secondaryMuscles: ['triceps_long', 'triceps_medial'],
    cue: 'Pin your elbows at your ribs and press straight down.',
    tip: 'Do not lean heavily over the bar to move the weight. Only your forearms should move.',
    steps: [
      'Grip the high straight bar with palms facing down.',
      'Tuck your elbows tight against your sides.',
      'Push the bar down until your arms lock cleanly.',
      'Return slowly to chest height with full control.'
    ],
    duration: 2800
  },
  {
    id: 'rope-pushdown',
    group: 'triceps',
    area: 'Medial head',
    name: 'Rope pushdown',
    viewLabel: 'Front-3/4 view',
    anatomyViews: ['back'],
    primaryMuscles: ['triceps_medial'],
    secondaryMuscles: ['triceps_lateral', 'triceps_long'],
    cue: 'Split the rope ends outward beside your hips at the bottom.',
    tip: 'Do not let your elbows drift forward on the way up. Keep your shoulders relaxed and down.',
    steps: [
      'Hold the rope attachment with palms facing each other.',
      'Keep your elbows anchored next to your ribs.',
      'Push down and pull the rope ends apart at the bottom.',
      'Hold the squeeze briefly, then raise the rope under control.'
    ],
    duration: 2900
  },

  /* ===== ABS ===== */
  {
    id: 'captains-chair',
    group: 'abs',
    area: 'Lower abs',
    name: "Captain's chair raises",
    viewLabel: 'Side view',
    anatomyViews: ['front'],
    primaryMuscles: ['abs_lower'],
    secondaryMuscles: ['abs_middle', 'obliques'],
    cue: 'Curl your pelvis upward at the top, not just your knees.',
    tip: 'Avoid swinging your legs for momentum. Lower slowly until your legs hang straight.',
    steps: [
      'Press your lower back firmly against the backrest pad.',
      'Support your weight on the armrests and let your legs hang.',
      'Lift your knees toward your chest and tuck your hips up.',
      'Lower your legs slowly without swinging your torso.'
    ],
    duration: 3200
  },
  {
    id: 'plank',
    group: 'abs',
    area: 'Middle / core',
    name: 'Plank',
    viewLabel: 'Side view',
    anatomyViews: ['front'],
    primaryMuscles: ['abs_middle'],
    secondaryMuscles: ['abs_upper', 'abs_lower', 'obliques', 'glutes'],
    cue: 'Keep one straight line from head to heels and breathe steadily.',
    tip: 'Do not let your hips sag toward the floor or pike up high. Squeeze your glutes gently.',
    steps: [
      'Place your forearms flat on the mat under your shoulders.',
      'Step your feet back so your body forms a straight line.',
      'Brace your abs as if preparing for a light tap.',
      'Hold the position steadily while breathing slowly.'
    ],
    duration: 3600,
    isHold: true
  },
  {
    id: 'decline-crunch',
    group: 'abs',
    area: 'Upper abs',
    name: 'Decline crunch',
    viewLabel: 'Side view',
    anatomyViews: ['front'],
    primaryMuscles: ['abs_upper'],
    secondaryMuscles: ['abs_middle'],
    cue: 'Roll your ribcage toward your hips with a smooth exhale.',
    tip: 'Do not pull on your neck with your hands. Stop before your lower back loses control at the bottom.',
    steps: [
      'Lock your ankles under the roller pads on the decline bench.',
      'Cross your arms or hold your fingertips lightly near your temples.',
      'Curl your upper torso up by contracting your upper abs.',
      'Lower slowly back toward the bench with steady tension.'
    ],
    duration: 3100
  },
  {
    id: 'cable-woodchoppers',
    group: 'abs',
    area: 'Obliques',
    name: 'Cable woodchoppers',
    viewLabel: 'Front view',
    anatomyViews: ['front'],
    primaryMuscles: ['obliques'],
    secondaryMuscles: ['abs_middle', 'delt_front'],
    cue: 'Rotate through your torso while keeping your arms long.',
    tip: 'Do not pull only with your arms. Pivot your back foot slightly so your hips turn smoothly.',
    steps: [
      'Set the pulley high and stand sideways to the cable stack.',
      'Hold the handle with both hands above your shoulder.',
      'Rotate diagonally down across your body to your opposite hip.',
      'Pause at the squeeze, then return slowly to the top.'
    ],
    duration: 3100
  },

  /* ===== CHEST ===== */
  {
    id: 'incline-bench-press',
    group: 'chest',
    area: 'Upper chest',
    name: 'Incline bench press',
    viewLabel: 'Side view',
    anatomyViews: ['front'],
    primaryMuscles: ['chest_upper'],
    secondaryMuscles: ['delt_front', 'triceps_long'],
    cue: 'Lower the bar under control to your upper chest below the collarbone.',
    tip: 'Do not bounce the bar off your chest or flare your elbows completely flat to the side.',
    steps: [
      'Set the bench to a moderate incline and plant your feet flat.',
      'Grip the bar slightly wider than shoulder width.',
      'Lower the bar slowly to your upper chest.',
      'Press the bar straight up until your arms extend.'
    ],
    duration: 3200
  },
  {
    id: 'flat-bench-press',
    group: 'chest',
    area: 'Middle chest',
    name: 'Flat (straight) bench press',
    viewLabel: 'Side view',
    anatomyViews: ['front'],
    primaryMuscles: ['chest_middle'],
    secondaryMuscles: ['chest_upper', 'delt_front', 'triceps_lateral'],
    cue: 'Keep shoulder blades tucked down and press in a smooth arc.',
    tip: 'Keep your hips on the bench and feet firmly on the floor throughout every rep.',
    steps: [
      'Lie flat with your eyes directly under the racked bar.',
      'Pull your shoulder blades back and down against the bench.',
      'Lower the bar smoothly to the middle of your chest.',
      'Drive the bar up and slightly back over your shoulders.'
    ],
    duration: 3200
  },
  {
    id: 'cable-fly-high-low',
    group: 'chest',
    area: 'Lower chest',
    name: 'Cable fly (high to low)',
    viewLabel: 'Front view',
    anatomyViews: ['front'],
    primaryMuscles: ['chest_lower'],
    secondaryMuscles: ['chest_middle', 'delt_front'],
    cue: 'Keep a soft bend in your elbows and hug downward.',
    tip: 'Do not turn this into a press. Let your chest pull your arms down and together.',
    steps: [
      'Set both cables high and step forward into a stable stance.',
      'Lean forward slightly with a soft bend in each elbow.',
      'Sweep both hands downward and inward until they meet low.',
      'Squeeze your lower chest, then open slowly to feel a stretch.'
    ],
    duration: 3200
  },

  /* ===== BACK ===== */
  {
    id: 'cable-face-pull',
    group: 'back',
    area: 'Upper back',
    name: 'Cable face pull',
    viewLabel: 'Side view',
    anatomyViews: ['back'],
    primaryMuscles: ['back_upper'],
    secondaryMuscles: ['delt_rear', 'back_middle'],
    cue: 'Pull the rope toward your eyes with elbows high and wide.',
    tip: 'Use a light, controlled weight. Do not lean back heavily or shrug your shoulders up.',
    steps: [
      'Set the pulley at face height and hold the rope attachment.',
      'Step back with straight arms to create tension on the cable.',
      'Pull the rope ends beside your ears while rotating thumbs back.',
      'Hold the squeeze briefly, then return slowly.'
    ],
    duration: 3000
  },
  {
    id: 'pull-ups',
    group: 'back',
    area: 'Latissimus dorsi (lats)',
    name: 'Pull-ups',
    viewLabel: 'Back view',
    anatomyViews: ['back'],
    primaryMuscles: ['lats'],
    secondaryMuscles: ['back_middle', 'biceps_long', 'forearms'],
    cue: 'Drive your elbows down toward your hips to pull up.',
    tip: 'Avoid swinging or kicking your legs. Lower fully with control between reps.',
    steps: [
      'Grip the bar slightly wider than shoulder width.',
      'Start from a controlled hang with your shoulders engaged.',
      'Pull your chest toward the bar by driving your elbows down.',
      'Lower smoothly until your arms are straight again.'
    ],
    duration: 3400
  },
  {
    id: 'wide-grip-lat-pulldown',
    group: 'back',
    area: 'Lats (width)',
    name: 'Wide-grip lat pulldown',
    viewLabel: 'Back view',
    anatomyViews: ['back'],
    primaryMuscles: ['lats'],
    secondaryMuscles: ['back_middle', 'biceps_long', 'forearms'],
    cue: 'Pull the wide bar down to your upper chest while driving elbows down.',
    tip: 'Do not lean far back or pull the bar behind your neck. Keep your chest tall.',
    steps: [
      'Lock your thighs snugly beneath the leg pad and grip the bar wide.',
      'Sit tall with a slight natural lean back and engage your lats.',
      'Pull the bar smoothly down to your upper chest by driving elbows down.',
      'Squeeze your back briefly, then extend arms back up under control.'
    ],
    duration: 3200
  },
  {
    id: 'seated-cable-row',
    group: 'back',
    area: 'Middle back',
    name: 'Seated cable row',
    viewLabel: 'Side view',
    anatomyViews: ['back'],
    primaryMuscles: ['back_middle'],
    secondaryMuscles: ['lats', 'back_upper', 'biceps_short'],
    cue: 'Sit tall and squeeze your shoulder blades together at the back.',
    tip: 'Do not rock your torso far forward and back. Move mainly through your arms and shoulder blades.',
    steps: [
      'Sit upright with knees slightly bent and feet on the plates.',
      'Hold the handle with arms extended and chest tall.',
      'Pull the handle to your lower ribs while tucking elbows back.',
      'Pause briefly, then extend forward under control.'
    ],
    duration: 3100
  },
  {
    id: 'back-extensions',
    group: 'back',
    area: 'Lower back',
    name: 'Back extensions',
    viewLabel: 'Side view',
    anatomyViews: ['back'],
    primaryMuscles: ['back_lower'],
    secondaryMuscles: ['glutes', 'hamstrings'],
    cue: 'Stop when your body forms a straight line—do not over-arch.',
    tip: 'Hinge smoothly at your hips rather than rounding sharply. Keep your neck neutral.',
    steps: [
      'Adjust the hip pad just below your hip crease.',
      'Anchor your ankles and cross your arms over your chest.',
      'Hinge forward slowly with a straight back.',
      'Lift smoothly back up to a straight, neutral line.'
    ],
    duration: 3300
  },

  /* ===== BICEPS ===== */
  {
    id: 'hammer-curls',
    group: 'biceps',
    area: 'Long head',
    name: 'Hammer curls',
    viewLabel: 'Side-3/4 view',
    anatomyViews: ['front'],
    primaryMuscles: ['biceps_long'],
    secondaryMuscles: ['brachialis', 'forearms'],
    cue: 'Keep your palms facing each other and elbows still.',
    tip: 'Do not swing your torso or push your elbows forward to lift the dumbbells.',
    steps: [
      'Stand tall holding dumbbells at your sides, thumbs pointing forward.',
      'Keep your upper arms pinned quietly beside your ribs.',
      'Curl the weights up toward your shoulders with neutral wrists.',
      'Lower slowly all the way down.'
    ],
    duration: 2900
  },
  {
    id: 'preacher-curl',
    group: 'biceps',
    area: 'Short head',
    name: 'Preacher curl',
    viewLabel: 'Side view',
    anatomyViews: ['front'],
    primaryMuscles: ['biceps_short'],
    secondaryMuscles: ['biceps_long', 'brachialis'],
    cue: 'Keep the back of your upper arms pressed flat on the pad.',
    tip: 'Do not snap your elbows straight at the bottom. Stop just before full lockout for joint safety.',
    steps: [
      'Sit snugly with your armpits resting over the top edge of the pad.',
      'Rest the backs of your upper arms flat against the angled pad.',
      'Curl the bar upward smoothly toward your shoulders.',
      'Lower slowly with steady tension to a near-straight arm.'
    ],
    duration: 3200
  },
  {
    id: 'rope-hammer-reverse-curl',
    group: 'biceps',
    area: 'Brachialis',
    name: 'Rope hammer curls or reverse EZ-bar curl',
    viewLabel: 'Side view',
    anatomyViews: ['front'],
    primaryMuscles: ['brachialis'],
    secondaryMuscles: ['biceps_long', 'forearms'],
    cue: 'Keep wrists straight and lift smoothly with your elbows fixed.',
    tip: 'Avoid swinging the weight up with your hips. Control the lowering phase carefully.',
    steps: [
      'Attach a rope to a low pulley (or grip an EZ-bar palms down).',
      'Stand tall with elbows tucked gently beside your waist.',
      'Curl up smoothly while keeping wrists strong and straight.',
      'Lower back to the starting stretch under full control.'
    ],
    variants: [
      { id: 'rope', label: 'Rope hammer curl' },
      { id: 'reverse', label: 'Reverse EZ-bar' }
    ],
    duration: 3000
  },

  /* ===== SHOULDERS ===== */
  {
    id: 'seated-shoulder-press',
    group: 'shoulders',
    area: 'Front delts (anterior deltoid)',
    name: 'Seated Shoulder Press Machine',
    viewLabel: 'Side-3/4 view',
    anatomyViews: ['front'],
    primaryMuscles: ['delt_front'],
    secondaryMuscles: ['delt_side', 'triceps_long'],
    cue: 'Keep your back firmly against the pad as you press overhead.',
    tip: 'Avoid locking out harshly or arching your lower back off the backrest.',
    steps: [
      'Adjust the seat so handles start near ear or shoulder height.',
      'Plant your feet flat and keep your back pressed to the pad.',
      'Press the handles up smoothly overhead.',
      'Lower slowly back to ear height with control.'
    ],
    duration: 3100
  },
  {
    id: 'lever-lateral-raise',
    group: 'shoulders',
    area: 'Side delts (lateral deltoid)',
    name: 'Standing Lever Lateral Raise Machine',
    viewLabel: 'Front view',
    anatomyViews: ['front', 'back'],
    primaryMuscles: ['delt_side'],
    secondaryMuscles: ['delt_front', 'back_upper'],
    cue: 'Lead the lift outward with your elbows to shoulder height.',
    tip: 'Do not shrug your shoulders toward your ears. Pause cleanly at the top without swinging.',
    steps: [
      'Stand upright with your arms resting against the side lever pads.',
      'Keep your shoulders relaxed and down away from your ears.',
      'Raise both arms out to the sides until level with your shoulders.',
      'Lower slowly until just before the weight rests.'
    ],
    duration: 3000
  },
  {
    id: 'reverse-pec-deck',
    group: 'shoulders',
    area: 'Rear delts (posterior deltoid)',
    name: 'Reverse Pec Deck Machine',
    viewLabel: 'Top-back view',
    anatomyViews: ['back'],
    primaryMuscles: ['delt_rear'],
    secondaryMuscles: ['back_upper', 'back_middle'],
    cue: 'Sweep the handles wide while keeping your chest on the pad.',
    tip: 'Do not arch backward or yank the handles. Focus on pushing your elbows out and back.',
    steps: [
      'Face the machine with your chest resting against the front pad.',
      'Grip the handles in front of you with slightly bent elbows.',
      'Sweep both arms wide outward until aligned with your shoulders.',
      'Squeeze your rear delts, then return slowly forward.'
    ],
    duration: 3100
  },

  /* ===== LEGS ===== */
  {
    id: 'leg-extension',
    group: 'legs',
    area: 'Quadriceps',
    name: 'Leg extension machine',
    viewLabel: 'Side view',
    anatomyViews: ['front'],
    primaryMuscles: ['quads'],
    secondaryMuscles: [],
    cue: 'Line up your knees with the machine pivot and squeeze at the top.',
    tip: 'Do not kick the pad upward quickly. Pause briefly with straight knees, then lower smoothly.',
    steps: [
      'Set the backrest so your knees align with the pivot point.',
      'Place the shin pad just above your ankles.',
      'Extend your legs smoothly until straight in front of you.',
      'Hold for a short squeeze, then lower under control.'
    ],
    duration: 3100
  },
  {
    id: 'lying-leg-curl',
    group: 'legs',
    area: 'Hamstrings',
    name: 'Lying leg curl machine',
    viewLabel: 'Side view',
    anatomyViews: ['back'],
    primaryMuscles: ['hamstrings'],
    secondaryMuscles: ['calves'],
    cue: 'Keep your hips pressed flat into the pad as you curl up.',
    tip: 'Do not lift your hips off the bench to help pull the pad up.',
    steps: [
      'Lie face down with the roller pad positioned behind your lower calves.',
      'Hold the front handles lightly and press your hips down.',
      'Curl your heels smoothly up toward your glutes.',
      'Lower slowly back to a controlled near-straight leg.'
    ],
    duration: 3100
  },
  {
    id: 'seated-calf-raise',
    group: 'legs',
    area: 'Calves',
    name: 'Seated calf raise',
    viewLabel: 'Side view',
    anatomyViews: ['back'],
    primaryMuscles: ['calves'],
    secondaryMuscles: [],
    cue: 'Pause at the bottom stretch and push all the way up on your toes.',
    tip: 'Avoid bouncing fast at the bottom. Use a full, slow range of motion.',
    steps: [
      'Place the balls of your feet securely on the platform edge.',
      'Rest the knee pad firmly on your lower thighs.',
      'Lower your heels below the platform for a gentle stretch.',
      'Press up high through your toes and squeeze your calves.'
    ],
    duration: 2800
  },
  {
    id: 'seated-leg-press',
    group: 'legs',
    area: 'Compound / overall legs',
    name: 'Seated leg press machine',
    viewLabel: 'Side view',
    anatomyViews: ['front', 'back'],
    primaryMuscles: ['quads'],
    secondaryMuscles: ['glutes', 'hamstrings', 'calves'],
    cue: 'Press through your whole foot and keep your lower back on the pad.',
    tip: 'Do not snap your knees straight at lockout. Keep your knees tracking smoothly over your toes.',
    steps: [
      'Sit with your back and hips firmly against the backrest.',
      'Place your feet shoulder-width apart on the footplate.',
      'Push the platform away smoothly until legs are nearly straight.',
      'Lower back carefully until knees reach about 90 degrees.'
    ],
    duration: 3400
  }
];

const NOTES = [
  'Warm up before working sets; warm-up sets should be lighter than working sets.',
  'Use controlled form and a pain-free range of motion.',
  'The exercise-to-area labels indicate emphasis, not complete isolation. Most compound exercises train multiple muscles.',
  'Add sets, reps, loads, and any substitutions as the routine is finalized.'
];
