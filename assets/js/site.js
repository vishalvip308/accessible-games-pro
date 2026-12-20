/* Public website behaviour: welcome bar, clock, visitor counter, notices,
   download link, contact link and the language selector. */

import { applyLanguage, detectLang, getLang, t, LANG_NAMES } from "./i18n.js?v=5.7.77-105-site1";
import { announce, formatDate, formatNumber, localeFor, qs } from "./ui.js";
import { isConfigured, siteDefaults, SITE_ROOT, firebaseConfig } from "./config.js?v=5.7.77-105-site1";

const state = {
  settings: { ...siteDefaults },
  notices: [],
  visitor: null,
  visitorFailed: false,
  isOwner: false,
  githubRelease: undefined,
  settingsLoaded: false
};

/* ---------- daily thought and local weather ---------- */

const DAILY_THOUGHTS = {
  morning: [
    ["A warm cup and a quiet start can make room for a good idea.", "एक गरम चाय और शांत सुबह अच्छे विचारों के लिए जगह बनाते हैं।"],
    ["Let the first sip be a small promise to take today gently.", "चाय की पहली चुस्की आज को सहजता से जीने का छोटा वादा हो।"],
    ["A slow morning is still a morning moving forward.", "धीमी सुबह भी आगे बढ़ती हुई सुबह है।"],
    ["Before the day gets loud, give yourself a peaceful minute.", "दिन की भागदौड़ से पहले खुद को एक शांत मिनट दें।"],
    ["Good plans often begin beside a cup of tea.", "अच्छी योजनाएँ अक्सर चाय के प्याले के पास शुरू होती हैं।"],
    ["Start with what is here, not with what is missing.", "जो पास है उससे शुरुआत करें, जो नहीं है उससे नहीं।"],
    ["A little warmth can change the shape of a whole morning.", "थोड़ी सी गर्माहट पूरी सुबह का रंग बदल सकती है।"],
    ["Take your time; the day has only just opened its eyes.", "आराम से चलें, दिन ने अभी आँखें खोली हैं।"],
    ["One kind thought is a good first step.", "एक अच्छा विचार दिन का अच्छा पहला कदम है।"],
    ["Let the tea cool, and let the hurry cool too.", "चाय को ठंडा होने दें, जल्दी को भी थोड़ा ठंडा होने दें।"],
    ["The best mornings leave a little space for wonder.", "अच्छी सुबहें हैरानी और खुशी के लिए थोड़ी जगह छोड़ती हैं।"],
    ["You do not need to solve the whole day before breakfast.", "नाश्ते से पहले पूरा दिन सुलझाना ज़रूरी नहीं।"],
    ["A fresh page can begin with one small, steady thing.", "एक नया पन्ना किसी छोटी, स्थिर शुरुआत से खुल सकता है।"],
    ["May your tea be warm and your plans be kind.", "आपकी चाय गरम और आपकी योजनाएँ नरम रहें।"],
    ["Let the morning arrive at its own pace.", "सुबह को अपनी रफ़्तार से आने दें।"],
    ["A quiet beginning can carry a brave idea.", "एक शांत शुरुआत में भी साहसी विचार हो सकता है।"],
    ["There is no race to be the first light in the room.", "कमरे की पहली रोशनी बनने की कोई दौड़ नहीं।"],
    ["Notice one good thing before checking the next thing.", "अगली चीज़ देखने से पहले एक अच्छी बात पर ध्यान दें।"],
    ["Today can start small and still grow into something good.", "आज छोटी शुरुआत करके भी अच्छा बन सकता है।"],
    ["Make room for a sip, a breath, and a better thought.", "एक घूँट, एक साँस और एक बेहतर विचार के लिए जगह रखें।"],
    ["The morning owes you no hurry.", "सुबह आपसे जल्दबाज़ी की माँग नहीं करती।"],
    ["A cup of tea is a fine audience for a new idea.", "नई सोच सुनने के लिए चाय का प्याला अच्छा साथी है।"],
    ["Start softly; strength does not always need a loud entrance.", "धीरे शुरू करें, ताकत को हमेशा शोर से आने की ज़रूरत नहीं।"],
    ["Let one peaceful moment set the tone.", "एक शांत पल को आज की लय तय करने दें।"]
  ],
  afternoon: [
    ["I told my lunch it was a little late. It said, ‘I’m working on it.’", "मैंने दोपहर के खाने से कहा, ‘तुम देर से आए।’ बोला, ‘काम तो चल रहा है।’"],
    ["My to-do list asked for a break. I said, ‘Get in line.’", "मेरी कामों की सूची ने छुट्टी माँगी। मैंने कहा, ‘लाइन में लगो।’"],
    ["The clock took a nap. It woke up on time, twice a day.", "घड़ी ने झपकी ली। फिर भी दिन में दो बार सही समय पर उठी।"],
    ["I tried to catch up with the afternoon. It was already having tea.", "मैं दोपहर के साथ कदम मिलाने गया। वह पहले से चाय पी रही थी।"],
    ["My sandwich had a great joke. It was a little cheesy.", "मेरे सैंडविच ने मज़ाक किया। थोड़ा चीज़ी था, पर अच्छा था।"],
    ["The computer needed lunch. It had a byte.", "कंप्यूटर ने दोपहर का खाना खाया। बस एक बाइट।"],
    ["I asked the sun for a deadline. It said, ‘Before sunset.’", "मैंने सूरज से डेडलाइन पूछी। बोला, ‘ढलने से पहले।’"],
    ["A calendar went to the gym to get more dates.", "कैलेंडर जिम गया, बोला उसे और डेट्स चाहिए।"],
    ["My tea is a good listener. It never spills the beans.", "मेरी चाय अच्छी श्रोता है, राज़ की फलियाँ कभी नहीं खोलती।"],
    ["I wrote a joke about a pencil. It had a good point.", "मैंने पेंसिल पर मज़ाक लिखा। उसमें अच्छी नोक थी।"],
    ["A nap is just a meeting where the pillow takes notes.", "झपकी वह मीटिंग है जिसमें तकिया नोट्स लेता है।"],
    ["I asked the fan for advice. It said, ‘Go with the flow.’", "मैंने पंखे से सलाह माँगी। बोला, ‘हवा के साथ चलो।’"],
    ["The afternoon said it was busy. It had a lot on its plate.", "दोपहर व्यस्त थी, उसकी थाली में बहुत कुछ था।"],
    ["My notebook is full of ideas. It’s a real page-turner.", "मेरी नोटबुक विचारों से भरी है, सचमुच पन्ने पलट देती है।"],
    ["I tried to organize my snacks. They got into a jam.", "मैंने नाश्ते की चीज़ें सजाईं। सब जैम में फँस गईं।"],
    ["A good joke at lunch is food for thought.", "दोपहर में अच्छा मज़ाक, सोच का भोजन है।"],
    ["The spoon was a great musician. It knew how to stir things up.", "चम्मच अच्छा संगीतकार था, हर बात में सुर मिला देता था।"],
    ["My chair told a joke. Everyone sat down to hear it.", "कुर्सी ने मज़ाक सुनाया, सब उसे सुनने बैठ गए।"],
    ["I asked the clock to slow down. It took its time answering.", "मैंने घड़ी से धीरे चलने को कहा। उसने जवाब देने में भी समय लिया।"],
    ["The orange went to work. It wanted to concentrate.", "संतरा काम पर गया, उसे अपना रस लगाना था।"],
    ["I made a playlist for lunch. It was a very tasty mix.", "मैंने खाने के लिए प्लेलिस्ट बनाई, बहुत स्वादिष्ट मिक्स थी।"],
    ["The sun took a coffee break. It came back brighter.", "सूरज कॉफी ब्रेक पर गया और लौटकर और चमक उठा।"],
    ["A small break is a big idea wearing comfortable shoes.", "छोटा विराम, आरामदायक जूते पहना बड़ा विचार है।"],
    ["My lunchbox has a secret. It’s packed with good news.", "मेरे लंचबॉक्स में राज़ है, उसमें अच्छी खबर पैक है।"]
  ],
  night: [
    ["Let the day go gently; tomorrow can wait its turn.", "दिन को धीरे से विदा करें, कल अपनी बारी का इंतज़ार कर सकता है।"],
    ["Even the stars take turns shining. You may rest now.", "तारे भी बारी-बारी से चमकते हैं। अब आप आराम कर सकते हैं।"],
    ["A quiet night is a soft place to set down today.", "शांत रात आज को रख देने की नरम जगह है।"],
    ["You have done enough for one day. Let the rest sleep.", "एक दिन के लिए आपने काफी किया। बाकी को सोने दें।"],
    ["The moon has no checklist. It still shows up.", "चाँद के पास कामों की सूची नहीं, फिर भी वह आता है।"],
    ["Close the day like a book you can open again tomorrow.", "दिन को किताब की तरह बंद करें, जिसे कल फिर खोल सकें।"],
    ["Rest is part of the work, not a reward for finishing everything.", "आराम काम का हिस्सा है, सब कुछ खत्म करने का इनाम नहीं।"],
    ["Night gives your thoughts permission to speak more softly.", "रात आपके विचारों को धीमे बोलने की इजाज़त देती है।"],
    ["Let one small good thing be the last thing you remember.", "किसी एक छोटी अच्छी बात को आज की आखिरी याद बनने दें।"],
    ["The day can be imperfect and still be complete.", "दिन अधूरा लगकर भी पूरा हो सकता है।"],
    ["Put down what can wait. Keep what brings you peace.", "जो रुक सकता है उसे छोड़ दें, जो शांति दे उसे साथ रखें।"],
    ["You deserve a night without solving tomorrow.", "आपको ऐसी रात मिलनी चाहिए जिसमें कल को सुलझाना न पड़े।"],
    ["The quiet hours are not empty; they are yours.", "शांत घंटे खाली नहीं, आपके अपने हैं।"],
    ["May your pillow hold the worries until morning.", "आपकी तकिया चिंताओं को सुबह तक थामे रखे।"],
    ["A little rest can make room for a lot of hope.", "थोड़ा आराम बहुत सी उम्मीद के लिए जगह बना सकता है।"],
    ["You can be proud of getting through an ordinary day.", "एक साधारण दिन निकाल लेने पर भी गर्व कर सकते हैं।"],
    ["Let the last thought be gentle, even if the day was not.", "दिन भले आसान न रहा हो, आखिरी विचार नरम रखें।"],
    ["The lights can go out; your worth stays right here.", "बत्तियाँ बुझ सकती हैं, आपकी अहमियत यहीं रहती है।"],
    ["Tomorrow is a new page, not a test you must study for tonight.", "कल नया पन्ना है, आज रात की परीक्षा नहीं।"],
    ["Breathe out the hurry. The night has room for you.", "जल्दी को साँस के साथ छोड़ें, रात में आपके लिए जगह है।"],
    ["Some things grow better after a good night’s rest.", "कुछ बातें अच्छी नींद के बाद बेहतर होती हैं।"],
    ["The stars are not asking you to do more. Just look up.", "तारे आपसे और काम नहीं माँगते, बस ऊपर देखने को कहते हैं।"],
    ["Let today be done, not judged.", "आज को खत्म होने दें, उसका फैसला नहीं।"],
    ["May sleep find you before the worries do.", "चिंताओं से पहले नींद आपके पास पहुँचे।"]
  ]
};

