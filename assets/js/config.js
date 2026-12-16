/* ==========================================================================
   Accessible Games Pro — Firebase configuration
   --------------------------------------------------------------------------
   This is the only place where the Firebase web config lives.

   How to fill it (Vishal does this once, in a phone browser):
     Firebase console > Project settings > Your apps > Web app (</>)
     Copy the firebaseConfig object and paste each value below.

   Until apiKey / messagingSenderId / appId are filled in, the website still
   loads and shows its default content; live data (visitor counter, notices,
   admin panel) stays off instead of showing an error.
   ========================================================================== */

export const firebaseConfig = {
  apiKey: "AIzaSyDCrwd5l1zbNKWfNWoDNTP098ZQqEt7euA",
  authDomain: "accessible-games-pro.firebaseapp.com",
  databaseURL: "https://accessible-games-pro-default-rtdb.firebaseio.com",
  projectId: "accessible-games-pro",
  storageBucket: "accessible-games-pro.firebasestorage.app",
  messagingSenderId: "1083706234688",
  appId: "1:1083706234688:web:427e6c1066582d5788cca5"
};

/* True once every PASTE_ placeholder has been replaced. */
export function isConfigured() {
  return !Object.values(firebaseConfig).some((value) => String(value).includes("PASTE_"));
}

/* Defaults used when the database has not been written yet. */
export const siteDefaults = {
  apkUrl: "https://vishalvip308.github.io/accessible-games-pro/download/AccessibleGamesPro-5.7.71-99.apk",
  version: "5.7.71",
  versionCode: 99,
  releaseDate: "2026-12-16",
  sizeBytes: 26210797,
  sha256: "d24f0da7c63d0e08344c9315823ea088b119d4fb3398c987c1fe82778e660506",
  contactEmail: "vishalvip308@gmail.com",
  notes: {
    hi: "नया: पर्सनल चैट में अब वॉइस कॉल, वॉइस मैसेज और रिएक्शन उपलब्ध हैं। चैट से सीधे कॉल करें, वॉइस मैसेज भेजें, और किसी भी मैसेज पर लॉन्ग प्रेस करके रिएक्शन दें।",
    en: "New: personal chat now has voice calls, voice messages and reactions. Call a friend straight from the chat, send a voice message, and long-press any message to react.",
    ur: "نیا: پرسنل چیٹ میں اب وائس کال، وائس میسج اور ری ایکشن دستیاب ہیں۔ چیٹ سے سیدھا کال کریں، وائس میسج بھیجیں، اور کسی بھی میسج پر لانگ پریس کر کے ری ایکشن دیں۔"
  }
};

/* Who may open the admin panel. The dashboard is not rendered for anyone else.
   ADMIN_UID is his Google account; ADMIN_EMAILS covers the email + password
   admin account he creates in the Firebase console, because that account gets
   its own uid and the uid check alone would never match it. */
export const ADMIN_UID = "07KWAah7bMOg8nMOIzvzHF49yGj1";
export const ADMIN_EMAILS = ["vishalvip308@gmail.com"];

/* Realtime Database namespace reserved for this website.
   The app itself uses Firestore collections (profiles, rooms, voiceRooms,
   config, announcements, notices) and the RTDB presence nodes. Nothing under
   "website/" is read by the app, so the site can never clash with app data. */
export const SITE_ROOT = "website";
