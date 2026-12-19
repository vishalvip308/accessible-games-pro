/* Admin panel: Firebase Authentication (email + password) and two tabs.
   App Settings  -> the real nodes the Android app reads (Firestore)
   Website Settings -> this website's own data (Realtime Database, website/)  */

import { t, getLang, applyLanguage } from "./i18n.js?v=5.7.77-105-site1";
import { announce, setStatus, qs, formatNumber } from "./ui.js";
import { isConfigured, SITE_ROOT, siteDefaults, ADMIN_UID, ADMIN_EMAILS } from "./config.js?v=5.7.77-105-site1";

let fb = null;
let user = null;
let bound = false;

/* ---------- small helpers ---------- */

async function ensureFirebase() {
  if (fb) return fb;
  if (!isConfigured()) throw new Error("not-configured");
  fb = await import("./firebase.js");
  return fb;
}

function errorText(error) {
  const code = String((error && error.code) || error || "");
  if (code === "not-configured") return t("admin.notConfigured");
  if (code.includes("invalid-credential") || code.includes("wrong-password") ||
      code.includes("user-not-found") || code.includes("invalid-email") ||
      code.includes("missing-password")) return t("admin.errInvalid");
  if (code.includes("network") || code.includes("unavailable")) return t("admin.errNetwork");
  if (code.includes("unauthorized-domain")) return t("admin.errDomain");
  if (code.includes("permission-denied") || code.includes("unauthorized") ||
      code.includes("PERMISSION_DENIED")) return t("status.denied");
  return t("admin.errGeneric");
}

function value(id) {
  const element = qs("#" + id);
  return element ? String(element.value || "").trim() : "";
}

function setValue(id, text) {
  const element = qs("#" + id);
  if (element) element.value = text === undefined || text === null ? "" : String(text);
}

function noteKeyForLanguage(lang) {
  return lang === "hi" ? "hi" : lang === "ur" ? "ur" : "en";
}

/* ---------- dialog and sign in ---------- */

const SESSION_KEY = "agp-admin";

export function openAdminDialog() {
  bind();
  if (user && isAdminAccount(user)) {
    routeUser(user);
    return;
  }
  if (user) routeUser(user);
  const dialog = qs("#admin-dialog");
  const status = qs("#admin-login-status");
  if (!dialog) return;
  if (!isConfigured()) {
    setStatus(status, t("admin.notConfigured"), true);
    const blockedButton = qs("#admin-submit");
    if (blockedButton) blockedButton.disabled = true;
  } else {
    setStatus(status, "");
    const readyButton = qs("#admin-submit");
    if (readyButton) readyButton.disabled = false;
    watchAuth().catch(() => {});
  }
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
  const email = qs("#admin-email");
  if (email) email.focus();
}

function closeDialog() {
  const dialog = qs("#admin-dialog");
  if (!dialog) return;
  if (typeof dialog.close === "function") dialog.close();
  else dialog.removeAttribute("open");
  const opener = qs("#admin-open");
  if (opener) opener.focus();
}

async function handleLogin(event) {
  if (event) event.preventDefault();
  const status = qs("#admin-login-status");
  const button = qs("#admin-submit");
  setStatus(status, t("admin.signingIn"));
  if (button) button.disabled = true;
  try {
    const f = await ensureFirebase();
    const credential = await f.signInWithEmailAndPassword(f.auth, value("admin-email"), value("admin-password"));
    setValue("admin-password", "");
    user = credential.user;
    closeDialog();
    routeUser(credential.user);
  } catch (error) {
    setStatus(status, errorText(error), true);
  } finally {
    if (button) button.disabled = false;
  }
}

/* The signed-in account must be on the allow list in config.js. */
function isAdminAccount(nextUser) {
  if (!nextUser) return false;
  if (nextUser.uid === ADMIN_UID) return true;
  const email = String(nextUser.email || "").toLowerCase();
  return ADMIN_EMAILS.map((item) => item.toLowerCase()).includes(email);
}

/* Only one account may see the dashboard. Anything else is told plainly and
   gets nothing: no dashboard markup, no reads, no writes. */