function renderDailyThought() {
  const el = qs("#daily-thought");
  if (!el) return;
  const hour = new Date().getHours();
  const period = hour >= 5 && hour < 12 ? "morning" : (hour >= 12 && hour < 17 ? "afternoon" : "night");
  const today = new Date();
  const start = new Date(today.getFullYear(), 0, 0);
  const day = Math.floor((today - start) / 86400000);
  const list = DAILY_THOUGHTS[period];
  const item = list[day % list.length];
  const lang = getLang();
  el.textContent = lang === "hi" ? item[1] : item[0];
  el.lang = lang === "hi" ? "hi" : "en";
}

const WEATHER_CACHE_KEY = "agp-weather-v1";
const WEATHER_TTL = 3 * 60 * 60 * 1000;
const DELHI = { lat: 28.6139, lon: 77.2090, city: "Delhi", region: "Delhi", country: "India" };
function windDirection(degrees) {
  const names = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  return names[Math.round((((Number(degrees) || 0) % 360) + 360) % 360 / 22.5) % 16];
}
function weatherCondition(code) {
  return String(code || "weather forecast")
    .replace(/_/g, " ")
    .replace(/partlycloudy/gi, "partly cloudy")
    .replace(/clearsky/gi, "clear sky")
    .replace(/lightrain/gi, "light rain")
    .replace(/heavyrain/gi, "heavy rain")
    .replace(/lightsnow/gi, "light snow")
    .replace(/heavysnow/gi, "heavy snow")
    .replace(/\b\w/g, (m) => m.toUpperCase());
}
function readWeatherCache() {
  try { const item=JSON.parse(localStorage.getItem(WEATHER_CACHE_KEY)||"null"); return item && Date.now()-item.at<WEATHER_TTL ? item.value : null; } catch(e) { return null; }
}
function saveWeatherCache(value) {
  try { localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify({at:Date.now(),value})); } catch(e) { /* private browsing */ }
}
function renderWeather(record) {
  const summary=qs("#weather-summary"), wind=qs("#weather-wind"), location=qs("#weather-location");
  if (!summary || !record) return;
  const language=getLang();
  const temperature=Number(record.temperature).toFixed(0);
  summary.textContent=language==="hi" ? t("weather.details",{condition:record.condition,temperature}) : t("weather.details",{condition:record.condition,temperature});
  wind.textContent=t("weather.wind",{direction:record.direction,speed:Number(record.speed).toFixed(1)});
  location.textContent=record.fallback ? t("weather.fallback",{condition:record.condition,temperature}) : [record.city,record.region,record.country].filter(Boolean).join(", ");
}
async function fetchIpPlace() {
  const r=await fetch("https://ipwho.is/?fields=success,city,region,country,latitude,longitude",{cache:"no-store",credentials:"omit"});
  if(!r.ok) throw new Error("location lookup failed");
  const d=await r.json();
  if(!d.success || !Number.isFinite(Number(d.latitude)) || !Number.isFinite(Number(d.longitude))) throw new Error("location unavailable");
  return {lat:Number(d.latitude),lon:Number(d.longitude),city:d.city||"",region:d.region||"",country:d.country||""};
}
async function fetchForecast(place) {
  const url=`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${encodeURIComponent(place.lat)}&lon=${encodeURIComponent(place.lon)}`;
  const r=await fetch(url,{cache:"no-store",credentials:"omit"});
  if(!r.ok) throw new Error("weather request failed");
  const data=await r.json();
  const instant=data?.properties?.timeseries?.[0]?.data?.instant?.details;
  const code=data?.properties?.timeseries?.[0]?.data?.next_1_hours?.summary?.symbol_code || data?.properties?.timeseries?.[0]?.data?.next_6_hours?.summary?.symbol_code;
  if(!instant || !Number.isFinite(Number(instant.air_temperature))) throw new Error("forecast unavailable");
  return {temperature:instant.air_temperature,condition:weatherCondition(code),speed:instant.wind_speed||0,direction:windDirection(instant.wind_from_direction||0),city:place.city,region:place.region,country:place.country,fallback:Boolean(place.fallback)};
}
async function loadWeather() {
  const summary=qs("#weather-summary"); if(!summary) return;
  const cached=readWeatherCache(); if(cached) {renderWeather(cached);return;}
  try {
    let place;
    try { place=await fetchIpPlace(); } catch(error) { place={...DELHI,fallback:true}; }
    try {
      const data=await fetchForecast(place); saveWeatherCache(data); renderWeather(data);
    } catch(error) {
      if(!place.fallback) { const data=await fetchForecast({...DELHI,fallback:true}); saveWeatherCache(data); renderWeather(data); }
      else throw error;
    }
  } catch(error) {
    summary.textContent=t("weather.unavailable");
    const wind=qs("#weather-wind"), location=qs("#weather-location"); if(wind) wind.textContent=""; if(location) location.textContent="";
  }
}

