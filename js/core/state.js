import { BADGES, BOSSES, GEAR, MODS, SUB_NAMES } from "../config/constants.js";
import { bi, tx } from "../config/i18n.js";
import { inferSubType } from "../math/generators.js";

export const STORE_KEY = "star_wish_p4_v6";
const DAILY_CORRECT_TARGET = 5;
const DAILY_REWARD = 80;
const clampTier = (cat, t) => Math.max(0, Math.min(GEAR[cat].length - 1, Number.isInteger(+t) ? +t : 0));
const localDateKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};
const subtypePrefix = moduleId => ({
  m5: 'dir_', m12: 'peri_', m13: 'area_', m14: 'bar_'
}[moduleId] || `${moduleId}_`);
const knownSubtypeCount = moduleId => Object.keys(SUB_NAMES)
  .filter(subType => subType.startsWith(subtypePrefix(moduleId))).length;
const emptyScaffoldStats = () => ({
  independentCorrect: 0,
  assistedCorrect: 0,
  independentAttemptsKnown: 0,
  assistedAttemptsKnown: 0,
  scaffoldLevels: { l0: 0, l1: 0, l2: 0, l3: 0 }
});
export function freshState() {
  const st = {}; MODS.forEach(m => { st[m.id] = { c: 0, t: 0 }; });
  const scaffoldStats = {}; MODS.forEach(m => { scaffoldStats[m.id] = emptyScaffoldStats(); });
  const recentAttempts = {}; MODS.forEach(m => { recentAttempts[m.id] = []; });
  return {
    lang: 'en', mute: false, stars: 0, updatedAt: 0,
    own: { weapon: [0], cape: [0], pet: [0] },
    eq: { weapon: 0, cape: 0, pet: 0 },
    st, streak: 0, bestStreak: 0, totC: 0, totA: 0,
    perfectRounds: 0, revCleared: 0,
    bosses: [], claimedQ: [], dailyCnt: 0,
    dailyDate: localDateKey(), dailyCorrect: 0, dailyClaimed: false,
    mistakes: [], subErr: {}, subStats: {}, scaffoldStats, recentAttempts, badges: [],
    stu: { name: '', cls: '4A', no: '' }
  };
}
export function sanitizeState(p) {
  const base = freshState();
  if (!p || typeof p !== 'object') return base;
  const isPlainObj = v => Boolean(v && typeof v === 'object' && !Array.isArray(v));
  const today = localDateKey();
  const sameDailyDate = p.dailyDate === today;
  const s = {
    ...base, ...p,
    lang: p.lang === 'zh' ? 'zh' : 'en',
    updatedAt: Math.max(0, +p.updatedAt || 0),
    stars: Math.max(0, +p.stars || 0),
    streak: Math.max(0, +p.streak || 0),
    bestStreak: Math.max(0, +p.bestStreak || 0, +p.streak || 0),
    totC: Math.max(0, +p.totC || 0),
    totA: Math.max(0, +p.totA || 0),
    perfectRounds: Math.max(0, +p.perfectRounds || 0),
    revCleared: Math.max(0, +p.revCleared || 0),
    dailyCnt: Math.max(0, +p.dailyCnt || 0),
    dailyDate: today,
    dailyCorrect: sameDailyDate ? Math.min(DAILY_CORRECT_TARGET, Math.max(0, +p.dailyCorrect || 0)) : 0,
    dailyClaimed: sameDailyDate && p.dailyClaimed === true,
    own: { ...base.own, ...(isPlainObj(p.own) ? p.own : {}) },
    eq: { ...base.eq, ...(isPlainObj(p.eq) ? p.eq : {}) },
    stu: { ...base.stu, ...(isPlainObj(p.stu) ? p.stu : {}) },
    st: { ...base.st },
    bosses: Array.isArray(p.bosses) ? [...new Set(p.bosses.map(Number).filter(n => n >= 1 && n <= 10))] : [],
    claimedQ: Array.isArray(p.claimedQ) ? p.claimedQ.filter(id => typeof id === 'string') : [],
    subErr: (p.subErr && typeof p.subErr === 'object' && !Array.isArray(p.subErr)) ? { ...p.subErr } : {},
    subStats: (p.subStats && typeof p.subStats === 'object' && !Array.isArray(p.subStats))
      ? Object.fromEntries(Object.entries(p.subStats).map(([key, stats]) => [
          key,
          { c: Math.max(0, +stats?.c || 0), t: Math.max(0, +stats?.t || 0) }
        ]))
      : {},
    recentAttempts: Object.fromEntries(MODS.map(module => {
      const attempts = Array.isArray(p.recentAttempts?.[module.id]) ? p.recentAttempts[module.id] : [];
      return [module.id, attempts
        .filter(attempt => isPlainObj(attempt) && typeof attempt.correct === 'boolean')
        .slice(-10)
        .map(attempt => ({
          correct: attempt.correct,
          subType: typeof attempt.subType === 'string' ? attempt.subType.slice(0, 80) : ''
        }))];
    })),
    scaffoldStats: Object.fromEntries(MODS.map(module => {
      const saved = p.scaffoldStats?.[module.id];
      if (!isPlainObj(saved)) {
        return [module.id, { independentCorrect: null, assistedCorrect: null, scaffoldLevels: null }];
      }
      const nestedLevels = isPlainObj(saved.scaffoldLevels) ? saved.scaffoldLevels : saved;
      const hasLevels = [0, 1, 2, 3].some(level =>
        Object.hasOwn(nestedLevels, `l${level}`) || Object.hasOwn(nestedLevels, level)
      );
      const readCorrectCount = key => {
        if (!Object.hasOwn(saved, key) || saved[key] === null || saved[key] === undefined) return null;
        const value = Number(saved[key]);
        return Number.isFinite(value) ? Math.max(0, value) : 0;
      };
      const readAttemptCount = key => {
        if (!Object.hasOwn(saved, key) || saved[key] === null || saved[key] === undefined) return null;
        const value = Number(saved[key]);
        return Number.isFinite(value) ? Math.max(0, value) : 0;
      };
      const scaffoldLevels = hasLevels
        ? Object.fromEntries([0, 1, 2, 3].map(level => [
            `l${level}`,
            Math.max(0, Number(nestedLevels[`l${level}`] ?? nestedLevels[level]) || 0)
          ]))
        : null;
      const independentCorrect = readCorrectCount('independentCorrect');
      const assistedCorrect = readCorrectCount('assistedCorrect');
      const independentAttemptsKnown = readAttemptCount('independentAttemptsKnown');
      const assistedAttemptsKnown = readAttemptCount('assistedAttemptsKnown');
      return [module.id, {
        independentCorrect,
        assistedCorrect,
        independentAttemptsKnown: hasLevels && independentAttemptsKnown === null
          ? Math.max(scaffoldLevels.l0, independentCorrect || 0)
          : independentAttemptsKnown,
        assistedAttemptsKnown: hasLevels && assistedAttemptsKnown === null
          ? Math.max(scaffoldLevels.l1 + scaffoldLevels.l2 + scaffoldLevels.l3, assistedCorrect || 0)
          : assistedAttemptsKnown,
        scaffoldLevels
      }];
    })),
    badges: Array.isArray(p.badges) ? [...new Set(p.badges.filter(id => typeof id === 'string'))] : [],
    mistakes: Array.isArray(p.mistakes)
      ? p.mistakes
          .filter(x => x && x.modId && x.q && Array.isArray(x.opts) && x.opts.length === 4 && Number.isInteger(x.ansIdx) && x.ansIdx >= 0 && x.ansIdx < 4)
          .map(x => (x.q && typeof x.q.zh === 'string' && x.q.zh.startsWith('以下哪個數')) ? { ...x, numAns: null } : x)
          .slice(0, 30)
      : []
  };
  ['weapon', 'cape', 'pet'].forEach(cat => {
    const arr = Array.isArray(s.own[cat]) ? s.own[cat].map(t => clampTier(cat, t)) : [0];
    if (!arr.includes(0)) arr.unshift(0);
    s.own[cat] = [...new Set(arr)];
    const eqT = clampTier(cat, s.eq[cat]);
    s.eq[cat] = s.own[cat].includes(eqT) ? eqT : 0;
  });
  MODS.forEach(m => {
    if (p.st && p.st[m.id]) s.st[m.id] = { c: Math.max(0, +p.st[m.id].c || 0), t: Math.max(0, +p.st[m.id].t || 0) };
  });
  return s;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    return raw ? sanitizeState(JSON.parse(raw)) : freshState();
  } catch { return freshState(); }
}

