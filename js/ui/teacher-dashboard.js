import { collection, getDocs } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { MODS, SUB_NAMES } from "../config/constants.js";
import { bi } from "../config/i18n.js";
import { db } from "../cloud/firebase-db.js";
import { decodePlayer, formatAccuracy, getScaffoldMetrics, TEACHER_PIN_SHA256 } from "./teacher-data.js";

const ACCESS_KEY = "twsps_teacher_access_v1";
const app = document.getElementById("teacher-app");
const modal = document.getElementById("teacher-modal");
const state = { lang: "zh", players: [], cls: "", search: "", sort: "no", order: "asc", loading: false, error: "" };

const TEXT = {
  zh: {
    title: "教師管理後台", subtitle: "東華三院蔡榮星小學・P4 數學學習概覽",
    back: "← 返回學生遊戲", language: "EN", pinTitle: "教師專用入口", pinDesc: "請輸入教師 PIN 碼以檢視學生學習資料。",
    pinLabel: "教師 PIN 碼", pinPlaceholder: "輸入 PIN", unlock: "進入後台", pinError: "PIN 碼不正確，請重試。",
    pinVerifyError: "無法驗證 PIN 碼，請使用安全連線後重試。",
    students: "總參與人數", accuracy: "平均正確率", stars: "總獲得星星", weakest: "全班最弱單元",
    independentRate: "全班獨立答對率（免鷹架）", scaffoldUsage: "平均鷹架使用率",
    filter: "篩選學生", allClasses: "全級", search: "搜尋姓名或學號", refresh: "重新載入",
    export: "匯出班級成績 CSV", moduleTitle: "單元與細分題型弱項分析",
    module: "單元", errors: "錯誤次數", meanAccuracy: "平均正確率", subtopic: "細分題型",
    independentCorrectRate: "獨立答對率", scaffoldUsageRate: "鷹架使用率",
    studentsTitle: "學生成績與錯題列表", no: "學號", name: "姓名", cls: "班別", total: "總題數",
    accuracyShort: "正確率", lastUpdated: "最後更新", mistakes: "錯題", sort: "排序",
    sortNo: "學號", sortStars: "星星數", sortAccuracy: "正確率", sortTotal: "總題數",
    sortIndependent: "獨立答對率", sortScaffold: "鷹架使用率",
    loading: "正在讀取 Firestore 學生資料…", empty: "沒有符合條件的學生紀錄。",
    fetchError: "無法讀取學生資料。請檢查網絡及 Firestore 讀取權限。",
    practiced: "已練習", noData: "尚無子題型作答總數", topWeak: "最需重溫",
    modalClose: "關閉", studentDetails: "學生詳細紀錄", question: "題目", studentAnswer: "學生作答",
    correctAnswer: "正確答案", errorCount: "錯誤次數", noMistakes: "目前沒有錯題紀錄。",
    unknownAnswer: "舊紀錄未有保存作答", gradeName: "姓名／遊戲暱稱", totalCorrect: "答對題數",
    moduleStats: "各單元答題數及正確率", latest: "最近更新", exportDone: "CSV 已匯出",
    independent: "獨立答對率", scaffold: "鷹架使用率", tiers: "鷹架使用分布",
    tier1: "L1 次數", tier2: "L2 次數", tier3: "L3 次數",
    lowDependency: "低依賴", mediumDependency: "中依賴", highDependency: "高依賴",
    selectedClass: "匯出目前篩選的班別與搜尋結果", none: "—"
  },
  en: {
    title: "Teacher Dashboard", subtitle: "TWGHs Tsoi Wing Sing Primary School · P4 Math Overview",
    back: "← Back to Student Game", language: "繁中", pinTitle: "Teacher Access", pinDesc: "Enter the teacher PIN to view student learning data.",
    pinLabel: "Teacher PIN", pinPlaceholder: "Enter PIN", unlock: "Unlock Dashboard", pinError: "Incorrect PIN. Please try again.",
    pinVerifyError: "PIN verification failed. Please retry using a secure connection.",
    students: "Students", accuracy: "Average Accuracy", stars: "Stars Earned", weakest: "Weakest Module",
    independentRate: "Class Independent Correct Rate", scaffoldUsage: "Average Scaffold Usage",
    filter: "Filter Students", allClasses: "All Classes", search: "Search name or class number", refresh: "Refresh",
    export: "Export Class Results CSV", moduleTitle: "Module & Subtopic Areas to Review",
    module: "Module", errors: "Errors", meanAccuracy: "Average Accuracy", subtopic: "Subtopic",
    independentCorrectRate: "Independent Correct Rate", scaffoldUsageRate: "Scaffold Usage",
    studentsTitle: "Student Results & Mistakes", no: "No.", name: "Name", cls: "Class", total: "Questions",
    accuracyShort: "Accuracy", lastUpdated: "Last Updated", mistakes: "Mistakes", sort: "Sort by",
    sortNo: "Class No.", sortStars: "Stars", sortAccuracy: "Accuracy", sortTotal: "Questions",
    sortIndependent: "Independent Correct Rate", sortScaffold: "Scaffold Usage",
    loading: "Loading student data from Firestore…", empty: "No student records match these filters.",
    fetchError: "Could not read student records. Check network and Firestore read permissions.",
    practiced: "Practiced", noData: "No subtype attempt totals yet", topWeak: "Review Priority",
    modalClose: "Close", studentDetails: "Student Details", question: "Question", studentAnswer: "Student Answer",
    correctAnswer: "Correct Answer", errorCount: "Error Count", noMistakes: "No mistake records.",
    unknownAnswer: "Answer not saved in legacy record", gradeName: "Name / Nickname", totalCorrect: "Correct",
    moduleStats: "Module Attempts & Accuracy", latest: "Last Updated", exportDone: "CSV exported",
    independent: "Independent correct rate", scaffold: "Scaffold usage", tiers: "Scaffold tier distribution",
    tier1: "L1 uses", tier2: "L2 uses", tier3: "L3 uses",
    lowDependency: "Low dependency", mediumDependency: "Medium dependency", highDependency: "High dependency",
    selectedClass: "Exports the currently filtered students", none: "—"
  }
};

