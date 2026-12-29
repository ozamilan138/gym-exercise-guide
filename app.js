/* Main application controller: rendering, filtering, spotlight modal, and synced RAF loop */

(() => {
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = {
    activeGroup: 'all',
    playing: !prefersReducedMotion,
    speed: 1,
    modalExerciseId: null,
    modalVariant: 'rope',
    modalOpen: false
  };

  // Active animation entries for grid cards & modal
  const cardEntries = [];
  let modalEntry = null;
  let lastTimestamp = 0;

  // DOM refs
  const filterBar = document.getElementById('filterBar');
  const sectionsContainer = document.getElementById('sectionsContainer');
  const notesList = document.getElementById('notesList');
  const globalPlayBtn = document.getElementById('globalPlayBtn');
  const speedBtns = document.querySelectorAll('.speed-btn');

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
  const modalAnimWrap = document.getElementById('modalAnimWrap');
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
    const warmupCount = Object.keys(WARMUPS).length;
    warmupPill.className = `filter-pill warmup-pill${state.activeGroup === 'warmups' ? ' active' : ''}`;
    warmupPill.innerHTML = `Warm-ups <span class="filter-count">${warmupCount}</span>`;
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
  }

  function renderNotes() {
    notesList.innerHTML = NOTES.map((note) => `<li>${note}</li>`).join('');
  }

  function renderSections() {
    sectionsContainer.innerHTML = '';
    cardEntries.length = 0;

    // Dedicated full Warm-ups tab showing all animated warm-up drills
    if (state.activeGroup === 'warmups') {
      const section = document.createElement('section');
      section.className = 'group-section';
      section.innerHTML = `
        <div class="section-header">
          <div class="section-title-group">
            <h2 class="section-title">Warm-up Drills</h2>
            <span class="section-count">${Object.keys(WARMUPS).length} moves · Do lightly before working sets</span>
          </div>
        </div>
      `;
      const grid = document.createElement('div');
      grid.className = 'cards-grid';
      Object.values(WARMUPS).forEach((wu, idx) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'exercise-card';
        card.setAttribute('data-exercise-id', wu.id);
        card.setAttribute('aria-label', `Open ${wu.name} warm-up guide`);

        const stage = document.createElement('div');
        stage.className = 'card-stage';
        const animSVG = ExerciseAnimations.createSVG(wu.id, null);
        stage.appendChild(animSVG);

        const miniWrap = document.createElement('div');
        miniWrap.className = 'card-mini-map';
        const miniAnatomy = AnatomyMaps.createSVG(wu.anatomyViews[0] || 'front', wu.primaryMuscles, wu.secondaryMuscles);
        miniWrap.appendChild(miniAnatomy);
        stage.appendChild(miniWrap);

        const phasePill = document.createElement('div');
        phasePill.className = 'card-phase-pill';
        phasePill.innerHTML = `<span class="card-phase-dot" style="background:var(--support)"></span><span class="card-phase-text">WARM-UP</span>`;
        stage.appendChild(phasePill);

        const body = document.createElement('div');
        body.className = 'card-body';
        body.innerHTML = `
          <div class="card-target-row">
            <span class="target-badge warmup-badge">${wu.area}</span>
            <span class="card-expand-hint">Steps →</span>
          </div>
          <h3 class="card-title">${wu.name}</h3>
          <p class="card-cue">${wu.cue}</p>
        `;

        card.appendChild(stage);
        card.appendChild(body);
        card.addEventListener('click', () => openModal(wu.id));
        grid.appendChild(card);

        const entry = {
          ex: wu,
          animSVG,
          miniAnatomy,
          phaseText: phasePill.querySelector('.card-phase-text'),
          phaseDot: phasePill.querySelector('.card-phase-dot'),
          elapsed: idx * 320 + 480,
          variant: null,
          visible: true
        };
        cardEntries.push(entry);
        renderEntry(entry);
      });
      section.appendChild(grid);
      sectionsContainer.appendChild(section);
      observeCardVisibility();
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

      // Visible Warm-up Strip above each muscle group
      if (group.warmupIds && group.warmupIds.length > 0) {
        const wuBox = document.createElement('div');
        wuBox.className = 'warmup-box';

        const wuHeader = document.createElement('div');
        wuHeader.className = 'warmup-box-header';
        wuHeader.innerHTML = `
          <span class="warmup-box-title">Warm-up <span class="warmup-box-sub">· Click any move to see how</span></span>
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
          const thumbSVG = ExerciseAnimations.createSVG(wu.id, null);
          thumb.appendChild(thumbSVG);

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
            animSVG: thumbSVG,
            miniAnatomy: null,
            phaseText: null,
            phaseDot: null,
            elapsed: wIdx * 420 + 260,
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

      items.forEach((ex, idx) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'exercise-card';
        card.setAttribute('data-exercise-id', ex.id);
        card.setAttribute('aria-label', `Open ${ex.name} form animation and muscle map`);

        const stage = document.createElement('div');
        stage.className = 'card-stage';

        // Exercise animated SVG
        const animSVG = ExerciseAnimations.createSVG(ex.id, ex.variants ? ex.variants[0].id : null);
        stage.appendChild(animSVG);

        // Mini anatomy preview synced to the same rep phase
        const miniWrap = document.createElement('div');
        miniWrap.className = 'card-mini-map';
        const miniView = ex.anatomyViews[0] || 'front';
        const miniAnatomy = AnatomyMaps.createSVG(miniView, ex.primaryMuscles, ex.secondaryMuscles);
        miniWrap.appendChild(miniAnatomy);
        stage.appendChild(miniWrap);

        // Phase pill
        const phasePill = document.createElement('div');
        phasePill.className = 'card-phase-pill';
        phasePill.innerHTML = `<span class="card-phase-dot"></span><span class="card-phase-text">START</span>`;
        stage.appendChild(phasePill);

        const body = document.createElement('div');
        body.className = 'card-body';
        body.innerHTML = `
          <div class="card-target-row">
            <span class="target-badge">${ex.area}</span>
            <span class="card-expand-hint">Details →</span>
          </div>
          <h3 class="card-title">${ex.name}</h3>
          <p class="card-cue">${ex.cue}</p>
        `;

        card.appendChild(stage);
        card.appendChild(body);
        card.addEventListener('click', () => openModal(ex.id));

        grid.appendChild(card);

        // Offset initial progress slightly so the page feels alive immediately
        const entry = {
          ex,
          animSVG,
          miniAnatomy,
          phaseText: phasePill.querySelector('.card-phase-text'),
          phaseDot: phasePill.querySelector('.card-phase-dot'),
          elapsed: idx * 370 + 620,
          variant: ex.variants ? ex.variants[0].id : null,
          visible: true
        };
        cardEntries.push(entry);

        // Render initial frame synchronously
        renderEntry(entry);
      });

      section.appendChild(grid);
      sectionsContainer.appendChild(section);
    });

    observeCardVisibility();
  }

  let visibilityObserver = null;
  function observeCardVisibility() {
    if (visibilityObserver) {
      visibilityObserver.disconnect();
    }
    if (!('IntersectionObserver' in window)) return;

    visibilityObserver = new IntersectionObserver((entries) => {
      entries.forEach((io) => {
        const id = io.target.getAttribute('data-exercise-id');
        cardEntries.forEach((c) => {
          if (c.ex.id === id) c.visible = io.isIntersecting;
        });
      });
    }, { rootMargin: '120px 0px' });

    document.querySelectorAll('.exercise-card, .warmup-mini-card').forEach((el) => visibilityObserver.observe(el));
  }

  function renderEntry(entry) {
    const progress = (entry.elapsed % entry.ex.duration) / entry.ex.duration;
    const stateFrame = ExerciseAnimations.render(entry.ex.id, entry.animSVG, progress, entry.variant);
    const act = stateFrame ? stateFrame.activation : 0.5;
    const phase = stateFrame ? stateFrame.phase : 'MOVE';

    AnatomyMaps.updatePulse(entry.miniAnatomy, act);

    if (entry.phaseText) {
      entry.phaseText.textContent = phase;
    }
    if (entry.phaseDot) {
      entry.phaseDot.style.opacity = (0.3 + act * 0.7).toFixed(2);
    }
  }

  function openModal(exerciseId, customDose = null) {
    const ex = findItemById(exerciseId);
    if (!ex) return;

    state.modalExerciseId = exerciseId;
    state.modalOpen = true;
    state.modalVariant = ex.variants ? ex.variants[0].id : null;

    const activeList = getActiveList();
    const index = activeList.findIndex((e) => e.id === exerciseId);
    const group = getGroupById(ex.group);

    modalGroupTag.textContent = ex.isWarmup ? 'Warm-up' : (group ? group.name : ex.group);
    modalCounter.textContent = `${index + 1} / ${activeList.length}`;
    modalTitle.textContent = ex.name;
    modalTargetArea.textContent = customDose ? `${ex.area} · ${customDose}` : ex.area;
    modalTargetArea.closest('.modal-target-line').classList.toggle('is-warmup', Boolean(ex.isWarmup));
    modalViewBadge.textContent = ex.viewLabel;

    // Optional variation tabs (for Rope hammer curl vs Reverse EZ-bar curl)
    if (ex.variants && ex.variants.length > 0) {
      modalVariantSwitch.hidden = false;
      modalVariantSwitch.innerHTML = ex.variants.map((v) =>
        `<button type="button" class="variant-btn${v.id === state.modalVariant ? ' active' : ''}" data-variant="${v.id}">${v.label}</button>`
      ).join('');
      modalVariantSwitch.querySelectorAll('.variant-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.modalVariant = btn.getAttribute('data-variant');
          modalVariantSwitch.querySelectorAll('.variant-btn').forEach((b) =>
            b.classList.toggle('active', b === btn)
          );
          if (modalEntry) {
            modalEntry.variant = state.modalVariant;
            ExerciseAnimations.rebuild(ex.id, modalEntry.animSVG, state.modalVariant);
            renderModalEntry();
          }
        });
      });
    } else {
      modalVariantSwitch.hidden = true;
      modalVariantSwitch.innerHTML = '';
    }

    // Large spotlight animation SVG
    modalAnimWrap.innerHTML = '';
    const animSVG = ExerciseAnimations.createSVG(ex.id, state.modalVariant);
    modalAnimWrap.appendChild(animSVG);

    // Large synced anatomical map(s)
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

    // Muscle chips legend
    const chips = [
      ...ex.primaryMuscles.map((id) => `<span class="muscle-chip primary"><span class="muscle-chip-dot"></span>${MUSCLE_LABELS[id] || id}</span>`),
      ...ex.secondaryMuscles.map((id) => `<span class="muscle-chip secondary"><span class="muscle-chip-dot"></span>${MUSCLE_LABELS[id] || id}</span>`)
    ];
    modalMuscleChips.innerHTML = chips.join('');

    // Form steps & tip
    modalSteps.innerHTML = ex.steps.map((s) => `<li>${s}</li>`).join('');
    modalTip.textContent = ex.tip;
    modalCue.textContent = ex.cue;

    // Seed modal animation from corresponding card for seamless continuity
    const cardMatch = cardEntries.find((c) => c.ex.id === ex.id);
    modalEntry = {
      ex,
      animSVG,
      anatomySVGs,
      elapsed: cardMatch ? cardMatch.elapsed : 600,
      variant: state.modalVariant
    };

    renderModalEntry();
    updatePlayButtons();

    modalBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';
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
    const nextIdx = (idx + delta + list.length) % list.length;
    openModal(list[nextIdx].id);
  }

  function renderModalEntry() {
    if (!modalEntry) return;
    const progress = (modalEntry.elapsed % modalEntry.ex.duration) / modalEntry.ex.duration;
    const stateFrame = ExerciseAnimations.render(
      modalEntry.ex.id,
      modalEntry.animSVG,
      progress,
      modalEntry.variant
    );
    const act = stateFrame ? stateFrame.activation : 0.5;
    const phase = stateFrame ? stateFrame.phase : 'MOVE';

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
    speedBtns.forEach((btn) => {
      btn.classList.toggle('active', Number(btn.getAttribute('data-speed')) === speed);
    });
    updatePlayButtons();
  }

  function togglePlay() {
    state.playing = !state.playing;
    updatePlayButtons();
  }

  function tick(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const dt = Math.min(80, timestamp - lastTimestamp);
    lastTimestamp = timestamp;

    if (state.playing) {
      const scaledDt = dt * state.speed;
      if (state.modalOpen && modalEntry) {
        modalEntry.elapsed += scaledDt;
        renderModalEntry();
      } else {
        for (let i = 0; i < cardEntries.length; i++) {
          const entry = cardEntries[i];
          if (entry.visible) {
            entry.elapsed += scaledDt;
            renderEntry(entry);
          }
        }
      }
    }

    requestAnimationFrame(tick);
  }

  // Wire global controls
  globalPlayBtn.addEventListener('click', togglePlay);
  speedBtns.forEach((btn) => {
    btn.addEventListener('click', () => setSpeed(Number(btn.getAttribute('data-speed'))));
  });

  // Wire modal controls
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

  // Boot
  renderFilterBar();
  renderNotes();
  renderSections();
  updatePlayButtons();
  requestAnimationFrame(tick);
})();
