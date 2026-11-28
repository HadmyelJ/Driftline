# Driftline

A mobile-first idle game about a mining claim in the asteroid belt. Tap a rock for ore, spend it on a sharper drill and on drones that keep digging while the tab is closed, and refine ore into credits. Credits open richer claims. The seam on a claim multiplies everything you cut there.

It is built to be played in a phone browser, in portrait, and it also lays out as a console on a wide screen. The production build is a Progressive Web App: Chrome and Android can install it, and on iPhone you use Share → Add to Home Screen. After the first load it keeps working offline, and the claim is saved in the browser.

## Play locally

You need Node 22 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:4317 . The dev server is fixed to that port so it does not collide with other apps.

`npm test` runs the rules tests (formatting, purchases, the refinery, offline math, saves, and a pacing check).

`npm run sim` prints how fast a focused player, tapping twice a second and buying the highlighted goal, reaches each milestone. That is the loop to re-run after you change a number in the balance file.

```bash
npm run build
npm run preview
```

`build` typechecks, then writes `dist/` with a service worker and a web app manifest. `preview` serves that build at http://localhost:4329 . Install-to-home-screen uses this build. The dev server also registers a service worker so you can try install from `npm run dev`.

A push to `main` on GitHub runs `.github/workflows/pages.yml`, which builds with `VITE_BASE=/Driftline/` and deploys to [https://hadmyelj.github.io/Driftline/](https://hadmyelj.github.io/Driftline/). The Pages path matches the repository name and is case-sensitive, so `https://hadmyelj.github.io/driftline/` is a different URL and does not serve this site. Leave `VITE_BASE` unset to keep root paths (`/assets`, `/sw.js`) for any host that serves the folder at the domain root.

While the dev server is running, `http://localhost:4317/?offline=2h` pretends you were away for two hours and shows the welcome-back summary. `45m`, `30s`, and `8h` work too. The production build ignores the parameter.

## Where things live

If you know Python, read the project as a small program with a constants module, pure functions, and a screen that only displays them.

| File | What it is |
| --- | --- |
| `src/config/balance.ts` | Every number, name, and blurb. Start here. |
| `src/game/economy.ts` | Pure rules. Costs, yields, buying, and what a stretch of time produces. No DOM. |
| `src/game/offline.ts` | Time away, including the 8 hour cap and the welcome-back summary. |
| `src/game/save.ts` | The JSON save in `localStorage`. |
| `src/game/store.ts` | The live claim: load, tick, buy, save. |
| `src/game/copy.ts` | The short sentences on the cards. |
| `src/game/format.ts` | `1.5K`, `2.4M`, `3h 14m`. |
| `src/ui/view.ts` | Draws the screen and turns taps into `mine()` and `buy()` calls. |
| `src/style.css` | Layout. Phone is the default. Wide screens switch at 900px, and short landscape phones do too. |
| `tests/` | The rules, without a browser. |

Nothing in `src/ui/` decides a price. If a number looks wrong, change `balance.ts` or the formula in `economy.ts`.

## How a second of play works

About ten times a second, while the tab is visible, `store.ts` calls `catchUp()`. That asks `project()` how much ore the drones dug and how much the refinery burned, then adds the result to the hold.

`project()` does not change the claim. Drones add ore at rate `P`. The refinery wants to burn ore at rate `C`.

- If the refinery is off, the hold grows by `P`.
- If `P >= C`, the hold grows by `P - C` and credits grow by `C` times the credit ratio.
- If the refinery is hungry and the hold runs dry, it burns the stockpile, then only what the drones are still digging. The hold ends at zero.

Taps are separate. A tap adds `orePerTap()` immediately.

When the tab is hidden, the clock stops. Coming back runs `catchUp()` once for the whole gap, capped at 8 hours (`timing.offlineCapHours`). If you were away at least 20 seconds and the drones or the refinery actually did something, the welcome-back card explains the haul. The ore and credits are already in the hold. "Keep working" only dismisses the card.

The claim is written to `localStorage` on a purchase, when the tab hides, and every few seconds. Taps are not written one by one. Closing the tab still keeps them, because the hide event saves.

Scrap this claim is on the Survey tab. It deletes the save and starts over. Sound on/off is a separate key, so a reset does not change it.

## Later systems

- **Rebirth** (Bureau) clears the run and banks embers. Each ember is a permanent ore and credit multiplier. The preview shows the gain before you commit.
- **Crew** are hired with credits and reset on rebirth. Mira buffs taps, Jun buffs drones, Imani buffs the refinery, Soren makes random events stronger and longer.
- **Events** (meteor shower, rich vein, solar flare) start on their own after the claim has been open a little while.
- **Badges** pay a one-time reward the moment you meet them. The daily locker uses a streak; miss a UTC day and it starts over.
- **Sound** is synthesized in the browser. The header button mutes everything. Bureau has separate effect and music sliders. The choice is saved with the claim.
- Old saves (version 1) still load. New fields start empty.

The journey past Eros is Hygiea, Interamnia, Europa, Io, Titan, then Triton. `npm run sim` prints when a focused two-tap player reaches each one.

## Balance

All of the curves are in `src/config/balance.ts`.

A purchase costs `baseCost * costGrowth ** level`. Level starts at 0, so the first one costs exactly `baseCost`.

- **Drill** multiplies ore per tap.
- **Drones** add ore per second. They are what earns anything while you are away.
- **Refinery** burns ore into credits. Higher lines burn faster. If the drones cannot feed it, the rate in the header goes negative and the hold shrinks.
- **Overclock** multiplies drone output. Raise it before you leave.
- **Catalyst** adds credits per ore burned.
- **Colony core** multiplies every ore source, taps included.

A claim's `yield` multiplies tap ore and drone ore. Credit quality is `sqrt(yield)`, so a ×4 seam mints twice the credits per ore the refinery burns. Richer rock is better feed, not a third currency.

Credit works stay locked until the refinery has been built. The highlighted card and the bar under the rock are `nextGoal()` in `economy.ts`: drill, then a drone, then the refinery, then drones again if the refinery is starving, then the next locked claim.

## Add a claim

Add one object to the `bodies` array in `balance.ts`:

```ts
{
  id: 'hygiea',
  name: 'Hygiea Shelf',
  sector: 'Outer belt',
  yield: 8,
  cost: 120,       // credits. 0 would make it free, like Ceres.
  hue: 140,        // paint for the generated rock
  blurb: 'Pale stone. The drones come back dusty.',
}
```

The claims tab, the save loader, and the seam math pick it up. Old saves keep their unlocked list. The new rock shows up locked. You do not have to touch the screen code.

`id` must stay a simple word. It is stored in the save.

## Add an upgrade

This is a small code change, not only a new row, because each upgrade's effect is a formula.

1. Add the id to `upgradeOrder` in `balance.ts`, a `curves` entry (`baseCost`, `costGrowth`, and whatever the formula needs), and a `upgrades` entry (name, blurb, `currency`).
2. Use that curve in the matching function in `economy.ts` (`orePerTap`, `oreProductionPerSec`, `refineryDemandPerSec`, or `creditsPerOre`).
3. Add a line in `levelLabel` and `upgradeEffect` in `copy.ts`.
4. Add an icon in `src/ui/icons.ts`. TypeScript will complain until the icon exists.

The card list is generated from `upgradeOrder`, so the new upgrade appears on its own. A missing level in an old save loads as 0.

## Save file

The key is `driftline-save-v1`. The value is JSON, `version: 1`. Worth knowing:

- Garbage, or a newer version number, starts a fresh claim and shows a one-line note. It does not try to guess.
- Unknown claim ids are dropped. Missing upgrade levels become 0. That is what lets you add an upgrade without wiping players.
- `lastTick` is when the claim was last simulated. A timestamp in the far future is ignored, so a clock jump cannot mint ore.

## Home screen

The manifest and service worker come from `vite-plugin-pwa` in `vite.config.ts`. Icons are generated PNGs in `public/icons/`, drawn by `scripts/make_icons.py` (standard library only). Run `npm run icons` after you change that script.

On Android, Chrome fires an install prompt and Driftline shows an Install button. On iPhone there is no prompt. The Survey tab says to use Share → Add to Home Screen. Either way the claim stays in that browser's storage. It is not an account.

## Regenerate the app icon

```bash
python3 scripts/make_icons.py
```
