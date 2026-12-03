/* =========================================================================
   * 5. LAYERED SVG DRESS-UP "STAR WISH PRINCE"
   * ========================================================================= */
export function renderPrinceSVG(equip, size = 120, ultAura = false) {
    const w = Math.max(0, Math.min(9, equip?.weapon || 0));
    const c = Math.max(0, Math.min(9, equip?.cape || 0));
    const p = Math.max(0, Math.min(9, equip?.pet || 0));
    const capes = [
      ['#1e3a6e', '#f59e0b', '#1e2952'],
      ['#1e40af', '#fde68a', '#1d4ed8'],
      ['#1d4ed8', '#fde047', '#1e40af'],
      ['#64748b', '#e0f2fe', '#334155'],
      ['#0369a1', '#7dd3fc', '#0c4a6e'],
      ['#7c3aed', '#f0abfc', '#4c1d95'],
      ['#b91c1c', '#fbbf24', '#7f1d1d'],
      ['#312e81', '#fde047', '#3730a3'],
      ['#0f766e', '#a5f3fc', '#134e4a'],
      ['#581c87', '#fef08a', '#be123c']
    ][c];
    const weapons = [
      `<g transform="translate(86,74) rotate(16)"><line x1="0" y1="14" x2="0" y2="-22" stroke="#92400e" stroke-width="3.5" stroke-linecap="round"/><circle cx="0" cy="-24" r="4.5" fill="#fde047"/></g>`,
      `<g transform="translate(86,74) rotate(16)"><line x1="0" y1="14" x2="0" y2="-24" stroke="#d97706" stroke-width="3.5"/><polygon points="0,-33 3,-25 10,-25 4.5,-20 6.5,-13 0,-17 -6.5,-13 -4.5,-20 -10,-25 -3,-25" fill="#fef08a" stroke="#b45309" stroke-width="1"/></g>`,
      `<g transform="translate(86,73) rotate(18)"><rect x="-6" y="2" width="12" height="3.5" rx="1.8" fill="#94a3b8"/><polygon points="0,-30 5,-2 0,3 -5,-2" fill="#e2e8f0" stroke="#38bdf8" stroke-width="1.2"/></g>`,
      `<g transform="translate(86,72) rotate(18)"><rect x="-7" y="1" width="14" height="4" rx="2" fill="#cbd5e1"/><polygon points="0,-35 6,-2 0,3 -6,-2" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1.3"/></g>`,
      `<g transform="translate(87,72) rotate(15)"><line x1="0" y1="16" x2="0" y2="-30" stroke="#0284c7" stroke-width="3.2"/><polygon points="0,-40 5.5,-26 0,-22 -5.5,-26" fill="#7dd3fc" stroke="#f0f9ff" stroke-width="1.2"/><circle cx="0" cy="-23" r="3" fill="#fde047"/></g>`,
      `<g transform="translate(87,72) rotate(16)"><line x1="0" y1="16" x2="0" y2="-28" stroke="#c084fc" stroke-width="3.2"/><path d="M-2,-28 C-14,-31 -14,-13 -2,-15 M2,-28 C14,-31 14,-13 2,-15" fill="none" stroke="#f472b6" stroke-width="3.2"/><circle cx="0" cy="-22" r="5" fill="#fde047"/></g>`,
      `<g transform="translate(87,71) rotate(17)"><rect x="-9" y="0" width="18" height="4.5" rx="2" fill="#f59e0b"/><polygon points="0,-37 7.5,-4 0,2 -7.5,-4" fill="#fbbf24" stroke="#fef3c7" stroke-width="1.4"/><circle cx="0" cy="-9" r="3.2" fill="#ef4444"/></g>`,
      `<g transform="translate(87,71) rotate(16)"><line x1="0" y1="16" x2="0" y2="-26" stroke="#8b5cf6" stroke-width="3.6"/><circle cx="0" cy="-31" r="8" fill="none" stroke="#f472b6" stroke-width="2.2"/><polygon points="0,-38 3,-32 9,-31 3,-29 0,-23 -3,-29 -9,-31 -3,-32" fill="#fde047"/></g>`,
      `<g transform="translate(87,71) rotate(17)"><rect x="-10" y="0" width="20" height="4.5" rx="2" fill="#38bdf8"/><polygon points="0,-40 7,-4 0,2 -7,-4" fill="#a5f3fc" stroke="#ffffff" stroke-width="1.5"/><line x1="0" y1="-36" x2="0" y2="0" stroke="#fde047" stroke-width="2"/></g>`,
      `<g transform="translate(87,70) rotate(17)"><path d="M-12,1 Q-6,-7 0,0 Q6,-7 12,1" fill="none" stroke="#fde047" stroke-width="3"/><polygon points="0,-42 8,-4 0,3 -8,-4" fill="#c084fc" stroke="#fef08a" stroke-width="1.8"/><line x1="0" y1="-38" x2="0" y2="1" stroke="#fff" stroke-width="2"/><circle cx="0" cy="-16" r="3.5" fill="#fde047"/></g>`
    ][w];
    const pets = [
      `<g class="pet-bob" transform="translate(20,42)"><circle cx="0" cy="0" r="4" fill="#fef08a" opacity="0.4"/><polygon points="0,-5 1.5,-1.5 5,0 1.5,1.5 0,5 -1.5,1.5 -5,0 -1.5,-1.5" fill="#fef08a"/></g>`,
      `<g class="pet-bob" transform="translate(20,42)"><path d="M-9,6 C-9,-5 9,-5 9,6 Z" fill="#fbbf24" stroke="#fef9c3" stroke-width="1.2"/><circle cx="-3" cy="1" r="1.4" fill="#1e1b4b"/><circle cx="3" cy="1" r="1.4" fill="#1e1b4b"/></g>`,
      `<g class="pet-bob" transform="translate(20,42)"><path d="M-4,5 C-15,3 -14,-8 -5,-4" fill="none" stroke="#fb923c" stroke-width="4" stroke-linecap="round"/><circle cx="1" cy="1" r="7" fill="#ea580c" stroke="#fed7aa" stroke-width="1.2"/><circle cx="-2" cy="-5" r="2.5" fill="#ea580c"/><circle cx="4" cy="-5" r="2.5" fill="#ea580c"/><circle cx="-1" cy="1" r="1.3" fill="#0f172a"/><circle cx="4" cy="1" r="1.3" fill="#0f172a"/></g>`,
      `<g class="pet-bob" transform="translate(20,40)"><ellipse cx="0" cy="2" rx="9" ry="10" fill="#e9d5ff" stroke="#a855f7" stroke-width="1.3"/><polygon points="-7,-5 -9,-11 -3,-7" fill="#c084fc"/><polygon points="7,-5 9,-11 3,-7" fill="#c084fc"/><circle cx="-3" cy="1" r="1.8" fill="#1e1b4b"/><circle cx="3" cy="1" r="1.8" fill="#1e1b4b"/><polygon points="0,3 -2,6 2,6" fill="#f59e0b"/></g>`,
      `<g class="pet-bob" transform="translate(20,41)"><ellipse cx="0" cy="2" rx="8" ry="7" fill="#f8fafc" stroke="#7dd3fc" stroke-width="1.3"/><polygon points="0,-4 -2,-13 3,-4" fill="#fde047" stroke="#f59e0b" stroke-width="0.9"/><path d="M-7,-3 Q-11,-7 -5,-6" fill="none" stroke="#f472b6" stroke-width="2.2"/><circle cx="-2.5" cy="1" r="1.4" fill="#0f172a"/><circle cx="3" cy="1" r="1.4" fill="#0f172a"/></g>`,
      `<g class="pet-bob" transform="translate(20,42)"><path d="M-5,6 C-16,8 -16,-5 -6,-5" fill="none" stroke="#38bdf8" stroke-width="4" stroke-linecap="round"/><ellipse cx="1" cy="1" rx="8" ry="7" fill="#818cf8" stroke="#e0e7ff" stroke-width="1.2"/><polygon points="-4,-5 -7,-13 0,-7" fill="#a855f7"/><polygon points="6,-5 9,-13 2,-7" fill="#a855f7"/><circle cx="-1.5" cy="1" r="1.4" fill="#0f172a"/><circle cx="4" cy="1" r="1.4" fill="#0f172a"/></g>`,
      `<g class="pet-bob" transform="translate(20,40)"><path d="M-14,-3 L-4,2 L-12,7 Z M14,-3 L4,2 L12,7 Z" fill="#f59e0b" stroke="#fef08a" stroke-width="1"/><circle cx="0" cy="1" r="7.5" fill="#d97706" stroke="#fde047" stroke-width="1.3"/><polygon points="0,2 -2.5,5.5 2.5,5.5" fill="#fef08a"/><circle cx="-2.5" cy="0" r="1.4" fill="#0f172a"/><circle cx="2.5" cy="0" r="1.4" fill="#0f172a"/></g>`,
      `<g class="pet-bob" transform="translate(20,39)"><path d="M-15,-2 L-3,2 L-11,8 Z M15,-2 L3,2 L11,8 Z" fill="#7c3aed" stroke="#fde047" stroke-width="1"/><circle cx="0" cy="1" r="8" fill="#5b21b6" stroke="#fbbf24" stroke-width="1.3"/><polygon points="-4,-6 -7,-13 -1,-7" fill="#fde047"/><polygon points="4,-6 7,-13 1,-7" fill="#fde047"/><circle cx="-2.5" cy="0" r="1.6" fill="#fef08a"/><circle cx="2.5" cy="0" r="1.6" fill="#fef08a"/></g>`,
      `<g class="pet-bob" transform="translate(20,39)"><path d="M-15,-4 Q-6,1 -13,8 M15,-4 Q6,1 13,8" fill="none" stroke="#fb7185" stroke-width="3" stroke-linecap="round"/><circle cx="0" cy="1" r="7.5" fill="#e11d48" stroke="#fde047" stroke-width="1.4"/><polygon points="0,-10 -2.5,-5 2.5,-5" fill="#fde047"/><circle cx="-2.5" cy="0" r="1.5" fill="#fef08a"/><circle cx="2.5" cy="0" r="1.5" fill="#fef08a"/></g>`,
      `<g class="pet-bob" transform="translate(20,38)"><path d="M-16,-4 L-3,2 L-13,9 Z M16,-4 L3,2 L13,9 Z" fill="#4f46e5" stroke="#fef08a" stroke-width="1.2"/><circle cx="0" cy="1" r="8.5" fill="#312e81" stroke="#fde047" stroke-width="1.6"/><polygon points="-5,-6 -8,-14 -1,-7" fill="#fde047"/><polygon points="5,-6 8,-14 1,-7" fill="#fde047"/><polygon points="0,-11 -2,-7 2,-7" fill="#38bdf8"/><circle cx="-2.8" cy="0" r="1.7" fill="#fef08a"/><circle cx="2.8" cy="0" r="1.7" fill="#fef08a"/></g>`
    ][p];
    const aura = (c >= 7 || ultAura)
      ? `<circle cx="58" cy="58" r="44" fill="none" stroke="${ultAura ? '#fde047' : '#a78bfa'}" stroke-width="2.5" stroke-dasharray="6 4" opacity="0.85"/>` : '';
    const cloakMarks = c >= 1
      ? `<circle cx="36" cy="88" r="1.8" fill="#fef08a"/><circle cx="79" cy="88" r="1.8" fill="#fef08a"/>` : '';

    return `<svg width="${size}" height="${size}" viewBox="0 0 116 116" class="mx-auto block" role="img" aria-label="Star Wish Prince">
      ${aura}
      <path d="M36,60 L26,102 Q58,108 90,102 L80,60 Z" fill="${capes[0]}" stroke="${capes[1]}" stroke-width="2"/>
      ${cloakMarks}
      ${pets}
      <path d="M43,64 L73,64 L76,99 Q58,103 40,99 Z" fill="${capes[2]}" stroke="${capes[1]}" stroke-width="1.6"/>
      <rect x="42" y="80" width="32" height="5" rx="2.5" fill="#fbbf24"/>
      <path d="M39,61 Q58,72 77,61 L80,69 Q58,79 36,69 Z" fill="${capes[0]}" stroke="${capes[1]}" stroke-width="1.5"/>
      <circle cx="58" cy="68" r="3" fill="#fef08a"/>
      ${weapons}
      <circle cx="58" cy="43" r="18" fill="#fde6cd" stroke="#e2b58e" stroke-width="1.2"/>
      <path d="M39,42 C38,24 50,19 58,19 C69,19 78,26 77,42 C72,33 65,31 58,34 C51,31 44,33 39,42 Z" fill="#fbbf24" stroke="#d97706" stroke-width="1.2"/>
      <polygon points="58,10 60.5,16 67,16 62,20 64,26 58,22.5 52,26 54,20 49,16 55.5,16" fill="#fef08a" stroke="#f59e0b" stroke-width="1"/>
      <circle cx="51" cy="43" r="3.2" fill="#1e1b4b"/><circle cx="65" cy="43" r="3.2" fill="#1e1b4b"/>
      <circle cx="50" cy="41.8" r="1.2" fill="#fff"/><circle cx="64" cy="41.8" r="1.2" fill="#fff"/>
      <path d="M54,51 Q58,54.5 62,51" fill="none" stroke="#9a3412" stroke-width="1.6" stroke-linecap="round"/>
    </svg>`;
  }

  /* =========================================================================
   * 6. ISLAND LANDMARKS & 10 SHADOW BOSSES SVGS
   * ========================================================================= */
