import { getStats, replaceState, sanitizeState, setSaveHook, state, STORE_KEY } from "../core/state.js";

import { doc, getDoc, setDoc, collection, query, orderBy, limit, getDocs } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { db } from "./firebase-db.js";

  const SESSION_KEY = "twsps_online_session_v1";
  const LOCAL_OWNER_KEY = "twsps_local_owner_v1";
  let session = null;
  let memPinHash = null;
  try {
    const rawSess = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    if (rawSess) {
      const parsedSess = JSON.parse(rawSess);
      if (parsedSess && parsedSess.id) {
        const { pinHash: _dropped, ...cleanSess } = parsedSess;
        session = cleanSess;
        sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
      }
      localStorage.removeItem(SESSION_KEY);
    }
  } catch { session = null; }
  let syncTimer = null;
  let lastStatusKey = "autoReady";
  let lastStatusExtra = "";

  const esc = s => String(s ?? "").replace(/[&<>"']/g, m => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[m]));

  function notify(message, warn = false) {
    const stack = document.getElementById("toasts");
    if (!stack) {
      (warn ? console.warn : console.info)(message);
      return;
    }
    const item = document.createElement("div");
    item.className = `pointer-events-auto px-4 py-2 rounded-xl text-sm font-bold shadow-lg ${warn ? "bg-rose-950 text-rose-100 border border-rose-400/40" : "bg-slate-900 text-amber-100 border border-amber-300/40"}`;
    item.textContent = message;
    stack.appendChild(item);
    setTimeout(() => item.remove(), 3000);
  }

  function loadCloudState(cloudObj, preserveRoute = false) {
    const keepLang = state.lang, keepMute = state.mute, keepLocalName = state.stu?.name || "";
    const nextState = sanitizeState(cloudObj);
    nextState.lang = keepLang;
    nextState.mute = keepMute;
    if (!nextState.stu.name && keepLocalName) nextState.stu.name = keepLocalName;
    replaceState(nextState);
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
    window.dispatchEvent(new CustomEvent("twsps:cloud-state-loaded", { detail: { preserveRoute } }));
  }

  function resetLocalState() {
    const keepLang = state.lang, keepMute = state.mute;
    clearTimeout(syncTimer);
    session = null;
    memPinHash = null;
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(LOCAL_OWNER_KEY);
    replaceState(null);
    state.lang = keepLang;
    state.mute = keepMute;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
    window.dispatchEvent(new CustomEvent("twsps:local-reset"));
  }

  function syncStudentMeta(cls, no) {
    if (cls) state.stu.cls = String(cls).slice(0, 24);
    if (no && !state.stu.no) state.stu.no = String(no).slice(0, 24);
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch {}
    window.dispatchEvent(new CustomEvent("twsps:student-meta-updated"));
  }

  const OL_L = {
    zh: {
      offlineMsg: "單機模式（進度僅存於本機）",
      rankBtn: "🏆 榮星龍虎榜",
      loginBtn: "🔑 班別學號登入 / 註冊",
      noUnit: "號",
      autoReady: "已開啟自動雲端存檔",
      syncing: "⏳ 同步中...",
      syncedAt: "✅ 已同步",
      offlineSave: "⚠️ 離線暫存中",
      loggedIn: "✅ 已登入",
      checkingCloud: "⏳ 檢查雲端進度...",
      loadedCloud: "✅ 已載入最新雲端進度",
      localResetKeepCloud: "🔄 本地已重置（雲端存檔已保留）",
      syncBtn: "🔄 立即同步",
      logoutBtn: "登出",
      syncToast: "☁️ 榮星冒險進度已成功同步至雲端！",
      passTitle: "🔑 榮星雲端通行證",
      passDesc: "首次輸入班別與學號將自動建立雲端存檔；請記住你的 4 位數 PIN 碼！",
      clsLbl: "班別",
      noLbl: "學號 (1-45)",
      noPh: "例：12",
      pinLbl: "4 位數 PIN 碼（自設密碼）",
      pinPh: "例：8824",
      nickLbl: "遊戲代號 / 暱稱（保護私隱，勿填全名）",
      nickPh: "例：榮星小劍士",
      cancel: "取消",
      submit: "登入 / 開始冒險",
      connecting: "連線中...",
      errInput: "⚠️ 請輸入正確學號（1–45），以及 4 位數字 PIN 碼！",
      errPin: "❌ 4 位數 PIN 碼不正確！如忘記密碼請聯絡老師重設。",
      errNet: "⚠️ 連線失敗，請檢查 Firebase 設定或網絡。",
      defaultLeader: "領袖",
      defaultWarrior: "榮星勇士",
      rkLoading: "⏳ 正在載入全校榮星龍虎榜...",
      rkTitle: "🏆 蔡榮星小學・榮星龍虎榜",
      rkClose: "✕ 關閉",
      rkClassTitle: "🏫 班際榮星大比拼",
      classSuffix: "班",
      rkTopTitle: "⭐ 全級榮星積分 Top 20",
      rkEmpty: "暫未有雲端玩家紀錄，快成為第一位登榜領袖！",
      rkErr: "⚠️ 無法讀取龍虎榜，請確認 Firestore 規則已發佈。",
      closeBtn: "關閉"
    },
    en: {
      offlineMsg: "Offline Mode (Saved on this device only)",
      rankBtn: "🏆 TWSPS Leaderboard",
      loginBtn: "🔑 Class & No. Login / Sign Up",
      noUnit: "",
      autoReady: "Auto cloud save enabled",
      syncing: "⏳ Syncing...",
      syncedAt: "✅ Synced",
      offlineSave: "⚠️ Offline (Saved locally)",
      loggedIn: "✅ Logged in",
      checkingCloud: "⏳ Checking cloud save...",
      loadedCloud: "✅ Latest cloud save loaded",
      localResetKeepCloud: "🔄 Local reset (Cloud save kept)",
      syncBtn: "🔄 Sync Now",
      logoutBtn: "Log Out",
      syncToast: "☁️ TWSPS adventure progress synced to cloud!",
      passTitle: "🔑 TWSPS Cloud Pass",
      passDesc: "First-time Class & No. entry creates a cloud save automatically. Remember your 4-digit PIN!",
      clsLbl: "Class",
      noLbl: "Class No. (1-45)",
      noPh: "e.g. 12",
      pinLbl: "4-Digit PIN (Your Password)",
      pinPh: "e.g. 8824",
      nickLbl: "Nickname (For privacy, do not use full name)",
      nickPh: "e.g. Star Knight",
      cancel: "Cancel",
      submit: "Log In / Start",
      connecting: "Connecting...",
      errInput: "⚠️ Enter a valid Class No. (1–45) and a 4-digit numeric PIN!",
      errPin: "❌ Incorrect 4-digit PIN! Contact your teacher if you forgot it.",
      errNet: "⚠️ Connection failed. Please check your network or Firebase setup.",
      defaultLeader: "Leader",
      defaultWarrior: "Star Warrior",
      rkLoading: "⏳ Loading TWSPS Leaderboard...",
      rkTitle: "🏆 TWGHs Tsoi Wing Sing · Leaderboard",
      rkClose: "✕ Close",
      rkClassTitle: "🏫 Inter-Class Star Battle",
      classSuffix: "Class",
      rkTopTitle: "⭐ Grade 4 Top 20 Star Leaders",
      rkEmpty: "No cloud records yet—be the first leader on the board!",
      rkErr: "⚠️ Unable to load leaderboard. Please verify Firestore rules.",
      closeBtn: "Close"
    }
  };

  const getOlLang = () => (state.lang === "en" ? "en" : "zh");
  const ot = k => OL_L[getOlLang()][k] || OL_L.zh[k] || k;

  async function legacyHashPin(pin) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("TWSPS_" + pin));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
  }

  async function hashPin(pin, saltId) {
    const enc = new TextEncoder();
    const keyMat = await crypto.subtle.importKey("raw", enc.encode(pin), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt: enc.encode("TWSPS_PBKDF2_" + saltId), iterations: 100000, hash: "SHA-256" },
      keyMat,
      256
    );
    return Array.from(new Uint8Array(bits)).map(b => b.toString(16).padStart(2, "0")).join("");
  }

  function safeParseSave(raw) {
    if (!raw || typeof raw !== "string") return null;
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
    } catch (e) {
      console.warn("Corrupted saveJson ignored:", e);
      return null;
    }
  }

  function isCloudNewer(cloudSt, localSt) {
    const cTs = Number(cloudSt?.updatedAt) || 0;
    const lTs = Number(localSt?.updatedAt) || 0;
    if (cTs > 0 || lTs > 0) return cTs > lTs;
    return (cloudSt?.totC || 0) > (localSt?.totC || 0) ||
      ((cloudSt?.totC || 0) === (localSt?.totC || 0) && (cloudSt?.stars || 0) > (localSt?.stars || 0));
  }

  // 1. 注入頂部 Online 狀態列同彈窗
  const navBar = document.getElementById("nav-bar");
  const bar = document.createElement("div");
  bar.className = "online-status-bar card rounded-2xl p-2.5 sm:p-3 mb-3 flex flex-wrap items-center justify-between gap-2 border-sky-400/35";
  navBar.parentNode.insertBefore(bar, navBar);

  const modal = document.createElement("div");
  modal.id = "twsps-ol-modal";
  modal.className = "fixed inset-0 z-50 hidden items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4";
  document.body.appendChild(modal);

  function renderOnlineBar(statusKey = null, extra = "") {
    if (statusKey !== null) {
      lastStatusKey = statusKey;
      lastStatusExtra = extra;
    }
    const statusLine = `${ot(lastStatusKey)}${lastStatusExtra ? ` ${esc(lastStatusExtra)}` : ""}`;
    if (!session) {
      bar.innerHTML = `
        <div class="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-300">
          <span class="w-2.5 h-2.5 rounded-full bg-slate-500"></span>
          <span>${ot("offlineMsg")}</span>
        </div>
        <div class="flex items-center gap-2 ml-auto">
          <button id="ol-rank-btn" class="sky-btn px-3 py-1.5 rounded-xl text-xs font-extrabold text-amber-200">${ot("rankBtn")}</button>
          <button id="ol-login-btn" class="gold-btn px-3.5 py-1.5 rounded-xl text-xs font-black">${ot("loginBtn")}</button>
        </div>`;
      document.getElementById("ol-login-btn").onclick = openLoginModal;
    } else {
      const noDisp = getOlLang() === "zh" ? `${esc(session.no)}${ot("noUnit")}` : `#${esc(session.no)}`;
      bar.innerHTML = `
        <div class="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold text-emerald-200">
          <span class="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
          <span>☁️ ${esc(session.cls)} (${noDisp}) <strong>${esc(session.nick)}</strong></span>
          <span class="text-[11px] text-sky-300">${statusLine}</span>
        </div>
        <div class="flex items-center gap-2 ml-auto">
          <button id="ol-sync-btn" class="sky-btn px-2.5 py-1.5 rounded-xl text-xs font-bold text-sky-200">${ot("syncBtn")}</button>
          <button id="ol-rank-btn" class="gold-btn px-3 py-1.5 rounded-xl text-xs font-black">${ot("rankBtn")}</button>
          <button id="ol-logout-btn" class="sky-btn px-2.5 py-1.5 rounded-xl text-xs font-bold text-rose-200">${ot("logoutBtn")}</button>
        </div>`;
      document.getElementById("ol-sync-btn").onclick = () => pushToCloud(true);
      document.getElementById("ol-logout-btn").onclick = () => {
        clearTimeout(syncTimer);
        session = null;
        memPinHash = null;
        sessionStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(SESSION_KEY);
        localStorage.removeItem(LOCAL_OWNER_KEY);
        resetLocalState();
        renderOnlineBar("autoReady");
      };
    }
    document.getElementById("ol-rank-btn").onclick = openLeaderboard;
  }

  // 2. 防洗版自動雲端存檔（寫入完整存檔至 players，並同步公開精簡資料至 leaderboard）
  async function pushToCloud(manual = false) {
    if (!session) return;
    const cur = { ...session };
    const pinHashSnap = memPinHash;
    try {
      renderOnlineBar("syncing");
      const st = state;
      const stats = getStats();
      const nowMs = Date.now();
      const { stu, ...safeState } = st;
      const cloudSafeState = {
        ...safeState,
        stu: { name: "", cls: cur.cls, no: cur.no }
      };
      const publicSummary = {
        cls: cur.cls,
        no: cur.no,
        nick: cur.nick,
        stars: st.stars || 0,
        power: stats.power || 0,
        totC: st.totC || 0,
        bossCount: (st.bosses || []).length,
        updatedAt: nowMs
      };
      await setDoc(doc(db, "players", cur.id), {
        ...publicSummary,
        ...(pinHashSnap ? { pinHash: pinHashSnap } : {}),
        saveJson: JSON.stringify(cloudSafeState)
      }, { merge: true });
      await setDoc(doc(db, "leaderboard", cur.id), publicSummary, { merge: true }).catch(() => {});
      if (session?.id !== cur.id) return;
      localStorage.setItem(LOCAL_OWNER_KEY, cur.id);
      const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      renderOnlineBar("syncedAt", `(${now})`);
      if (manual) notify(ot("syncToast"));
    } catch (err) {
      console.error(err);
      if (session?.id === cur.id) renderOnlineBar("offlineSave");
    }
  }
