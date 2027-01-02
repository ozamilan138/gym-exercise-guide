import { CALI_SKILLS, getNextSkill, type CaliSkill } from '@/data/calisthenics';

export interface CaliLog {
  id: string;
  date: string; // YYYY-MM-DD
  skillId: string;
  sets: number;
  value: number; // reps OR seconds
}

export interface CaliState {
  activeSkillId: string;
  logs: CaliLog[];
  completedIds: string[];
}

export interface CaliEvaluation {
  skill: CaliSkill;
  nextSkill: CaliSkill | null;
  skillLogs: CaliLog[];
  distinctDays: number;
  qualifiedDays: number;
  bestSets: number;
  bestValue: number;
  latestLog: CaliLog | null;
  progressPct: number;
  status: 'new' | 'practice' | 'almost' | 'ready';
  headline: string;
  coachMessage: string;
}

const STORAGE_KEY = 'eightgates-cali-tracker-v1';

export function loadCaliState(): CaliState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CaliState>;
      const validActive = CALI_SKILLS.some((s) => s.id === parsed.activeSkillId)
        ? (parsed.activeSkillId as string)
        : CALI_SKILLS[0].id;
      const logs = Array.isArray(parsed.logs) ? parsed.logs : [];
      const completedIds = Array.isArray(parsed.completedIds)
        ? parsed.completedIds.filter((id): id is string => typeof id === 'string')
        : [];
      return { activeSkillId: validActive, logs, completedIds };
    }
  } catch {}
  return { activeSkillId: CALI_SKILLS[0].id, logs: [], completedIds: [] };
}

export function isSkillCompleted(skill: CaliSkill, state: CaliState): boolean {
  if (state.completedIds.includes(skill.id)) return true;
  return evaluateSkill(skill, state.logs).status === 'ready';
}

export function saveCaliState(state: CaliState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {}
}

export function formatCaliValue(value: number, metric: CaliSkill['metric']): string {
  return metric === 'sec' ? `${value}s` : `${value} reps`;
}

/**
 * Experienced calisthenics trainer logic:
 * - Stay on one skill for at least `skill.minDays` (3 days).
 * - Require hitting the full standard (`sets >= targetSets && value >= targetValue`) on at least 2 days
 *   so joints, balance, and form are locked in before moving up to the next tier.
 */
export function evaluateSkill(skill: CaliSkill, allLogs: CaliLog[]): CaliEvaluation {
  const skillLogs = allLogs
    .filter((l) => l.skillId === skill.id)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  const nextSkill = getNextSkill(skill.id);
  const byDate = new Map<string, CaliLog[]>();
  for (const log of skillLogs) {
    const arr = byDate.get(log.date) ?? [];
    arr.push(log);
    byDate.set(log.date, arr);
  }

  const distinctDays = byDate.size;
  let qualifiedDays = 0;
  let bestSets = 0;
  let bestValue = 0;

  for (const entries of byDate.values()) {
    const dayBest = entries.reduce((best, cur) =>
      cur.value > best.value || (cur.value === best.value && cur.sets > best.sets) ? cur : best
    );
    if (dayBest.value > bestValue || (dayBest.value === bestValue && dayBest.sets > bestSets)) {
      bestValue = dayBest.value;
      bestSets = dayBest.sets;
    }
    if (dayBest.sets >= skill.targetSets && dayBest.value >= skill.targetValue) {
      qualifiedDays += 1;
    }
  }

  const latestLog = skillLogs[0] ?? null;
  const unitLabel = skill.metric === 'sec' ? 's' : ' reps';
  const dayRatio = Math.min(1, distinctDays / skill.minDays);
  const valRatio = Math.min(1, bestValue / skill.targetValue);
  const progressPct = Math.round((dayRatio * 0.4 + valRatio * 0.6) * 100);

  if (distinctDays === 0) {
    return {
      skill,
      nextSkill,
      skillLogs,
      distinctDays,
      qualifiedDays,
      bestSets,
      bestValue,
      latestLog,
      progressPct: 0,
      status: 'new',
      headline: `Start ${skill.name}`,
      coachMessage: `Practice ${skill.name} for ${skill.minDays} days this week. Target: ${skill.standardLabel}.`,
    };
  }

  if (distinctDays >= skill.minDays && qualifiedDays >= 2) {
    return {
      skill,
      nextSkill,
      skillLogs,
      distinctDays,
      qualifiedDays,
      bestSets,
      bestValue,
      latestLog,
      progressPct: 100,
      status: 'ready',
      headline: nextSkill ? `Ready for ${nextSkill.name}` : 'Skill mastered',
      coachMessage: nextSkill
        ? `You mastered ${skill.standardLabel} across ${distinctDays} days. Move up to ${nextSkill.name} (${nextSkill.tier} tier).`
        : `You mastered the final S-tier skill. Keep maintaining clean reps and holds.`,
    };
  }

  if (bestSets >= skill.targetSets && bestValue >= skill.targetValue) {
    const daysLeft = Math.max(1, skill.minDays - distinctDays);
    return {
      skill,
      nextSkill,
      skillLogs,
      distinctDays,
      qualifiedDays,
      bestSets,
      bestValue,
      latestLog,
      progressPct: Math.min(95, progressPct),
      status: 'almost',
      headline: `Repeat ${daysLeft} more ${daysLeft === 1 ? 'day' : 'days'}`,
      coachMessage: `You hit the target! Repeat clean form on ${daysLeft} more ${daysLeft === 1 ? 'day' : 'days'} so your joints adapt before leveling up.`,
    };
  }

  const gap = Math.max(1, skill.targetValue - bestValue);
  const bump = skill.metric === 'sec' ? Math.min(gap, 5) : 1;
  return {
    skill,
    nextSkill,
    skillLogs,
    distinctDays,
    qualifiedDays,
    bestSets,
    bestValue,
    latestLog,
    progressPct,
    status: 'practice',
    headline: `Keep building (Day ${distinctDays}/${skill.minDays})`,
    coachMessage: `Best is ${bestSets} × ${bestValue}${unitLabel}. Target is ${skill.standardLabel}. Aim for ${bestValue + bump}${unitLabel} next session with strict form.`,
  };
}
