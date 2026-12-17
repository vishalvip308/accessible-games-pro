/* Public website behaviour: welcome bar, clock, visitor counter, notices,
   download link, contact link and the language selector. */

import { applyLanguage, detectLang, getLang, t, LANG_NAMES } from "./i18n.js?v=5.7.71";
import { announce, formatDate, formatNumber, localeFor, qs } from "./ui.js";
import { isConfigured, siteDefaults, SITE_ROOT, firebaseConfig } from "./config.js?v=5.7.71-99";

const state = {
  settings: { ...siteDefaults },
  notices: [],
  visitor: null,
  visitorFailed: false
};

/* ---------- welcome bar ---------- */

function greetingKey(hour) {
  if (hour >= 5 && hour < 12) return "greet.morning";
  if (hour >= 12 && hour < 17) return "greet.afternoon";
  if (hour >= 17 && hour < 21) return "greet.evening";
  return "greet.night";
}

const BRAND = "Accessible Games Pro";

/* The brand name stays on one line and keeps its own direction inside a
   right-to-left greeting. */
function renderGreeting(key) {
  const element = qs("#greeting");
  if (!element) return;
  const parts = t(key).split(BRAND);
  element.textContent = "";
  parts.forEach((part, index) => {
    if (index > 0) {
      const brand = document.createElement("bdi");
      brand.className = "brand-inline";
      brand.textContent = BRAND;
      element.append(brand);
    }
    if (part) element.append(document.createTextNode(part));
  });
}

let lastGreetingKey = "";
let lastMinute = -1;
let lastHour = -1;

function renderClock() {
  const now = new Date();
  const lang = getLang();

  const greeting = qs("#greeting");
  const key = greetingKey(now.getHours());
  if (greeting && key !== lastGreetingKey) {
    renderGreeting(key);
    lastGreetingKey = key;
  }

  const dateEl = qs("#clock-date");
  if (dateEl) dateEl.textContent = formatDate(now, lang);

  const hourMinute = now.getHours() * 60 + now.getMinutes();
  if (hourMinute !== lastMinute || now.getHours() !== lastHour) {
    const parts = new Intl.DateTimeFormat(localeFor(lang), {
      hour: "numeric", minute: "2-digit", hour12: true
    }).formatToParts(now);
    const get = (type) => (parts.find((part) => part.type === type) || {}).value || "";
    const hm = qs("#clock-hm");
    const period = qs("#clock-period");
    if (hm) hm.textContent = get("hour") + ":" + get("minute");
    if (period) period.textContent = get("dayPeriod");
    lastMinute = hourMinute;
    lastHour = now.getHours();
  }

  const seconds = qs("#clock-seconds");
  if (seconds) seconds.textContent = ":" + String(now.getSeconds()).padStart(2, "0");
}

/* ---------- dynamic content ---------- */

/* While the count is still being fetched the card keeps its label and a dash,
   so the "not connected" line only appears when the count really failed. */
function renderVisitor() {
  const label = qs("#visitor-label");
  const value = qs("#visitor-value");
  if (!label || !value) return;
  if (state.visitor === null) {
    if (state.visitorFailed) {
      label.textContent = t("visitors.none");
      value.textContent = "";
    } else {
      label.textContent = t("visitors.label");
      value.textContent = "\u2014";
    }
  } else {
    label.textContent = t("visitors.label");
    value.textContent = formatNumber(state.visitor, getLang());
  }
}

function noticeText(notice, field) {
  const lang = getLang();
  const order = [lang, "en", "hi", "ur"];
  for (const code of order) {
    const text = notice[field + "_" + code];
    if (text) return text;
  }
  return "";
}

function renderNotices() {
  const list = qs("#notice-list");
  if (!list) return;
  list.textContent = "";
  if (!state.notices.length) {
    const item = document.createElement("li");
    item.className = "notice-empty";
    item.textContent = t("notices.empty");
    list.append(item);
    return;
  }
  for (const notice of state.notices) {
    const item = document.createElement("li");
    item.className = "notice";
    const title = document.createElement("h3");
    title.textContent = noticeText(notice, "title") || "Accessible Games Pro";
    const body = document.createElement("p");
    body.textContent = noticeText(notice, "text");
    item.append(title, body);
    list.append(item);
  }
}

