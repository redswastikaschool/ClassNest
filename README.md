# ClassNest

Class points, seating plans, homework, checklists, notes and classroom tools for teachers.

**Teachers open `https://redswastikaschool.github.io/ClassNest/`**, the ClassNest front page: a short tour, features, a how-to guide and privacy notes, with **Sign in** buttons that open the school's Apps Script web app. Teachers can tick *Go straight to the app next time* to skip the page; add `?home` to the address to see it again. To change where Sign in goes, edit the `APP` link in `index.html` (it appears in the script and on each Sign in button). Screenshots are in `shots/`.

ClassNest runs two ways from this repository:

| | Address | Sign-in | Where data is kept |
|---|---|---|---|
| **School version** (recommended) | Google Apps Script web app | School Google account | The school's ClassNest Drive folder, one private folder per teacher |
| **Offline version** | `https://redswastikaschool.github.io/ClassNest/app.html` | None | Only in the browser on that device |

Every push to `main` updates both automatically.

## Teacher logins with Google Apps Script

Teachers open the web app address and are signed in with their school Google account. Only accounts in the school's Google Workspace can open it.
Each teacher's own classes are saved in their own folder inside **ClassNest data** in the Drive of the account that deploys the script. **Notes (PDFs and the writing on them) are never uploaded:** they stay on the device and browser where they were made, and are included in that device's backup file.
A teacher can only ever reach their own folder: the folder is chosen from the signed-in account, never from the page. Their backups and spreadsheet downloads go to a **Backups and exports** folder shared with them (Google Drive → Shared with me).

### Sharing a class between teachers
Co-teachers can work on the same class, and everyone's points add up.
- **To share:** open the class, then **Settings → Class → Share this class**, enter a colleague's school email, and press **Share**. The class appears in their class list with 👥 in front of its name.
- **What's shared:** students with their gender, register number and class, points, class points and golden eggs, homework, checklists, seating and cards. Notes stay personal. Two teachers can edit different students at the same time and both changes are kept.
- **Points add up:** awards are saved one by one, so if two teachers give points at the same moment, both count. An undo or deleted award stays deleted for everyone.
- **Updates appear within about 20 seconds,** and straight away for the teacher who made the change. Each award remembers which teacher gave it (shown in the student's history).
- **Who can do what:** any teacher in the class can add another teacher from the school. Only the teacher who shared it can remove someone or stop sharing. Others can leave it.
- Shared classes are kept in **ClassNest data → Shared classes**.

### One-time setup (about 10 minutes, all in the browser)
Nothing needs installing. Use a school Google account that will stay with the school, ideally a shared admin account such as `classnest@…`. The data lives in its Drive.

1. Go to <https://script.google.com> → **New project** → rename it **ClassNest**.
2. **Code.gs:** delete what's there and paste in the whole of [`apps-script/Code.js`](apps-script/Code.js) from this repository.
3. **Settings:** Project Settings (gear) → tick **Show "appsscript.json" manifest file in editor**. Back in the editor, open `appsscript.json` and replace it with [`apps-script/appsscript.json`](apps-script/appsscript.json).
4. Click **Save** (disk icon).
5. **Deploy → New deployment** → gear next to "Select type" → **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone within** your school's domain
   - **Deploy**, then approve the permission screen. It asks for Drive (to save teachers' data) and to connect to an external service (to load ClassNest from GitHub).
6. Copy the **Web app URL**. That's the address to give teachers.

### Optional: keep the app inside Apps Script instead of loading it from GitHub
1. In the Apps Script editor, click **+** next to *Files* → **HTML**, and name it `index` (Apps Script adds `.html`).
2. Delete what's in it and paste in the whole of `app.html` from this repository. Click **Save**.
3. **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy.**

From then on ClassNest is served from that file and doesn't contact GitHub, so the repository could be made private.
Updates are no longer automatic: paste the new `app.html` into the `index` file and deploy a new version each time.
To go back to automatic updates from GitHub, delete the `index` file and deploy a new version.

### How updates work (when there's no index file in the project)
The Apps Script project loads ClassNest from this repository's `app.html`.
- **Every change pushed to `main` goes live by itself within about 10 minutes.** No redeploying.
- To see a change straight away, open the web app address with `?refresh=1` added to the end.
- If GitHub can't be reached, teachers get the last good copy, which is kept in the ClassNest data folder.
- Only `apps-script/Code.js` and `appsscript.json` need pasting again, and only if they change, which is rare. After pasting, choose **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy**. The address stays the same.
- This repository must stay **public**, so the script can read `app.html`. Student data is never in the repository: it's only in the school's Drive.

### Good to know
- **Who controls the app:** anyone who can push to this repository changes what teachers run, so keep push access to trusted staff.
- **If the deploying account leaves the school,** transfer ownership of the **ClassNest data** folder and the script first, or teachers' data goes with it.
- **Inside Apps Script, the microphone is blocked,** so the noise meter can't listen. Teachers can still tap the birds by hand. Full screen may also be unavailable.
- **Speed:** each save travels to Google Drive, so the first load of a large class can take a few seconds. The app keeps working with its local copy in the meantime.

## The offline version: where the data is kept
Everything stays inside the app, on the device and browser where it's used. Nothing is sent to a server or shared with anyone else.
That includes classes, students, points, homework, checklists, Notes PDFs and the writing on them.

Because of this:
- **Each device has its own copy.** A class set up on a laptop doesn't appear on an iPad automatically.
  To move it, use Settings → Backup and privacy → **Download backup** on one device and **Restore from backup** on the other.
- **Clearing the browser's data deletes ClassNest's data.** Download a backup regularly.
- **Automatic backup** (Chrome or Edge on a computer): Settings → Backup and privacy → **Choose backup folder**.
  ClassNest saves one backup a day into that folder and keeps the latest 14. Choosing a folder that a school drive or BeeStation syncs keeps a copy off the device.
  On iPad, Safari and phones, ClassNest shows a reminder when the last backup is a week old.
- **On iPad and iPhone**, add ClassNest to the Home Screen (Share → Add to Home Screen) and open it from there. Safari can clear data for websites that haven't been visited for a while, and Home Screen apps are better protected.

## Putting the site online
Repository **Settings → Pages → Build and deployment**: Source **Deploy from a branch**, Branch **main**, folder **/ (root)** → Save.
The site is then live at `https://redswastikaschool.github.io/ClassNest/`, and every commit to `main` republishes it automatically.

## Adding students

In **Settings → Students**, choose your class list file (Excel .xlsx or CSV) or paste rows copied from Excel or Google Sheets. Columns can be in any order (name, register no., gender, class) and extra columns are ignored. You see a preview first; students already in the list get their details updated instead of being added twice. Then press **Save changes**.

**Download Excel template (with dropdowns)** gives an .xlsx already filled with the class's students, with dropdowns for Gender (Boy/Girl) and Class (from the class's level, or type your own). Fill it in and choose it again to update everyone at once. CSV files are plain text, so they can't have dropdowns. In the Apps Script version the template is saved to your Backups and exports folder in Google Drive.

## Welcome screen and pictures

After signing in, teachers see a welcome screen with their name, **Continue**, *Skip this page next time* and *Use a different account*. The pictures in the app are kept in the `ART` list near the Tools code in `app.html` (hero, tool icons and empty-page pictures). An empty slot shows nothing, or the hoodie kids on the welcome screen.
