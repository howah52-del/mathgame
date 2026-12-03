import { BADGES, BOSSES, GEAR, MODS, QUESTS, SUB_NAMES } from "../config/constants.js";
import { L, bi as translateBi, tx as translate } from "../config/i18n.js";
import { SFX } from "../core/audio.js";
import { checkBadges, claimDailyReward, freshState, getBossReadiness, getDailyQuestStatus, getStats, getTopErrorSubTypes, recordBossVictory, recordMistake, recordSubAttempt, removeMistakeByUid, replaceState, save, spawnStarShower, state, STORE_KEY } from "../core/state.js";
import { GEN, getFirstStepHint, inferSubType, makeQ, makeUniqueQ, pick, shuf } from "../math/generators.js";
import { applyKpKey, bindKeypad, getNumAnswer, keypadHTML, normMathStr, parseMathInput } from "../math/keypad.js";
import { gearSVG, islandSVG, renderGeometryDiagram, renderPrinceSVG } from "./svg-assets.js";
import { mountArena2d, mountPracticeArena as mountPracticeArenaCanvas } from "./arena2d.js";
import { advanceScaffold, clearScaffoldTimer, createScaffoldSession, highlightQuestion, renderScaffoldPanel, startScaffoldTimer, submitScaffoldStep } from "./scaffold-panel.js";
import { Scratchpad, spHTML, spMem } from "./scratchpad.js";
import { createReportExport } from "./report-export.js";



export const VIEW_TABS = Object.freeze(['map', 'mistakes', 'quests', 'shop', 'boss', 'report']);

export function renderView({ tab, islandId, revRun, bossRun, app, views }) {
  if (tab === 'map') return (islandId ? views.practice : views.map)(app);
  if (tab === 'mistakes') return (revRun ? views.revenge : views.mistakes)(app);
  if (tab === 'quests') return views.quests(app);
  if (tab === 'shop') return views.shop(app);
  if (tab === 'boss') return (bossRun ? views.bossFight : views.bossList)(app);
  return views.report(app);
}

