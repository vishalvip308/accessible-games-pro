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
  apkUrl: "https://vishalvip308.github.io/accessible-games-pro/download/AccessibleGamesPro-5.7.63.apk",
  version: "5.7.63",
  versionCode: 88,
  releaseDate: "2026-12-16",
  sizeBytes: 26190834,
  sha256: "410dd21f01a43dbc98f009504c6db8be75fadd86a05217f516376fd0450a5169",
  contactEmail: "vishalvip308@gmail.com",
  notes: {
    hi: "नया: सेटिंग्स में नियम और शर्तें बटन। नियम ऐप के अंदर पढ़ें, या हमारी वेबसाइट पर हिंदी, अंग्रेज़ी या उर्दू में सुनें।",
    en: "New: a Terms of Conditions button in Settings. Read the rules inside the app, or listen to them in Hindi, English or Urdu on our website.",
    ur: "نیا: سیٹنگز میں شرائط و ضوابط کا بٹن۔ اصول ایپ کے اندر پڑھیں، یا ہماری ویب سائٹ پر ہندی، انگریزی یا اردو میں سنیں۔"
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