export const state = loadState();
let saveHook = null;

export function setSaveHook(hook) {
  if (hook !== null && typeof hook !== 'function') {
    throw new TypeError('Save hook must be a function or null');
  }
  saveHook = hook;
}

export function save() {
  state.updatedAt = Date.now();
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
  if (saveHook) saveHook();
}

export function replaceState(nextState) {
  const sanitized = sanitizeState(nextState);
  Object.keys(state).forEach(key => delete state[key]);
  Object.assign(state, sanitized);
  return state;
}

export function getDailyQuestStatus(date = new Date()) {
  const today = localDateKey(date);
  if (state.dailyDate !== today) {
    state.dailyDate = today;
    state.dailyCorrect = 0;
    state.dailyClaimed = false;
  }
  return {
    correct: state.dailyCorrect,
    claimed: state.dailyClaimed,
    claimable: state.dailyCorrect >= DAILY_CORRECT_TARGET && !state.dailyClaimed
  };
}

export function claimDailyReward() {
  if (!getDailyQuestStatus().claimable) return false;
  state.dailyClaimed = true;
  state.dailyCnt++;
  state.stars += DAILY_REWARD;
  return true;
}

export function getRecentModuleProgress(moduleId) {
  const attempts = state.recentAttempts?.[moduleId] || [];
  return {
    attempts: attempts.length,
    correct: attempts.filter(attempt => attempt.correct).length,
    subTypes: new Set(attempts.map(attempt => attempt.subType).filter(Boolean)).size
  };
}

