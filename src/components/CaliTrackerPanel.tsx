'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, Check, Sparkles, Trash2, Trophy } from 'lucide-react';
import {
  CALI_SKILLS,
  CALI_TIERS,
  getTierMeta,
  type CaliSkill,
} from '@/data/calisthenics';
import { formatReadableDate, getTodayISO } from '@/data/defaultSplit';
import { getThumbnailUrl } from '@/lib/thumbnails';
import {
  evaluateSkill,
  formatCaliValue,
  type CaliState,
} from '@/lib/caliCoach';
import CalisthenicsSilhouette from '@/components/CalisthenicsSilhouette';
import NumberStepper from '@/components/NumberStepper';

interface CaliTrackerPanelProps {
  caliState: CaliState;
  onSetFocus: (skillId: string) => void;
  onSaveLog: (skillId: string, date: string, sets: number, value: number) => void;
  onDeleteLog: (logId: string) => void;
}

export default function CaliTrackerPanel({
  caliState,
  onSetFocus,
  onSaveLog,
  onDeleteLog,
}: CaliTrackerPanelProps) {
  const activeSkill =
    CALI_SKILLS.find((s) => s.id === caliState.activeSkillId) ?? CALI_SKILLS[0];
  const ev = evaluateSkill(activeSkill, caliState.logs);
  const tier = getTierMeta(activeSkill.tier);

  const [date, setDate] = useState<string>(() => getTodayISO());
  const [sets, setSets] = useState<string>(String(activeSkill.targetSets));
  const [value, setValue] = useState<string>(
    String(ev.latestLog?.value ?? Math.max(1, Math.round(activeSkill.targetValue * 0.6)))
  );
  const [savedFlash, setSavedFlash] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setSets(String(ev.latestLog?.sets ?? activeSkill.targetSets));
    setValue(String(ev.latestLog?.value ?? Math.max(1, Math.round(activeSkill.targetValue * 0.6))));
    setDirty(false);
  }, [activeSkill.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = () => {
    const nSets = Math.min(20, Math.max(1, Math.round(Number(sets) || activeSkill.targetSets)));
    const nVal = Math.min(600, Math.max(1, Math.round(Number(value) || 1)));
    onSaveLog(activeSkill.id, date, nSets, nVal);
    setDirty(false);
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1600);
  };

  const recentLogs = [...caliState.logs]
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))
    .slice(0, 12);

  const getSkill = (id: string): CaliSkill | undefined => CALI_SKILLS.find((s) => s.id === id);

  return (
    <div className="space-y-6">
      {/* Active Skill Focus Card + Quick Logger */}
      <div className="rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-28 h-24 rounded-2xl stage-surface border border-[var(--border-strong)] overflow-hidden shrink-0">
            {activeSkill.clipId ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={getThumbnailUrl(activeSkill.clipId, 'male')}
                alt={activeSkill.name}
                className="w-full h-full object-contain p-2"
              />
            ) : activeSkill.renderUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeSkill.renderUrl}
                alt={activeSkill.name}
                className="w-full h-full object-cover"
              />
            ) : activeSkill.poseKey ? (
              <CalisthenicsSilhouette pose={activeSkill.poseKey} className="w-full h-full p-2" />
            ) : null}
          </div>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2 py-0.5 rounded-md font-display text-xs font-bold ${tier.badgeBg} ${tier.badgeText}`}>
                Tier {tier.tier} · {tier.title}
              </span>
              <span className="font-mono-ui text-[11px] text-[var(--text-muted)]">
                Target: {activeSkill.standardLabel}
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              {activeSkill.name}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              {activeSkill.cue}
            </p>
          </div>
        </div>

        {/* 3 mini mastery stats */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="p-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]">
            <div className="text-[10px] font-mono-ui uppercase text-[var(--text-muted)]">Days practiced</div>
            <div className="mt-1 font-display text-xl font-bold leading-none tabular-nums">
              {ev.distinctDays} <span className="text-xs font-medium text-[var(--text-muted)]">/ {activeSkill.minDays}</span>
            </div>
          </div>
          <div className="p-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]">
            <div className="text-[10px] font-mono-ui uppercase text-[var(--text-muted)]">Best session</div>
            <div className="mt-1 font-display text-xl font-bold leading-none tabular-nums">
              {ev.bestValue > 0 ? formatCaliValue(ev.bestValue, activeSkill.metric) : '—'}
            </div>
          </div>
          <div className="p-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]">
            <div className="text-[10px] font-mono-ui uppercase text-[var(--text-muted)]">Mastery</div>
            <div className="mt-1 font-display text-xl font-bold leading-none tabular-nums">
              {ev.progressPct}%
            </div>
          </div>
        </div>

        {/* Coach Verdict */}
        <div
          className={`rounded-2xl border p-4 space-y-2 ${
            ev.status === 'ready'
              ? 'border-[var(--good)]/45 bg-[var(--good-soft)]'
              : 'border-[var(--border-glow)] bg-[var(--accent-soft)]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${ev.status === 'ready' ? 'text-[var(--good)]' : 'text-[var(--accent-text)]'}`}>
              {ev.status === 'ready' ? <Trophy className="w-4 h-4" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>Trainer: {ev.headline}</span>
            </span>
          </div>
          <p className="text-sm text-[var(--text)] leading-relaxed">{ev.coachMessage}</p>
          {ev.status === 'ready' && ev.nextSkill && (
            <button
              type="button"
              onClick={() => onSetFocus(ev.nextSkill!.id)}
              className="mt-1 h-10 px-4 rounded-xl bg-[var(--good)] text-neutral-950 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <span>Level up to {ev.nextSkill.name} ({ev.nextSkill.tier})</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Log form */}
        <div className="pt-2 border-t border-[var(--border)] space-y-2.5">
          {ev.latestLog && !dirty && !savedFlash && (
            <div className="text-[11px] font-mono-ui text-[var(--text-muted)] flex flex-wrap items-center gap-1.5">
              <span>
                Last: {ev.latestLog.sets} × {formatCaliValue(ev.latestLog.value, activeSkill.metric)} ({formatReadableDate(ev.latestLog.date)})
              </span>
              <span className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent-text)] text-[10px] font-medium leading-none">
                Pre-filled from last time
              </span>
            </div>
          )}
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <label className="flex flex-col gap-1 sm:w-44">
            <span className="text-[10.5px] font-mono-ui uppercase text-[var(--text-muted)] pl-1">Date</span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-11 px-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-base sm:text-sm font-medium text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
            />
          </label>
          <div className="flex items-end gap-2.5 flex-wrap flex-1">
            <NumberStepper
              label="Sets"
              value={sets}
              step={1}
              min={1}
              max={20}
              ariaLabel="Calisthenics sets"
              widthClass="w-[106px] sm:w-[98px]"
              onChange={(val) => {
                setSets(val);
                setDirty(true);
              }}
            />
            <NumberStepper
              label={activeSkill.metric === 'sec' ? 'Seconds' : 'Reps'}
              value={value}
              step={activeSkill.metric === 'sec' ? 5 : 1}
              min={1}
              max={600}
              ariaLabel="Calisthenics reps or seconds"
              widthClass="w-[118px] sm:w-[110px]"
              onChange={(val) => {
                setValue(val);
                setDirty(true);
              }}
            />
            <button
              type="button"
              onClick={handleSubmit}
              className={`h-11 sm:h-9 px-5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition shrink-0 ${
                savedFlash
                  ? 'bg-[var(--good-soft)] text-[var(--good)] border border-[var(--good)]/40'
                  : 'bg-[var(--accent)] text-white hover:opacity-90'
              }`}
            >
              {savedFlash ? <Check className="w-4 h-4" /> : 'Save'}
            </button>
          </div>
          </div>
        </div>
      </div>

      {/* Choose which single skill you are practicing this week */}
      <div className="space-y-3">
        <h3 className="font-display text-base font-bold">Switch active skill</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {CALI_TIERS.flatMap((t) =>
            CALI_SKILLS.filter((s) => s.tier === t.tier).map((skill) => {
              const sEval = evaluateSkill(skill, caliState.logs);
              const isActive = skill.id === activeSkill.id;
              const isDone = caliState.completedIds.includes(skill.id) || sEval.status === 'ready';
              return (
                <button
                  key={skill.id}
                  type="button"
                  onClick={() => onSetFocus(skill.id)}
                  className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition ${
                    isDone
                      ? 'border-[var(--good)]/60 bg-[var(--good-soft)]'
                      : isActive
                        ? 'border-[var(--border-glow)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <span className={`w-6 h-6 rounded-md grid place-items-center font-display text-xs font-bold shrink-0 ${t.badgeBg} ${t.badgeText}`}>
                    {t.tier}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold truncate text-[var(--text)]">{skill.name}</div>
                    <div className={`text-[10px] font-mono-ui ${isDone ? 'text-[var(--good)] font-semibold' : 'text-[var(--text-muted)]'}`}>
                      {sEval.status === 'ready'
                        ? 'Mastered'
                        : isDone
                          ? 'Done · 100%'
                          : `${sEval.distinctDays}/${skill.minDays}d · ${sEval.progressPct}%`}
                    </div>
                  </div>
                  {isDone && <Check className="w-4 h-4 text-[var(--good)] shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Recent Calisthenics Logs */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
        <h3 className="font-mono-ui text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
          Recent calisthenics sessions
        </h3>
        {recentLogs.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">
            No sessions saved yet. Log your first {activeSkill.name} set above.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {recentLogs.map((log) => {
              const sk = getSkill(log.skillId);
              if (!sk) return null;
              return (
                <div key={log.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-[var(--text)] truncate">{sk.name}</div>
                    <div className="font-mono-ui text-[11px] text-[var(--text-muted)]">
                      {formatReadableDate(log.date)} · {log.date}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono-ui font-semibold text-[var(--text)]">
                      {log.sets} × {formatCaliValue(log.value, sk.metric)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteLog(log.id)}
                      aria-label={`Remove ${sk.name} log`}
                      className="text-[var(--text-muted)] hover:text-[var(--bad)] transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