/* ---------- browser-local accessibility controls ---------- */
function setupAccessTools() {
  const size=qs("#text-size-toggle"), contrast=qs("#contrast-toggle");
  try {
    const large=localStorage.getItem("agp-text-large")==="1", high=localStorage.getItem("agp-high-contrast")==="1";
    document.documentElement.classList.toggle("text-large",large); document.documentElement.classList.toggle("high-contrast",high);
    if(size) size.setAttribute("aria-pressed",String(large)); if(contrast) contrast.setAttribute("aria-pressed",String(high));
  } catch(e) { /* controls remain usable for this page */ }
  if(size) size.addEventListener("click",()=>{const on=!document.documentElement.classList.contains("text-large");document.documentElement.classList.toggle("text-large",on);size.setAttribute("aria-pressed",String(on));try{localStorage.setItem("agp-text-large",on?"1":"0");}catch(e){}});
  if(contrast) contrast.addEventListener("click",()=>{const on=!document.documentElement.classList.contains("high-contrast");document.documentElement.classList.toggle("high-contrast",on);contrast.setAttribute("aria-pressed",String(on));try{localStorage.setItem("agp-high-contrast",on?"1":"0");}catch(e){}});
}

/* ---------- stored website maintenance mode ---------- */
function ensureMaintenanceView() {
  if(qs("#site-maintenance-view")) return;
  const view=document.createElement("main"); view.id="site-maintenance-view"; view.className="site-maintenance-view"; view.hidden=true;
  view.innerHTML='<div class="site-maintenance-card"><h1>We’ll be back soon</h1><p lang="en">We’re doing a little work on the website. Please come back soon.</p><p lang="hi" dir="auto">वेबसाइट पर थोड़ा काम चल रहा है। कृपया कुछ देर बाद फिर आएँ।</p></div>';
  document.body.append(view);
}
function applySiteMaintenance() {
  const enabled=Boolean(state.settings.siteMaintenance) && !state.isOwner && document.body.dataset.adminRecovery!=="true";
  document.body.classList.toggle("site-maintenance",enabled);
  const view=qs("#site-maintenance-view"); if(view) view.hidden=!enabled;
}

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

