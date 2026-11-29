# Foundry e2e harness

Runs scenarios in real Foundry, on v14 by default (`--versions` takes others): each version is launched on a fresh copy of a world with a copy of a system build, a GM and a player join with headless Chromium (playwright-core), and each scenario's step log is printed, with its assertions. With `--compare`, the same scenarios run on another git ref's build too, and the steps that differ are listed.

It needs licensed Foundry installs, so it never runs in CI. It backs the "Testing a change" rule of [`docs/agents/code-style.md`](../docs/agents/code-style.md): a Foundry-dependent PR adds or extends its domain's scenario with `expect` steps, and `pnpm e2e:all` is the release gate of [`docs/agents/releasing.md`](../docs/agents/releasing.md).

## Setup

Licensed installs, data dirs and worlds stay outside the repo. Give them in `e2e/.env` (ignored by git), or in the environment, which wins. A git worktree without an `e2e/.env` of its own loads the main checkout's, found through `git rev-parse --git-common-dir`, so a run works from any worktree:

```sh
# For v14, the default: the Node binary it runs on, Foundry's main.js, a data dir holding Config/license.json and the world.
# Another version's E2E_V<n>_* variables are only needed to run it with --versions.
E2E_V14_NODE=/path/to/node24/bin/node
E2E_V14_FOUNDRY=/path/to/foundryvtt-14/main.js
E2E_V14_DATA=/path/to/foundrydata-14
E2E_V14_WORLD=my-world

# Optional
E2E_CHROMIUM=/path/to/chrome-headless-shell  # default: Playwright's download (pnpm exec playwright-core install chromium-headless-shell)
E2E_ANGLE=vulkan                             # draws on the GPU (vulkan or gl-egl); default: SwiftShader, on the CPU (Canvas)
E2E_GM_USER=Gamemaster                       # a GM user without password
E2E_PLAYER_USER=Player                       # created by the GM when the world lacks it
E2E_PORT=30100                               # the lowest port the pool takes (see The pool of launches)
E2E_LAUNCHES=8                               # the Foundry launches that run at once (--launches wins)
E2E_WORK_DIR=/tmp/genesys-e2e                # default: genesys-e2e in the system's temp dir
```

Foundry v14 needs Node 24. A run takes the versions of `--versions`, `14` by default, and needs the `E2E_V<n>_*` variables of each.

The harness only reads the installs and data dirs: each launch copies the licence and the world into `E2E_WORK_DIR/runs/<checkout>/launch-<i>/`, `<checkout>` being the checkout's folder name and a hash of its path. The world needs a scene, or the first combat setup creates one. Several Foundry servers run on one licence at once, which its terms allow while only the licence owner reaches them.

Runs from several worktrees go on side by side, on one install and data dir per version: each takes its own ports and its own folders under `E2E_WORK_DIR`, and they share the cache of builds and baselines. Two runs from the same checkout would share its `dist`: the second refuses to start while the first goes on.

## Running

```sh
pnpm e2e:all                                                  # the suite: every e2e/scenarios/*.ts, on v14
pnpm e2e e2e/scenarios/combat.ts                              # builds the working tree, runs one scenario on v14
pnpm e2e e2e/scenarios/combat.ts --part claims,noGM           # only those parts of the scenario, after its setup
pnpm e2e e2e/scenarios/combat.ts --compare origin/main        # also on origin/main's build, then the differing steps
pnpm e2e path/to/scenario.ts --versions 14 --dist path/to/dist # an existing build, on v14
pnpm e2e e2e/scenarios/combat.ts --verbose                    # prints every step's value, as the saved step logs hold them
pnpm e2e:all --launches 1                                     # the slices one after the other, on one launch
```

