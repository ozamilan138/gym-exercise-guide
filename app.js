/* FORM 3D — Pure 3D controller: Dark/Light theme, GSAP ScrollTrigger choreography,
 * Interactive 3D Hero Stage, Shared Single-Context 3D Cards, and 3D 360° Modal.
 */

(() => {
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  if (hasGSAP) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }

  const state = {
    activeGroup: 'all',
    playing: !prefersReducedMotion,
    speed: 1,
    modalExerciseId: null,
    modalVariant: 'rope',
    modalOpen: false,
    heroExerciseId: 'wide-grip-lat-pulldown',
    heroSpin: true
  };

  const cardEntries = [];
  let modalEntry = null;
  let lastTimestamp = 0;
  let cardRenderTimer = 0;

  let heroStage = null;
  let heroElapsed = 800;
  let modalStage = null;
  let modalSpin = false;

  // DOM refs
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const filterBar = document.getElementById('filterBar');
  const sectionsContainer = document.getElementById('sectionsContainer');
  const notesList = document.getElementById('notesList');
  const globalPlayBtn = document.getElementById('globalPlayBtn');
  const speedBtns = document.querySelectorAll('.speed-btn');

  // Hero DOM refs
  const hero3DWrap = document.getElementById('hero3DWrap');
  const heroStageName = document.getElementById('heroStageName');
  const heroSpinBtn = document.getElementById('heroSpinBtn');
  const heroDragHint = document.getElementById('heroDragHint');
  const heroOpen3DBtn = document.getElementById('heroOpen3DBtn');
  const previewPills = document.querySelectorAll('.preview-pill');

  // Modal DOM refs
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalCloseBtn = document.getElementById('modalCloseBtn');
  const modalPrevBtn = document.getElementById('modalPrevBtn');
  const modalNextBtn = document.getElementById('modalNextBtn');
  const modalGroupTag = document.getElementById('modalGroupTag');
  const modalCounter = document.getElementById('modalCounter');
  const modalTitle = document.getElementById('modalTitle');
  const modalTargetArea = document.getElementById('modalTargetArea');
  const modalViewBadge = document.getElementById('modalViewBadge');
  const modalVariantSwitch = document.getElementById('modalVariantSwitch');
  const modal3DWrap = document.getElementById('modal3DWrap');
  const modalAnimWrap = document.getElementById('modalAnimWrap');
  const modalCamBar = document.getElementById('modalCamBar');
  const modalDragHint = document.getElementById('modalDragHint');
  const modalSpinBtn = document.getElementById('modalSpinBtn');
  const modalAnatomyWrap = document.getElementById('modalAnatomyWrap');
  const modalMuscleChips = document.getElementById('modalMuscleChips');
  const modalPhaseLabel = document.getElementById('modalPhaseLabel');
  const modalActivationFill = document.getElementById('modalActivationFill');
  const modalActivationPct = document.getElementById('modalActivationPct');
  const modalPlayBtn = document.getElementById('modalPlayBtn');
  const modalSlowBtn = document.getElementById('modalSlowBtn');
  const modalSteps = document.getElementById('modalSteps');
  const modalTip = document.getElementById('modalTip');
  const modalCue = document.getElementById('modalCue');

  function getGroupById(id) {
    return GROUPS.find((g) => g.id === id);
  }

  function findItemById(id) {
    return EXERCISES.find((e) => e.id === id) || (typeof WARMUPS !== 'undefined' ? WARMUPS[id] : null);
  }

  function getActiveList() {
    if (state.modalExerciseId && WARMUPS[state.modalExerciseId]) {
      return Object.values(WARMUPS);
    }
    return EXERCISES;
  }

  /* ===== Theme Toggle (Default: Dark) ===== */
  function syncThemeUI() {
    const theme = document.documentElement.getAttribute('data-theme') || 'dark';
    themeToggleBtn.setAttribute('aria-label', theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode');

    if (window.GymViewer3D) {
      window.GymViewer3D.applyCardTheme();
    }
    cardEntries.forEach((entry) => {
      renderEntry(entry);
      if (entry.miniAnatomy) AnatomyMaps.applyTheme(entry.miniAnatomy);
    });
    if (modalEntry) {
      modalEntry.anatomySVGs.forEach((s) => AnatomyMaps.applyTheme(s));
      if (modalStage) modalStage.applyTheme();
      renderModalEntry();
    }
    if (heroStage) heroStage.applyTheme();
  }

  themeToggleBtn.addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('gym-guide-theme', next); } catch (e) {}
    syncThemeUI();
  });

  /* ===== 3D Hero Stage ===== */
  function initHero3D() {
    if (heroStage || !window.GymViewer3D) return;
    const stage = window.GymViewer3D.createStage(hero3DWrap, {
      autoSpin: state.heroSpin,
      onInteract: () => heroDragHint.classList.add('hidden-hint')
    });
    if (stage) {
      heroStage = stage;
      const ex = findItemById(state.heroExerciseId);
      if (ex) {
        stage.setCameraPreset(window.GymViewer3D.getBestCamera(ex.id), true);
        stage.renderFrame(ex, 0.38, null);
      }
    }
  }

  previewPills.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-preview');
      const ex = findItemById(id);
      if (!ex) return;
      state.heroExerciseId = id;
      heroStageName.textContent = ex.name;
      previewPills.forEach((b) => b.classList.toggle('active', b === btn));
      if (heroStage) {
        heroStage.setCameraPreset(window.GymViewer3D.getBestCamera(id));
        heroStage.renderFrame(ex, 0.38, null);
      }
    });
  });

  heroSpinBtn.addEventListener('click', () => {
    state.heroSpin = !state.heroSpin;
    heroSpinBtn.classList.toggle('active', state.heroSpin);
    heroSpinBtn.setAttribute('aria-pressed', String(state.heroSpin));
    if (heroStage) heroStage.setAutoSpin(state.heroSpin);
  });

  heroOpen3DBtn.addEventListener('click', () => openModal(state.heroExerciseId));

  /* ===== GSAP ScrollTrigger Choreography ===== */
  let cardTriggers = [];

  function initGSAPStatic() {
    if (!hasGSAP || prefersReducedMotion) return;

    window.gsap.from('.hero-anim', {
      y: 22,
      opacity: 0,
      duration: 0.72,
      stagger: 0.08,
      ease: 'power3.out',
      clearProps: 'transform,opacity'
    });

    window.gsap.to('#scrollProgressBar', {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: { start: 0, end: 'max', scrub: true }
    });

    window.gsap.to('.orb-1', {
      y: 120,
      ease: 'none',
      scrollTrigger: { start: 0, end: 'max', scrub: 0.8 }
    });
    window.gsap.to('.orb-2', {
      y: -90,
      ease: 'none',
      scrollTrigger: { start: 0, end: 'max', scrub: 0.8 }
    });
  }

  function setupCardScrollReveals() {
    cardTriggers.forEach((t) => t.kill());
    cardTriggers = [];
    if (!hasGSAP || prefersReducedMotion) return;

    const cards = document.querySelectorAll('.exercise-card, .warmup-box');
    if (!cards.length) return;

    window.gsap.set(cards, { opacity: 0, y: 20 });
    cardTriggers = window.ScrollTrigger.batch(cards, {
      start: 'top 92%',
      once: true,
      interval: 0.08,
      batchMax: 6,
      onEnter: (els) => {
        window.gsap.to(els, {
          opacity: 1,
          y: 0,
          duration: 0.55,
          stagger: 0.06,
          ease: 'power2.out',
          overwrite: true,
          clearProps: 'transform,opacity'
        });
      }
    });
    window.ScrollTrigger.refresh();
  }

  /* ===== Filter Bar & Pure 3D Card Rendering ===== */
  function renderFilterBar() {
    filterBar.innerHTML = '';

    const allPill = document.createElement('button');
    allPill.type = 'button';
    allPill.className = `filter-pill${state.activeGroup === 'all' ? ' active' : ''}`;
    allPill.innerHTML = `All <span class="filter-count">${EXERCISES.length}</span>`;
    allPill.addEventListener('click', () => setActiveGroup('all'));
    filterBar.appendChild(allPill);

    const warmupPill = document.createElement('button');
    warmupPill.type = 'button';
    warmupPill.className = `filter-pill warmup-pill${state.activeGroup === 'warmups' ? ' active' : ''}`;
    warmupPill.innerHTML = `Warm-ups <span class="filter-count">${Object.keys(WARMUPS).length}</span>`;
    warmupPill.addEventListener('click', () => setActiveGroup('warmups'));
    filterBar.appendChild(warmupPill);

    GROUPS.forEach((group) => {
      const count = EXERCISES.filter((e) => e.group === group.id).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `filter-pill${state.activeGroup === group.id ? ' active' : ''}`;
      btn.innerHTML = `${group.name} <span class="filter-count">${count}</span>`;
      btn.addEventListener('click', () => setActiveGroup(group.id));
      filterBar.appendChild(btn);
    });
  }

  function setActiveGroup(groupId) {
    state.activeGroup = groupId;
    renderFilterBar();
    renderSections();
    const startEl = document.getElementById('exercisesStart');
    if (startEl && window.scrollY < startEl.offsetTop - 160 && groupId !== 'all') {
      startEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function renderNotes() {
    notesList.innerHTML = NOTES.map((note) => `<li>${note}</li>`).join('');
  }

  function make3DCanvas(w = 360, h = 270) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.className = 'card-3d-canvas';
    return c;
  }

  function buildExerciseCard(ex, idx, isWarmupCard = false) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'exercise-card';
    card.setAttribute('data-exercise-id', ex.id);
    card.setAttribute('aria-label', `Open ${ex.name} in 360° 3D view`);

    const stage = document.createElement('div');
    stage.className = 'card-stage';

    const canvas = make3DCanvas(360, 270);
    stage.appendChild(canvas);

    const tag3D = document.createElement('span');
    tag3D.className = 'card-3d-tag';
    tag3D.textContent = '360° 3D';
    stage.appendChild(tag3D);

    const miniWrap = document.createElement('div');
    miniWrap.className = 'card-mini-map';
    const miniAnatomy = AnatomyMaps.createSVG(ex.anatomyViews[0] || 'front', ex.primaryMuscles, ex.secondaryMuscles);
    miniWrap.appendChild(miniAnatomy);
    stage.appendChild(miniWrap);

    const phasePill = document.createElement('div');
    phasePill.className = 'card-phase-pill';
    phasePill.innerHTML = `<span class="card-phase-dot"${isWarmupCard ? ' style="background:var(--support);box-shadow:0 0 6px var(--support)"' : ''}></span><span class="card-phase-text">${isWarmupCard ? 'WARM-UP' : 'START'}</span>`;
    stage.appendChild(phasePill);

    const body = document.createElement('div');
    body.className = 'card-body';
    body.innerHTML = `
      <div class="card-target-row">
        <span class="target-badge${isWarmupCard ? ' warmup-badge' : ''}">${ex.area}</span>
        <span class="card-expand-hint">Rotate 3D →</span>
      </div>
      <h3 class="card-title">${ex.name}</h3>
      <p class="card-cue">${ex.cue}</p>
    `;

    card.appendChild(stage);
    card.appendChild(body);
    card.addEventListener('click', () => openModal(ex.id));

    const entry = {
      ex,
      canvas,
      miniAnatomy,
      phaseText: phasePill.querySelector('.card-phase-text'),
      phaseDot: phasePill.querySelector('.card-phase-dot'),
      elapsed: idx * 370 + 1250,
      variant: ex.variants ? ex.variants[0].id : null,
      visible: true
    };
    cardEntries.push(entry);
    renderEntry(entry);

    return card;
  }

  function renderSections() {
    sectionsContainer.innerHTML = '';
    cardEntries.length = 0;

    if (state.activeGroup === 'warmups') {
      const section = document.createElement('section');
      section.className = 'group-section';
      section.innerHTML = `
        <div class="section-header">
          <div class="section-title-group">
            <h2 class="section-title">Warm-up Drills</h2>
            <span class="section-count">${Object.keys(WARMUPS).length} moves · 3D demonstrations</span>
          </div>
        </div>
      `;
      const grid = document.createElement('div');
      grid.className = 'cards-grid';
      Object.values(WARMUPS).forEach((wu, idx) => grid.appendChild(buildExerciseCard(wu, idx, true)));
      section.appendChild(grid);
      sectionsContainer.appendChild(section);
      observeCardVisibility();
      setupCardScrollReveals();
      return;
    }

    const groupsToShow = state.activeGroup === 'all'
      ? GROUPS
      : GROUPS.filter((g) => g.id === state.activeGroup);

    groupsToShow.forEach((group) => {
      const items = EXERCISES.filter((e) => e.group === group.id);
      const section = document.createElement('section');
      section.className = 'group-section';
      section.setAttribute('aria-labelledby', `heading-${group.id}`);

      const header = document.createElement('div');
      header.className = 'section-header';
      header.innerHTML = `
        <div class="section-title-group">
          <h2 id="heading-${group.id}" class="section-title">${group.name}</h2>
          <span class="section-count">${items.length} exercise${items.length === 1 ? '' : 's'}</span>
        </div>
      `;
      section.appendChild(header);

      if (group.warmupIds && group.warmupIds.length > 0) {
        const wuBox = document.createElement('div');
        wuBox.className = 'warmup-box';

        const wuHeader = document.createElement('div');
        wuHeader.className = 'warmup-box-header';
        wuHeader.innerHTML = `
          <span class="warmup-box-title">Warm-up <span class="warmup-box-sub">· Click any move to see in 3D</span></span>
        `;
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'warmup-toggle';
        toggle.setAttribute('aria-expanded', 'true');
        toggle.setAttribute('aria-controls', `warmup-strip-${group.id}`);
        toggle.innerHTML = `
          <span class="wu-toggle-text">Hide</span>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l4 4 4-4"/></svg>
        `;
        wuHeader.appendChild(toggle);
        wuBox.appendChild(wuHeader);

        const strip = document.createElement('div');
        strip.className = 'warmup-strip';
        strip.id = `warmup-strip-${group.id}`;

        toggle.addEventListener('click', () => {
          const isOpen = toggle.getAttribute('aria-expanded') === 'true';
          toggle.setAttribute('aria-expanded', String(!isOpen));
          toggle.querySelector('.wu-toggle-text').textContent = isOpen ? 'Show' : 'Hide';
          strip.hidden = isOpen;
          if (hasGSAP) window.ScrollTrigger.refresh();
        });

        group.warmupIds.forEach((ref, wIdx) => {
          const wu = WARMUPS[ref.id];
          if (!wu) return;
          const mini = document.createElement('button');
          mini.type = 'button';
          mini.className = 'warmup-mini-card';
          mini.setAttribute('data-exercise-id', wu.id);
          mini.setAttribute('aria-label', `Warm-up: ${wu.name}, ${ref.dose}`);

          const thumb = document.createElement('div');
          thumb.className = 'warmup-thumb';
          const thumbCanvas = make3DCanvas(240, 180);
          thumb.appendChild(thumbCanvas);

          const info = document.createElement('div');
          info.className = 'warmup-info';
          info.innerHTML = `
            <span class="warmup-name">${wu.name}</span>
            <span class="warmup-dose">${ref.dose}</span>
          `;

          mini.appendChild(thumb);
          mini.appendChild(info);
          mini.addEventListener('click', () => openModal(wu.id, ref.dose));
          strip.appendChild(mini);

          const entry = {
            ex: wu,
            canvas: thumbCanvas,
            miniAnatomy: null,
            phaseText: null,
            phaseDot: null,
            elapsed: wIdx * 420 + 600,
            variant: null,
            visible: true
          };
          cardEntries.push(entry);
          renderEntry(entry);
        });

        wuBox.appendChild(strip);
        section.appendChild(wuBox);
      }

      const grid = document.createElement('div');
      grid.className = 'cards-grid';
      items.forEach((ex, idx) => grid.appendChild(buildExerciseCard(ex, idx, false)));
      section.appendChild(grid);
      sectionsContainer.appendChild(section);
    });

    observeCardVisibility();
    setupCardScrollReveals();
  }

  let visibilityObserver = null;
  function observeCardVisibility() {
    if (visibilityObserver) visibilityObserver.disconnect();
    if (!('IntersectionObserver' in window)) return;

    visibilityObserver = new IntersectionObserver((entries) => {
      entries.forEach((io) => {
        const id = io.target.getAttribute('data-exercise-id');
        cardEntries.forEach((c) => {
          if (c.ex.id === id) c.visible = io.isIntersecting;
        });
      });
    }, { rootMargin: '180px 0px' });

    document.querySelectorAll('.exercise-card, .warmup-mini-card').forEach((el) => visibilityObserver.observe(el));
  }

  function renderEntry(entry) {
    if (!window.GymViewer3D || !entry.canvas) return;
    const progress = (entry.elapsed % entry.ex.duration) / entry.ex.duration;
    const frame = window.GymViewer3D.renderCard(entry.canvas, entry.ex, progress, entry.variant);
    if (!frame) return;
    AnatomyMaps.updatePulse(entry.miniAnatomy, frame.activation);
    if (entry.phaseText) entry.phaseText.textContent = frame.phase;
    if (entry.phaseDot) entry.phaseDot.style.opacity = (0.35 + frame.activation * 0.65).toFixed(2);
  }

  /* ===== Pure 3D 360° Spotlight Modal ===== */
  function openModal(exerciseId, customDose = null) {
    const ex = findItemById(exerciseId);
    if (!ex) return;

    state.modalExerciseId = exerciseId;
    state.modalOpen = true;
    state.modalVariant = ex.variants ? ex.variants[0].id : null;
    modalDragHint.classList.remove('hidden-hint');

    const activeList = getActiveList();
    const index = activeList.findIndex((e) => e.id === exerciseId);
    const group = getGroupById(ex.group);

    modalGroupTag.textContent = ex.isWarmup ? 'Warm-up' : (group ? group.name : ex.group);
    modalCounter.textContent = `${index + 1} / ${activeList.length}`;
    modalTitle.textContent = ex.name;
    modalTargetArea.textContent = customDose ? `${ex.area} · ${customDose}` : ex.area;
    modalTargetArea.closest('.modal-target-line').classList.toggle('is-warmup', Boolean(ex.isWarmup));
    modalViewBadge.textContent = '360° 3D';

    if (ex.variants && ex.variants.length > 0) {
      modalVariantSwitch.hidden = false;
      modalVariantSwitch.innerHTML = ex.variants.map((v) =>
        `<button type="button" class="variant-btn${v.id === state.modalVariant ? ' active' : ''}" data-variant="${v.id}">${v.label}</button>`
      ).join('');
      modalVariantSwitch.querySelectorAll('.variant-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.modalVariant = btn.getAttribute('data-variant');
          modalVariantSwitch.querySelectorAll('.variant-btn').forEach((b) => b.classList.toggle('active', b === btn));
          if (modalEntry) {
            modalEntry.variant = state.modalVariant;
            renderModalEntry();
          }
        });
      });
    } else {
      modalVariantSwitch.hidden = true;
      modalVariantSwitch.innerHTML = '';
    }

    // Ensure 2D host stays hidden
    modalAnimWrap.hidden = true;
    modal3DWrap.hidden = false;
    modalCamBar.hidden = false;
    modalDragHint.hidden = false;

    // Synced anatomy maps
    modalAnatomyWrap.innerHTML = '';
    const anatomySVGs = ex.anatomyViews.map((view) => {
      const fig = document.createElement('div');
      fig.className = 'anatomy-figure';
      const svg = AnatomyMaps.createSVG(view, ex.primaryMuscles, ex.secondaryMuscles);
      const caption = document.createElement('span');
      caption.className = 'anatomy-view-caption';
      caption.textContent = view === 'back' ? 'Back' : 'Front';
      fig.appendChild(svg);
      fig.appendChild(caption);
      modalAnatomyWrap.appendChild(fig);
      return svg;
    });

    const chips = [
      ...ex.primaryMuscles.map((id) => `<span class="muscle-chip primary"><span class="muscle-chip-dot"></span>${MUSCLE_LABELS[id] || id}</span>`),
      ...ex.secondaryMuscles.map((id) => `<span class="muscle-chip secondary"><span class="muscle-chip-dot"></span>${MUSCLE_LABELS[id] || id}</span>`)
    ];
    modalMuscleChips.innerHTML = chips.join('');

    modalSteps.innerHTML = ex.steps.map((s) => `<li>${s}</li>`).join('');
    modalTip.textContent = ex.tip;
    modalCue.textContent = ex.cue;

    const cardMatch = cardEntries.find((c) => c.ex.id === ex.id);
    modalEntry = {
      ex,
      anatomySVGs,
      elapsed: cardMatch ? cardMatch.elapsed : 600,
      variant: state.modalVariant
    };

    modalBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';

    if (!modalStage && window.GymViewer3D) {
      modalStage = window.GymViewer3D.createStage(modal3DWrap, {
        autoSpin: modalSpin,
        onInteract: () => modalDragHint.classList.add('hidden-hint')
      });
    }

    if (modalStage && window.GymViewer3D) {
      modalStage.resize();
      const bestCam = window.GymViewer3D.getBestCamera(ex.id);
      modalStage.setCameraPreset(bestCam, true);
      document.querySelectorAll('.cam-btn:not(.spin-btn)').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-cam') === bestCam);
      });
    }

    renderModalEntry();
    updatePlayButtons();
    modalCloseBtn.focus();
  }

  function closeModal() {
    state.modalOpen = false;
    modalBackdrop.hidden = true;
    document.body.style.overflow = '';
    const prevId = state.modalExerciseId;
    modalEntry = null;
    if (prevId) {
      const card = document.querySelector(`[data-exercise-id="${prevId}"]`);
      if (card) card.focus();
    }
  }

  function stepModal(delta) {
    if (!state.modalOpen || !state.modalExerciseId) return;
    const list = getActiveList();
    const idx = list.findIndex((e) => e.id === state.modalExerciseId);
    openModal(list[(idx + delta + list.length) % list.length].id);
  }

  function renderModalEntry() {
    if (!modalEntry || !modalStage) return;
    const progress = (modalEntry.elapsed % modalEntry.ex.duration) / modalEntry.ex.duration;
    const frame = modalStage.renderFrame(modalEntry.ex, progress, modalEntry.variant);
    const act = frame ? frame.activation : 0.5;
    const phase = frame ? frame.phase : 'MOVE';
    modalEntry.anatomySVGs.forEach((svg) => AnatomyMaps.updatePulse(svg, act));
    modalPhaseLabel.textContent = phase;
    const pct = Math.round(25 + act * 75);
    modalActivationFill.style.width = `${pct}%`;
    modalActivationPct.textContent = `${pct}%`;
  }

  function updatePlayButtons() {
    globalPlayBtn.classList.toggle('is-paused', !state.playing);
    globalPlayBtn.setAttribute('aria-pressed', String(!state.playing));
    globalPlayBtn.setAttribute('aria-label', state.playing ? 'Pause all animations' : 'Play all animations');
    globalPlayBtn.querySelector('.control-label').textContent = state.playing ? 'Pause' : 'Play';

    modalPlayBtn.textContent = state.playing ? 'Pause' : 'Play';
    modalPlayBtn.classList.toggle('active', !state.playing);
    modalSlowBtn.classList.toggle('active', state.speed === 0.5);
  }

  function setSpeed(speed) {
    state.speed = speed;
    speedBtns.forEach((btn) => btn.classList.toggle('active', Number(btn.getAttribute('data-speed')) === speed));
    updatePlayButtons();
  }

  function togglePlay() {
    state.playing = !state.playing;
    updatePlayButtons();
  }

  /* ===== Master Loop (60fps Hero/Modal, ~28fps throttled shared WebGL Cards) ===== */
  function tick(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min(80, timestamp - lastTimestamp);
    lastTimestamp = timestamp;

    const scaledDt = state.playing ? dt * state.speed : 0;

    if (state.modalOpen && modalEntry) {
      modalEntry.elapsed += scaledDt;
      renderModalEntry();
    } else {
      const heroEx = findItemById(state.heroExerciseId);
      if (heroEx && heroStage) {
        heroElapsed += scaledDt;
        heroStage.renderFrame(heroEx, (heroElapsed % heroEx.duration) / heroEx.duration, null);
      }

      if (scaledDt > 0 && window.GymViewer3D) {
        cardRenderTimer += dt;
        const doCards = cardRenderTimer >= 36; // ~28fps for all visible cards on one WebGL context
        if (doCards) {
          const stepDt = cardRenderTimer * state.speed;
          cardRenderTimer = 0;
          for (let i = 0; i < cardEntries.length; i++) {
            const entry = cardEntries[i];
            if (entry.visible) {
              entry.elapsed += stepDt;
              renderEntry(entry);
            }
          }
        }
      }
    }

    requestAnimationFrame(tick);
  }

  // Events
  globalPlayBtn.addEventListener('click', togglePlay);
  speedBtns.forEach((btn) => btn.addEventListener('click', () => setSpeed(Number(btn.getAttribute('data-speed')))));

  document.querySelectorAll('.cam-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cam = btn.getAttribute('data-cam');
      if (cam === 'spin') {
        modalSpin = !modalSpin;
        modalSpinBtn.classList.toggle('active', modalSpin);
        modalSpinBtn.setAttribute('aria-pressed', String(modalSpin));
        if (modalStage) modalStage.setAutoSpin(modalSpin);
        return;
      }
      document.querySelectorAll('.cam-btn:not(.spin-btn)').forEach((b) => b.classList.toggle('active', b === btn));
      if (modalStage) modalStage.setCameraPreset(cam);
    });
  });

  modalCloseBtn.addEventListener('click', closeModal);
  modalPrevBtn.addEventListener('click', () => stepModal(-1));
  modalNextBtn.addEventListener('click', () => stepModal(1));
  modalPlayBtn.addEventListener('click', togglePlay);
  modalSlowBtn.addEventListener('click', () => setSpeed(state.speed === 0.5 ? 1 : 0.5));
  modalBackdrop.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.code === 'Space') {
      e.preventDefault();
      togglePlay();
    } else if (state.modalOpen && e.key === 'Escape') {
      closeModal();
    } else if (state.modalOpen && e.key === 'ArrowRight') {
      e.preventDefault();
      stepModal(1);
    } else if (state.modalOpen && e.key === 'ArrowLeft') {
      e.preventDefault();
      stepModal(-1);
    }
  });

  function on3DReady() {
    initHero3D();
    cardEntries.forEach((entry) => renderEntry(entry));
    if (state.modalOpen && modalEntry && !modalStage) {
      modalStage = window.GymViewer3D.createStage(modal3DWrap, {
        autoSpin: modalSpin,
        onInteract: () => modalDragHint.classList.add('hidden-hint')
      });
      if (modalStage) {
        modalStage.resize();
        modalStage.setCameraPreset(window.GymViewer3D.getBestCamera(modalEntry.ex.id), true);
        renderModalEntry();
      }
    }
  }

  window.addEventListener('gymviewer3d:ready', on3DReady);

  // Boot
  renderFilterBar();
  renderNotes();
  renderSections();
  updatePlayButtons();
  initGSAPStatic();
  if (window.GymViewer3D) on3DReady();
  requestAnimationFrame(tick);
})();
