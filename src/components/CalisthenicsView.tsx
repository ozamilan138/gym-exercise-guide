'use client';

import { useState } from 'react';
import { ArrowRight, Check, Sparkles, Trophy } from 'lucide-react';
import {
  CALI_SKILLS,
  CALI_TIERS,
  getTierMeta,
  type CaliSkill,
  type CaliTier,
} from '@/data/calisthenics';
import { getThumbnailUrl, prefetchClip } from '@/lib/thumbnails';
import {
  evaluateSkill,
  formatCaliValue,
  isSkillCompleted,
  type CaliLog,
  type CaliState,
} from '@/lib/caliCoach';
import CalisthenicsSilhouette from '@/components/CalisthenicsSilhouette';
import CaliSkillModal from '@/components/CaliSkillModal';

interface CalisthenicsViewProps {
  caliState: CaliState;
  theme: 'dark' | 'light';
  onSetFocus: (skillId: string) => void;
  onSaveLog: (skillId: string, date: string, sets: number, value: number) => void;
  onToggleComplete: (skillId: string) => void;
  onGoToTracker: () => void;
}

export default function CalisthenicsView({
  caliState,
  theme,
  onSetFocus,
  onSaveLog,
  onToggleComplete,
  onGoToTracker,
}: CalisthenicsViewProps) {
  const [tierFilter, setTierFilter] = useState<'all' | CaliTier>('all');
  const [selectedSkill, setSelectedSkill] = useState<CaliSkill | null>(null);

  const activeSkill =
    CALI_SKILLS.find((s) => s.id === caliState.activeSkillId) ?? CALI_SKILLS[0];
  const activeEval = evaluateSkill(activeSkill, caliState.logs);
  const activeTier = getTierMeta(activeSkill.tier);

  const masteredCount = CALI_SKILLS.filter((s) => isSkillCompleted(s, caliState)).length;

  const visibleTiers =
    tierFilter === 'all'
      ? CALI_TIERS
      : CALI_TIERS.filter((t) => t.tier === tierFilter);

  const handleTileClick = (skill: CaliSkill) => {
    setSelectedSkill(skill);
  };

  return (
    <section className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-5 sm:pt-8 pb-24 md:pb-20">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 mb-5 border-b border-[var(--border)]">
        <div>
          <span className="font-mono-ui text-[10.5px] font-semibold uppercase tracking-[0.2em] text-[var(--accent-text)]">
            Personal Tier List
          </span>
          <h1 className="mt-1 font-display text-2xl sm:text-4xl font-bold tracking-tight">
            Calisthenics <span className="text-[var(--accent)]">Roadmap</span>
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)] max-w-xl">
            Pick one skill and master it over 3 days before moving up from D to S tier.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="px-3.5 py-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-right">
            <div className="font-mono-ui text-[10px] uppercase text-[var(--text-muted)]">Mastered</div>
            <div className="font-display text-lg font-bold leading-none mt-0.5 tabular-nums">
              {masteredCount} <span className="text-xs font-medium text-[var(--text-muted)]">/ {CALI_SKILLS.length}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToTracker}
            className="h-11 px-4 rounded-xl bg-[var(--accent)] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-lg shadow-[var(--accent)]/25 hover:opacity-90 transition"
          >
            <span>Open log</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Active Weekly Focus Banner */}
      <div
        className={`mb-6 rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          activeEval.status === 'ready'
            ? 'border-[var(--good)]/45 bg-[var(--good-soft)]'
            : 'border-[var(--border-strong)] bg-[var(--surface)]'
        }`}
      >
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={() => handleTileClick(activeSkill)}
            className="w-20 h-16 rounded-xl stage-surface border border-[var(--border-strong)] overflow-hidden p-1.5 shrink-0"
          >
            {activeSkill.clipId ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={getThumbnailUrl(activeSkill.clipId, 'male')}
                alt={activeSkill.name}
                className="w-full h-full object-contain"
              />
            ) : activeSkill.renderUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeSkill.renderUrl}
                alt={activeSkill.name}
                className="w-full h-full object-cover rounded-lg"
              />
            ) : activeSkill.poseKey ? (
              <CalisthenicsSilhouette pose={activeSkill.poseKey} />
            ) : null}
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className={`px-2 py-0.5 rounded-md font-display text-[11px] font-bold ${activeTier.badgeBg} ${activeTier.badgeText}`}>
                {activeTier.tier}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono-ui font-semibold text-[var(--accent-text)]">
                <Sparkles className="w-3 h-3" />
                <span>{activeEval.headline}</span>
              </span>
            </div>
            <h2 className="font-display text-lg font-bold leading-tight">{activeSkill.name}</h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
              {activeEval.coachMessage}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleTileClick(activeSkill)}
            className="h-10 px-4 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] transition"
          >
            Log today
          </button>
          {activeEval.status === 'ready' && activeEval.nextSkill && (
            <button
              type="button"
              onClick={() => onSetFocus(activeEval.nextSkill!.id)}
              className="h-10 px-4 rounded-xl bg-[var(--good)] text-neutral-950 text-xs font-bold inline-flex items-center gap-1.5"
            >
              <span>Level up</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Tier Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 mb-6">
        <button
          type="button"
          onClick={() => setTierFilter('all')}
          className={`h-8 px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition ${
            tierFilter === 'all'
              ? 'bg-[var(--text)] text-[var(--bg)]'
              : 'bg-[var(--surface)] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
          }`}
        >
          All tiers
        </button>
        {CALI_TIERS.map((t) => {
          const active = tierFilter === t.tier;
          return (
            <button
              key={t.tier}
              type="button"
              onClick={() => setTierFilter(t.tier)}
              className={`h-8 px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 border transition ${
                active
                  ? `${t.badgeBg} ${t.badgeText} border-transparent`
                  : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]'
              }`}
            >
              <span>{t.tier}</span>
              <span className="opacity-80 font-normal">{t.title}</span>
            </button>
          );
        })}
      </div>

      {/* Tier List Rows — Guide-style visible tiles directly on screen */}
      <div className="space-y-8">
        {visibleTiers.map((tier) => {
          const skills = CALI_SKILLS.filter((s) => s.tier === tier.tier);
          return (
            <div key={tier.tier} className="space-y-3">
              {/* Tier header bar matching screenshot colors */}
              <div className="flex items-center gap-3 pb-2.5 border-b border-[var(--border)]">
                <div
                  className={`w-11 h-11 rounded-xl grid place-items-center font-display text-2xl font-bold leading-none shrink-0 shadow-md ${tier.badgeBg} ${tier.badgeText}`}
                >
                  {tier.tier}
                </div>
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-bold uppercase tracking-tight leading-none">
                    {tier.title}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">{tier.subtitle}</p>
                </div>
              </div>

              {/* 4-column Guide-style Tile Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {skills.map((skill) => {
                  const ev = evaluateSkill(skill, caliState.logs);
                  const isFocus = skill.id === caliState.activeSkillId;
                  const isManualDone = caliState.completedIds.includes(skill.id);
                  const isMastered = isManualDone || ev.status === 'ready';

                  return (
                    <div
                      key={skill.id}
                      className={`group relative flex flex-col rounded-2xl border overflow-hidden transition duration-200 hover:-translate-y-1 hover:shadow-xl bg-[var(--surface)] ${
                        isMastered
                          ? 'border-[var(--good)]/70 shadow-[0_0_0_1px_rgba(15,209,122,0.22)]'
                          : isFocus
                            ? 'border-[var(--border-glow)] shadow-[0_0_0_1px_rgba(255,77,61,0.2)]'
                            : 'border-[var(--border)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleComplete(skill.id)}
                        aria-label={isMastered ? `Unmark ${skill.name} as done` : `Mark ${skill.name} as done`}
                        title={isMastered ? 'Completed (click to undo)' : 'Mark as completed'}
                        className={`absolute top-2 right-2 z-20 w-7 h-7 rounded-full grid place-items-center transition border ${
                          isMastered
                            ? 'bg-[var(--good)] text-neutral-950 border-[var(--good)] shadow-md'
                            : 'bg-black/60 backdrop-blur-md border-white/15 text-neutral-300 hover:border-[var(--good)] hover:text-[var(--good)]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                      </button>

                      <button
                        type="button"
                        onMouseEnter={() => skill.clipId && prefetchClip(skill.clipId, 'male')}
                        onClick={() => handleTileClick(skill)}
                        className="flex flex-col text-left flex-1 w-full"
                      >
                        {/* Direct visual tile (3D thumb, matching 3D render, or crisp silhouette) */}
                        <div className="relative aspect-[4/3] w-full stage-surface border-b border-[var(--border)] overflow-hidden">
                          {skill.clipId ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={getThumbnailUrl(skill.clipId, 'male')}
                              alt={skill.name}
                              width={480}
                              height={360}
                              decoding="async"
                              className="w-full h-full object-contain p-2 transition-transform duration-300 group-hover:scale-[1.05]"
                            />
                          ) : skill.renderUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={skill.renderUrl}
                              alt={skill.name}
                              width={640}
                              height={480}
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.05]"
                            />
                          ) : skill.poseKey ? (
                            <CalisthenicsSilhouette
                              pose={skill.poseKey}
                              className="w-full h-full p-2.5 transition-transform duration-300 group-hover:scale-[1.04]"
                            />
                          ) : null}

                          {/* Top corner tier badge */}
                          <span
                            className={`absolute top-2 left-2 px-1.5 py-0.5 rounded-md font-display text-[10px] font-bold ${tier.badgeBg} ${tier.badgeText}`}
                          >
                            {tier.tier}
                          </span>

                          {skill.clipId && !isMastered && (
                            <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded-md bg-black/65 backdrop-blur-md border border-white/10 font-mono-ui text-[9.5px] font-semibold text-neutral-200">
                              3D
                            </span>
                          )}
                        </div>

                        {/* Clean Guide-style tile footer */}
                        <div
                          className={`p-3 sm:p-3.5 flex flex-col gap-1 flex-1 justify-between ${
                            isMastered ? 'bg-[var(--good-soft)]' : ''
                          }`}
                        >
                          <div>
                            <h3 className="font-display text-sm sm:text-[15px] font-semibold tracking-tight leading-snug text-[var(--text)]">
                              {skill.name}
                            </h3>
                            <div className="mt-1 font-mono-ui text-[10.5px] text-[var(--text-muted)]">
                              {skill.standardLabel}
                            </div>
                          </div>

                          <div
                            className={`mt-2 pt-2 border-t flex items-center justify-between text-[10.5px] font-mono-ui ${
                              isMastered ? 'border-[var(--good)]/25' : 'border-[var(--border)]'
                            }`}
                          >
                            {isMastered ? (
                              <span className="text-[var(--good)] inline-flex items-center gap-1 font-semibold">
                                <Trophy className="w-3 h-3" />
                                {ev.status === 'ready' ? 'Mastered' : 'Done'}
                              </span>
                            ) : isFocus ? (
                              <span className="text-[var(--accent-text)] font-semibold">
                                Focus · {ev.distinctDays}/{skill.minDays}d
                              </span>
                            ) : ev.distinctDays > 0 ? (
                              <span className="text-[var(--text-secondary)]">
                                Best {formatCaliValue(ev.bestValue, skill.metric)}
                              </span>
                            ) : (
                              <span className="text-[var(--text-muted)]">Tap to log</span>
                            )}
                            <span className={isMastered ? 'text-[var(--good)] font-semibold' : 'text-[var(--text-muted)]'}>
                              {isMastered ? '100%' : `${ev.progressPct}%`}
                            </span>
                          </div>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <CaliSkillModal
        skill={selectedSkill}
        logs={caliState.logs}
        theme={theme}
        isActiveFocus={selectedSkill?.id === caliState.activeSkillId}
        isCompleted={Boolean(selectedSkill && caliState.completedIds.includes(selectedSkill.id))}
        onSetFocus={onSetFocus}
        onSaveLog={onSaveLog}
        onToggleComplete={onToggleComplete}
        onLevelUp={(nextId) => onSetFocus(nextId)}
        onClose={() => setSelectedSkill(null)}
      />
    </section>
  );
}

export type { CaliLog };