function routeUser(nextUser) {
  const dashboard = qs("#admin-dashboard");
  const denied = qs("#admin-denied");
  const allowed = isAdminAccount(nextUser);
  const opener = qs("#admin-open");
  if (opener) opener.hidden = !allowed;
  if (denied) denied.hidden = true;
  if (allowed) {
    try { sessionStorage.setItem(SESSION_KEY, "1"); } catch (error) { /* private mode */ }
    showDashboard();
    return;
  }
  if (dashboard) dashboard.hidden = true;
  try { sessionStorage.removeItem(SESSION_KEY); } catch (error) { /* private mode */ }
  const brand = document.querySelector(".brand");
  if (brand && document.activeElement && dashboard && dashboard.contains(document.activeElement)) brand.focus();
}

async function handleLogout() {
  try {
    const f = await ensureFirebase();
    await f.signOut(f.auth);
  } catch (error) {
    /* signing out of a closed session is fine */
  }
  user = null;
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch (error) { /* private mode */ }
  const dashboard = qs("#admin-dashboard");
  if (dashboard) dashboard.hidden = true;
  const denied = qs("#admin-denied");
  if (denied) denied.hidden = true;
  const opener = qs("#admin-open");
  const brand = document.querySelector(".brand");
  if (opener && !opener.hidden) opener.focus();
  else if (brand) brand.focus();
  announce(t("admin.logout"));
}

/* ---------- dashboard ---------- */

function showDashboard() {
  if (!isAdminAccount(user)) {
    routeUser(user || null);
    return;
  }
  const dashboard = qs("#admin-dashboard");
  if (!dashboard) {
    /* Signed in from the privacy or terms page: finish on the home page. */
    window.location.href = "index.html#admin-dashboard";
    return;
  }
  dashboard.hidden = false;
  const who = qs("#admin-who");
  if (who) who.textContent = t("admin.signedInAs", { email: (user && user.email) || "" });
  const heading = qs("#admin-title");
  if (heading) heading.focus();
  loadAppSettings();
  loadGameSwitches();
  searchUsers();
  loadInAppNotices();
  loadSiteSettings();
  loadSiteAnnouncements();
  loadVisitorCount();
}

function selectTab(tabId) {
  const tabs = Array.from(document.querySelectorAll("[role='tab']"));
  tabs.forEach((tab) => {
    const selected = tab.id === tabId;
    tab.setAttribute("aria-selected", selected ? "true" : "false");
    tab.tabIndex = selected ? 0 : -1;
    const panel = document.getElementById(tab.getAttribute("aria-controls"));
    if (panel) panel.hidden = !selected;
  });
}

function bindTabs() {
  const tablist = qs("#admin-tabs");
  if (!tablist) return;
  tablist.addEventListener("click", (event) => {
    const tab = event.target.closest("[role='tab']");
    if (tab) selectTab(tab.id);
  });
  tablist.addEventListener("keydown", (event) => {
    const tabs = Array.from(tablist.querySelectorAll("[role='tab']"));
    const index = tabs.indexOf(document.activeElement);
    if (index === -1) return;
    const rtl = document.documentElement.getAttribute("dir") === "rtl";
    let next = null;
    if (event.key === "ArrowRight") next = tabs[index + (rtl ? -1 : 1)] || tabs[rtl ? tabs.length - 1 : 0];
    else if (event.key === "ArrowLeft") next = tabs[index + (rtl ? 1 : -1)] || tabs[rtl ? 0 : tabs.length - 1];
    else if (event.key === "Home") next = tabs[0];
    else if (event.key === "End") next = tabs[tabs.length - 1];
    if (next) {
      event.preventDefault();
      next.focus();
      selectTab(next.id);
    }
  });
}

/* The maintenance switch carries the name only; the on/off word lives in a
   live region that is rewritten whenever the switch changes, whenever the
   saved value comes back from the database, and when the language changes.
   A screen reader then hears "Maintenance mode, on" or "Maintenance mode,
   off" instead of one fixed phrase that never moves. */
function maintStateText(on) {
  return t("admin.maint.state", {
    name: t("admin.maint.name"),
    state: t(on ? "admin.state.on" : "admin.state.off")
  });
}

function renderMaintState() {
  const toggle = qs("#maint-toggle");
  const line = qs("#maint-state");
  if (!line) return;
  line.textContent = maintStateText(Boolean(toggle && toggle.checked));
}

function setMaintLine(text) {
  const line = qs("#maint-state");
  if (line) line.textContent = text;
}

/* ---------- App Settings: maintenance and minimum version ---------- */