const t = key => TEXT[state.lang][key] || key;
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));
const number = value => Math.max(0, Number(value) || 0);
const percent = formatAccuracy;
const translation = value => bi(value, state.lang) || "—";
const formatRate = value => value === null || value === undefined || !Number.isFinite(value)
  ? "—"
  : `${Math.round(value * 100)}%`;

function dependencyBadge(rate) {
  if (rate === null || rate === undefined || !Number.isFinite(rate)) return `<span class="text-slate-400">—</span>`;
  const [label, classes] = rate <= 0.25
    ? [t("lowDependency"), "bg-emerald-500/15 text-emerald-200 border-emerald-400/40"]
    : rate <= 0.6
      ? [t("mediumDependency"), "bg-amber-500/15 text-amber-200 border-amber-400/40"]
      : [t("highDependency"), "bg-rose-500/15 text-rose-200 border-rose-400/40"];
  return `<span class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs ${classes}">${formatRate(rate)} · ${escapeHtml(label)}</span>`;
}

function visiblePlayers() {
  const needle = state.search.trim().toLocaleLowerCase();
  const players = state.players.filter(player =>
    (!state.cls || player.cls === state.cls) &&
    (!needle || `${player.name} ${player.no}`.toLocaleLowerCase().includes(needle))
  );
  const key = state.sort;
  const direction = state.order === "asc" ? 1 : -1;
  players.sort((a, b) => {
    const av = key === "no" ? Number(a.no) || a.no : key === "stars" ? a.stars :
      key === "accuracy" ? (a.totalQuestions ? a.totalCorrect / a.totalQuestions : -1) :
        key === "independent" ? a.scaffoldMetrics.independentCorrectRate ?? -1 :
          key === "scaffold" ? a.scaffoldMetrics.scaffoldUsageRate ?? -1 : a.totalQuestions;
    const bv = key === "no" ? Number(b.no) || b.no : key === "stars" ? b.stars :
      key === "accuracy" ? (b.totalQuestions ? b.totalCorrect / b.totalQuestions : -1) :
        key === "independent" ? b.scaffoldMetrics.independentCorrectRate ?? -1 :
          key === "scaffold" ? b.scaffoldMetrics.scaffoldUsageRate ?? -1 : b.totalQuestions;
    return (typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv), undefined, { numeric: true })) * direction;
  });
  return players;
}

