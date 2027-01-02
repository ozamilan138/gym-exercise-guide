import type { WeightUnit, WorkoutLog } from '@/data/defaultSplit';

export type LogMode = 'weighted_reps' | 'bw_reps' | 'time';

export interface ExerciseLogConfig {
  mode: LogMode;
  needsWeight: boolean;
  needsSets: boolean;
  needsReps: boolean;
  needsTime: boolean;
  weightStep: (unit: WeightUnit) => number;
  timeStep: number; // minutes
  defaultTime: number; // minutes
  defaultReps: number;
}

const TIME_IDS = new Set([
  'plank',
  'wu-cardio',
  'cali-dead-hang',
  'cali-l-sit',
  'cali-crow-pose',
  'cali-wall-handstand',
  'cali-human-flag',
  'cali-handstand',
  'cali-front-lever',
  'cali-straddle-planche',
  'cali-full-planche',
  'cali-maltese',
  'cali-iron-cross',
  'cali-one-arm-handstand',
]);

const BW_REPS_IDS = new Set([
  'captains-chair',
  'decline-crunch',
  'pull-ups',
  'back-extensions',
  'wu-arm-circles',
  'wu-cat-cow',
  'wu-bird-dog',
  'wu-dead-bug',
  'wu-pushups',
  'wu-scapular-pullup',
  'wu-external-rotation',
  'wu-leg-swings',
  'wu-bw-squat',
]);

const TIME_NAME_RE =
  /\b(plank|dead hang|hang hold|l-sit|wall sit|cardio|treadmill|jog|run|walk|cycle|cycling|bike|rowing|hold|stretch|opener|crow pose|handstand|human flag|front lever|planche|maltese|iron cross)\b/i;

const BW_NAME_RE =
  /\b(push-?up|pull-?up|chin-?up|muscle-?up|dip|crunch|sit-?up|knee raise|leg raise|captain'?s chair|back extension|burpee|bodyweight|bw squat|air squat|lunge|bird dog|dead bug|cat-?cow|arm circle|leg swing|toes-to-bar|dragon flag|hspu)\b/i;

const COMPOUND_RE =
  /\b(bench|press|row|pulldown|squat|deadlift|leg press|fly|woodchopper|reverse pec|face pull)\b/i;

export function getExerciseLogConfig(exerciseKey: string, exerciseName = ''): ExerciseLogConfig {
  const isCompound = COMPOUND_RE.test(exerciseName) || COMPOUND_RE.test(exerciseKey);

  // Explicit time-only overrides
  if (TIME_IDS.has(exerciseKey)) {
    return {
      mode: 'time',
      needsWeight: false,
      needsSets: true,
      needsReps: false,
      needsTime: true,
      weightStep: () => 0,
      timeStep: 0.5,
      defaultTime: exerciseKey === 'wu-cardio' ? 5 : 1,
      defaultReps: 1,
    };
  }

  // Explicit bodyweight-reps overrides
  if (BW_REPS_IDS.has(exerciseKey)) {
    return {
      mode: 'bw_reps',
      needsWeight: false,
      needsSets: true,
      needsReps: true,
      needsTime: false,
      weightStep: () => 0,
      timeStep: 0.5,
      defaultTime: 1,
      defaultReps: 10,
    };
  }

  // Check heuristic for custom exercises
  if (
    exerciseName &&
    TIME_NAME_RE.test(exerciseName) &&
    !/\b(push-?up|hspu|crunch|raise|extension|curl|press|row)\b/i.test(exerciseName)
  ) {
    return {
      mode: 'time',
      needsWeight: false,
      needsSets: true,
      needsReps: false,
      needsTime: true,
      weightStep: () => 0,
      timeStep: 0.5,
      defaultTime: 1,
      defaultReps: 1,
    };
  }

  if (
    exerciseName &&
    BW_NAME_RE.test(exerciseName) &&
    !/\b(cable|machine|barbell|dumbbell|ez-bar|weighted|pulldown|pushdown|press|row)\b/i.test(exerciseName)
  ) {
    return {
      mode: 'bw_reps',
      needsWeight: false,
      needsSets: true,
      needsReps: true,
      needsTime: false,
      weightStep: () => 0,
      timeStep: 0.5,
      defaultTime: 1,
      defaultReps: 10,
    };
  }

  return {
    mode: 'weighted_reps',
    needsWeight: true,
    needsSets: true,
    needsReps: true,
    needsTime: false,
    weightStep: (unit: WeightUnit) => (unit === 'lb' ? 2.5 : isCompound ? 2.5 : 1),
    timeStep: 0.5,
    defaultTime: 1,
    defaultReps: 10,
  };
}

export function formatMinutes(mins: number): string {
  const clean = Math.round(mins * 100) / 100;
  return `${Number.isInteger(clean) ? clean : clean.toFixed(1).replace(/\.0$/, '')} min`;
}

/** Formats a WorkoutLog consistently according to whether it tracks weight+reps, bw reps, or minutes */
export function formatWorkoutLog(log: WorkoutLog): string {
  const cfg = getExerciseLogConfig(log.exercise_key, log.exercise_name);
  if (cfg.mode === 'time') {
    return `${log.sets}×${formatMinutes(log.weight)}`;
  }
  if (cfg.mode === 'bw_reps') {
    return `${log.sets}×${log.reps} reps`;
  }
  return `${log.weight} ${log.unit} · ${log.sets}×${log.reps}`;
}