async function loadAppSettings() {
  const status = qs("#app-status");
  setStatus(status, t("admin.loading"));
  try {
    const f = await ensureFirebase();
    const snap = await f.getDoc(f.doc(f.db, "config", "app"));
    const data = snap.exists() ? snap.data() : {};
    const toggle = qs("#maint-toggle");
    if (toggle) toggle.checked = Boolean(data.maintenance);
    renderMaintState();
    setValue("maint-msg", typeof data.maintenanceMsg === "string" ? data.maintenanceMsg : "");
    setValue("min-version", data.minVersion === undefined ? "" : data.minVersion);
    setStatus(status, "");
  } catch (error) {
    setStatus(status, errorText(error), true);
  }
}

async function saveMaintenance() {
  const status = qs("#app-status");
  const toggle = qs("#maint-toggle");
  const button = qs("#maint-save");
  const wanted = Boolean(toggle && toggle.checked);
  setStatus(status, "");
  if (button) button.disabled = true;
  try {
    const f = await ensureFirebase();
    await f.setDoc(f.doc(f.db, "config", "app"), {
      maintenance: wanted,
      maintenanceMsg: value("maint-msg")
    }, { merge: true });
    /* Read it back: the panel and the announcement must report what the
       database really holds, not what we meant to write. */
    let stored = null;
    let storedMessage = null;
    try {
      const check = await f.getDoc(f.doc(f.db, "config", "app"));
      if (check.exists()) {
        const data = check.data();
        stored = Boolean(data.maintenance);
        storedMessage = typeof data.maintenanceMsg === "string" ? data.maintenanceMsg : null;
      }
    } catch (error) {
      stored = null;
    }
    if (stored === null) {
      setMaintLine(t("admin.maint.readbackFailed"));
      return;
    }
    if (toggle) toggle.checked = stored;
    if (storedMessage !== null) setValue("maint-msg", storedMessage);
    setMaintLine(stored === wanted
      ? t("admin.maint.saved", { state: maintStateText(stored) })
      : t("admin.maint.notSaved", { state: maintStateText(stored) }));
  } catch (error) {
    const message = errorText(error);
    setMaintLine(message);
    setStatus(status, message, true);
  } finally {
    if (button) button.disabled = false;
  }
}

async function saveMinVersion() {
  const status = qs("#app-status");
  const raw = value("min-version");
  const number = Number(raw);
  if (raw === "" || Number.isNaN(number)) {
    setStatus(status, t("status.failed"), true);
    return;
  }
  try {
    const f = await ensureFirebase();
    await f.setDoc(f.doc(f.db, "config", "app"), { minVersion: number }, { merge: true });
    setStatus(status, t("status.saved"));
    announce(t("status.saved"));
  } catch (error) {
    setStatus(status, errorText(error), true);
  }
}

/* ---------- App Settings: game switches (config/games) ---------- */

async function loadGameSwitches() {
  const status = qs("#games-status");
  const list = qs("#games-list");
  if (!list) return;
  list.textContent = "";
  try {
    const f = await ensureFirebase();
    const snap = await f.getDoc(f.doc(f.db, "config", "games"));
    const data = snap.exists() ? snap.data() : {};
    const keys = Object.keys(data).filter((key) => typeof data[key] === "boolean");
    if (!keys.length) {
      const empty = document.createElement("li");
      empty.className = "notice-empty";
      empty.textContent = t("admin.games.empty");
      list.append(empty);
      setStatus(status, "");
      return;
    }
    keys.sort().forEach((key) => {
      const item = document.createElement("li");
      item.className = "user-row";
      const label = document.createElement("label");
      label.className = "check";
      label.setAttribute("for", "game-" + key);
      const box = document.createElement("input");
      box.type = "checkbox";
      box.id = "game-" + key;
      box.checked = Boolean(data[key]);
      const text = document.createElement("span");
      text.textContent = key;
      box.addEventListener("change", () => saveGameSwitch(key, box));
      label.append(box, text);
      item.append(label);
      list.append(item);
    });
    setStatus(status, "");
  } catch (error) {
    setStatus(status, errorText(error), true);
  }
}