setSaveHook(() => {
    if (!session) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => pushToCloud(false), 2500);
  });

  window.addEventListener("twsps:language-changed", () => renderOnlineBar());
  window.addEventListener("twsps:local-reset", () => {
    clearTimeout(syncTimer);
    if (session) {
      session = null;
      memPinHash = null;
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(LOCAL_OWNER_KEY);
      renderOnlineBar("localResetKeepCloud");
      notify(ot("localResetKeepCloud"));
    } else {
      localStorage.removeItem(LOCAL_OWNER_KEY);
    }
  });
  let modalReqId = 0;

  // 3. 小學生免電郵登入 / 自動註冊彈窗
  function openLoginModal() {
    const reqId = ++modalReqId;
    const curStu = state.stu || {};
    const defCls = ["4A", "4B", "4C", "4D", "4E"].includes(curStu.cls) ? curStu.cls : "4A";
    const defNo = (curStu.no && /^\d+$/.test(String(curStu.no).trim())) ? String(curStu.no).trim() : "";
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    modal.innerHTML = `
      <div class="card rounded-3xl max-w-md w-full p-6 border-amber-300/50">
        <h3 class="text-xl font-black text-amber-200 mb-1">${ot("passTitle")}</h3>
        <p class="text-xs text-slate-300 mb-4">${ot("passDesc")}</p>
        <div class="grid grid-cols-2 gap-3 mb-3">
          <div>
            <label class="block text-xs font-bold text-slate-300 mb-1">${ot("clsLbl")}</label>
            <select id="lg-cls" class="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white">
              ${["4A", "4B", "4C", "4D", "4E"].map(c => `<option ${c === defCls ? "selected" : ""}>${c}</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-300 mb-1">${ot("noLbl")}</label>
            <input id="lg-no" type="number" min="1" max="45" value="${esc(defNo)}" placeholder="${ot("noPh")}" class="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"/>
          </div>
        </div>
        <div class="mb-3">
          <label class="block text-xs font-bold text-slate-300 mb-1">${ot("pinLbl")}</label>
          <input id="lg-pin" type="password" maxlength="4" inputmode="numeric" placeholder="${ot("pinPh")}" class="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white tracking-widest"/>
        </div>
        <div class="mb-4">
          <label class="block text-xs font-bold text-slate-300 mb-1">${ot("nickLbl")}</label>
          <input id="lg-nick" type="text" maxlength="12" placeholder="${ot("nickPh")}" class="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"/>
        </div>
        <div id="lg-err" class="hidden mb-3 text-xs font-bold text-rose-300"></div>
        <div class="flex justify-end gap-2">
          <button id="lg-cancel" class="sky-btn px-4 py-2 rounded-xl text-xs font-bold text-slate-200">${ot("cancel")}</button>
          <button id="lg-ok" class="gold-btn px-5 py-2 rounded-xl text-xs font-black">${ot("submit")}</button>
        </div>
      </div>`;
    document.getElementById("lg-cancel").onclick = () => { modalReqId++; modal.classList.add("hidden"); modal.classList.remove("flex"); };
    ["lg-no", "lg-pin", "lg-nick"].forEach(inputId => {
      document.getElementById(inputId)?.addEventListener("keydown", e => {
        if (e.key === "Enter") {
          e.preventDefault();
          const okBtn = document.getElementById("lg-ok");
          if (okBtn && !okBtn.disabled) okBtn.click();
        }
      });
    });
    document.getElementById("lg-ok").onclick = async () => {
      const isStale = () => reqId !== modalReqId || modal.classList.contains("hidden");
      const cls = document.getElementById("lg-cls").value;
      const noNum = parseInt(document.getElementById("lg-no").value, 10);
      const no = Number.isInteger(noNum) ? String(noNum) : "";
      const pin = document.getElementById("lg-pin").value.trim();
      const nickInput = document.getElementById("lg-nick").value.trim().slice(0, 12);
      const errEl = document.getElementById("lg-err");
      errEl.textContent = "";
      errEl.classList.add("hidden");

      if (!no || noNum < 1 || noNum > 45 || !/^\d{4}$/.test(pin)) {
        errEl.textContent = ot("errInput");
        errEl.classList.remove("hidden");
        return;
      }
      const btn = document.getElementById("lg-ok");
      btn.disabled = true; btn.textContent = ot("connecting");
      try {
        const id = `${cls}_${no}`;
        const pinHash = await hashPin(pin, id);
        if (isStale()) return;
        const ref = doc(db, "players", id);
        const snap = await getDoc(ref);
        if (isStale()) return;
        const prevOwner = localStorage.getItem(LOCAL_OWNER_KEY);
        const isDifferentStudent = Boolean(prevOwner && prevOwner !== id);

        if (snap.exists()) {
          const data = snap.data();
          const legacyHash = data.pinHash !== pinHash ? await legacyHashPin(pin) : "";
          if (isStale()) return;
          if (data.pinHash !== pinHash && data.pinHash !== legacyHash) {
            errEl.textContent = ot("errPin");
            errEl.classList.remove("hidden");
            btn.disabled = false; btn.textContent = ot("submit");
            return;
          }
          memPinHash = pinHash;
          if (isDifferentStudent) {
            resetLocalState();
          }
          const nick = nickInput || data.nick || `${cls} ${ot("defaultLeader")}`;
          session = { id, cls, no, nick };
          sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
          localStorage.setItem(LOCAL_OWNER_KEY, id);
          const cloudSt = safeParseSave(data.saveJson);
          if (cloudSt) {
            const localSt = state;
            const localEmpty = (localSt.updatedAt || 0) === 0 && (localSt.totC || 0) === 0;
            if (isDifferentStudent || localEmpty || isCloudNewer(cloudSt, localSt)) {
              loadCloudState(cloudSt);
            }
          }
          await pushToCloud(false);
        } else {
          memPinHash = pinHash;
          if (isDifferentStudent) {
            resetLocalState();
          }
          const nick = nickInput || `${cls} ${ot("defaultWarrior")}`;
          session = { id, cls, no, nick };
          sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
          localStorage.setItem(LOCAL_OWNER_KEY, id);
          await pushToCloud(false);
        }
        syncStudentMeta(cls, no);
        if (!isStale()) {
          modal.classList.add("hidden"); modal.classList.remove("flex");
        }
        renderOnlineBar("loggedIn");
      } catch (e) {
        if (isStale()) return;
        errEl.textContent = ot("errNet");
        errEl.classList.remove("hidden");
        btn.disabled = false; btn.textContent = ot("submit");
      }
    };
  }

  // 4. 🏆 榮星龍虎榜（優先讀取精簡安全的 leaderboard 集合，並自動向下相容 players）
  async function openLeaderboard() {
    const reqId = ++modalReqId;
    const isStale = () => reqId !== modalReqId || modal.classList.contains("hidden");
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    modal.innerHTML = `<div class="card rounded-3xl max-w-lg w-full p-6 text-center text-amber-200 font-black">${ot("rkLoading")}</div>`;
    try {
      const qLb = query(collection(db, "leaderboard"), orderBy("stars", "desc"), limit(250));
      const snap = await getDocs(qLb);
      if (isStale()) return;
      const list = [];
      const classTotals = { "4A": 0, "4B": 0, "4C": 0, "4D": 0, "4E": 0 };
      snap.forEach(d => {
        const v = d.data();
        list.push({ id: d.id, ...v });
        if (classTotals[v.cls] !== undefined) classTotals[v.cls] += (v.stars || 0);
      });
      list.sort((a, b) => (b.stars || 0) - (a.stars || 0));
      const maxCls = Math.max(1, ...Object.values(classTotals));
      const isZh = getOlLang() === "zh";
      const clsBars = Object.entries(classTotals).sort((a, b) => b[1] - a[1]).map(([c, pts]) => `
        <div class="mb-2">
          <div class="flex justify-between text-xs font-black mb-0.5"><span>${esc(c)} ${ot("classSuffix")}</span><span class="text-amber-300">⭐ ${pts}</span></div>
          <div class="h-2 rounded-full bg-slate-800 overflow-hidden"><div class="h-full bg-amber-400" style="width:${Math.round((pts / maxCls) * 100)}%"></div></div>
        </div>`).join("");

      const rows = list.slice(0, 20).map((p, i) => {
        const isMe = session && session.id === p.id;
        const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`;
        const noLabel = isZh ? `${esc(p.no)}${ot("noUnit")}` : `#${esc(p.no)}`;
        return `
          <div class="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold ${isMe ? "bg-amber-400/25 border border-amber-300 text-amber-100" : "bg-slate-950/70 border border-slate-800 text-slate-200"}">
            <div class="flex items-center gap-2 min-w-0">
              <span class="w-7 font-black text-amber-300 shrink-0">${medal}</span>
              <span class="px-1.5 py-0.5 rounded bg-slate-800 text-[11px] shrink-0">${esc(p.cls)} (${noLabel})</span>
              <span class="font-black truncate">${esc(p.nick || ot("defaultLeader"))}</span>
            </div>
            <div class="flex items-center gap-3 shrink-0 ml-2">
              <span class="text-violet-300">⚡${p.power || 0}</span>
              <span class="text-amber-300 font-black">⭐${p.stars || 0}</span>
            </div>
          </div>`;
      }).join("");

      modal.innerHTML = `
        <div class="card rounded-3xl max-w-lg w-full p-5 border-amber-300/50 max-h-[85vh] overflow-y-auto">
          <div class="flex justify-between items-center mb-3">
            <h3 class="text-lg font-black text-amber-200">${ot("rkTitle")}</h3>
            <button id="rk-close" class="sky-btn px-3 py-1 rounded-xl text-xs font-bold">${ot("rkClose")}</button>
          </div>
          <div class="p-3 rounded-2xl bg-slate-950/75 border border-slate-700/80 mb-4">
            <div class="text-xs font-black text-sky-300 mb-2">${ot("rkClassTitle")}</div>
            ${clsBars}
          </div>
          <div class="text-xs font-black text-amber-200 mb-2">${ot("rkTopTitle")}</div>
          <div class="space-y-1.5">${rows || `<p class="text-xs text-slate-400 text-center py-4">${ot("rkEmpty")}</p>`}</div>
        </div>`;
      document.getElementById("rk-close").onclick = () => { modal.classList.add("hidden"); modal.classList.remove("flex"); };
    } catch (err) {
      if (isStale()) return;
      modal.innerHTML = `<div class="card rounded-3xl max-w-md w-full p-6 text-center"><p class="text-sm text-rose-300 mb-4">${ot("rkErr")}</p><button id="rk-err-close" class="gold-btn px-4 py-2 rounded-xl text-xs font-black">${ot("closeBtn")}</button></div>`;
      document.getElementById("rk-err-close").onclick = () => { modal.classList.add("hidden"); modal.classList.remove("flex"); };
    }
  }

  renderOnlineBar();
  if (session) {
    const startupId = session.id;
    localStorage.setItem(LOCAL_OWNER_KEY, startupId);
    (async () => {
      try {
        renderOnlineBar("checkingCloud");
        const snap = await getDoc(doc(db, "players", startupId));
        if (session?.id !== startupId) return;
        const cloudSt = snap.exists() ? safeParseSave(snap.data().saveJson) : null;
        if (cloudSt) {
          const localSt = state;
          if (isCloudNewer(cloudSt, localSt)) {
            loadCloudState(cloudSt, true);
            renderOnlineBar("loadedCloud");
            return;
          }
        }
        await pushToCloud(false);
      } catch (err) {
        if (session?.id !== startupId) return;
        console.error(err);
        renderOnlineBar("offlineSave");
      }
    })();
  }
