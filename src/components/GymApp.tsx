'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { motion } from 'motion/react';
import { Sun, Moon, Play, Pause, ArrowDown, Box, ChevronDown } from 'lucide-react';
import type { Sex } from '@/lib/player';
import { EXERCISES, GROUPS, NOTES, WARMUPS, type ExerciseItem } from '@/data/exercises';
import { prefetchClip } from '@/lib/thumbnails';
import Hero3DStage from '@/components/Hero3DStage';
import ExerciseCard from '@/components/ExerciseCard';
import ExerciseModal from '@/components/ExerciseModal';

gsap.registerPlugin(ScrollTrigger);

export default function GymApp() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [sex, setSex] = useState<Sex>('male');
  const [activeGroup, setActiveGroup] = useState<string>('all');
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [hiddenWarmups, setHiddenWarmups] = useState<Record<string, boolean>>({});
  const [modalItem, setModalItem] = useState<ExerciseItem | null>(null);

  const progressRef = useRef<HTMLDivElement | null>(null);
  const orb1Ref = useRef<HTMLDivElement | null>(null);
  const orb2Ref = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  // Sync saved theme on mount (default dark)
  useEffect(() => {
    const saved = document.documentElement.getAttribute('data-theme');
    setTheme(saved === 'light' ? 'light' : 'dark');
  }, []);

  // Lenis smooth inertial scrolling (from my-portfolio stack), synced to GSAP ScrollTrigger!
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);

    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Pause Lenis background scroll while modal is open
  useEffect(() => {
    if (!lenisRef.current) return;
    if (modalItem) lenisRef.current.stop();
    else lenisRef.current.start();
  }, [modalItem]);

  // Quietly warm the first few popular exercises during idle time so first modal click is instant
  useEffect(() => {
    const timer = window.setTimeout(() => {
      prefetchClip('dumbbell-seated-overhead-tricep-extension', sex);
      prefetchClip('cable-bar-pushdown', sex);
      prefetchClip('cable-rope-pushdown', sex);
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [sex]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('gym-guide-theme', next);
    } catch {}
  };

  // GSAP hero entrance, scroll progress bar & ambient orb parallax
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-anim', {
        y: 22,
        opacity: 0,
        duration: 0.72,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      if (progressRef.current) {
        gsap.to(progressRef.current, {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: { start: 0, end: 'max', scrub: true },
        });
      }

      if (orb1Ref.current) {
        gsap.to(orb1Ref.current, {
          y: 120,
          ease: 'none',
          scrollTrigger: { start: 0, end: 'max', scrub: 0.8 },
        });
      }
      if (orb2Ref.current) {
        gsap.to(orb2Ref.current, {
          y: -90,
          ease: 'none',
          scrollTrigger: { start: 0, end: 'max', scrub: 0.8 },
        });
      }
    });

    return () => ctx.revert();
  }, []);

  // Re-run card scroll reveals when activeGroup changes
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    const targets = document.querySelectorAll('.exercise-card');
    if (!targets.length) return;
    gsap.set(targets, { opacity: 0, y: 18 });
    const triggers = ScrollTrigger.batch(targets, {
      start: 'top 92%',
      once: true,
      interval: 0.06,
      batchMax: 6,
      onEnter: (els) => {
        gsap.to(els, {
          opacity: 1,
          y: 0,
          duration: 0.5,
          stagger: 0.05,
          ease: 'power2.out',
          overwrite: true,
          clearProps: 'transform,opacity',
        });
      },
    });
    ScrollTrigger.refresh();
    return () => {
      triggers.forEach((t) => t.kill());
    };
  }, [activeGroup]);

  const modalList = useMemo(() => {
    if (modalItem?.isWarmup) return Object.values(WARMUPS);
    return EXERCISES;
  }, [modalItem?.isWarmup]);

  const modalIndex = useMemo(() => {
    if (!modalItem) return 0;
    const idx = modalList.findIndex((e) => e.id === modalItem.id);
    return idx >= 0 ? idx : 0;
  }, [modalItem, modalList]);

  const openByClipId = useCallback((clipId: string) => {
    const found =
      EXERCISES.find((e) => e.clipId === clipId || e.variants?.some((v) => v.clipId === clipId)) ||
      Object.values(WARMUPS).find((w) => w.clipId === clipId) ||
      EXERCISES[0];
    setModalItem(found);
  }, []);

  const stepModal = useCallback(
    (delta: number) => {
      if (!modalItem) return;
      const next = (modalIndex + delta + modalList.length) % modalList.length;
      setModalItem(modalList[next]);
    },
    [modalItem, modalIndex, modalList]
  );

  const visibleGroups = activeGroup === 'all' ? GROUPS : GROUPS.filter((g) => g.id === activeGroup);

  return (
    <div className="relative min-h-screen">
      {/* Top Scroll Progress Bar */}
      <div className="fixed top-0 inset-x-0 h-[2.5px] z-50 pointer-events-none">
        <div ref={progressRef} className="scroll-bar-fill w-full h-full" />
      </div>

      {/* Ambient Background */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div
          ref={orb1Ref}
          className="absolute -top-44 -right-28 w-[540px] h-[540px] rounded-full blur-[110px]"
          style={{ background: 'var(--orb-1)' }}
        />
        <div
          ref={orb2Ref}
          className="absolute top-[38%] -left-48 w-[460px] h-[460px] rounded-full blur-[110px]"
          style={{ background: 'var(--orb-2)' }}
        />
        <div className="ambient-grid absolute inset-0" />
      </div>

      <div className="relative z-10">
        {/* Sticky Glass Header */}
        <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface-glass)] backdrop-blur-xl">
          <div className="max-w-[1220px] mx-auto px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2">
            <a href="#top" className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-[10px] bg-[var(--surface-subtle)] border border-[var(--border-strong)] grid place-items-center shrink-0">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent)] shadow-[0_0_12px_var(--accent)]" />
              </div>
              <div className="leading-none">
                <div className="font-display font-bold text-[15px] sm:text-[17px] tracking-tight">
                  FORM <span className="text-[var(--accent)]">3D</span>
                </div>
                <div className="hidden sm:block text-[10.5px] text-[var(--text-muted)] mt-0.5">
                  Real 3D Gym Guide
                </div>
              </div>
            </a>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSex((s) => (s === 'male' ? 'female' : 'male'))}
                className="h-8 px-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] text-[11px] font-mono-ui font-medium capitalize text-[var(--text-secondary)] hover:text-[var(--text)] transition"
                title="Switch male / female 3D model"
              >
                {sex}
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="w-8 h-8 rounded-full grid place-items-center border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)] transition"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                aria-label={playing ? 'Pause animations' : 'Play animations'}
                className={`h-8 px-2 sm:px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-medium border transition ${
                  playing
                    ? 'bg-[var(--surface)] border-[var(--border-strong)] text-[var(--text)]'
                    : 'bg-[var(--accent)] border-[var(--accent)] text-white'
                }`}
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{playing ? 'Pause' : 'Play'}</span>
              </button>

              <div className="inline-flex h-8 p-0.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)]">
                {[0.5, 1, 1.5].map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpeed(sp)}
                    className={`px-2 sm:px-2.5 rounded-full font-mono-ui text-[10.5px] sm:text-[11px] font-semibold transition ${
                      speed === sp ? 'bg-[var(--text)] text-[var(--bg)]' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {sp}×
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Filter Pills with Motion sliding active indicator */}
          <nav className="max-w-[1220px] mx-auto px-3 sm:px-6 pb-2.5" aria-label="Muscle group filter">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { id: 'all', label: 'All', count: EXERCISES.length, isWarmup: false },
                { id: 'warmups', label: 'Warm-ups', count: Object.keys(WARMUPS).length, isWarmup: true },
                ...GROUPS.map((g) => ({
                  id: g.id,
                  label: g.name,
                  count: EXERCISES.filter((e) => e.group === g.id).length,
                  isWarmup: false,
                })),
              ].map((pill) => {
                const isActive = activeGroup === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setActiveGroup(pill.id)}
                    className={`relative h-8 px-3 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      pill.isWarmup
                        ? isActive
                          ? 'text-neutral-950'
                          : 'bg-[var(--support-soft)] border border-[var(--support)]/30 text-[var(--support-text)]'
                        : isActive
                          ? 'text-[var(--bg)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="activeFilterPill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className={`absolute inset-0 rounded-full ${
                          pill.isWarmup ? 'bg-[var(--support)]' : 'bg-[var(--text)]'
                        }`}
                      />
                    )}
                    <span className="relative z-10">
                      {pill.label}{' '}
                      <span className="font-mono-ui text-[10px] opacity-65 ml-1">{pill.count}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </nav>
        </header>

        {/* Interactive 3D Hero */}
        <section id="top" className="max-w-[1220px] mx-auto px-4 sm:px-6 pt-8 sm:pt-12 pb-6">
          <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-8 lg:gap-10 items-center">
            <div>
              <div className="hero-anim inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] font-mono-ui text-[10.5px] sm:text-[11px] text-[var(--text-secondary)] mb-5">
                <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
                <span>25 Exercises · 13 Warm-ups · Real 3D Models</span>
              </div>

              <h1 className="hero-anim font-display text-4xl sm:text-5xl lg:text-[58px] font-bold tracking-tight leading-[1.02] mb-4">
                Real form in 3D.<br />
                <span className="hero-gradient-text">Target every muscle.</span>
              </h1>

              <p className="hero-anim text-[15px] sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-lg mb-6">
                Rotate real skin-rigged 3D athletes around 360° on commercial gym machines. Isolate target muscles and compare proper form directly against common mistakes.
              </p>

              <div className="hero-anim flex flex-wrap items-center gap-2.5 mb-7">
                <a
                  href="#routine"
                  className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-[var(--accent)] text-white text-sm font-semibold shadow-lg shadow-[var(--accent)]/25 hover:-translate-y-0.5 transition"
                >
                  <span>Explore exercises</span>
                  <ArrowDown className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => openByClipId('wide-grip-lat-pulldown')}
                  className="inline-flex items-center gap-2 h-11 px-4 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] text-sm font-medium hover:border-[var(--border-glow)] hover:-translate-y-0.5 transition"
                >
                  <Box className="w-4 h-4" />
                  <span>Open 3D studio</span>
                </button>
              </div>

              <div className="hero-anim flex items-center gap-5 sm:gap-7">
                <div>
                  <div className="font-display text-xl font-bold leading-tight">360°</div>
                  <div className="text-[11.5px] text-[var(--text-muted)]">Orbit &amp; zoom</div>
                </div>
                <div className="w-px h-7 bg-[var(--border-strong)]" />
                <div>
                  <div className="font-display text-xl font-bold leading-tight">2</div>
                  <div className="text-[11.5px] text-[var(--text-muted)]">Body models</div>
                </div>
                <div className="w-px h-7 bg-[var(--border-strong)]" />
                <div>
                  <div className="font-display text-xl font-bold leading-tight">Live</div>
                  <div className="text-[11.5px] text-[var(--text-muted)]">Mistake toggle</div>
                </div>
              </div>
            </div>

            <div className="hero-anim">
              <Hero3DStage
                sex={sex}
                theme={theme}
                playing={playing}
                speed={speed}
                pausedByModal={Boolean(modalItem)}
                onOpenExercise={openByClipId}
              />
            </div>
          </div>
        </section>

        {/* Main Exercise Sections */}
        <main id="routine" className="max-w-[1220px] mx-auto px-4 sm:px-6 pt-4 pb-16 scroll-mt-28">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mb-8 px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text-secondary)]">
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent)]" />
              Target muscle highlight
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--support)]" />
              Warm-up prep move
            </span>
            <span className="hidden sm:inline ml-auto text-[var(--text-muted)]">
              Tap any card to rotate 360° and compare <strong className="text-[var(--accent-text)]">Good vs Wrong form</strong>
            </span>
          </div>

          {activeGroup === 'warmups' ? (
            <section className="mb-12">
              <div className="flex items-baseline gap-3 pb-2.5 mb-4 border-b border-[var(--border)]">
                <h2 className="font-display text-2xl font-bold tracking-tight">Warm-up Drills</h2>
                <span className="font-mono-ui text-xs text-[var(--text-muted)]">{Object.keys(WARMUPS).length} 3D moves</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.values(WARMUPS).map((wu) => (
                  <ExerciseCard
                    key={wu.id}
                    exercise={wu}
                    sex={sex}
                    theme={theme}
                    onOpen={(ex) => setModalItem(ex)}
                  />
                ))}
              </div>
            </section>
          ) : (
            visibleGroups.map((group) => {
              const items = EXERCISES.filter((e) => e.group === group.id);
              const isHidden = Boolean(hiddenWarmups[group.id]);
              return (
                <section key={group.id} className="mb-12" aria-labelledby={`sec-${group.id}`}>
                  <div className="flex items-baseline justify-between gap-2 pb-2.5 mb-4 border-b border-[var(--border)]">
                    <div className="flex items-baseline gap-2.5">
                      <h2 id={`sec-${group.id}`} className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                        {group.name}
                      </h2>
                      <span className="font-mono-ui text-[11px] text-[var(--text-muted)]">
                        {items.length} exercise{items.length === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>

                  {/* Visible Warm-up Strip */}
                  {group.warmupIds.length > 0 && (
                    <div className="mb-4 p-2.5 sm:p-3 rounded-xl border border-[var(--border)] border-l-[3px] border-l-[var(--support)] bg-[var(--surface-subtle)]">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="inline-flex items-center gap-1.5 font-mono-ui text-[10.5px] font-semibold uppercase tracking-wider text-[var(--support-text)] whitespace-nowrap">
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--support)]" />
                          Warm-up
                          <span className="hidden sm:inline font-sans font-normal normal-case tracking-normal text-[var(--text-muted)]">
                            · Do lightly before working sets
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => setHiddenWarmups((prev) => ({ ...prev, [group.id]: !prev[group.id] }))}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] text-[11px] text-[var(--text-secondary)] hover:text-[var(--text)]"
                        >
                          <span>{isHidden ? 'Show' : 'Hide'}</span>
                          <ChevronDown className={`w-3 h-3 transition-transform ${isHidden ? '-rotate-90' : ''}`} />
                        </button>
                      </div>

                      {!isHidden && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                          {group.warmupIds.map((ref) => {
                            const wu = WARMUPS[ref.id];
                            if (!wu) return null;
                            return (
                              <ExerciseCard
                                key={`${group.id}-${ref.id}`}
                                exercise={wu}
                                sex={sex}
                                theme={theme}
                                compact
                                dose={ref.dose}
                                onOpen={(ex) => setModalItem(ex)}
                              />
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {items.map((ex) => (
                      <ExerciseCard
                        key={ex.id}
                        exercise={ex}
                        sex={sex}
                        theme={theme}
                        onOpen={(item) => setModalItem(item)}
                      />
                    ))}
                  </div>
                </section>
              );
            })
          )}

          {/* Training Notes */}
          <section className="mt-6 p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            <h2 className="font-display text-lg font-bold mb-3">Training Notes</h2>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pl-5 list-disc text-sm text-[var(--text-secondary)]">
              {NOTES.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </section>
        </main>

        <footer className="max-w-[1220px] mx-auto px-4 pb-10 text-center text-xs text-[var(--text-muted)]">
          FORM 3D · Next.js + Three.js · 3D exercise models &amp; machines powered by{' '}
          <a
            href="https://github.com/cihataykas/talktofit-3d-exercises"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-[var(--text)]"
          >
            TalktoFit 3D Exercises (MIT)
          </a>{' '}
          &amp;{' '}
          <a
            href="https://github.com/devteamdrew/gym3d"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-[var(--text)]"
          >
            gym3d (MIT)
          </a>
          .
        </footer>
      </div>

      {/* Interactive 3D Modal */}
      <ExerciseModal
        exercise={modalItem}
        index={modalIndex}
        total={modalList.length}
        sex={sex}
        onSexChange={setSex}
        theme={theme}
        globalPlaying={playing}
        globalSpeed={speed}
        onClose={() => setModalItem(null)}
        onPrev={() => stepModal(-1)}
        onNext={() => stepModal(1)}
      />
    </div>
  );
}
