# ClassNest: sign-in, sync and backups

This update adds teacher sign-in (Google or email), syncs each teacher's classes to their own Firebase account,
adds the Attendance tab, a Student privacy section, and automatic daily backups to a folder (for example one your BeeStation app syncs).
Notes PDFs are **not** uploaded to Firebase: they stay on each device and are included in backups.

**Until you fill in `firebase-config.js`, the site works exactly as before, with no sign-in, saving in the browser.**
Existing data in teachers' browsers carries over: the app still reads the old saved data.

## Put the site online (one time)
Repository **Settings → Pages → Build and deployment**: Source **Deploy from a branch**, Branch **main**, folder **/ (root)** → Save.
After a minute the site is live at `https://redswastikaschool.github.io/ClassNest/`, and every later commit to `main` republishes it automatically.

## Turn on sign-in (about 15 minutes)
1. <https://console.firebase.google.com> → **Create a project**.
2. Project settings (gear) → General → Your apps → `</>` **Add web app**. Copy the config values into `firebase-config.js`.
3. Build → **Authentication** → Get started → Sign-in method: turn on **Google** and **Email/Password**.
   Settings → **Authorized domains** → add `redswastikaschool.github.io`.
4. Build → **Firestore Database** → Create database (location `asia-southeast1` for Singapore), production mode.
   **Rules** tab → paste the contents of `firestore.rules` → Publish.
5. Commit the filled-in `firebase-config.js`. Within a minute or two the site asks teachers to sign in.

The config values aren't passwords. The security rules make sure each teacher can only read and write their own data.

## Optional: update rules automatically
Add a GitHub secret `FIREBASE_SERVICE_ACCOUNT` (a service account JSON key with the Firebase Rules Admin role; never commit it)
and a variable `FIREBASE_PROJECT_ID`. Then every change to `firestore.rules` is pushed to Firebase by the workflow.

## Good to know
- The cloud badge in the top bar shows Saved, Saving… or Offline. ClassNest keeps working offline and syncs later.
- Large records are split into parts automatically, so there's no practical size limit per teacher.
- Only small records are synced, so a typical teacher stays well inside Firebase's free Spark plan.
- **Sign out** is in Settings → Backup and privacy. It clears that browser's copy (important on shared computers).
- **Automatic backup** (Chrome or Edge on a computer): Settings → Backup and privacy → Choose backup folder. One backup a day, latest 14 kept.
  On iPad, Safari and phones, a reminder appears when the last backup is a week old.