function summary(players) {
  const totals = players.reduce((result, player) => {
    result.correct += player.totalCorrect;
    result.questions += player.totalQuestions;
    result.stars += player.stars;
    result.independentCorrect += player.scaffoldMetrics.independentCorrect;
    result.independentAttempts += player.scaffoldMetrics.independentAttempts;
    result.scaffoldUsed += player.scaffoldMetrics.scaffoldUsed;
    result.scaffoldAttempts += player.scaffoldMetrics.scaffoldAttempts;
    MODS.forEach(module => {
      result.modules[module.id].c += player.modules[module.id].c;
      result.modules[module.id].t += player.modules[module.id].t;
    });
    return result;
  }, {
    correct: 0, questions: 0, stars: 0,
    independentCorrect: 0, independentAttempts: 0, scaffoldUsed: 0, scaffoldAttempts: 0,
    modules: Object.fromEntries(MODS.map(m => [m.id, { c: 0, t: 0 }]))
  });
  const weakest = MODS.map(module => ({ module, ...totals.modules[module.id] }))
    .filter(item => item.t > 0)
    .sort((a, b) => a.c / a.t - b.c / b.t)[0];
  return {
    ...totals,
    average: totals.questions ? totals.correct / totals.questions : 0,
    independentRate: totals.independentAttempts ? totals.independentCorrect / totals.independentAttempts : null,
    scaffoldRate: totals.scaffoldAttempts ? totals.scaffoldUsed / totals.scaffoldAttempts : null,
    weakest
  };
}

function renderPin(error = false) {
  app.innerHTML = `
    <header class="card rounded-2xl p-4 sm:p-5 mb-5 border-amber-300/35 flex flex-wrap items-center justify-between gap-3">
      <div><p class="text-xs font-black text-amber-300">${escapeHtml(t("subtitle"))}</p><h1 class="text-2xl sm:text-3xl font-black text-amber-100 mt-1">${escapeHtml(t("title"))}</h1></div>
      <div class="flex gap-2"><a href="index.html" class="sky-btn px-3 py-2 rounded-xl text-sm font-bold text-sky-100">${escapeHtml(t("back"))}</a><button id="lang-toggle" class="sky-btn px-3 py-2 rounded-xl text-sm font-bold text-sky-100">${t("language")}</button></div>
    </header>
    <section class="card rounded-3xl max-w-md mx-auto p-6 sm:p-8 mt-12 border-amber-300/35">
      <div class="text-4xl mb-3" aria-hidden="true">🔐</div>
      <h2 class="text-xl font-black text-amber-100">${escapeHtml(t("pinTitle"))}</h2>
      <p class="text-sm text-slate-300 mt-2 mb-5">${escapeHtml(t("pinDesc"))}</p>
      <form id="pin-form">
        <label for="teacher-pin" class="block text-sm font-bold text-sky-100 mb-2">${escapeHtml(t("pinLabel"))}</label>
        <input id="teacher-pin" type="password" inputmode="numeric" autocomplete="current-password" maxlength="12" required class="w-full rounded-xl bg-slate-950/80 border border-slate-600 px-4 py-3 text-white outline-none focus:border-amber-300" placeholder="${escapeHtml(t("pinPlaceholder"))}" />
        ${error ? `<p class="text-sm text-rose-300 mt-2" role="alert">${escapeHtml(t(error === true ? "pinError" : error))}</p>` : ""}
        <button class="gold-btn w-full rounded-xl px-4 py-3 mt-4">${escapeHtml(t("unlock"))}</button>
      </form>
    </section>`;
  document.getElementById("lang-toggle").onclick = toggleLanguage;
  document.getElementById("pin-form").onsubmit = async event => {
    event.preventDefault();
    const pin = document.getElementById("teacher-pin").value;
    try {
      const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pin));
      const hash = [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, "0")).join("");
      if (hash !== TEACHER_PIN_SHA256) return renderPin(true);
      sessionStorage.setItem(ACCESS_KEY, "1");
      renderDashboard();
    } catch (error) {
      console.error("Teacher PIN verification failed", error);
      renderPin("pinVerifyError");
    }
  };
}

