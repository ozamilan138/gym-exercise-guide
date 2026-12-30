/* Minimalist anatomical Front & Back body SVG maps.
 * Each specific muscle region has its own path(s) tagged with data-muscle="..."
 * so the animation engine can pulse them smoothly in real time.
 */

const AnatomyMaps = (() => {
  const BASE_BODY_FRONT = `
    <g class="body-base" fill="#e6e3dc" stroke="#b9b4aa" stroke-width="1.1" stroke-linejoin="round">
      <!-- Head & neck -->
      <ellipse cx="60" cy="20.5" rx="10.2" ry="12.8" />
      <path d="M54.5 32.5 L53.5 41 L66.5 41 L65.5 32.5 Z" stroke="none" />
      <!-- Ears -->
      <ellipse cx="49.4" cy="21" rx="1.4" ry="2.8" stroke="none" />
      <ellipse cx="70.6" cy="21" rx="1.4" ry="2.8" stroke="none" />
      <!-- Torso silhouette -->
      <path d="M53.5 40.5
        C46 42, 34 45, 29 51
        C25 56, 24 64, 21.5 76
        C19 88, 16 102, 13.5 114
        C12.5 119, 13.5 123, 15.5 124
        C18 125, 20 121, 21 116
        C23.5 104, 27 91, 29.5 82
        C32 74, 34 68, 36.5 64
        C37.5 76, 39.5 89, 41.5 101
        C39 111, 38.5 119, 39.5 129
        C40 144, 41 160, 42.5 173
        C42 184, 42.5 198, 43.5 208
        L41 215.5 C40.5 218.5, 43 220, 46.5 220
        L51.5 220 C54 220, 54.5 218, 53.5 215
        L52.5 208 C53.5 196, 54.5 182, 54.5 171
        C55.5 157, 57 142, 58.2 129
        L61.8 129
        C63 142, 64.5 157, 65.5 171
        C65.5 182, 66.5 196, 67.5 208
        L66.5 215 C65.5 218, 66 220, 68.5 220
        L73.5 220 C77 220, 79.5 218.5, 79 215.5
        L76.5 208 C77.5 198, 78 184, 77.5 173
        C79 160, 80 144, 80.5 129
        C81.5 119, 81 111, 78.5 101
        C80.5 89, 82.5 76, 83.5 64
        C86 68, 88 74, 90.5 82
        C93 91, 96.5 104, 99 116
        C100 121, 102 125, 104.5 124
        C106.5 123, 107.5 119, 106.5 114
        C104 102, 101 88, 98.5 76
        C96 64, 95 56, 91 51
        C86 45, 74 42, 66.5 40.5
        Z" />
      <!-- Subtle anatomical center line & clavicle hint -->
      <line x1="60" y1="45" x2="60" y2="112" stroke="#cfc9be" stroke-width="0.7" />
      <path d="M44 47.5 Q60 51 76 47.5" fill="none" stroke="#cfc9be" stroke-width="0.7" />
    </g>
  `;

  const MUSCLES_FRONT = `
    <g class="muscle-regions">
      <!-- Chest Upper (Clavicular pec) -->
      <g data-muscle="chest_upper">
        <path d="M42 49.5 C48 48.2, 55 48.8, 59 51.5 L58.5 57.5 C52 57.2, 44.5 56.5, 40.5 55 Z" />
        <path d="M78 49.5 C72 48.2, 65 48.8, 61 51.5 L61.5 57.5 C68 57.2, 75.5 56.5, 79.5 55 Z" />
      </g>
      <!-- Chest Middle (Sternal pec) -->
      <g data-muscle="chest_middle">
        <path d="M40.3 56 C45 57.5, 52.5 58.2, 58.8 58.4 L58.5 65.5 C51.5 65.8, 44 65.2, 39.2 63.2 Z" />
        <path d="M79.7 56 C75 57.5, 67.5 58.2, 61.2 58.4 L61.5 65.5 C68.5 65.8, 76 65.2, 80.8 63.2 Z" />
      </g>
      <!-- Chest Lower (Costal pec) -->
      <g data-muscle="chest_lower">
        <path d="M39.5 64 C44.5 66, 51.8 66.8, 58.5 66.4 L57.8 70.6 C51 71.8, 43.2 70.2, 40.2 67.5 Z" />
        <path d="M80.5 64 C75.5 66, 68.2 66.8, 61.5 66.4 L62.2 70.6 C69 71.8, 76.8 70.2, 79.8 67.5 Z" />
      </g>

      <!-- Front Delts (Anterior deltoid) -->
      <g data-muscle="delt_front">
        <path d="M41.5 48.5 C36 49.5, 31.5 53, 30.5 58.5 C31.8 61.5, 35.5 61.5, 38.2 59.5 C39.5 56, 40.5 52, 41.5 48.5 Z" />
        <path d="M78.5 48.5 C84 49.5, 88.5 53, 89.5 58.5 C88.2 61.5, 84.5 61.5, 81.8 59.5 C80.5 56, 79.5 52, 78.5 48.5 Z" />
      </g>

      <!-- Side Delts (Lateral cap) -->
      <g data-muscle="delt_side">
        <path d="M32 49 C27.8 51.8, 26.2 57.5, 27 63 C28.5 63.8, 30.2 62.5, 30.6 59.5 C31 55.2, 31.5 52, 32 49 Z" />
        <path d="M88 49 C92.2 51.8, 93.8 57.5, 93 63 C91.5 63.8, 89.8 62.5, 89.4 59.5 C89 55.2, 88.5 52, 88 49 Z" />
      </g>

      <!-- Biceps Long Head (outer peak) -->
      <g data-muscle="biceps_long">
        <path d="M26.5 65 C24.8 70.5, 24.2 76.5, 25.4 81.5 L28.4 81.2 C28.2 76.5, 28.4 70.5, 29.5 65.2 Z" />
        <path d="M93.5 65 C95.2 70.5, 95.8 76.5, 94.6 81.5 L91.6 81.2 C91.8 76.5, 91.6 70.5, 90.5 65.2 Z" />
      </g>

      <!-- Biceps Short Head (inner fullness) -->
      <g data-muscle="biceps_short">
        <path d="M29.8 65.5 C28.8 70.5, 28.6 76.5, 29.2 81 L32.5 79.8 C33.8 75, 34.4 69.8, 33.8 65.2 Z" />
        <path d="M90.2 65.5 C91.2 70.5, 91.4 76.5, 90.8 81 L87.5 79.8 C86.2 75, 85.6 69.8, 86.2 65.2 Z" />
      </g>

      <!-- Brachialis (outer lower upper arm near elbow crease) -->
      <g data-muscle="brachialis">
        <path d="M24.2 78.5 C23.2 81.5, 23 85.5, 23.8 88 L27.8 87.2 C28 84, 27.6 81, 27 78.5 Z" />
        <path d="M95.8 78.5 C96.8 81.5, 97 85.5, 96.2 88 L92.2 87.2 C92 84, 92.4 81, 93 78.5 Z" />
      </g>

      <!-- Forearms -->
      <g data-muscle="forearms">
        <path d="M22.2 88 C20.2 94.5, 18.2 102.5, 17 109 L20.2 109.5 C22.5 103.5, 24.8 95.5, 26.8 88.5 Z" />
        <path d="M97.8 88 C99.8 94.5, 101.8 102.5, 103 109 L99.8 109.5 C97.5 103.5, 95.2 95.5, 93.2 88.5 Z" />
      </g>

      <!-- Abs Upper -->
      <g data-muscle="abs_upper">
        <rect x="52.5" y="72.5" width="6.8" height="10.5" rx="2.6" />
        <rect x="60.7" y="72.5" width="6.8" height="10.5" rx="2.6" />
      </g>

      <!-- Abs Middle / Core -->
      <g data-muscle="abs_middle">
        <rect x="52.5" y="84.5" width="6.8" height="10.5" rx="2.6" />
        <rect x="60.7" y="84.5" width="6.8" height="10.5" rx="2.6" />
      </g>

      <!-- Abs Lower -->
      <g data-muscle="abs_lower">
        <path d="M52.8 96.5 H59.2 V108.5 C59.2 111.5, 55.2 111.5, 53.8 107.2 C53 104, 52.8 100, 52.8 96.5 Z" />
        <path d="M67.2 96.5 H60.8 V108.5 C60.8 111.5, 64.8 111.5, 66.2 107.2 C67 104, 67.2 100, 67.2 96.5 Z" />
      </g>

      <!-- Core alias -->
      <g data-muscle="core">
        <rect x="51.8" y="72.5" width="16.4" height="36" rx="5" />
      </g>

      <!-- Obliques -->
      <g data-muscle="obliques">
        <path d="M41.5 74.5 C44.5 73.5, 49.5 74, 51 77 L50.8 101 C50 105, 46 107.5, 42.8 105.5 C41.2 97, 40.5 84, 41.5 74.5 Z" />
        <path d="M78.5 74.5 C75.5 73.5, 70.5 74, 69 77 L69.2 101 C70 105, 74 107.5, 77.2 105.5 C78.8 97, 79.5 84, 78.5 74.5 Z" />
      </g>

      <!-- Quadriceps -->
      <g data-muscle="quads">
        <path d="M42.2 122 C46.5 120.5, 52 122, 56 127 C57.2 139, 56.2 155, 53.5 167.5 C50 169.5, 45.8 168.5, 44 165 C41.8 153, 40.8 136, 42.2 122 Z" />
        <path d="M77.8 122 C73.5 120.5, 68 122, 64 127 C62.8 139, 63.8 155, 66.5 167.5 C70 169.5, 74.2 168.5, 76 165 C78.2 153, 79.2 136, 77.8 122 Z" />
      </g>

      <!-- Front calves subtle peek -->
      <g data-muscle="calves">
        <path d="M43.2 178 C46.5 177, 50.5 178, 52.2 183 C52.2 191, 50.5 198, 48.2 203 C45.8 198, 43.8 190, 43.2 178 Z" />
        <path d="M76.8 178 C73.5 177, 69.5 178, 67.8 183 C67.8 191, 69.5 198, 71.8 203 C74.2 198, 76.2 190, 76.8 178 Z" />
      </g>
    </g>
  `;

  const BASE_BODY_BACK = `
    <g class="body-base" fill="#e6e3dc" stroke="#b9b4aa" stroke-width="1.1" stroke-linejoin="round">
      <!-- Head & neck -->
      <ellipse cx="60" cy="20.5" rx="10.2" ry="12.8" />
      <path d="M54 32.5 L53 41 L67 41 L66 32.5 Z" stroke="none" />
      <!-- Ears -->
      <ellipse cx="49.4" cy="21" rx="1.4" ry="2.8" stroke="none" />
      <ellipse cx="70.6" cy="21" rx="1.4" ry="2.8" stroke="none" />
      <!-- Torso & limbs silhouette -->
      <path d="M53.5 40.5
        C46 42, 34 45, 29 51
        C25 56, 24 64, 21.5 76
        C19 88, 16 102, 13.5 114
        C12.5 119, 13.5 123, 15.5 124
        C18 125, 20 121, 21 116
        C23.5 104, 27 91, 29.5 82
        C32 74, 34 68, 36.5 64
        C37.5 76, 39.5 89, 41.5 101
        C39 111, 38.5 119, 39.5 129
        C40 144, 41 160, 42.5 173
        C42 184, 42.5 198, 43.5 208
        L41 215.5 C40.5 218.5, 43 220, 46.5 220
        L51.5 220 C54 220, 54.5 218, 53.5 215
        L52.5 208 C53.5 196, 54.5 182, 54.5 171
        C55.5 157, 57 142, 58.2 129
        L61.8 129
        C63 142, 64.5 157, 65.5 171
        C65.5 182, 66.5 196, 67.5 208
        L66.5 215 C65.5 218, 66 220, 68.5 220
        L73.5 220 C77 220, 79.5 218.5, 79 215.5
        L76.5 208 C77.5 198, 78 184, 77.5 173
        C79 160, 80 144, 80.5 129
        C81.5 119, 81 111, 78.5 101
        C80.5 89, 82.5 76, 83.5 64
        C86 68, 88 74, 90.5 82
        C93 91, 96.5 104, 99 116
        C100 121, 102 125, 104.5 124
        C106.5 123, 107.5 119, 106.5 114
        C104 102, 101 88, 98.5 76
        C96 64, 95 56, 91 51
        C86 45, 74 42, 66.5 40.5
        Z" />
      <!-- Subtle spine contour -->
      <line x1="60" y1="42" x2="60" y2="112" stroke="#cfc9be" stroke-width="0.7" />
    </g>
  `;

  const MUSCLES_BACK = `
    <g class="muscle-regions">
      <!-- Upper Back (Traps & upper scapular region) -->
      <g data-muscle="back_upper">
        <path d="M53.5 41.5 C48 45.5, 42.5 49, 41 53.5 L59 58.5 L59 42 Z" />
        <path d="M66.5 41.5 C72 45.5, 77.5 49, 79 53.5 L61 58.5 L61 42 Z" />
      </g>

      <!-- Middle Back (Mid-traps / rhomboids) -->
      <g data-muscle="back_middle">
        <path d="M43 56 L58.8 60 L58.8 78.5 L45.5 74.5 C43.8 68, 43 62, 43 56 Z" />
        <path d="M77 56 L61.2 60 L61.2 78.5 L74.5 74.5 C76.2 68, 77 62, 77 56 Z" />
      </g>

      <!-- Lats (Latissimus dorsi wings) -->
      <g data-muscle="lats">
        <path d="M37.5 64 C40 66, 43 70, 44.5 76 L58.2 80.5 L54.5 99 C48.5 95, 43.2 89.5, 40.8 82.5 C38.8 76.5, 37.5 70, 37.5 64 Z" />
        <path d="M82.5 64 C80 66, 77 70, 75.5 76 L61.8 80.5 L65.5 99 C71.5 95, 76.8 89.5, 79.2 82.5 C81.2 76.5, 82.5 70, 82.5 64 Z" />
      </g>

      <!-- Lower Back (Erector spinae) -->
      <g data-muscle="back_lower">
        <path d="M51 82.5 C54.5 81.5, 58 82, 58.8 85 L58.8 106.5 C55.5 107, 51.5 106, 49.5 103 C49.5 96, 49.8 88, 51 82.5 Z" />
        <path d="M69 82.5 C65.5 81.5, 62 82, 61.2 85 L61.2 106.5 C64.5 107, 68.5 106, 70.5 103 C70.5 96, 70.2 88, 69 82.5 Z" />
      </g>

      <!-- Rear Delts (Posterior deltoid) -->
      <g data-muscle="delt_rear">
        <path d="M40.5 49.5 C35 50.5, 31 54.5, 30.2 60 C32.2 62.2, 36.2 61.2, 39.2 58.5 Z" />
        <path d="M79.5 49.5 C85 50.5, 89 54.5, 89.8 60 C87.8 62.2, 83.8 61.2, 80.8 58.5 Z" />
      </g>

      <!-- Side Delts outer strip -->
      <g data-muscle="delt_side">
        <path d="M32 49 C27.8 51.8, 26.2 57.5, 27 63 C28.5 63.8, 30.2 62.5, 30.6 59.5 C31 55.2, 31.5 52, 32 49 Z" />
        <path d="M88 49 C92.2 51.8, 93.8 57.5, 93 63 C91.5 63.8, 89.8 62.5, 89.4 59.5 C89 55.2, 88.5 52, 88 49 Z" />
      </g>

      <!-- Triceps Long Head (inner back upper arm) -->
      <g data-muscle="triceps_long">
        <path d="M30.5 63.5 C30 69.5, 29.5 75.5, 29.6 80.5 L33.2 79.5 C34.5 74.5, 34.8 68.5, 34.2 63.2 Z" />
        <path d="M89.5 63.5 C90 69.5, 90.5 75.5, 90.4 80.5 L86.8 79.5 C85.5 74.5, 85.2 68.5, 85.8 63.2 Z" />
      </g>

      <!-- Triceps Lateral Head (outer back upper arm) -->
      <g data-muscle="triceps_lateral">
        <path d="M25.8 64 C24 70, 23.6 76, 25 81 L28.8 80.5 C29 75, 29.2 69.5, 29.6 64 Z" />
        <path d="M94.2 64 C96 70, 96.4 76, 95 81 L91.2 80.5 C91 75, 90.8 69.5, 90.4 64 Z" />
      </g>

      <!-- Triceps Medial Head (lower back upper arm above elbow) -->
      <g data-muscle="triceps_medial">
        <path d="M25.2 79.5 L32 78.2 L31.2 87.5 C28.5 89, 25.8 88.5, 24.4 86.2 Z" />
        <path d="M94.8 79.5 L88 78.2 L88.8 87.5 C91.5 89, 94.2 88.5, 95.6 86.2 Z" />
      </g>

      <!-- Forearms -->
      <g data-muscle="forearms">
        <path d="M22.2 88 C20.2 94.5, 18.2 102.5, 17 109 L20.2 109.5 C22.5 103.5, 24.8 95.5, 26.8 88.5 Z" />
        <path d="M97.8 88 C99.8 94.5, 101.8 102.5, 103 109 L99.8 109.5 C97.5 103.5, 95.2 95.5, 93.2 88.5 Z" />
      </g>

      <!-- Glutes -->
      <g data-muscle="glutes">
        <path d="M41.5 108.5 C46.5 106.5, 55.5 107, 59 111.5 L58.8 128 C53.5 130, 44.5 129, 40.8 124.5 C39.5 119, 39.8 113, 41.5 108.5 Z" />
        <path d="M78.5 108.5 C73.5 106.5, 64.5 107, 61 111.5 L61.2 128 C66.5 130, 75.5 129, 79.2 124.5 C80.5 119, 80.2 113, 78.5 108.5 Z" />
      </g>

      <!-- Hamstrings -->
      <g data-muscle="hamstrings">
        <path d="M41.8 130.5 C46.5 132, 53.5 132, 56.8 130.5 C57.2 142, 55.5 157, 52.8 168.5 C49.2 170, 45.2 169, 43.8 166 C41.8 155, 41 142, 41.8 130.5 Z" />
        <path d="M78.2 130.5 C73.5 132, 66.5 132, 63.2 130.5 C62.8 142, 64.5 157, 67.2 168.5 C70.8 170, 74.8 169, 76.2 166 C78.2 155, 79 142, 78.2 130.5 Z" />
      </g>

      <!-- Calves (Gastrocnemius / Soleus) -->
      <g data-muscle="calves">
        <path d="M43.2 176.5 C46.8 174.5, 51.5 175.5, 53.2 181 C53.8 189.5, 51.5 198, 48.8 205 L45.8 205 C43.2 197, 42.2 186, 43.2 176.5 Z" />
        <path d="M76.8 176.5 C73.2 174.5, 68.5 175.5, 66.8 181 C66.2 189.5, 68.5 198, 71.2 205 L74.2 205 C76.8 197, 77.8 186, 76.8 176.5 Z" />
      </g>
    </g>
  `;

  function createSVG(view = 'front', primary = [], secondary = []) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 120 228');
    svg.setAttribute('class', 'anatomy-svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `${view === 'back' ? 'Back' : 'Front'} body muscle diagram`);
    svg.innerHTML = view === 'back'
      ? BASE_BODY_BACK + MUSCLES_BACK
      : BASE_BODY_FRONT + MUSCLES_FRONT;

    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const primaryCol = isLight ? '#dc3f2e' : '#ff4d3d';
    const primaryStroke = isLight ? '#a8291b' : '#ff7f73';
    const secCol = isLight ? '#d98d1a' : '#f5a623';

    // Initialize muscle opacities so inactive muscles remain clean & hidden
    const allRegions = svg.querySelectorAll('[data-muscle]');
    allRegions.forEach((node) => {
      const id = node.getAttribute('data-muscle');
      const isPrimary = primary.includes(id);
      const isSecondary = !isPrimary && secondary.includes(id);
      if (isPrimary) {
        node.setAttribute('data-role', 'primary');
        node.setAttribute('fill', primaryCol);
        node.setAttribute('fill-opacity', '0.62');
        node.setAttribute('stroke', primaryStroke);
        node.setAttribute('stroke-width', '0.5');
        node.setAttribute('stroke-opacity', '0.55');
      } else if (isSecondary) {
        node.setAttribute('data-role', 'secondary');
        node.setAttribute('fill', secCol);
        node.setAttribute('fill-opacity', '0.32');
        node.setAttribute('stroke', 'none');
      } else {
        node.setAttribute('data-role', 'none');
        node.setAttribute('fill', 'transparent');
        node.setAttribute('fill-opacity', '0');
      }
    });

    return svg;
  }

  function updatePulse(svg, activation) {
    if (!svg) return;
    const act = Math.max(0, Math.min(1, activation));
    const primaries = svg.querySelectorAll('[data-role="primary"]');
    primaries.forEach((el) => {
      const opacity = (0.34 + act * 0.64).toFixed(3);
      el.setAttribute('fill-opacity', opacity);
      if (act > 0.55) {
        el.setAttribute('filter', 'url(#muscleGlowSoft)');
      } else {
        el.removeAttribute('filter');
      }
    });

    const secondaries = svg.querySelectorAll('[data-role="secondary"]');
    secondaries.forEach((el) => {
      el.setAttribute('fill-opacity', (0.18 + act * 0.34).toFixed(3));
    });
  }

  function applyTheme(svg) {
    if (!svg) return;
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const primaryCol = isLight ? '#dc3f2e' : '#ff4d3d';
    const primaryStroke = isLight ? '#a8291b' : '#ff7f73';
    const secCol = isLight ? '#d98d1a' : '#f5a623';
    svg.querySelectorAll('[data-role="primary"]').forEach((n) => {
      n.setAttribute('fill', primaryCol);
      n.setAttribute('stroke', primaryStroke);
    });
    svg.querySelectorAll('[data-role="secondary"]').forEach((n) => {
      n.setAttribute('fill', secCol);
    });
  }

  return { createSVG, updatePulse, applyTheme };
})();
