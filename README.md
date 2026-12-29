# ClassNest

Class points, seating plans, attendance, homework, checklists, notes and classroom tools for teachers.

ClassNest runs two ways from this repository:

| | Address | Sign-in | Where data is kept |
|---|---|---|---|
| **School version** (recommended) | Google Apps Script web app | School Google account | The school's ClassNest Drive folder, one private folder per teacher |
| **Offline version** | `https://redswastikaschool.github.io/ClassNest/` | None | Only in the browser on that device |

Every push to `main` updates both automatically.

## Teacher logins with Google Apps Script

Teachers open the web app address and are signed in with their school Google account. Only accounts in the school's Google Workspace can open it.
Each teacher's classes, attendance, homework, checklists, notes, PDFs and writing are saved in their own folder inside **ClassNest data** in the Drive of the account that deploys the script.
A teacher can only ever reach their own folder: the folder is chosen from the signed-in account, never from the page. Their backups and spreadsheet downloads go to a **Backups and exports** folder shared with them (Google Drive → Shared with me).

### One-time setup (about 20 minutes)
Use a school Google account that will stay with the school, ideally a shared admin account such as `classnest@…`. The data lives in its Drive.

1. Turn on the Apps Script API: <https://script.google.com/home/usersettings> → **Google Apps Script API** → On.
2. Create the project: <https://script.google.com> → **New project** → rename it **ClassNest**. Project Settings (gear) → copy the **Script ID**.
3. Give GitHub permission to publish. On a computer with Node.js installed, run:
   `npx @google/clasp@2.4.2 login`
   and sign in with the same school account. This creates a file called `.clasprc.json` in your home folder.
4. In this repository on GitHub: **Settings → Secrets and variables → Actions**
   - **New repository secret** `CLASPRC_JSON`: paste the whole contents of `.clasprc.json`. Never commit this file.
   - **Variables** tab → **New repository variable** `APPS_SCRIPT_ID`: the Script ID from step 2.
5. **Actions** tab → **Publish to Google Apps Script** → **Run workflow**. This copies ClassNest into the Apps Script project.
6. In the Apps Script editor: **Deploy → New deployment** → type **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone within** your school's domain
   - **Deploy**, then approve the permission screen (it asks for Drive, to save teachers' data).
   - Copy the **Web app URL** (this is the address to give teachers) and the **Deployment ID**.
7. Back on GitHub, add one more variable: `APPS_SCRIPT_DEPLOYMENT_ID` = the Deployment ID.

From now on, every change pushed to `main` updates the same web app address within about a minute.

**No Node.js?** You can do steps 3 to 5 by hand instead: in the Apps Script editor, paste `apps-script/Code.js` into `Code.gs`, add an HTML file named `index` and paste in the whole `index.html`, and in Project Settings tick *Show "appsscript.json"* and paste in `apps-script/appsscript.json`. Updates then also need pasting by hand.

### Good to know
- **Versions:** each automatic update creates an Apps Script version, and a project can keep up to 200. If publishing stops with a version error, delete old versions in the Apps Script editor (Project history).
- **If the deploying account leaves the school,** transfer ownership of the **ClassNest data** folder and the script first, or teachers' data goes with it.
- **Inside Apps Script, the microphone is blocked,** so the noise meter can't listen. Teachers can still tap the birds by hand. Full screen may also be unavailable.
- **Speed:** each save travels to Google Drive, so the first load of a large class can take a few seconds. The app keeps working with its local copy in the meantime.

## The offline version: where the data is kept
Everything stays inside the app, on the device and browser where it's used. Nothing is sent to a server or shared with anyone else.
That includes classes, students, points, attendance, homework, checklists, Notes PDFs and the writing on them.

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
