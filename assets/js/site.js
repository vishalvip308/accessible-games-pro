/* Public website behaviour: welcome bar, clock, visitor counter, notices,
   download link, contact link and the language selector. */

import { applyLanguage, detectLang, getLang, t, LANG_NAMES } from "./i18n.js";
import { announce, formatDate, formatNumber, localeFor, qs } from "./ui.js";
import { isConfigured, siteDefaults, SITE_ROOT } from "./config.js";

const state = {
  settings: { ...siteDefaults },
  notices: [],
  visitor: null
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

function renderVisitor() {
  const label = qs("#visitor-label");
  const value = qs("#visitor-value");
  if (!label || !value) return;
  if (state.visitor === null) {
    label.textContent = t("visitors.none");
    value.textContent = "";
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
    const notes = state.settings.notes || {};
    const text = behind ? "" : (notes[getLang()] || notes.en || notes.hi || notes.ur || "");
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

async function initLiveData() {
  renderVisitor();
  renderNotices();
  if (!isConfigured()) return;

  let fb;
  try {
    fb = await import("./firebase.js");
  } catch (error) {
    console.warn("Firebase could not load", error);
    return;
  }

  try {
    const configSnap = await fb.get(fb.ref(fb.rtdb, SITE_ROOT + "/config"));
    if (configSnap.exists()) {
      state.settings = { ...state.settings, ...configSnap.val() };
      renderDownload();
      renderContact();
    }
  } catch (error) {
    console.warn("Website settings could not load", error);
  }

  try {
    const counter = fb.ref(fb.rtdb, SITE_ROOT + "/visitors/total");
    let alreadyCounted = false;
    try { alreadyCounted = sessionStorage.getItem("agp-visit") === "1"; } catch (error) { alreadyCounted = false; }
    if (alreadyCounted) {
      const snap = await fb.get(counter);
      state.visitor = typeof snap.val() === "number" ? snap.val() : 0;
    } else {
      const result = await fb.runTransaction(counter, (current) => {
        return (typeof current === "number" ? current : 0) + 1;
      });
      state.visitor = result.snapshot.val();
      try { sessionStorage.setItem("agp-visit", "1"); } catch (error) { /* private mode */ }
    }
    renderVisitor();
  } catch (error) {
    console.warn("Visitor counter could not load", error);
    state.visitor = null;
    renderVisitor();
  }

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
    });
  }
  document.addEventListener("agp:langchange", () => {
    lastGreetingKey = "";
    lastMinute = -1;
    renderClock();
  });
}

/* ---------- admin ---------- */

function bindAdmin() {
  const open = qs("#admin-open");
  if (open) {
    open.addEventListener("click", async () => {
      const module = await import("./admin.js");
      module.openAdminDialog();
    });
  }
  let flagged = false;
  try { flagged = sessionStorage.getItem("agp-admin") === "1"; } catch (error) { flagged = false; }
  if (flagged && isConfigured()) {
    import("./admin.js").then((module) => module.restoreAdmin()).catch(() => {});
  }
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
renderClock();
renderDownload();
renderContact();
window.setInterval(renderClock, 1000);
initLiveData();