/* Numbers only, so "5.7.43" and "5.7.43-beta" compare sensibly. */
function versionParts(text) {
  return String(text || "").split(/[^0-9]+/).filter(Boolean).map(Number);
}

/* True when the saved setting names an older build than the one this page
   ships with. A saved setting that has fallen behind must not make the page
   advertise an old version after a new APK is published. */
function isOlderVersion(candidate, reference) {
  const a = versionParts(candidate);
  const b = versionParts(reference);
  if (!a.length || !b.length) return false;
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const left = a[i] || 0;
    const right = b[i] || 0;
    if (left !== right) return left < right;
  }
  return false;
}

function renderDownload() {
  const saved = state.settings.version || "";
  const behind = saved ? isOlderVersion(saved, siteDefaults.version) : false;
  /* True when the saved settings describe an older build than the one this
     page ships with: everything release-related then comes from the page
     itself, so a stale saved copy can never be shown against a newer build. */
  const url = (!behind && state.settings.apkUrl) || siteDefaults.apkUrl;
  const version = (!behind && saved) || siteDefaults.version;
  for (const id of ["download-btn", "download-btn-2"]) {
    const link = qs("#" + id);
    if (link) link.href = url;
  }
  const versionText = qs("#version-text");
  if (versionText) versionText.textContent = t("hero.version", { version });
  /* Release date and file size: published into the site settings with every
     build, so the page shows the same numbers the panel holds. When the
     settings do not carry them yet, the values written into the page stay. */
  const dateEl = qs("#release-date");
  if (dateEl && !behind && state.settings.releaseDate) {
    const parsed = new Date(String(state.settings.releaseDate) + "T00:00:00");
    if (!Number.isNaN(parsed.getTime())) {
      dateEl.textContent = new Intl.DateTimeFormat(localeFor(getLang()), {
        day: "numeric", month: "long", year: "numeric"
      }).format(parsed);
    }
  }
  const sizeEl = qs("#release-size");
  const sizeBytes = Number(state.settings.sizeBytes);
  if (sizeEl && !behind && sizeBytes > 0) {
    sizeEl.textContent = new Intl.NumberFormat(localeFor(getLang()), {
      minimumFractionDigits: 1, maximumFractionDigits: 1
    }).format(sizeBytes / 1000000) + " MB";
  }
  const notesTitle = qs("#notes-title");
  if (notesTitle) notesTitle.textContent = t("dl.notes", { version });
  const notesBody = qs("#notes-text");
  const releaseList = qs("#release-list");
  if (notesBody) {
    const notes = (behind ? siteDefaults.notes : state.settings.notes) || {};
    const text = notes[getLang()] || notes.en || notes.hi || notes.ur || "";
    const lines = String(text || "").split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length && releaseList) {
      /* The published release notes replace the list built into the page,
         one line per bullet, so the notice keeps its shape. */
      releaseList.textContent = "";
      for (const line of lines) {
        const item = document.createElement("li");
        item.textContent = line;
        releaseList.append(item);
      }
      releaseList.hidden = false;
      notesBody.hidden = true;
    } else if (text) {
      notesBody.textContent = text;
      notesBody.hidden = false;
      if (releaseList) releaseList.hidden = true;
    } else {
      notesBody.hidden = true;
      if (releaseList) releaseList.hidden = false;
    }
  }
}

function renderContact() {
  const email = state.settings.contactEmail || siteDefaults.contactEmail;
  const subject = encodeURIComponent("Accessible Games Pro");
  for (const id of ["contact-btn", "contact-link"]) {
    const link = qs("#" + id);
    if (link) link.href = "mailto:" + email + "?subject=" + subject;
  }
  const shown = qs("#contact-email");
  if (shown) shown.textContent = email;
}

/* ---------- live data ---------- */

function normaliseNotices(raw) {
  if (!raw) return [];
  return Object.values(raw)
    .filter((item) => item && typeof item === "object")
    .sort((a, b) => (Number(b.ts) || 0) - (Number(a.ts) || 0));
}

/* Plain REST addresses for the same database. They need no Firebase SDK, so
   the visitor count and the settings still arrive when the SDK files cannot
   be loaded at all. */
const REST_ROOT = String(firebaseConfig.databaseURL || "").replace(/\/+$/, "") + "/" + SITE_ROOT;

/* The last number this browser saw, so the card never falls back to the
   "not connected" line while a fresh count is still on its way. */