async function saveGameSwitch(key, box) {
  const status = qs("#games-status");
  const wanted = box.checked;
  box.disabled = true;
  try {
    const f = await ensureFirebase();
    await f.setDoc(f.doc(f.db, "config", "games"), { [key]: wanted }, { merge: true });
    /* Same rule as the maintenance switch: report what the database holds. */
    let stored = null;
    try {
      const check = await f.getDoc(f.doc(f.db, "config", "games"));
      if (check.exists()) stored = Boolean(check.data()[key]);
    } catch (error) {
      stored = null;
    }
    if (stored === null) {
      setStatus(status, t("admin.games.readbackFailed", { name: key }), true);
      return;
    }
    box.checked = stored;
    const state = t(stored ? "admin.state.on" : "admin.state.off");
    setStatus(status, stored === wanted
      ? t("admin.games.saved", { name: key, state })
      : t("admin.games.notSaved", { name: key, state }), stored !== wanted);
  } catch (error) {
    box.checked = !wanted;
    setStatus(status, errorText(error), true);
  } finally {
    box.disabled = false;
  }
}

/* ---------- App Settings: users ---------- */

function isBlockedNow(ban) {
  if (!ban) return false;
  const until = Number(ban.until) || 0;
  return until === 0 || until > Date.now();
}

function userRow(entry, ban) {
  const item = document.createElement("li");
  item.className = "user-row";

  const name = document.createElement("strong");
  name.textContent = entry.name || entry.displayName || entry.playerName || entry.id;

  const uid = document.createElement("span");
  uid.className = "user-uid";
  uid.textContent = t("admin.users.uid", { uid: entry.id });

  const games = document.createElement("span");
  games.className = "user-games";
  games.textContent = t("admin.users.games", { n: formatNumber(Number(entry.gamesPlayed) || 0, getLang()) });

  const blocked = isBlockedNow(ban);
  const stateText = document.createElement("span");
  stateText.className = "user-state";
  stateText.textContent = blocked ? t("admin.users.blocked") : t("admin.users.active");

  const button = document.createElement("button");
  button.type = "button";
  button.className = blocked ? "btn btn-secondary btn-small" : "btn btn-danger btn-small";
  button.textContent = blocked ? t("admin.users.unblock") : t("admin.users.block");
  button.addEventListener("click", () => {
    if (blocked) unblockUser(entry.id, button);
    else blockUser(entry.id, button);
  });

  const text = document.createElement("div");
  text.className = "user-text";
  text.append(name, uid, games, stateText);
  item.append(text, button);
  return item;
}

async function searchUsers() {
  const status = qs("#user-status");
  const list = qs("#user-list");
  if (!list) return;
  const term = value("user-search").toLowerCase();
  setStatus(status, t("admin.loading"));
  list.textContent = "";
  try {
    const f = await ensureFirebase();
    let rows = [];
    if (/^[A-Za-z0-9_-]{15,}$/.test(term)) {
      const snap = await f.getDoc(f.doc(f.db, "profiles", term));
      if (snap.exists()) rows.push({ id: snap.id, ...snap.data() });
    } else {
      const snap = await f.getDocs(f.query(f.collection(f.db, "profiles"), f.limit(50)));
      rows = snap.docs.map((item) => ({ id: item.id, ...item.data() }));
      if (term) {
        rows = rows.filter((row) => {
          const haystack = [row.id, row.name, row.displayName, row.playerName]
            .filter(Boolean).join(" ").toLowerCase();
          return haystack.includes(term);
        });
      }
    }
    const bans = await loadBans();
    if (!rows.length) {
      const empty = document.createElement("li");
      empty.className = "notice-empty";
      empty.textContent = t("admin.users.empty");
      list.append(empty);
    } else {
      rows.forEach((row) => list.append(userRow(row, bans.get(row.id))));
    }
    setStatus(status, "");
  } catch (error) {
    setStatus(status, errorText(error), true);
  }
}

/* The app enforces a block by reading Firestore `banned/{uid}`: field `until`
   is a Long compared with the current time, and until = 0 means no end. */
async function loadBans() {
  const map = new Map();
  try {
    const f = await ensureFirebase();
    const snap = await f.getDocs(f.collection(f.db, "banned"));
    snap.docs.forEach((item) => map.set(item.id, item.data() || {}));
  } catch (error) {
    /* Reading banned/ is not allowed for this account: show everyone as active
       rather than guessing from another field. */
  }
  return map;
}

async function blockUser(uid, button) {
  const status = qs("#user-status");
  const hours = Number(value("block-hours"));
  const until = hours > 0 ? Date.now() + hours * 3600000 : 0;
  button.disabled = true;
  try {
    const f = await ensureFirebase();
    await f.setDoc(f.doc(f.db, "banned", uid), {
      until,
      by: (user && user.email) || "",
      ts: Date.now()
    });
    await searchUsers();
    setStatus(status, t("status.blocked"));
    announce(t("status.blocked"));
  } catch (error) {
    setStatus(status, errorText(error), true);
    button.disabled = false;
  }
}