function moduleAnalysis(players) {
  const aggregated = Object.fromEntries(MODS.map(module => [module.id, {
    c: 0, total: 0, errors: 0, subtopics: new Map(),
    independentCorrect: 0, independentAttempts: 0, scaffoldUsed: 0, scaffoldAttempts: 0
  }]));
  players.forEach(player => {
    MODS.forEach(module => {
      const stats = player.modules[module.id];
      const scaffold = getScaffoldMetrics(player.scaffoldStats[module.id]);
      aggregated[module.id].c += stats.c;
      aggregated[module.id].total += stats.t;
      aggregated[module.id].independentCorrect += number(scaffold.independentCorrect);
      aggregated[module.id].independentAttempts += scaffold.independentAttempts;
      aggregated[module.id].scaffoldUsed += scaffold.scaffoldUsed;
      aggregated[module.id].scaffoldAttempts += scaffold.scaffoldAttempts;
      Object.entries(SUB_NAMES).filter(([key]) =>
        module.id === 'm14' ? key.startsWith('bar_') : key.startsWith(`${module.id}_`)
      ).forEach(([key, label]) => {
        const bucket = aggregated[module.id].subtopics.get(key) || { label, errors: 0, c: 0, total: 0 };
        bucket.errors += number(player.subErrors[key]);
        const detail = player.subStats[key];
        if (detail && typeof detail === "object") {
          bucket.c += number(detail.c);
          bucket.total += number(detail.t);
        }
        aggregated[module.id].subtopics.set(key, bucket);
      });
    });
  });
  return MODS.map(module => {
    const item = aggregated[module.id];
    item.errors = [...item.subtopics.values()].reduce((sum, subtopic) => sum + subtopic.errors, 0);
    const subtopics = [...item.subtopics.values()].filter(subtopic => subtopic.errors || subtopic.total)
      .sort((a, b) => b.errors - a.errors || (a.total ? a.c / a.total : 1) - (b.total ? b.c / b.total : 1));
    return {
      module,
      ...item,
      independentCorrectRate: item.independentAttempts
        ? item.independentCorrect / item.independentAttempts
        : null,
      scaffoldUsageRate: item.scaffoldAttempts ? item.scaffoldUsed / item.scaffoldAttempts : null,
      subtopics
    };
  });
}

function renderAnalysis(players) {
  const rows = moduleAnalysis(players);
  const weak = rows.flatMap(row => row.subtopics.map(subtopic => ({
    module: row.module, ...subtopic, rate: subtopic.total ? subtopic.c / subtopic.total : null
  }))).sort((a, b) => (a.rate ?? 1) - (b.rate ?? 1) || b.errors - a.errors).slice(0, 5);
  return `
    <section class="card rounded-2xl p-4 sm:p-5 mb-5">
      <div class="flex flex-wrap justify-between items-start gap-2 mb-4">
        <div><h2 class="text-lg sm:text-xl font-black text-amber-100">${escapeHtml(t("moduleTitle"))}</h2>
          <p class="text-xs text-slate-400 mt-1">${escapeHtml(t("topWeak"))}: ${weak.length ? weak.map(item => `${escapeHtml(translation(item.module.topic))} · ${escapeHtml(translation(item.label))}`).join("、") : t("none")}</p></div>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[820px] text-sm text-left">
          <thead class="text-xs text-sky-200 border-b border-slate-700"><tr><th class="py-2 pr-3">${escapeHtml(t("module"))}</th><th class="py-2 pr-3">${escapeHtml(t("errors"))}</th><th class="py-2 pr-3">${escapeHtml(t("meanAccuracy"))}</th><th class="py-2 pr-3">${escapeHtml(t("independentCorrectRate"))}</th><th class="py-2 pr-3">${escapeHtml(t("scaffoldUsageRate"))}</th><th class="py-2">${escapeHtml(t("subtopic"))}</th></tr></thead>
          <tbody>${rows.map(row => {
            const subRows = row.subtopics.length ? row.subtopics.map(sub => `<div class="flex flex-wrap items-center gap-x-2 text-xs py-0.5"><span>${escapeHtml(translation(sub.label))}</span><span class="text-rose-300">${sub.errors} ${escapeHtml(t("errors"))}</span><span class="text-emerald-300">${sub.total ? percent(sub.c, sub.total) : escapeHtml(t("noData"))}</span></div>`).join("") : `<span class="text-xs text-slate-500">${escapeHtml(t("none"))}</span>`;
            return `<tr class="border-b border-slate-800/80 align-top"><td class="py-3 pr-3 font-bold" style="color:${row.module.c}">${escapeHtml(row.module.code)} · ${escapeHtml(translation(row.module.topic))}</td><td class="py-3 pr-3 text-rose-200">${row.errors}</td><td class="py-3 pr-3 text-emerald-200">${row.total ? percent(row.c, row.total) : "—"}</td><td class="py-3 pr-3">${formatRate(row.independentCorrectRate)}</td><td class="py-3 pr-3">${formatRate(row.scaffoldUsageRate)}</td><td class="py-3">${subRows}</td></tr>`;
          }).join("")}</tbody>
        </table>
      </div>
    </section>`;
}

