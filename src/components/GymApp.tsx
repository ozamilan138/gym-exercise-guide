'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { motion } from 'motion/react';
import { Sun, Moon, ArrowDown, ChevronDown, User } from 'lucide-react';
import { BASE_PATH, EXERCISES, GROUPS, WARMUPS, type ExerciseItem } from '@/data/exercises';
import { ALL_TRACKABLE_EXERCISES, getTodayISO } from '@/data/defaultSplit';
import { prefetchClip } from '@/lib/thumbnails';
import ExerciseCard from '@/components/ExerciseCard';
import ExerciseModal from '@/components/ExerciseModal';
import BrandLogo from '@/components/BrandLogo';
import WorkoutTracker from '@/components/WorkoutTracker';
import AuthDialog from '@/components/AuthDialog';
import ProfileDialog from '@/components/ProfileDialog';
import MobileBottomNav from '@/components/MobileBottomNav';
import { useTracker } from '@/hooks/useTracker';
import DecryptedText from '@/components/portfolio/DecryptedText';
import Magnetic from '@/components/portfolio/Magnetic';

const HERO_SPARKLES = [
  { left: '18%', size: 3, delay: 0, dur: 3.4, drift: -18 },
  { left: '28%', size: 2.5, delay: 0.7, dur: 4.1, drift: 14 },
  { left: '37%', size: 3.5, delay: 1.4, dur: 3.8, drift: -10 },
  { left: '46%', size: 2, delay: 0.3, dur: 4.5, drift: 12 },
  { left: '52%', size: 3, delay: 1.9, dur: 3.6, drift: -14 },
  { left: '58%', size: 2.5, delay: 0.9, dur: 4.2, drift: 16 },
  { left: '66%', size: 3.5, delay: 1.2, dur: 3.5, drift: -12 },
  { left: '74%', size: 2, delay: 2.1, dur: 4.3, drift: 10 },
  { left: '82%', size: 3, delay: 0.5, dur: 3.9, drift: -16 },
  { left: '42%', size: 2.5, delay: 2.6, dur: 4.0, drift: 18 },
];

gsap.registerPlugin(ScrollTrigger);