async function unblockUser(uid, button) {
  const status = qs("#user-status");
  button.disabled = true;
  try {
    const f = await ensureFirebase();
    await f.deleteDoc(f.doc(f.db, "banned", uid));
    await searchUsers();
    setStatus(status, t("status.unblocked"));
    announce(t("status.unblocked"));
  } catch (error) {
    setStatus(status, errorText(error), true);
    button.disabled = false;
  }
}

/* ---------- App Settings: in-app notices (announcements) ---------- */

async function loadInAppNotices() {
  const status = qs("#notice-status");
  const list = qs("#notice-list-admin");
  if (!list) return;
  setStatus(status, t("admin.loading"));
  list.textContent = "";
  try {
    const f = await ensureFirebase();
    const snap = await f.getDocs(f.query(f.collection(f.db, "announcements"), f.limit(20)));
    const rows = snap.docs.map((item) => ({ id: item.id, ...item.data() }))
      .sort((a, b) => (Number(b.ts) || 0) - (Number(a.ts) || 0));
    if (!rows.length) {
      const empty = document.createElement("li");
      empty.className = "notice-empty";
      empty.textContent = t("admin.notices.empty");
      list.append(empty);
    } else {
      rows.forEach((row) => {
        const item = document.createElement("li");
        item.className = "notice";
        const title = document.createElement("h4");
        const lang = getLang();
        title.textContent = row["title" + (lang === "hi" ? "" : lang === "ur" ? "3" : "2")] || row.title || "";
        const body = document.createElement("p");
        body.textContent = row["text" + (lang === "hi" ? "" : lang === "ur" ? "3" : "2")] || row.text || "";
        const button = document.createElement("button");
        button.type = "button";
        button.className = "btn btn-secondary btn-small";
        button.textContent = t("admin.notices.delete");
        button.addEventListener("click", () => deleteInAppNotice(row.id));
        item.append(title, body, button);
        list.append(item);
      });
    }
    setStatus(status, "");
  } catch (error) {
    setStatus(status, errorText(error), true);
  }
}

async function publishInAppNotice() {
  const status = qs("#notice-status");
  const title = value("notice-title-1") || value("notice-title-2") || value("notice-title-3");
  const text = value("notice-text-1") || value("notice-text-2") || value("notice-text-3");
  if (!title || !text) {
    setStatus(status, t("status.failed"), true);
    return;
  }
  try {
    const f = await ensureFirebase();
    await f.addDoc(f.collection(f.db, "announcements"), {
      title: value("notice-title-1"),
      title2: value("notice-title-2"),
      title3: value("notice-title-3"),
      text: value("notice-text-1"),
      text2: value("notice-text-2"),
      text3: value("notice-text-3"),
      /* Notices no longer speak in the app (5.7.42 posts them to the
         notification tray instead), so the field is written as false. Older
         builds that still read it stay silent too. */
      speak: false,
      ts: Date.now(),
      by: (user && user.email) || ""
    });
    ["notice-title-1", "notice-title-2", "notice-title-3",
     "notice-text-1", "notice-text-2", "notice-text-3"].forEach((id) => setValue(id, ""));
    await loadInAppNotices();
    setStatus(status, t("status.published"));
    announce(t("status.published"));
  } catch (error) {
    setStatus(status, errorText(error), true);
  }
}

async function deleteInAppNotice(id) {
  const status = qs("#notice-status");
  try {
    const f = await ensureFirebase();
    await f.deleteDoc(f.doc(f.db, "announcements", id));
    await loadInAppNotices();
    setStatus(status, t("status.deleted"));
  } catch (error) {
    setStatus(status, errorText(error), true);
  }
}

/* ---------- Website Settings: APK, contact ---------- */

async function loadSiteSettings() {
  const status = qs("#site-status");
  try {
    const f = await ensureFirebase();
    const snap = await f.get(f.ref(f.rtdb, SITE_ROOT + "/config"));
    const data = snap.exists() ? snap.val() : {};
    setValue("site-apk-url", data.apkUrl || siteDefaults.apkUrl);
    setValue("site-version", data.version || siteDefaults.version);
    const notes = data.notes || {};
    setValue("site-notes-hi", notes.hi || "");
    setValue("site-notes-en", notes.en || "");
    setValue("site-notes-ur", notes.ur || "");
    setValue("site-contact", data.contactEmail || siteDefaults.contactEmail);
    const siteMaintenance = qs("#site-maintenance");
    if (siteMaintenance) siteMaintenance.checked = Boolean(data.siteMaintenance);
    setStatus(status, "");
  } catch (error) {
    setStatus(status, errorText(error), true);
  }
}