function renderDownload() {
  /* GitHub is the release source of truth. Firebase release fields are used
     only after the GitHub request fails; the HTML remains the final fallback. */
  const release = state.githubRelease || (state.githubRelease === null && state.settingsLoaded ? {
    version: state.settings.version,
    apkUrl: state.settings.apkUrl,
    publishedAt: state.settings.releaseDate,
    sizeBytes: state.settings.sizeBytes
  } : null);
  const version = release?.version || "";
  if (release) {
    for (const id of ["download-btn", "download-btn-2"]) {
      const link = qs("#" + id);
      if (link && release.apkUrl) link.href = release.apkUrl;
    }
    const versionText = qs("#version-text");
    if (versionText && version) versionText.textContent = t("hero.version", { version });
    const releaseVersion = qs("#release-version");
    if (releaseVersion && version) releaseVersion.textContent = version;

    const dateEl = qs("#release-date");
    const parsedDate = release.publishedAt ? new Date(release.publishedAt) : null;
    if (dateEl && parsedDate && !Number.isNaN(parsedDate.getTime())) {
      dateEl.textContent = new Intl.DateTimeFormat(localeFor(getLang()), {
        day: "numeric", month: "long", year: "numeric", timeZone: "UTC"
      }).format(parsedDate);
    }
    const sizeEl = qs("#release-size");
    const sizeBytes = Number(release.sizeBytes);
    if (sizeEl && Number.isFinite(sizeBytes) && sizeBytes > 0) {
      sizeEl.textContent = new Intl.NumberFormat(localeFor(getLang()), {
        minimumFractionDigits: 1, maximumFractionDigits: 1
      }).format(sizeBytes / 1000000) + " MB";
    }
  }

  const countEl = qs("#download-count");
  if (countEl) {
    const count = state.githubRelease?.downloadCount;
    if (Number.isFinite(count) && count >= 0) {
      countEl.textContent = t("dl.downloadCount", { count: formatNumber(count, getLang()) });
      countEl.hidden = false;
    } else {
      countEl.textContent = "";
      countEl.hidden = true;
    }
  }

  const notesTitle = qs("#notes-title");
  if (notesTitle) notesTitle.textContent = t("dl.notes", { version: version || qs("#release-version")?.textContent || siteDefaults.version });
  const notesBody = qs("#notes-text");
  const releaseList = qs("#release-list");
  if (notesBody) {
    const notes = state.settings.notes || siteDefaults.notes || {};
    const text = notes[getLang()] || notes.en || notes.hi || notes.ur || "";
    const lines = String(text || "").split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length && releaseList) {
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

const LATEST_RELEASE_API = "https://api.github.com/repos/vishalvip308/accessible-games-pro/releases/latest";

async function readLatestRelease() {
  const response = await fetch(LATEST_RELEASE_API, {
    headers: { Accept: "application/vnd.github+json" },
    cache: "no-store"
  });
  if (!response.ok) throw new Error("GitHub release read failed: " + response.status);
  const data = await response.json();
  const asset = Array.isArray(data.assets) ? data.assets.find((item) => /\.apk$/i.test(String(item.name || ""))) : null;
  if (!data.tag_name || !data.published_at || !asset?.browser_download_url || !(Number(asset.size) > 0)) {
    throw new Error("GitHub release metadata is incomplete");
  }
  return {
    version: String(data.tag_name).replace(/^v/i, ""),
    apkUrl: asset.browser_download_url,
    publishedAt: data.published_at,
    sizeBytes: Number(asset.size),
    downloadCount: typeof asset.download_count === "number" && Number.isFinite(asset.download_count) ? asset.download_count : null
  };
}

async function initReleaseData() {
  try {
    state.githubRelease = await readLatestRelease();
  } catch (error) {
    state.githubRelease = null;
    console.warn("GitHub release metadata could not load", error);
  }
  renderDownload();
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
        state.settingsLoaded = true;
        renderDownload();
        renderContact();
        applySiteMaintenance();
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
      state.settingsLoaded = true;
      renderDownload();
      renderContact();
      applySiteMaintenance();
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
    renderDailyThought();
    loadWeather();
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
      const module = await import("./admin.js?v=5.7.77-105-site1");
      module.openAdminDialog();
    });
  }
  if (!isConfigured()) return;
  import("./admin.js?v=5.7.77-105-site1").then((module) => {
    module.startAdminVisibility();
    if (document.body.dataset.adminRecovery === "true") module.openAdminDialog();
  }).catch(() => {});
}

document.addEventListener("agp:adminstatus", (event) => {
  state.isOwner=Boolean(event.detail && event.detail.isOwner);
  applySiteMaintenance();
});

document.addEventListener("agp:sitesettings", (event) => {
  if (event.detail && typeof event.detail === "object") {
    state.settings = { ...state.settings, ...event.detail };
    renderDownload();
    renderContact();
    applySiteMaintenance();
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
setupAccessTools();
ensureMaintenanceView();
renderDailyThought();
loadWeather();
window.setInterval(renderDailyThought, 60 * 60 * 1000);
bindLanguage();
bindAdmin();
bindDownload();
renderClock();
renderDownload();
renderContact();
window.setInterval(renderClock, 1000);
initLiveData();
initReleaseData();

window.addEventListener("online", () => {
  if (state.visitor === null) showVisitorFromRest();
});
