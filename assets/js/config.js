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
  apkUrl: "https://vishalvip308.github.io/accessible-games-pro/download/AccessibleGamesPro-5.7.77.apk",
  version: "5.7.77",
  versionCode: 105,
  releaseDate: "2026-12-18",
  sizeBytes: 26206216,
  sha256: "2b84cbb9d872d9a5fc2996a3b475ea05ad64b922aceb285a219b14d603cafc25",
  contactEmail: "vishalvip308@gmail.com",
  notes: {
    hi: "आपका AI असिस्टेंट अब जीवित है।\nअब आप उससे लिखकर कुछ भी पूछ सकते हैं, और वह आपको अपनी आवाज़ में जवाब देगी।\nकभी-कभी हो सकता है कि AI आपके जवाब देने में असमर्थ रहे। उस पर निरंतर कार्य चल रहा है। धैर्य के लिए आपका शुक्रिया।\nबोलकर बातचीत वाला हिस्सा अगले अपडेट में आ रहा है।",
    en: "Your AI assistant is now live.\nAsk her anything by typing, and she answers in her own voice.\nSometimes the AI may not be able to answer. Work on this is continuing. Thank you for your patience.\nTalking to her by voice is coming in the next update.",
    ur: ""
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