async function saveSiteSettings() {
  const status = qs("#site-status");
  const payload = {
    apkUrl: value("site-apk-url"),
    version: value("site-version"),
    notes: {
      hi: value("site-notes-hi"),
      en: value("site-notes-en"),
      ur: value("site-notes-ur")
    },
    contactEmail: value("site-contact"),
    siteMaintenance: Boolean(qs("#site-maintenance")?.checked),
    updatedAt: Date.now()
  };
  try {
    const f = await ensureFirebase();
    await f.update(f.ref(f.rtdb, SITE_ROOT + "/config"), payload);
    setStatus(status, t("status.saved"));
    announce(t("status.saved"));
    document.dispatchEvent(new CustomEvent("agp:sitesettings", { detail: payload }));
  } catch (error) {
    setStatus(status, errorText(error), true);
  }
}

/* ---------- Website Settings: announcements ---------- */

async function loadSiteAnnouncements() {
  const status = qs("#ann-status");
  const list = qs("#ann-list");
  if (!list) return;
  list.textContent = "";
  try {
    const f = await ensureFirebase();
    const snap = await f.get(f.ref(f.rtdb, SITE_ROOT + "/announcements"));
    const raw = snap.exists() ? snap.val() : {};
    const rows = Object.entries(raw)
      .map(([id, item]) => ({ id, ...item }))
      .sort((a, b) => (Number(b.ts) || 0) - (Number(a.ts) || 0));
    if (!rows.length) {
      const empty = document.createElement("li");
      empty.className = "notice-empty";
      empty.textContent = t("admin.ann.empty");
      list.append(empty);
    } else {
      const lang = noteKeyForLanguage(getLang());
      rows.forEach((row) => {
        const item = document.createElement("li");
        item.className = "notice";
        const title = document.createElement("h4");
        title.textContent = row["title_" + lang] || row.title_en || "";
        const body = document.createElement("p");
        body.textContent = row["text_" + lang] || row.text_en || "";
        const button = document.createElement("button");
        button.type = "button";
        button.className = "btn btn-secondary btn-small";
        button.textContent = t("admin.ann.delete");
        button.addEventListener("click", () => deleteSiteAnnouncement(row.id));
        item.append(title, body, button);
        list.append(item);
      });
    }
    setStatus(status, "");
  } catch (error) {
    setStatus(status, errorText(error), true);
  }
}

async function publishSiteAnnouncement() {
  const status = qs("#ann-status");
  const title = value("ann-title-1") || value("ann-title-2") || value("ann-title-3");
  const text = value("ann-text-1") || value("ann-text-2") || value("ann-text-3");
  if (!title || !text) {
    setStatus(status, t("status.failed"), true);
    return;
  }
  try {
    const f = await ensureFirebase();
    await f.push(f.ref(f.rtdb, SITE_ROOT + "/announcements"), {
      title_hi: value("ann-title-1"),
      title_en: value("ann-title-2"),
      title_ur: value("ann-title-3"),
      text_hi: value("ann-text-1"),
      text_en: value("ann-text-2"),
      text_ur: value("ann-text-3"),
      ts: Date.now()
    });
    ["ann-title-1", "ann-title-2", "ann-title-3",
     "ann-text-1", "ann-text-2", "ann-text-3"].forEach((id) => setValue(id, ""));
    await loadSiteAnnouncements();
    setStatus(status, t("status.published"));
    announce(t("status.published"));
  } catch (error) {
    setStatus(status, errorText(error), true);
  }
}

async function deleteSiteAnnouncement(id) {
  const status = qs("#ann-status");
  try {
    const f = await ensureFirebase();
    await f.remove(f.child(f.ref(f.rtdb, SITE_ROOT + "/announcements"), id));
    await loadSiteAnnouncements();
    setStatus(status, t("status.deleted"));
  } catch (error) {
    setStatus(status, errorText(error), true);
  }
}

/* ---------- Website Settings: visitor counter ---------- */