function renderRows(players) {
  if (state.loading) return `<tr><td colspan="10" class="text-center text-slate-300 py-10">${escapeHtml(t("loading"))}</td></tr>`;
  if (!players.length) return `<tr><td colspan="10" class="text-center text-slate-400 py-10">${escapeHtml(t("empty"))}</td></tr>`;
  return players.map(player => `<tr data-student="${escapeHtml(player.id)}" tabindex="0" role="button" class="border-b border-slate-800/80 hover:bg-sky-950/50 cursor-pointer">
    <td class="py-3 px-3">${escapeHtml(player.cls || "—")}</td><td class="py-3 px-3">${escapeHtml(player.no || "—")}</td>
    <td class="py-3 px-3 font-bold text-slate-100">${escapeHtml(player.name || "—")}</td>
    <td class="py-3 px-3 text-amber-200">⭐ ${player.stars}</td><td class="py-3 px-3">${player.totalCorrect}/${player.totalQuestions}</td>
    <td class="py-3 px-3 text-emerald-200">${percent(player.totalCorrect, player.totalQuestions)}</td>
    <td class="py-3 px-3">${formatRate(player.scaffoldMetrics.independentCorrectRate)}</td>
    <td class="py-3 px-3">${dependencyBadge(player.scaffoldMetrics.scaffoldUsageRate)}</td>
    <td class="py-3 px-3 text-rose-200">${player.mistakes.length}</td><td class="py-3 px-3 text-xs text-slate-400">${player.updatedAt ? escapeHtml(new Date(player.updatedAt).toLocaleString(state.lang === "zh" ? "zh-HK" : "en")) : "—"}</td>
  </tr>`).join("");
}

