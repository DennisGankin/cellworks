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
