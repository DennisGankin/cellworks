# Cellworks visual style — "Petri Pop" + workstation tags

Reference picture: mock-ups A and D in `design/proposals.html` (open it in a browser). The shell (CSS, HUD, tags, tap card,
purchase bar) is already done in `css/style.css` and `js/engine.js`; this guide is for the **canvas art inside each level**.

## Look
- Bright, flat, friendly. **Light backgrounds** (default mint `D.C.bg1 → D.C.bg2`); a level may choose its own light backdrop
  (e.g. warm cream agar, pale pink tissue, pale lavender neuropil) — never dark.
- **Every shape = flat fill + ink outline.** Ink is `CG.INK` (#263238). Outline width ≈ 3 screen px for big bodies, 2–2.5 for
  small parts: use `D.ow(3)` / `2.5 * g.px` so it stays constant when zooming. Round joins and caps.
- No glow, no blur, no dark translucent glass, no vignette. At most a simple lighter highlight blob or a 2-stop gradient
  inside a body. Drop shadows are hard offsets in ink, not blurred.
- Colours come from the shared palette `CG.D.C` in `js/draw.js` (wall, membrane, cyto1/2, nucleus, nucleolus, chromatin, mito,
  mitoIn, er, golgi, vacuole, lysosome, ribo, mrna, protein, atp, glucose, pyruvate, aa, nadh, ions na/k/ca/cl, good/bad/warn…).
  Use those names; add a level-local colour only for something the palette lacks, in the same saturated-pastel family.
- Shapes, positions and sizes stay **biologically true and to scale**. This is a restyle, not a redraw of the biology.
- Motion should feel bouncy: a little squash/pop when something is made or delivered is welcome; keep it cheap.

## Text on the canvas
- `g.label(text,x,y,opts)` now defaults to ink text with a white halo. Remove light `color:` values that were chosen for the old
  dark background (or replace them with a dark, saturated colour). Use labels sparingly; fewer, shorter labels.
- `g.floatText` is drawn in the given colour with an ink outline, so pass bright saturated colours (`D.C.atp`, `D.C.good`, `#fff`).
- Screen-space panels a level draws itself (charts, scopes, legends): use `D.card(ctx,x,y,w,h)` (white, ink border, hard shadow),
  ink text in `CG.FONT`, palette colours for data. Keep them small and few.

## Layout the engine now provides
- The canvas is the whole screen. Floating HUD: resources top-left (first resource is the big counter), goal chip top-centre with
  a small bubble under it (shows the objective's `why`; keep `text` ≤ ~40 characters and `why` ≤ ~110), speed/codex top-right,
  purchase bar across the bottom, tap card bottom-left, drawers for goals/shop/info.
- `g.safe.top` / `g.safe.bottom` = pixels of canvas covered by the HUD at the top and bottom. The camera already centres the
  world in the free area. Use `g.safe` for anything you place in screen space; on desktop also keep clear of ~230 px at the
  top-left (resources) and ~260 px at the top-right (buttons). Phone = `g.W < 560`.
- **Workstation tags:** set `upgrade: '<shopItemId>'` on every station that a shop item upgrades or unlocks. The engine then draws a
  white tag under it ("short name · Lv n", progress bar from `st.progress`, green ↑ when affordable) and adds an Upgrade button to
  the tap card. Give those stations a `short` name of ≤ 12 characters. Do not draw your own label or progress ring for them.
  Stations without an upgrade keep a plain small label; set `noLabel` on minor/info-only ones so the screen stays calm
  (aim for ≤ 8 visible tags/labels at the default zoom, fewer on a phone).
- The first resource defined with `g.res.def` is shown as the big yellow counter — make it the spendable currency (ATP).
  Hide rarely-needed resources with `show:false` (≤ 4 visible is ideal).
- Ready markers, the guided-step spotlight, badges, the scale bar and tooltips are drawn by the engine.

## Do not change
- Biology text (info panels, codex, facts), mechanics, balance, objectives' logic. Shortening an objective `text`/`why` to fit the
  chip is fine if the meaning stays.
- Any file other than your level file.

## Interaction rule (when do I tap, when does it run?)
One rule for every machine in every level, so the player never has to guess:
- **Lv 1 = hand-run (✋).** One tap per run; the engine shows the yellow "!" when it is ready.
- **Automation is earned.** The upgrade that automates a machine stays locked until the player has run that part of the line by
  hand a few times (about 3–6 runs; lock text like "Run it by hand first (2/5)"). A tutorial objective asks for those runs.
- **Lv 2+ = automatic (⚙), but slow.** It keeps working without input at roughly half speed; **every tap hurries the work in
  progress** (e.g. +45 % of the job), with no cooldown. Higher levels run faster on their own, so tapping matters less late.
- Stations expose this to the engine: `mode(st,g) -> 'hand'|'auto'` (the tag shows ✋ or ⚙) and
  `canHurry(st,g) -> bool` (true while a tap would speed it up; the human test bot uses it). `ready()` stays for hand-run machines only.
- Say it once in the level intro, and note in the relevant "Game simplification" text that real enzymes never wait for a tap.
See `proc()` and `hurry()` in `js/levels/yeast.js` for the reference implementation.

## Tap honesty (every tap must make sense)
- The "!" marker (`ready()`) may be true **only** when a tap right now will do something. If the machine lacks an input, is busy,
  or runs by itself, `ready()` is false.
- Give every tappable station a `why(st,g)` that returns a short, specific reason when a tap would do nothing
  ("needs 2 ATP", "no bacterium in reach", "working…", "signal already sent"). The engine shows it next to a guided target that
  is blocked (instead of "Click!") and as the answer to a tap that had no effect.
- A guided objective must only `target` a machine the player can actually operate at that moment or very soon; never one that
  already runs by itself (the engine then hides the pointer) — retarget or drop the target when the step is being done automatically.
- Every tap must visibly answer: the engine adds a ripple; the machine should add its own float text / effect for the action
  ("−2 ATP", "+1 NAD⁺", "hurried!"). Use `g.tap(st)` semantics; `node tools/smoke.js <level> 4000 --audit` lists violations
  (READY-NO-EFFECT, NO-REASON, TARGET-BLOCKED, TARGET-AUTO). TARGET-BLOCKED with a clear `why` during a short animation is acceptable.
- Wording: the player **expresses genes**, they do not "buy" things.