function renderDashboard() {
  if (sessionStorage.getItem(ACCESS_KEY) !== "1") return renderPin();
  const classes = [...new Set(state.players.map(player => player.cls).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  app.innerHTML = `
    <header class="card rounded-2xl p-4 sm:p-5 mb-5 border-amber-300/35 flex flex-wrap items-center justify-between gap-3">
      <div><p class="text-xs font-black text-amber-300">${escapeHtml(t("subtitle"))}</p><h1 class="text-2xl sm:text-3xl font-black text-amber-100 mt-1">${escapeHtml(t("title"))}</h1></div>
      <div class="flex flex-wrap gap-2"><a href="index.html" class="sky-btn px-3 py-2 rounded-xl text-sm font-bold text-sky-100">${escapeHtml(t("back"))}</a><button id="lang-toggle" class="sky-btn px-3 py-2 rounded-xl text-sm font-bold text-sky-100">${t("language")}</button><button id="refresh" class="sky-btn px-3 py-2 rounded-xl text-sm font-bold text-sky-100">${escapeHtml(t("refresh"))}</button></div>
    </header>
    ${state.error ? `<p class="card rounded-xl p-4 mb-5 text-rose-200" role="alert">${escapeHtml(t("fetchError"))} <span class="text-xs">${escapeHtml(state.error)}</span></p>` : ""}
    <div id="dashboard-body">
      <section id="dashboard-summary"></section>
      <section class="card rounded-2xl p-4 mb-5">
        <div class="flex flex-wrap items-end gap-3">
          <label class="text-xs text-sky-100 font-bold">${escapeHtml(t("filter"))}<select id="class-filter" class="block mt-1 min-w-32 rounded-xl bg-slate-950 border border-slate-600 text-white px-3 py-2">
            <option value="">${escapeHtml(t("allClasses"))}</option>${classes.map(cls => `<option value="${escapeHtml(cls)}" ${state.cls === cls ? "selected" : ""}>${escapeHtml(cls)}</option>`).join("")}
          </select></label>
          <label class="text-xs text-sky-100 font-bold flex-1 min-w-48">${escapeHtml(t("search"))}<input id="student-search" value="${escapeHtml(state.search)}" class="block mt-1 w-full rounded-xl bg-slate-950 border border-slate-600 text-white px-3 py-2" placeholder="${escapeHtml(t("search"))}" /></label>
          <label class="text-xs text-sky-100 font-bold">${escapeHtml(t("sort"))}<select id="sort-select" class="block mt-1 rounded-xl bg-slate-950 border border-slate-600 text-white px-3 py-2">
            <option value="no" ${state.sort === "no" ? "selected" : ""}>${escapeHtml(t("sortNo"))}</option><option value="stars" ${state.sort === "stars" ? "selected" : ""}>${escapeHtml(t("sortStars"))}</option><option value="accuracy" ${state.sort === "accuracy" ? "selected" : ""}>${escapeHtml(t("sortAccuracy"))}</option><option value="independent" ${state.sort === "independent" ? "selected" : ""}>${escapeHtml(t("sortIndependent"))}</option><option value="scaffold" ${state.sort === "scaffold" ? "selected" : ""}>${escapeHtml(t("sortScaffold"))}</option><option value="total" ${state.sort === "total" ? "selected" : ""}>${escapeHtml(t("sortTotal"))}</option>
          </select></label>
          <button id="sort-order" class="sky-btn rounded-xl px-3 py-2 text-sm text-white" aria-label="Toggle sort order">${state.order === "asc" ? "↑" : "↓"}</button>
          <button id="export-csv" class="gold-btn rounded-xl px-4 py-2 text-sm">${escapeHtml(t("export"))}</button>
        </div>
        <p class="text-[11px] text-slate-400 mt-2">${escapeHtml(t("selectedClass"))}</p>
      </section>
      <div id="dashboard-results"></div>
    </div>`;
  document.getElementById("lang-toggle").onclick = toggleLanguage;
  document.getElementById("refresh").onclick = loadPlayers;
  document.getElementById("class-filter").onchange = event => { state.cls = event.target.value; renderDashboardBody(); };
  document.getElementById("student-search").oninput = event => { state.search = event.target.value; renderDashboardBody(); };
  document.getElementById("sort-select").onchange = event => { state.sort = event.target.value; renderDashboardBody(); };
  document.getElementById("sort-order").onclick = () => {
    state.order = state.order === "asc" ? "desc" : "asc";
    document.getElementById("sort-order").textContent = state.order === "asc" ? "↑" : "↓";
    renderDashboardBody();
  };
  document.getElementById("export-csv").onclick = () => exportCsv(visiblePlayers());
  renderDashboardBody();
}

function renderDashboardBody() {
  const players = visiblePlayers();
  const stats = summary(players);
  document.getElementById("dashboard-summary").innerHTML = `
    <section class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-5">
      <article class="card rounded-2xl p-4"><p class="text-xs text-sky-200 font-bold">${escapeHtml(t("students"))}</p><p class="text-2xl font-black text-white mt-1">${players.length}</p></article>
      <article class="card rounded-2xl p-4"><p class="text-xs text-sky-200 font-bold">${escapeHtml(t("accuracy"))}</p><p class="text-2xl font-black text-emerald-200 mt-1">${stats.questions ? `${Math.round(stats.average * 100)}%` : "—"}</p></article>
      <article class="card rounded-2xl p-4"><p class="text-xs text-sky-200 font-bold">${escapeHtml(t("independentRate"))}</p><p class="text-2xl font-black text-emerald-200 mt-1">${formatRate(stats.independentRate)}</p></article>
      <article class="card rounded-2xl p-4"><p class="text-xs text-sky-200 font-bold">${escapeHtml(t("scaffoldUsage"))}</p><p class="text-2xl font-black text-amber-200 mt-1">${formatRate(stats.scaffoldRate)}</p></article>
      <article class="card rounded-2xl p-4"><p class="text-xs text-sky-200 font-bold">${escapeHtml(t("stars"))}</p><p class="text-2xl font-black text-amber-200 mt-1">⭐ ${stats.stars}</p></article>
      <article class="card rounded-2xl p-4"><p class="text-xs text-sky-200 font-bold">${escapeHtml(t("weakest"))}</p><p class="text-lg font-black text-rose-200 mt-1">${stats.weakest ? `${escapeHtml(stats.weakest.module.code)} · ${escapeHtml(translation(stats.weakest.module.topic))} (${percent(stats.weakest.c, stats.weakest.t)})` : "—"}</p></article>
    </section>
    `;
  document.getElementById("dashboard-results").innerHTML = `
    ${renderAnalysis(players)}
    <section class="card rounded-2xl p-4 sm:p-5">
      <h2 class="text-lg sm:text-xl font-black text-amber-100 mb-3">${escapeHtml(t("studentsTitle"))}</h2>
      <div class="overflow-x-auto"><table class="w-full min-w-[1180px] text-sm text-left">
        <thead class="text-xs text-sky-200 border-b border-slate-700"><tr><th class="py-2 px-3">${escapeHtml(t("cls"))}</th><th class="py-2 px-3">${escapeHtml(t("no"))}</th><th class="py-2 px-3">${escapeHtml(t("gradeName"))}</th><th class="py-2 px-3">${escapeHtml(t("stars"))}</th><th class="py-2 px-3">${escapeHtml(t("total"))}</th><th class="py-2 px-3">${escapeHtml(t("accuracyShort"))}</th><th class="py-2 px-3">${escapeHtml(t("independentCorrectRate"))}</th><th class="py-2 px-3">${escapeHtml(t("scaffoldUsageRate"))}</th><th class="py-2 px-3">${escapeHtml(t("mistakes"))}</th><th class="py-2 px-3">${escapeHtml(t("lastUpdated"))}</th></tr></thead>
        <tbody>${renderRows(players)}</tbody>
      </table></div>
    </section>`;
  document.getElementById("dashboard-results").querySelectorAll("[data-student]").forEach(row => {
    const open = () => showStudent(state.players.find(player => player.id === row.dataset.student));
    row.onclick = open;
    row.onkeydown = event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); open(); } };
  });
}