async function loadVisitorCount() {
  const status = qs("#vis-status");
  const current = qs("#vis-current");
  try {
    const f = await ensureFirebase();
    const snap = await f.get(f.ref(f.rtdb, SITE_ROOT + "/visitors/total"));
    const number = typeof snap.val() === "number" ? snap.val() : 0;
    if (current) current.textContent = t("admin.vis.current", { n: formatNumber(number, getLang()) });
    setStatus(status, "");
  } catch (error) {
    setStatus(status, errorText(error), true);
  }
}

async function saveVisitorCount() {
  const status = qs("#vis-status");
  const raw = value("vis-value");
  const number = Number(raw);
  if (raw === "" || Number.isNaN(number) || number < 0) {
    setStatus(status, t("status.failed"), true);
    return;
  }
  try {
    const f = await ensureFirebase();
    await f.set(f.ref(f.rtdb, SITE_ROOT + "/visitors/total"), Math.floor(number));
    document.dispatchEvent(new CustomEvent("agp:visitors", { detail: Math.floor(number) }));
    await loadVisitorCount();
    setStatus(status, t("status.saved"));
  } catch (error) {
    setStatus(status, errorText(error), true);
  }
}

/* ---------- wiring ---------- */

function bind() {
  if (bound) return;
  bound = true;

  const form = qs("#admin-form");
  if (form) form.addEventListener("submit", handleLogin);

  const deniedLogout = qs("#admin-denied-logout");
  if (deniedLogout) deniedLogout.addEventListener("click", handleLogout);

  const cancel = qs("#admin-cancel");
  if (cancel) cancel.addEventListener("click", closeDialog);

  const dialog = qs("#admin-dialog");
  if (dialog) {
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeDialog();
    });
    /* Keep Tab inside the dialog while it is open, and never leave the user
       without a way out: Escape and the Close button both always work. */
    dialog.addEventListener("keydown", (event) => {
      if (event.key !== "Tab") return;
      const focusable = Array.from(dialog.querySelectorAll("input, button, select, textarea, a[href]"))
        .filter((element) => !element.disabled && element.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  const logout = qs("#admin-logout");
  if (logout) logout.addEventListener("click", handleLogout);

  bindTabs();

  const pairs = [
    ["#maint-save", saveMaintenance],
    ["#minver-save", saveMinVersion],
    ["#user-search-btn", searchUsers],
    ["#notice-publish", publishInAppNotice],
    ["#site-save", saveSiteSettings],
    ["#ann-publish", publishSiteAnnouncement],
    ["#vis-save", saveVisitorCount]
  ];
  pairs.forEach(([selector, handler]) => {
    const element = qs(selector);
    if (element) element.addEventListener("click", handler);
  });

  const maint = qs("#maint-toggle");
  if (maint) maint.addEventListener("change", renderMaintState);

  document.addEventListener("agp:langchange", renderMaintState);

  const search = qs("#user-search");
  if (search) {
    search.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        searchUsers();
      }
    });
  }
}

let watching = false;

/* Listen once for the signed-in account, so an open session comes back on
   reload and a sign-out anywhere closes the panel. */
async function watchAuth() {
  if (watching) return;
  watching = true;
  const f = await ensureFirebase();
  f.onAuthStateChanged(f.auth, (nextUser) => {
    user = nextUser;
    const opener = qs("#admin-open");
    const isOwner = isAdminAccount(nextUser);
    if (opener) opener.hidden = !isOwner;
    document.dispatchEvent(new CustomEvent("agp:adminstatus", { detail: { isOwner } }));
    const recoveryPage = document.body.dataset.adminRecovery === "true";
    let flagged = false;
    try { flagged = sessionStorage.getItem(SESSION_KEY) === "1"; } catch (error) { flagged = false; }
    if (recoveryPage || flagged) routeUser(nextUser);
    else {
      const dashboard = qs("#admin-dashboard");
      const denied = qs("#admin-denied");
      if (dashboard) dashboard.hidden = true;
      if (denied) denied.hidden = true;
      if (!isAdminAccount(nextUser)) {
        try { sessionStorage.removeItem(SESSION_KEY); } catch (error) { /* private mode */ }
      }
    }
  });
}

/* Check Firebase identity on every public page; only the owner gets the
   header control. The direct recovery page keeps the same password form. */
export async function startAdminVisibility() {
  bind();
  try { await watchAuth(); } catch (error) { /* Firebase not configured */ }
}

export async function restoreAdmin() {
  return startAdminVisibility();
}