export function startGame() {
  const tx = key => translate(key, state.lang);
  const bi = value => translateBi(value, state.lang);
  const escHtml = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function getRank() {
    const c = state.totC, b = state.bosses.length;
    if (c >= 200 && b >= 10) return { zh: '🏆 蔡榮星傳奇大宗師', en: '🏆 TWSPS Grandmaster' };
    if (c >= 140) return { zh: '👑 明日領袖大師', en: '👑 Tomorrow\'s Leader Master' };
    if (c >= 90) return { zh: '☀️ 榮星金陽師', en: '☀️ Wing Sing Gold Sun' };
    if (c >= 50) return { zh: '🌙 忠信銀月使', en: '🌙 Loyal Silver Moon' };
    if (c >= 20) return { zh: '⭐ 勤學銅星士', en: '⭐ Diligent Bronze Star' };
    return { zh: '🌱 榮星見習生', en: '🌱 Wing Sing Trainee' };
  }

  function findWeakestModule() {
    let best = MODS[0], bestScore = Infinity, bestSub = '';
    const modIdFromSub = k => (k.startsWith('bar_') ? 'm14' : k.split('_')[0]);
    MODS.forEach(m => {
      const st = state.st[m.id] || { c: 0, t: 0 };
      const score = st.t === 0 ? -1 : (st.c / st.t);
      if (score < bestScore) { bestScore = score; best = m; }
    });
    const topErrs = getTopErrorSubTypes(3);
    const errInMod = topErrs.find(e => modIdFromSub(e.key) === best.id);
    if (errInMod) bestSub = errInMod.key;
    else if (topErrs.length) {
      const mPrefix = modIdFromSub(topErrs[0].key);
      const found = MODS.find(x => x.id === mPrefix);
      if (found && bestScore >= 0.7) { best = found; bestSub = topErrs[0].key; }
    }
    return { mod: best, subType: bestSub };
  }

  const { exportPNG, copyReport } = createReportExport({ getRank, verifyCode, getTopErrorSubTypes, toast });
  /* =========================================================================
   * 10. RUNTIME CONTROLLER, HUD & TOASTS
   * ========================================================================= */
  let tab = 'map', islandId = null, targetSub = '', pQ = null, pAns = false, pAnsRes = null, pScaffold = null;
  let roundRec = [], roundDone = false, roundSeen = new Set();
  let kpPref = true, kpVal = '', bossKp = true, bossKpVal = '';
  let spOpen = false, spInst = null;
  let mFilter = 'all', mVariant = true, mOpen = new Set(), revRun = null;
  let shopCat = 'weapon', shopPreviewTier = null, shopSpark = false, bossPreviewId = 1, bossRun = null, bossTimer = null, bossArena = null, practiceArena = null, practiceArenaFeedback = null;
  let scene3dPromise = null;

  function loadScene3d() {
    if (!scene3dPromise) scene3dPromise = import('./scene3d.js').catch(() => null);
    return scene3dPromise;
  }
  function disposeScene3d() {
    if (scene3dPromise) scene3dPromise.then(api => api?.disposeActive());
  }
  function mountScene3d(host, mount) {
    loadScene3d().then(api => {
      if (api && host.isConnected) mount(api);
    });
  }

  const stopTimer = () => { if (bossTimer) { clearInterval(bossTimer); bossTimer = null; } };
  function disposeBossArena() {
    bossArena?.stop();
    bossArena = null;
  }
  function disposePracticeArena() {
    practiceArena?.stop();
    practiceArena = null;
  }
  function bossModalOpen() {
    return ['reset-modal', 'twsps-ol-modal'].some(id => {
      const modal = document.getElementById(id);
      return modal && !modal.classList.contains('hidden');
    });
  }
  function mountBossArena(canvas, run) {
    bossArena = mountArena2d(canvas, {
      boss: run.boss,
      getState: () => ({
        pHp: run.pHp, pMax: run.pMax, bHp: run.bHp, bMax: run.bMax,
        charge: run.chg, bossName: bi(run.boss.n), playerName: state.stu.name || 'TWSPS Leader'
      }),
      isPaused: bossModalOpen
    });
  }
  function mountPracticeArena(canvas, module) {
    practiceArena = mountPracticeArenaCanvas(canvas, {
      guardianColor: module.c,
      getState: () => ({ guardianName: state.lang === 'zh' ? '守塔者' : 'Tower Guardian', stars: state.stars }),
      isPaused: bossModalOpen
    });
  }
  function updateBossLowHealth() {
    const warning = document.getElementById('boss-low-health');
    if (warning) warning.classList.toggle('is-visible', Boolean(
      bossRun && !bossRun.over && bossRun.pHp / bossRun.pMax < 0.3
    ));
  }
  function spawnCombatFloat(targetId, text, kind = 'damage') {
    const target = document.getElementById(targetId);
    if (!target || !text) return;
    const pop = document.createElement('span');
    pop.className = `combat-float combat-float-${kind}`;
    pop.setAttribute('role', 'status');
    pop.setAttribute('aria-live', 'polite');
    pop.textContent = text;
    target.appendChild(pop);
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reducedMotion) pop.addEventListener('animationend', () => pop.remove(), { once: true });
    setTimeout(() => pop.remove(), reducedMotion ? 450 : 950);
  }
  function beginPracticeScaffold() {
    if (pScaffold) clearScaffoldTimer(pScaffold);
    const session = createScaffoldSession();
    pScaffold = session;
    startScaffoldTimer(session, () => {
      if (pScaffold !== session || pAns) return;
      advanceScaffold(session, 1);
      render();
    });
  }
  const killSp = () => { if (spInst) { spInst.destroy(); spInst = null; } };
  const clearSpMem = () => { spMem.strokes.length = 0; if (spInst) spInst.clear(); };
  const onSpNextQ = () => { if (spMem.autoClr) clearSpMem(); };
  const scrollTopMobile = () => { if (window.innerWidth < 1024) window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const resetRoute = () => {
    islandId = null; targetSub = ''; pQ = null; pAns = false; pAnsRes = null;
    if (pScaffold) clearScaffoldTimer(pScaffold);
    pScaffold = null;
    roundRec = []; roundDone = false; roundSeen = new Set();
    kpVal = ''; bossKpVal = ''; revRun = null; bossRun = null;
    stopTimer(); clearSpMem();
  };

  function toast(msg, warn = false) {
    const el = document.createElement('div');
    el.className = `${warn ? 'bg-rose-950/95 border-rose-400/60 text-rose-100' : 'bg-indigo-950/95 border-amber-300/60 text-amber-100'} border px-4 py-2.5 rounded-2xl shadow-xl text-sm font-bold text-center transition-all duration-300`;
    el.textContent = msg;
    document.getElementById('toasts').appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; }, 1900);
    setTimeout(() => el.remove(), 2250);
  }

  function startIsland(modId, subType = '') {
    clearSpMem();
    tab = 'map';
    islandId = modId;
    targetSub = subType;
    roundRec = [];
    roundDone = false;
    roundSeen = new Set();
    pQ = makeUniqueQ(modId, roundSeen, subType);
    pAns = false;
    pAnsRes = null;
    beginPracticeScaffold();
    kpVal = '';
    render();
  }

  function startWeakestTraining() {
    const { mod, subType } = findWeakestModule();
    SFX.click();
    startIsland(mod.id, subType);
    toast(`${tx('weakestToast')}${mod.code} ${bi(mod.topic)}`);
  }

  function claimableCount() {
    let n = getDailyQuestStatus().claimable ? 1 : 0;
    QUESTS.forEach(q => { if (!state.claimedQ.includes(q.id) && q.fn(state) >= q.tgt) n++; });
    return n;
  }

  function updateHUD() {
    const s = getStats();
    document.documentElement.lang = state.lang === 'zh' ? 'zh-HK' : 'en';
    document.getElementById('hud-school-tag').textContent = tx('schoolFull');
    document.getElementById('hud-motto').textContent = `${bi(getRank())} ｜ ${tx('mottoPill')}`;
    document.getElementById('hud-title').textContent = tx('title');
    document.getElementById('hud-stars').textContent = state.stars;
    document.getElementById('hud-atk').textContent = s.tot.atk;
    document.getElementById('hud-hp').textContent = s.tot.hp;
    document.getElementById('hud-def').textContent = s.tot.def;
    document.getElementById('hud-pwr').textContent = s.power;
    document.getElementById('hud-boss').textContent = `${state.bosses.length}/10`;
    document.getElementById('btn-mute').textContent = state.mute ? '🔇' : '🔊';
    document.getElementById('btn-lang').textContent = tx('lang');
    document.getElementById('btn-reset').textContent = tx('reset');
    document.getElementById('btn-reset').setAttribute('aria-label', tx('reset'));
    document.getElementById('btn-reset').title = tx('reset');
    document.getElementById('hud-avatar').innerHTML = renderPrinceSVG(state.eq, 58);

    const qBadge = claimableCount(), mBadge = state.mistakes.length;
    document.getElementById('nav-bar').innerHTML = VIEW_TABS.map(k => {
      const cnt = k === 'quests' ? qBadge : k === 'mistakes' ? mBadge : 0;
      const bg = k === 'mistakes' ? 'bg-amber-500 text-slate-950' : 'bg-rose-500 text-white';
      return `<button data-tab="${k}" class="game-nav-btn relative shrink-0 text-sm font-extrabold ${tab === k ? 'is-active' : ''}">
        ${L[state.lang].tabs[k]}${cnt ? `<span class="ml-1.5 inline-flex items-center justify-center px-1.5 min-w-[20px] h-5 rounded-full ${bg} text-[11px] font-black">${cnt}</span>` : ''}
      </button>`;
    }).join('');
    document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
      SFX.click(); tab = b.dataset.tab;
      if (tab === 'map') { islandId = null; targetSub = ''; }
      if (tab === 'mistakes') revRun = null;
      if (tab === 'boss') { stopTimer(); bossRun = null; }
      if (!(tab === 'map' && islandId)) clearScaffoldTimer(pScaffold);
      render();
    });
  }

  function render() {
    killSp();
    disposeScene3d();
    disposeBossArena();
    disposePracticeArena();
    if (tab !== 'boss') stopTimer();
    updateHUD();
    const app = document.getElementById('app');
    renderView({ tab, islandId, revRun, bossRun, app, views: {
      map: viewMap, practice: viewPractice, mistakes: viewMistakes, revenge: viewRevenge,
      quests: viewQuests, shop: viewShop, bossList: viewBossList, bossFight: viewBossFight,
      report: viewReport
    } });
  }

  /* -------------------------------------------------------------------------
   * TAB 1: ARCHIPELAGO MAP & 5-QUESTION ROUND PRACTICE ARENA
   * ------------------------------------------------------------------------- */
  function viewMap(app) {
    const mapPositions = [
      [12, 16], [35, 11], [61, 17], [86, 13],
      [88, 37], [64, 40], [39, 34], [12, 44],
      [17, 65], [42, 61], [67, 67], [89, 63],
      [80, 87], [45, 87]
    ];
    const islands = MODS.map((m, i) => {
      const st = state.st[m.id], acc = st.t ? Math.round((st.c / st.t) * 100) : null;
      const stars = !st.c ? 0 : (st.c >= 8 && acc >= 80 ? 3 : st.c >= 4 && acc >= 65 ? 2 : 1);
      const [x, y] = mapPositions[i];
      return `
        <button data-isl="${m.id}" class="map-island" style="--map-x:${x}%;--map-y:${y}%;--island-color:${m.c};--island-delay:${(i * 0.18).toFixed(2)}s" aria-label="${m.code} ${bi(m.topic)}, ${st.c} ${tx('done')}, ${stars} ${state.lang === 'zh' ? '顆星' : 'stars'}">
          <span class="map-island-top"><span class="map-island-code">${m.code}</span><span class="map-island-stars" aria-hidden="true">${[1, 2, 3].map(n => `<span class="${n <= stars ? 'earned' : ''}">★</span>`).join('')}</span></span>
          <span class="map-island-art">${islandSVG(m.id, m.c)}</span>
          <span class="map-island-name">${bi(m.topic)}</span>
          <span class="map-island-progress">${tx('done')}: ${st.t}${acc !== null ? ` · ${acc}%` : ''}</span>
        </button>`;
    }).join('');

    app.innerHTML = `
      <section class="card rounded-3xl p-4 sm:p-6">
        <div class="flex flex-wrap items-end justify-between gap-2 mb-4">
          <div>
            <h2 class="text-xl sm:text-2xl font-black text-amber-200">${tx('mapT')}</h2>
            <p class="game-map-description text-xs sm:text-sm text-slate-300 mt-1">${tx('mapS')}</p>
            <div class="game-map-star-rule mt-1.5 inline-block px-2.5 py-0.5 rounded-lg bg-amber-400/15 border border-amber-300/35 text-[11px] font-extrabold text-amber-200">${tx('starRule')}</div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button id="map-weakest" class="sky-btn px-3.5 py-1.5 rounded-xl text-xs font-extrabold text-sky-200 border-sky-400/40">${tx('trainWeakest')}</button>
            <span class="px-3 py-1.5 rounded-xl bg-indigo-950 border border-amber-400/30 text-xs font-bold text-amber-200">🔥 ${tx('streak')}: ${state.streak}</span>
          </div>
        </div>
        <div class="archipelago-map mb-5" role="group" aria-label="${state.lang === 'zh' ? '榮星群島單元地圖' : 'Wing Sing module island map'}">
          <svg class="map-route" viewBox="0 0 1000 760" preserveAspectRatio="none" aria-hidden="true">
            <path d="M120 122 C205 75 250 76 350 84 S520 84 610 129 S785 66 860 99 S925 208 880 281 S739 263 640 304 S467 230 390 258 S150 260 120 334 S99 456 170 494 S325 421 420 464 S579 429 670 509 S829 414 890 479 S865 621 800 661 S585 625 450 676" />
          </svg>
          ${islands}
          <div class="map-compass" aria-hidden="true">N<br>▲</div>
          <div class="map-treasure" aria-hidden="true">✦</div>
        </div>
      </section>`;
    document.getElementById('map-weakest').onclick = startWeakestTraining;
    app.querySelectorAll('[data-isl]').forEach(b => b.onclick = () => {
      SFX.click();
      startIsland(b.dataset.isl);
    });
  }

  function viewPractice(app) {
    const mIdx = Math.max(0, MODS.findIndex(x => x.id === islandId));
    const m = MODS[mIdx];
    const nextMod = MODS[(mIdx + 1) % MODS.length];

    if (roundDone) {
      const okCnt = roundRec.filter(Boolean).length;
      const chestRw = [5, 10, 15, 25, 35, 50][okCnt] || 15;
      app.innerHTML = `
        <section class="card rounded-3xl p-6 max-w-lg mx-auto text-center">
          <div class="text-5xl mb-2 animate-bounce">🎁</div>
          <h2 class="text-2xl font-black text-amber-200 mb-1">${tx('chestT')}</h2>
          <p class="text-xs sm:text-sm text-slate-300 mb-4">${tx('chestS')}</p>
          <div class="flex justify-center gap-2 mb-4">
            ${[0, 1, 2, 3, 4].map(i => `<span class="w-8 h-8 rounded-full flex items-center justify-center text-sm font-black ${roundRec[i] ? 'bg-emerald-500/25 border-2 border-emerald-400 text-emerald-200' : 'bg-rose-500/25 border-2 border-rose-400 text-rose-200'}">${roundRec[i] ? '✓' : '✕'}</span>`).join('')}
          </div>
          <div class="surface-inset mb-5 p-4">
            <div class="text-xs text-slate-400 font-bold mb-1">${tx('chestScore')}</div>
            <div class="text-2xl font-black text-white mb-2">${okCnt} / 5</div>
            <div class="inline-block px-4 py-1.5 rounded-xl bg-amber-400/20 border border-amber-300/50 text-amber-200 font-black">+${chestRw}⭐</div>
          </div>
          <div class="flex flex-wrap justify-center gap-2.5">
            <button id="ch-map" class="sky-btn px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold text-slate-200">${tx('backMap')}</button>
            <button id="ch-next" class="gold-btn px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-black">${tx('nextRound')}</button>
            <button id="ch-next-isl" class="sky-btn px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-extrabold text-sky-200 border-sky-400/45">${tx('nextIsland')} (${nextMod.code})</button>
          </div>
        </section>`;
      document.getElementById('ch-map').onclick = () => { SFX.click(); islandId = null; targetSub = ''; roundDone = false; render(); };
      document.getElementById('ch-next').onclick = () => {
        SFX.click(); roundRec = []; roundDone = false;
        pQ = makeUniqueQ(m.id, roundSeen, targetSub); pAns = false; pAnsRes = null; kpVal = ''; beginPracticeScaffold(); render();
      };
      document.getElementById('ch-next-isl').onclick = () => {
        SFX.click(); startIsland(nextMod.id);
      };
      return;
    }

    if (!pQ || pQ.modId !== m.id) { pQ = makeUniqueQ(m.id, roundSeen, targetSub); pAns = false; pAnsRes = null; kpVal = ''; beginPracticeScaffold(); }
    const q = pQ, svg = q.svgBi ? q.svgBi[state.lang] : '';
    const diagram = q.diagram ? renderGeometryDiagram(q.diagram, state.lang, 'base', q.scaffold?.visual) : '';
    const largeGeometry = ['m12', 'm13', 'm14'].includes(q.modId);
    const numAns = getNumAnswer(q), useKp = pAns && pAnsRes ? pAnsRes.viaKp : Boolean(numAns && kpPref);
    const stepNo = Math.min(5, roundRec.length + (pAns ? 0 : 1));
    const isFifthDone = pAns && roundRec.length >= 5;

    app.innerHTML = `
      <div class="practice-combat-screen">
        <section class="practice-top-hud" aria-label="${state.lang === 'zh' ? '練習狀態' : 'Practice status'}">
          <div class="practice-hud-player">
            <button id="b-map" class="practice-back-btn sky-btn" aria-label="${tx('backMap')}">↩ ${tx('backMap')}</button>
            <span class="practice-p1">P1</span>
            <strong class="practice-stars" id="practice-stars">⭐ ${state.stars}</strong>
          </div>
          <div class="practice-hud-progress">
            <div class="practice-module-title"><span class="practice-module-chip" style="--module-color:${m.c}">${m.code}</span><strong>${bi(m.topic)}</strong></div>
            <div class="practice-round-label">${state.lang === 'zh' ? `第 ${stepNo} / 5 題` : `QUESTION ${stepNo} / 5`}</div>
            <div class="practice-round-dots" aria-label="${state.lang === 'zh' ? `五題進度 ${roundRec.length} / 5` : `Question progress ${roundRec.length} / 5`}">
              ${[0, 1, 2, 3, 4].map(i => {
                const status = i < roundRec.length ? (roundRec[i] ? 'is-correct' : 'is-wrong') : i === roundRec.length ? 'is-current' : '';
                const label = i < roundRec.length
                  ? `${state.lang === 'zh' ? `第 ${i + 1} 題` : `Question ${i + 1}`} ${roundRec[i] ? tx('right') : tx('wrong')}`
                  : `${state.lang === 'zh' ? `第 ${i + 1} 題` : `Question ${i + 1}`} ${i === roundRec.length ? (state.lang === 'zh' ? '進行中' : 'Current') : (state.lang === 'zh' ? '未開始' : 'Upcoming')}`;
                const mark = i < roundRec.length ? (roundRec[i] ? '✓' : '✕') : i === roundRec.length ? '•' : '';
                return `<span class="practice-round-dot ${status}" role="img" aria-label="${label}"><span aria-hidden="true">${mark}</span></span>`;
              }).join('')}
            </div>
          </div>
          <div class="practice-hud-tools">
            <span class="practice-guardian-tag" style="--module-color:${m.c}">🛡️ ${state.lang === 'zh' ? '守塔者' : 'Tower Guardian'}</span>
            ${numAns && !pAns ? `<button id="b-kp" class="sky-btn practice-tool-btn">${kpPref ? tx('mcMode') : tx('kpOn')}</button>` : ''}
            <button id="b-sp" class="sky-btn practice-tool-btn ${spOpen ? 'is-selected' : ''}">${tx('spBtn')}</button>
          </div>
        </section>
        <div class="practice-arena-frame" id="practice-arena-frame">
          <canvas id="practice-arena-canvas" class="practice-arena-canvas" aria-label="${state.lang === 'zh' ? '2.5D 俯視斜角守塔競技場' : '2.5D isometric tower guardian arena'}"></canvas>
        </div>
        <section class="practice-question-card">
          <div class="practice-question-scroll">
            <p class="practice-question-text">${highlightQuestion(q, state.lang, pScaffold?.level || 0)}</p>
            ${diagram ? `<div class="practice-question-visual ${largeGeometry ? 'is-geometry' : ''}">${diagram}</div>` : ''}
            ${svg ? `<div class="practice-question-visual">${svg}</div>` : ''}
            ${useKp ? keypadHTML(numAns.includes('...'), pAns, pAns && pAnsRes ? pAnsRes.userDisp : kpVal) : ''}
            ${renderScaffoldPanel(q, pScaffold || createScaffoldSession(), state.lang, tx, bi, { hideUnlockButton: true })}
            ${spOpen ? `<div id="sp-box">${spHTML()}</div>` : ''}
            <div id="p-fb" class="hidden rounded-2xl p-3 border text-xs sm:text-sm"></div>
          </div>
          <div class="practice-skill-bar">
            ${useKp ? '' : `<div class="practice-answer-grid">
              ${q.opts.map((o, i) => {
                let cls = 'battle-answer practice-answer';
                const correct = pAns && pAnsRes && i === q.ansIdx;
                const wrong = pAns && pAnsRes && i === pAnsRes.chIdx && !pAnsRes.ok;
                if (correct) cls += ' is-correct';
                else if (wrong) cls += ' is-wrong';
                return `<button data-o="${i}" ${pAns ? 'disabled' : ''} class="${cls}"><span class="battle-answer-letter">${'ABCD'[i]}</span><span class="battle-answer-copy">${bi(o)}</span>${correct ? '<span class="battle-answer-mark">✓</span>' : wrong ? '<span class="battle-answer-mark">✕</span>' : ''}</button>`;
              }).join('')}
              <button id="practice-hint" type="button" ${!pScaffold || pScaffold.level >= 3 ? 'disabled' : ''} class="practice-hint-skill ${((pAnsRes && !pAnsRes.ok) || pScaffold?.wrongMessage) && pScaffold?.level < 3 ? 'is-encouraged' : ''}">💡 ${tx('scaffoldBtn')}</button>
            </div>`}
            ${useKp ? `<button id="practice-hint" type="button" ${!pScaffold || pScaffold.level >= 3 ? 'disabled' : ''} class="practice-hint-skill practice-hint-keypad ${((pAnsRes && !pAnsRes.ok) || pScaffold?.wrongMessage) && pScaffold?.level < 3 ? 'is-encouraged' : ''}">💡 ${tx('scaffoldBtn')}</button>` : ''}
            <button id="p-next" class="hidden gold-btn practice-next-btn">${isFifthDone ? tx('openChestBtn') : tx('next')}</button>
          </div>
        </section>
      </div>`;

    if (spOpen) spInst = new Scratchpad(document.getElementById('sp-box'), bi(q.q), svg);
    mountPracticeArena(document.getElementById('practice-arena-canvas'), m);
    if (practiceArenaFeedback === 'shield') practiceArena?.guardianShield();
    practiceArenaFeedback = null;
    document.getElementById('b-map').onclick = () => {
      SFX.click();
      if (pScaffold) clearScaffoldTimer(pScaffold);
      islandId = null; targetSub = ''; render();
    };
    document.getElementById('b-sp').onclick = () => { SFX.click(); spOpen = !spOpen; render(); };
    const unlockBtn = document.getElementById('practice-hint');
    if (unlockBtn) unlockBtn.onclick = () => {
      if (!pScaffold || pScaffold.level >= 3) return;
      advanceScaffold(pScaffold);
      SFX.click();
      render();
    };
    const scaffoldForm = app.querySelector('[data-scaffold-form]');
    if (scaffoldForm) scaffoldForm.onsubmit = event => {
      event.preventDefault();
      if (!pScaffold || pAns) return;
      const input = app.querySelector('[data-scaffold-input]');
      const userAnswer = input?.value;
      const result = submitScaffoldStep(pScaffold, q, userAnswer);
      SFX.click();
      if (result.correct) {
        pScaffold.wrongMessage = '';
      } else {
        recordMistake(q, userAnswer, pScaffold.level);
        save();
      }
      render();
    };
    const kpBtn = document.getElementById('b-kp');
    if (kpBtn) kpBtn.onclick = () => { SFX.click(); kpPref = !kpPref; kpVal = ''; render(); };

    const fb = document.getElementById('p-fb'), nx = document.getElementById('p-next');

    function renderPracticeFb(res) {
      if (roundRec.length >= 5) nx.textContent = tx('openChestBtn');
      if (res.ok) {
        fb.className = 'rounded-2xl p-4 border mb-4 text-xs sm:text-sm bg-emerald-950/60 border-emerald-400/50 text-emerald-100';
        fb.innerHTML = `<div class="font-black text-sm mb-1">✅ ${tx('right')} +${res.earn}⭐${res.cBonus ? ` (${tx('combo')} +10⭐)` : ''}${res.kBonus ? ` (${tx('antiGuess')})` : ''}</div><div><strong>${tx('exp')}：</strong>${bi(q.exp)}</div>`;
      } else {
        const extra = res.viaKp ? `<div class="mb-1 text-amber-200">${tx('yourAns')}<strong>${escHtml(res.userDisp)}</strong> · ${tx('ansIs')}<strong>${escHtml(numAns)}</strong></div>` : '';
        fb.className = 'rounded-2xl p-4 border mb-4 text-xs sm:text-sm bg-rose-950/60 border-rose-400/50 text-rose-100';
        fb.innerHTML = `<div class="font-black text-sm mb-1">💫 ${tx('wrong')} <span class="text-amber-300 text-xs">(${tx('savedBox')})</span></div>${extra}<div><strong>${tx('exp')}：</strong>${bi(q.exp)}</div>`;
      }
      fb.classList.remove('hidden'); nx.classList.remove('hidden');
    }

    if (pAns && pAnsRes) renderPracticeFb(pAnsRes);

    function finishPractice(ok, viaKp, userDisp = '', chIdx = -1) {
      pAns = true;
      state.totA++; state.st[m.id].t++;
      clearScaffoldTimer(pScaffold);
      recordSubAttempt(q, ok, pScaffold?.level || 0);
      roundRec.push(ok);
      if (roundRec.length >= 5) {
        const okCnt = roundRec.filter(Boolean).length;
        const chestRw = [5, 10, 15, 25, 35, 50][okCnt] || 15;
        state.stars += chestRw;
        if (okCnt === 5) state.perfectRounds = (state.perfectRounds || 0) + 1;
      }
      if (ok) {
        state.totC++; state.st[m.id].c++; state.streak++;
        state.bestStreak = Math.max(state.bestStreak || 0, state.streak);
        const cBonus = state.streak % 3 === 0 ? 10 : 0, kBonus = viaKp ? 5 : 0, earn = 20 + cBonus + kBonus;
        state.stars += earn; SFX.correct(state.streak);
        pAnsRes = { ok: true, viaKp, userDisp, chIdx, earn, cBonus, kBonus };
      } else {
        state.streak = 0; recordMistake(q, chIdx >= 0 ? q.opts[chIdx] : userDisp, pScaffold?.level || 0); SFX.wrong();
        pAnsRes = { ok: false, viaKp, userDisp, chIdx, earn: 0, cBonus: 0, kBonus: 0 };
      }
      const currentStarTotal = document.getElementById('practice-stars');
      if (currentStarTotal) currentStarTotal.textContent = `⭐ ${state.stars}`;
      if (ok) practiceArena?.rewardStars(pAnsRes.earn);
      else practiceArena?.guardianShield();
      renderPracticeFb(pAnsRes);
      if (viaKp) {
        const kpWrap = document.getElementById('kp-wrap');
        if (kpWrap) kpWrap.outerHTML = keypadHTML(numAns.includes('...'), true, userDisp);
      }
      checkBadges(toast); save(); updateHUD();
    }

    if (useKp) {
      const disp = document.getElementById('kp-disp');
      const syncKp = () => { if (disp) disp.textContent = kpVal || '_'; };
      syncKp();
      const onKey = k => {
        if (pAns) return;
        SFX.click(); kpVal = applyKpKey(kpVal, k, numAns.includes('...')); syncKp();
      };
      const onSubmit = () => {
        if (pAns) return;
        if (pScaffold?.level >= 3 && pScaffold.stepIndex < (q.scaffold?.subSteps?.length ?? 0)) {
          toast(tx('scaffoldStepsDone'), true);
          return;
        }
        const res = parseMathInput(kpVal, numAns);
        if (res.err) { SFX.wrong(); toast(tx(res.err), true); return; }
        const ok = res.val === normMathStr(numAns);
        if (!ok && pScaffold && pScaffold.wrongAttempts < 2) {
          pScaffold.wrongAttempts++;
          pScaffold.wrongMessage = tx(pScaffold.wrongAttempts === 1 ? 'scaffoldWrong1' : 'scaffoldWrong2');
          advanceScaffold(pScaffold, pScaffold.wrongAttempts + 1);
          recordMistake(q, res.val, pScaffold.level);
          save();
          kpVal = '';
          practiceArenaFeedback = 'shield';
          SFX.wrong();
          render();
          return;
        }
        finishPractice(ok, true, res.val);
      };
      bindKeypad(onKey, onSubmit);
    } else {
      const btns = app.querySelectorAll('[data-o]');
      btns.forEach(b => b.onclick = () => {
        if (pAns) return;
        if (pScaffold?.level >= 3 && pScaffold.stepIndex < (q.scaffold?.subSteps?.length ?? 0)) {
          toast(tx('scaffoldStepsDone'), true);
          return;
        }
        const ch = +b.dataset.o, ok = ch === q.ansIdx;
        if (!ok && pScaffold && pScaffold.wrongAttempts < 2) {
          pScaffold.wrongAttempts++;
          pScaffold.wrongMessage = tx(pScaffold.wrongAttempts === 1 ? 'scaffoldWrong1' : 'scaffoldWrong2');
          advanceScaffold(pScaffold, pScaffold.wrongAttempts + 1);
          recordMistake(q, q.opts[ch], pScaffold.level);
          save();
          practiceArenaFeedback = 'shield';
          SFX.wrong();
          render();
          return;
        }
        btns.forEach(x => {
          const i = +x.dataset.o;
          x.disabled = true;
          if (i === q.ansIdx || i === ch) {
            x.classList.add(i === q.ansIdx ? 'is-correct' : 'is-wrong');
            const mark = document.createElement('span');
            mark.className = 'battle-answer-mark';
            mark.textContent = i === q.ansIdx ? '✓' : '✕';
            x.appendChild(mark);
          }
        });
        finishPractice(ok, false, '', ch);
      });
    }

    nx.onclick = () => {
      SFX.click();
      scrollTopMobile();
      if (roundRec.length >= 5) {
        roundDone = true; SFX.win(); spawnStarShower(26); render(); return;
      }
      onSpNextQ();
      pQ = makeUniqueQ(m.id, roundSeen, targetSub);
      pAns = false;
      pAnsRes = null;
      beginPracticeScaffold();
      kpVal = '';
      render();
    };
  }

  /* -------------------------------------------------------------------------
   * TAB 2: MISTAKE BOX & REVENGE BATTLE
   * ------------------------------------------------------------------------- */
  function startRevenge(items) {
    if (!items || !items.length) return;
    clearSpMem();
    const seen = new Set(items.map(i => i.q?.zh).filter(Boolean));
    const queue = items.map(item => {
      const needsImg = ['m3', 'm4', 'm5', 'm9', 'm12', 'm13', 'm14'].includes(item.modId) && !item.svgBi && !item.diagram;
      if (mVariant || needsImg) {
        const sub = item.subType || inferSubType(item);
        const vq = makeUniqueQ(item.modId, seen, sub);
        return { ...vq, uid: item.uid, isVar: true };
      }
      return {
        modId: item.modId, q: item.q, svgBi: item.svgBi || null, diagram: item.diagram || null,
        opts: item.opts, ansIdx: item.ansIdx, numAns: item.numAns ?? null, exp: item.exp,
        uid: item.uid, isVar: false
      };
    });
    revRun = {
      queue, idx: 0, ans: false, ansRes: null, hint: false, kpVal: '',
      cleared: 0, earned: 0, done: false
    };
    render();
  }

  function viewMistakes(app) {
    const list = mFilter === 'all' ? state.mistakes : state.mistakes.filter(m => m.modId === mFilter);
    const filterPills = [
      `<button data-mf="all" class="shrink-0 px-3 py-1.5 rounded-xl text-xs font-extrabold ${mFilter === 'all' ? 'gold-btn' : 'sky-btn text-slate-200'}">${tx('allMods')} (${state.mistakes.length})</button>`,
      ...MODS.map(m => {
        const cnt = state.mistakes.filter(x => x.modId === m.id).length;
        return `<button data-mf="${m.id}" class="shrink-0 px-3 py-1.5 rounded-xl text-xs font-extrabold ${mFilter === m.id ? 'gold-btn' : 'sky-btn text-slate-200'}">${m.code} (${cnt})</button>`;
      })
    ].join('');

    const cards = list.map(item => {
      const m = MODS.find(x => x.id === item.modId) || MODS[0];
      const subKey = item.subType || inferSubType(item);
      const subObj = subKey && SUB_NAMES[subKey] ? SUB_NAMES[subKey] : null;
      const open = mOpen.has(item.uid);
      const ansText = item.numAns || (item.opts && item.opts[item.ansIdx] ? bi(item.opts[item.ansIdx]) : '');
      const svg = item.svgBi ? item.svgBi[state.lang] : '';
      const diagram = item.diagram ? renderGeometryDiagram(item.diagram, state.lang, 'base', item.scaffold?.visual) : '';
      return `
        <div class="surface-inset p-4">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-black" style="color:${m.c}">${m.code} · ${bi(m.topic)}</span>
              ${subObj ? `<span class="px-2 py-0.5 rounded-lg bg-indigo-950/90 border border-indigo-400/35 text-[11px] font-bold text-indigo-200">${bi(subObj)}</span>` : ''}
            </div>
            <div class="flex items-center gap-2">
              <button data-mexp="${item.uid}" class="sky-btn px-2.5 py-1 rounded-lg text-xs font-bold text-sky-200">${open ? tx('hideExp') : tx('showExp')}</button>
              <button data-mone="${item.uid}" class="gold-btn px-3 py-1 rounded-lg text-xs font-black">${tx('retryOne')}</button>
            </div>
          </div>
          <p class="text-sm sm:text-base font-bold text-white mb-2">${bi(item.q)}</p>
          ${diagram ? `<div class="mb-2 p-2.5 rounded-xl bg-slate-900/75 border border-slate-800">${diagram}</div>` : ''}
          ${svg
            ? `<div class="mist-svg mb-2 p-2.5 rounded-xl bg-slate-900/75 border border-slate-800">${svg}</div>`
            : (!item.diagram && ['m3', 'm4', 'm5', 'm9', 'm12', 'm13', 'm14'].includes(item.modId)
              ? `<div class="mb-2 px-3 py-1.5 rounded-xl bg-slate-900/75 border border-slate-800 text-xs font-bold text-sky-300">${state.lang === 'zh' ? '🖼️ 圖形題（跨裝置存檔已精簡圖片，點擊「單題重練」將自動生成新圖）' : '🖼️ Diagram Question (image omitted in compact save; click "Retry" to generate a new diagram)'}</div>`
              : '')}
          ${open ? `
            <div class="mt-2 p-3 rounded-xl bg-emerald-950/45 border border-emerald-400/35 text-xs sm:text-sm text-emerald-100">
              <div class="font-black text-emerald-300 mb-1">${tx('ansIs')}${escHtml(ansText)}</div>
              <div><strong>${tx('exp')}：</strong>${bi(item.exp)}</div>
            </div>` : ''}
        </div>`;
    }).join('');

    app.innerHTML = `
      <section class="card rounded-3xl p-4 sm:p-6">
        <div class="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            <h2 class="text-xl sm:text-2xl font-black text-amber-200">${tx('mTitle')}</h2>
            <p class="text-xs sm:text-sm text-slate-300 mt-1">${tx('mSub')}</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button id="m-mode-var" class="px-3 py-2 rounded-xl text-xs font-extrabold ${mVariant ? 'gold-btn' : 'sky-btn text-slate-200'}">${tx('revVar')}</button>
            <button id="m-mode-orig" class="px-3 py-2 rounded-xl text-xs font-extrabold ${!mVariant ? 'gold-btn' : 'sky-btn text-slate-200'}">${tx('revOrig')}</button>
            ${list.length ? `<button id="m-start-all" class="gold-btn px-4 py-2 rounded-xl text-xs sm:text-sm font-black">${tx('startRev')} (${Math.min(5, list.length)})</button>` : ''}
          </div>
        </div>
        <div class="flex gap-2 overflow-x-auto no-sb pb-3 mb-3">${filterPills}</div>
        ${list.length ? `<div class="space-y-3">${cards}</div>` : `
          <div class="py-12 text-center rounded-2xl bg-slate-950/50 border border-slate-800">
            <div class="text-4xl mb-2">✨</div>
            <p class="text-sm sm:text-base font-bold text-emerald-200">${tx('mEmpty')}</p>
          </div>`}
      </section>`;

    document.getElementById('m-mode-var').onclick = () => { SFX.click(); mVariant = true; render(); };
    document.getElementById('m-mode-orig').onclick = () => { SFX.click(); mVariant = false; render(); };
    const startAll = document.getElementById('m-start-all');
    if (startAll) startAll.onclick = () => { SFX.click(); startRevenge(shuf(list).slice(0, 5)); };
    app.querySelectorAll('[data-mf]').forEach(b => b.onclick = () => { SFX.click(); mFilter = b.dataset.mf; render(); });
    app.querySelectorAll('[data-mexp]').forEach(b => b.onclick = () => {
      SFX.click();
      const id = b.dataset.mexp;
      if (mOpen.has(id)) mOpen.delete(id); else mOpen.add(id);
      render();
    });
    app.querySelectorAll('[data-mone]').forEach(b => b.onclick = () => {
      SFX.click();
      const found = state.mistakes.find(x => x.uid === b.dataset.mone);
      if (found) startRevenge([found]);
    });
  }

  function viewRevenge(app) {
    const r = revRun;
    if (!r) return;
    if (r.done) {
      const total = r.queue.length;
      const title = r.cleared === total ? tx('revEndAll') : (r.cleared > 0 ? tx('revEndPart') : tx('revEndZero'));
      app.innerHTML = `
        <section class="card rounded-3xl p-6 max-w-lg mx-auto text-center">
          <div class="text-5xl mb-2">${r.cleared > 0 ? '🏆' : '💪'}</div>
          <h2 class="text-2xl font-black text-amber-200 mb-3">${title}</h2>
          <div class="surface-inset mb-5 grid grid-cols-2 gap-3 p-4">
            <div><div class="text-xs text-slate-400 font-bold">${tx('revCleared')}</div><div class="text-2xl font-black text-emerald-300">${r.cleared} / ${total}</div></div>
            <div><div class="text-xs text-slate-400 font-bold">${tx('revEarn')}</div><div class="text-2xl font-black text-amber-300">+${r.earned}⭐</div></div>
          </div>
          <button id="rv-back" class="gold-btn px-6 py-3 rounded-2xl text-sm font-black">${tx('backMist')}</button>
        </section>`;
      document.getElementById('rv-back').onclick = () => { SFX.click(); revRun = null; render(); };
      return;
    }

    const q = r.queue[r.idx];
    const m = MODS.find(x => x.id === q.modId) || MODS[0];
    const svg = q.svgBi ? q.svgBi[state.lang] : '';
    const diagram = q.diagram ? renderGeometryDiagram(q.diagram, state.lang, 'base', q.scaffold?.visual) : '';
    const largeGeometry = ['m12', 'm13', 'm14'].includes(q.modId);
    const numAns = getNumAnswer(q), useKp = r.ans && r.ansRes ? r.ansRes.viaKp : Boolean(numAns && kpPref);

    app.innerHTML = `
      <div class="flex flex-wrap justify-between items-center gap-2 mb-3">
        <button id="rv-exit" class="sky-btn px-4 py-2 rounded-xl text-sm font-bold text-slate-200">${tx('backMist')}</button>
        <div class="flex items-center gap-2">
          <span class="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs font-black text-amber-200">${r.idx + 1} / ${r.queue.length}</span>
          <button id="rv-sp" class="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold ${spOpen ? 'gold-btn' : 'sky-btn text-amber-200'}">${tx('spBtn')}</button>
        </div>
      </div>
      <div class="grid grid-cols-1 ${spOpen ? 'lg:grid-cols-12' : ''} gap-4 items-stretch">
        <div class="${spOpen ? 'lg:col-span-7' : 'max-w-3xl mx-auto w-full'} card rounded-3xl p-5">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-700/60">
            <div class="flex items-center gap-2">
              <span class="px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-700 text-xs font-black" style="color:${m.c}">${m.code}</span>
              <span class="px-2.5 py-1 rounded-xl bg-amber-400/15 border border-amber-300/35 text-xs font-black text-amber-200">${q.isVar ? tx('varTag') : tx('revOrig')}</span>
            </div>
            <div class="flex items-center gap-2">
              <button id="rv-hint" ${r.hint || r.ans ? 'disabled' : ''} class="sky-btn px-3 py-1.5 rounded-xl text-xs font-extrabold text-amber-200 disabled:opacity-50">${r.hint ? tx('hintOn') : tx('hintBtn')}</button>
              ${numAns && !r.ans ? `<button id="rv-kp" class="sky-btn px-3 py-1.5 rounded-xl text-xs font-extrabold text-sky-200">${kpPref ? tx('mcMode') : tx('kpOn')}</button>` : ''}
            </div>
          </div>
          <p class="text-base sm:text-lg font-bold text-white mb-4">${bi(q.q)}</p>
          ${diagram ? `<div class="mb-4 ${largeGeometry ? 'p-1' : 'p-3'} rounded-2xl bg-slate-950/60 border border-slate-700/70">${diagram}</div>` : ''}
          ${svg ? `<div class="mb-4 p-3 rounded-2xl bg-slate-950/60 border border-slate-700/70">${svg}</div>` : ''}
          ${r.hint ? `<div class="mb-4 p-3 rounded-2xl bg-amber-950/45 border border-amber-400/45 text-xs sm:text-sm text-amber-100"><strong>${tx('hintLabel')}</strong>${bi(getFirstStepHint(q))}</div>` : ''}
          ${useKp ? keypadHTML(numAns.includes('...'), r.ans, r.ans && r.ansRes ? r.ansRes.userDisp : r.kpVal) : `
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              ${q.opts.map((o, i) => {
                let cls = 'sky-btn p-4 rounded-2xl text-left font-extrabold text-sm sm:text-base text-white flex items-center gap-3';
                if (r.ans && r.ansRes) {
                  if (i === q.ansIdx) cls = 'p-4 rounded-2xl text-left font-extrabold text-sm sm:text-base text-emerald-100 bg-emerald-700/70 border-2 border-emerald-300 flex items-center gap-3';
                  else if (i === r.ansRes.chIdx) cls = 'p-4 rounded-2xl text-left font-extrabold text-sm sm:text-base text-rose-100 bg-rose-800/70 border-2 border-rose-300 flex items-center gap-3';
                  else cls = 'p-4 rounded-2xl text-left font-extrabold text-sm sm:text-base text-slate-400 bg-slate-900/40 border border-slate-800 flex items-center gap-3';
                }
                return `<button data-ro="${i}" ${r.ans ? 'disabled' : ''} class="${cls}"><span class="w-7 h-7 rounded-full bg-slate-900 border border-amber-300/40 text-amber-200 text-xs font-black flex items-center justify-center shrink-0">${'ABCD'[i]}</span><span>${bi(o)}</span></button>`;
              }).join('')}
            </div>`}
          <div id="rv-fb" class="hidden rounded-2xl p-4 border mb-4 text-xs sm:text-sm"></div>
          <div class="flex justify-end"><button id="rv-nx" class="hidden gold-btn px-6 py-3 rounded-2xl text-sm">${tx('next')}</button></div>
        </div>
        ${spOpen ? `<div id="rv-sp-box" class="lg:col-span-5">${spHTML()}</div>` : ''}
      </div>`;

    if (spOpen) spInst = new Scratchpad(document.getElementById('rv-sp-box'), bi(q.q), svg);
    document.getElementById('rv-exit').onclick = () => { SFX.click(); revRun = null; render(); };
    document.getElementById('rv-sp').onclick = () => { SFX.click(); spOpen = !spOpen; render(); };
    const hBtn = document.getElementById('rv-hint');
    if (hBtn) hBtn.onclick = () => {
      if (r.hint || r.ans) return;
      if (state.stars < 5) { SFX.wrong(); toast(tx('noStar'), true); return; }
      state.stars -= 5; r.hint = true; SFX.click(); save(); render();
    };
    const kpBtn = document.getElementById('rv-kp');
    if (kpBtn) kpBtn.onclick = () => { SFX.click(); kpPref = !kpPref; r.kpVal = ''; render(); };

    const fb = document.getElementById('rv-fb'), nx = document.getElementById('rv-nx');
    function renderRevFb(res) {
      if (res.ok) {
        fb.className = 'rounded-2xl p-4 border mb-4 text-xs sm:text-sm bg-emerald-950/60 border-emerald-400/50 text-emerald-100';
        fb.innerHTML = `<div class="font-black text-sm mb-1">✅ ${tx('right')} +${res.earn}⭐ (${tx('revBonus')})</div><div><strong>${tx('exp')}：</strong>${bi(q.exp)}</div>`;
      } else {
        const extra = res.viaKp ? `<div class="mb-1 text-amber-200">${tx('yourAns')}<strong>${escHtml(res.userDisp)}</strong> · ${tx('ansIs')}<strong>${escHtml(numAns)}</strong></div>` : '';
        fb.className = 'rounded-2xl p-4 border mb-4 text-xs sm:text-sm bg-rose-950/60 border-rose-400/50 text-rose-100';
        fb.innerHTML = `<div class="font-black text-sm mb-1">💫 ${tx('wrong')}</div>${extra}<div><strong>${tx('exp')}：</strong>${bi(q.exp)}</div>`;
      }
      fb.classList.remove('hidden'); nx.classList.remove('hidden');
    }

    if (r.ans && r.ansRes) renderRevFb(r.ansRes);

    function finishRev(ok, viaKp, userDisp = '', chIdx = -1) {
      r.ans = true;
      state.totA++; state.st[m.id].t++;
      recordSubAttempt(q, ok);
      if (ok) {
        state.totC++; state.st[m.id].c++; state.streak++;
        state.bestStreak = Math.max(state.bestStreak || 0, state.streak);
        removeMistakeByUid(q.uid);
        state.revCleared = (state.revCleared || 0) + 1;
        const earn = 25 + (viaKp ? 5 : 0);
        state.stars += earn;
        r.cleared++; r.earned += earn;
        SFX.correct(state.streak);
        r.ansRes = { ok: true, viaKp, userDisp, chIdx, earn };
      } else {
        state.streak = 0; recordMistake(q, chIdx >= 0 ? q.opts[chIdx] : userDisp); SFX.wrong();
        r.ansRes = { ok: false, viaKp, userDisp, chIdx, earn: 0 };
      }
      renderRevFb(r.ansRes);
      if (viaKp) {
        const kpWrap = document.getElementById('kp-wrap');
        if (kpWrap) kpWrap.outerHTML = keypadHTML(numAns.includes('...'), true, userDisp);
      }
      checkBadges(toast); save(); updateHUD();
    }

    if (useKp) {
      const disp = document.getElementById('kp-disp');
      const syncKp = () => { if (disp) disp.textContent = r.kpVal || '_'; };
      syncKp();
      bindKeypad(k => {
        if (r.ans) return;
        SFX.click(); r.kpVal = applyKpKey(r.kpVal, k, numAns.includes('...')); syncKp();
      }, () => {
        if (r.ans) return;
        const res = parseMathInput(r.kpVal, numAns);
        if (res.err) { SFX.wrong(); toast(tx(res.err), true); return; }
        finishRev(res.val === normMathStr(numAns), true, res.val);
      });
    } else {
      const btns = app.querySelectorAll('[data-ro]');
      btns.forEach(b => b.onclick = () => {
        if (r.ans) return;
        const ch = +b.dataset.ro, ok = ch === q.ansIdx;
        btns.forEach(x => {
          const i = +x.dataset.ro; x.disabled = true;
          if (i === q.ansIdx) x.className = 'p-4 rounded-2xl text-left font-extrabold text-sm sm:text-base text-emerald-100 bg-emerald-700/70 border-2 border-emerald-300 flex items-center gap-3';
          else if (i === ch) x.className = 'p-4 rounded-2xl text-left font-extrabold text-sm sm:text-base text-rose-100 bg-rose-800/70 border-2 border-rose-300 flex items-center gap-3';
          else x.className = 'p-4 rounded-2xl text-left font-extrabold text-sm sm:text-base text-slate-400 bg-slate-900/40 border border-slate-800 flex items-center gap-3';
        });
        finishRev(ok, false, '', ch);
      });
    }

    nx.onclick = () => {
      SFX.click();
      scrollTopMobile();
      if (r.idx + 1 >= r.queue.length) { r.done = true; if (r.cleared > 0) { SFX.win(); spawnStarShower(20); } render(); return; }
      onSpNextQ();
      r.idx++; r.ans = false; r.ansRes = null; r.hint = false; r.kpVal = ''; render();
    };
  }

  /* -------------------------------------------------------------------------
   * TAB 3: LEADER QUESTS
   * ------------------------------------------------------------------------- */
  function viewQuests(app) {
    const daily = getDailyQuestStatus();
    const rows = QUESTS.map(q => {
      const done = state.claimedQ.includes(q.id), cur = Math.min(q.tgt, q.fn(state)), pct = Math.round((cur / q.tgt) * 100);
      return `
        <div class="surface-inset ${done ? 'is-complete' : ''} flex flex-wrap items-center justify-between gap-3 p-4">
          <div class="flex-1 min-w-[200px]">
            <div class="flex items-center gap-2 mb-1">
              <h3 class="text-sm sm:text-base font-black text-white">${bi(q.n)}</h3>
              <span class="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200 text-xs font-black">+${q.rw}⭐</span>
            </div>
            <p class="text-xs text-slate-300 mb-2">${bi(q.d)}</p>
            <div class="flex items-center gap-2">
              <div class="flex-1 h-2 rounded-full bg-slate-800 overflow-hidden"><div class="h-full bg-amber-400" style="width:${pct}%"></div></div>
              <span class="text-xs font-black text-slate-300">${cur}/${q.tgt}</span>
            </div>
          </div>
          <div>
            ${done
              ? `<span class="px-4 py-2 rounded-xl bg-emerald-950/70 border border-emerald-400/40 text-xs font-black text-emerald-300">✅ ${tx('claimed')}</span>`
              : cur >= q.tgt
                ? `<button data-qcl="${q.id}" class="gold-btn px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black">${tx('claim')} +${q.rw}⭐</button>`
                : `<span class="px-4 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-slate-400">${tx('prog')}</span>`}
          </div>
        </div>`;
    }).join('');

    app.innerHTML = `
      <section class="card rounded-3xl p-4 sm:p-6">
        <h2 class="text-xl sm:text-2xl font-black text-amber-200">${tx('qTitle')}</h2>
        <p class="text-xs sm:text-sm text-slate-300 mt-1 mb-5">${tx('qSub')}</p>
        <div class="p-4 rounded-2xl bg-gradient-to-r from-amber-500/20 to-indigo-900/50 border border-amber-300/50 mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="text-base font-black text-amber-200">${tx('dailyT')}</h3>
            <p class="text-xs text-slate-200 mt-0.5">${tx('dailyD')} · ${tx('dailyProgress')}: <strong>${daily.correct}/5</strong>${daily.claimed ? ` · ${tx('dailyClaimed')}` : ''}</p>
          </div>
          <button id="q-daily" ${!daily.claimable ? 'disabled' : ''} class="gold-btn px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black">${daily.claimable ? `${tx('claim')} +80⭐` : daily.claimed ? tx('claimed') : `${daily.correct}/5`}</button>
        </div>
        <div class="space-y-3">${rows}</div>
      </section>`;

    document.getElementById('q-daily').onclick = () => {
      if (!claimDailyReward()) return;
      SFX.buy(); spawnStarShower(22); toast('+80⭐!'); save(); render();
    };
    app.querySelectorAll('[data-qcl]').forEach(b => b.onclick = () => {
      const q = QUESTS.find(x => x.id === b.dataset.qcl);
      if (!q || state.claimedQ.includes(q.id) || q.fn(state) < q.tgt) return;
      state.claimedQ.push(q.id); state.stars += q.rw;
      SFX.buy(); spawnStarShower(22); toast(`+${q.rw}⭐!`); save(); render();
    });
  }

  /* -------------------------------------------------------------------------
   * TAB 4: WING SING ARMORY (GEAR SHOP & DRESS-UP STAGE)
   * ------------------------------------------------------------------------- */
  function viewShop(app) {
    const s = getStats();
    const totOwned = (state.own.weapon.length - 1) + (state.own.cape.length - 1) + (state.own.pet.length - 1);
    const items = GEAR[shopCat];
    const maxOwnedTier = Math.max(...state.own[shopCat]);
    const previewTier = shopPreviewTier ?? state.eq[shopCat];
    const equippedItem = items.find(it => it.t === state.eq[shopCat]) || items[0];
    const previewItem = items.find(it => it.t === previewTier) || equippedItem;
    const previewEquipment = { ...state.eq, [shopCat]: previewTier };
    const previewStats = [
      ['atk', '⚔️'], ['hp', '❤️'], ['def', '🛡️']
    ].map(([key, icon]) => {
      const difference = previewItem[key] - equippedItem[key];
      const change = difference > 0 ? `+${difference}` : String(difference);
      return `<span class="shop-stat-compare">${icon} ${equippedItem[key]} <span aria-hidden="true">→</span> <b>${previewItem[key]}</b> <small class="${difference > 0 ? 'up' : difference < 0 ? 'down' : ''}">${change}</small></span>`;
    }).join('');

    const cards = items.map(it => {
      const owned = state.own[shopCat].includes(it.t);
      const eqd = state.eq[shopCat] === it.t;
      const canForge = !owned && it.t === maxOwnedTier + 1;
      return `
        <div class="surface-inset gear-card p-3 sm:p-4 ${eqd ? 'is-equipped border-amber-300 shadow-lg' : canForge ? 'is-forgeable border-amber-400/70' : owned ? 'border-emerald-400/35' : 'border-slate-700/80'} flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between gap-2 mb-1">
              <span class="px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-black text-amber-200">${it.t === 0 ? tx('starter') : `Tier ${it.t}`}</span>
              ${!owned ? `<span class="text-xs font-black text-amber-300">⭐ ${it.p}</span>` : ''}
            </div>
            <div class="gear-art-panel ${eqd ? 'is-equipped' : canForge ? 'is-forgeable' : ''}">
              ${gearSVG(shopCat, it.t)}
              ${canForge ? `<span class="gear-ribbon">${tx('forgeNext')}</span>` : eqd ? `<span class="gear-ribbon equipped">${tx('eqd')}</span>` : ''}
            </div>
            <h3 class="text-sm sm:text-base font-black text-white mb-2">${bi(it.n)}</h3>
            <button data-gpreview="${it.t}" class="sky-btn min-h-12 w-full rounded-xl text-[11px] font-extrabold text-sky-200 mb-3">${previewTier === it.t ? '◉ ' : ''}${state.lang === 'zh' ? '3D 預覽' : '3D Preview'}</button>
            <div class="flex flex-wrap gap-1.5 text-[11px] font-bold mb-3">
              ${it.atk ? `<span class="px-2 py-0.5 rounded bg-rose-950/70 text-rose-200">⚔️ +${it.atk}</span>` : ''}
              ${it.hp ? `<span class="px-2 py-0.5 rounded bg-emerald-950/70 text-emerald-200">❤️ +${it.hp}</span>` : ''}
              ${it.def ? `<span class="px-2 py-0.5 rounded bg-sky-950/70 text-sky-200">🛡️ +${it.def}</span>` : ''}
              ${!it.atk && !it.hp && !it.def ? `<span class="text-slate-400">Base</span>` : ''}
            </div>
          </div>
          <div>
            ${eqd
              ? `<button disabled class="w-full py-2 rounded-xl bg-amber-400/20 border border-amber-300/50 text-xs font-black text-amber-200">👑 ${tx('eqd')}</button>`
              : owned
                ? `<button data-geq="${it.t}" class="sky-btn w-full py-2 rounded-xl text-xs font-extrabold text-sky-200">${tx('eq')}</button>`
                : canForge
                  ? `<button data-gbuy="${it.t}" class="gold-btn w-full py-2 rounded-xl text-xs font-black">${tx('buy')} (${it.p}⭐)</button>`
                  : `<button disabled class="w-full py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-500">${tx('needPrevGear')} Tier ${it.t - 1}</button>`}
          </div>
        </div>`;
    }).join('');

    app.innerHTML = `
      <section class="card rounded-3xl p-4 sm:p-6">
        <div class="flex flex-wrap items-end justify-between gap-2 mb-4">
          <div>
            <h2 class="text-xl sm:text-2xl font-black text-amber-200">${tx('sTitle')}</h2>
            <p class="text-xs sm:text-sm text-slate-300 mt-1">${tx('sSub')}</p>
          </div>
          <div class="shop-progress">
            <div class="flex justify-between gap-3 text-[11px] font-black text-amber-100"><span>${tx('gearProg')}</span><span>${totOwned}/27</span></div>
            <div class="shop-progress-track"><span style="width:${Math.min(100, (totOwned / 27) * 100)}%"></span></div>
          </div>
        </div>
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div class="shop-showcase-panel lg:col-span-5 p-4 sm:p-5 rounded-3xl text-center relative">
            <div class="flex justify-between items-center gap-2 mb-2">
              <h3 class="text-sm font-black text-amber-100">${tx('stage')}</h3>
              <span class="shop-360-badge">↻ 360°</span>
            </div>
            <div class="shop-stage-shell relative py-2">
              ${shopSpark ? `<div class="sparkle-burst absolute inset-0 flex items-center justify-center text-5xl">✨</div>` : ''}
              <div id="shop-3d" class="scene3d-host equipment-scene shop-equipment-scene" aria-label="3D equipped player and equipment preview">
                  <div class="scene-fallback">${renderPrinceSVG(previewEquipment, 190, previewEquipment.cape >= 7)}</div>
              </div>
            </div>
            <p class="text-[11px] text-slate-400 mb-2">${state.lang === 'zh' ? '拖曳人物以 360° 檢視裝備' : 'Drag the character to inspect equipment in 360°'}</p>
            <div class="shop-preview-detail mb-3">
              <div class="flex justify-between items-center gap-2 text-left">
                <div><span class="shop-preview-label">${tx('previewing')}</span><h4 class="text-sm font-black text-white mt-1">${bi(previewItem.n)}</h4></div>
                <span class="shop-tier-chip">T${previewItem.t}</span>
              </div>
              <div class="shop-stat-grid">${previewStats}</div>
            </div>
            <div class="mt-2 px-3 py-2 rounded-2xl bg-indigo-950/80 border border-indigo-400/30 text-xs font-black text-violet-200 mb-3">
              ⚡ ${tx('nowEquipped')} ${tx('pwr')}: ${s.power} (⚔️${s.tot.atk} ❤️${s.tot.hp} 🛡️${s.tot.def})
            </div>
            <button id="sh-best" class="gold-btn min-h-12 w-full rounded-xl text-xs font-black">${tx('equipBest')}</button>
          </div>
          <div class="lg:col-span-7">
            <div class="flex gap-2 mb-4">
              ${['weapon', 'cape', 'pet'].map(cat => `<button data-scat="${cat}" class="min-h-12 flex-1 rounded-2xl text-xs sm:text-sm font-black ${shopCat === cat ? 'gold-btn' : 'sky-btn text-slate-200'}">${L[state.lang].cats[cat]}</button>`).join('')}
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">${cards}</div>
          </div>
        </div>
      </section>`;

    shopSpark = false;
    document.getElementById('sh-best').onclick = () => {
      SFX.buy();
      ['weapon', 'cape', 'pet'].forEach(cat => { state.eq[cat] = Math.max(...state.own[cat]); });
      shopSpark = true; save(); toast(tx('equipBestOk')); render();
    };
    app.querySelectorAll('[data-scat]').forEach(b => b.onclick = () => { SFX.click(); shopCat = b.dataset.scat; shopPreviewTier = null; render(); });
    app.querySelectorAll('[data-gpreview]').forEach(b => b.onclick = () => {
      SFX.click();
      shopPreviewTier = +b.dataset.gpreview;
      render();
    });
    app.querySelectorAll('[data-geq]').forEach(b => b.onclick = () => {
      const t = +b.dataset.geq;
      if (!state.own[shopCat].includes(t)) return;
      state.eq[shopCat] = t; shopSpark = true; SFX.click(); save(); render();
    });
    app.querySelectorAll('[data-gbuy]').forEach(b => b.onclick = () => {
      const t = +b.dataset.gbuy, it = GEAR[shopCat][t];
      if (!it || state.own[shopCat].includes(t)) return;
      if (state.stars < it.p) { SFX.wrong(); toast(tx('noStar'), true); return; }
      state.stars -= it.p; state.own[shopCat].push(t); state.eq[shopCat] = t;
      shopSpark = true; SFX.buy(); checkBadges(toast); save(); render();
    });
    mountScene3d(document.getElementById('shop-3d'), api => api.mountEquipment(
    document.getElementById('shop-3d'), state.eq, shopCat, previewTier
    ));
  }

  /* -------------------------------------------------------------------------
   * TAB 5: SHADOW TRIALS (10 BOSSES & TURN/TIMER COMBAT)
   * ------------------------------------------------------------------------- */
  function startBossBattle(boss) {
    clearSpMem();
    stopTimer();
    const s = getStats();
    const seen = new Set();
    const q = makeUniqueQ(pick(boss.mods), seen);
    bossRun = {
      boss, seen, q, ans: false, ansRes: null, hintUsed: false, elim: [],
      pHp: s.tot.hp, pMax: s.tot.hp, bHp: boss.hp, bMax: boss.hp,
      chg: 0, ult: 0, paused: false, over: false, win: false,
      rewardEarned: false
    };
    bossKpVal = '';
    bossTimer = setInterval(() => {
      if (!bossRun || bossRun.over || bossRun.ans || bossRun.paused || tab !== 'boss') return;
      const resetModal = document.getElementById('reset-modal');
      const onlineModal = document.getElementById('twsps-ol-modal');
      if ((resetModal && !resetModal.classList.contains('hidden')) || (onlineModal && !onlineModal.classList.contains('hidden'))) return;
      const enraged = bossRun.bHp <= bossRun.bMax * 0.35;
      const step = (100 / (bossRun.boss.chgSec * 10)) * (enraged ? 1.25 : 1);
      bossRun.chg = Math.min(100, bossRun.chg + step);
      const bar = document.getElementById('bf-chg-bar');
      if (bar) {
        bar.style.width = `${bossRun.chg.toFixed(1)}%`;
        bar.classList.toggle('is-danger', bossRun.chg >= 70);
        bar.parentElement?.classList.toggle('is-danger', bossRun.chg >= 70);
        bar.parentElement?.setAttribute('aria-valuenow', bossRun.chg.toFixed(0));
      }
      const secEl = document.getElementById('bf-chg-sec');
      if (secEl) {
        const remSec = Math.max(0, ((100 - bossRun.chg) / 100) * (bossRun.boss.chgSec / (enraged ? 1.25 : 1)));
        secEl.textContent = `${remSec.toFixed(1)}s`;
      }
      const chargeLabel = document.getElementById('bf-chg-label');
      if (chargeLabel) chargeLabel.textContent = `${bossRun.chg.toFixed(0)}%`;
      if (bossRun.chg >= 100) {
        bossRun.chg = 0;
        if (bar) {
          bar.style.width = '0%';
          bar.classList.remove('is-danger');
          bar.parentElement?.classList.remove('is-danger');
          bar.parentElement?.setAttribute('aria-valuenow', '0');
        }
        const st = getStats();
        const rawDmg = bossRun.boss.atk * (enraged ? 1.25 : 1);
        const dmg = Math.max(6, Math.round(rawDmg - st.tot.def * 0.45));
        const blocked = Math.max(0, Math.round(rawDmg - dmg));
        const blockedText = blocked ? `🛡️ ${tx('shieldBlock')} ${blocked}` : '';
        bossRun.prevPHp = bossRun.pHp;
        bossRun.pHp = Math.max(0, bossRun.pHp - dmg);
        SFX.bossHit();
        bossArena?.attackPlayer(dmg, blockedText);
        const pHpTxt = document.getElementById('bf-php-txt');
        if (pHpTxt) pHpTxt.textContent = `${bossRun.pHp}/${bossRun.pMax}`;
        const pHpBar = document.getElementById('bf-php-bar');
        if (pHpBar) {
          const hpPercent = Math.round((bossRun.pHp / bossRun.pMax) * 100);
          pHpBar.style.width = `${hpPercent}%`;
          pHpBar.classList.toggle('is-critical', hpPercent < 30);
          pHpBar.parentElement?.setAttribute('aria-valuenow', String(hpPercent));
        }
        const hpBuffer = document.getElementById('bf-php-buffer');
        if (hpBuffer) hpBuffer.style.width = `${Math.round((bossRun.pHp / bossRun.pMax) * 100)}%`;
        const hpTrack = document.getElementById('bf-php-track');
        hpTrack?.setAttribute('aria-valuenow', String(Math.round((bossRun.pHp / bossRun.pMax) * 100)));
        updateBossLowHealth();

        if (bossRun.pHp <= 0) {
          bossRun.over = true; bossRun.win = false; stopTimer(); render();
          bossArena?.attackPlayer(dmg, blockedText);
        }
      }
    }, 100);
    render();
  }

  function viewBossList(app) {
    const s = getStats();
    const cards = BOSSES.map(b => {
      const readiness = getBossReadiness(b, s.power);
      const cleared = readiness.cleared;
      const prevOk = cleared || readiness.previousCleared;
      const passedCnt = cleared ? b.mods.length : readiness.passedCount;
      const prereqOk = cleared || readiness.prerequisitesMet;
      const weakMod = readiness.moduleProgress.find(progress => !progress.passed)?.moduleId;
      const weakObj = weakMod ? MODS.find(m => m.id === weakMod) : null;
      const powerOk = cleared || readiness.powerMet;
      const masteryHint = b.mastery ? ` · ${tx('masteryReq')}` : '';

      return `
        <div class="surface-inset boss-list-card ${cleared ? 'is-cleared' : prevOk && prereqOk ? 'is-ready' : ''} flex flex-col justify-between p-4">
          <div>
            <div class="flex items-center justify-between gap-2 mb-1">
              <span class="px-2.5 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-xs font-black" style="color:${b.c}">Boss #${b.id}</span>
              <span class="text-xs font-black ${powerOk ? 'text-emerald-300' : 'text-amber-300'}">${tx('rec')}: ${b.rec} (${powerOk ? tx('ready') : tx('warn')})</span>
            </div>
            <h3 class="text-base font-black text-white text-center">${bi(b.n)}</h3>
            <p class="text-xs text-slate-300 text-center mb-2">${bi(b.sub)}</p>
            <button data-bpreview="${b.id}" class="sky-btn w-full min-h-12 py-2 rounded-xl text-xs font-extrabold text-sky-200 mb-3">${b.id === bossPreviewId ? '◉ ' : ''}${state.lang === 'zh' ? '3D 預覽' : '3D Preview'}</button>
            <div class="text-center text-[11px] font-bold text-slate-400 mb-3">
              ${tx('prereqPre')}${b.reqC}${tx('prereqSuf')}${masteryHint} · ${tx('passedMods')}: <span class="${prereqOk ? 'text-emerald-300' : 'text-amber-300'} font-black">${passedCnt}/${b.mods.length}</span>
            </div>
          </div>
          <div>
            ${!prevOk
              ? `<button disabled class="w-full py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-slate-500">${tx('locked')}</button>`
              : !prereqOk && weakObj
                ? `<button data-btrain="${weakObj.id}|${b.reqC}|${b.mastery ? 1 : 0}" class="sky-btn w-full py-2.5 rounded-xl text-xs font-extrabold text-amber-200">${tx('goTrain')} ${weakObj.code} (${b.mastery ? tx('masteryTrain') : `${tx('needMore')} ${Math.max(0, b.reqC - (state.st[weakObj.id]?.c || 0))} ${tx('qUnit')}`})</button>`
                : !powerOk
                  ? `<button disabled class="w-full py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold text-amber-300">${tx('needPower')}${b.rec - s.power}${tx('powerShort')}</button>`
                : `<button data-bfight="${b.id}" class="${cleared ? 'sky-btn text-emerald-200' : 'gold-btn'} w-full py-2.5 rounded-xl text-xs sm:text-sm font-black">${cleared ? `${tx('def')} · ${tx('refight')}` : `${tx('fight')} (+${b.rw}⭐)`}</button>`}
          </div>
        </div>`;
    }).join('');

    app.innerHTML = `
      <section class="card rounded-3xl p-4 sm:p-6">
        <div class="flex flex-wrap items-end justify-between gap-2 mb-4">
          <div>
            <h2 class="text-xl sm:text-2xl font-black text-amber-200">${tx('bTitle')}</h2>
            <p class="text-xs sm:text-sm text-slate-300 mt-1">${tx('bSub')}</p>
          </div>
          <span class="px-3 py-1.5 rounded-xl bg-indigo-950 border border-amber-300/35 text-xs font-black text-amber-200">⚡ ${tx('yours')}: ${s.power}</span>
        </div>
        <div class="scene3d-host boss-scene mb-2" id="boss-preview-3d" aria-label="3D boss preview"></div>
        <p class="text-center text-sm font-black text-amber-100 mb-5">${bi(BOSSES.find(b => b.id === bossPreviewId)?.n || BOSSES[0].n)} · ${state.lang === 'zh' ? '拖曳旋轉檢視' : 'Drag to rotate and inspect'}</p>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${cards}</div>
      </section>`;

    app.querySelectorAll('[data-bpreview]').forEach(button => button.onclick = () => {
      SFX.click();
      bossPreviewId = +button.dataset.bpreview;
      render();
    });
    const previewBoss = BOSSES.find(b => b.id === bossPreviewId) || BOSSES[0];
    mountScene3d(document.getElementById('boss-preview-3d'), api => api.mountBossPreview(
      document.getElementById('boss-preview-3d'), previewBoss
    ));
    app.querySelectorAll('[data-btrain]').forEach(b => b.onclick = () => {
      const [mid, req, mastery] = b.dataset.btrain.split('|');
      SFX.click(); startIsland(mid);
      toast(mastery === '1'
        ? `${tx('trainMasteryToastPre')}${req}${tx('trainMasteryToastSuf')}`
        : `${tx('trainToastPre')}${req}${tx('trainToastSuf')}`);
    });
    app.querySelectorAll('[data-bfight]').forEach(b => b.onclick = () => {
      const boss = BOSSES.find(x => x.id === +b.dataset.bfight);
      if (!boss) return;
      const readiness = getBossReadiness(boss);
      if (!readiness.canChallenge) {
        const message = !readiness.previousCleared
          ? tx('locked')
          : !readiness.prerequisitesMet ? tx('lockedPrereq')
            : `${tx('needPower')}${Math.max(0, boss.rec - getStats().power)}${tx('powerShort')}`;
        toast(message, true);
        return;
      }
      SFX.click(); startBossBattle(boss);
    });
  }

  function viewBossFight(app) {
    const r = bossRun;
    if (!r) return;
    if (r.over) {
      const b = r.boss;
      app.innerHTML = `
        <section class="card rounded-3xl p-5 max-w-3xl mx-auto text-center">
          <div class="boss-arena-frame boss-result-frame mb-4" id="boss-result-arena-frame">
            <canvas class="boss-arena-canvas" id="boss-result-arena" aria-label="${state.lang === 'zh' ? '2.5D 魔王競技場' : '2.5D boss arena'}"></canvas>
          </div>
          <div class="text-5xl mb-2">${r.win ? '👑' : '💫'}</div>
          <h2 class="text-2xl font-black ${r.win ? 'text-amber-200' : 'text-rose-200'} mb-1">${r.win ? tx('winT') : tx('loseT')}</h2>
          <p class="text-xs sm:text-sm text-slate-300 mb-4">${r.win ? tx('winS') : tx('loseS')}</p>
          ${r.win ? `<div class="inline-block px-5 py-2 rounded-2xl bg-amber-400/20 border border-amber-300/50 text-lg font-black text-amber-200 mb-5">${r.rewardEarned ? `${tx('reward')}: +${b.rw}⭐` : tx('repeatNoReward')}</div>` : ''}
          <div class="flex justify-center gap-3">
            <button id="bf-back" class="sky-btn px-5 py-2.5 rounded-2xl text-sm font-bold text-slate-200">${tx('backBoss')}</button>
            ${!r.win ? `<button id="bf-retry" class="gold-btn px-5 py-2.5 rounded-2xl text-sm font-black">${tx('refight')}</button>` : ''}
          </div>
        </section>`;
      document.getElementById('bf-back').onclick = () => { SFX.click(); bossRun = null; render(); };
      const retry = document.getElementById('bf-retry');
      if (retry) retry.onclick = () => { SFX.click(); startBossBattle(b); };
      mountBossArena(document.getElementById('boss-result-arena'), r);
      return;
    }

    const b = r.boss, q = r.q, svg = q.svgBi ? q.svgBi[state.lang] : '';
    const diagram = q.diagram ? renderGeometryDiagram(q.diagram, state.lang, 'base', q.scaffold?.visual) : '';
    const largeGeometry = ['m12', 'm13', 'm14'].includes(q.modId);
    const m = MODS.find(x => x.id === q.modId) || MODS[0];
    const numAns = getNumAnswer(q), useKp = r.ans && r.ansRes ? r.ansRes.viaKp : Boolean(numAns && bossKp);
    const enraged = r.bHp <= r.bMax * 0.35;
    const remSec = Math.max(0, ((100 - r.chg) / 100) * (b.chgSec / (enraged ? 1.25 : 1)));
    const hpPercent = Math.round((r.pHp / r.pMax) * 100);
    const bossHpPercent = Math.round((r.bHp / r.bMax) * 100);
    const displayedPhp = Math.round(((r.prevPHp ?? r.pHp) / r.pMax) * 100);
    const displayedBhp = Math.round(((r.prevBhp ?? r.bHp) / r.bMax) * 100);

    app.innerHTML = `
      <div class="boss-combat-screen">
        <div id="boss-low-health" class="boss-low-health-vignette ${hpPercent < 30 ? 'is-visible' : ''}" aria-hidden="true"></div>
        <section class="boss-top-hud" aria-label="${state.lang === 'zh' ? '戰鬥狀態' : 'Battle status'}">
          <div class="boss-hud-unit">
            <div class="boss-hud-heading"><span>${state.lang === 'zh' ? '🛡️ 玩家 HP' : '🛡️ PLAYER HP'}</span><strong id="bf-php-txt">${r.pHp}/${r.pMax}</strong></div>
            <div id="bf-php-track" class="boss-hud-health" role="progressbar" aria-label="${state.lang === 'zh' ? '玩家生命值' : 'Player health'}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${hpPercent}">
              <span id="bf-php-buffer" class="boss-hud-health-buffer" style="width:${displayedPhp}%"></span>
              <span id="bf-php-bar" class="boss-hud-health-fill boss-hud-health-player ${hpPercent < 30 ? 'is-critical' : ''}" style="width:${displayedPhp}%"></span>
            </div>
          </div>
          <div class="boss-hud-charge">
            <div class="boss-hud-heading"><span id="bf-q-count">${state.lang === 'zh' ? `第 ${r.seen.size} 題` : `QUESTION ${r.seen.size}`}</span><strong><span id="bf-chg-label">${r.chg.toFixed(0)}%</span> · <span id="bf-chg-sec">${r.paused ? tx('pausedTag') : `${remSec.toFixed(1)}s`}</span></strong></div>
            <div id="bf-chg-track" class="boss-hud-charge-track ${r.chg >= 70 && !r.paused ? 'is-danger' : ''}" role="progressbar" aria-label="${tx('charge')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${r.chg.toFixed(0)}">
              <span id="bf-chg-bar" class="boss-hud-charge-fill ${r.chg >= 70 && !r.paused ? 'is-danger' : ''}" style="width:${r.chg.toFixed(1)}%"></span>
            </div>
            <div class="boss-hud-charge-caption">⚡ ${tx('charge')}</div>
          </div>
          <div class="boss-hud-unit boss-hud-unit-right">
            <div class="boss-hud-heading"><span>${state.lang === 'zh' ? '👑 魔王 HP' : '👑 BOSS HP'}</span><strong id="bf-bhp-txt">${r.bHp}/${r.bMax}</strong></div>
            <div class="boss-hud-health" role="progressbar" aria-label="${state.lang === 'zh' ? '魔王生命值' : 'Boss health'}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round((r.bHp / r.bMax) * 100)}">
              <span class="boss-hud-health-buffer boss-hud-health-buffer-boss" style="width:${displayedBhp}%"></span>
              <span id="bf-bhp-bar" class="boss-hud-health-fill boss-hud-health-boss" style="width:${displayedBhp}%"></span>
            </div>
          </div>
        </section>
        <div class="boss-arena-frame" id="boss-arena-frame">
          <canvas id="boss-arena-canvas" class="boss-arena-canvas" aria-label="${state.lang === 'zh' ? '2.5D 俯視斜角競技場' : '2.5D isometric arena'}"></canvas>
        </div>
        <section class="battle-question-card boss-question-card">
          <div class="battle-question-heading">
          <span>${state.lang === 'zh' ? '挑戰題目' : 'CHALLENGE QUESTION'} <span class="battle-module-chip">${m.code}</span></span>
            <div class="boss-question-tools">
              <button id="bf-exit" class="sky-btn" aria-label="${tx('backBoss')}">↩ ${tx('backBoss')}</button>
              <button id="bf-ult" ${r.ult < 100 || r.ans ? 'disabled' : ''} class="${r.ult >= 100 ? 'gold-btn' : 'sky-btn'}" aria-label="${tx('ult')}">🌟 ${tx('ult')} (${r.ult}%)</button>
              <button id="bf-sp" class="sky-btn ${spOpen ? 'is-selected' : ''}">${tx('spBtn')}</button>
              ${numAns && !r.ans ? `<button id="bf-kp" class="sky-btn">${bossKp ? tx('mcMode') : tx('kpOn')}</button>` : ''}
            </div>
          </div>
          <div class="battle-question-content">
            <p class="battle-question-text">${bi(q.q)}</p>
            ${diagram ? `<div class="battle-question-visual ${largeGeometry ? 'p-1' : 'p-3'} rounded-2xl border border-slate-300">${diagram}</div>` : ''}
            ${svg ? `<div class="battle-question-visual p-3 rounded-2xl border border-slate-300">${svg}</div>` : ''}
            ${r.hintUsed ? `<div class="battle-scaffold-hint" role="status"><strong>${tx('hintLabel')}</strong>${bi(getFirstStepHint(q))}</div>` : ''}
            ${useKp ? keypadHTML(numAns.includes('...'), r.ans, r.ans && r.ansRes ? r.ansRes.userDisp : bossKpVal) : `
              <div class="battle-answer-grid">
                ${q.opts.map((o, i) => {
                  const elim = r.elim.includes(i);
                  const correct = r.ans && r.ansRes && i === q.ansIdx;
                  const wrong = r.ans && r.ansRes && i === r.ansRes.chIdx && !r.ansRes.ok;
                  const cls = `battle-answer ${elim ? 'is-eliminated' : ''} ${correct ? 'is-correct' : ''} ${wrong ? 'is-wrong' : ''}`;
                  return `<button data-bo="${i}" ${elim || r.ans ? 'disabled' : ''} class="${cls}"><span class="battle-answer-letter">${'ABCD'[i]}</span><span class="battle-answer-copy">${bi(o)}</span>${correct ? '<span class="battle-answer-mark">✓</span>' : wrong ? '<span class="battle-answer-mark">✕</span>' : ''}</button>`;
                }).join('')}
                <button id="bf-hint" ${r.hintUsed ? 'disabled' : ''} class="boss-hint-skill ${r.ansRes && !r.ansRes.ok && !r.hintUsed ? 'is-encouraged' : ''}">${tx('hint')}</button>
              </div>`}
            ${useKp ? `<div class="boss-hint-row"><button id="bf-hint" ${r.hintUsed ? 'disabled' : ''} class="boss-hint-skill ${r.ansRes && !r.ansRes.ok && !r.hintUsed ? 'is-encouraged' : ''}">${tx('hint')}</button></div>` : ''}
            <div id="bf-fb" class="hidden rounded-2xl p-4 border mt-3 text-sm" role="status" aria-live="polite"></div>
            <div class="boss-question-footer"><button id="bf-nx" class="hidden gold-btn">${tx('next')}</button></div>
            ${spOpen ? `<div id="bf-sp-box">${spHTML()}</div>` : ''}
          </div>
        </section>
      </div>`;

    if (spOpen) spInst = new Scratchpad(document.getElementById('bf-sp-box'), bi(q.q), svg);
    const arenaCanvas = document.getElementById('boss-arena-canvas');
    mountBossArena(arenaCanvas, r);
    void arenaCanvas.offsetWidth;
    requestAnimationFrame(() => {
      if (!arenaCanvas.isConnected) return;
      const playerBar = document.getElementById('bf-php-bar');
      const playerBuffer = document.getElementById('bf-php-buffer');
      const bossBar = document.getElementById('bf-bhp-bar');
      const bossBuffer = document.querySelector('.boss-hud-health-buffer-boss');
      if (playerBar) playerBar.style.width = `${hpPercent}%`;
      if (playerBuffer) playerBuffer.style.width = `${hpPercent}%`;
      if (bossBar) bossBar.style.width = `${bossHpPercent}%`;
      if (bossBuffer) bossBuffer.style.width = `${bossHpPercent}%`;
      r.prevPHp = r.pHp;
      r.prevBhp = r.bHp;
    });
    document.getElementById('bf-exit').onclick = () => { SFX.click(); stopTimer(); bossRun = null; render(); };
    document.getElementById('bf-sp').onclick = () => { SFX.click(); spOpen = !spOpen; render(); };
    const kpBtn = document.getElementById('bf-kp');
    if (kpBtn) kpBtn.onclick = () => { SFX.click(); bossKp = !bossKp; bossKpVal = ''; render(); };

    document.getElementById('bf-hint').onclick = () => {
      if (r.hintUsed) return;
      r.hintUsed = true; r.paused = true;
      const wrongIdxs = [0, 1, 2, 3].filter(i => i !== q.ansIdx);
      r.elim = shuf(wrongIdxs).slice(0, 2);
      SFX.click();
      toast(useKp ? tx('hintKpMsg') : tx('hintMsg'));
      render();
    };

    document.getElementById('bf-ult').onclick = () => {
      if (r.ult < 100 || r.ans) return;
      const s = getStats();
      const dmg = Math.round(s.tot.atk * 2.5);
      const heal = Math.round(r.pMax * 0.25);
      r.ult = 0; r.chg = 0;
      r.prevBhp = r.bHp;
      r.prevPHp = r.pHp;
      r.bHp = Math.max(0, r.bHp - dmg);
      r.pHp = Math.min(r.pMax, r.pHp + heal);
      SFX.ult();
      if (r.bHp <= 0) {
        r.over = true; r.win = true; stopTimer();
        r.rewardEarned = recordBossVictory(b);
        SFX.win(); if (r.rewardEarned) spawnStarShower(32); checkBadges(toast); save();
      }
      render();
      bossArena?.attackBoss(dmg, '#fde047', tx('ultPop'));
      if (heal > 0 && !r.over) spawnCombatFloat('boss-arena-frame', `+${heal} ❤️`, 'heal');
      updateBossLowHealth();
    };

    const fb = document.getElementById('bf-fb'), nx = document.getElementById('bf-nx');
    function renderBossFb(res) {
      if (res.ok) {
        fb.className = 'rounded-2xl p-4 border mb-4 text-xs sm:text-sm bg-emerald-950/60 border-emerald-400/50 text-emerald-100';
        fb.innerHTML = `<div class="font-black text-sm mb-1">⚔️ ${tx('right')} (-${res.dmg} HP)</div><div><strong>${tx('exp')}：</strong>${bi(q.exp)}</div>`;
      } else {
        const extra = res.viaKp ? `<div class="mb-1 text-amber-200">${tx('yourAns')}<strong>${escHtml(res.userDisp)}</strong> · ${tx('ansIs')}<strong>${escHtml(numAns)}</strong></div>` : '';
        fb.className = 'rounded-2xl p-4 border mb-4 text-xs sm:text-sm bg-rose-950/60 border-rose-400/50 text-rose-100';
        fb.innerHTML = `<div class="font-black text-sm mb-1">💫 ${tx('wrong')} (-${res.dmg} HP)</div>${extra}<div><strong>${tx('exp')}：</strong>${bi(q.exp)}</div>`;
      }
      fb.classList.remove('hidden'); nx.classList.remove('hidden');
    }

    if (r.ans && r.ansRes) renderBossFb(r.ansRes);

    function finishBossQ(ok, viaKp, userDisp = '', chIdx = -1) {
      r.ans = true; r.paused = true;
      let floatKind = 'damage';
      const m = MODS.find(x => x.id === q.modId) || MODS[0];
      state.totA++; state.st[m.id].t++;
      recordSubAttempt(q, ok);
      if (ok) {
        state.totC++; state.st[m.id].c++; state.streak++;
        state.bestStreak = Math.max(state.bestStreak || 0, state.streak);
        const s = getStats();
        const isCrit = Math.random() < 0.25;
        const dmg = Math.round(s.tot.atk * (viaKp ? 1.25 : 1) * (isCrit ? 1.5 : 1));
        r.prevBhp = r.bHp;
        r.bHp = Math.max(0, r.bHp - dmg);
        r.ult = Math.min(100, r.ult + 35);
        floatKind = isCrit ? 'critical' : 'damage';
        isCrit ? SFX.crit() : SFX.atk();
        if (r.bHp <= 0) {
          r.over = true; r.win = true; stopTimer();
          r.rewardEarned = recordBossVictory(b);
          SFX.win(); if (r.rewardEarned) spawnStarShower(32); checkBadges(toast); save(); render();
          bossArena?.attackBoss(dmg, isCrit ? '#fde047' : m.c, isCrit ? tx('crit') : viaKp ? tx('bossKpBoost') : '');
          return;
        }
        r.ansRes = { ok: true, viaKp, userDisp, chIdx, dmg };
      } else {
        state.streak = 0; recordMistake(q, chIdx >= 0 ? q.opts[chIdx] : userDisp);
        const s = getStats();
        const incomingDmg = b.atk * 0.75;
        const rawDmg = incomingDmg - s.tot.def * 0.4;
        const dmg = Math.max(6, Math.round(rawDmg));
        const blocked = Math.max(0, Math.round(incomingDmg - dmg));
        r.prevPHp = r.pHp;
        r.pHp = Math.max(0, r.pHp - dmg);
        SFX.bossHit();
        if (r.pHp <= 0) {
          r.over = true; r.win = false; stopTimer(); checkBadges(toast); save(); render();
          bossArena?.attackPlayer(dmg, blocked ? `🛡️ ${tx('shieldBlock')} ${blocked}` : '');
          return;
        }
        r.ansRes = { ok: false, viaKp, userDisp, chIdx, dmg, blocked };
      }
      checkBadges(toast); save(); render();
      if (r.ansRes?.ok) bossArena?.attackBoss(r.ansRes.dmg, floatKind === 'critical' ? '#fde047' : m.c, floatKind === 'critical' ? tx('crit') : r.ansRes.viaKp ? tx('bossKpBoost') : '');
      else if (r.ansRes) bossArena?.attackPlayer(r.ansRes.dmg, r.ansRes.blocked ? `🛡️ ${tx('shieldBlock')} ${r.ansRes.blocked}` : '');
      updateBossLowHealth();
    }

    if (useKp) {
      const disp = document.getElementById('kp-disp');
      const syncKp = () => { if (disp) disp.textContent = bossKpVal || '_'; };
      syncKp();
      bindKeypad(k => {
        if (r.ans) return;
        SFX.click(); bossKpVal = applyKpKey(bossKpVal, k, numAns.includes('...')); syncKp();
      }, () => {
        if (r.ans) return;
        const res = parseMathInput(bossKpVal, numAns);
        if (res.err) { SFX.wrong(); toast(tx(res.err), true); return; }
        finishBossQ(res.val === normMathStr(numAns), true, res.val);
      });
    } else {
      const btns = app.querySelectorAll('[data-bo]');
      btns.forEach(btn => btn.onclick = () => {
        if (r.ans) return;
        const ch = +btn.dataset.bo, ok = ch === q.ansIdx;
        btns.forEach(x => {
          const i = +x.dataset.bo; x.disabled = true;
          if (i === q.ansIdx) x.className = 'p-4 rounded-2xl text-left font-extrabold text-sm sm:text-base text-emerald-100 bg-emerald-700/70 border-2 border-emerald-300 flex items-center gap-3';
          else if (i === ch) x.className = 'p-4 rounded-2xl text-left font-extrabold text-sm sm:text-base text-rose-100 bg-rose-800/70 border-2 border-rose-300 flex items-center gap-3';
          else x.className = 'p-4 rounded-2xl text-left font-extrabold text-sm sm:text-base text-slate-400 bg-slate-900/40 border border-slate-800 flex items-center gap-3';
        });
        finishBossQ(ok, false, '', ch);
      });
    }

    nx.onclick = () => {
      SFX.click();
      scrollTopMobile();
      onSpNextQ();
      r.q = makeUniqueQ(pick(b.mods), r.seen);
      r.ans = false; r.ansRes = null; r.hintUsed = false; r.elim = []; r.paused = false;
      bossKpVal = '';
      render();
    };
  }

  /* -------------------------------------------------------------------------
   * TAB 6: REPORT CARD, HIGH-RES PNG EXPORT & CROSS-DEVICE SAVE
   * ------------------------------------------------------------------------- */
  function verifyCode() {
    const raw = `${state.stu.name}|${state.stu.cls}|${state.stu.no}|${state.totC}|${state.totA}|${state.bosses.length}|${state.stars}`;
    let h = 2166136261;
    for (let i = 0; i < raw.length; i++) { h ^= raw.charCodeAt(i); h = Math.imul(h, 16777619); }
    return `TWSPS-${(h >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(0, 6)}`;
  }

  function buildSaveCode() {
    const compact = {
      v: 7,
      updatedAt: state.updatedAt || Date.now(),
      stars: state.stars, own: state.own, eq: state.eq, st: state.st,
      streak: state.streak, bestStreak: state.bestStreak, totC: state.totC, totA: state.totA,
      perfectRounds: state.perfectRounds, revCleared: state.revCleared,
      bosses: state.bosses, claimedQ: state.claimedQ, dailyCnt: state.dailyCnt,
      dailyDate: state.dailyDate, dailyCorrect: state.dailyCorrect, dailyClaimed: state.dailyClaimed,
      recentAttempts: state.recentAttempts,
      subErr: state.subErr, subStats: state.subStats, scaffoldStats: state.scaffoldStats,
      badges: state.badges, stu: state.stu,
      mistakes: state.mistakes.slice(0, 12).map(m => ({ ...m, svgBi: null }))
    };
    const jsonStr = JSON.stringify(compact);
    const bytes = new TextEncoder().encode(jsonStr);
    let bin = '';
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    return `TWSPS-SAVE:${btoa(bin)}`;
  }

  function exportSaveCode() {
    try {
      const code = buildSaveCode();
      const svIn = document.getElementById('sv-in');
      if (svIn) { svIn.value = code; svIn.focus(); svIn.select(); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(code).catch(() => {});
      }
      const ta = document.createElement('textarea'); ta.value = code; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch {}
      document.body.removeChild(ta);
      SFX.buy(); toast(tx('saveOk'));
    } catch { SFX.wrong(); toast(tx('loadErr'), true); }
  }

  function exportSaveFile() {
    try {
      const code = buildSaveCode();
      const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `TWSPS_Math_Save_${state.stu.cls || '4A'}_${state.stu.no || '00'}.txt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      SFX.buy(); toast(tx('fileOk'));
    } catch { SFX.wrong(); toast(tx('loadErr'), true); }
  }

  function importSaveCode(raw) {
    try {
      const s = String(raw || '').replace(/\s+/g, '');
      const idx = s.indexOf('TWSPS-SAVE:');
      if (idx === -1) throw new Error('bad');
      const bin = atob(s.slice(idx + 11));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const parsed = JSON.parse(new TextDecoder().decode(bytes));
      if (!parsed || typeof parsed !== 'object' || !parsed.st) throw new Error('bad');
      const keepLang = state.lang, keepMute = state.mute;
      replaceState(parsed);
      state.lang = keepLang; state.mute = keepMute;
      save(); SFX.win(); spawnStarShower(24); toast(tx('loadOk')); render();
    } catch { SFX.wrong(); toast(tx('loadErr'), true); }
  }

  function viewReport(app) {
    const acc = state.totA ? Math.round((state.totC / state.totA) * 100) : 0;
    const str = [], foc = [];
    MODS.forEach(m => {
      const st = state.st[m.id], a = st.t ? Math.round((st.c / st.t) * 100) : null;
      if (a !== null && a >= 80 && st.t >= 3) str.push(`${m.code} ${bi(m.topic)} (${a}%)`);
      if (a === null || a < 70) foc.push(`${m.code} ${bi(m.topic)} (${a === null ? tx('unp') : `${a}%`})`);
    });
    const topErrs = getTopErrorSubTypes(3);

    const rows = MODS.map(m => {
      const st = state.st[m.id], a = st.t ? Math.round((st.c / st.t) * 100) : null;
      const bar = a === null ? 'bg-slate-700' : a >= 80 ? 'bg-emerald-400' : a >= 60 ? 'bg-amber-400' : 'bg-rose-400';
      return `<div class="surface-inset p-3">
        <div class="flex justify-between text-xs font-bold mb-1.5"><span style="color:${m.c}">${m.code} · ${bi(m.topic)}</span><span class="text-slate-200">${st.c}/${st.t} ${a !== null ? `(${a}%)` : `(${tx('unp')})`}</span></div>
        <div class="h-2 rounded-full bg-slate-800 overflow-hidden"><div class="h-full ${bar}" style="width:${a ?? 0}%"></div></div>
      </div>`;
    }).join('');

    const badgeCards = BADGES.map(b => {
      const has = state.badges.includes(b.id);
      return `<div class="p-2.5 rounded-2xl border text-center ${has ? 'bg-amber-400/15 border-amber-300/60' : 'bg-slate-950/60 border-slate-800 opacity-50'}">
        <div class="text-2xl mb-0.5">${b.ic}</div>
        <div class="text-xs font-black ${has ? 'text-amber-200' : 'text-slate-400'}">${bi(b.n)}</div>
        <div class="text-[10px] text-slate-300 mt-0.5">${bi(b.d)}</div>
      </div>`;
    }).join('');

    app.innerHTML = `
      <section class="card rounded-3xl p-4 sm:p-6">
        <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
          <h2 class="text-xl sm:text-2xl font-black text-amber-200">${tx('repT')}</h2>
          <span class="px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/45 text-xs font-black text-amber-200">${tx('rankLbl')}：${bi(getRank())}</span>
        </div>
        <p class="text-xs sm:text-sm text-slate-300 mt-1 mb-5">${tx('repS')}</p>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
          <div><label class="block text-xs font-bold text-slate-300 mb-1">${tx('name')}</label><input id="st-n" value="${escHtml(state.stu.name)}" placeholder="${tx('nameP')}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"/></div>
          <div><label class="block text-xs font-bold text-slate-300 mb-1">${tx('cls')}</label><input id="st-c" value="${escHtml(state.stu.cls)}" placeholder="${tx('clsP')}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"/></div>
          <div><label class="block text-xs font-bold text-slate-300 mb-1">${tx('no')}</label><input id="st-no" value="${escHtml(state.stu.no)}" placeholder="${tx('noP')}" class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"/></div>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5 text-center">
          <div class="p-3 rounded-2xl bg-slate-950/80 border border-slate-700/70"><div class="text-xs text-slate-400">${tx('ansd')}</div><div class="text-xl font-black text-white">${state.totC}/${state.totA}</div></div>
          <div class="p-3 rounded-2xl bg-slate-950/80 border border-slate-700/70"><div class="text-xs text-slate-400">${tx('acc')}</div><div class="text-xl font-black text-emerald-300">${acc}%</div></div>
          <div class="p-3 rounded-2xl bg-slate-950/80 border border-slate-700/70"><div class="text-xs text-slate-400">${tx('bClr')}</div><div class="text-xl font-black text-amber-300">${state.bosses.length}/10</div></div>
          <div class="p-3 rounded-2xl bg-slate-950/80 border border-slate-700/70"><div class="text-xs text-slate-400">${tx('vCode')}</div><div id="v-code" class="text-sm sm:text-base font-black text-sky-300 mt-1">${verifyCode()}</div></div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div class="p-4 rounded-2xl bg-emerald-950/35 border border-emerald-400/30"><h3 class="text-sm font-black text-emerald-300 mb-2">${tx('str')}</h3><p class="text-xs sm:text-sm text-slate-200">${str.length ? str.join('、') : tx('noneYet')}</p></div>
          <div class="p-4 rounded-2xl bg-amber-950/35 border border-amber-400/30">
            <div class="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h3 class="text-sm font-black text-amber-300">${tx('foc')}</h3>
              <button id="rep-weakest" class="gold-btn px-3 py-1 rounded-lg text-[11px] font-black">${tx('trainWeakest')}</button>
            </div>
            <p class="text-xs sm:text-sm text-slate-200">${foc.length ? foc.join('、') : tx('allStr')}</p>
          </div>
        </div>

        <div class="p-4 rounded-2xl bg-rose-950/30 border border-rose-400/30 mb-5">
          <h3 class="text-sm font-black text-rose-200 mb-2">${tx('topErrT')}</h3>
          ${topErrs.length ? `<div class="flex flex-wrap gap-2">${topErrs.map((e, idx) => `<span class="px-3 py-1 rounded-xl bg-slate-950/85 border border-rose-400/40 text-xs font-bold text-rose-100">#${idx + 1} ${bi(e.label)} <strong class="text-amber-300">(${e.count}${tx('errUnit')})</strong></span>`).join('')}</div>`
            : `<p class="text-xs text-slate-300">${tx('topErrNone')}</p>`}
        </div>

        <div class="mb-5">
          <div class="flex items-center justify-between mb-2">
            <h3 class="text-sm font-black text-amber-200">${tx('badgeWallT')}</h3>
            <span class="text-xs font-bold text-slate-300">${state.badges.length} / ${BADGES.length}</span>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">${badgeCards}</div>
        </div>

        <h3 class="text-sm font-black text-amber-200 mb-3">${tx('breakdown')}</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">${rows}</div>
        <div class="flex flex-wrap gap-3 mb-6">
          <button id="r-png" class="gold-btn px-5 py-3 rounded-2xl text-sm font-black">${tx('dlPng')}</button>
          <button id="r-cpy" class="sky-btn px-5 py-3 rounded-2xl text-sm font-extrabold text-sky-200">${tx('copyTxt')}</button>
        </div>
        <div class="surface-inset p-4">
          <h3 class="text-sm font-black text-sky-200 mb-1">${tx('saveBoxT')}</h3>
          <p class="text-xs text-slate-300 mb-3">${tx('saveBoxD')}</p>
          <div class="flex flex-wrap gap-2 mb-2.5">
            <button id="sv-exp" class="sky-btn px-4 py-2 rounded-xl text-xs font-extrabold text-amber-200">${tx('saveCopy')}</button>
            <button id="sv-file-dl" class="sky-btn px-4 py-2 rounded-xl text-xs font-extrabold text-emerald-200">${tx('saveFile')}</button>
            <button id="sv-file-ul" class="sky-btn px-4 py-2 rounded-xl text-xs font-extrabold text-sky-200">${tx('loadFile')}</button>
            <input id="sv-file-in" type="file" accept=".txt,text/plain" class="hidden"/>
          </div>
          <div class="flex flex-wrap gap-2">
            <input id="sv-in" placeholder="${tx('savePh')}" class="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"/>
            <button id="sv-imp" class="gold-btn px-4 py-2 rounded-xl text-xs font-black">${tx('saveLoad')}</button>
          </div>
        </div>
      </section>`;

    const bind = (id, key) => { document.getElementById(id).oninput = e => { state.stu[key] = e.target.value.slice(0, 24); save(); document.getElementById('v-code').textContent = verifyCode(); }; };
    bind('st-n', 'name'); bind('st-c', 'cls'); bind('st-no', 'no');
    document.getElementById('rep-weakest').onclick = startWeakestTraining;
    document.getElementById('r-png').onclick = exportPNG;
    document.getElementById('r-cpy').onclick = copyReport;
    document.getElementById('sv-exp').onclick = exportSaveCode;
    document.getElementById('sv-file-dl').onclick = exportSaveFile;
    const fIn = document.getElementById('sv-file-in');
    document.getElementById('sv-file-ul').onclick = () => { SFX.click(); fIn.click(); };
    fIn.onchange = e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => importSaveCode(ev.target?.result || '');
      reader.onerror = () => { SFX.wrong(); toast(tx('loadErr'), true); };
      reader.readAsText(file);
      fIn.value = '';
    };
    document.getElementById('sv-imp').onclick = () => importSaveCode(document.getElementById('sv-in').value);
  }

  /* =========================================================================
   * 11. HEADER CONTROLS, PHYSICAL KEYBOARD & BOOTSTRAP
   * ========================================================================= */
  document.getElementById('hud-avatar').onclick = () => { SFX.click(); tab = 'shop'; render(); };
  document.getElementById('btn-mute').onclick = () => { state.mute = !state.mute; save(); updateHUD(); toast(state.mute ? tx('sndOff') : tx('sndOn')); };
  document.getElementById('btn-lang').onclick = () => {
    state.lang = state.lang === 'zh' ? 'en' : 'zh';
    SFX.click();
    save();
    render();
    window.dispatchEvent(new Event('twsps:language-changed'));
  };

  const rModal = document.getElementById('reset-modal');
  document.getElementById('btn-reset').onclick = () => {
    SFX.click();
    document.getElementById('rm-title').textContent = tx('rTitle');
    document.getElementById('rm-desc').textContent = tx('rDesc');
    document.getElementById('rm-cancel').textContent = tx('cancel');
    document.getElementById('rm-ok').textContent = tx('ok');
    rModal.classList.remove('hidden'); rModal.classList.add('flex');
  };
  document.getElementById('rm-cancel').onclick = () => { SFX.click(); rModal.classList.add('hidden'); rModal.classList.remove('flex'); };
  document.getElementById('rm-ok').onclick = () => {
    const keepLang = state.lang, keepMute = state.mute;
    replaceState(freshState()); state.lang = keepLang; state.mute = keepMute;
    resetRoute();
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
    window.dispatchEvent(new Event('twsps:local-reset'));
    rModal.classList.add('hidden'); rModal.classList.remove('flex');
    SFX.wrong(); toast(tx('rDone')); render();
  };

  window.addEventListener('keydown', e => {
    const rOpen = rModal && !rModal.classList.contains('hidden');
    const olModal = document.getElementById('twsps-ol-modal');
    const olOpen = olModal && !olModal.classList.contains('hidden');

    if (e.key === 'Escape') {
      if (rOpen) {
        e.preventDefault();
        SFX.click();
        rModal.classList.add('hidden');
        rModal.classList.remove('flex');
        return;
      }
      if (olOpen) {
        e.preventDefault();
        SFX.click();
        olModal.classList.add('hidden');
        olModal.classList.remove('flex');
        return;
      }
    }

    if (rOpen || olOpen) return;

    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.key === 'Enter' || e.key === ' ') {
      const nextBtn = ['p-next', 'rv-nx', 'bf-nx']
        .map(id => document.getElementById(id))
        .find(el => el && !el.classList.contains('hidden'));
      if (nextBtn) {
        e.preventDefault();
        nextBtn.click();
        return;
      }
    }

    const okBtn = document.getElementById('kp-ok');
    if (okBtn) {
      let k = null;
      if (/^[0-9]$/.test(e.key)) k = e.key;
      else if (e.key === 'Backspace') k = '⌫';
      else if (e.key === 'Delete' || e.key === 'Escape') k = 'C';
      else if (e.key === '.' || e.key === 'r' || e.key === 'R') k = 'REM';
      else if (e.key === 'Enter') { e.preventDefault(); okBtn.click(); return; }
      if (k) {
        const btn = document.querySelector(`[data-kp="${k}"]`);
        if (btn) { e.preventDefault(); btn.click(); }
      }
      return;
    }

    const mcIdx = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 }[e.key.toLowerCase()];
    if (mcIdx !== undefined) {
      const choiceBtn = document.querySelector(`[data-o="${mcIdx}"], [data-ro="${mcIdx}"], [data-bo="${mcIdx}"]`);
      if (choiceBtn && !choiceBtn.disabled) {
        e.preventDefault();
        choiceBtn.click();
      }
    }
  });

  function applyUrlParams() {
    try {
      const params = new URLSearchParams(window.location.search);
      const rawMod = (params.get('mod') || '').toLowerCase().trim();
      const rawTab = (params.get('tab') || '').toLowerCase().trim();
      if (rawMod) {
        const mapAlias = rawMod === '4bm1' ? 'm10' : rawMod;
        const found = MODS.find(m => m.id === mapAlias || m.code.toLowerCase().replace(/\s+/g, '') === rawMod);
        if (found) {
          startIsland(found.id);
          toast(`${tx('urlModToast')}${found.code} ${bi(found.topic)}`);
          return true;
        }
      }
      if (rawTab && ['map', 'mistakes', 'quests', 'shop', 'boss', 'report'].includes(rawTab)) {
        tab = rawTab;
      }
    } catch {}
    return false;
  }
  window.addEventListener('twsps:cloud-state-loaded', event => {
    if (!event.detail?.preserveRoute) resetRoute();
    render();
  });
  window.addEventListener('twsps:local-reset', () => { resetRoute(); render(); });
  window.addEventListener('load', () => { if (!applyUrlParams()) render(); });

}