function showStudent(player) {
  if (!player) return;
  const moduleRows = MODS.map(module => {
    const stats = player.modules[module.id];
    const scaffold = getScaffoldMetrics(player.scaffoldStats[module.id]);
    return `<tr class="border-b border-slate-800"><td class="py-2 pr-3" style="color:${module.c}">${escapeHtml(module.code)} · ${escapeHtml(translation(module.topic))}</td><td class="py-2 pr-3">${stats.c}/${stats.t}</td><td class="py-2 pr-3">${percent(stats.c, stats.t)}</td><td class="py-2 pr-3">${formatRate(scaffold.independentCorrectRate)}</td><td class="py-2">${formatRate(scaffold.scaffoldUsageRate)}</td></tr>`;
  }).join("");
  const tierLevels = player.scaffoldMetrics.levels;
  const tierTotal = tierLevels ? Object.values(tierLevels).reduce((sum, value) => sum + value, 0) : 0;
  const tierUsage = tierTotal
    ? [1, 2, 3].map(level => `${t(`tier${level}`)}: ${tierLevels[`l${level}`]}`).join(" · ")
    : "—";
  const mistakeRows = player.mistakes.length ? player.mistakes.map(mistake => {
    const module = MODS.find(item => item.id === mistake.modId);
    const selected = mistake.userAnswer;
    const selectedText = selected && typeof selected === "object" ? translation(selected) : selected;
    const correct = mistake.numAns || (mistake.opts && mistake.opts[mistake.ansIdx] ? translation(mistake.opts[mistake.ansIdx]) : "—");
    return `<article class="surface-inset p-3">
      <div class="flex flex-wrap justify-between gap-2 text-xs mb-2"><strong style="color:${module?.c || "#fbbf24"}">${escapeHtml(module?.code || mistake.modId || "")} · ${escapeHtml(translation(module?.topic))}</strong><span class="text-rose-300">${escapeHtml(t("errorCount"))}: ${number(mistake.errorCount) || 1}</span></div>
      <p class="font-bold text-white mb-2">${escapeHtml(translation(mistake.q))}</p>
      <p class="text-sm text-rose-200">${escapeHtml(t("studentAnswer"))}: ${escapeHtml(selectedText || t("unknownAnswer"))}</p>
      <p class="text-sm text-emerald-200">${escapeHtml(t("correctAnswer"))}: ${escapeHtml(correct)}</p>
    </article>`;
  }).join("") : `<p class="text-sm text-slate-400">${escapeHtml(t("noMistakes"))}</p>`;
  modal.innerHTML = `<section class="card rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6">
    <header class="flex items-start justify-between gap-3 mb-4"><div><h2 class="text-xl font-black text-amber-100">${escapeHtml(t("studentDetails"))}</h2><p class="text-sm text-slate-300 mt-1">${escapeHtml(player.cls || "—")} · ${escapeHtml(t("no"))} ${escapeHtml(player.no || "—")} · ${escapeHtml(player.name || "—")}</p></div><button id="close-student" class="sky-btn rounded-xl px-3 py-2 text-sm">${escapeHtml(t("modalClose"))}</button></header>
    <div class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2 mb-5"><div class="surface-inset p-3"><div class="text-xs text-slate-400">${escapeHtml(t("stars"))}</div><b class="text-amber-200">⭐ ${player.stars}</b></div><div class="surface-inset p-3"><div class="text-xs text-slate-400">${escapeHtml(t("totalCorrect"))}</div><b>${player.totalCorrect}/${player.totalQuestions}</b></div><div class="surface-inset p-3"><div class="text-xs text-slate-400">${escapeHtml(t("accuracyShort"))}</div><b class="text-emerald-200">${percent(player.totalCorrect, player.totalQuestions)}</b></div><div class="surface-inset p-3"><div class="text-xs text-slate-400">${escapeHtml(t("independent"))}</div><b>${formatRate(player.scaffoldMetrics.independentCorrectRate)}</b></div><div class="surface-inset p-3"><div class="text-xs text-slate-400">${escapeHtml(t("scaffold"))}</div><b>${dependencyBadge(player.scaffoldMetrics.scaffoldUsageRate)}</b></div><div class="surface-inset p-3"><div class="text-xs text-slate-400">${escapeHtml(t("latest"))}</div><b class="text-xs">${player.updatedAt ? escapeHtml(new Date(player.updatedAt).toLocaleString()) : "—"}</b></div></div>
    <h3 class="font-black text-sky-200 mb-2">${escapeHtml(t("moduleStats"))}</h3><div class="overflow-x-auto mb-5"><table class="w-full min-w-[720px] text-sm"><thead class="text-xs text-slate-400"><tr><th class="text-left pb-2">${escapeHtml(t("module"))}</th><th class="text-left pb-2">${escapeHtml(t("total"))}</th><th class="text-left pb-2">${escapeHtml(t("accuracyShort"))}</th><th class="text-left pb-2">${escapeHtml(t("independentCorrectRate"))}</th><th class="text-left pb-2">${escapeHtml(t("scaffoldUsageRate"))}</th></tr></thead><tbody>${moduleRows}</tbody></table></div>
    <h3 class="font-black text-violet-200 mb-2">${escapeHtml(t("tiers"))}</h3><p class="text-sm text-slate-200 mb-5">${escapeHtml(tierUsage)}</p>
    <h3 class="font-black text-rose-200 mb-2">${escapeHtml(t("mistakes"))} (${player.mistakes.length})</h3><div class="space-y-2">${mistakeRows}</div>
  </section>`;
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  document.getElementById("close-student").onclick = closeModal;
  modal.onclick = event => { if (event.target === modal) closeModal(); };
  document.onkeydown = event => { if (event.key === "Escape") closeModal(); };
}

