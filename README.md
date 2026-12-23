# workout-things

## Jump Coach

A 12-week coach for jumping higher and moving better in basketball, football, soccer and ultimate frisbee. It opens from the Home Screen of an iPhone like any other app, works without signal, and keeps your records on your phone.

**Open it:** https://imadahmad876-stack.github.io/workout-things/jump-coach/

Use Safari the first time. The page shows how to add it to your Home Screen. The address works while this repository is public and GitHub Pages is on (Settings, Pages, branch `main`, folder `/ (root)`).

### Garmin numbers

The app can bring in sleep, resting heart rate, HRV, steps, weight, calories from recorded workouts and calories eaten. They come by way of [Intervals.icu](https://intervals.icu/), a free site that Garmin can send its daily numbers to, because Garmin does not let web pages read from it. In the app: Settings, Connect your Garmin.

- The key you paste is kept on that phone only. It is never in a backup, and it only goes to Intervals.icu. Never put a key in this repository.
- Numbers you type yourself are kept over ones from the watch.
- Intervals.icu has no field for the calories burned over a whole day, so that number stays in Garmin Connect.

### Living room and posture

- **Living room:** on the Today screen, set "Where are you training?" to Living room. The day's session is rebuilt for about 6 by 6 feet (2 by 2 m) of floor and still counts in the plan. Ceiling height, height and jump decide which jumps are safe indoors, and a quiet setting takes out everything that thuds.
- **Posture:** two short routines that take turns, about three a week on any day. They never replace a planned session. Ear to wall is the measurement that goes with them. This is exercise, not treatment for pain.

### What is in here

| Folder | What it holds |
| --- | --- |
| `jump-coach` | The app, ready to use. It is built from `source`, so don't edit it by hand. |
| `source/coach` | The coach itself: screens, training plan, drills, jump tests. The same files run as a page in Claude. |
| `source/app` | What the iPhone app adds: icon, offline copy, install steps, the Garmin link and the build script. |
| `source/tests` | Checks to run after a change. |

### Changing it

1. Edit the files in `source`.
2. Build the app: `python3 source/app/build.py` (needs Node and Playwright, which draw the icons).
3. Check it: `node --test source/tests/*.test.js`, then `node source/tests/flows.js` and the others in that folder. The ones in `webkit` use Safari's engine on Linux and need `webkit2gtk-driver` and `gir1.2-webkit2-4.1`.
4. Commit and push. Phones pick up the new version the next time the app is opened, and keep their records.

Records are tied to the app on each phone. Before you move the app to another address or remove it from a phone, save a backup in the app (Settings, Back up or move) and restore it afterwards.

## As Advertised

The three-lane army game from the mobile ads, as an actual game. It has no ads, no purchases and no sign-in. It lives in `as-advertised` and has nothing to do with Jump Coach except the address.

**Open it:** https://imadahmad876-stack.github.io/workout-things/as-advertised/ (once this folder is on `main`). To install it, use Share, Add to Home Screen on iPhone, or the browser menu, Install app on Android. After that it opens without signal.

- **Left lane:** walk through +1, +5 and bigger gates to add troops. Shooting a gate raises its number, and can turn a red one blue.
- **Middle lane:** enemies, with a boss at the end of every stage. Whatever reaches your line runs at your squad.
- **Right lane:** shoot a crate down to 0 to unlock what is on top of it.

Milestones carry over between games. Each unlocks a starting bonus, and you choose which to bring: one at first, two after 4 milestones, three after 8. Six very hard ones unlock legends, powers that change how the game plays, one at a time in their own slot.

| File | What it holds |
| --- | --- |
| `js/milestones.js` | The milestones and their bonuses. Progress is saved by id, so keep the ids. |
| `js/sim.js` | All the rules and numbers, with no drawing. |
| `js/view.js` | The 3D world and the labels. |
| `js/main.js` | Touch controls, menus, checkpoints. |
| `js/bot.js` | The player behind the title screen, also used to test the balance. |
| `tests/balance.mjs` | Bots play full runs. `tests/milestones.test.mjs` checks milestones. Run `node as-advertised/tests/balance.mjs` after changing numbers. |

There is no build step. If you add a file, list it in `sw.js` so it works offline.
