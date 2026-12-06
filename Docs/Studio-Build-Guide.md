# CURSED DUEL: 1v1 — Craftland Studio (PC) Build & Publish Guide

Step-by-step from this repo to a **published map code**. Everything in §3–§10 runs inside
**Craftland Studio** (your PC, project `main.gproj`, version `1.19.4689915`).
This guide pairs with `Docs/JJK-Cursed-Duel-1v1-Design.md` (the design bible).

> Editor state can only change **inside Studio** — this Linux sandbox has no
> `Temp/UGCLanguage/` (git-ignored) and `fcconfig.json` points at a Windows `fccompile.exe`.
> Asset registration, `.eca` visual scripts, scene entities, UI widgets and Build are therefore
> **your hands**, with this guide — and every in-Studio step ends with **Build = 0 errors**.

---

## 1. Open the project

1. Launch **Craftland Studio** → `Open Project` → select `main.gproj` in this repo folder.
2. Confirm the project loads the `Isle Land` scene (template) and the FC toolchain reports ready.
3. Do **not** edit `EditorGenLib.fcc`, `ProjectSettings/*.asset`, `*.scene`, or `*.eca` as text —
   the editor owns them (see `AGENTS.md`). Text-editable files only: `.fcg` / `.fcc`.

## 2. Create the arena scene

1. `Assets/Scene` → `+ New Scene` → name **`Jujutsu Cursed Duel`** (the editor generates the file + `.meta`).
2. `Edit → Project Settings → Main Scene` → pick the new scene (Studio updates `main.gproj` for you).
3. Open the scene. Delete the default weather entity? **No** — keep `FE_0_ZZ_SKYENV_SKY` and set:
   `resId = UGC_SKYENV_DAY` style night/storm preset if available (or the official **Night** preset),
   fog ON, cool violet fog color (`#7B8EC4`-ish), light rotation ~45° for long torii shadows.
4. Set scene bounds to **100 × 100** (default) — arena occupies the center 36 × 56 m.

## 3. Build the arena (from `arena-blueprint.png`)

Work from the blueprint image — positions are meters, origin = center.

1. **Floor**: one big ground/slab material (dress with a stone/tile material — e.g. reuse `Assets/SampleMaterials/BricksS001.mat` or a shrine-tile asset from the **Asset Store**; search "torii", "shrine", "stone lantern", "rubble", "sandbag").
2. **Outer walls** ×4 at `x=±18`, `z=±28`, thickness 0.8, height ~6 — brick/stone kit pieces, `collidable=true`.
3. **Spawn pads**: flat cylinder/pad meshes at `(0, +22.4)` (red tint) and `(0, −22.4)` (blue tint), height 0.4.
4. **Center**: octagonal dais (8 box meshes rotated, or a cylinder-8 mesh) r≈4.6, h=1.2 — the **only** center cover.
   Torii gate decor at `z ≈ +0.9…1.4`, **no collider**, purely visual (scale ~10.8 × 3).
5. **Long side walls** at `x=±12`: two 10.5 m segments each with a 4.5 m mid gap — stone/brick walls h≈4.
6. **Cursed pillars** at `(±6, ±8)` — full-height pillar/lantern meshes h≈3.5.
7. **Sandbag lines** at `(±10, 0)` — h≈1.
8. **Rubble walls** at `(±15, ±17)` — h≈2.5, angled 30° toward center for lane denial.
9. **Water shrines** at `(0, ±12)` — low h≈0.9 statues on the rush lane.
10. Scatter: 4 lanterns (emissive), ember particle emitter at dais (ambient, 1 only), drifting talisman emitter (1 only).
11. **Verify**: top-down ortho view vs blueprint — everything mirrored. Any asymmetry > 0.5 m = fix now.

## 4. Settings (editor-owned — change via Studio panels)

