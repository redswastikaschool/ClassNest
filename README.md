# ClassNest

Class points, seating plans, attendance, homework, checklists, notes and classroom tools for teachers.

## Where the data is kept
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