export function getBossReadiness(boss, power = getStats().power) {
  const cleared = state.bosses.includes(boss.id);
  const previousCleared = boss.id === 1 || state.bosses.includes(boss.id - 1);
  const moduleProgress = boss.mods.map(moduleId => {
    const totalCorrect = state.st[moduleId]?.c || 0;
    const recent = getRecentModuleProgress(moduleId);
    const mastery = boss.mastery;
    const requiredSubTypes = mastery
      ? Math.min(mastery.subTypes, knownSubtypeCount(moduleId))
      : 0;
    const recentMasteryMet = !mastery || (
      recent.attempts >= mastery.attempts &&
      recent.correct >= mastery.correct &&
      recent.subTypes >= requiredSubTypes
    );
    return {
      moduleId,
      totalCorrect,
      recent,
      requiredSubTypes,
      passed: totalCorrect >= boss.reqC && recentMasteryMet
    };
  });
  const passedCount = moduleProgress.filter(progress => progress.passed).length;
  const prerequisitesMet = passedCount === boss.mods.length;
  const powerMet = power >= boss.rec;
  return {
    cleared,
    previousCleared,
    moduleProgress,
    passedCount,
    prerequisitesMet,
    powerMet,
    canChallenge: cleared || (previousCleared && prerequisitesMet && powerMet)
  };
}

export function recordBossVictory(boss) {
  if (state.bosses.includes(boss.id)) return false;
  state.bosses.push(boss.id);
  state.stars += boss.rw;
  return true;
}


export function getStats() {
  const base = { atk: 20, hp: 100, def: 8 };
  const w = GEAR.weapon[state.eq.weapon] || GEAR.weapon[0];
  const c = GEAR.cape[state.eq.cape] || GEAR.cape[0];
  const p = GEAR.pet[state.eq.pet] || GEAR.pet[0];
  const bonus = { atk: w.atk + c.atk + p.atk, hp: w.hp + c.hp + p.hp, def: w.def + c.def + p.def };
  const tot = { atk: base.atk + bonus.atk, hp: base.hp + bonus.hp, def: base.def + bonus.def };
  return { base, bonus, tot, power: Math.round(tot.atk * 2.2 + tot.hp * 0.45 + tot.def * 1.8) };
}