| Panel | Field (from repo's current values) | New value |
|---|---|---|
| Team | `TeamCount` | 2 |
| Team | `MemberCount` | **1** |
| Player · Kill rules | `kill_round_num` | **5** |
| Player · Kill rules | `kill_round_time` | **120** |
| Player · Kill rules | `kill_team_member` | **1** |
| Player · Kill rules | `kill_safezone_enabled` | **false** |
| Player · Kill rules | `kill_revive_enabled` | **false** |
| Player · Kill rules | `kill_reset_equipment` | **true** |
| Player · General | `max_hp` / `max_ep` / `start_ep` | 200 / 200 / 0 |
| Player · General | `limited_ammo` | **false** |
| Player · General | `move_speed` | **110** |
| Player · General | `auto_healing` | **false** |
| Player · General | `enable_active_skill` / `enable_passive_skill` | true / true |
| Global | `EnableHackCheck` | **true** |
| Global | `EnableHalfwayJoin` | **false** |
| Global | `EnableFreeQuit` | **false** |
| Global | `PriorityFullStartMatch` | **true** |
| Global | `RecommendStartGameNumber` | **2** |
| Project | `name` / `nameLocKey` | `Cursed Duel: 1v1` (use Localization keys) |
| Project | `description` | filled in `Assets/Localization/key.csv` ✅ (already in repo) |

## 5. Fix the spawn points (they're wrong in the template)

The template's `Isle Land.scene` has two `Spawn Point` entities **both team 0 ("All teams")** and
non-symmetric positions (`(12.6, −4.2)` / `(−2.1, −9.1)`). In the **new scene**:

1. Place `SceneEditEntity → Spawn Point` at **(0, 0.4, −22.4)** → set **teamID = Team 1**, rotation facing +Z. `propsData.spawnPointCount` = 1.
2. Second spawn at **(0, 0.4, +22.4)** → **teamID = Team 2**, rotation facing −Z. `spawnPointCount` = 1.
3. Both stay `IsMovementLocked=true` (default for spawn helpers).
4. In the new scene, **delete** the template spawns; keep entity names `Spawn Point` / `Spawn Point (1)` or rename to `Spawn_Team1` / `Spawn_Team2` — but if you rename, re-check any references before Build.

## 6. UI (fighter select + HUD)

1. `UI → New Custom UI` → `UI_CursedDuel` with: background (torii silhouette art via your `map-keyart.png`-style original), 5 fighter buttons (icon + name: Yuji / Megumi / Nobara / Gojo / Sukuna), confirm button `FIGHT`.
2. HUD widget: HP bar, **Cursed Energy bar (violet)**, 3 kit icons, 5 round dots, timer text.
3. Result screen widget: winner portrait + "Strongest Sorcerer" + Play Again button.
4. **Register the UI asset** in Studio: `Resource Registration` → add `UI_CursedDuel` (and each widget you address from script as nested children). Registration is the only legal way for FC code to reference it (see `AGENTS.md` → FC Asset Registration). Note the generated `EResUI*.…` symbols from `EditorGenLib.fcc` — **read them, don't invent**.
5. Button bindings: `FIGHT` → onClick event; fighter button i → sets a per-player `selectedKit` (persist via ECA/FCG custom component, e.g. `KitSelection { kitId int }`).

## 7. Fixed loadout (Kill-mode friendly)

On round start (ECA, server-side graph attached to the spawn controllers or a game-mode init graph):

- Give every player **AK Lv.3 + UMP Lv.2 + max Gloo Walls**, reset attachments each round
  (match `kill_reset_equipment=true`).
- Clear EP? No — EP persists per round? **Reset EP to 0 at round start** so Domain gauge is round-earned.
- UI toast: "Round N — Fight!" (Localization).

Implement with the Studio ECA palette nodes available in **your** build
(**Start Match / Round Start / Give Item / Set Property / Play Sound** family) — exact node names vary by
plugin version, so pick from the palette, don't guess, and validate with **Build**.

## 8. Power kits — implementation notes (design §5 of bible)

Two-layer approach (this is what keeps FC small and validatable):

- **ECA (visual)** per kit — 3 actions each:
  - *S1*: shape check or projectile → apply damage → FX/SFX → cooldown variable.
  - *S2*: same pattern; Resonance tiers need a `mark` flag on the victim (stat/component).
  - *Ultimate*: check `ep >= 200` → set `ep = 0` → cutscene-lite (time-dilation + camera shake + banner text) → zone/persistent effect.
- **FC `.fcg`** for *shared* primitives only (damage helper, energy grant, mark component logic).
  Write those with the Studio **Script editor**, which type-checks against the real `.fcc` library;
  do not copy-paste FC from chat into Studio blindly — let the palette/autocomplete guide you, and
  finish with **Build = 0 errors**. Patterns that *are* valid in this project (see
  `Assets/Template/XBT/BtNodeMoveAction.fcg`): `[platform_server]` graphs, `thisEntity<Transform>`,
  `Math.Distance`, `List<Vector3>`, `wait`/`start` on async funcs.
- **Cooldowns** live on per-player variables (`s1Cd`, `s2Cd`, `ultCd`), ticked in a fixed-update graph;
  HUD reads them to grey out icons.
- **Damage numbers** per kit: see bible §5. Every value is a *variable*, not a magic constant, so
  playtesting = editing one file.

If you later want me to write the actual `.fcg` sources, connect **Craftland Studio MCP** in this
session (or tell me the `.fcc` library file names shown in your Script editor) — then I can author and
**compile-validate** them here-side via `fccompile` on your machine.

## 9. Store page & thumbnail

1. **Thumbnail**: use `Docs/map-keyart.png` (original, AI-assisted, no official assets — legally safe).
2. **Screenshot**: Studio `Capture Scene` → overwrites `ProjectSettings/SceneScreenshot.png` (1280×720-ish) — aim at the torii + dais fight framing.
3. **Name**: `Cursed Duel: 1v1` · **Description** (from `Assets/Localization/key.csv`):
   “JJK-inspired fan 1v1 arena. Yuji, Megumi, Nobara, Gojo & Sukuna kits — Divergent Fist, Hollow Purple, Malevolent Shrine & unlimited gloo walls. Best of 5 headshot duels. Unofficial fan project, not affiliated with Garena or Shueisha.”
4. **Tags**: 1v1 · Duel · Headshot · Arena · JJK (text-only).
5. Fill `showTags`/`typeTags` = `[22]` (unchanged).

## 10. Build → Publish → Map code

1. `Build → Build Project` (or the hammer icon). **Fix all errors before proceeding.**
   FC problems appear here — paste them into chat and I'll fix + you re-Build.
2. `Test → Quick Match` solo with a dummy ECA target (or 2 devices/accounts): verify
   rounds, respawn, kit damage, cooldowns, HUD, result screen — full 2 players.
3. `Publish` → wait for review → copy the **map code** (`#FREEFIRE…`).
4. Add the code to this repo README (below) and share in creator communities.
5. If unpublished/rejected: check §8 of the design bible (legal wording) first — it's the #1 cause of rejection here.

---

## Appendix A — Final acceptance checklist ("is it the best 1v1?")

- [ ] Both spawn pads, symmetric, teams locked to Team 1 / Team 2
- [ ] Kill mode, 5 rounds, 120 s, no revive, no zone, unlimited ammo
- [ ] Fixed loadout resets every round
- [ ] All 5 kits selectable; each kit's 3 actions fire, show FX/SFX, honor cooldown
- [ ] EP (Cursed Energy) gains on hit; Domain casts at 200 EP only
- [ ] HUD: HP, EP, kit icons, cooldown greys, round dots, timer — no missing text (Localization filled ✅)
- [ ] Result screen → Strongest Sorcerer + Play Again
- [ ] Build = **0 errors**, 30 FPS on a mid-range phone, 2–5 min lobby-to-lobby loop
- [ ] Published map code in README; disclaimer in store description

## Appendix B — What this repo already did for you

- `Docs/JJK-Cursed-Duel-1v1-Design.md` — full design + balance + settings values
- `Docs/arena-blueprint.png` (+ `tools/make_arena_blueprint.py`) — exact arena construction plan
- `Docs/map-keyart.png` — original store key art
- `Assets/Localization/key.csv` — GAME_NAME / GAME_DESCRIPTION filled (EN + 5 other languages)
- `README.md` — project overview

Nothing here touches editor-owned binaries (`.scene/.eca/.asset`) — Studio stays the single source of truth.
