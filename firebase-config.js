// ClassNest: your Firebase settings.
// Firebase console → Project settings (gear icon) → General → Your apps → Web app → "SDK setup and configuration" → Config.
// Copy each value between the quotes. These values are not passwords: your security rules (firestore.rules) protect the data.
// While apiKey still says PASTE_API_KEY, ClassNest runs without sign-in and saves in the browser only.
window.CN_FIREBASE = {
  apiKey: "PASTE_API_KEY",
  authDomain: "your-project-id.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project-id.firebasestorage.app",
  messagingSenderId: "",
  appId: ""
};