-   `pnpm e2e` takes scenario files and folders, a folder standing for its `.ts` files, and runs them on a [pool of launches](#the-pool-of-launches): every version and build at once, a long scenario split into slices of its parts. Each scenario runs with newly joined clients and from its own setup, on a world other scenarios may have run on before. A scenario exporting `isolated = true` gets a fresh world of its own.
-   `--part a,b` runs only the [parts](#parts) given, of a single scenario file: its setup and the steps outside parts run, the other parts are skipped. The run fails at the end of the scenario when a name given met no part, its message listing the parts the scenario has.
-   `--compare <ref>` builds the ref once per commit, from `git archive`, in `E2E_WORK_DIR/builds/`. Compare against `origin/main`: a local `main` may lag behind. The run stops, before building anything, when HEAD lacks commits of the ref, as their changes would show as differences: it says how many, and to merge the ref into the branch or compare against `git merge-base HEAD <ref>`.
-   The ref's step logs are cached per part in `E2E_WORK_DIR/baselines/<commit>/v<version>/<scenario>/<hash>.json`, the hash covering the scenario file, every `.ts` of its folder of parts (`e2e/scenarios/<scenario>/`, its `shared.ts` included) and every `e2e/*.ts` but the unit tests: a comparison runs the ref only for the parts its cache lacks, and launches nothing for it, nor builds it, when the cache holds them all, so a whole run fills the cache for every `--part` run after it. The run says which parts came from the cache, and its summary marks a build whose steps did. Editing the scenario, one of its parts or the harness starts a new cache; a run an error stopped is never cached; `--fresh` ignores the cache and overwrites it with this run's parts alone. The differing steps are those outside parts and those of the parts both builds ran.
-   Each step prints as `[v14 head] <step>`, `[v14 head <scenario>] …` when several scenarios run. A passed assertion ends with `✓`; a value of up to 120 characters (an `e2e.log`) prints in full; a longer one (a combat state) prints only the client errors it holds, which fail no assertion. A failed step starts with `FAILED` and prints its value and the value expected. `--verbose` prints every value. The step logs are saved in full as JSON in `E2E_WORK_DIR/results/<checkout>/<scenario>/`, and the `server.log` of each launch's last world in `E2E_WORK_DIR/runs/<checkout>/launch-<i>/`: the run prints both folders as it starts and ends.
-   A launch stops at once when Foundry refuses the world, as when the system's `compatibility` excludes that version. A client's join stops when the system didn't load, as when its module throws on a global that version removed: its message quotes the page's first error.
-   The run ends with a summary per version and build: its assertion count, each scenario's time (with `--part` or `--verbose`, each part's, and the time outside parts), then each failed assertion with both values, and each scenario an error stopped (a `FATAL` step). The times add up the steps' `ms`, which the step logs hold with each step's `part`, so a scenario's time is the work it took on all its slices. The run's wall time comes last.
-   The exit code is 1 when an assertion failed on the working tree's build, or an error stopped a scenario on any build. An assertion failing on the build compared against doesn't count: it may lack the change under test.
-   The build compiles the packs to LevelDB, which every version reads. A ref older than that (#248) shipped a NeDB pack, which Foundry v13 and later can't read, so it can't be compared.

### The pool of launches

A run hands its work to a pool of `--launches` Foundry launches (`E2E_LAUNCHES`, 8 by default), shared by every version and build, those of a `--compare` included. Each launch takes about 1.4 GB of memory at its peak (its Foundry server and its pages) and little CPU: memory bounds the pool. One headless Chromium serves them all.

-   A run claims `--launches` ports in a row, the first range from `E2E_PORT` (30100 by default) that no other run claimed. A port that something listens on without a claim, as a Foundry server a stopped run left does, stops the run: stop that server (`ss -ltnp`), or set `E2E_PORT` above it. Launch `i` listens on the range's first port plus `i`, with its data dir in `E2E_WORK_DIR/runs/<checkout>/launch-<i>/`. The claims are files of the system's temp dir (`genesys-e2e-ports/<port>.<pid>`), given up when the run ends; a run killed leaves them, and the next run takes them over once its process is gone.
-   The pool takes slices: a scenario's setup and a range of the parts the run selects, in their order, as `--part` runs them. A scenario longer than its share of the work (the run's estimated work divided by the launches, never below the longest part) splits into ranges balanced on the parts' durations; the last range runs to the scenario's last part, so that a part added since the previous run runs too. The other scenarios make one slice each, and an isolated scenario is always one slice, on a fresh world. Slices are handed out longest first.
-   The durations come from the `ms` of the step log the same scenario, version and build left in `E2E_WORK_DIR/results/` last time, from any checkout, so that a new worktree's first run is sliced too: a selected part that log lacks counts as the scenario's mean part, a scenario without one as the other scenarios' mean. They only size and order the slices, and estimate the run's time, never decide an outcome.
-   The run prints its estimated time before its first launch (`Estimated time: about 12 min`), then a line a minute: `Progress: 3/10 scenarios done, 6 min elapsed, about 5 min left`, a scenario counting once per version and build. To tell how far a run is, read its last `Progress:` line. The estimate leaves out the launches' starts and the clients' joins, so it falls a little short.
-   A launch keeps its Foundry server and world while its next slice runs on the same version and build, as scenarios share a world: it takes the longest slice left on its world, else the longest left. It starts a fresh copy of the world for another version or build, for an isolated scenario, and after a slice an error stopped. Two slices of one scenario may run on the same world, one after the other: a scenario's setup deletes what it created before.
-   A scenario's step log is put back together in the order of its parts, whatever order its slices finished in: each part's steps from the slice that ran it, and the steps outside parts once, from the slice of its first part, each after the part it followed (a step outside parts records it as `afterPart`). A check outside parts that failed in another slice, as one that no compatibility warning was logged, takes the place of the first slice's. The comparison, the cache and the checklists' step links read the log as before.
-   A launch that fails to start, or an error that stops a slice, fails only that slice's parts with a `FATAL` step; the scenario's other slices are kept, and the pool goes on.
-   Each line of the output names its version and build, and its scenario when several run; the lines of the launches interleave, and the summary comes once all are done.
-   `--launches 1` runs every scenario whole, one after the other: the sequential reference.

## The suite

`e2e/scenarios/` holds one scenario per domain, each covering the items of the release's test checklist it can prove: `combat`, `dicePrompt`, `inventory`, `character`, `vehicle`, `adversaries`, `migrations` (isolated: it needs a pristine world), `sheets`, `routePrefix` (isolated: its Foundry serves the world under a route prefix) and `accessibility`, which logs what axe-core finds on each tab of each sheet type and on each prompt, in both Styles, for the front-end plan of #534, asserts the rules its slices fixed (no button without a name, #574), runs an action of each actor sheet type and of an item sheet from the keyboard, checks that a click with the mouse leaves the keyboard to Foundry's keybindings, checks the headings each tab starts its sections with (#584), rolls each kind of row's check from its name and opens its sheet from its icon, from the keyboard (#578), opens each kind of row's ⋮ menu from the keyboard, its entries in their order (#577), checks that each counter's − and + show whole, in both Styles (#622), and show where the mouse goes, straight from outside the counter, while the field a − reaches over keeps a click beside it (#645), asserts that no field or select lacks a label and no prompt has a target under 24 px, and answers and cancels each prompt from the keyboard alone (#581). A checklist item an `expect` step proves is ticked with a link to it: `e2e/scenarios/combat.ts › step "#59 A1 the turn stays on Hero:-1, with no turn event"`.

A Foundry-dependent change adds or extends its domain's scenario, rather than keeping a one-off scenario out of the repo. Every `.ts` file directly in `e2e/scenarios/` is a scenario (its parts may live in a folder of its name, see [Parts](#parts)): helpers shared by several scenarios go in `e2e/`, and those that run in the page in `window.e2e` ([`page.ts`](page.ts)).

## The README's screenshots

[`showcase/readme.ts`](showcase/readme.ts) builds a demo world set in Realms of Terrinoth ([`showcase/demoWorld.ts`](showcase/demoWorld.ts): a character built on his sheet from his Archetype and Career, a Minion group, a Rival, a vehicle) on a fresh world, then saves each sheet's window as a PNG, on v14, in the default Style and the light interface, and the character's Skills tab again in the Terrinoth Style and in the dark interface. It is shaped like a scenario but sits outside `e2e/scenarios/`, so `pnpm e2e:all` never runs it. Retake the screenshots with:

```sh
SHOWCASE_OUT=/tmp/showcase pnpm e2e e2e/showcase/readme.ts
```

It writes the PNGs to `SHOWCASE_OUT`, never to `screenshots/`: look at each one before copying it there. The portraits it uploads are public domain or CC0 images from Wikimedia Commons, credited in [`showcase/portraits/CREDITS.md`](showcase/portraits/CREDITS.md); a new one gets its line there.

[`showcase/rollCard.ts`](showcase/rollCard.ts) rolls a check of every die type from the Dice Roller, on fixed faces of one symbol and of two, and saves its chat card as `roll-card-light.png` and `roll-card-dark.png`, to look at the dice and the summary after a change to their styles: `SHOWCASE_OUT=/tmp/showcase pnpm e2e e2e/showcase/rollCard.ts`. The `diceCardGeometry` part of `dicePrompt` measures the same card: each face's ink centred on its die's within 1 px (a lone Advantage or Threat its optical lift higher) and 1.5 px or more inside it, the summary's rows evenly spaced, in both interfaces.

## Writing a scenario

A scenario is a TypeScript file exporting `run`, `isolated = true` when it must not share its world, `needsCanvas = true` when it uses tokens on the canvas ([Canvas](#canvas)), and `routePrefix` when an isolated scenario's Foundry serves the world under a path, as behind a reverse proxy (`'e2e'` serves it at `/e2e/`, through the `routePrefix` of its data dir's `Config/options.json`).

```ts
import type { ScenarioContext } from '../scenario.ts';

export async function run(e2e: ScenarioContext) {
	const player = await e2e.player();
	await e2e.setUpCombat({
		combatants: [
			{ name: 'Hero', type: 'character', owner: e2e.playerUser },
			{ name: 'Boss', type: 'rival', initiative: 2 },
		],
		turnOn: 'Boss:-1',
	});
	await e2e.step('before');
	const added = await e2e.step('#57 A1 GM adds an extra slot for Hero', () => e2e.gm.evaluate(() => window.e2e.addExtraSlotFor('Hero')));
	e2e.expect('#57 A1 the turn stays on Boss', added[e2e.playerUser]?.current, 'Boss:-1');
	await e2e.step('GM ends the turn', () => e2e.gm.evaluate(() => game.combat.nextTurn()));
	await player.reload();
	await e2e.step('player reloaded');
}
```

`ScenarioContext` ([`scenario.ts`](scenario.ts)):

-   `gm`, `player()`: clients joined as the GM and the player. `client.evaluate(fn, arg)` runs `fn` in the page; `client.reload()` reloads it as a client joining late; `client.page` is the Playwright page.
-   `assistantGM()`: a client joined as a second GM, the user `E2E Assistant GM`, whom the GM creates with the Assistant role and an id lower than any random one when the world lacks it: for the operations only one GM must handle, which the Gamemaster must win by role alone.
-   `secondPlayer()`: a client joined as a second player, the user `E2E Second Player`, whom the GM creates when the world lacks it: for what two players do at once.
-   `client.leave()` closes the client's page, so that its user is no longer connected (a game with no GM online), and `client.join()` brings it back in a new page. Steps skip a client that left; evaluating in its page, or `setUpCombat` while the GM is away, stops the scenario with an error.
-   `client.fixDice(dice)` makes the next dice rolled in that page land on chosen faces, until the end of the step: `{ face: 3, faces: 8 }` is the third face of an Ability die, in the order of `src/dice/DieFaces.ts`. Fixing dice for another die type logs an error in the page, and a setup or a step's end makes the dice random again: fix them right before the roll. Fix dice only when a roll's result is under test: a scenario asserts a dice pool (the prompt's state, the Roll formula, the listed Pool Modifications) without needing its result.
-   `client.axe(selector, rules?)` checks the element a selector finds in that page with [axe-core](https://github.com/dequelabs/axe-core), against WCAG 2.2 AA or only the rules given, and returns its violations: for each rule, `<rule> (<impact>)`, how many elements of each kind violate it, then as `<rule> (needs review)` those axe-core couldn't decide on (a contrast over a background image), but for what lies around the window (the elements under it, the viewport), which changes from one run to the next, a kind being an element's tag and classes after its parent's (`div.name > a`), which stay the same from one run to the next where ids don't. Log them with `log`, or assert the rules a change fixes with `expect`.
-   `client.glyphNames(selector)` reads each element a selector finds holding glyphs of the dice and symbols, in the order of the page: its text, its name as an image to a screen reader (from Playwright's accessibility snapshot, null when it is no image), and the tooltip Foundry shows on hovering it (null without one). The snapshot holds only what shows: show a sidebar tab or a window before reading it.
-   `setUpCombat(setup)`: as the GM, deletes every combat and the previous setup's actors, then creates the combatants (actors and tokens named `E2E <name>`), their extra slots and the combat, starts it and puts the turn on a slot.
-   `step(name, action?)`: runs the action, waits for every client to settle (see [How steps wait](#how-steps-wait)), then logs each connected client's combat state with the turn events, notifications and errors since the previous step, and returns the states by user name.
-   `expect(name, actual, expected)`: logs an assertion as a step holding both values. Deep equality, strict on types and missing keys: compare a plain object built in the page with `evaluate`. A failed assertion doesn't stop the scenario.
-   `settle()`: waits for every connected client to settle, for a Node-side wait between two actions outside a step.
-   `log(name, value)`: logs anything else.
-   `part(name, fn)`: runs `fn`, a [part](#parts) of the scenario, unless `--part` leaves it out.
-   Step names are unique within a scenario: a comparison matches the steps of two runs by name, and a checklist item links its step by name.
-   `version`: the Foundry generation, for the rare step that differs.

A step that proves an item of the test checklist is named `#<section> <code> <description>`: `<section>` is the number of the checklist section that holds the item (`## #57 …`), and `<code>` a letter and a number, which an action and the `expect` steps checking it share, as `#57 A1` above. An item of several sections links the step from each, and the step takes the section of the part of the scenario it sits in, the section its `§#<n>` comment names first. An action whose result its `expect` steps check may carry the section alone, `#53 GM leaves`, when no single code fits it. A step that proves no item, such as a setup, a teardown or a state dump, keeps a free label: `before`, `player reloaded`.

In the page, `window.e2e` ([`page.ts`](page.ts)) holds `combatState()`, `slotId(combatant, extraSlot)`, `name(text)` (combatant ids replaced by names), `addExtraSlotFor(combatant)`, `fixDice(dice)`, and the recorded `events` (`combatTurnChange`, `_onStartTurn`, `_onEndTurn`) and `notifications`. Slots are named `<combatant>:<extra slot index>`, `-1` for the combatant's own slot.

It also holds the helpers the scenarios' own page helpers share: `settle` and `idleFor` (see below), `sleep`, `waitFor`, `text`, `unprefixed`, `isSetUp`, `deleteSetUp` and `closeSetUp` for the documents named `E2E …` and their windows, `actor`, `token`, `target`, `setOwnership` (gives a user a permission level on an actor: the user by their name, or `default` for every user, and the level by its name, `NONE`, `LIMITED`, `OBSERVER` or `OWNER`, or `INHERIT` for none of its own), `htmlOf`, `render` (renders a window unless it is, and returns its element once it shows what the scenario needs), `apps` (the open applications of a CSS class), `dragStart` and `drop`, `ensureScene`, `createCompendium`, `settings` and `setSettings`, `recordNotifications`, `answerConfirm` (reads and answers a yes-or-no dialog, AppV1 or ApplicationV2, or gives null when none opens), the Dice Prompt's `poolPreview` and `poolModification`, for a counter (`Counter.vue`) `counterNamed` (finds it by its spin button's name), `counterState` (its spin button's name, value, bounds and words, and its buttons), `counterValue` (the value it shows), `clickCounter` (clicks its − or +, which show on hover) and `typeInCounter` (types a value and presses Enter), `showTab` (shows a tab of an actor's sheet), `effectsView` (a sheet's Effects view, by its element or its window, for `render` to wait for), `effectRows` (the rows of a sheet's Effects tab, with their section), `toggleEffect` (clicks a row's on/off toggle and waits for the row to show the change), `editEffect` (runs Edit from a row's ⋮ menu), `rowMenu` (opens a row's ⋮ menu, gives its entries, and runs one by its label or icon, or closes it) and `hasRowMenu` (whether a row shows a ⋮, #577) and `addEffect` (clicks a section's Add button), and for an expandable description `chevron` and `clickChevron` (the chevron of a row of the Combat or Talents tab, which opens and closes it) and `descriptionBox` (it as laid out: its height, what it cuts off, whether its last element shows, its transition, and its last element's visibility, which Tab follows). Node-side, [`descriptions.ts`](descriptions.ts) holds a long description, what a shown or closed one is expected to read, and the chevron of each. A scenario installs its own helpers with `client.evaluate(install…)`, a function that takes the shared ones from `window.e2e`, installed before the scenario runs.

Scenarios in the suite share a world: each starts from its own setup (`setUpCombat`, or deleting what it created before, named `E2E …`), whatever the scenarios before it left.

Pitfalls:

-   Playwright sends the source of an evaluated function to the page: it can't use the scenario's variables. Pass them as the argument.
-   The Foundry globals are untyped in the harness ([`foundry.d.ts`](foundry.d.ts)), since one scenario runs on both versions.

### Parts

A scenario longer than a minute or so splits into parts, so that a change to one section replays only it: `run` does the setup every part shares, then calls each part through `e2e.part`, and keeps its `finally`.

```ts
export async function run(e2e: ScenarioContext) {
	await e2e.gm.evaluate(installVehicleHelpers);
	await e2e.part('crewDrops', () => crewDrops(e2e));
	await e2e.part('crewRolls', () => crewRolls(e2e));
}
```

-   <a id="where-a-part-lives"></a>Where a part lives: a scenario that grew large (`dicePrompt`, `sheets`, `character`) keeps in `e2e/scenarios/<scenario>.ts` only its setup and one `part` line per part, in the order the parts run, and holds each part in `e2e/scenarios/<scenario>/<part>.ts`, so that two changes adding parts or steps to different sections don't touch the same file. Only the `.ts` files directly in `e2e/scenarios/` are scenarios: the runner reads no subfolder, so `--part` and the results keep the scenario's name. What `run` builds on the clients for its parts (the closures `opened`, `click`, …) goes to them in a context object, `<Scenario>Context`, which a part's function destructures at its top, so that its body reads as it did inline; what the scenario declares between two parts, a part that needs it takes as an argument. The context's type, the types and page-side helpers (`install…Helpers`) several parts use, and the shared constants live in `<scenario>/shared.ts`; what only one part uses stays in its file. A new part is a new file, a function exporting its steps (`<part>Part`, or the part's name in `character`), and a `part` line in `run`; a helper a new part needs from `run`'s setup is added to the context and its type.
-   A part is named after its function, and its name is unique in its scenario: a part met twice stops the scenario. Parts don't nest.
-   A part depends on no other: it sets up what it needs on top of the scenario's setup, and passes when it runs alone (`--part <name>`). Sections that need the state another left are one part with it.
-   A part starts with the clients' recorded turn events and notifications cleared, and ends by logging the client errors its work gave after its last step (an `expect` checking a refusal), when there are any, in an entry of its own: `<part>: errors after its last step`, under the `<user> errors` keys of a step's value. So its first step logs the same alone and after other parts.
-   A part is met on every version, so that `--part` finds it on both: a section for one version only checks `e2e.version` inside its part.
-   The steps a part logs carry its name in the step log (`part`), and each step its duration (`ms`: from the previous step's log, or its part's start, to its own log; a part's last step also counts the part's work after it, or its late errors' entry does when there is one, so that its steps add up to its time). A scenario's time leaves out its work after its last step (its `finally`). Step names stay unique across the whole scenario, so that the checklists' links hold.

## How steps wait

Every page records its activity: each hook Foundry or the system calls, each socket message it sends or receives, the socket requests and fetches awaiting their answer, and the CSS transitions and animations running, but the endless ones (a sheet's rows move and leave through Vue transitions of 0.5 s). Every document change, render and roll calls hooks, and every change between clients goes through the socket, so a client that has done none of this for 300 ms has finished the work an action started, the updates other clients' hooks made in turn included (the GM restoring the turn).

-   A step's action is followed by a wait until every connected client has been idle for 300 ms at once, counted from the end of the action; so are `setUpCombat` and `settle()`. A client still busy after 15 s is left to its work, and the next step logs `e2e: still busy after 15000 ms` among its errors.
-   In the page, `window.e2e.settle()` waits the same way for that page alone, and logs an error after 15 s: after a click, a drop or a submit whose work has no element or value to wait for. When there is one (a window rendered or closed, a row shown, a value written), wait for it with `waitFor`. A joining client settles once its game is ready.
-   A fixed `sleep` stays only where a duration is under test. A debounce or a timer longer than 300 ms in the system, or a Worker's answer, is not activity: what follows it needs a `waitFor`.

## Canvas

Headless Chromium draws Foundry's WebGL canvas without a GPU, which takes most of the run's CPU: on a machine with one, `E2E_ANGLE=vulkan` (or `gl-egl`) draws on it instead. A scenario's clients join in Foundry's no-canvas mode (the `core.noCanvas` client setting): they view the scene without drawing it, and `canvas.scene`, `canvas.tokens` and the token HUD don't exist. A scenario exporting `needsCanvas = true` keeps the canvas, at Foundry's lowest frame rate (`core.maxFPS`, 10): `combat` (controlled and hovered tokens), `dicePrompt` (controlled and targeted tokens, the targeted vehicle checks of #201), `adversaries` (a token's bars in its HUD), and `inventory` and `vehicle`, which delete tokens: Foundry v13 throws in no-canvas mode when a token is deleted, its `CanvasDocument#_onDelete` reading the clipboard of a layer that doesn't exist. `character`, `sheets`, `migrations`, `routePrefix` and `accessibility` run without it; the page helpers reach the viewed scene through `game.scenes.viewed` there.