export default function GymApp() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [view, setView] = useState<'guide' | 'tracker'>('guide');
  const [activeGroup, setActiveGroup] = useState<string>('all');
  const [hiddenWarmups, setHiddenWarmups] = useState<Record<string, boolean>>({});
  const [modalItem, setModalItem] = useState<ExerciseItem | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const tracker = useTracker();
  const heroGlowRef = useRef<HTMLDivElement | null>(null);

  const handleAccountClick = () => {
    if (tracker.userId) setProfileOpen(true);
    else tracker.openAuth(null);
  };

  const progressRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const saved = document.documentElement.getAttribute('data-theme');
    setTheme(saved === 'light' ? 'light' : 'dark');
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('gym-guide-theme', next);
    } catch {}
  };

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

  useEffect(() => {
    if (!lenisRef.current) return;
    if (modalItem) lenisRef.current.stop();
    else lenisRef.current.start();
  }, [modalItem]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      prefetchClip('dumbbell-seated-overhead-tricep-extension', 'male');
      prefetchClip('cable-bar-pushdown', 'male');
      prefetchClip('cable-rope-pushdown', 'male');
    }, 1800);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-anim', {
        y: 20,
        opacity: 0,
        duration: 0.68,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      if (heroGlowRef.current) {
        gsap.fromTo(
          heroGlowRef.current,
          { opacity: 0.28, scale: 0.92 },
          { opacity: 0.72, scale: 1.08, duration: 2.8, ease: 'sine.inOut', repeat: -1, yoyo: true }
        );
      }

      document.querySelectorAll<HTMLElement>('.hero-ember-dot').forEach((dot, idx) => {
        const cfg = HERO_SPARKLES[idx];
        if (!cfg) return;
        gsap.fromTo(
          dot,
          { y: 20, x: 0, opacity: 0, scale: 0.7 },
          {
            y: -320,
            x: cfg.drift,
            opacity: 0.92,
            scale: 1.15,
            duration: cfg.dur,
            delay: cfg.delay,
            ease: 'power1.out',
            repeat: -1,
            onRepeat: () => {
              gsap.set(dot, { y: 20, x: 0, opacity: 0 });
            },
          }
        );
      });

      if (progressRef.current) {
        gsap.to(progressRef.current, {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: { start: 0, end: 'max', scrub: true },
        });
      }
    });

    return () => ctx.revert();
  }, [view]);

  useEffect(() => {
    if (view !== 'guide') return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    const targets = document.querySelectorAll('.exercise-card');
    if (!targets.length) return;
    gsap.set(targets, { opacity: 0, y: 16 });
    const triggers = ScrollTrigger.batch(targets, {
      start: 'top 92%',
      once: true,
      interval: 0.06,
      batchMax: 6,
      onEnter: (els) => {
        gsap.to(els, {
          opacity: 1,
          y: 0,
          duration: 0.45,
          stagger: 0.045,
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
  }, [activeGroup, view]);

  const modalList = useMemo(() => {
    if (modalItem?.isWarmup) return Object.values(WARMUPS);
    if (modalItem?.id === 'reverse-ez-bar-forearm') return ALL_TRACKABLE_EXERCISES;
    return EXERCISES;
  }, [modalItem?.isWarmup, modalItem?.id]);

  const modalIndex = useMemo(() => {
    if (!modalItem) return 0;
    const idx = modalList.findIndex((e) => e.id === modalItem.id);
    return idx >= 0 ? idx : 0;
  }, [modalItem, modalList]);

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
      {/* Scroll progress */}
      <div className="fixed top-0 inset-x-0 h-[2px] z-50 pointer-events-none">
        <div ref={progressRef} className="scroll-bar-fill w-full h-full" />
      </div>

      {/* Simple static ambient glow */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div
          className="absolute -top-48 left-1/2 -translate-x-1/2 w-[720px] h-[440px] rounded-full blur-[130px]"
          style={{ background: 'var(--orb-1)' }}
        />
        <div
          className="absolute top-[30%] -right-40 w-[420px] h-[420px] rounded-full blur-[140px]"
          style={{ background: 'var(--orb-2)' }}
        />
      </div>

      <div className="relative z-10">
        {/* Minimal Sticky Header */}
        <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface-glass)] backdrop-blur-xl pt-[env(safe-area-inset-top)]">
          <div className="max-w-[1160px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2">
            <a
              href="#top"
              onClick={() => setView('guide')}
              className="flex items-center gap-2.5 text-[var(--text)] shrink-0"
            >
              <BrandLogo className="w-8 h-8 shrink-0" />
              <span className="font-display font-bold text-[17px] tracking-tight leading-none">
                Eight<span className="text-[var(--accent)]">Gates</span>
              </span>
            </a>

            <div className="flex items-center gap-2">
              <div
                className="hidden md:inline-flex p-0.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)]"
                role="tablist"
                aria-label="App view"
              >
                {(
                  [
                    { id: 'guide', label: 'Guide' },
                    { id: 'tracker', label: 'Tracker' },
                  ] as const
                ).map((tab) => {
                  const active = view === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setView(tab.id);
                        window.scrollTo({ top: 0 });
                      }}
                      className={`relative h-7 px-3 rounded-full text-xs font-semibold transition-colors ${
                        active ? 'text-[var(--bg)]' : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="activeViewTab"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-full bg-[var(--text)]"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="w-10 h-10 md:w-9 md:h-9 rounded-full grid place-items-center border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)] transition shrink-0"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={handleAccountClick}
                aria-label={tracker.userEmail ? 'Open profile' : 'Sign in'}
                title={tracker.userEmail ?? 'Sign in'}
                className={`hidden md:grid w-9 h-9 rounded-full place-items-center border transition shrink-0 ${
                  tracker.userEmail
                    ? 'border-[var(--border-glow)] bg-[var(--accent-soft)] text-[var(--accent-text)] font-display text-sm font-bold'
                    : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)]'
                }`}
              >
                {tracker.userEmail ? (
                  tracker.userEmail.trim()[0].toUpperCase()
                ) : (
                  <User className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {view === 'guide' && (
            <nav className="max-w-[1160px] mx-auto px-4 sm:px-6 pb-2.5" aria-label="Muscle group filter">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {[
                { id: 'all', label: 'All', isWarmup: false },
                { id: 'warmups', label: 'Warm-ups', isWarmup: true },
                ...GROUPS.map((g) => ({ id: g.id, label: g.name, isWarmup: false })),
              ].map((pill) => {
                const isActive = activeGroup === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setActiveGroup(pill.id)}
                    className={`relative h-8 px-3.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      pill.isWarmup
                        ? isActive
                          ? 'text-neutral-950'
                          : 'bg-[var(--support-soft)] text-[var(--support-text)]'
                        : isActive
                          ? 'text-[var(--bg)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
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
                    <span className="relative z-10">{pill.label}</span>
                  </button>
                );
              })}
            </div>
            </nav>
          )}
        </header>

        {view === 'tracker' ? (
          <WorkoutTracker
            tracker={tracker}
            onOpenExercise={(item) => setModalItem(item)}
            onOpenProfile={() => setProfileOpen(true)}
          />
        ) : (
        <>
        {/* Simplified Product-First Hero */}
        <section id="top" className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-10">
          <div className="grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-8 lg:gap-12 items-center">
            <div>
              <h1 className="hero-anim font-display text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-tight leading-[1.03] mb-4">
                <span className="block">
                  <DecryptedText text="Lift right." speed={42} />
                </span>
                <span className="block hero-gradient-text">
                  <DecryptedText text="Every rep." speed={34} />
                </span>
              </h1>

              <p className="hero-anim text-[15.5px] sm:text-lg text-[var(--text-secondary)] leading-relaxed max-w-md mb-7">
                Check exercise form in 3D and see the target muscles. Save sets, reps, and weight each day.
              </p>

              <Magnetic strength={0.3}>
                <a
                  href="#routine"
                  className="hero-anim inline-flex items-center gap-2 h-11 px-5 rounded-full bg-[var(--accent)] text-white text-sm font-semibold shadow-lg shadow-[var(--accent)]/25"
                >
                  <span>Browse exercises</span>
                  <ArrowDown className="w-4 h-4" />
                </a>
              </Magnetic>
            </div>

            <div className="hero-anim">
              <div className="relative h-[340px] sm:h-[410px] rounded-3xl border border-[var(--border-strong)] bg-[#08090c] overflow-hidden shadow-2xl">
                <div
                  ref={heroGlowRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-6 rounded-full blur-3xl z-0"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 55%, rgba(255,77,61,0.45) 0%, rgba(245,166,35,0.18) 38%, transparent 72%)',
                  }}
                />
                <div className="relative z-[1] w-full h-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`${BASE_PATH}/hero-eightgates-nodes.jpg`}
                    alt="Eight glowing red-amber energy gates down the spine"
                    fetchPriority="high"
                    className="w-full h-full object-cover object-center"
                  />
                </div>
                <div className="pointer-events-none absolute inset-0 z-[2] overflow-hidden" aria-hidden="true">
                  {HERO_SPARKLES.map((em, i) => (
                    <span
                      key={i}
                      className="hero-ember-dot absolute bottom-0 rounded-full will-change-transform"
                      style={{
                        left: em.left,
                        width: em.size,
                        height: em.size,
                        background: i % 2 === 0 ? '#ff6a4d' : '#fbbf4f',
                        boxShadow: '0 0 8px #ff4d3d',
                      }}
                    />
                  ))}
                </div>
                <div className="pointer-events-none absolute inset-0 z-[3] bg-gradient-to-t from-[#08090c]/80 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-5 right-5 z-[4] flex items-center justify-between text-xs">
                  <span className="font-mono-ui uppercase tracking-widest text-neutral-200">
                    Eight Inner Gates
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/15 font-mono-ui text-[10.5px] text-[#ff8275]">
                    25+ 3D Exercises
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Clean Exercise Sections */}
        <main id="routine" className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-4 pb-16 scroll-mt-28">
          {activeGroup === 'warmups' ? (
            <section className="mb-12">
              <h2 className="font-display text-2xl font-bold tracking-tight pb-2.5 mb-5 border-b border-[var(--border)]">
                Warm-ups
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.values(WARMUPS).map((wu) => (
                  <ExerciseCard key={wu.id} exercise={wu} onOpen={(ex) => setModalItem(ex)} />
                ))}
              </div>
            </section>
          ) : (
            visibleGroups.map((group) => {
              const items = EXERCISES.filter((e) => e.group === group.id);
              const isHidden = Boolean(hiddenWarmups[group.id]);
              return (
                <section key={group.id} className="mb-12" aria-labelledby={`sec-${group.id}`}>
                  <h2
                    id={`sec-${group.id}`}
                    className="font-display text-xl sm:text-2xl font-bold tracking-tight pb-2.5 mb-4 border-b border-[var(--border)]"
                  >
                    {group.name}
                  </h2>

                  {group.warmupIds.length > 0 && (
                    <div className="mb-4 p-2.5 sm:p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]">
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="font-mono-ui text-[10.5px] font-semibold uppercase tracking-wider text-[var(--support-text)]">
                          Warm-up
                        </span>
                        <button
                          type="button"
                          onClick={() => setHiddenWarmups((prev) => ({ ...prev, [group.id]: !prev[group.id] }))}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] text-[var(--text-secondary)] hover:text-[var(--text)]"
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
                      <ExerciseCard key={ex.id} exercise={ex} onOpen={(item) => setModalItem(item)} />
                    ))}
                  </div>
                </section>
              );
            })
          )}
        </main>
        </>
        )}

        <footer className="max-w-[1160px] mx-auto px-4 pb-24 md:pb-10 text-center text-xs text-[var(--text-muted)]">
          3D models by{' '}
          <a href="https://github.com/cihataykas/talktofit-3d-exercises" target="_blank" rel="noreferrer" className="underline hover:text-[var(--text)]">
            TalktoFit
          </a>{' '}
          and{' '}
          <a href="https://github.com/devteamdrew/gym3d" target="_blank" rel="noreferrer" className="underline hover:text-[var(--text)]">
            gym3d
          </a>{' '}
          (MIT).
        </footer>
      </div>

      <MobileBottomNav
        view={view}
        userEmail={tracker.userEmail}
        onSelectView={(next) => {
          setView(next);
          window.scrollTo({ top: 0 });
        }}
        onOpenAccount={handleAccountClick}
      />

      <ExerciseModal
        exercise={modalItem}
        index={modalIndex}
        total={modalList.length}
        theme={theme}
        unit={tracker.unit}
        defaultSets={tracker.defaultSets}
        todayLog={modalItem ? tracker.getTodayLog(modalItem.id) : null}
        lastLog={
          modalItem
            ? tracker.logs
                .filter((l) => l.exercise_key === modalItem.id && l.log_date < getTodayISO())
                .sort((a, b) => (a.log_date < b.log_date ? 1 : -1))[0] ?? null
            : null
        }
        priorLogs={
          modalItem
            ? tracker.logs
                .filter((l) => l.exercise_key === modalItem.id && l.log_date < getTodayISO())
                .sort((a, b) => (a.log_date < b.log_date ? 1 : -1))
                .slice(0, 6)
            : []
        }
        onSaveLog={
          modalItem
            ? (weight, sets, reps) =>
                tracker.saveLog({
                  exerciseKey: modalItem.id,
                  exerciseName: modalItem.name,
                  weight,
                  sets,
                  reps,
                })
            : undefined
        }
        onClose={() => setModalItem(null)}
        onPrev={() => stepModal(-1)}
        onNext={() => stepModal(1)}
      />

      <AuthDialog
        open={tracker.authOpen}
        mode={tracker.authMode}
        userEmail={tracker.userEmail}
        reason={tracker.authReason}
        onModeChange={tracker.setAuthMode}
        onClose={tracker.closeAuth}
        onSignedOut={tracker.handleSignedOut}
      />

      <ProfileDialog
        open={profileOpen}
        tracker={tracker}
        onClose={() => setProfileOpen(false)}
        onOpenTracker={() => {
          setView('tracker');
          window.scrollTo({ top: 0 });
        }}
      />
    </div>
  );
}