export function islandSVG(id, c) {
    const art = {
      m1: `<polygon points="44,44 50,18 56,44" fill="#fef3c7" stroke="#f59e0b" stroke-width="1.6"/><path d="M36,12 L64,34 M62,10 L38,36" stroke="#fde047" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="23" r="3" fill="#f59e0b"/>`,
      m2: `<path d="M32,44 Q50,14 68,44 Z" fill="#065f46" stroke="#34d399" stroke-width="1.8"/><path d="M48,22 Q52,38 50,62" fill="none" stroke="#6ee7b7" stroke-width="7" stroke-linecap="round"/>`,
      m3: `<polygon points="36,44 44,18 52,44" fill="#0284c7" stroke="#bae6fd" stroke-width="1.5"/><polygon points="48,44 56,10 64,44" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1.5"/>`,
      m4: `<polygon points="34,44 48,20 62,44" fill="#f472b6" stroke="#fbcfe8" stroke-width="1.5"/><rect x="54" y="26" width="14" height="14" fill="#fbbf24" transform="rotate(-14 61 33)"/>`,
      m5: `<path d="M50,8 L55,30 L72,16 L60,35 L84,34 L62,42 L78,60 L57,49 L50,72 L45,49 L24,60 L40,42 L16,34 L40,35 L28,16 L45,30 Z" fill="#facc15" stroke="#fff7ae" stroke-width="1.5"/><circle cx="50" cy="40" r="8" fill="#fff7ae" stroke="#b45309" stroke-width="2"/><path d="M50,19 L54,39 L50,35 L46,39 Z" fill="#ef4444"/><path d="M50,61 L46,41 L50,45 L54,41 Z" fill="#38bdf8"/>`,
      m6: `<rect x="46" y="28" width="8" height="16" rx="3" fill="#ecfccb"/><path d="M32,30 C32,14 68,14 68,30 Z" fill="#84cc16" stroke="#d9f99d" stroke-width="1.6"/><circle cx="44" cy="23" r="2.8" fill="#fef08a"/><circle cx="57" cy="22" r="3" fill="#fef08a"/>`,
      m7: `<rect x="28" y="22" width="8" height="22" rx="2" fill="#7c3aed" stroke="#e9d5ff" stroke-width="1.4"/><rect x="64" y="22" width="8" height="22" rx="2" fill="#7c3aed" stroke="#e9d5ff" stroke-width="1.4"/><path d="M32,26 Q50,10 68,26" fill="none" stroke="#fde047" stroke-width="2.5"/>`,
      m8: `<path d="M30,13 L39,22 L30,31 L21,22 Z M70,13 L79,22 L70,31 L61,22 Z M30,35 L39,44 L30,53 L21,44 Z M70,35 L79,44 L70,53 L61,44 Z" fill="#7c2d12" stroke="#fed7aa" stroke-width="1.5"/><path d="M27,22 H33 M70,19 V25 M27,44 H33 M67,44 H73" stroke="#fff7ed" stroke-width="2.5" stroke-linecap="round"/><path d="M43,26 Q50,18 57,26 L54,36 H46 Z" fill="#fb923c" stroke="#ffedd5" stroke-width="1.5"/><path d="M46,37 H54 L58,44 H42 Z" fill="#f97316"/>`,
      m9: `<rect x="32" y="28" width="9" height="16" rx="2" fill="#14b8a6"/><rect x="45" y="14" width="10" height="30" rx="2" fill="#2dd4bf"/><rect x="59" y="22" width="9" height="22" rx="2" fill="#38bdf8"/>`,
      m10: `<polygon points="32,26 50,10 68,26" fill="#fb923c" stroke="#ffedd5" stroke-width="1.6"/><rect x="38" y="26" width="5" height="18" fill="#fed7aa"/><rect x="47.5" y="26" width="5" height="18" fill="#fed7aa"/><rect x="57" y="26" width="5" height="18" fill="#fed7aa"/>`,
      m11: `<path d="M50,8 L68,21 L63,42 L50,51 L37,42 L32,21 Z" fill="#2563eb" stroke="#bfdbfe" stroke-width="2"/><path d="M50,8 V51 M32,21 L63,42 M68,21 L37,42" stroke="#93c5fd" stroke-width="1.5"/><circle cx="50" cy="30" r="7" fill="#dbeafe" opacity=".9"/><text x="50" y="66" text-anchor="middle" fill="#fff" font-size="12" font-weight="900">0.25</text>`,
      m12: `<path d="M31,16 H69 V48 H31 Z" fill="#881337" stroke="#fecdd3" stroke-width="2"/><path d="M35,21 H65 V43 H35 Z" fill="none" stroke="#fb7185" stroke-width="1.8" stroke-dasharray="3 2"/><path d="M31,12 V8 M69,12 V8 M27,16 H23 M27,48 H23" stroke="#fde68a" stroke-width="2"/><path d="M31,10 H69 M25,16 V48" stroke="#fde68a" stroke-width="1.5"/><path d="M48,31 L56,31 M52,27 V35" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`,
      m13: `<path d="M29,14 H71 V52 H29 Z" fill="#4c1d95" stroke="#ddd6fe" stroke-width="2"/><path d="M43,14 V52 M57,14 V52 M29,27 H71 M29,40 H71" stroke="#c4b5fd" stroke-width="1.5"/><rect x="30" y="15" width="12" height="11" fill="#f0abfc"/><rect x="44" y="28" width="12" height="11" fill="#a78bfa"/><rect x="58" y="41" width="12" height="10" fill="#67e8f9"/><path d="M25,56 H75" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
      m14: `<path d="M30,46 V18 M30,46 H75" stroke="#e0f2fe" stroke-width="2"/><rect x="37" y="34" width="8" height="12" rx="1" fill="#22d3ee"/><rect x="49" y="26" width="8" height="20" rx="1" fill="#38bdf8"/><rect x="61" y="13" width="8" height="33" rx="1" fill="#a78bfa"/><path d="M40,31 L53,23 L65,10" fill="none" stroke="#fef08a" stroke-width="2" stroke-dasharray="2 2"/><circle cx="65" cy="10" r="3" fill="#fef08a"/>`
    }[id];
    return `<svg viewBox="0 0 100 72" class="w-20 h-16 mx-auto drop-shadow">
      <path d="M18,44 L82,44 L68,60 L50,68 L32,60 Z" fill="#1e294a" stroke="${c}" stroke-width="1.6"/>
      <ellipse cx="50" cy="44" rx="33" ry="6" fill="#1e3a5f" stroke="${c}" stroke-width="1.8"/>
      ${art}
    </svg>`;
  }

export function gearSVG(category, tier) {
    const colors = ['#cbd5e1', '#60a5fa', '#f472b6', '#a78bfa', '#34d399', '#f97316', '#facc15', '#22d3ee', '#fb7185', '#fde047'];
    const accents = ['#64748b', '#dbeafe', '#fce7f3', '#ede9fe', '#d1fae5', '#ffedd5', '#fef3c7', '#cffafe', '#ffe4e6', '#fff7ae'];
    const index = Number.isInteger(tier) ? Math.max(0, Math.min(9, tier)) : 0;
    const primary = colors[index];
    const accent = accents[index];
    const weaponForms = [
      `<circle cx="50" cy="24" r="13" fill="${primary}" stroke="${accent}" stroke-width="3"/><path d="M50 10 V37 M42 24 H58" stroke="${accent}" stroke-width="2"/>`,
      `<path d="M50 8 L61 24 L50 40 L39 24 Z" fill="${primary}" stroke="${accent}" stroke-width="3"/><path d="M50 40 V78" stroke="${accent}" stroke-width="7" stroke-linecap="round"/>`,
      `<path d="M35 14 L68 44 L57 53 L28 25 Z" fill="${primary}" stroke="${accent}" stroke-width="3"/><path d="M48 47 L66 64 M39 49 L55 33" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>`,
      `<path d="M50 8 L65 48 L57 57 H43 L35 48 Z" fill="${primary}" stroke="${accent}" stroke-width="3"/><path d="M50 18 V47" stroke="#fff" stroke-width="2"/>`,
      `<path d="M50 6 L64 32 L55 42 H45 L36 32 Z" fill="${primary}" stroke="${accent}" stroke-width="3"/><path d="M50 42 V81 M38 60 H62" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>`,
      `<path d="M43 14 Q21 23 35 43 Q42 49 49 39 Q44 29 43 14 M57 14 Q79 23 65 43 Q58 49 51 39 Q56 29 57 14" fill="${primary}" stroke="${accent}" stroke-width="3"/><path d="M50 40 V80 M38 58 H62" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>`,
      `<path d="M50 5 L66 42 L61 62 H39 L34 42 Z" fill="${primary}" stroke="${accent}" stroke-width="3"/><path d="M50 17 V58 M34 48 H66 M50 62 V84" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>`,
      `<circle cx="50" cy="24" r="16" fill="${primary}" stroke="${accent}" stroke-width="3"/><circle cx="50" cy="24" r="23" fill="none" stroke="${accent}" stroke-width="2"/><path d="M50 47 V82 M38 61 H62" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>`,
      `<path d="M50 5 L65 45 L57 55 H43 L35 45 Z" fill="${primary}" stroke="${accent}" stroke-width="3"/><path d="M50 14 V45 M32 26 L20 16 L27 39 M68 26 L80 16 L73 39" fill="${accent}" stroke="${accent}" stroke-width="2"/><path d="M50 55 V84 M36 67 H64" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>`,
      `<path d="M50 3 L68 39 L59 53 H41 L32 39 Z" fill="${primary}" stroke="${accent}" stroke-width="3"/><path d="M50 14 V48 M27 21 L35 42 M73 21 L65 42 M50 53 V86 M34 66 H66" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>`
    ];
    const petBodies = [
      `<circle cx="50" cy="52" r="24"/>`,
      `<path d="M50 25 L76 51 L50 77 L24 51 Z"/>`,
      `<path d="M50 25 L74 43 L65 72 L35 72 L26 43 Z"/>`,
      `<path d="M50 25 L72 37 L72 62 L50 77 L28 62 L28 37 Z"/>`,
      `<path d="M50 25 L77 73 H23 Z"/>`,
      `<path d="M50 24 L75 42 L65 74 H35 L25 42 Z"/>`,
      `<path d="M50 24 L73 35 L77 57 L60 76 H40 L23 57 L27 35 Z"/>`,
      `<path d="M50 22 L77 42 L69 70 L50 80 L31 70 L23 42 Z"/>`,
      `<path d="M50 20 L78 50 L50 80 L22 50 Z"/>`,
      `<path d="M50 21 Q75 25 75 51 Q75 76 50 79 Q25 76 25 51 Q25 26 50 21 Z"/>`
    ];
    const detail = category === 'weapon'
      ? `${weaponForms[index]}<path d="M39 52 H61 M50 53 V78" stroke="#f8fafc" stroke-width="5" stroke-linecap="round"/><path d="M42 80 H58 L54 89 H46 Z" fill="${accent}"/>`
      : category === 'cape'
        ? `<path d="M37 24 Q50 ${29 + index % 4} 63 24 L${75 + index % 3} ${74 + index % 5} Q63 87 50 77 Q37 87 ${25 - index % 3} ${74 + index % 5} Z" fill="${primary}" stroke="${accent}" stroke-width="3"/><path d="M37 27 Q50 38 63 27 M31 65 Q50 73 69 65 M50 36 V75" fill="none" stroke="${accent}" stroke-width="2" opacity=".85"/><path d="M40 23 Q50 31 60 23 L57 17 H43 Z" fill="#f8fafc" stroke="${accent}" stroke-width="2"/><path d="M50 42 L54 49 L62 50 L56 55 L58 63 L50 59 L42 63 L44 55 L38 50 L46 49 Z" fill="${accent}"/>${index >= 6 ? `<path d="M30 42 L18 28 L22 54 M70 42 L82 28 L78 54" fill="none" stroke="${accent}" stroke-width="4"/>` : ''}`
        : `<path d="M50 24 L57 30 L65 27 L68 36 L76 42 L72 51 L76 60 L67 66 L63 75 L53 72 L45 77 L38 70 L29 68 L30 58 L24 51 L30 43 L29 34 L40 32 Z" fill="${primary}" stroke="${accent}" stroke-width="3"/><g fill="${primary}" stroke="${accent}" stroke-width="2.5">${petBodies[index]}</g><path d="M40 51 Q43 47 46 51 M55 51 Q58 47 61 51" fill="none" stroke="#172554" stroke-width="3" stroke-linecap="round"/><circle cx="43" cy="50" r="1" fill="#fff"/><circle cx="58" cy="50" r="1" fill="#fff"/><path d="M47 61 Q51 64 55 61" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><path d="M31 55 L20 61 L33 66 M70 53 L82 59 L68 64" fill="${accent}" stroke="${accent}" stroke-width="2"/>`;
    return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${detail}</svg>`;
}

export function bossSVG(id, c, size = 110) {
    const forms = [
      `<circle cx="60" cy="60" r="34" fill="#1e293b" stroke="${c}" stroke-width="3.5"/><path d="M32,54 Q60,34 88,54 Q60,76 32,54 Z" fill="#334155"/><polygon points="46,48 56,54 46,58" fill="#fef08a"/><polygon points="74,48 64,54 74,58" fill="#fef08a"/>`,
      `<circle cx="60" cy="58" r="32" fill="#064e3b" stroke="${c}" stroke-width="3.5"/><path d="M60,18 V98 M20,58 H100 M32,30 L88,86 M88,30 L32,86" stroke="${c}" stroke-width="2.2" opacity="0.65"/><circle cx="60" cy="58" r="18" fill="#022c22" stroke="#a7f3d0" stroke-width="2"/><circle cx="53" cy="55" r="3.2" fill="#fde047"/><circle cx="67" cy="55" r="3.2" fill="#fde047"/>`,
      `<polygon points="60,16 96,50 82,98 38,98 24,50" fill="#0f172a" stroke="${c}" stroke-width="3.5"/><polygon points="48,50 56,50 52,60" fill="#fde047"/><polygon points="72,50 64,50 68,60" fill="#fde047"/><rect x="46" y="72" width="28" height="6" rx="3" fill="${c}"/>`,
      `<polygon points="60,14 98,58 60,102 22,58" fill="#31102f" stroke="${c}" stroke-width="3.5"/><polygon points="60,28 82,58 60,88 38,58" fill="#500724" stroke="#fbcfe8" stroke-width="1.8"/><rect x="45" y="51" width="11" height="6" rx="2" fill="#fef08a"/><rect x="64" y="51" width="11" height="6" rx="2" fill="#fef08a"/>`,
      `<circle cx="42" cy="44" r="15" fill="#1a2e05" stroke="${c}" stroke-width="3"/><circle cx="78" cy="44" r="15" fill="#1a2e05" stroke="${c}" stroke-width="3"/><ellipse cx="60" cy="84" rx="30" ry="18" fill="#365314" stroke="${c}" stroke-width="3"/><circle cx="40" cy="42" r="3" fill="#fde047"/><circle cx="80" cy="42" r="3" fill="#fde047"/>`,
      `<circle cx="60" cy="58" r="38" fill="none" stroke="${c}" stroke-width="2.2" stroke-dasharray="7 5"/><circle cx="60" cy="58" r="26" fill="#2e1065" stroke="${c}" stroke-width="3.5"/><path d="M36,34 Q28,18 46,28 M84,34 Q92,18 74,28" fill="none" stroke="#fde047" stroke-width="3" stroke-linecap="round"/><circle cx="52" cy="55" r="3.4" fill="#fef08a"/><circle cx="68" cy="55" r="3.4" fill="#fef08a"/>`,
      `<polygon points="28,96 42,32 78,32 92,96" fill="#0f172a" stroke="${c}" stroke-width="3"/><circle cx="60" cy="54" r="19" fill="#134e4a" stroke="#5eead4" stroke-width="2.5"/><circle cx="53" cy="52" r="3.5" fill="#fef08a"/><circle cx="67" cy="52" r="3.5" fill="#fef08a"/>`,
      `<circle cx="60" cy="36" r="22" fill="none" stroke="#fde047" stroke-width="2.5"/><polygon points="60,16 86,52 76,96 44,96 34,52" fill="#431407" stroke="${c}" stroke-width="3.5"/><polygon points="48,48 56,52 48,56" fill="#fef08a"/><polygon points="72,48 64,52 72,56" fill="#fef08a"/><rect x="48" y="68" width="24" height="5" rx="2.5" fill="#fde047"/>`,
      `<path d="M60,54 L14,22 L26,64 Z M60,54 L106,22 L94,64 Z M60,64 L18,86 L34,96 Z M60,64 L102,86 L86,96 Z" fill="#1e1b4b" stroke="${c}" stroke-width="2.4"/><polygon points="60,20 84,58 60,96 36,58" fill="#312e81" stroke="#e0e7ff" stroke-width="3"/><circle cx="60" cy="56" r="9" fill="#0f172a" stroke="#fde047" stroke-width="2"/><circle cx="60" cy="56" r="3.5" fill="#fde047"/>`,
      `<path d="M60,56 L12,24 L22,74 Z M60,56 L108,24 L98,74 Z" fill="#4c0519" stroke="${c}" stroke-width="2.5"/><circle cx="60" cy="60" r="28" fill="#1f0924" stroke="${c}" stroke-width="3.5"/><polygon points="44,36 34,14 52,32" fill="#fbbf24"/><polygon points="76,36 86,14 68,32" fill="#fbbf24"/><polygon points="46,54 57,60 48,64" fill="#fde047"/><polygon points="74,54 63,60 72,64" fill="#fde047"/>`
    ][id - 1] || '';
    return `<svg width="${size}" height="${size}" viewBox="0 0 120 112" class="mx-auto block"><circle cx="60" cy="58" r="48" fill="${c}" opacity="0.13"/>${forms}</svg>`;
  }

const escapeSvgText = value => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function renderBarChart(spec, mode = 'base', lang = 'zh', scaffoldVisual = null) {
  if (!spec || spec.type !== 'barChart') return '';
  const isEn = lang === 'en';
  const scaffold = mode === 'scaffold';
  const scaleStep = Number.isInteger(Number(spec.scaleStep)) && Number(spec.scaleStep) > 0
    ? Number(spec.scaleStep)
    : 1;
  const categories = Array.isArray(spec.categories) ? spec.categories.slice(0, 5) : [];
  const values = Array.isArray(spec.values) ? spec.values.slice(0, categories.length).map(Number) : [];
  if (categories.length < 4 || values.length !== categories.length
    || values.some(value => !Number.isInteger(value) || value <= 0)) return '';
  const requestedDivisions = Number(spec.divisions);
  const divisions = Number.isInteger(requestedDivisions) && requestedDivisions >= 4 && requestedDivisions <= 10
    ? requestedDivisions
    : 10;
  const requestedMax = Number(spec.axisMax);
  const axisMax = Number.isInteger(requestedMax) && requestedMax >= Math.max(...values)
    ? requestedMax
    : Math.ceil(Math.max(...values) / scaleStep) * scaleStep + scaleStep;
  const orientation = spec.orientation === 'horizontal' ? 'horizontal' : 'vertical';
  const targetIndices = [...new Set(
    (scaffoldVisual?.targetIndices || spec.targetIndices || [])
      .map(Number)
      .filter(index => Number.isInteger(index) && index >= 0 && index < categories.length)
  )];
  const title = spec.title?.[lang] ?? spec.title?.zh ?? (isEn ? 'Bar chart' : '棒形圖');
  const unit = spec.unit?.[lang] ?? spec.unit?.zh ?? spec.unit ?? '';
  const text = (value, x, y, { anchor = 'middle', size = 11, fill = '#e2e8f0', weight = 600 } = {}) =>
    `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" dominant-baseline="middle" stroke="#0b132b" stroke-width="3.5" stroke-linejoin="round" style="paint-order: stroke fill;">${escapeSvgText(value)}</text>`;
  const plot = orientation === 'vertical'
    ? { x: 88, y: 62, width: 424, height: 208 }
    : { x: 168, y: 58, width: 344, height: 220 };
  const interval = axisMax / divisions;
  const grids = [];
  const bars = [];
  const labels = [];
  const guides = [];
  const colors = ['#38bdf8', '#fbbf24', '#34d399', '#f472b6', '#a78bfa'];

  if (orientation === 'vertical') {
    for (let index = 0; index <= divisions; index++) {
      const y = plot.y + plot.height - plot.height * index / divisions;
      const tickValue = Math.round(interval * index);
      grids.push(`<line x1="${plot.x}" y1="${y}" x2="${plot.x + plot.width}" y2="${y}" stroke="${index === 0 ? '#cbd5e1' : '#475569'}" stroke-width="${index === 0 ? '2' : '1'}"/>`);
      labels.push(text(String(tickValue), plot.x - 12, y, { anchor: 'end', size: 10 }));
    }
    const slot = plot.width / categories.length;
    const barWidth = Math.min(48, slot * 0.58);
    categories.forEach((category, index) => {
      const value = values[index];
      const x = plot.x + slot * (index + 0.5);
      const height = plot.height * value / axisMax;
      const y = plot.y + plot.height - height;
      const active = scaffold && targetIndices.includes(index);
      bars.push(`<rect x="${x - barWidth / 2}" y="${y}" width="${barWidth}" height="${height}" rx="3" fill="${colors[index % colors.length]}" fill-opacity="0.88" stroke="${active ? '#fb7185' : '#e2e8f0'}" stroke-width="${active ? '3' : '1'}"/>`);
      if (active) {
        guides.push(`<line x1="${plot.x}" y1="${y}" x2="${x}" y2="${y}" stroke="#fb7185" stroke-width="2.5" stroke-dasharray="7 5"/><circle cx="${plot.x}" cy="${y}" r="4" fill="#fb7185" stroke="#fff" stroke-width="1"/>`);
      }
      const name = category?.[lang] ?? category?.zh ?? category;
      labels.push(text(name, x, plot.y + plot.height + 18, { size: 10, fill: '#f8fafc' }));
    });
  } else {
    for (let index = 0; index <= divisions; index++) {
      const x = plot.x + plot.width * index / divisions;
      const tickValue = Math.round(interval * index);
      grids.push(`<line x1="${x}" y1="${plot.y}" x2="${x}" y2="${plot.y + plot.height}" stroke="${index === 0 ? '#cbd5e1' : '#475569'}" stroke-width="${index === 0 ? '2' : '1'}"/>`);
      labels.push(text(String(tickValue), x, plot.y + plot.height + 17, { size: 10 }));
    }
    const slot = plot.height / categories.length;
    const barHeight = Math.min(28, slot * 0.62);
    categories.forEach((category, index) => {
      const value = values[index];
      const y = plot.y + slot * (index + 0.5);
      const width = plot.width * value / axisMax;
      const active = scaffold && targetIndices.includes(index);
      bars.push(`<rect x="${plot.x}" y="${y - barHeight / 2}" width="${width}" height="${barHeight}" rx="3" fill="${colors[index % colors.length]}" fill-opacity="0.88" stroke="${active ? '#fb7185' : '#e2e8f0'}" stroke-width="${active ? '3' : '1'}"/>`);
      if (active) {
        guides.push(`<line x1="${plot.x + width}" y1="${y}" x2="${plot.x + width}" y2="${plot.y + plot.height}" stroke="#fb7185" stroke-width="2.5" stroke-dasharray="7 5"/><circle cx="${plot.x + width}" cy="${plot.y + plot.height}" r="4" fill="#fb7185" stroke="#fff" stroke-width="1"/>`);
      }
      const name = category?.[lang] ?? category?.zh ?? category;
      labels.push(text(name, plot.x - 10, y, { anchor: 'end', size: 10, fill: '#f8fafc' }));
    });
  }

  const axisLabels = orientation === 'vertical'
    ? text(unit, plot.x + 3, plot.y - 10, { anchor: 'start', size: 10, fill: '#cbd5e1' })
    : text(unit, plot.x, plot.y + plot.height + 42, { anchor: 'start', size: 10, fill: '#cbd5e1' });
  const scaffoldNote = scaffold
    ? text(`${isEn ? '1 interval =' : '每 1 格 ='} ${scaleStep} ${unit}`, 280, 43, { size: 12, fill: '#fda4af', weight: 800 })
    : '';
  const allText = `${text(title, 280, 17, { size: 15, fill: '#fef3c7', weight: 800 })}${scaffoldNote}${labels.join('')}${axisLabels}`;
  return `<svg viewBox="0 0 560 340" class="w-full max-w-[560px] min-h-[260px] h-auto mx-auto" role="img" aria-label="${escapeSvgText(title)}">${grids.join('')}${bars.join('')}${guides.join('')}${allText}</svg>`;
}

export function renderGeometryDiagram(diagram, lang = 'zh', mode = 'base', scaffoldVisual = null) {
  if (!diagram || typeof diagram !== 'object') return '';
  if (diagram.type === 'barChart') return renderBarChart(diagram, mode, lang, scaffoldVisual);
  const isEn = lang === 'en';
  const scaffold = mode === 'scaffold';
  const title = isEn ? 'Geometry diagram' : '幾何圖解';
  const unit = escapeSvgText(diagram.unit || '');
  const isMeasure = diagram.type.startsWith('perimeter-') || diagram.type.startsWith('area-');
  const svg = (content, measure = isMeasure) => measure
    ? `<svg viewBox="0 0 560 360" class="w-full max-w-[560px] min-h-[260px] h-auto mx-auto" role="img" aria-label="${title}">${content}</svg>`
    : `<svg viewBox="-80 -80 440 360" class="w-full max-w-sm h-auto mx-auto" role="img" aria-label="${title}">${content}</svg>`;
  const label = (text, x, y, { anchor = 'middle', baseline = 'middle', fill = '#f8fafc', size = 11, weight = 700 } = {}) =>
    `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" dominant-baseline="${baseline}" stroke="#0b132b" stroke-width="4" stroke-linejoin="round" style="paint-order: stroke fill;">${escapeSvgText(text)}</text>`;
  const compassText = (text, x, y, options = {}) => label(text, x, y, { size: 12, ...options });
  const resolveLabelOverlaps = labels => {
    const placed = [];
    return labels.map(item => {
      const width = Math.max(26, item.text.length * item.size * 0.62) + 6;
      const height = item.size + 10;
      const boxAt = position => ({
        left: position.x - (item.anchor === 'start' ? 0 : item.anchor === 'end' ? width : width / 2),
        right: position.x + (item.anchor === 'start' ? width : item.anchor === 'end' ? 0 : width / 2),
        top: item.baseline === 'hanging' ? position.y : position.y - height / 2,
        bottom: item.baseline === 'hanging' ? position.y + height : position.y + height / 2
      });
      let position = { x: item.x, y: item.y };
      let box = boxAt(position), attempts = 0;
      while (placed.some(other => box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top) && attempts < 12) {
        attempts++;
        position = { x: item.x + item.nx * attempts * 14, y: item.y + item.ny * attempts * 14 };
        box = boxAt(position);
      }
      const minX = item.anchor === 'start' ? 8 : item.anchor === 'end' ? 8 + width : 8 + width / 2;
      const maxX = item.anchor === 'start' ? 552 - width : item.anchor === 'end' ? 552 : 552 - width / 2;
      position.x = Math.min(maxX, Math.max(minX, position.x));
      position.y = Math.min(350, Math.max(10, position.y));
      box = boxAt(position);
      placed.push(box);
      return {
        ...item,
        position,
        leader: attempts ? `<line x1="${item.edgeX}" y1="${item.edgeY}" x2="${position.x}" y2="${position.y}" stroke="#94a3b8" stroke-width="1" opacity="0.7"/>` : ''
      };
    });
  };
  const renderMeasureLabels = labels => {
    const resolved = resolveLabelOverlaps(labels);
    return {
      leaders: resolved.map(item => item.leader).join(''),
      texts: resolved.map(item => label(item.text, item.position.x, item.position.y, {
        anchor: item.anchor,
        baseline: item.baseline || 'middle',
        fill: item.fill || '#f8fafc',
        size: item.size,
        weight: 800
      })).join('')
    };
  };
  const fitOrthogonalVertices = vertices => {
    const xs = [...new Set(vertices.map(point => Number(point[0])))].sort((a, b) => a - b);
    const ys = [...new Set(vertices.map(point => Number(point[1])))].sort((a, b) => a - b);
    const fitAxis = (values, start, available) => {
      const gaps = values.slice(1).map((value, index) => Math.max(60, value - values[index]));
      const scale = available / gaps.reduce((sum, gap) => sum + gap, 0);
      const mapped = [start];
      gaps.forEach(gap => mapped.push(mapped[mapped.length - 1] + gap * scale));
      return new Map(values.map((value, index) => [value, mapped[index]]));
    };
    const mapX = fitAxis(xs, 90, 380), mapY = fitAxis(ys, 80, 200);
    return vertices.map(([x, y]) => [mapX.get(Number(x)), mapY.get(Number(y))]);
  };
  const directionNames = isEn
    ? { N: 'N', NE: 'NE', E: 'E', SE: 'SE', S: 'S', SW: 'SW', W: 'W', NW: 'NW' }
    : { N: '北', NE: '東北', E: '東', SE: '東南', S: '南', SW: '西南', W: '西', NW: '西北' };

  if (diagram.type === 'compass-grid') {
    const points = Array.isArray(diagram.points) ? diagram.points : [];
    const origin = diagram.origin, target = diagram.target;
    const pointXY = point => ({ x: 54 + Number(point?.x || 0) * 84, y: 58 + Number(point?.y || 0) * 64 });
    const cells = points.map(point => {
      const { x, y } = pointXY(point);
      const isOrigin = point.x === origin?.x && point.y === origin?.y;
      const isTarget = point.x === target?.x && point.y === target?.y;
      const fill = scaffold && isOrigin ? '#fbbf24' : scaffold && isTarget ? '#fb7185' : '#172554';
      return `<rect x="${x - 30}" y="${y - 18}" width="60" height="36" rx="8" fill="${fill}" fill-opacity="${scaffold && (isOrigin || isTarget) ? '0.8' : '0.55'}" stroke="${isOrigin && scaffold ? '#fef08a' : isTarget && scaffold ? '#fecdd3' : '#64748b'}" stroke-width="1.5"/>`;
    }).join('');
    const names = points.map(point => {
      const { x, y } = pointXY(point);
      return label(point.name?.[lang] ?? point.name?.zh ?? '', x, y, { size: 10, weight: 500 });
    }).join('');
    let arrow = '';
    if (scaffold && origin && target) {
      const from = pointXY(origin), to = pointXY(target);
      arrow = `<defs><marker id="geo-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#fb7185"/></marker></defs><line x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}" stroke="#fb7185" stroke-width="3" marker-end="url(#geo-arrow)"/>`;
    }
    return svg(`<path d="M54 38H222 M54 102H222 M54 166H222 M54 38V166 M138 38V166 M222 38V166" stroke="#64748b" stroke-width="1" stroke-dasharray="3 3" opacity="0.5"/>${arrow}${cells}${names}${compassText(isEn ? 'N ↑' : '北 ↑', 140, 18)}`);
  }

  if (diagram.type === 'compass-turn') {
    const compass = Object.entries(directionNames).map(([code, directionLabel], index) => {
      const angle = index * Math.PI / 4 - Math.PI / 2;
      const x = 140 + Math.cos(angle) * 72, y = 105 + Math.sin(angle) * 72;
      const active = scaffold && (diagram.rotate?.start === code || diagram.rotate?.end === code);
      return compassText(directionLabel, x, y, { fill: active ? '#fbbf24' : '#cbd5e1', size: directionLabel.length > 2 ? 10 : 12, weight: active ? 800 : 500 });
    }).join('');
    const start = diagram.rotate?.start, end = diagram.rotate?.end;
    const startIndex = Object.keys(directionNames).indexOf(start);
    const endIndex = Object.keys(directionNames).indexOf(end);
    let arrow = '';
    if (scaffold && startIndex >= 0 && endIndex >= 0) {
      const a = startIndex * Math.PI / 4 - Math.PI / 2, b = endIndex * Math.PI / 4 - Math.PI / 2;
      arrow = `<path d="M${140 + Math.cos(a) * 32} ${105 + Math.sin(a) * 32} A32 32 0 0 ${diagram.rotate?.clockwise ? 1 : 0} ${140 + Math.cos(b) * 32} ${105 + Math.sin(b) * 32}" fill="none" stroke="#fb7185" stroke-width="3" marker-end="url(#geo-arrow)"/>`;
    }
    const turnLabel = scaffold && diagram.rotate ? label(`${diagram.rotate.degrees}°`, 140, 105, { fill: '#fef3c7' }) : '';
    return svg(`<defs><marker id="geo-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#fb7185"/></marker></defs><circle cx="140" cy="105" r="52" fill="#172554" fill-opacity="0.6" stroke="#64748b" stroke-width="1.5"/>${arrow}${compass}${turnLabel}`);
  }

  if (diagram.type === 'perimeter-polygon') {
    const vertices = Array.isArray(diagram.vertices) ? diagram.vertices : [];
    if (vertices.length < 3) return '';
    const fittedVertices = fitOrthogonalVertices(vertices);
    const points = fittedVertices.map(point => `${point[0]},${point[1]}`).join(' ');
    const signedArea = fittedVertices.reduce((area, point, index) => {
      const next = fittedVertices[(index + 1) % fittedVertices.length];
      return area + Number(point[0]) * Number(next[1]) - Number(next[0]) * Number(point[1]);
    }, 0);
    const labels = fittedVertices.map((point, index) => {
      const next = fittedVertices[(index + 1) % fittedVertices.length];
      const x1 = Number(point[0]), y1 = Number(point[1]);
      const x2 = Number(next[0]), y2 = Number(next[1]);
      const dx = x2 - x1, dy = y2 - y1;
      const length = Math.hypot(dx, dy) || 1;
      const orientation = signedArea >= 0 ? 1 : -1;
      const nx = orientation * dy / length, ny = orientation * -dx / length;
      const x = (x1 + x2) / 2 + nx * 16;
      const y = (y1 + y2) / 2 + ny * 16;
      const anchor = nx > 0.5 ? 'start' : nx < -0.5 ? 'end' : 'middle';
      const baseline = ny > 0.5 ? 'hanging' : 'middle';
      const text = `${diagram.sideLabels?.[index] ?? ''}${unit ? ` ${unit}` : ''}`;
      return {
        text, x, y, nx, ny,
        edgeX: (x1 + x2) / 2,
        edgeY: (y1 + y2) / 2,
        anchor, baseline, size: 17,
        fill: scaffold ? '#fecaca' : '#f8fafc'
      };
    });
    const resolvedLabels = renderMeasureLabels(labels);
    const unknownEdge = scaffold && scaffoldVisual?.highlightUnknown && fittedVertices.length > 5
      ? `<line x1="${fittedVertices[5][0]}" y1="${fittedVertices[5][1]}" x2="${fittedVertices[0][0]}" y2="${fittedVertices[0][1]}" stroke="#fbbf24" stroke-width="5"/>`
      : '';
    return svg(`<polygon points="${points}" fill="${scaffold ? '#1e3a5f' : 'none'}" fill-opacity="${scaffold ? '0.5' : '1'}" stroke="${scaffold ? '#ef4444' : '#93c5fd'}" stroke-width="${scaffold ? '5' : '2.5'}" stroke-linejoin="round"/>${unknownEdge}${resolvedLabels.leaders}${resolvedLabels.texts}`);
  }

  if (diagram.type === 'perimeter-rectangle' || diagram.type === 'area-rectangle') {
    const width = Number(diagram.width), height = Number(diagram.height);
    const x = 90, y = 80, w = 380, h = 200;
    const rect = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${scaffold ? '#2563eb' : 'none'}" fill-opacity="${scaffold ? '0.28' : '1'}" stroke="${scaffold ? '#ef4444' : '#93c5fd'}" stroke-width="${scaffold ? '5' : '2.5'}"/>`;
    const labels = renderMeasureLabels([
      { text: `${width} ${unit}`, x: x + w / 2, y: y - 18, nx: 0, ny: -1, edgeX: x + w / 2, edgeY: y, anchor: 'middle', size: 17 },
      { text: `${height} ${unit}`, x: x + w + 16, y: y + h / 2, nx: 1, ny: 0, edgeX: x + w, edgeY: y + h / 2, anchor: 'start', size: 17 }
    ]);
    const areaLabel = diagram.type === 'area-rectangle'
      ? label(isEn ? 'Area' : '面積', x + w / 2, y + h / 2, { fill: '#bfdbfe', size: 18, weight: 800 })
      : '';
    return svg(`${rect}${labels.leaders}${labels.texts}${areaLabel}`);
  }

  if (diagram.type === 'area-split-l') {
    const width = Number(diagram.width), height = Number(diagram.height);
    const cutWidth = Number(diagram.cutWidth), cutHeight = Number(diagram.cutHeight);
    const x = 90, y = 80, w = 380, h = 200;
    const minRegion = 60;
    const splitLine = diagram.splitLine || {
      x1: 0,
      y1: cutHeight / height,
      x2: (width - cutWidth) / width,
      y2: cutHeight / height
    };
    const horizontalRatio = Math.min(1 - minRegion / w, Math.max(minRegion / w, splitLine.x1));
    const verticalRatio = Math.min(1 - minRegion / h, Math.max(minRegion / h, splitLine.y1));
    const splitX = x + w * horizontalRatio;
    const splitY = y + h * verticalRatio;
    const shape = `M${x},${y} H${x + w} V${splitY} H${splitX} V${y + h} H${x} Z`;
    const regions = scaffold
      ? `<rect x="${x}" y="${y}" width="${w}" height="${splitY - y}" fill="#fbbf24" fill-opacity="0.32"/><rect x="${x}" y="${splitY}" width="${splitX - x}" height="${y + h - splitY}" fill="#38bdf8" fill-opacity="0.28"/>`
      : '';
    const splitPath = `M${x} ${splitY} L${splitX} ${splitY}`;
    const splitDivider = `<path d="${splitPath}" fill="none" stroke="${scaffold ? '#ef4444' : '#e2e8f0'}" stroke-width="${scaffold ? '3' : '2'}"/>`;
    const areaLabels = scaffold
      ? `${label(isEn ? 'Shape A' : '圖形 A', x + w / 2, (y + splitY) / 2, { fill: '#fef3c7', size: 16, weight: 800 })}${label(isEn ? 'Shape B' : '圖形 B', (x + splitX) / 2, (splitY + y + h) / 2, { fill: '#e0f2fe', size: 16, weight: 800 })}`
      : `${label('A', x + w / 2, (y + splitY) / 2, { fill: '#f8fafc', size: 18, weight: 800 })}${label('B', (x + splitX) / 2, (splitY + y + h) / 2, { fill: '#f8fafc', size: 18, weight: 800 })}`;
    const outerShape = `<path d="${shape}" fill="${scaffold ? '#2563eb' : 'none'}" fill-opacity="${scaffold ? '0.12' : '1'}" stroke="#93c5fd" stroke-width="2.5" stroke-linejoin="round"/>`;
    const perimeterLabels = renderMeasureLabels([
      { text: `${width} ${unit}`, x: x + w / 2, y: y - 18, nx: 0, ny: -1, edgeX: x + w / 2, edgeY: y, anchor: 'middle', size: 17 },
      { text: `${height} ${unit}`, x: x - 16, y: y + h / 2, nx: -1, ny: 0, edgeX: x, edgeY: y + h / 2, anchor: 'end', size: 17 }
    ]);
    const scaffoldEquation = scaffold
      ? label(
        isEn
          ? `Shape A (${width}×${cutHeight}) + Shape B (${width - cutWidth}×${height - cutHeight})`
          : `圖形 A (${width}×${cutHeight}) + 圖形 B (${width - cutWidth}×${height - cutHeight})`,
        x + w / 2,
        312,
        { fill: '#f8fafc', size: 13, weight: 700 }
      )
      : '';
    return svg(`${regions}${outerShape}${splitDivider}${areaLabels}${perimeterLabels.leaders}${perimeterLabels.texts}${scaffoldEquation}`);
  }

  if (diagram.type === 'area-cutout') {
    const width = Number(diagram.width), height = Number(diagram.height);
    const holeWidth = Number(diagram.holeWidth), holeHeight = Number(diagram.holeHeight);
    const x = 90, y = 80, w = 380, h = 200;
    const cutout = diagram.cutout || {
      x: (width - holeWidth) / (2 * width),
      y: (height - holeHeight) / (2 * height),
      width: holeWidth / width,
      height: holeHeight / height
    };
    const minCutout = 72;
    const cutoutWidthRatio = Math.min(1 - 2 * minCutout / w, Math.max(minCutout / w, cutout.width));
    const cutoutHeightRatio = Math.min(1 - 2 * minCutout / h, Math.max(minCutout / h, cutout.height));
    const hw = w * cutoutWidthRatio, hh = h * cutoutHeightRatio;
    const hx = x + (w - hw) / 2, hy = y + (h - hh) / 2;
    const shape = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${scaffold ? '#38bdf8' : 'none'}" fill-opacity="${scaffold ? '0.25' : '1'}" stroke="${scaffold ? '#ef4444' : '#93c5fd'}" stroke-width="${scaffold ? '4' : '2.5'}"/><rect x="${hx}" y="${hy}" width="${hw}" height="${hh}" fill="${scaffold ? '#0f172a' : 'none'}" stroke="${scaffold ? '#fb7185' : '#e2e8f0'}" stroke-width="2" stroke-dasharray="6 4"/>`;
    const labels = renderMeasureLabels([
      { text: `${width} ${unit}`, x: x + w / 2, y: y - 18, nx: 0, ny: -1, edgeX: x + w / 2, edgeY: y, anchor: 'middle', size: 17 },
      { text: `${height} ${unit}`, x: x - 16, y: y + h / 2, nx: -1, ny: 0, edgeX: x, edgeY: y + h / 2, anchor: 'end', size: 17 },
      { text: `${holeWidth} ${unit}`, x: hx + hw / 2, y: hy - 16, nx: 0, ny: -1, edgeX: hx + hw / 2, edgeY: hy, anchor: 'middle', size: 16 },
      { text: `${holeHeight} ${unit}`, x: hx - 14, y: hy + hh / 2, nx: -1, ny: 0, edgeX: hx, edgeY: hy + hh / 2, anchor: 'end', size: 16 }
    ]);
    const prompt = scaffold
      ? label(isEn ? 'Subtract the cut-out area' : '減去挖空部分面積', x + w / 2, 312, { fill: '#fda4af', size: 13, weight: 700 })
      : '';
    return svg(`${shape}${labels.leaders}${labels.texts}${prompt}`);
  }
  return '';
}

export function renderScaffoldSVG(visual, lang = 'zh') {
  if (!visual || typeof visual !== 'object') return '';
  const isEn = lang === 'en';
  if (visual.type === 'factor-lists') {
    const commonFactors = new Set((visual.commonFactors || []).map(Number));
    const rows = (visual.numbers || []).slice(0, 2).map((item, rowIndex) => {
      const y = 20 + rowIndex * 42;
      const factors = (item.factors || []).slice(0, 9);
      const shapes = factors.map((factor, index) => {
        const x = 64 + index * 32;
        const common = commonFactors.has(Number(factor));
        return `<rect x="${x}" y="${y}" width="28" height="27" rx="6" fill="${common ? '#fbbf24' : '#1e3a5f'}" stroke="${common ? '#fde68a' : '#64748b'}" stroke-width="1.2"/>`;
      }).join('');
      const texts = factors.map((factor, index) => {
        const x = 78 + index * 32;
        const common = commonFactors.has(Number(factor));
        return `<text x="${x}" y="${y + 14}" fill="${common ? '#172554' : '#f8fafc'}" font-size="12" font-weight="800" text-anchor="middle" dominant-baseline="middle" stroke="#0b132b" stroke-width="3" stroke-linejoin="round" style="paint-order:stroke fill;">${escapeSvgText(factor)}</text>`;
      }).join('');
      const number = `<text x="12" y="${y + 14}" fill="#bfdbfe" font-size="13" font-weight="800" dominant-baseline="middle" stroke="#0b132b" stroke-width="3" stroke-linejoin="round" style="paint-order:stroke fill;">${escapeSvgText(item.value)}:</text>`;
      return { shapes, texts: `${number}${texts}` };
    });
    const shapes = rows.map(row => row.shapes).join('');
    const texts = rows.map(row => row.texts).join('');
    const note = isEn ? 'Highlighted values are common factors' : '金色數字是共同因數';
    const ariaLabel = isEn ? 'Factor lists with common factors highlighted' : '已標示共同因數的因數列表';
    return `<svg viewBox="0 0 360 116" class="w-full max-w-sm h-auto mx-auto" role="img" aria-label="${ariaLabel}">${shapes}${texts}<text x="180" y="106" fill="#fde68a" font-size="11" font-weight="700" text-anchor="middle" dominant-baseline="middle" stroke="#0b132b" stroke-width="3" stroke-linejoin="round" style="paint-order:stroke fill;">${note}</text></svg>`;
  }
  if (visual.type === 'fraction-bar') {
    const parts = Math.max(2, Math.min(100, Number(visual.parts) || 10));
    const filled = Math.max(0, Math.min(parts, Number(visual.filled) || 0));
    const columns = parts > 12 ? 10 : parts;
    const rows = Math.ceil(parts / columns);
    const cellWidth = 240 / columns, cellHeight = Math.min(28, 54 / rows);
    const cells = Array.from({ length: parts }, (_, index) => {
      const x = 10 + (index % columns) * cellWidth;
      const y = 8 + Math.floor(index / columns) * cellHeight;
      return `<rect x="${x}" y="${y}" width="${cellWidth}" height="${cellHeight}" fill="${index < filled ? '#fbbf24' : '#1e293b'}" stroke="#fde68a" stroke-width="0.7"/>`;
    }).join('');
    return `<svg viewBox="0 0 260 82" class="w-full max-w-sm h-20 mx-auto" role="img" aria-label="${isEn ? 'Fraction bar' : '分數條'}">${cells}<text x="130" y="76" fill="#e2e8f0" font-size="12" text-anchor="middle" dominant-baseline="middle" stroke="#0b132b" stroke-width="4" stroke-linejoin="round" style="paint-order: stroke fill;">${filled}/${parts}</text></svg>`;
  }
  if (visual.type === 'place-value-chart') {
    const labels = isEn ? ['Ones', 'Tenths', 'Hundredths'] : ['個位', '十分位', '百分位'];
    const cells = labels.map((label, index) => {
      const x = 10 + index * 80;
      const val = escapeSvgText(visual.values?.[index] ?? (index === 0 ? '0' : '□'));
      return {
        shape: `<rect x="${x}" y="16" width="76" height="48" rx="6" fill="#172554" stroke="#93c5fd" stroke-width="1.5"/>`,
        text: `<text x="${x + 38}" y="35" fill="#bfdbfe" font-size="10" text-anchor="middle" dominant-baseline="middle" stroke="#0b132b" stroke-width="4" stroke-linejoin="round" style="paint-order: stroke fill;">${label}</text><text x="${x + 38}" y="55" fill="#f8fafc" font-size="16" font-weight="700" text-anchor="middle" dominant-baseline="middle" stroke="#0b132b" stroke-width="4" stroke-linejoin="round" style="paint-order: stroke fill;">${val}</text>`
      };
    });
    const shapes = cells.map(cell => cell.shape).join('');
    const texts = cells.map(cell => cell.text).join('');
    return `<svg viewBox="0 0 260 76" class="w-full max-w-sm h-20 mx-auto" role="img" aria-label="${isEn ? 'Decimal place value chart' : '小數位值表'}">${shapes}${texts}</svg>`;
  }
  if (visual.type === 'bar-model' && visual.model) {
    const caption = escapeSvgText(visual.caption?.[lang] || visual.caption?.zh || '');
    const commonTextStyle = 'stroke="#0b132b" stroke-width="3" stroke-linejoin="round" style="paint-order:stroke fill;"';
    const labelTexts = [];
    const shapes = [];
    let viewHeight = 154;

    if (visual.model === 'groups') {
      const bars = (visual.bars || []).slice(0, 2);
      viewHeight = Math.max(100, 18 + bars.length * 50 + 32);
      bars.forEach((bar, rowIndex) => {
        const y = 18 + rowIndex * 50;
        const groupCount = Math.max(0, Math.floor(Number(bar.groupCount) || 0));
        const groupSize = Number(bar.groupSize) || 0;
        const remainder = Math.max(0, Number(bar.remainder) || 0);
        const shownCount = Math.min(groupCount, 6);
        const hasEllipsis = groupCount > shownCount;
        const hasRemainder = remainder > 0;
        const slots = shownCount + (hasEllipsis ? 1 : 0) + (hasRemainder ? 1 : 0);
        const cellWidth = Math.min(64, 360 / Math.max(1, slots));
        const width = hasEllipsis || hasRemainder ? cellWidth : Math.min(360, Math.max(62, cellWidth * shownCount));
        let x = 132;
        const label = escapeSvgText(bar.label || '');
        labelTexts.push(`<text x="10" y="${y + 17}" fill="#f8fafc" font-size="13" font-weight="800" dominant-baseline="middle" ${commonTextStyle}>${label}</text>`);
        for (let index = 0; index < shownCount; index += 1) {
          shapes.push(`<rect x="${x}" y="${y}" width="${cellWidth - 2}" height="31" rx="4" fill="#1e3a5f" stroke="#93c5fd" stroke-width="1.2"/>`);
          labelTexts.push(`<text x="${x + (cellWidth - 2) / 2}" y="${y + 16}" fill="#fef3c7" font-size="11" font-weight="800" text-anchor="middle" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(groupSize)}</text>`);
          x += cellWidth;
        }
        if (hasEllipsis) {
          labelTexts.push(`<text x="${x + cellWidth / 2}" y="${y + 16}" fill="#fbbf24" font-size="16" font-weight="900" text-anchor="middle" dominant-baseline="middle" ${commonTextStyle}>…</text>`);
          x += cellWidth;
        }
        if (hasRemainder) {
          const remainderWidth = Math.max(32, Math.min(cellWidth, cellWidth * remainder / Math.max(1, groupSize)));
          shapes.push(`<rect x="${x}" y="${y}" width="${remainderWidth}" height="31" rx="4" fill="#78350f" stroke="#fbbf24" stroke-width="1.2"/>`);
          labelTexts.push(`<text x="${x + remainderWidth / 2}" y="${y + 16}" fill="#fef3c7" font-size="10" font-weight="800" text-anchor="middle" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(remainder)}</text>`);
        }
        const groupNote = `${groupCount} ${isEn ? 'groups' : '組'}`;
        labelTexts.push(`<text x="548" y="${y + 17}" fill="#bfdbfe" font-size="10" text-anchor="end" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(groupNote)}</text>`);
        if (!groupCount && Number.isFinite(Number(bar.total))) {
          labelTexts.push(`<text x="${132 + width / 2}" y="${y + 16}" fill="#fef3c7" font-size="12" font-weight="800" text-anchor="middle" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(bar.total)}</text>`);
        }
      });
    } else if (visual.model === 'part-whole') {
      viewHeight = 118;
      const bar = visual.bars?.[0] || {};
      const segments = (bar.segments || []).slice(0, 4);
      const totalSize = segments.reduce((sum, segment) => sum + (Number(segment.value) || 0), 0) || 1;
      const segmentWidths = segments.map(segment => 430 * (Number(segment.value) || 0) / totalSize);
      const narrowIndexes = segmentWidths.map((width, index) => width < 46 ? index : -1).filter(index => index >= 0);
      if (narrowIndexes.length && narrowIndexes.length < segments.length) {
        const remainingWidth = 430 - narrowIndexes.length * 46;
        const flexibleTotal = segmentWidths.reduce((sum, width, index) => sum + (narrowIndexes.includes(index) ? 0 : width), 0);
        segmentWidths.forEach((width, index) => {
          segmentWidths[index] = narrowIndexes.includes(index)
            ? 46
            : remainingWidth * width / flexibleTotal;
        });
      } else if (segments.length > 1 && narrowIndexes.length === segments.length) {
        segmentWidths.fill(430 / segments.length);
      }
      let x = 70;
      labelTexts.push(`<text x="10" y="42" fill="#f8fafc" font-size="13" font-weight="800" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(bar.label || (isEn ? 'Parts' : '部分'))}</text>`);
      segments.forEach((segment, index) => {
        const segmentWidth = segmentWidths[index];
        const fill = index % 2 ? '#0e7490' : '#1d4ed8';
        shapes.push(`<rect x="${x}" y="25" width="${segmentWidth}" height="38" fill="${fill}" stroke="#bfdbfe" stroke-width="1.2"/>`);
        labelTexts.push(`<text x="${x + segmentWidth / 2}" y="45" fill="#f8fafc" font-size="12" font-weight="800" text-anchor="middle" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(segment.label)}</text>`);
        x += segmentWidth;
      });
      labelTexts.push(`<text x="500" y="78" fill="#fef3c7" font-size="13" font-weight="800" text-anchor="end" dominant-baseline="middle" ${commonTextStyle}>${isEn ? 'Whole:' : '整體：'} ${escapeSvgText(bar.total)}</text>`);
    } else if (visual.model === 'compare') {
      const bars = (visual.bars || []).slice(0, 4);
      viewHeight = Math.max(110, 30 + bars.length * 29);
      const maxValue = Math.max(1, ...bars.map(bar => Math.abs(Number(bar.value) || 0)));
      bars.forEach((bar, index) => {
        const y = 10 + index * 29;
        const barWidth = Math.max(4, 360 * Math.abs(Number(bar.value) || 0) / maxValue);
        shapes.push(`<rect x="68" y="${y}" width="${barWidth}" height="20" rx="4" fill="${index % 2 ? '#0e7490' : '#1d4ed8'}" stroke="#93c5fd" stroke-width="1"/>`);
        labelTexts.push(`<text x="12" y="${y + 11}" fill="#f8fafc" font-size="12" font-weight="800" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(bar.label || '')}</text>`);
        labelTexts.push(`<text x="${Math.min(530, 76 + barWidth)}" y="${y + 11}" fill="#fef3c7" font-size="11" font-weight="800" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(bar.value)}</text>`);
      });
    } else if (visual.model === 'factor-list') {
      const rows = (visual.bars || []).slice(0, 2);
      viewHeight = Math.max(110, 54 + rows.length * 38);
      rows.forEach((bar, rowIndex) => {
        const y = 12 + rowIndex * 38;
        const values = (bar.values || []).slice(0, 10);
        const commonValues = new Set((bar.commonValues || []).map(Number));
        labelTexts.push(`<text x="8" y="${y + 14}" fill="#f8fafc" font-size="12" font-weight="800" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(bar.label)}:</text>`);
        values.forEach((value, index) => {
          const x = 66 + index * 42;
          const common = commonValues.has(Number(value));
          shapes.push(`<rect x="${x}" y="${y}" width="38" height="27" rx="4" fill="${common ? '#fbbf24' : '#1e3a5f'}" stroke="${common ? '#fde68a' : '#64748b'}" stroke-width="1.2"/>`);
          labelTexts.push(`<text x="${x + 19}" y="${y + 14}" fill="${common ? '#172554' : '#f8fafc'}" font-size="11" font-weight="800" text-anchor="middle" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(value)}</text>`);
        });
      });
    } else if (visual.model === 'place-value') {
      viewHeight = 130;
      const bars = (visual.bars || []).slice(0, 3);
      bars.forEach((bar, index) => {
        const x = 8 + index * 180;
        shapes.push(`<rect x="${x}" y="20" width="170" height="54" rx="7" fill="#1e3a5f" stroke="#93c5fd" stroke-width="1.2"/>`);
        labelTexts.push(`<text x="${x + 85}" y="38" fill="#bfdbfe" font-size="11" text-anchor="middle" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(bar.place?.[lang] || bar.place?.zh || '')}</text>`);
        labelTexts.push(`<text x="${x + 85}" y="60" fill="#fef3c7" font-size="18" font-weight="800" text-anchor="middle" dominant-baseline="middle" ${commonTextStyle}>${escapeSvgText(bar.label)}</text>`);
      });
    } else if (visual.model === 'fraction') {
      viewHeight = 116;
      const denominator = Math.max(1, Math.min(100, Math.floor(Number(visual.denominator) || 1)));
      const numerator = Math.max(0, Math.min(denominator, Math.floor(Number(visual.numerator) || 0)));
      const width = 430, x = 55, y = 24;
      shapes.push(`<rect x="${x}" y="${y}" width="${width}" height="38" rx="5" fill="#1e293b" stroke="#fde68a" stroke-width="1.5"/>`);
      shapes.push(`<rect x="${x}" y="${y}" width="${width * numerator / denominator}" height="38" rx="5" fill="#fbbf24"/>`);
      for (let index = 1; index < Math.min(denominator, 10); index += 1) {
        const lineX = x + width * index / Math.min(denominator, 10);
        shapes.push(`<line x1="${lineX}" y1="${y}" x2="${lineX}" y2="${y + 38}" stroke="#f8fafc" stroke-opacity=".7" stroke-width="1"/>`);
      }
      labelTexts.push(`<text x="270" y="84" fill="#fef3c7" font-size="14" font-weight="800" text-anchor="middle" dominant-baseline="middle" ${commonTextStyle}>${numerator}/${denominator}</text>`);
    }

    const ariaLabel = isEn ? 'Number bar model' : '數範疇棒形圖';
    const captionText = caption
      ? `<text x="280" y="${viewHeight - 8}" fill="#fde68a" font-size="11" font-weight="700" text-anchor="middle" dominant-baseline="middle" ${commonTextStyle}>${caption}</text>`
      : '';
    return `<svg viewBox="0 0 560 ${viewHeight}" class="w-full max-w-xl h-auto mx-auto" role="img" aria-label="${ariaLabel}">${shapes.join('')}${labelTexts.join('')}${captionText}</svg>`;
  }
  if (visual.type === 'bar-model') {
    const labels = (visual.labels || []).slice(0, 3);
    const bars = labels.map((label, index) => {
      const y = 12 + index * 29;
      const text = escapeSvgText(typeof label === 'string' ? label : label?.[lang] ?? label?.zh);
      return {
        shape: `<rect x="92" y="${y}" width="${index === 0 ? 150 : 112}" height="20" rx="5" fill="${index === 0 ? '#f59e0b' : '#38bdf8'}" opacity="0.8"/>`,
        text: `<text x="8" y="${y + 15}" fill="#e2e8f0" font-size="11" dominant-baseline="middle" stroke="#0b132b" stroke-width="4" stroke-linejoin="round" style="paint-order: stroke fill;">${text}</text>`
      };
    });
    const shapes = bars.map(bar => bar.shape).join('');
    const texts = bars.map(bar => bar.text).join('');
    return `<svg viewBox="0 0 260 ${Math.max(48, labels.length * 29 + 4)}" class="w-full max-w-sm mx-auto" role="img" aria-label="${isEn ? 'Bar model' : '棒形圖'}">${shapes}${texts}</svg>`;
  }
  const expression = escapeSvgText(visual.expression || '□');
  const label = escapeSvgText(visual.label || (isEn ? 'Equation structure' : '算式結構'));
  return `<svg viewBox="0 0 320 76" class="w-full max-w-md h-20 mx-auto" role="img" aria-label="${label}"><rect x="4" y="8" width="312" height="60" rx="12" fill="#172554" stroke="#fbbf24" stroke-width="1.5"/><text x="160" y="48" fill="#fef3c7" font-size="20" font-weight="700" text-anchor="middle" dominant-baseline="middle" stroke="#0b132b" stroke-width="4" stroke-linejoin="round" style="paint-order: stroke fill;">${expression}</text></svg>`;
}

export function renderShapeSplitScaffold(question, visual, lang = 'zh') {
  const source = question?.svgBi?.[lang] || question?.svgBi?.zh || visual?.svg?.[lang] || visual?.svg?.zh;
  if (typeof source !== 'string' || !source.includes('</svg>')) return '';
  const caption = visual?.caption?.[lang] || visual?.caption?.zh || (lang === 'en'
    ? 'Pieces created by the cut'
    : '剪開後的圖形');
  const markers = (Array.isArray(visual?.parts) ? visual.parts : []).map((part, index) => {
    const x = Number(part?.x), y = Number(part?.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return '';
    const color = index % 2 ? '#0e7490' : '#7c3aed';
    const label = escapeSvgText(part?.label || String.fromCharCode(65 + index));
    return `<g aria-hidden="true"><circle cx="${x}" cy="${y}" r="9" fill="${color}" fill-opacity=".92" stroke="#fff" stroke-width="1.5"/><text x="${x}" y="${y + 0.5}" fill="#fff" font-size="10" font-weight="900" text-anchor="middle" dominant-baseline="middle" stroke="#0b132b" stroke-width="3" stroke-linejoin="round" style="paint-order:stroke fill;">${label}</text></g>`;
  }).join('');
  const accessibleSvg = source.replace('<svg ', `<svg role="img" aria-label="${escapeSvgText(caption)}" `);
  return accessibleSvg.replace('</svg>', `${markers}</svg>`);
}

export function renderQuadrilateralFacts(visual, lang = 'zh') {
  const facts = Array.isArray(visual?.facts) ? visual.facts.slice(0, 3) : [];
  if (!facts.length) return '';
  const rows = facts.map((fact, index) => {
    const y = 8 + index * 48;
    const label = escapeSvgText(fact.label?.[lang] || fact.label?.zh || '');
    const detail = escapeSvgText(fact.detail?.[lang] || fact.detail?.zh || '');
    const fill = index % 2 ? '#243b53' : '#1e3150';
    return `<rect x="4" y="${y}" width="312" height="45" rx="7" fill="${fill}" stroke="#64748b"/><text x="16" y="${y + 13}" text-anchor="start" fill="#fde68a" font-size="11" font-weight="800" dominant-baseline="middle" stroke="#0b132b" stroke-width="3" stroke-linejoin="round" style="paint-order:stroke fill;">${label}</text><text x="16" y="${y + 35}" text-anchor="start" fill="#f8fafc" font-size="10" dominant-baseline="middle" stroke="#0b132b" stroke-width="3" stroke-linejoin="round" style="paint-order:stroke fill;">${detail}</text>`;
  }).join('');
  const title = lang === 'en' ? 'Quadrilateral properties' : '四邊形特徵比較';
  return `<svg viewBox="0 0 320 ${16 + facts.length * 48}" class="w-full max-w-md h-auto mx-auto" role="img" aria-label="${title}">${rows}</svg>`;
}