function cachedVisitor() {
  try {
    const value = Number(localStorage.getItem("agp-visitors"));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch (error) {
    return null;
  }
}

function rememberVisitor(value) {
  try { localStorage.setItem("agp-visitors", String(value)); } catch (error) { /* private mode */ }
}

function setVisitor(value) {
  state.visitor = value;
  state.visitorFailed = false;
  rememberVisitor(value);
  renderVisitor();
}

async function readVisitorRest() {
  const response = await fetch(REST_ROOT + "/visitors/total.json", { cache: "no-store" });
  if (!response.ok) throw new Error("counter read failed: " + response.status);
  const value = await response.json();
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error("counter value missing");
  return value;
}

async function readSettingsRest() {
  const response = await fetch(REST_ROOT + "/config.json", { cache: "no-store" });
  if (!response.ok) throw new Error("settings read failed: " + response.status);
  const value = await response.json();
  return value && typeof value === "object" ? value : null;
}

async function readNoticesRest() {
  const response = await fetch(REST_ROOT + "/announcements.json", { cache: "no-store" });
  if (!response.ok) throw new Error("notices read failed: " + response.status);
  return normaliseNotices(await response.json());
}

/* One count per browser session through the SDK, then reads afterwards. */
async function countVisit(fb) {
  try {
    const counter = fb.ref(fb.rtdb, SITE_ROOT + "/visitors/total");
    let alreadyCounted = false;
    try { alreadyCounted = sessionStorage.getItem("agp-visit") === "1"; } catch (error) { alreadyCounted = false; }
    if (alreadyCounted) {
      const snap = await fb.get(counter);
      if (typeof snap.val() === "number") { setVisitor(snap.val()); return; }
    } else {
      const result = await fb.runTransaction(counter, (current) => {
        return (typeof current === "number" ? current : 0) + 1;
      });
      if (typeof result.snapshot.val() === "number") {
        setVisitor(result.snapshot.val());
        try { sessionStorage.setItem("agp-visit", "1"); } catch (error) { /* private mode */ }
        return;
      }
    }
  } catch (error) {
    console.warn("Visitor counter could not load", error);
  }
  await showVisitorFromRest();
}

/* Read the counter over REST, retrying twice, and keep the cached number when
   every attempt fails instead of claiming the counter is not connected. */
async function showVisitorFromRest() {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      setVisitor(await readVisitorRest());
      return true;
    } catch (error) {
      console.warn("Visitor counter read failed", error);
    }
    if (attempt < 2) await new Promise((resolve) => window.setTimeout(resolve, 2500));
  }
  if (state.visitor === null) {
    state.visitorFailed = true;
    renderVisitor();
  }
  return false;
}

async function initLiveData() {
  const cached = cachedVisitor();
  if (cached !== null) state.visitor = cached;
  renderVisitor();
  renderNotices();
  if (!isConfigured()) return;

  let fb = null;
  try {
    fb = await import("./firebase.js");
  } catch (error) {
    console.warn("Firebase could not load", error);
  }

  if (fb) {
    try {
      const configSnap = await fb.get(fb.ref(fb.rtdb, SITE_ROOT + "/config"));
      if (configSnap.exists()) {
        state.settings = { ...state.settings, ...configSnap.val() };
        renderDownload();
        renderContact();
      }
    } catch (error) {
      console.warn("Website settings could not load", error);
      await useSettingsFromRest();
    }
    await countVisit(fb);
    fb.onValue(
      fb.ref(fb.rtdb, SITE_ROOT + "/announcements"),
      (snap) => {
        state.notices = normaliseNotices(snap.val());
        renderNotices();
      },
      (error) => {
        /* Rules not published yet, or no connection: keep the empty state. */
        console.warn("Notices could not be read", error);
      }
    );
    return;
  }

  await useSettingsFromRest();
  await showVisitorFromRest();
  try {
    state.notices = await readNoticesRest();
    renderNotices();
  } catch (error) {
    console.warn("Notices could not be read", error);
  }
}

async function useSettingsFromRest() {
  try {
    const settings = await readSettingsRest();
    if (settings) {
      state.settings = { ...state.settings, ...settings };
      renderDownload();
      renderContact();
    }
  } catch (error) {
    console.warn("Website settings could not load", error);
  }
}

/* ---------- download progress ---------- */

const APK_TYPE = "application/vnd.android.package-archive";

