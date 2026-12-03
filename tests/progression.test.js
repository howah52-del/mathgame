import assert from "node:assert/strict";
import test from "node:test";
import { BOSSES, MODS } from "../js/config/constants.js";
import {
  claimDailyReward, freshState, getBossReadiness, getDailyQuestStatus,
  getRecentModuleProgress, recordBossVictory, recordSubAttempt, replaceState, sanitizeState, state
} from "../js/core/state.js";

const question = (modId = "m1", subType = "m1_2x2") => ({
  modId,
  subType,
  q: { zh: "計算題", en: "Calculation" }
});

test("new and invalid saves default to English while explicit Chinese preference is kept", () => {
  assert.equal(freshState().lang, "en");
  assert.equal(sanitizeState({}).lang, "en");
  assert.equal(sanitizeState({ lang: "zh" }).lang, "zh");
  assert.equal(sanitizeState({ lang: "fr" }).lang, "en");
});

test("daily bounty tracks today's correct answers and can only be claimed once", () => {
  replaceState(freshState());
  for (let i = 0; i < 4; i++) recordSubAttempt(question(), true);
  assert.deepEqual(getDailyQuestStatus(), { correct: 4, claimed: false, claimable: false });
  assert.equal(claimDailyReward(), false);

  recordSubAttempt(question(), true);
  assert.deepEqual(getDailyQuestStatus(), { correct: 5, claimed: false, claimable: true });
  assert.equal(claimDailyReward(), true);
  assert.equal(state.stars, 80);
  assert.equal(claimDailyReward(), false);
  assert.equal(state.stars, 80);

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  assert.deepEqual(getDailyQuestStatus(yesterday), { correct: 0, claimed: false, claimable: false });
  assert.equal(claimDailyReward(), false);
});

test("sanitizing saves bounds recent attempts and resets a previous day's bounty progress", () => {
  const oldSave = {
    ...freshState(),
    dailyDate: "2000-01-01",
    dailyCorrect: 5,
    dailyClaimed: true,
    recentAttempts: {
      m1: Array.from({ length: 12 }, (_, index) => ({ correct: index % 2 === 0, subType: "m1_2x2" }))
    }
  };
  const restored = sanitizeState(oldSave);
  assert.equal(restored.dailyCorrect, 0);
  assert.equal(restored.dailyClaimed, false);
  assert.equal(restored.recentAttempts.m1.length, 10);
  assert.equal(restored.recentAttempts.m2.length, 0);
});

test("recent module mastery uses the latest ten attempts and question-type variety", () => {
  replaceState(freshState());
  for (let index = 0; index < 12; index++) {
    recordSubAttempt(question("m1", index % 2 ? "m1_2x2" : "m1_3x2"), index >= 4);
  }
  assert.deepEqual(getRecentModuleProgress("m1"), { attempts: 10, correct: 8, subTypes: 2 });
});

test("Boss rewards are granted only on the first clear", () => {
  replaceState(freshState());
  assert.equal(recordBossVictory(BOSSES[0]), true);
  assert.equal(state.stars, BOSSES[0].rw);
  assert.equal(recordBossVictory(BOSSES[0]), false);
  assert.equal(state.stars, BOSSES[0].rw);
  assert.deepEqual(state.bosses, [BOSSES[0].id]);
});

test("Boss challenges require the recommended power and final-boss mastery", () => {
  replaceState(freshState());
  state.st.m1.c = BOSSES[0].reqC;
  state.st.m2.c = BOSSES[0].reqC;
  assert.equal(getBossReadiness(BOSSES[0], BOSSES[0].rec - 1).canChallenge, false);
  assert.equal(getBossReadiness(BOSSES[0], BOSSES[0].rec).canChallenge, true);

  replaceState(freshState());
  state.bosses = Array.from({ length: 8 }, (_, index) => index + 1);
  MODS.forEach(({ id }) => {
    state.st[id].c = 12;
    state.recentAttempts[id] = Array.from({ length: 10 }, (_, index) => ({
      correct: index < 8,
      subType: `${id}_type${index % 2}`
    }));
  });
  assert.equal(getBossReadiness(BOSSES[8], BOSSES[8].rec).canChallenge, true);

  state.recentAttempts.m1 = Array.from({ length: 10 }, (_, index) => ({
    correct: index < 7,
    subType: `m1_type${index % 2}`
  }));
  assert.equal(getBossReadiness(BOSSES[8], BOSSES[8].rec).canChallenge, false);

  state.recentAttempts.m1 = Array.from({ length: 10 }, (_, index) => ({
    correct: index < 8,
    subType: "m1_2x2"
  }));
  assert.equal(getBossReadiness(BOSSES[8], BOSSES[8].rec).canChallenge, false);

  state.bosses.push(9);
  state.recentAttempts.m1 = Array.from({ length: 10 }, (_, index) => ({
    correct: index < 8,
    subType: `m1_type${index % 2}`
  }));
  assert.equal(getBossReadiness(BOSSES[9], BOSSES[9].rec).canChallenge, true);
});
