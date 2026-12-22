# workout-things

## Jump Coach

A 12-week coach for jumping higher and moving better in basketball, football, soccer and ultimate frisbee. It opens from the Home Screen of an iPhone like any other app, works without signal, and keeps your records on your phone.

**Open it:** https://imadahmad876-stack.github.io/workout-things/jump-coach/

Use Safari the first time. The page shows how to add it to your Home Screen. The address works once this repository is public and GitHub Pages is on (Settings, Pages, branch `main`, folder `/ (root)`).

### What is in here

| Folder | What it holds |
| --- | --- |
| `jump-coach` | The app, ready to use. It is built from `source`, so don't edit it by hand. |
| `source/coach` | The coach itself: screens, training plan, drills, jump tests. The same files run as a page in Claude. |
| `source/app` | What the iPhone app adds: icon, offline copy, install steps and the build script. |
| `source/tests` | Checks to run after a change. |

### Changing it

1. Edit the files in `source`.
2. Build the app: `python3 source/app/build.py` (needs Node and Playwright, which draw the icons).
3. Check it: `node --test source/tests/*.test.js`, then `node source/tests/flows.js` and the others in that folder. The ones in `webkit` use Safari's engine on Linux and need `webkit2gtk-driver` and `gir1.2-webkit2-4.1`.
4. Commit and push. Phones pick up the new version the next time the app is opened, and keep their records.

Records are tied to the app on each phone. Before you move the app to another address or remove it from a phone, save a backup in the app (Settings, Back up or move) and restore it afterwards.
