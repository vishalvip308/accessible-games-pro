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
  apkUrl: "https://vishalvip308.github.io/accessible-games-pro/download/AccessibleGamesPro-5.7.69.apk",
  version: "5.7.69",
  versionCode: 94,
  releaseDate: "2026-12-16",
  sizeBytes: 26194930,
  sha256: "f350611b0de573254fb562b676496909fe71467fa238f2434c588b3fa4f5b160",
  contactEmail: "vishalvip308@gmail.com",
  notes: {
    hi: "नया: अब गेम और वॉइस रूम में और लोग जुड़ सकते हैं। इनकी संख्या समय-समय पर बढ़ाई जाएगी।",
    en: "New: games and voice rooms can now hold more people. These numbers will be increased from time to time.",
    ur: "نیا: اب گیمز اور وائس رومز میں زیادہ لوگ شامل ہو سکتے ہیں۔ ان کی تعداد وقتاً فوقتاً بڑھائی جائے گی."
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
