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
  apkUrl: "https://vishalvip308.github.io/accessible-games-pro/download/AccessibleGamesPro-latest.apk",
  version: "5.7.62",
  versionCode: 87,
  releaseDate: "2026-12-16",
  sizeBytes: 26203321,
  sha256: "fba6140587b43b4c261311fc1feeb865e4c22039b9105674737058032691c993",
  contactEmail: "vishalvip308@gmail.com",
  notes: {
    hi: "नया साउंड का अनुभव अब इस्तेमाल कर सकते हैं!\nएक्सेसिबिलिटी और बेहतर बनाई गई है।\nसभी बग्स और समस्याओं में सुधार किया गया है।",
    en: "Enjoy the new sound experience now!\nAccessibility has been improved.\nImprovements have been made across all bugs and issues.",
    ur: "اب نئے ساؤنڈ کے تجربے سے لطف اٹھائیں!\nایکسیسبلٹی کو مزید بہتر بنایا گیا ہے۔\nتمام بگز اور مسائل میں بہتری کی گئی ہے۔"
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