function closeModal() {
  modal.classList.add("hidden");
  modal.classList.remove("flex");
  document.onkeydown = null;
}

function csvCell(value) {
  let text = String(value ?? "");
  if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function exportCsv(players) {
  const headers = [
    t("cls"), t("no"), t("name"), t("stars"), t("totalCorrect"), t("total"), t("accuracyShort"),
    t("independentCorrectRate"), t("scaffoldUsageRate"), t("tier1"), t("tier2"), t("tier3"), t("lastUpdated")
  ];
  MODS.forEach(module => headers.push(
    `${translation(module.topic)} ${t("total")}`,
    `${translation(module.topic)} ${t("accuracyShort")}`,
    `${translation(module.topic)} ${t("scaffoldUsageRate")}`
  ));
  const rows = players.map(player => [
    player.cls, player.no, player.name, player.stars, player.totalCorrect, player.totalQuestions,
    percent(player.totalCorrect, player.totalQuestions),
    formatRate(player.scaffoldMetrics.independentCorrectRate),
    formatRate(player.scaffoldMetrics.scaffoldUsageRate),
    ...[1, 2, 3].map(level => player.scaffoldMetrics.levels?.[`l${level}`] ?? ""),
    player.updatedAt ? new Date(player.updatedAt).toISOString() : ""
  ].concat(MODS.flatMap(module => {
    const stats = player.modules[module.id];
    const scaffold = getScaffoldMetrics(player.scaffoldStats[module.id]);
    return [`${stats.c}/${stats.t}`, percent(stats.c, stats.t), formatRate(scaffold.scaffoldUsageRate)];
  })));
  const csv = `\uFEFF${[headers, ...rows].map(row => row.map(csvCell).join(",")).join("\r\n")}`;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `TWSPS_teacher_results_${state.cls || "all"}_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function loadPlayers() {
  if (state.loading) return;
  state.loading = true;
  state.error = "";
  renderDashboard();
  try {
    const snapshot = await getDocs(collection(db, "players"));
    state.players = snapshot.docs.map(doc => decodePlayer(doc.id, doc.data()));
  } catch (error) {
    console.error("Failed to load Firestore players collection", error);
    state.error = error?.message || String(error);
  } finally {
    state.loading = false;
    renderDashboard();
  }
}

function toggleLanguage() {
  state.lang = state.lang === "zh" ? "en" : "zh";
  if (sessionStorage.getItem(ACCESS_KEY) === "1") renderDashboard();
  else renderPin();
}

if (sessionStorage.getItem(ACCESS_KEY) === "1") {
  loadPlayers();
} else {
  renderPin();
}