const progress = {
  panel: null,
  bar: null,
  status: null,
  note: null,
  running: false,
  announced: -100
};

function apkName(url) {
  const clean = String(url || "").split("?")[0].split("#")[0];
  const last = clean.substring(clean.lastIndexOf("/") + 1);
  return /\.apk$/i.test(last) ? last : "AccessibleGamesPro.apk";
}

/* Built here rather than in the page so both download buttons can share one
   block, and so the page markup keeps the plain links it had before. */
function progressPanel() {
  if (progress.panel) return progress.panel;
  const panel = document.createElement("div");
  panel.className = "dl-progress";
  panel.id = "dl-progress";
  panel.hidden = true;

  const status = document.createElement("p");
  status.className = "dl-progress-status";
  status.id = "dl-progress-status";

  const track = document.createElement("div");
  track.className = "dl-progress-track";
  const bar = document.createElement("div");
  bar.className = "dl-progress-bar";
  bar.id = "dl-progress-bar";
  bar.setAttribute("role", "progressbar");
  bar.setAttribute("aria-valuemin", "0");
  bar.setAttribute("aria-valuemax", "100");
  bar.setAttribute("aria-valuenow", "0");
  bar.setAttribute("aria-labelledby", "dl-progress-status");
  track.append(bar);

  const note = document.createElement("p");
  note.className = "dl-progress-note";
  note.id = "dl-progress-note";

  /* A way out for a slow connection: the ordinary link downloads straight to
     the phone instead of being counted here first. */
  const direct = document.createElement("p");
  direct.className = "dl-progress-direct";
  const directLink = document.createElement("a");
  directLink.href = "#download";
  directLink.id = "dl-progress-direct";
  directLink.textContent = t("dl.p.direct");
  direct.append(directLink);

  panel.append(status, track, note, direct);
  progress.panel = panel;
  progress.bar = bar;
  progress.status = status;
  progress.note = note;
  return panel;
}

function placeProgress(anchor) {
  const panel = progressPanel();
  const holder = anchor.parentElement || anchor;
  holder.insertAdjacentElement("afterend", panel);
  panel.hidden = false;
  panel.classList.remove("is-done", "is-error");
  const direct = qs("#dl-progress-direct", panel);
  if (direct) direct.textContent = t("dl.p.direct");
  return panel;
}

function setPercent(percent) {
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  if (progress.bar) {
    progress.bar.style.width = value + "%";
    progress.bar.setAttribute("aria-valuenow", String(value));
    progress.bar.setAttribute("aria-valuetext", t("dl.p.downloading", { percent: value }));
  }
  if (progress.status) progress.status.textContent = t("dl.p.downloading", { percent: value });
  /* Spoken at the start and then every quarter, so the reader is kept informed
     without a non-stop stream of numbers. */
  if (progress.announced < 0 || value - progress.announced >= 25 || value >= 100) {
    progress.announced = value;
    announce(t("dl.p.downloading", { percent: value }));
  }
}

function saveBlob(blob, name) {
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = name;
  link.rel = "noopener";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 60000);
}

function finishDownload() {
  progress.running = false;
  if (progress.bar) {
    progress.bar.style.width = "100%";
    progress.bar.setAttribute("aria-valuenow", "100");
    progress.bar.setAttribute("aria-valuetext", t("dl.p.downloading", { percent: 100 }));
  }
  if (progress.panel) progress.panel.classList.add("is-done");
  if (progress.status) progress.status.textContent = t("dl.p.done");
  if (progress.note) progress.note.textContent = "";
  announce(t("dl.p.done"));
}

/* The bytes are fetched here and counted as they arrive, then handed to the
   browser as the same .apk file. When that cannot be done the plain link runs
   instead and the page says the percentage is not available. */
function plainDownload(url) {
  progress.running = false;
  if (progress.panel) progress.panel.classList.add("is-error");
  if (progress.status) progress.status.textContent = t("dl.p.fallback");
  if (progress.note) progress.note.textContent = "";
  announce(t("dl.p.fallback"));
  window.location.assign(url);
}

/* Keep the panel's own words in the chosen language when the language is
   switched after a download. */
