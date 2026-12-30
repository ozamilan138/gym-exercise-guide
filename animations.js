/* Minimalist 2D articulated SVG animation engine for all 24 gym exercises.
 * Uses a 2-bone IK solver so hands and feet remain locked to equipment,
 * and paints glowing target muscle overlays directly onto the moving athlete
 * in exact sync with the rep phase and anatomical body map.
 */

const ExerciseAnimations = (() => {
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const PALETTE_LIGHT = {
    floor: '#d8d4cb',
    frame: '#6b675f',
    frameDark: '#4e4b45',
    frameLight: '#b9b5ac',
    pad: '#c7c2b7',
    padEdge: '#9b968c',
    metal: '#8e8a82',
    cable: '#56534d',
    weight: '#31343a',
    weightRim: '#5c6068',
    body: '#2a2d33',
    bodyBack: '#474b52',
    bodyLight: '#3b3f47',
    short: '#1f2226',
    head: '#2d3036',
    faceHint: '#5a5f6b',
    primary: '#dc3f2e',
    primaryCore: '#f15b48',
    secondary: '#df9a38',
    arrow: '#8d8980'
  };

  const PALETTE_DARK = {
    floor: '#282d39',
    frame: '#767f94',
    frameDark: '#555d70',
    frameLight: '#393f4f',
    pad: '#2d3240',
    padEdge: '#454c60',
    metal: '#97a0b5',
    cable: '#9aa4ba',
    weight: '#1a1d26',
    weightRim: '#4a5266',
    body: '#4f576b',
    bodyBack: '#313747',
    bodyLight: '#5c657c',
    short: '#262b38',
    head: '#555e73',
    faceHint: '#8f99b2',
    primary: '#ff4d3d',
    primaryCore: '#ff7062',
    secondary: '#f5a623',
    arrow: '#7a8399'
  };

  let C = PALETTE_DARK;
  function syncThemePalette() {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    C = isLight ? PALETTE_LIGHT : PALETTE_DARK;
  }
  syncThemePalette();

  /* ===== Math & Easing Helpers ===== */
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function easeInOut(t) {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }

  // Smooth gym rep tempo: lift (0..0.40) -> squeeze hold (0.40..0.58) -> lower (0.58..0.94) -> reset
  function repProfile(p, labels = ['LIFT', 'SQUEEZE', 'LOWER']) {
    if (p < 0.40) {
      const k = easeInOut(p / 0.40);
      return { k, act: 0.22 + k * 0.72, phase: labels[0] };
    }
    if (p < 0.58) {
      const pulse = Math.sin(((p - 0.40) / 0.18) * Math.PI);
      return { k: 1, act: 0.94 + pulse * 0.06, phase: labels[1] };
    }
    if (p < 0.94) {
      const k = 1 - easeInOut((p - 0.58) / 0.36);
      return { k, act: 0.18 + k * 0.76, phase: labels[2] };
    }
    return { k: 0, act: 0.18, phase: labels[2] };
  }

  // 2-bone inverse kinematics solver. bendDir: +1 or -1
  function ik2(p0, target, L1, L2, bendDir = 1) {
    const dx = target.x - p0.x;
    const dy = target.y - p0.y;
    const distRaw = Math.hypot(dx, dy) || 0.0001;
    const maxReach = Math.max(0.1, L1 + L2 - 0.01);
    const minReach = Math.abs(L1 - L2) + 0.01;
    const d = clamp(distRaw, minReach, maxReach);
    const cosA = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
    const baseAngle = Math.atan2(dy, dx);
    const angle = baseAngle + bendDir * Math.acos(cosA);
    return {
      mid: { x: p0.x + Math.cos(angle) * L1, y: p0.y + Math.sin(angle) * L1 },
      end: distRaw > maxReach
        ? { x: p0.x + (dx / distRaw) * maxReach, y: p0.y + (dy / distRaw) * maxReach }
        : { x: target.x, y: target.y }
    };
  }

  function pt(x, y) {
    return { x, y };
  }

  function polar(origin, len, deg) {
    const rad = (deg * Math.PI) / 180;
    return { x: origin.x + Math.cos(rad) * len, y: origin.y + Math.sin(rad) * len };
  }

  function fmt(n) {
    return n.toFixed(1);
  }

  /* ===== Minimalist Drawing Primitives ===== */
  function line(a, b, color, width, extra = '') {
    return `<line x1="${fmt(a.x)}" y1="${fmt(a.y)}" x2="${fmt(b.x)}" y2="${fmt(b.y)}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" ${extra}/>`;
  }

  function limb(a, b, width, color = C.body) {
    return line(a, b, color, width);
  }

  // Tapered anatomical segment (e.g., thigh or calf or upper arm)
  function taper(a, b, wA, wB, color = C.body) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len);
    const ny = (dx / len);
    const p1 = `${fmt(a.x + nx * wA * 0.5)},${fmt(a.y + ny * wA * 0.5)}`;
    const p2 = `${fmt(b.x + nx * wB * 0.5)},${fmt(b.y + ny * wB * 0.5)}`;
    const p3 = `${fmt(b.x - nx * wB * 0.5)},${fmt(b.y - ny * wB * 0.5)}`;
    const p4 = `${fmt(a.x - nx * wA * 0.5)},${fmt(a.y - ny * wA * 0.5)}`;
    return `<polygon points="${p1} ${p2} ${p3} ${p4}" fill="${color}" />` +
      `<circle cx="${fmt(a.x)}" cy="${fmt(a.y)}" r="${fmt(wA * 0.5)}" fill="${color}" />` +
      `<circle cx="${fmt(b.x)}" cy="${fmt(b.y)}" r="${fmt(wB * 0.5)}" fill="${color}" />`;
  }

  // Minimalist side-profile head facing +1 (right) or -1 (left)
  function headSide(pos, dir = 1, r = 10.5, rotDeg = 0, neckTo = null) {
    const neck = neckTo
      ? `<line x1="${fmt(pos.x)}" y1="${fmt(pos.y)}" x2="${fmt(neckTo.x)}" y2="${fmt(neckTo.y)}" stroke="${C.body}" stroke-width="${fmt(r * 0.72)}" stroke-linecap="round" />`
      : '';
    return neck +
      `<g transform="translate(${fmt(pos.x)},${fmt(pos.y)}) rotate(${fmt(rotDeg)})">` +
      `<ellipse cx="0" cy="0" rx="${fmt(r * 0.94)}" ry="${fmt(r * 1.05)}" fill="${C.head}" />` +
      `<path d="M${fmt(dir * r * 0.65)},${fmt(-r * 0.15)} L${fmt(dir * r * 1.12)},${fmt(r * 0.18)} L${fmt(dir * r * 0.72)},${fmt(r * 0.45)} Z" fill="${C.head}" />` +
      `<circle cx="${fmt(dir * r * 0.42)}" cy="${fmt(-r * 0.15)}" r="${fmt(r * 0.12)}" fill="${C.faceHint}" />` +
      `</g>`;
  }

  function torsoFront(cx, topY, botY, shoulderHalfW = 24, waistHalfW = 14.5, neckW = 6.5) {
    const h = botY - topY;
    return `<path d="M${fmt(cx - neckW)},${fmt(topY - 7)} ` +
      `L${fmt(cx + neckW)},${fmt(topY - 7)} ` +
      `L${fmt(cx + neckW + 2)},${fmt(topY - 1)} ` +
      `C${fmt(cx + shoulderHalfW * 0.78)},${fmt(topY)} ${fmt(cx + shoulderHalfW + 3)},${fmt(topY + h * 0.08)} ${fmt(cx + shoulderHalfW)},${fmt(topY + h * 0.25)} ` +
      `C${fmt(cx + shoulderHalfW * 0.88)},${fmt(topY + h * 0.45)} ${fmt(cx + waistHalfW + 3)},${fmt(topY + h * 0.72)} ${fmt(cx + waistHalfW + 1.5)},${fmt(botY)} ` +
      `L${fmt(cx - waistHalfW - 1.5)},${fmt(botY)} ` +
      `C${fmt(cx - waistHalfW - 3)},${fmt(topY + h * 0.72)} ${fmt(cx - shoulderHalfW * 0.88)},${fmt(topY + h * 0.45)} ${fmt(cx - shoulderHalfW)},${fmt(topY + h * 0.25)} ` +
      `C${fmt(cx - shoulderHalfW - 3)},${fmt(topY + h * 0.08)} ${fmt(cx - shoulderHalfW * 0.78)},${fmt(topY)} ${fmt(cx - neckW - 2)},${fmt(topY - 1)} Z" fill="${C.body}" />`;
  }

  function headFront(pos, r = 10.5) {
    return `<g transform="translate(${fmt(pos.x)},${fmt(pos.y)})">` +
      `<ellipse cx="0" cy="0" rx="${fmt(r * 0.9)}" ry="${fmt(r * 1.06)}" fill="${C.head}" />` +
      `<ellipse cx="${fmt(-r * 0.88)}" cy="0" rx="1.5" ry="2.8" fill="${C.head}" />` +
      `<ellipse cx="${fmt(r * 0.88)}" cy="0" rx="1.5" ry="2.8" fill="${C.head}" />` +
      `</g>`;
  }

  // Clean shoe resting on foot angle
  function shoe(ankle, dir = 1, angleDeg = 0, color = C.short) {
    return `<g transform="translate(${fmt(ankle.x)},${fmt(ankle.y)}) rotate(${fmt(angleDeg)})">` +
      `<path d="M${fmt(-dir * 4.5)},-3 L${fmt(dir * 5)},-2 L${fmt(dir * 13)},1.5 C${fmt(dir * 15)},2.5 ${fmt(dir * 14.5)},5.5 ${fmt(dir * 11)},5.5 L${fmt(-dir * 5.5)},5.5 C${fmt(-dir * 7.2)},5.5 ${fmt(-dir * 7.2)},-1.5 ${fmt(-dir * 4.5)},-3 Z" fill="${color}" />` +
      `</g>`;
  }

  // Glowing target muscle belly placed geometrically between points a and b, offset perpendicular by sideOffset
  function muscleGlow(a, b, tStart, tEnd, sideOffset, thickness, act, role = 'primary') {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;

    const p1x = a.x + dx * tStart + nx * sideOffset;
    const p1y = a.y + dy * tStart + ny * sideOffset;
    const p2x = a.x + dx * tEnd + nx * sideOffset;
    const p2y = a.y + dy * tEnd + ny * sideOffset;
    const mx = (p1x + p2x) * 0.5 + nx * (sideOffset >= 0 ? 1 : -1) * (1.2 + act * 1.8);
    const my = (p1y + p2y) * 0.5 + ny * (sideOffset >= 0 ? 1 : -1) * (1.2 + act * 1.8);

    const isPrimary = role === 'primary';
    const color = isPrimary ? C.primary : C.secondary;
    const op = isPrimary ? (0.34 + act * 0.64) : (0.18 + act * 0.34);
    const w = thickness * (0.86 + act * 0.28);
    const filter = isPrimary && act > 0.45 ? ' filter="url(#muscleGlow)"' : '';

    return `<path d="M${fmt(p1x)},${fmt(p1y)} Q${fmt(mx)},${fmt(my)} ${fmt(p2x)},${fmt(p2y)}" ` +
      `fill="none" stroke="${color}" stroke-width="${fmt(w)}" stroke-linecap="round" opacity="${op.toFixed(3)}"${filter} />`;
  }

  // Glowing muscle ellipse at a point
  function muscleSpot(x, y, rx, ry, rotDeg, act, role = 'primary') {
    const isPrimary = role === 'primary';
    const color = isPrimary ? C.primary : C.secondary;
    const op = isPrimary ? (0.34 + act * 0.64) : (0.18 + act * 0.32);
    const s = 0.88 + act * 0.22;
    const filter = isPrimary && act > 0.45 ? ' filter="url(#muscleGlow)"' : '';
    return `<ellipse cx="${fmt(x)}" cy="${fmt(y)}" rx="${fmt(rx * s)}" ry="${fmt(ry * s)}" ` +
      `transform="rotate(${fmt(rotDeg)} ${fmt(x)} ${fmt(y)})" fill="${color}" opacity="${op.toFixed(3)}"${filter} />`;
  }

  // Subtle floor line
  function floor(y = 186, x1 = 18, x2 = 262) {
    return `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${C.floor}" stroke-width="2" stroke-linecap="round" />`;
  }

  // Motion path arrow (dashed line + small triangle head)
  function motionArrow(a, b, opacity = 0.55) {
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    const hl = 5.5;
    const p1 = { x: b.x - hl * Math.cos(ang - 0.55), y: b.y - hl * Math.sin(ang - 0.55) };
    const p2 = { x: b.x - hl * Math.cos(ang + 0.55), y: b.y - hl * Math.sin(ang + 0.55) };
    return `<g opacity="${opacity.toFixed(2)}">` +
      `<line x1="${fmt(a.x)}" y1="${fmt(a.y)}" x2="${fmt(b.x)}" y2="${fmt(b.y)}" stroke="${C.arrow}" stroke-width="1.4" stroke-dasharray="3.5 3.5" stroke-linecap="round" />` +
      `<polygon points="${fmt(b.x)},${fmt(b.y)} ${fmt(p1.x)},${fmt(p1.y)} ${fmt(p2.x)},${fmt(p2.y)}" fill="${C.arrow}" />` +
      `</g>`;
  }

  function barbellSide(pos, plateR = 17) {
    return `<g>` +
      `<circle cx="${fmt(pos.x)}" cy="${fmt(pos.y)}" r="${plateR}" fill="${C.weight}" stroke="${C.weightRim}" stroke-width="2" />` +
      `<circle cx="${fmt(pos.x)}" cy="${fmt(pos.y)}" r="${fmt(plateR * 0.45)}" fill="none" stroke="${C.weightRim}" stroke-width="1.2" />` +
      `<circle cx="${fmt(pos.x)}" cy="${fmt(pos.y)}" r="3.4" fill="${C.metal}" />` +
      `</g>`;
  }

  function dumbbellSide(pos, rotDeg = 0, len = 18, plateH = 12) {
    return `<g transform="translate(${fmt(pos.x)},${fmt(pos.y)}) rotate(${fmt(rotDeg)})">` +
      `<rect x="${fmt(-len / 2)}" y="-2" width="${fmt(len)}" height="4" rx="1.5" fill="${C.metal}" />` +
      `<rect x="${fmt(-len / 2 - 4)}" y="${fmt(-plateH / 2)}" width="5" height="${plateH}" rx="2" fill="${C.weight}" />` +
      `<rect x="${fmt(len / 2 - 1)}" y="${fmt(-plateH / 2)}" width="5" height="${plateH}" rx="2" fill="${C.weight}" />` +
      `</g>`;
  }

  function cableColumn(x, topY = 22, botY = 186, pulleyY = 30) {
    return `<g>` +
      `<rect x="${fmt(x - 6)}" y="${topY}" width="12" height="${fmt(botY - topY)}" rx="3" fill="${C.frameLight}" stroke="${C.frame}" stroke-width="1.2" />` +
      `<rect x="${fmt(x - 16)}" y="${fmt(botY - 6)}" width="32" height="6" rx="2" fill="${C.frame}" />` +
      `<circle cx="${fmt(x + 8)}" cy="${pulleyY}" r="5.5" fill="${C.frameDark}" stroke="${C.frameLight}" stroke-width="1.5" />` +
      `</g>`;
  }

  /* =====================================================================
   * 24 EXERCISE SCENE RENDERERS (ViewBox 0 0 280 210)
   * Each returns { html, activation, phase }
   * ===================================================================== */
  const SCENES = {
    /* 1. Overhead dumbbell extension (Triceps - Long head) */
    'overhead-db-ext'(p) {
      const { k, act, phase } = repProfile(p, ['EXTEND', 'SQUEEZE', 'LOWER']);
      const hip = pt(138, 122);
      const shoulder = pt(138, 79);
      const head = pt(142, 62);
      const elbow = pt(136, 47);
      const wristAngle = lerp(-205, -88, k); // behind head -> straight up
      const hand = polar(elbow, 26, wristAngle);

      const dbRot = wristAngle + 90;
      const html = `
        ${floor(188)}
        ${motionArrow(pt(102, 54), pt(118, 24), 0.52)}
        <!-- Back arm & leg -->
        ${taper(hip, pt(134, 155), 14.5, 10.8, C.bodyBack)}
        ${taper(pt(134, 155), pt(132, 182), 10.2, 6.8, C.bodyBack)}
        ${shoe(pt(132, 182), 1, 0, C.bodyBack)}
        <!-- Torso & front leg -->
        ${taper(hip, pt(139, 155), 15.5, 11.2, C.body)}
        ${taper(pt(139, 155), pt(140, 182), 10.6, 7, C.body)}
        ${shoe(pt(140, 182), 1)}
        ${taper(hip, shoulder, 17.5, 20.5, C.body)}
        ${muscleSpot(138, 104, 4.6, 10, 0, act * 0.42, 'secondary')}
        ${headSide(head, 1, 9.6, 0, shoulder)}
        <!-- Active overhead arm -->
        ${taper(shoulder, elbow, 10.8, 8.6, C.body)}
        ${muscleGlow(shoulder, elbow, 0.14, 0.86, 5.2, 6.8, act, 'primary')}
        ${dumbbellSide(hand, dbRot, 16, 13)}
        ${taper(elbow, hand, 8, 6.2, C.body)}
        <circle cx="${fmt(hand.x)}" cy="${fmt(hand.y)}" r="4" fill="${C.body}" />
      `;
      return { html, activation: act, phase };
    },

    /* 2. Straight-bar pushdown (Triceps - Lateral head) */
    'straight-bar-pushdown'(p) {
      const { k, act, phase } = repProfile(p, ['PUSH', 'SQUEEZE', 'RETURN']);
      const pulley = pt(194, 30);
      const hip = pt(124, 115);
      const shoulder = pt(128, 66);
      const head = pt(133, 47);
      const elbow = pt(131, 98);
      const handAng = lerp(-24, 72, k); // chest level -> thigh lockout
      const hand = polar(elbow, 31, handAng);
      const barStart = pt(hand.x - 4, hand.y);
      const barEnd = pt(hand.x + 8, hand.y);

      const html = `
        ${floor(186)}
        ${cableColumn(202, 18, 186, 30)}
        ${line(pulley, pt(hand.x + 2, hand.y), C.cable, 1.7)}
        ${motionArrow(pt(175, 86), pt(175, 124), 0.55)}
        <!-- Legs -->
        ${taper(hip, pt(118, 150), 15, 11, C.bodyBack)}
        ${taper(pt(118, 150), pt(116, 180), 10.5, 7, C.bodyBack)}
        ${shoe(pt(116, 180), 1, 0, C.bodyBack)}
        ${taper(hip, pt(128, 150), 16, 11.5, C.body)}
        ${taper(pt(128, 150), pt(130, 180), 11, 7.2, C.body)}
        ${shoe(pt(130, 180), 1)}
        <!-- Torso & head -->
        ${taper(hip, shoulder, 18, 21, C.body)}
        ${headSide(head, 1, 10, 6)}
        <!-- Straight bar -->
        ${line(barStart, barEnd, C.weight, 5.2)}
        <!-- Arm -->
        ${taper(shoulder, elbow, 11.5, 9, C.body)}
        ${muscleGlow(shoulder, elbow, 0.25, 0.78, 5.2, 6.2, act, 'primary')}
        ${taper(elbow, hand, 8.5, 6.6, C.body)}
        <circle cx="${fmt(hand.x)}" cy="${fmt(hand.y)}" r="4" fill="${C.body}" />
      `;
      return { html, activation: act, phase };
    },

    /* 3. Rope pushdown (Triceps - Medial head) — front-3/4 view showing rope flare! */
    'rope-pushdown'(p) {
      const { k, act, phase } = repProfile(p, ['FLARE', 'SQUEEZE', 'RETURN']);
      const pulley = pt(140, 26);
      const shL = pt(118, 66);
      const shR = pt(162, 66);
      const elL = pt(113, 98);
      const elR = pt(167, 98);
      // Hands start close near chest & flare wide beside hips!
      const hY = lerp(86, 127, k);
      const hSpread = lerp(10, 35, k);
      const handL = pt(140 - hSpread, hY);
      const handR = pt(140 + hSpread, hY);
      const ropeSplit = pt(140, hY - lerp(12, 22, k));

      const html = `
        ${floor(186)}
        <!-- Overhead pulley mount -->
        <line x1="140" y1="8" x2="140" y2="20" stroke="${C.frame}" stroke-width="4" />
        <rect x="128" y="12" width="24" height="8" rx="2.5" fill="${C.frame}" />
        <circle cx="140" cy="24" r="5" fill="${C.frameDark}" stroke="${C.frameLight}" stroke-width="1.5" />
        ${line(pulley, ropeSplit, C.cable, 1.8)}
        <!-- Sculpted torso & legs -->
        ${taper(pt(130, 118), pt(124, 180), 15, 9.5, C.body)}
        ${taper(pt(150, 118), pt(156, 180), 15, 9.5, C.body)}
        <rect x="116" y="177" width="14" height="7" rx="3" fill="${C.short}" />
        <rect x="150" y="177" width="14" height="7" rx="3" fill="${C.short}" />
        ${torsoFront(140, 61, 120, 23, 14, 6)}
        ${headFront(pt(140, 42), 10.2)}
        <!-- Arms -->
        ${taper(shL, elL, 11.5, 9.2, C.body)}
        ${taper(shR, elR, 11.5, 9.2, C.body)}
        <!-- Medial head highlight (lower outer/back upper arm above elbow) -->
        ${muscleGlow(shL, elL, 0.45, 0.94, 5.2, 6.2, act, 'primary')}
        ${muscleGlow(shR, elR, 0.45, 0.94, -5.2, 6.2, act, 'primary')}
        ${taper(elL, handL, 8.6, 6.6, C.body)}
        ${taper(elR, handR, 8.6, 6.6, C.body)}
        <!-- Rope V attachment -->
        ${line(ropeSplit, handL, C.weight, 4.2)}
        ${line(ropeSplit, handR, C.weight, 4.2)}
        <circle cx="${fmt(handL.x)}" cy="${fmt(handL.y)}" r="4.8" fill="${C.weight}" />
        <circle cx="${fmt(handR.x)}" cy="${fmt(handR.y)}" r="4.8" fill="${C.weight}" />
        ${motionArrow(pt(118, 136), pt(98, 136), 0.55)}
        ${motionArrow(pt(162, 136), pt(182, 136), 0.55)}
      `;
      return { html, activation: act, phase };
    },

    /* 4. Captain's chair raises (Abs - Lower abs) */
    'captains-chair'(p) {
      const { k, act, phase } = repProfile(p, ['TUCK', 'SQUEEZE', 'LOWER']);
      const shoulder = pt(124, 68);
      const hip = pt(128, lerp(112, 108, k));
      const head = pt(128, 47);
      const elbow = pt(132, 91);
      const hand = pt(160, 88);
      const thighAng = lerp(90, -14, k); // hanging down -> curled above horizontal
      const knee = polar(hip, 36, thighAng);
      const ankle = polar(knee, 34, lerp(92, 66, k));

      const html = `
        ${floor(186)}
        <!-- Captain's chair frame -->
        <line x1="102" y1="36" x2="102" y2="186" stroke="${C.frame}" stroke-width="5.5" stroke-linecap="round" />
        <line x1="92" y1="186" x2="178" y2="186" stroke="${C.frameDark}" stroke-width="5.5" stroke-linecap="round" />
        <line x1="102" y1="98" x2="162" y2="98" stroke="${C.frame}" stroke-width="4.5" stroke-linecap="round" />
        <line x1="158" y1="96" x2="158" y2="79" stroke="${C.frameDark}" stroke-width="3.5" stroke-linecap="round" />
        <!-- Pads -->
        <rect x="106" y="59" width="10" height="54" rx="4" fill="${C.pad}" stroke="${C.padEdge}" stroke-width="1.2" />
        <rect x="122" y="92" width="38" height="8" rx="3.5" fill="${C.pad}" stroke="${C.padEdge}" stroke-width="1.2" />
        ${motionArrow(pt(166, 134), pt(178, 102), 0.55)}
        <!-- Athlete -->
        ${taper(hip, shoulder, 18, 20, C.body)}
        ${headSide(head, 1, 9.8)}
        <!-- Lower abs highlight right below navel -->
        ${muscleSpot(hip.x + 8.5, hip.y - 9, 4.5, 9.5, -10 * k, act, 'primary')}
        ${muscleSpot(hip.x + 7.5, hip.y - 24, 3.6, 7.5, 0, act * 0.45, 'secondary')}
        <!-- Legs -->
        ${taper(hip, knee, 14.5, 11.5, C.bodyBack)}
        ${taper(knee, ankle, 10.5, 7, C.bodyBack)}
        ${shoe(ankle, 1, lerp(15, 0, k), C.bodyBack)}
        ${taper(pt(hip.x + 2, hip.y), pt(knee.x + 2, knee.y), 15, 11.8, C.body)}
        ${taper(pt(knee.x + 2, knee.y), pt(ankle.x + 2, ankle.y), 10.8, 7.2, C.body)}
        ${shoe(pt(ankle.x + 2, ankle.y), 1, lerp(15, 0, k))}
        <!-- Forearm resting on pad -->
        ${taper(shoulder, elbow, 10.5, 8.2, C.body)}
        ${taper(elbow, hand, 8, 6.2, C.body)}
      `;
      return { html, activation: act, phase };
    },

    /* 5. Plank (Abs - Middle / core) — isometric hold with calm breathing brace wave */
    'plank'(p) {
      const wave = 0.5 + 0.5 * Math.sin(p * Math.PI * 2);
      const act = 0.68 + wave * 0.32;
      const braceLift = wave * 1.4;
      const ankle = pt(56, 152);
      const knee = pt(102, 134);
      const hip = pt(142, 118 - braceLift);
      const shoulder = pt(196, 114 - braceLift * 0.5);
      const head = pt(219, 110 - braceLift * 0.5);
      const elbow = pt(194, 156);
      const hand = pt(222, 156);

      const html = `
        ${floor(164)}
        <!-- Exercise mat -->
        <rect x="34" y="158" width="212" height="5" rx="2.5" fill="${C.pad}" stroke="${C.padEdge}" stroke-width="1" />
        <!-- Isometric brace ring around mid-core -->
        <circle cx="${fmt(168)}" cy="${fmt(124 - braceLift)}" r="${fmt(13 + wave * 6)}" fill="none" stroke="${C.primary}" stroke-width="1.3" opacity="${(0.45 - wave * 0.25).toFixed(2)}" />
        <!-- Straight body line hint -->
        <line x1="56" y1="146" x2="218" y2="104" stroke="${C.arrow}" stroke-width="1" stroke-dasharray="3 4" opacity="0.45" />
        <!-- Legs & torso -->
        ${taper(hip, knee, 14.5, 11.2, C.body)}
        ${taper(knee, ankle, 10.8, 7, C.body)}
        <path d="M51,150 L56,158 L65,158 L62,149 Z" fill="${C.short}" />
        ${taper(hip, shoulder, 18.5, 20.5, C.body)}
        <!-- Glowing middle abs / core band -->
        ${muscleGlow(hip, shoulder, 0.22, 0.72, -8.5, 7.2, act, 'primary')}
        ${muscleGlow(hip, shoulder, 0.08, 0.22, -7.8, 5.2, act * 0.55, 'secondary')}
        ${headSide(head, 1, 9.6, 20)}
        <!-- Supporting forearm -->
        ${taper(shoulder, elbow, 10.8, 8.2, C.body)}
        ${taper(elbow, hand, 8, 6.2, C.body)}
      `;
      return { html, activation: act, phase: 'BRACE' };
    },

    /* 6. Decline crunch (Abs - Upper abs) */
    'decline-crunch'(p) {
      const { k, act, phase } = repProfile(p, ['CRUNCH', 'SQUEEZE', 'LOWER']);
      const hip = pt(154, 114);
      const knee = pt(186, 86);
      const ankle = pt(208, 122);
      // In SVG (+Y down): 155 deg = down-left lying on bench -> 238 deg = up-left crunched!
      const torsoAng = lerp(155, 248, k);
      const shoulder = polar(hip, 48, torsoAng);
      const head = polar(shoulder, 18, torsoAng + 18 * k);
      const elbow = pt(shoulder.x + lerp(4, 18, k), shoulder.y + lerp(-12, -2, k));
      const temple = pt(head.x + 2, head.y - 2);

      const html = `
        ${floor(186)}
        <!-- Decline bench frame -->
        <line x1="78" y1="158" x2="78" y2="186" stroke="${C.frameDark}" stroke-width="5" stroke-linecap="round" />
        <line x1="176" y1="112" x2="176" y2="186" stroke="${C.frame}" stroke-width="5" stroke-linecap="round" />
        <line x1="68" y1="158" x2="182" y2="105" stroke="${C.padEdge}" stroke-width="11" stroke-linecap="round" />
        <line x1="68" y1="156" x2="182" y2="103" stroke="${C.pad}" stroke-width="7.5" stroke-linecap="round" />
        <!-- Foot roller tower -->
        <line x1="184" y1="106" x2="212" y2="122" stroke="${C.frame}" stroke-width="4" stroke-linecap="round" />
        <circle cx="192" cy="84" r="6.5" fill="${C.weight}" />
        <circle cx="215" cy="120" r="6.5" fill="${C.weight}" />
        ${motionArrow(pt(94, 102), pt(124, 58), 0.55)}
        <!-- Legs locked over bench -->
        ${taper(hip, knee, 15.5, 12, C.body)}
        ${taper(knee, ankle, 11.2, 7.2, C.body)}
        ${shoe(ankle, 1, 25)}
        <!-- Torso curling smoothly UPWARD toward knees -->
        ${taper(hip, shoulder, 18, 20, C.body)}
        <!-- Upper abs glowing bright on front/top surface of torso -->
        ${muscleGlow(hip, shoulder, 0.44, 0.86, 8.2, 7.6, act, 'primary')}
        ${muscleGlow(hip, shoulder, 0.16, 0.44, 7.8, 5.2, act * 0.48, 'secondary')}
        ${headSide(head, 1, 9.6, torsoAng - 245, shoulder)}
        <!-- Arms beside temples -->
        ${taper(shoulder, elbow, 9.8, 7.5, C.body)}
        ${taper(elbow, temple, 7.2, 5.6, C.body)}
      `;
      return { html, activation: act, phase };
    },

    /* 7. Cable woodchoppers (Abs - Obliques) */
    'cable-woodchoppers'(p) {
      const { k, act, phase } = repProfile(p, ['CHOP', 'SQUEEZE', 'RETURN']);
      const pulley = pt(46, 30);
      const pelvis = pt(154, 118);
      const shCenter = pt(154 + lerp(-4, 6, k), 69);
      const twist = lerp(-16, 18, k);
      const shL = pt(shCenter.x - 19 + twist * 0.25, shCenter.y);
      const shR = pt(shCenter.x + 19 - twist * 0.25, shCenter.y);
      // Hands sweep diagonally from high-left to low-right!
      const handle = pt(lerp(98, 202, k), lerp(48, 128, k));

      const html = `
        ${floor(186)}
        ${cableColumn(38, 16, 186, 30)}
        ${line(pulley, handle, C.cable, 1.7)}
        ${motionArrow(pt(112, 56), pt(194, 116), 0.52)}
        <!-- Athletic stance legs -->
        ${taper(pt(142, 118), pt(124, 180), 15.5, 9.5, C.body)}
        ${taper(pt(166, 118), pt(186, 180), 15.5, 9.5, C.body)}
        <rect x="114" y="177" width="16" height="7" rx="3" fill="${C.short}" />
        <rect x="179" y="177" width="16" height="7" rx="3" fill="${C.short}" />
        <!-- Torso -->
        ${torsoFront(154 + lerp(-2, 3, k), 66, 120, 22, 14.5, 6)}
        <!-- Obliques glowing strongly on diagonal side -->
        ${muscleSpot(163 + twist * 0.15, 100, 6.2, 14, -14 + k * 24, act, 'primary')}
        ${muscleSpot(145 + twist * 0.15, 100, 4.4, 11, -10 + k * 14, act * 0.55, 'secondary')}
        ${headFront(pt(shCenter.x + twist * 0.18, 46), 10.2)}
        <!-- Arms straight holding handle -->
        ${taper(shL, handle, 10.2, 6.8, C.bodyBack)}
        ${taper(shR, handle, 10.6, 7, C.body)}
        <circle cx="${fmt(handle.x)}" cy="${fmt(handle.y)}" r="5" fill="${C.weight}" />
      `;
      return { html, activation: act, phase };
    },

    /* 8. Incline bench press (Chest - Upper chest) */
    'incline-bench-press'(p) {
      const { k, act, phase } = repProfile(p, ['PRESS', 'SQUEEZE', 'LOWER']);
      const hip = pt(124, 134);
      const shoulder = pt(96, 94);
      const head = pt(82, 76);
      const knee = pt(164, 134);
      const ankle = pt(176, 178);
      const bar = pt(lerp(105, 104, k), lerp(82, 34, k));
      const armIK = ik2(shoulder, bar, 33, 30, 1);

      const html = `
        ${floor(186)}
        <!-- Incline bench -->
        <line x1="80" y1="120" x2="80" y2="186" stroke="${C.frame}" stroke-width="5" stroke-linecap="round" />
        <line x1="146" y1="148" x2="146" y2="186" stroke="${C.frame}" stroke-width="5" stroke-linecap="round" />
        <line x1="68" y1="78" x2="120" y2="146" stroke="${C.padEdge}" stroke-width="11" stroke-linecap="round" />
        <line x1="68" y1="76" x2="120" y2="144" stroke="${C.pad}" stroke-width="7.5" stroke-linecap="round" />
        <line x1="124" y1="146" x2="158" y2="146" stroke="${C.padEdge}" stroke-width="10" stroke-linecap="round" />
        <!-- Rack upright -->
        <line x1="58" y1="36" x2="58" y2="186" stroke="${C.frameLight}" stroke-width="4" stroke-linecap="round" />
        ${motionArrow(pt(138, 78), pt(138, 34), 0.52)}
        <!-- Legs -->
        ${taper(hip, knee, 15.5, 12, C.body)}
        ${taper(knee, ankle, 11, 7.2, C.body)}
        ${shoe(ankle, 1)}
        <!-- Torso inclined -->
        ${taper(hip, shoulder, 18.5, 21.5, C.body)}
        <!-- Upper chest (clavicular zone) glowing bright below collarbone -->
        ${muscleSpot(shoulder.x + 12, shoulder.y + 4, 10.5, 5.6, -48, act, 'primary')}
        ${muscleSpot(shoulder.x + 3, shoulder.y - 4, 5.2, 4.4, 0, act * 0.48, 'secondary')}
        ${headSide(head, 1, 9.6, -40, shoulder)}
        <!-- Pressing arm + barbell -->
        ${taper(shoulder, armIK.mid, 11, 8.8, C.body)}
        ${taper(armIK.mid, armIK.end, 8.4, 6.6, C.body)}
        ${barbellSide(bar, 17)}
      `;
      return { html, activation: act, phase };
    },

    /* 9. Flat bench press (Chest - Middle chest) */
    'flat-bench-press'(p) {
      const { k, act, phase } = repProfile(p, ['PRESS', 'SQUEEZE', 'LOWER']);
      const hip = pt(138, 128);
      const shoulder = pt(82, 124);
      const head = pt(60, 123);
      const knee = pt(178, 132);
      const ankle = pt(186, 178);
      // Slight J-curve press!
      const bar = pt(lerp(94, 86, k), lerp(112, 60, k));
      const armIK = ik2(shoulder, bar, 33, 31, 1);

      const html = `
        ${floor(186)}
        <!-- Flat bench -->
        <line x1="66" y1="138" x2="66" y2="186" stroke="${C.frame}" stroke-width="5" stroke-linecap="round" />
        <line x1="154" y1="138" x2="154" y2="186" stroke="${C.frame}" stroke-width="5" stroke-linecap="round" />
        <line x1="44" y1="138" x2="168" y2="138" stroke="${C.padEdge}" stroke-width="11" stroke-linecap="round" />
        <line x1="44" y1="136" x2="168" y2="136" stroke="${C.pad}" stroke-width="7.5" stroke-linecap="round" />
        ${motionArrow(pt(132, 106), pt(124, 60), 0.52)}
        <!-- Legs -->
        ${taper(hip, knee, 15.5, 12, C.body)}
        ${taper(knee, ankle, 11, 7.2, C.body)}
        ${shoe(ankle, 1)}
        <!-- Torso flat -->
        ${taper(hip, shoulder, 18.5, 21.5, C.body)}
        <!-- Middle chest glowing bright -->
        ${muscleSpot(98, 117, 11.5, 6.2, -3, act, 'primary')}
        ${headSide(head, 1, 9.6, -88, shoulder)}
        <!-- Pressing arm + barbell -->
        ${taper(shoulder, armIK.mid, 11, 8.8, C.body)}
        ${taper(armIK.mid, armIK.end, 8.4, 6.6, C.body)}
        ${barbellSide(bar, 17)}
      `;
      return { html, activation: act, phase };
    },

    /* 10. Cable fly high-to-low (Chest - Lower chest) */
    'cable-fly-high-low'(p) {
      const { k, act, phase } = repProfile(p, ['FLY', 'SQUEEZE', 'OPEN']);
      const pulL = pt(30, 30);
      const pulR = pt(250, 30);
      const shL = pt(118, 66);
      const shR = pt(162, 66);
      // Wide high arms sweep smoothly downward and inward to meet low!
      const hY = lerp(66, 119, k);
      const hSpread = lerp(66, 10, k);
      const handL = pt(140 - hSpread, hY);
      const handR = pt(140 + hSpread, hY);
      const elL = pt(lerp(88, 116, k), lerp(68, 104, k));
      const elR = pt(lerp(192, 164, k), lerp(68, 104, k));

      const html = `
        ${floor(186)}
        ${cableColumn(22, 16, 186, 30)}
        ${cableColumn(258, 16, 186, 30)}
        ${line(pulL, handL, C.cable, 1.5)}
        ${line(pulR, handR, C.cable, 1.5)}
        ${motionArrow(pt(76, 86), pt(116, 114), 0.5)}
        ${motionArrow(pt(204, 86), pt(164, 114), 0.5)}
        <!-- Legs -->
        ${taper(pt(129, 120), pt(124, 180), 15.5, 9.5, C.body)}
        ${taper(pt(151, 120), pt(156, 180), 15.5, 9.5, C.body)}
        <rect x="115" y="177" width="16" height="7" rx="3" fill="${C.short}" />
        <rect x="149" y="177" width="16" height="7" rx="3" fill="${C.short}" />
        <!-- Sculpted front torso -->
        ${torsoFront(140, 62, 120, 23, 14, 6)}
        <!-- Lower chest glowing brightly -->
        ${muscleSpot(131, 86, 9.5, 5, 16, act, 'primary')}
        ${muscleSpot(149, 86, 9.5, 5, -16, act, 'primary')}
        ${muscleSpot(140, 76, 16, 4.4, 0, act * 0.42, 'secondary')}
        ${headFront(pt(140, 44), 10.2)}
        <!-- Sweeping arms -->
        ${taper(shL, elL, 11, 8.8, C.body)}
        ${taper(elL, handL, 8.2, 6.2, C.body)}
        ${taper(shR, elR, 11, 8.8, C.body)}
        ${taper(elR, handR, 8.2, 6.2, C.body)}
        <circle cx="${fmt(handL.x)}" cy="${fmt(handL.y)}" r="4.4" fill="${C.weight}" />
        <circle cx="${fmt(handR.x)}" cy="${fmt(handR.y)}" r="4.4" fill="${C.weight}" />
      `;
      return { html, activation: act, phase };
    },

    /* 11. Cable face pull (Back - Upper back) */
    'cable-face-pull'(p) {
      const { k, act, phase } = repProfile(p, ['PULL', 'SQUEEZE', 'RETURN']);
      const pulley = pt(202, 54);
      const hip = pt(118, 116);
      const shoulder = pt(113, 68);
      const head = pt(118, 48);
      const elbow = pt(lerp(144, 90, k), lerp(64, 58, k));
      const hand = pt(lerp(174, 116, k), lerp(60, 42, k));

      const html = `
        ${floor(186)}
        ${cableColumn(210, 18, 186, 54)}
        ${line(pulley, pt(hand.x + 6, hand.y + 4), C.cable, 1.7)}
        ${motionArrow(pt(170, 40), pt(132, 34), 0.55)}
        <!-- Staggered athletic stance -->
        ${taper(hip, pt(102, 150), 15, 11, C.bodyBack)}
        ${taper(pt(102, 150), pt(96, 180), 10.5, 7, C.bodyBack)}
        ${shoe(pt(96, 180), 1, 0, C.bodyBack)}
        ${taper(hip, pt(128, 150), 16, 11.5, C.body)}
        ${taper(pt(128, 150), pt(132, 180), 11, 7.2, C.body)}
        ${shoe(pt(132, 180), 1)}
        <!-- Torso leaning slightly back for balance -->
        ${taper(hip, shoulder, 18, 21, C.body)}
        <!-- Upper back & rear delt glowing bright -->
        ${muscleSpot(106, 67, 8.8, 7.2, -18, act, 'primary')}
        ${muscleSpot(113, 62, 6, 4.8, 0, act * 0.55, 'secondary')}
        ${headSide(head, 1, 9.8)}
        <!-- Rope & pulling arm with high elbow external rotation -->
        ${taper(shoulder, elbow, 10.8, 8.5, C.body)}
        ${taper(elbow, hand, 8.2, 6.2, C.body)}
        <circle cx="${fmt(hand.x)}" cy="${fmt(hand.y)}" r="4.5" fill="${C.weight}" />
      `;
      return { html, activation: act, phase };
    },

    /* 12. Pull-ups (Back - Lats) — BACK VIEW so wide lats flare unmistakably! */
    'pull-ups'(p) {
      const { k, act, phase } = repProfile(p, ['PULL UP', 'HOLD', 'LOWER']);
      const barY = 30;
      const bodyLift = lerp(0, 42, k);
      const shoulderY = 92 - bodyLift;
      const hipY = 140 - bodyLift;
      const headY = 72 - bodyLift;
      const handL = pt(102, barY + 2);
      const handR = pt(178, barY + 2);
      const shL = pt(118, shoulderY);
      const shR = pt(162, shoulderY);
      const armL = ik2(shL, handL, 34, 34, -1);
      const armR = ik2(shR, handR, 34, 34, 1);
      const kneeBend = lerp(0, 14, k);

      const html = `
        <!-- Overhead pull-up frame -->
        <line x1="58" y1="22" x2="58" y2="196" stroke="${C.frameLight}" stroke-width="4.5" />
        <line x1="222" y1="22" x2="222" y2="196" stroke="${C.frameLight}" stroke-width="4.5" />
        <line x1="52" y1="${barY}" x2="228" y2="${barY}" stroke="${C.frameDark}" stroke-width="6.5" stroke-linecap="round" />
        ${motionArrow(pt(208, 128), pt(208, 76), 0.55)}
        <!-- Legs from back -->
        ${taper(pt(131, hipY), pt(130 - kneeBend * 0.4, hipY + 34), 14.5, 10.5, C.body)}
        ${taper(pt(130 - kneeBend * 0.4, hipY + 34), pt(134, hipY + 58 - kneeBend * 0.5), 10, 7, C.bodyBack)}
        ${taper(pt(149, hipY), pt(150 + kneeBend * 0.4, hipY + 34), 14.5, 10.5, C.body)}
        ${taper(pt(150 + kneeBend * 0.4, hipY + 34), pt(146, hipY + 58 - kneeBend * 0.5), 10, 7, C.bodyBack)}
        <!-- Wide V-taper sculpted back torso -->
        ${torsoFront(140, shoulderY, hipY, 26, 14.5, 6.2)}
        <!-- Bilateral wide lats wings glowing bright! -->
        <path d="M115,${fmt(shoulderY + 10)} L137,${fmt(shoulderY + 24)} L128,${fmt(hipY - 4)} C120,${fmt(hipY - 12)} 115,${fmt(shoulderY + 22)} 115,${fmt(shoulderY + 10)} Z" fill="${C.primary}" opacity="${(0.36 + act * 0.62).toFixed(3)}"${act > 0.45 ? ' filter="url(#muscleGlow)"' : ''} />
        <path d="M165,${fmt(shoulderY + 10)} L143,${fmt(shoulderY + 24)} L152,${fmt(hipY - 4)} C160,${fmt(hipY - 12)} 165,${fmt(shoulderY + 22)} 165,${fmt(shoulderY + 10)} Z" fill="${C.primary}" opacity="${(0.36 + act * 0.62).toFixed(3)}"${act > 0.45 ? ' filter="url(#muscleGlow)"' : ''} />
        <!-- Subtle spine center line -->
        <line x1="140" y1="${fmt(shoulderY)}" x2="140" y2="${fmt(hipY - 4)}" stroke="${C.faceHint}" stroke-width="1.2" opacity="0.6" />
        ${headFront(pt(140, headY), 10.2)}
        <!-- Arms locked onto overhead bar -->
        ${taper(shL, armL.mid, 11.2, 8.8, C.body)}
        ${taper(armL.mid, armL.end, 8.4, 6.4, C.body)}
        ${taper(shR, armR.mid, 11.2, 8.8, C.body)}
        ${taper(armR.mid, armR.end, 8.4, 6.4, C.body)}
      `;
      return { html, activation: act, phase };
    },

    /* 13. Seated cable row (Back - Middle back) */
    'seated-cable-row'(p) {
      const { k, act, phase } = repProfile(p, ['ROW', 'SQUEEZE', 'EXTEND']);
      const pulley = pt(214, 118);
      const hip = pt(102, 126);
      const torsoLean = lerp(10, -6, k); // slight forward reach -> tall upright finish
      const shoulder = polar(hip, 48, -90 + torsoLean);
      const head = polar(shoulder, 18, -90 + torsoLean * 0.6);
      const knee = pt(146, 122);
      const ankle = pt(186, 134);
      const handle = pt(lerp(168, 108, k), lerp(112, 112, k));
      const elbow = pt(lerp(132, 74, k), lerp(102, 108, k));

      const html = `
        ${floor(186)}
        ${cableColumn(222, 42, 186, 118)}
        <!-- Seated bench + angled footplates -->
        <line x1="66" y1="142" x2="66" y2="186" stroke="${C.frame}" stroke-width="5" />
        <line x1="138" y1="142" x2="138" y2="186" stroke="${C.frame}" stroke-width="5" />
        <rect x="52" y="136" width="102" height="9" rx="4" fill="${C.pad}" stroke="${C.padEdge}" stroke-width="1.2" />
        <line x1="184" y1="148" x2="202" y2="112" stroke="${C.frameDark}" stroke-width="5" stroke-linecap="round" />
        ${line(pulley, handle, C.cable, 1.7)}
        ${motionArrow(pt(164, 92), pt(120, 92), 0.55)}
        <!-- Legs -->
        ${taper(hip, knee, 15.5, 11.8, C.body)}
        ${taper(knee, ankle, 10.8, 7.2, C.body)}
        ${shoe(ankle, 1, -60)}
        <!-- Torso -->
        ${taper(hip, shoulder, 18.5, 21, C.body)}
        <!-- Middle back glow -->
        ${muscleGlow(hip, shoulder, 0.38, 0.78, -6.5, 8.2, act, 'primary')}
        ${muscleGlow(hip, shoulder, 0.14, 0.38, -5.8, 5.4, act * 0.48, 'secondary')}
        ${headSide(head, 1, 9.6)}
        <!-- Rowing arm + V-handle -->
        ${taper(shoulder, elbow, 10.8, 8.6, C.body)}
        ${taper(elbow, handle, 8.2, 6.4, C.body)}
        <rect x="${fmt(handle.x - 3)}" y="${fmt(handle.y - 6)}" width="6" height="12" rx="2" fill="${C.weight}" />
      `;
      return { html, activation: act, phase };
    },

    /* 14. Back extensions (Back - Lower back) */
    'back-extensions'(p) {
      const { k, act, phase } = repProfile(p, ['EXTEND', 'HOLD', 'HINGE']);
      const hip = pt(126, 104);
      const knee = pt(90, 134);
      const ankle = pt(56, 162);
      // Torso hinges from 16 deg downward to -39 deg (straight neutral line with legs!)
      const torsoAng = lerp(24, -40, k);
      const shoulder = polar(hip, 48, torsoAng);
      const head = polar(shoulder, 18, torsoAng);
      const chest = polar(hip, 33, torsoAng);

      const html = `
        ${floor(186)}
        <!-- 45-deg Roman chair frame -->
        <line x1="48" y1="186" x2="152" y2="186" stroke="${C.frameDark}" stroke-width="5" stroke-linecap="round" />
        <line x1="60" y1="186" x2="128" y2="108" stroke="${C.frame}" stroke-width="5" stroke-linecap="round" />
        <line x1="128" y1="186" x2="128" y2="112" stroke="${C.frameLight}" stroke-width="4" stroke-linecap="round" />
        <!-- Angled hip pad -->
        <rect x="114" y="102" width="26" height="11" rx="4" transform="rotate(-40 127 107)" fill="${C.pad}" stroke="${C.padEdge}" stroke-width="1.2" />
        <!-- Ankle rollers -->
        <circle cx="52" cy="156" r="6.5" fill="${C.weight}" />
        ${motionArrow(pt(190, 114), pt(182, 62), 0.55)}
        <!-- Straight anchored legs -->
        ${taper(hip, knee, 15.5, 11.5, C.body)}
        ${taper(knee, ankle, 10.8, 7.2, C.body)}
        ${shoe(ankle, 1, 50)}
        <!-- Torso hinging smoothly at hips -->
        ${taper(hip, shoulder, 18.5, 20.5, C.body)}
        <!-- Lower back (erector spinae) glowing bright -->
        ${muscleGlow(hip, shoulder, 0.08, 0.52, -7.2, 8.2, act, 'primary')}
        ${muscleSpot(hip.x - 4, hip.y + 8, 7.5, 6.2, -35, act * 0.45, 'secondary')}
        ${headSide(head, 1, 9.6, torsoAng + 40)}
        <!-- Arms crossed gently on chest -->
        ${taper(shoulder, pt(chest.x + 2, chest.y + 6), 10, 7.5, C.body)}
      `;
      return { html, activation: act, phase };
    },

    /* 15. Hammer curls (Biceps - Long head) */
    'hammer-curls'(p) {
      const { k, act, phase } = repProfile(p, ['CURL', 'SQUEEZE', 'LOWER']);
      const hip = pt(134, 114);
      const shoulder = pt(134, 66);
      const head = pt(138, 47);
      const elbow = pt(135, 99);
      const hand = polar(elbow, 31, lerp(86, -48, k));
      // Vertical neutral dumbbell grip (thumb up)!
      const dbRot = lerp(0, 28, k);

      const html = `
        ${floor(186)}
        ${motionArrow(pt(178, 122), pt(178, 78), 0.52)}
        <!-- Back leg -->
        ${taper(hip, pt(130, 149), 15, 11, C.bodyBack)}
        ${taper(pt(130, 149), pt(128, 180), 10.5, 7, C.bodyBack)}
        ${shoe(pt(128, 180), 1, 0, C.bodyBack)}
        <!-- Front leg & torso -->
        ${taper(hip, pt(138, 149), 16, 11.5, C.body)}
        ${taper(pt(138, 149), pt(140, 180), 11, 7.2, C.body)}
        ${shoe(pt(140, 180), 1)}
        ${taper(hip, shoulder, 18, 21, C.body)}
        ${headSide(head, 1, 10)}
        <!-- Curling arm (upper arm locked quietly at ribs) -->
        ${taper(shoulder, elbow, 11.8, 9.2, C.body)}
        <!-- Biceps long head (outer/front upper arm peak) -->
        ${muscleGlow(shoulder, elbow, 0.20, 0.84, -5.6, 7.6, act, 'primary')}
        ${taper(elbow, hand, 8.6, 6.6, C.body)}
        ${dumbbellSide(hand, dbRot + 90, 15, 12)}
        <circle cx="${fmt(hand.x)}" cy="${fmt(hand.y)}" r="4.2" fill="${C.body}" />
      `;
      return { html, activation: act, phase };
    },

    /* 16. Preacher curl (Biceps - Short head) */
    'preacher-curl'(p) {
      const { k, act, phase } = repProfile(p, ['CURL', 'SQUEEZE', 'LOWER']);
      const hip = pt(106, 124);
      const knee = pt(140, 134);
      const ankle = pt(134, 178);
      const shoulder = pt(116, 80);
      const head = pt(122, 60);
      // Upper arm rests flat along the angled preacher pad!
      const elbow = pt(142, 108);
      const hand = polar(elbow, 31, lerp(28, -94, k));

      const html = `
        ${floor(186)}
        <!-- Preacher bench frame -->
        <line x1="92" y1="142" x2="92" y2="186" stroke="${C.frame}" stroke-width="5" />
        <line x1="168" y1="126" x2="168" y2="186" stroke="${C.frame}" stroke-width="5" />
        <rect x="78" y="136" width="48" height="9" rx="4" fill="${C.pad}" stroke="${C.padEdge}" stroke-width="1.2" />
        <!-- Angled arm pad -->
        <line x1="126" y1="84" x2="160" y2="122" stroke="${C.padEdge}" stroke-width="12" stroke-linecap="round" />
        <line x1="126" y1="82" x2="160" y2="120" stroke="${C.pad}" stroke-width="8.5" stroke-linecap="round" />
        ${motionArrow(pt(184, 114), pt(164, 68), 0.55)}
        <!-- Seated legs -->
        ${taper(hip, knee, 15.5, 11.5, C.body)}
        ${taper(knee, ankle, 10.8, 7.2, C.body)}
        ${shoe(ankle, 1)}
        <!-- Torso leaning slightly onto pad -->
        ${taper(hip, shoulder, 18.5, 21, C.body)}
        ${headSide(head, 1, 9.6, 10)}
        <!-- Upper arm flat on pad -->
        ${taper(shoulder, elbow, 11.5, 9, C.body)}
        <!-- Biceps short head highlight on front/inner belly -->
        ${muscleGlow(shoulder, elbow, 0.22, 0.78, -5.2, 7.2, act, 'primary')}
        ${taper(elbow, hand, 8.6, 6.6, C.body)}
        ${barbellSide(hand, 11)}
      `;
      return { html, activation: act, phase };
    },

    /* 17. Rope hammer curls OR Reverse EZ-bar curl (Brachialis) */
    'rope-hammer-reverse-curl'(p, variant = 'rope') {
      const { k, act, phase } = repProfile(p, ['CURL', 'SQUEEZE', 'LOWER']);
      const isReverse = variant === 'reverse';
      const pulley = pt(204, 174);
      const hip = pt(124, 114);
      const shoulder = pt(124, 66);
      const head = pt(128, 47);
      const elbow = pt(126, 99);
      const hand = polar(elbow, 31, lerp(80, -48, k));

      const equipment = isReverse
        ? `
          <!-- EZ-bar overhand grip -->
          <path d="M${fmt(hand.x - 2)},${fmt(hand.y - 6)} L${fmt(hand.x + 2)},${fmt(hand.y + 6)}" stroke="${C.weight}" stroke-width="4.5" stroke-linecap="round" />
          ${barbellSide(hand, 10)}
        `
        : `
          ${cableColumn(212, 86, 186, 174)}
          ${line(pulley, hand, C.cable, 1.7)}
          <circle cx="${fmt(hand.x)}" cy="${fmt(hand.y)}" r="4.8" fill="${C.weight}" />
        `;

      const html = `
        ${floor(186)}
        ${motionArrow(pt(170, 126), pt(168, 76), 0.52)}
        <!-- Legs -->
        ${taper(hip, pt(120, 149), 15, 11, C.bodyBack)}
        ${taper(pt(120, 149), pt(118, 180), 10.5, 7, C.bodyBack)}
        ${shoe(pt(118, 180), 1, 0, C.bodyBack)}
        ${taper(hip, pt(128, 149), 16, 11.5, C.body)}
        ${taper(pt(128, 149), pt(130, 180), 11, 7.2, C.body)}
        ${shoe(pt(130, 180), 1)}
        ${taper(hip, shoulder, 18, 21, C.body)}
        ${headSide(head, 1, 10)}
        <!-- Arm + lower-outer brachialis highlight near elbow crease -->
        ${taper(shoulder, elbow, 11.6, 9.2, C.body)}
        ${muscleGlow(shoulder, elbow, 0.52, 0.96, -4.5, 6.8, act, 'primary')}
        ${muscleGlow(elbow, hand, 0.08, 0.55, -3.5, 4.6, act * 0.45, 'secondary')}
        ${equipment}
        ${taper(elbow, hand, 8.6, 6.6, C.body)}
        <circle cx="${fmt(hand.x)}" cy="${fmt(hand.y)}" r="4" fill="${C.body}" />
      `;
      return { html, activation: act, phase };
    },

    /* 18. Seated Shoulder Press Machine (Shoulders - Front delts) */
    'seated-shoulder-press'(p) {
      const { k, act, phase } = repProfile(p, ['PRESS', 'SQUEEZE', 'LOWER']);
      const hip = pt(124, 128);
      const knee = pt(164, 130);
      const ankle = pt(164, 178);
      const shoulder = pt(122, 82);
      const head = pt(126, 62);
      const hand = pt(lerp(132, 132, k), lerp(68, 24, k));
      const armIK = ik2(shoulder, hand, 30, 30, 1);
      const pivot = pt(82, 58);

      const html = `
        ${floor(186)}
        <!-- Machine frame -->
        <line x1="82" y1="34" x2="82" y2="186" stroke="${C.frame}" stroke-width="6" stroke-linecap="round" />
        <line x1="72" y1="186" x2="152" y2="186" stroke="${C.frameDark}" stroke-width="5" stroke-linecap="round" />
        <rect x="98" y="62" width="12" height="72" rx="4" fill="${C.pad}" stroke="${C.padEdge}" stroke-width="1.2" />
        <rect x="98" y="136" width="54" height="10" rx="4" fill="${C.pad}" stroke="${C.padEdge}" stroke-width="1.2" />
        <!-- Overhead lever arm -->
        ${line(pivot, hand, C.frameDark, 4.5)}
        <circle cx="${pivot.x}" cy="${pivot.y}" r="5.5" fill="${C.weight}" />
        ${motionArrow(pt(166, 70), pt(166, 26), 0.55)}
        <!-- Athlete -->
        ${taper(hip, knee, 15.5, 11.8, C.body)}
        ${taper(knee, ankle, 10.8, 7.2, C.body)}
        ${shoe(ankle, 1)}
        ${taper(hip, shoulder, 18.5, 21, C.body)}
        ${headSide(head, 1, 9.6)}
        <!-- Front delt cap glowing bright! -->
        ${muscleSpot(shoulder.x + 6, shoulder.y - 1, 7.8, 6.2, -15, act, 'primary')}
        <!-- Pressing arm + handle -->
        ${taper(shoulder, armIK.mid, 11, 8.8, C.body)}
        ${taper(armIK.mid, armIK.end, 8.4, 6.6, C.body)}
        <rect x="${fmt(hand.x - 5)}" y="${fmt(hand.y - 3)}" width="12" height="6" rx="2.5" fill="${C.weight}" />
      `;
      return { html, activation: act, phase };
    },

    /* 19. Standing Lever Lateral Raise Machine (Shoulders - Side delts) — FRONT VIEW */
    'lever-lateral-raise'(p) {
      const { k, act, phase } = repProfile(p, ['RAISE', 'SQUEEZE', 'LOWER']);
      const shL = pt(118, 66);
      const shR = pt(162, 66);
      const armAngL = lerp(98, 176, k); // straight down -> wide T horizontal!
      const armAngR = lerp(82, 4, k);
      const elL = polar(shL, 30, armAngL);
      const elR = polar(shR, 30, armAngR);
      const handL = polar(elL, 28, armAngL - 8 * (1 - k));
      const handR = polar(elR, 28, armAngR + 8 * (1 - k));

      const html = `
        ${floor(186)}
        <!-- Standing machine frame behind athlete -->
        <rect x="132" y="42" width="16" height="144" rx="3" fill="${C.frameLight}" stroke="${C.frame}" stroke-width="1.2" />
        <line x1="88" y1="186" x2="192" y2="186" stroke="${C.frameDark}" stroke-width="5" stroke-linecap="round" />
        <!-- Twin lever arms pivoting near shoulders -->
        ${line(pt(118, 54), elL, C.frameDark, 4)}
        ${line(pt(162, 54), elR, C.frameDark, 4)}
        <circle cx="118" cy="54" r="4.5" fill="${C.weight}" />
        <circle cx="162" cy="54" r="4.5" fill="${C.weight}" />
        ${motionArrow(pt(76, 114), pt(58, 74), 0.52)}
        ${motionArrow(pt(204, 114), pt(222, 74), 0.52)}
        <!-- Legs -->
        ${taper(pt(129, 120), pt(125, 180), 15.5, 9.5, C.body)}
        ${taper(pt(151, 120), pt(155, 180), 15.5, 9.5, C.body)}
        <rect x="116" y="177" width="15" height="7" rx="3" fill="${C.short}" />
        <rect x="149" y="177" width="15" height="7" rx="3" fill="${C.short}" />
        <!-- Sculpted torso -->
        ${torsoFront(140, 62, 120, 23, 14, 6)}
        ${headFront(pt(140, 44), 10.2)}
        <!-- Side lever elbow pads -->
        <rect x="${fmt(elL.x - 5)}" y="${fmt(elL.y - 5)}" width="10" height="10" rx="3" fill="${C.pad}" stroke="${C.padEdge}" stroke-width="1" />
        <rect x="${fmt(elR.x - 5)}" y="${fmt(elR.y - 5)}" width="10" height="10" rx="3" fill="${C.pad}" stroke="${C.padEdge}" stroke-width="1" />
        <!-- Arms -->
        ${taper(shL, elL, 11.5, 8.8, C.body)}
        ${taper(elL, handL, 8.2, 6.2, C.body)}
        ${taper(shR, elR, 11.5, 8.8, C.body)}
        ${taper(elR, handR, 8.2, 6.2, C.body)}
        <!-- Outer side delt caps glowing vividly! -->
        ${muscleSpot(shL.x - 4, shL.y - 1, 7.2, 5.8, -22, act, 'primary')}
        ${muscleSpot(shR.x + 4, shR.y - 1, 7.2, 5.8, 22, act, 'primary')}
      `;
      return { html, activation: act, phase };
    },

    /* 20. Reverse Pec Deck Machine (Shoulders - Rear delts) — TOP-BACK VIEW! */
    'reverse-pec-deck'(p) {
      const { k, act, phase } = repProfile(p, ['SWEEP', 'SQUEEZE', 'RETURN']);
      const cx = 140;
      const cy = 114;
      const shL = pt(cx - 28, cy);
      const shR = pt(cx + 28, cy);
      // Arms start forward (-90 deg) and sweep wide out/back to +8 deg!
      const sweepL = lerp(-112, -196, k);
      const sweepR = lerp(-68, 16, k);
      const elL = polar(shL, 38, sweepL);
      const elR = polar(shR, 38, sweepR);
      const handL = polar(elL, 32, sweepL + 16);
      const handR = polar(elR, 32, sweepR - 16);

      const html = `
        <!-- Machine top frame & chest pad -->
        <rect x="116" y="42" width="48" height="16" rx="5" fill="${C.frameLight}" stroke="${C.frame}" stroke-width="1.2" />
        <rect x="118" y="88" width="44" height="10" rx="4" fill="${C.pad}" stroke="${C.padEdge}" stroke-width="1.2" />
        <!-- Rotating lever arms pivoted above head -->
        ${line(pt(140, 50), handL, C.frame, 3.8)}
        ${line(pt(140, 50), handR, C.frame, 3.8)}
        <circle cx="140" cy="50" r="6" fill="${C.weight}" />
        <!-- Subtle top-back label -->
        <text x="140" y="194" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9" fill="${C.arrow}" letter-spacing="0.08em">TOP-BACK VIEW</text>
        ${motionArrow(pt(92, 66), pt(64, 108), 0.5)}
        ${motionArrow(pt(188, 66), pt(216, 108), 0.5)}
        <!-- Seated shoulders & torso (top-down!) -->
        <ellipse cx="${cx}" cy="${cy + 4}" rx="34" ry="15" fill="${C.body}" />
        <!-- Rear delts glowing brightly on back edges of shoulders -->
        ${muscleSpot(shL.x + 2, shL.y + 8, 10.5, 6.2, 22, act, 'primary')}
        ${muscleSpot(shR.x - 2, shR.y + 8, 10.5, 6.2, -22, act, 'primary')}
        ${muscleSpot(cx, cy + 7, 15, 5.5, 0, act * 0.45, 'secondary')}
        <!-- Arms sweeping wide like wings -->
        ${taper(shL, elL, 12.5, 9.6, C.body)}
        ${taper(elL, handL, 8.8, 6.8, C.body)}
        ${taper(shR, elR, 12.5, 9.6, C.body)}
        ${taper(elR, handR, 8.8, 6.8, C.body)}
        <circle cx="${fmt(handL.x)}" cy="${fmt(handL.y)}" r="4.6" fill="${C.weight}" />
        <circle cx="${fmt(handR.x)}" cy="${fmt(handR.y)}" r="4.6" fill="${C.weight}" />
        <!-- Head viewed from above -->
        <ellipse cx="${cx}" cy="${cy - 4}" rx="12" ry="13.5" fill="${C.head}" stroke="${C.faceHint}" stroke-width="1" />
      `;
      return { html, activation: act, phase };
    },

    /* 21. Leg extension machine (Legs - Quadriceps) */
    'leg-extension'(p) {
      const { k, act, phase } = repProfile(p, ['EXTEND', 'SQUEEZE', 'LOWER']);
      const hip = pt(106, 124);
      const knee = pt(150, 124);
      const shoulder = pt(96, 78);
      const head = pt(102, 58);
      const shinAng = lerp(88, 2, k); // hanging down -> straight horizontal!
      const ankle = polar(knee, 42, shinAng);
      const roller = polar(knee, 34, shinAng);

      const html = `
        ${floor(186)}
        <!-- Machine frame -->
        <line x1="88" y1="138" x2="88" y2="186" stroke="${C.frame}" stroke-width="5" />
        <line x1="150" y1="138" x2="150" y2="186" stroke="${C.frame}" stroke-width="5" />
        <line x1="68" y1="186" x2="184" y2="186" stroke="${C.frameDark}" stroke-width="5" stroke-linecap="round" />
        <rect x="80" y="64" width="12" height="68" rx="4" transform="rotate(-12 86 98)" fill="${C.pad}" stroke="${C.padEdge}" stroke-width="1.2" />
        <rect x="88" y="130" width="66" height="10" rx="4" fill="${C.pad}" stroke="${C.padEdge}" stroke-width="1.2" />
        <!-- Moving lever arm + roller pad -->
        ${line(knee, roller, C.frameDark, 4.5)}
        <circle cx="${knee.x}" cy="${knee.y}" r="5.5" fill="${C.weight}" />
        ${motionArrow(pt(166, 166), pt(202, 134), 0.52)}
        <!-- Athlete -->
        ${taper(hip, shoulder, 18.5, 20.5, C.body)}
        ${headSide(head, 1, 9.6)}
        ${taper(shoulder, pt(118, 120), 9.6, 7, C.bodyBack)}
        <!-- Active legs -->
        ${taper(hip, knee, 17, 13, C.body)}
        <!-- Quadriceps glowing strongly on TOP of thigh! -->
        ${muscleGlow(hip, knee, 0.14, 0.88, -6.5, 8.8, act, 'primary')}
        ${taper(knee, ankle, 11.5, 7.4, C.body)}
        ${shoe(ankle, 1, shinAng - 88)}
        <!-- Roller pad glued to front surface of lower shin -->
        <circle cx="${fmt(roller.x + Math.cos(((shinAng - 90) * Math.PI) / 180) * 7)}" cy="${fmt(roller.y + Math.sin(((shinAng - 90) * Math.PI) / 180) * 7)}" r="6.5" fill="${C.pad}" stroke="${C.frameDark}" stroke-width="1.5" />
      `;
      return { html, activation: act, phase };
    },

    /* 22. Lying leg curl machine (Legs - Hamstrings) */
    'lying-leg-curl'(p) {
      const { k, act, phase } = repProfile(p, ['CURL', 'SQUEEZE', 'LOWER']);
      const shoulder = pt(186, 102);
      const head = pt(208, 96);
      const hip = pt(140, 116);
      const knee = pt(96, 122);
      const shinAng = lerp(-180, -76, k); // straight back -> curled high toward glutes!
      const ankle = polar(knee, 42, shinAng);
      const roller = polar(knee, 34, shinAng);

      const html = `
        ${floor(186)}
        <!-- Machine bench & frame -->
        <line x1="94" y1="136" x2="94" y2="186" stroke="${C.frame}" stroke-width="5" />
        <line x1="176" y1="126" x2="176" y2="186" stroke="${C.frame}" stroke-width="5" />
        <line x1="80" y1="186" x2="206" y2="186" stroke="${C.frameDark}" stroke-width="5" stroke-linecap="round" />
        <line x1="90" y1="132" x2="140" y2="128" stroke="${C.padEdge}" stroke-width="11" stroke-linecap="round" />
        <line x1="142" y1="128" x2="196" y2="112" stroke="${C.padEdge}" stroke-width="11" stroke-linecap="round" />
        <line x1="196" y1="112" x2="204" y2="126" stroke="${C.frameDark}" stroke-width="4" stroke-linecap="round" />
        <!-- Pivot & moving curl lever -->
        ${line(knee, roller, C.frameDark, 4.5)}
        <circle cx="${knee.x}" cy="${knee.y}" r="5.5" fill="${C.weight}" />
        ${motionArrow(pt(64, 106), pt(84, 68), 0.52)}
        <!-- Torso face down -->
        ${taper(hip, shoulder, 18, 20, C.body)}
        ${headSide(head, 1, 9.5, 18)}
        ${taper(shoulder, pt(202, 120), 9.2, 6.8, C.bodyBack)}
        <!-- Legs -->
        ${taper(hip, knee, 16.5, 12.8, C.body)}
        <!-- Hamstrings glowing bright on BACK/TOP of lying thigh! -->
        ${muscleGlow(hip, knee, 0.14, 0.88, 6.5, 8.8, act, 'primary')}
        ${taper(knee, ankle, 11.2, 7.2, C.body)}
        ${muscleGlow(knee, ankle, 0.15, 0.65, 4.2, 4.6, act * 0.45, 'secondary')}
        ${shoe(ankle, -1, shinAng + 180)}
        <!-- Roller pad glued to back surface of lower calf -->
        <circle cx="${fmt(roller.x + Math.cos(((shinAng + 90) * Math.PI) / 180) * 6.5)}" cy="${fmt(roller.y + Math.sin(((shinAng + 90) * Math.PI) / 180) * 6.5)}" r="6.5" fill="${C.pad}" stroke="${C.frameDark}" stroke-width="1.5" />
      `;
      return { html, activation: act, phase };
    },

    /* 23. Seated calf raise (Legs - Calves) */
    'seated-calf-raise'(p) {
      const { k, act, phase } = repProfile(p, ['PRESS', 'SQUEEZE', 'STRETCH']);
      const lift = lerp(0, 18, k); // heels drop deep (-6) -> rise high on toes (+12)
      const hip = pt(102, 118);
      const shoulder = pt(100, 72);
      const head = pt(104, 52);
      const knee = pt(148, 120 - lift * 0.85);
      const ball = pt(164, 166); // balls of feet locked on platform edge!
      const ankle = pt(154, 168 - lift);
      const heel = pt(142, 174 - lift * 1.15);

      const html = `
        ${floor(186)}
        <!-- Seated calf raise frame -->
        <line x1="88" y1="132" x2="88" y2="186" stroke="${C.frame}" stroke-width="5" />
        <line x1="168" y1="168" x2="168" y2="186" stroke="${C.frame}" stroke-width="5" />
        <rect x="74" y="128" width="52" height="9" rx="4" fill="${C.pad}" stroke="${C.padEdge}" stroke-width="1.2" />
        <!-- Foot block edge -->
        <rect x="158" y="168" width="22" height="18" rx="2" fill="${C.frameDark}" />
        <!-- Moving weighted knee pad & lever -->
        <line x1="108" y1="88" x2="152" y2="${fmt(knee.y - 8)}" stroke="${C.frameDark}" stroke-width="4.5" stroke-linecap="round" />
        <rect x="136" y="${fmt(knee.y - 16)}" width="24" height="10" rx="4" fill="${C.pad}" stroke="${C.frameDark}" stroke-width="1.3" />
        <circle cx="192" cy="${fmt(knee.y - 8)}" r="11" fill="${C.weight}" stroke="${C.weightRim}" stroke-width="1.8" />
        <line x1="152" y1="${fmt(knee.y - 8)}" x2="192" y2="${fmt(knee.y - 8)}" stroke="${C.frame}" stroke-width="4" />
        ${motionArrow(pt(122, 172), pt(122, 144), 0.52)}
        <!-- Athlete -->
        ${taper(hip, shoulder, 18.5, 20.5, C.body)}
        ${headSide(head, 1, 9.6)}
        ${taper(shoulder, pt(132, knee.y - 14), 9.4, 7, C.bodyBack)}
        <!-- Upper arm + active leg -->
        ${taper(hip, knee, 16, 12.8, C.body)}
        ${taper(knee, ankle, 11.8, 7.6, C.body)}
        <!-- Glowing calf belly on back of lower leg! -->
        ${muscleGlow(knee, ankle, 0.14, 0.68, 5.8, 7.8, act, 'primary')}
        <!-- Foot pivoting on edge of footplate -->
        <line x1="${fmt(heel.x)}" y1="${fmt(heel.y)}" x2="${fmt(ball.x + 8)}" y2="${fmt(ball.y - 2)}" stroke="${C.short}" stroke-width="8.5" stroke-linecap="round" />
      `;
      return { html, activation: act, phase };
    },

    /* 24. Seated leg press machine (Legs - Compound / overall legs) */
    'seated-leg-press'(p) {
      const { k, act, phase } = repProfile(p, ['PRESS', 'HOLD', 'LOWER']);
      const hip = pt(86, 128);
      const shoulder = pt(74, 82);
      const head = pt(80, 62);
      // Horizontal footplate slides smoothly right!
      const plateX = lerp(146, 182, k);
      const foot = pt(plateX - 4, 108);
      const legIK = ik2(hip, foot, 46, 46, -1); // knees bend upward nicely!

      const html = `
        ${floor(186)}
        <!-- Horizontal seated leg press frame & rail -->
        <line x1="48" y1="154" x2="226" y2="154" stroke="${C.frameLight}" stroke-width="6" stroke-linecap="round" />
        <line x1="58" y1="154" x2="58" y2="186" stroke="${C.frame}" stroke-width="5" />
        <line x1="210" y1="154" x2="210" y2="186" stroke="${C.frame}" stroke-width="5" />
        <line x1="48" y1="186" x2="226" y2="186" stroke="${C.frameDark}" stroke-width="5" stroke-linecap="round" />
        <!-- Seat & angled backrest tucked flush against athlete -->
        <rect x="61" y="70" width="12" height="68" rx="4" transform="rotate(-14 67 104)" fill="${C.pad}" stroke="${C.padEdge}" stroke-width="1.2" />
        <rect x="66" y="136" width="44" height="10" rx="4" fill="${C.pad}" stroke="${C.padEdge}" stroke-width="1.2" />
        <!-- Sliding footplate sled -->
        <line x1="${fmt(plateX)}" y1="78" x2="${fmt(plateX)}" y2="154" stroke="${C.frameDark}" stroke-width="9" stroke-linecap="round" />
        <rect x="${fmt(plateX - 4)}" y="148" width="16" height="10" rx="3" fill="${C.weight}" />
        ${motionArrow(pt(166, 66), pt(208, 66), 0.55)}
        <!-- Athlete -->
        ${taper(hip, shoulder, 18.5, 20.5, C.body)}
        ${headSide(head, 1, 9.6)}
        ${taper(shoulder, pt(88, 128), 9.2, 6.8, C.bodyBack)}
        <!-- Compound leg press: Quads primary + Glutes/Hamstrings/Calves secondary! -->
        ${taper(hip, legIK.mid, 17, 13, C.body)}
        ${muscleGlow(hip, legIK.mid, 0.14, 0.88, -6.2, 8.6, act, 'primary')}
        ${muscleGlow(hip, legIK.mid, 0.22, 0.82, 5.8, 6.0, act * 0.72, 'secondary')}
        ${muscleSpot(hip.x - 4, hip.y + 4, 7.2, 6.2, 0, act * 0.65, 'secondary')}
        ${taper(legIK.mid, legIK.end, 11.8, 7.6, C.body)}
        ${muscleGlow(legIK.mid, legIK.end, 0.18, 0.66, 4.8, 5.0, act * 0.55, 'secondary')}
        ${shoe(legIK.end, 1, -82)}
      `;
      return { html, activation: act, phase };
    },

    /* 25. Wide-grip lat pulldown (Back - Lats width) — BACK VIEW */
    'wide-grip-lat-pulldown'(p) {
      const { k, act, phase } = repProfile(p, ['PULL DOWN', 'SQUEEZE', 'EXTEND']);
      const barY = lerp(34, 86, k);
      const shoulderY = 92;
      const hipY = 140;
      const shL = pt(115, shoulderY);
      const shR = pt(165, shoulderY);
      const handL = pt(82, barY + 2);
      const handR = pt(200, barY + 2);
      const armL = ik2(shL, handL, 38, 36, -1);
      const armR = ik2(shR, handR, 38, 36, 1);

      const html = `
        ${floor(188)}
        <!-- Tall overhead lat pulldown cable & frame -->
        <line x1="140" y1="6" x2="140" y2="${fmt(barY)}" stroke="${C.cable}" stroke-width="2" />
        <rect x="128" y="6" width="24" height="8" rx="2.5" fill="${C.frame}" />
        <circle cx="140" cy="18" r="5" fill="${C.frameDark}" stroke="${C.frameLight}" stroke-width="1.5" />
        <!-- Seat & knee thigh pads -->
        <rect x="116" y="148" width="48" height="9" rx="4" fill="${C.pad}" stroke="${C.padEdge}" stroke-width="1.2" />
        <line x1="140" y1="157" x2="140" y2="188" stroke="${C.frame}" stroke-width="5" />
        <rect x="108" y="138" width="16" height="8" rx="4" fill="${C.frameDark}" />
        <rect x="156" y="138" width="16" height="8" rx="4" fill="${C.frameDark}" />
        ${motionArrow(pt(218, 42), pt(218, 86), 0.55)}
        <!-- Wide bent lat pulldown bar -->
        <path d="M${fmt(handL.x - 10)},${fmt(barY + 8)} L${fmt(handL.x + 8)},${fmt(barY)} L${fmt(handR.x - 8)},${fmt(barY)} L${fmt(handR.x + 10)},${fmt(barY + 8)}" fill="none" stroke="${C.weight}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" />
        <!-- Seated legs (back view) -->
        ${taper(pt(128, hipY), pt(118, 152), 14.5, 11, C.bodyBack)}
        ${taper(pt(152, hipY), pt(162, 152), 14.5, 11, C.bodyBack)}
        ${taper(pt(118, 152), pt(116, 182), 10, 7, C.bodyBack)}
        ${taper(pt(162, 152), pt(164, 182), 10, 7, C.bodyBack)}
        <!-- Wide sculpted back torso -->
        ${torsoFront(140, shoulderY, hipY, 27, 14.5, 6.2)}
        <!-- Bilateral wide lats glowing bright coral! -->
        <path d="M114,${fmt(shoulderY + 9)} L137,${fmt(shoulderY + 23)} L128,${fmt(hipY - 4)} C120,${fmt(hipY - 11)} 114,${fmt(shoulderY + 22)} 114,${fmt(shoulderY + 9)} Z" fill="${C.primary}" opacity="${(0.36 + act * 0.62).toFixed(3)}"${act > 0.45 ? ' filter="url(#muscleGlow)"' : ''} />
        <path d="M166,${fmt(shoulderY + 9)} L143,${fmt(shoulderY + 23)} L152,${fmt(hipY - 4)} C160,${fmt(hipY - 11)} 166,${fmt(shoulderY + 22)} 166,${fmt(shoulderY + 9)} Z" fill="${C.primary}" opacity="${(0.36 + act * 0.62).toFixed(3)}"${act > 0.45 ? ' filter="url(#muscleGlow)"' : ''} />
        <line x1="140" y1="${fmt(shoulderY)}" x2="140" y2="${fmt(hipY - 4)}" stroke="${C.faceHint}" stroke-width="1.2" opacity="0.6" />
        ${headFront(pt(140, 72), 10.2)}
        <!-- Wide arms pulling bar down -->
        ${taper(shL, armL.mid, 11.4, 8.8, C.body)}
        ${taper(armL.mid, armL.end, 8.4, 6.4, C.body)}
        ${taper(shR, armR.mid, 11.4, 8.8, C.body)}
        ${taper(armR.mid, armR.end, 8.4, 6.4, C.body)}
      `;
      return { html, activation: act, phase };
    },

    /* =====================================================================
     * WARM-UP DRILL ANIMATIONS (Amber subtle glow = prep / activation)
     * ===================================================================== */
    'wu-cardio'(p) {
      const stride = Math.sin(p * Math.PI * 2);
      const bob = Math.abs(stride) * 3.5;
      const hip = pt(140, 114 - bob);
      const sh = pt(144, 68 - bob);
      const head = pt(148, 50 - bob);
      const legA = polar(hip, 36, 90 + stride * 26);
      const ankleA = polar(legA, 34, 96 + Math.max(0, -stride) * 28);
      const legB = polar(hip, 36, 90 - stride * 26);
      const ankleB = polar(legB, 34, 96 + Math.max(0, stride) * 28);
      const armA = polar(sh, 26, 90 - stride * 28);
      const armB = polar(sh, 26, 90 + stride * 28);
      const pulse = 0.5 + 0.5 * Math.sin(p * Math.PI * 4);
      const html = `
        ${floor(186)}
        <circle cx="${fmt(146)}" cy="${fmt(82 - bob)}" r="${fmt(11 + pulse * 6)}" fill="none" stroke="${C.secondary}" stroke-width="1.4" opacity="${(0.55 - pulse * 0.35).toFixed(2)}" />
        ${taper(sh, armB, 9, 6.8, C.bodyBack)}
        ${taper(hip, legB, 14.5, 10.5, C.bodyBack)}
        ${taper(legB, ankleB, 10, 6.8, C.bodyBack)}
        ${shoe(ankleB, 1, 0, C.bodyBack)}
        ${taper(hip, sh, 17, 19.5, C.body)}
        ${headSide(head, 1, 9.6, 0, sh)}
        ${taper(hip, legA, 15, 11, C.body)}
        ${taper(legA, ankleA, 10.4, 7, C.body)}
        ${shoe(ankleA, 1)}
        ${taper(sh, armA, 9.5, 7, C.body)}
        ${motionArrow(pt(96, 174), pt(186, 174), 0.35)}
      `;
      return { html, activation: 0.4 + pulse * 0.35, phase: 'EASY PACE' };
    },

    'wu-arm-circles'(p) {
      const ang = p * Math.PI * 2;
      const dx = Math.cos(ang) * 14;
      const dy = Math.sin(ang) * 14;
      const shL = pt(116, 68);
      const shR = pt(164, 68);
      const handL = pt(64 - dx, 72 + dy);
      const handR = pt(216 + dx, 72 + dy);
      const html = `
        ${floor(186)}
        <circle cx="64" cy="72" r="14" fill="none" stroke="${C.arrow}" stroke-width="1.3" stroke-dasharray="3.5 3.5" opacity="0.6" />
        <circle cx="216" cy="72" r="14" fill="none" stroke="${C.arrow}" stroke-width="1.3" stroke-dasharray="3.5 3.5" opacity="0.6" />
        ${taper(pt(130, 120), pt(125, 180), 15, 9.5, C.body)}
        ${taper(pt(150, 120), pt(155, 180), 15, 9.5, C.body)}
        <rect x="116" y="177" width="15" height="7" rx="3" fill="${C.short}" />
        <rect x="149" y="177" width="15" height="7" rx="3" fill="${C.short}" />
        ${torsoFront(140, 62, 120, 23, 14, 6)}
        ${headFront(pt(140, 44), 10.2)}
        ${muscleSpot(shL.x - 1, shL.y, 7.5, 6, 0, 0.72, 'secondary')}
        ${muscleSpot(shR.x + 1, shR.y, 7.5, 6, 0, 0.72, 'secondary')}
        ${taper(shL, handL, 10, 6.2, C.body)}
        ${taper(shR, handR, 10, 6.2, C.body)}
      `;
      return { html, activation: 0.55, phase: 'CIRCLE' };
    },

    'wu-pushdown'(p) {
      const frame = SCENES['straight-bar-pushdown'](p);
      return {
        html: frame.html.replaceAll(C.primary, C.secondary),
        activation: frame.activation * 0.65,
        phase: 'LIGHT'
      };
    },

    'wu-cat-cow'(p) {
      const wave = 0.5 + 0.5 * Math.sin(p * Math.PI * 2); // 0 = cow (dip), 1 = cat (arch)
      const curve = lerp(16, -24, wave);
      const midY = 112 + curve;
      const hip = pt(96, 114);
      const sh = pt(186, 112);
      const headY = lerp(94, 118, wave);
      const html = `
        ${floor(164)}
        <rect x="44" y="158" width="192" height="5" rx="2.5" fill="${C.pad}" stroke="${C.padEdge}" stroke-width="1" />
        ${taper(hip, pt(92, 152), 14, 9.5, C.body)}
        ${taper(pt(92, 152), pt(60, 156), 9.5, 6.5, C.body)}
        ${taper(sh, pt(186, 154), 10.5, 7, C.body)}
        <path d="M${fmt(hip.x)},${fmt(hip.y)} Q141,${fmt(midY)} ${fmt(sh.x)},${fmt(sh.y)}" fill="none" stroke="${C.body}" stroke-width="19" stroke-linecap="round" />
        <path d="M${fmt(hip.x + 12)},${fmt(hip.y)} Q141,${fmt(midY + (wave > 0.5 ? -3 : 4))} ${fmt(sh.x - 12)},${fmt(sh.y)}" fill="none" stroke="${C.secondary}" stroke-width="7" stroke-linecap="round" opacity="0.65" />
        ${headSide(pt(206, headY), 1, 9.2, lerp(-14, 24, wave), sh)}
      `;
      return { html, activation: 0.4 + wave * 0.4, phase: wave > 0.5 ? 'ROUND' : 'ARCH' };
    },

    'wu-bird-dog'(p) {
      const { k, act, phase } = repProfile(p, ['REACH', 'HOLD', 'RETURN']);
      const hip = pt(118, 112);
      const sh = pt(168, 112);
      const handReach = pt(lerp(168, 224, k), lerp(154, 108, k));
      const footReach = pt(lerp(116, 56, k), lerp(154, 110, k));
      const html = `
        ${floor(164)}
        <rect x="44" y="158" width="192" height="5" rx="2.5" fill="${C.pad}" stroke="${C.padEdge}" stroke-width="1" />
        <!-- Planted support limbs -->
        ${taper(hip, pt(118, 152), 13.5, 9.5, C.bodyBack)}
        ${taper(pt(118, 152), pt(88, 156), 9.2, 6.2, C.bodyBack)}
        ${taper(sh, pt(168, 154), 10, 6.8, C.bodyBack)}
        <!-- Torso -->
        ${taper(hip, sh, 17, 19, C.body)}
        ${muscleGlow(hip, sh, 0.2, 0.78, 6.5, 6.5, act, 'secondary')}
        ${headSide(pt(188, 104), 1, 9.2, 12, sh)}
        <!-- Extending opposite arm & leg -->
        ${taper(hip, footReach, 13.5, 7.2, C.body)}
        ${taper(sh, handReach, 9.8, 6.2, C.body)}
      `;
      return { html, activation: act * 0.75, phase };
    },

    'wu-dead-bug'(p) {
      const { k, act, phase } = repProfile(p, ['LOWER', 'HOLD', 'RETURN']);
      const hip = pt(132, 144);
      const sh = pt(186, 142);
      const handAng = lerp(-90, -172, k);
      const hand = polar(sh, 36, handAng);
      const knee = pt(lerp(128, 104, k), lerp(110, 126, k));
      const foot = pt(lerp(94, 58, k), lerp(110, 146, k));
      const html = `
        ${floor(164)}
        <rect x="40" y="154" width="200" height="6" rx="3" fill="${C.pad}" stroke="${C.padEdge}" stroke-width="1" />
        ${taper(hip, sh, 18, 20, C.body)}
        ${muscleGlow(hip, sh, 0.16, 0.78, -7, 7, act, 'secondary')}
        ${headSide(pt(208, 138), -1, 9.4, -75, sh)}
        <!-- Stationary bent leg & upright arm -->
        ${taper(hip, pt(130, 110), 13.5, 10, C.bodyBack)}
        ${taper(pt(130, 110), pt(98, 110), 9.5, 6.5, C.bodyBack)}
        ${taper(sh, pt(186, 104), 9.2, 6.2, C.bodyBack)}
        <!-- Moving opposite arm & leg -->
        ${taper(hip, knee, 14.5, 10.8, C.body)}
        ${taper(knee, foot, 10, 6.8, C.body)}
        ${taper(sh, hand, 9.6, 6.2, C.body)}
      `;
      return { html, activation: act * 0.75, phase };
    },

    'wu-band-pull-apart'(p) {
      const { k, act, phase } = repProfile(p, ['PULL', 'SQUEEZE', 'RETURN']);
      const shL = pt(116, 68);
      const shR = pt(164, 68);
      const spread = lerp(24, 68, k);
      const handL = pt(140 - spread, 82);
      const handR = pt(140 + spread, 82);
      const html = `
        ${floor(186)}
        ${taper(pt(130, 120), pt(125, 180), 15, 9.5, C.body)}
        ${taper(pt(150, 120), pt(155, 180), 15, 9.5, C.body)}
        <rect x="116" y="177" width="15" height="7" rx="3" fill="${C.short}" />
        <rect x="149" y="177" width="15" height="7" rx="3" fill="${C.short}" />
        ${torsoFront(140, 62, 120, 23, 14, 6)}
        ${headFront(pt(140, 44), 10.2)}
        ${muscleSpot(140, 74, 14, 8, 0, act * 0.72, 'secondary')}
        ${taper(shL, handL, 10.2, 6.6, C.body)}
        ${taper(shR, handR, 10.2, 6.6, C.body)}
        <!-- Resistance band stretching -->
        ${line(handL, handR, C.secondary, lerp(5.5, 3, k))}
        <circle cx="${fmt(handL.x)}" cy="${fmt(handL.y)}" r="4.2" fill="${C.body}" />
        <circle cx="${fmt(handR.x)}" cy="${fmt(handR.y)}" r="4.2" fill="${C.body}" />
        ${motionArrow(pt(112, 98), pt(76, 98), 0.5)}
        ${motionArrow(pt(168, 98), pt(204, 98), 0.5)}
      `;
      return { html, activation: act * 0.75, phase };
    },

    'wu-pushups'(p) {
      const { k, act, phase } = repProfile(p, ['LOWER', 'PUSH', 'TOP']);
      const drop = k * 24;
      const ankle = pt(56, 152);
      const hip = pt(132, 124 + drop * 0.58);
      const sh = pt(192, 106 + drop);
      const hand = pt(194, 156);
      const armIK = ik2(sh, hand, 28, 28, -1);
      const html = `
        ${floor(164)}
        <rect x="34" y="158" width="212" height="5" rx="2.5" fill="${C.pad}" stroke="${C.padEdge}" stroke-width="1" />
        ${taper(ankle, hip, 10, 15, C.body)}
        ${taper(hip, sh, 18, 20, C.body)}
        ${muscleGlow(hip, sh, 0.55, 0.88, -7, 7, act * 0.75, 'secondary')}
        ${headSide(pt(214, 101 + drop), 1, 9.4, 24, sh)}
        ${taper(sh, armIK.mid, 10.5, 8.2, C.body)}
        ${taper(armIK.mid, armIK.end, 8, 6, C.body)}
      `;
      return { html, activation: act * 0.75, phase };
    },

    'wu-scapular-pullup'(p) {
      const { k, act, phase } = repProfile(p, ['DEPRESS', 'HOLD', 'RELAX']);
      const barY = 30;
      const lift = k * 12;
      const shY = 98 - lift;
      const hipY = 146 - lift;
      const shL = pt(118, shY);
      const shR = pt(162, shY);
      const html = `
        <line x1="60" y1="22" x2="60" y2="192" stroke="${C.frameLight}" stroke-width="4.5" />
        <line x1="220" y1="22" x2="220" y2="192" stroke="${C.frameLight}" stroke-width="4.5" />
        <line x1="54" y1="${barY}" x2="226" y2="${barY}" stroke="${C.frameDark}" stroke-width="6.5" stroke-linecap="round" />
        ${motionArrow(pt(204, 128), pt(204, 102), 0.5)}
        ${taper(pt(131, hipY), pt(130, hipY + 38), 14, 10, C.body)}
        ${taper(pt(149, hipY), pt(150, hipY + 38), 14, 10, C.body)}
        ${torsoFront(140, shY, hipY, 25, 14.5, 6)}
        ${muscleSpot(127, shY + 20, 8, 13, 10, act * 0.78, 'secondary')}
        ${muscleSpot(153, shY + 20, 8, 13, -10, act * 0.78, 'secondary')}
        ${headFront(pt(140, shY - 22), 10.2)}
        <!-- Straight arms locked onto bar -->
        ${taper(shL, pt(106, barY + 2), 10.4, 6.8, C.body)}
        ${taper(shR, pt(174, barY + 2), 10.4, 6.8, C.body)}
      `;
      return { html, activation: act * 0.75, phase };
    },

    'wu-straight-arm-pulldown'(p) {
      const { k, act, phase } = repProfile(p, ['SWEEP', 'SQUEEZE', 'RETURN']);
      const pulley = pt(200, 32);
      const hip = pt(118, 118);
      const sh = pt(128, 74);
      const handAng = lerp(-12, 76, k);
      const hand = polar(sh, 54, handAng);
      const html = `
        ${floor(186)}
        ${cableColumn(208, 16, 186, 32)}
        ${line(pulley, hand, C.cable, 1.7)}
        ${motionArrow(pt(178, 86), pt(158, 134), 0.5)}
        ${taper(hip, pt(114, 150), 15, 11, C.bodyBack)}
        ${taper(pt(114, 150), pt(112, 180), 10.5, 7, C.bodyBack)}
        ${shoe(pt(112, 180), 1, 0, C.bodyBack)}
        ${taper(hip, pt(126, 150), 15.5, 11.5, C.body)}
        ${taper(pt(126, 150), pt(128, 180), 10.8, 7.2, C.body)}
        ${shoe(pt(128, 180), 1)}
        ${taper(hip, sh, 17.5, 20.5, C.body)}
        ${muscleGlow(hip, sh, 0.3, 0.8, -6, 7.5, act * 0.8, 'secondary')}
        ${headSide(pt(136, 56), 1, 9.6, 12, sh)}
        ${taper(sh, hand, 10.2, 6.4, C.body)}
        <rect x="${fmt(hand.x - 4)}" y="${fmt(hand.y - 3)}" width="10" height="6" rx="2" fill="${C.weight}" />
      `;
      return { html, activation: act * 0.72, phase };
    },

    'wu-wrist-circles'(p) {
      const ang = p * Math.PI * 2;
      const ox = Math.cos(ang) * 9;
      const oy = Math.sin(ang) * 9;
      const html = `
        ${floor(186)}
        ${taper(pt(130, 120), pt(125, 180), 15, 9.5, C.body)}
        ${taper(pt(150, 120), pt(155, 180), 15, 9.5, C.body)}
        ${torsoFront(140, 62, 120, 23, 14, 6)}
        ${headFront(pt(140, 44), 10.2)}
        ${taper(pt(116, 68), pt(104, 102), 11, 8.6, C.body)}
        ${taper(pt(164, 68), pt(176, 102), 11, 8.6, C.body)}
        ${taper(pt(104, 102), pt(94, 102), 8.2, 6.4, C.body)}
        ${taper(pt(176, 102), pt(186, 102), 8.2, 6.4, C.body)}
        <circle cx="88" cy="102" r="11" fill="none" stroke="${C.arrow}" stroke-width="1.3" stroke-dasharray="3 3" opacity="0.6" />
        <circle cx="192" cy="102" r="11" fill="none" stroke="${C.arrow}" stroke-width="1.3" stroke-dasharray="3 3" opacity="0.6" />
        <circle cx="${fmt(88 + ox)}" cy="${fmt(102 + oy)}" r="5" fill="${C.secondary}" opacity="0.85" />
        <circle cx="${fmt(192 - ox)}" cy="${fmt(102 + oy)}" r="5" fill="${C.secondary}" opacity="0.85" />
      `;
      return { html, activation: 0.55, phase: 'ROTATE' };
    },

    'wu-light-curls'(p) {
      const frame = SCENES['hammer-curls'](p);
      return {
        html: frame.html.replaceAll(C.primary, C.secondary),
        activation: frame.activation * 0.65,
        phase: 'LIGHT'
      };
    },

    'wu-external-rotation'(p) {
      const { k, act, phase } = repProfile(p, ['OPEN', 'HOLD', 'RETURN']);
      const shL = pt(116, 68);
      const shR = pt(164, 68);
      const elL = pt(112, 102);
      const elR = pt(168, 102);
      const spread = lerp(14, 52, k);
      const handL = pt(140 - spread, 102);
      const handR = pt(140 + spread, 102);
      const html = `
        ${floor(186)}
        ${taper(pt(130, 120), pt(125, 180), 15, 9.5, C.body)}
        ${taper(pt(150, 120), pt(155, 180), 15, 9.5, C.body)}
        ${torsoFront(140, 62, 120, 23, 14, 6)}
        ${headFront(pt(140, 44), 10.2)}
        ${muscleSpot(shL.x - 2, shL.y, 7, 5.5, 0, act * 0.72, 'secondary')}
        ${muscleSpot(shR.x + 2, shR.y, 7, 5.5, 0, act * 0.72, 'secondary')}
        ${taper(shL, elL, 10.8, 8.6, C.body)}
        ${taper(shR, elR, 10.8, 8.6, C.body)}
        ${taper(elL, handL, 8.2, 6.2, C.body)}
        ${taper(elR, handR, 8.2, 6.2, C.body)}
        ${line(handL, handR, C.secondary, lerp(5, 3, k))}
        ${motionArrow(pt(112, 118), pt(84, 118), 0.5)}
        ${motionArrow(pt(168, 118), pt(196, 118), 0.5)}
      `;
      return { html, activation: act * 0.7, phase };
    },

    'wu-leg-swings'(p) {
      const swing = Math.sin(p * Math.PI * 2);
      const hip = pt(142, 114);
      const sh = pt(142, 68);
      const foot = polar(hip, 68, 90 - swing * 38);
      const html = `
        ${floor(186)}
        <line x1="92" y1="36" x2="92" y2="186" stroke="${C.frame}" stroke-width="5" stroke-linecap="round" />
        ${taper(hip, pt(140, 180), 14.5, 8.5, C.bodyBack)}
        ${shoe(pt(140, 180), 1, 0, C.bodyBack)}
        ${taper(sh, pt(94, 84), 9.2, 6.4, C.body)}
        ${taper(hip, sh, 17.5, 20, C.body)}
        ${headSide(pt(146, 50), 1, 9.6, 0, sh)}
        ${taper(hip, foot, 15.5, 7.6, C.body)}
        ${muscleGlow(hip, foot, 0.14, 0.55, 5.5, 6.5, 0.62, 'secondary')}
        ${shoe(foot, 1, -swing * 22)}
        ${motionArrow(pt(108, 168), pt(182, 168), 0.45)}
      `;
      return { html, activation: 0.5 + Math.abs(swing) * 0.25, phase: 'SWING' };
    },

    'wu-bw-squat'(p) {
      const { k, act, phase } = repProfile(p, ['DESCEND', 'HOLD', 'STAND']);
      const hip = pt(lerp(136, 108, k), lerp(114, 144, k));
      const knee = pt(lerp(138, 156, k), lerp(148, 142, k));
      const ankle = pt(138, 180);
      const sh = pt(lerp(136, 134, k), lerp(68, 96, k));
      const hand = pt(lerp(144, 178, k), lerp(108, 96, k));
      const html = `
        ${floor(186)}
        ${motionArrow(pt(196, 86), pt(196, 128), 0.48)}
        ${taper(hip, knee, 16, 12.2, C.body)}
        ${muscleGlow(hip, knee, 0.15, 0.85, -6, 7.5, act * 0.78, 'secondary')}
        ${taper(knee, ankle, 11.2, 7.2, C.body)}
        ${shoe(ankle, 1)}
        ${taper(hip, sh, 18, 20.5, C.body)}
        ${headSide(pt(sh.x + 6, sh.y - 18), 1, 9.6, k * 14, sh)}
        ${taper(sh, hand, 9.8, 6.6, C.body)}
      `;
      return { html, activation: act * 0.75, phase };
    },

    'wu-ramp-sets'(p) {
      const activeIdx = Math.floor(p * 3) % 3;
      const bars = [
        { x: 64, h: 42, lbl: '40%', sub: '8–10 reps' },
        { x: 124, h: 72, lbl: '70%', sub: '4–6 reps' },
        { x: 184, h: 104, lbl: '100%', sub: 'Work set' }
      ];
      const html = `
        ${floor(164)}
        ${bars.map((b, i) => {
          const isOn = i === activeIdx;
          const col = i === 2 ? (isOn ? C.primary : '#c7c2b7') : (isOn ? C.secondary : '#d8d4cb');
          return `
            <rect x="${b.x}" y="${164 - b.h}" width="36" height="${b.h}" rx="7" fill="${col}"${isOn ? ' filter="url(#muscleGlowSoft)"' : ''} />
            <text x="${b.x + 18}" y="${154 - b.h}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" font-weight="600" fill="${isOn ? C.body : C.arrow}">${b.lbl}</text>
            <text x="${b.x + 18}" y="182" text-anchor="middle" font-family="Inter, sans-serif" font-size="10" fill="${C.arrow}">${b.sub}</text>
          `;
        }).join('')}
        ${motionArrow(pt(58, 92), pt(214, 34), 0.5)}
      `;
      return { html, activation: 0.35 + activeIdx * 0.25, phase: activeIdx === 2 ? 'READY' : 'BUILD UP' };
    }
  };

  function createSVG(exerciseId, variant) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 280 210');
    svg.setAttribute('class', 'anim-svg');
    svg.setAttribute('role', 'img');
    const ex = EXERCISES.find((e) => e.id === exerciseId) || (typeof WARMUPS !== 'undefined' && WARMUPS[exerciseId]);
    svg.setAttribute('aria-label', ex ? `Animated demonstration of ${ex.name}` : 'Exercise animation');
    const scene = document.createElementNS(SVG_NS, 'g');
    scene.setAttribute('class', 'scene');
    svg.appendChild(scene);
    render(exerciseId, svg, 0.25, variant);
    return svg;
  }

  function rebuild(exerciseId, svg, variant) {
    render(exerciseId, svg, 0.25, variant);
  }

  function render(exerciseId, svg, progress, variant) {
    syncThemePalette();
    const fn = SCENES[exerciseId];
    if (!fn || !svg) return { activation: 0.5, phase: 'MOVE' };
    const scene = svg.querySelector('.scene');
    const result = fn(progress, variant);
    if (scene) {
      scene.innerHTML = result.html;
    }
    return { activation: result.activation, phase: result.phase };
  }

  return { createSVG, render, rebuild, syncThemePalette };
})();