export function recordSubAttempt(q, correct, scaffoldLevel = 0) {
  if (!q || !q.modId) return;
  const sub = q.subType || inferSubType(q);
  const daily = getDailyQuestStatus();
  if (correct) state.dailyCorrect = Math.min(DAILY_CORRECT_TARGET, daily.correct + 1);
  const recentAttempts = state.recentAttempts[q.modId] || (state.recentAttempts[q.modId] = []);
  recentAttempts.push({ correct: Boolean(correct), subType: sub || '' });
  if (recentAttempts.length > 10) recentAttempts.shift();
  if (!sub) return;
  const stats = state.subStats[sub] || (state.subStats[sub] = { c: 0, t: 0 });
  stats.t++;
  if (correct) stats.c++;
  const level = Math.max(0, Math.min(3, Math.floor(Number(scaffoldLevel) || 0)));
  const scaffoldStats = state.scaffoldStats[q.modId] || (state.scaffoldStats[q.modId] = emptyScaffoldStats());
  if (!scaffoldStats.scaffoldLevels) scaffoldStats.scaffoldLevels = { l0: 0, l1: 0, l2: 0, l3: 0 };
  if (scaffoldStats.independentCorrect === null) scaffoldStats.independentCorrect = 0;
  if (scaffoldStats.assistedCorrect === null) scaffoldStats.assistedCorrect = 0;
  if (scaffoldStats.independentAttemptsKnown === null || scaffoldStats.independentAttemptsKnown === undefined) {
    scaffoldStats.independentAttemptsKnown = 0;
  }
  if (scaffoldStats.assistedAttemptsKnown === null || scaffoldStats.assistedAttemptsKnown === undefined) {
    scaffoldStats.assistedAttemptsKnown = 0;
  }
  scaffoldStats.scaffoldLevels[`l${level}`] = (scaffoldStats.scaffoldLevels[`l${level}`] || 0) + 1;
  const attemptsKey = level === 0 ? 'independentAttemptsKnown' : 'assistedAttemptsKnown';
  scaffoldStats[attemptsKey]++;
  if (correct) {
    const key = level === 0 ? 'independentCorrect' : 'assistedCorrect';
    scaffoldStats[key]++;
  }
}

export function recordMistake(q, userAnswer = null, scaffoldLevel = 0) {
  if (!q || !q.modId || !q.q || !Array.isArray(q.opts)) return;
  const sub = q.subType || inferSubType(q);
  if (sub) state.subErr[sub] = (state.subErr[sub] || 0) + 1;
  const key = `${q.modId}|${q.q.zh}`;
  const idx = state.mistakes.findIndex(m => `${m.modId}|${m.q?.zh}` === key);
  const previous = idx >= 0 ? state.mistakes[idx] : null;
  const level = Math.max(0, Math.min(3, Math.floor(Number(scaffoldLevel) || 0)));
  const entry = {
    uid: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    modId: q.modId, subType: sub,
    q: q.q, svgBi: q.svgBi || null, diagram: q.diagram || null, userAnswer,
    scaffoldLevel: Math.max(level, Number(previous?.scaffoldLevel) || 0),
    errorCount: Math.max(0, Number(previous?.errorCount) || 0) + 1,
    opts: q.opts, ansIdx: q.ansIdx, numAns: q.numAns ?? null, exp: q.exp
  };
  if (idx >= 0) state.mistakes.splice(idx, 1);
  state.mistakes.unshift(entry);
  if (state.mistakes.length > 30) state.mistakes.length = 30;
}

export function removeMistakeByUid(uid) {
  const idx = state.mistakes.findIndex(m => m.uid === uid);
  if (idx >= 0) state.mistakes.splice(idx, 1);
}

export function getTopErrorSubTypes(limit = 3) {
  const counts = { ...(state.subErr || {}) };
  if (!Object.keys(counts).length && Array.isArray(state.mistakes)) {
    state.mistakes.forEach(m => {
      const key = m.subType || inferSubType(m);
      if (key) counts[key] = (counts[key] || 0) + 1;
    });
  }
  return Object.entries(counts)
    .filter(([key, count]) => count > 0 && SUB_NAMES[key])
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key, count]) => ({ key, label: SUB_NAMES[key], count }));
}

export function spawnStarShower(count = 26) {
  const syms = ['⭐', '✨', '🌟', '💫'];
  for (let i = 0; i < count; i++) {
    const el = document.createElement('span');
    el.className = 'star-confetti text-lg sm:text-2xl';
    el.textContent = syms[i % syms.length];
    el.style.left = `${(Math.random() * 94 + 3).toFixed(1)}vw`;
    el.style.setProperty('--dx', `${((Math.random() - 0.5) * 140).toFixed(0)}px`);
    el.style.setProperty('--dur', `${(1.15 + Math.random() * 0.75).toFixed(2)}s`);
    el.style.animationDelay = `${(Math.random() * 0.28).toFixed(2)}s`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2200);
  }
}

export function checkBadges(notify = message => {
  window.dispatchEvent(new CustomEvent('twsps:toast', { detail: message }));
}) {
  let unlockedAny = false;
  BADGES.forEach(b => {
    if (!state.badges.includes(b.id) && b.fn(state)) {
      state.badges.push(b.id);
      unlockedAny = true;
      notify(`${tx('badgeToast', state.lang)}${b.ic} ${bi(b.n, state.lang)}`);
    }
  });
  if (unlockedAny) { spawnStarShower(22); save(); }
  return unlockedAny;
}