function refreshProgressText() {
  if (!progress.panel) return;
  const direct = qs("#dl-progress-direct", progress.panel);
  if (direct) direct.textContent = t("dl.p.direct");
  if (progress.panel.classList.contains("is-done")) {
    if (progress.status) progress.status.textContent = t("dl.p.done");
  } else if (progress.panel.classList.contains("is-error")) {
    if (progress.status) progress.status.textContent = t("dl.p.fallback");
  }
}

function canTrackDownload() {
  /* iPhone and iPad handle a saved blob badly, so they keep the plain link. */
  if (/iPad|iPhone|iPod/.test(navigator.userAgent || "")) return false;
  return typeof fetch === "function"
    && typeof ReadableStream === "function"
    && typeof Blob === "function"
    && typeof URL.createObjectURL === "function"
    && navigator.onLine !== false;
}

async function trackedDownload(anchor) {
  const url = anchor.href;
  const name = apkName(url);
  placeProgress(anchor);
  progress.running = true;
  progress.announced = -100;
  if (progress.status) progress.status.textContent = t("dl.p.start");
  if (progress.note) progress.note.textContent = "";
  setPercent(0);
  announce(t("dl.p.start"));

  let response;
  try {
    response = await fetch(url, { cache: "no-store" });
  } catch (error) {
    console.warn("Download could not be tracked", error);
    plainDownload(url);
    return;
  }
  if (!response.ok || !response.body) {
    plainDownload(url);
    return;
  }

  const total = Number(response.headers.get("content-length")) || 0;
  const reader = response.body.getReader();
  const chunks = [];
  let received = 0;
  try {
    for (;;) {
      const step = await reader.read();
      if (step.done) break;
      chunks.push(step.value);
      received += step.value.length;
      if (total > 0) {
        setPercent((received / total) * 100);
      } else if (progress.status) {
        progress.status.textContent = t("dl.p.waiting");
      }
    }
  } catch (error) {
    console.warn("Download stopped", error);
    try { await reader.cancel(); } catch (ignored) { /* already closed */ }
    plainDownload(url);
    return;
  }

  if (total > 0 && received < total) {
    plainDownload(url);
    return;
  }

  saveBlob(new Blob(chunks, { type: APK_TYPE }), name);
  finishDownload();
}

function bindDownload() {
  for (const id of ["download-btn", "download-btn-2"]) {
    const anchor = qs("#" + id);
    if (!anchor) continue;
    anchor.addEventListener("click", (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return;
      if (progress.running) {
        event.preventDefault();
        announce(t("dl.p.again"));
        return;
      }
      if (!canTrackDownload()) return;
      event.preventDefault();
      trackedDownload(anchor);
    });
  }
}

/* ---------- language ---------- */

function bindLanguage() {
  const select = qs("#lang-select");
  if (select) {
    select.addEventListener("change", () => {
      const lang = select.value;
      applyLanguage(lang);
      announce(t("lang.announce", { language: LANG_NAMES[lang] }));
      lastGreetingKey = "";
      lastMinute = -1;
      renderClock();
      renderVisitor();
      renderNotices();
      renderDownload();
      renderContact();
      refreshProgressText();
    });
  }
  document.addEventListener("agp:langchange", () => {
    lastGreetingKey = "";
    lastMinute = -1;
    renderClock();
    refreshProgressText();
  });
}

/* ---------- admin ---------- */

function bindAdmin() {
  const open = qs("#admin-open");
  if (open) {
    open.addEventListener("click", async () => {
      const module = await import("./admin.js?v=5.7.71-99-admin1");
      module.openAdminDialog();
    });
  }
  if (!isConfigured()) return;
  import("./admin.js?v=5.7.71-99-admin1").then((module) => {
    module.startAdminVisibility();
    if (document.body.dataset.adminRecovery === "true") module.openAdminDialog();
  }).catch(() => {});
}

document.addEventListener("agp:sitesettings", (event) => {
  if (event.detail && typeof event.detail === "object") {
    state.settings = { ...state.settings, ...event.detail };
    renderDownload();
    renderContact();
  }
});

document.addEventListener("agp:visitors", (event) => {
  if (typeof event.detail === "number") {
    state.visitor = event.detail;
    renderVisitor();
  }
});

/* ---------- start ---------- */

applyLanguage(detectLang());
bindLanguage();
bindAdmin();
bindDownload();
renderClock();
renderDownload();
renderContact();
window.setInterval(renderClock, 1000);
initLiveData();

window.addEventListener("online", () => {
  if (state.visitor === null) showVisitorFromRest();
});
