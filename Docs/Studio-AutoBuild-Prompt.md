# MASTER AUTOBUILD PROMPT — Cursed Duel: 1v1 (Craftland Studio MCP)

> **How to use (on your Windows PC):** Run `tools\Setup-CursedDuel.ps1` — it opens `main.gproj` in Craftland
> Studio and copies this entire file to your clipboard. Paste it (Ctrl+V) into **Studio AI Smith** or **Cursor Agent**
> *where Craftland Studio MCP is connected locally*. The local agent then builds, registers, compiles and validates
> everything for you until **Build = 0 errors**, leaving only **Publish** to you.

---

## COPY FROM HERE INTO STUDIO AI SMITH / CURSOR AGENT ↓

You are the autonomous build engineer for **Cursed Duel: 1v1**, a Jujutsu-Kaisen-inspired fan 1v1 arena in this
Craftland Studio project (`main.gproj`, version `1.19.4689915`). Build the **complete, playable, ready-to-publish
project** now using **Craftland Studio MCP** and validated FC `.fcg` sources. Do not stop at instructions or docs —
execute every step with tools, fix all errors, save the project, and finish with `game-build` reporting 0 errors so
the user only has to click **Publish**.

### 0. Non-negotiable workflow rules (read first)
1. Read root `AGENTS.md`, `.craftland/agents/rules/fc-workflow.mdc`, and the skills under `.craftland/agents/skills/`.
2. Read MCP resource `instructions://index` **before** calling other Craftland Studio MCP tools.
3. **Never** hand-edit serialized editor assets (`.scene`, `.eca`, `ProjectSettings/*.asset`, `*.cproj`,
   `ResourceRegisteration.asset`, `main.gproj`, `Temp/UGCLanguage/editorGen/*`). Create/modify all scene entities,
   project settings, ECA graphs, Custom HUD widgets, button bindings and asset registrations **only via MCP**.
4. **Never invent FC APIs.** Before writing any `.fcg`/`.fcc`, run `fc-symbol-lookup` against `Temp/UGCLanguage/fcconfig.json`
   `CorePath/*.fcc` and `Temp/UGCLanguage/editorGen/EditorGenLib.fcc`. Confirm exact signatures for:
   player join/round events, HP/EP get/set, damage application, weapon/item grant (AK Lv.3, UMP Lv.2, Gloo Wall),
   movement speed multiplier / stun / teleport / impulse, raycast / sphere overlap / gloo-wall entities, VFX/SFX
   playback, timers/`wait`, `CreateCustomUI` / `GetWidgetFromCustomUI` / widget text & visibility, and `UI.ButtonClicked`.
   If an exact API (e.g. true-damage or blind) does not exist, implement the closest confirmed equivalent (direct HP
   reduction via confirmed health API + photo-filter/skybox pulse for blind) and note the substitution.
5. Follow **registration-first**: check `fc-asset-registration-list` (`supportedTypes`, `editorSessionActive`), then
   `fc-asset-registration-upsert` for the Scene, its key child entities, Prefabs/VFX/Sounds, and the Custom UI + child
   widgets. Verify generated `ERes*` symbols in `EditorGenLib.fcc` before referencing them in FC. Never use raw name
   strings or hardcoded id casts for edit-time-known assets.
6. Work autonomously through errors: after FC edits run `<CompilerExecutable> -i Assets -agent unknown-model -session <uuid>`
   (retry without flags only if old compiler rejects them); after MCP asset/UI/entity changes run `game-build` +
   `game-console-get-logs`. Iterate until **0 errors** (do not stop after 3 rounds if the fix is clear).

---

### 1. Project metadata & 1v1 gameplay settings (apply via MCP)
- Keep store title safe for moderation: **`Cursed Duel: 1v1`** (`GAME_NAME` already localized in `Assets/Localization/key.csv`;
  register the CSV if needed and bind `basicSetting.cproj` `nameLocKey` / `descriptionLocKey` to `GAME_NAME` /
  `GAME_DESCRIPTION`, `locCsvPath = Assets\Localization\key.csv`, keep `typeTags = [22]`, `enable_dynamic_combine = true`).
- **`TeamSetting.asset`**: `TeamCount = 2`, `MemberCount = 1`.
- **`PlayerSetting.asset` (`sceneData`)**:
  - `kill_multirounds_enabled = true`, `kill_round_num = 5` (first to 3 round wins), `kill_round_preparing_time = 5`,
    `kill_round_time = 120`, `kill_team_num = 2`, `kill_team_member = 1`
  - `kill_safezone_enabled = false`, `kill_revive_enabled = false`, `kill_reset_equipment = true`
  - `max_hp = 200`, `max_ep = 200`, **`start_ep = 60`** (playtested so Domains charge in ~10–14 s of active combat)
  - `limited_ammo = false`, `auto_healing = false`, `damage = 100`, `damaged = 100`, `move_speed = 110`, `jump_height = 100`
  - `enable_active_skill = true`, `enable_passive_skill = true`, `global_active_skill_cd_percent = 100`
- **`GlobalMod.asset`**:
  - `EnableHackCheck = true`, `EnableHalfwayJoin = false`, `EnableFreeQuit = false`, `PriorityFullStartMatch = true`,
    `RecommendStartGameNumber = 2`, `CustomMatchResult = true`
  - MVP rule: kills first, then damage dealt (use confirmed `ecaProps.Global` score-type enums from MCP schema; do not guess IDs).

---

### 2. Create & set Main Scene: `Jujutsu Cursed Duel`
1. Create a new Scene asset `Assets/Scene/Jujutsu Cursed Duel.scene` (100×100 map size) via MCP and set it as the
   project **Main Scene**. Keep `Isle Land.scene` untouched.
2. Keep/create the weather entity (`FE_0_ZZ_SKYENV_SKY`):
   - `nightMode = true` (or the darkest dusk/night sky preset confirmed in `asset-list`), `enableFog = true`,
     `fogColor` cool violet `(r=36, g=24, b=58)`, `startDistance = 35`, `endDistance = 140`, `density ≈ 0.02`,
     `lightColor` pale lavender `(210, 200, 255)`, `lightIntensity ≈ 0.85`, `lightRotation = (45, -35, 0)`.
   - Add a `PhotoFilterEntity` with `Common = { Brightness: 1.02, Contrast: 1.08, Saturation: 1.05 }` (`FilterType = 0`).

---

### 3. Build the mirrored 36 m × 56 m Shrine Arena (origin = center, Y up)
Search Asset Store / built-in SceneEdit objects via MCP (`asset-list` / asset search) for stone/brick blocks, floor slabs,
red torii/gate beams, pillars, sandbags, crates/rubble, stone lanterns and water trough. Use built-in `SceneEdit` cube /
cylinder primitives with `Assets/SampleMaterials/BricksS001.mat`, `Cement01.mat`, `Ice01.mat`, `Magma01.mat` where a themed
prop is unavailable — **never block the build waiting on an Asset Store download**. Target ≤ 250 static meshes and ≤ 6 lights.

All coordinates below are **meters**; mirror strictly across both X=0 and Z=0:

| Element | Position `(x, y, z)` | Size `(w, h, d)` / radius | Collision / notes |
|---|---|---|---|
| Arena floor | `(0, -0.1, 0)` | `36.8 × 0.2 × 56.8` | Dark stone/cement slab, collidable |
| Outer walls W/E | `(±18.4, 3, 0)` | `0.8 × 6 × 57.6` | Indestructible brick/stone |
| Outer walls S/N | `(0, 3, ±28.4)` | `37.6 × 6 × 0.8` | Indestructible brick/stone |
| Wall violet trim | top of walls `y=6.05` | `0.15` tall emissive strips | No collision |
| Spawn pads T1/T2 | `(0, 0.12, ∓22.4)` | `5 × 0.24 × 4.2` | Walkable; blue emissive at `z=-22.4`, red at `z=+22.4` |
| Cursed dais | `(0, 0.5, 0)` | cylinder-8 `r=4.6`, `h=1.0` | Collidable head-glitch cover; violet emissive ring/rune on top |
| Torii gate pillars | `(±5.4, 2.6, 0)` | `r=0.4`, `h=5.2` | Red pillars, collidable; center duel lane stays open |
| Torii beams | `(0, 4.45, 0)` & `(0, 5.25, 0)` | `12.0×0.42×0.5` & `13.2×0.5×0.72` | Decor above head height, no player collision |
| Long side walls | `(±12, 2.0, ±8.5)` (4 segs) | `1.0 × 4.0 × 10.5` | Brick/stone, mid gap from `z=-3.25..+3.25` |
| Cursed pillars | `(±6, 1.75, ±8)` (4) | `1.6 × 3.5 × 1.6` + cap `1.9×0.18×1.9` | Full cover; attach talisman/emissive accent |
| Sandbag cover | `(±10, 0.5, 0)` (2) | `2.4 × 1.0 × 1.2` | Low jumpable cover |
| Rubble walls | `(±15, 1.25, ±17)` (4) | `1.2 × 2.5 × 3.2`, yaw `±30°` mirrored | Lane denial |
| Water shrines | `(0, 0.45, ±12)` (2) | `3.2 × 0.9 × 0.9` | Low cover on rush lane, water-blue emissive top |
| Stone lanterns | `(±15.5, *, ±24)` (4) | pedestal `0.7×1.2×0.7` + flame | Violet point light each (4 lights max + 1 center violet light) |
| Ambient VFX | `(0, 1.2, 0)` | 1 low-cost violet ember emitter | Only 1–2 looping emitters total |

**Spawn points (critical):**
- Delete/disable any template spawns in the new scene.
- `Spawn_Team1` at `(0, 0.25, -22.4)`, rotation yaw facing `+Z`, `propsData.spawnPointCount = 1`, `teamID = 1` (`Team 1`), `IsMovementLocked = true`.
- `Spawn_Team2` at `(0, 0.25, +22.4)`, rotation yaw facing `-Z`, `propsData.spawnPointCount = 1`, `teamID = 2` (`Team 2`), `IsMovementLocked = true`.
- Register the Scene as `CursedDuel` and register `Spawn_Team1`, `Spawn_Team2`, `Dais`, `ToriiGate` as child entities via `fc-asset-registration-upsert`; verify `EResSceneCursedDuel.*` in `EditorGenLib.fcc`.

---

### 4. Custom HUD: `UI_CursedDuel` (create via MCP + register every addressed widget)
Build one Custom UI asset `UI_CursedDuel` registered as key `CursedDuelUI`, with nested widget registrations:

1. **Fighter Select Panel** (`PanelSelect`, visible on join & during 5 s prep):
   - Title text `TxtSelectTitle`: `CHOOSE YOUR SORCERER`
   - 5 `UIWidgetButton`s: `BtnKitYuji`, `BtnKitMegumi`, `BtnKitNobara`, `BtnKitGojo`, `BtnKitSukuna`
     (labels: `YUJI · Divergent Fist`, `MEGUMI · Ten Shadows`, `NOBARA · Straw Doll`, `GOJO · Limitless`, `SUKUNA · Shrine`;
     kit accent colors `#FF4D6D`, `#38BDF8`, `#FB923C`, `#A855F7`, `#EF4444`).
   - `BtnFight` (`LOCK IN & FIGHT`) and `TxtKitInfo` (shows selected kit's 3 moves + CDs). Default selection = Gojo if none picked.
2. **Combat HUD** (`PanelHud`):
   - Top: `TxtTimer` (`2:00`), `TxtRound` (`ROUND 1 / 5`), `TxtScore` (`0 : 0`), `TxtEnemyKit`.
   - Bottom-left: `TxtHP`, `BarEP` (violet Cursed Energy fill/image scale or width driven by EP/200), `TxtEP` (`60 / 200 CE`).
   - Bottom-center 4 `UIWidgetButton`s bound to cast handlers:
     - `BtnS1` (`Q`), `BtnS2` (`E`), `BtnUlt` (`DOMAIN · 200 CE`), `BtnGloo` (`GLOO ∞`)
     - child `UIWidgetText`s `TxtCdS1`, `TxtCdS2`, `TxtCdUlt` for cooldown countdown / `READY` / CE%.
   - Center announcer: `TxtAnnounce` (large, auto-hidden after ~2 s) + `TxtSubAnnounce` (damage/counter tips).
3. **Match Result Panel** (`PanelResult`): `TxtResultTitle` (`STRONGEST SORCERER` / `CURSED DEFEAT`), `TxtMVP`, `BtnRematch` (if rematch API exists; otherwise instruct room restart).
4. Wire **every button's `clickHandlers`** through MCP to your client UI graph's `OnClick(button entity<UIWidgetButton>, player entity<Player>)`
   (verify exact signature in `UI.fcc`) and confirm `button.clickHandlers` with `asset-entity-get`. Client button clicks must
   route casts through confirmed server RPC/custom event so **all damage & cooldowns stay server-authoritative**.

---

### 5. Shared FC architecture (`Assets/Scripts/CursedDuel/*.fcg` — verify every symbol first)
Create these `.fcg` graphs (attach server graphs to Global/Player via MCP `entity-eca-script-update` or the confirmed
FC script attachment field, and verify attachment via `asset-entity-get`):

- **`KitBalance.fcg` / `CursedTypes.fcc`**: all tunable numbers in one place (no magic constants scattered).
- **`CursedKitState` component** (or map keyed by player entity if custom FC components are project-registered):
  `kitId int (1..5)`, `ep float`, `s1Cd float`, `s2Cd float`, `glooCd float`, `blackFlashUntil float`,
  `markedBy entity`, `markUntil float`, `burnUntil float`, `burnNextTick float`, `burnSource entity`,
  `stunUntil float`, `slowUntil float`, `shrineUntil float`, `shrineNextTick float`, `shrineCenter Vector3`,
  `chimeraUntil float`, `chimeraNextBurst float`, `chimeraBursts int`, `recentDmg List<float>`, `recentDmgTime List<float>`.
- **`CursedServer.fcg`** `[platform_server]`:
  - On player join / round start: reset HP=200, EP=60, cooldowns=0, clear marks/burns/domains/knockback; grant fixed loadout
    **AK Lv.3 + UMP Lv.2 + Gloo Walls (∞)** every round via confirmed item-grant API; teleport Team 1 → `EResSceneCursedDuel.Spawn_Team1`
    and Team 2 → `EResSceneCursedDuel.Spawn_Team2`.
  - **Cursed Flow (playtested economy)**: while round is live and player alive, `ep += 7 * dt`.
    On gun/ability hit dealt: `ep += 20` (DoT ticks `+2..+3`). On hit taken: `ep += 10`. Clamp `[0, 200]`.
    Ultimate requires `ep >= 200`, sets `ep = 0` on cast (Nobara fizzle refunds 100).
  - On damage dealt/taken hooks: credit EP, record `{amount, serverTime}` for Nobara's 2.0 s replay window, and if attacker
    has `blackFlashUntil > now` and distance ≤ 8.5 m → multiply that hit ×2.5, apply 0.5 s stun, clear buff, play Black Flash VFX.
  - Round timeout: higher HP% wins; on exact tie, trigger sudden-death overtime (both capped at 30 HP, next clean hit wins).
  - Guard everything with `roundActive && targetAlive`; clear all transient zones/VFX/marks on round end so nothing leaks into next round.
- **`CursedKits.fcg`** `[platform_server]`: implements all 15 moves below using confirmed raycast/overlap/damage/telegraph APIs.
- **`CursedClientUI.fcg`** `[platform_client]`: creates `EResUI.CursedDuelUI`, binds buttons, updates HP/CE/cooldowns/timer/score
  each frame from replicated state (or confirmed client→server request event + server→client state event), and plays
  announcer/domain banners + screen flashes locally.

---

### 6. Exact playtested kit specifications (all 15 moves verified in 57-assertion simulation)
Common: HP 200 · AK body ~26 / headshot ~55 · Gloo Wall (`BtnGloo`, 1.4 s placement CD, max 4 active per player, 12 s lifetime, ~3.2×2.5 m).
Every ultimate must show `DOMAIN EXPANSION: <name>` banner + SFX + telegraph so it is dodgeable/counterable.

| Kit | S1 (`BtnS1`) | S2 (`BtnS2`) | Ultimate (`BtnUlt`, needs 200 CE) |
|---|---|---|---|
| **1 · Yuji Itadori** | **Divergent Fist** (9 s): dash ≤4 m forward (stop 1.15 m before enemy/wall). If enemy within 2.8 m: 45 dmg now; after 0.35 s telegraph, +25 dmg if enemy still within 2.2 m of that spot. | **Ember Insects** (14 s): 60° cone, 5.5 m, LOS required → 30 dmg + burn 4 dmg every 0.5 s × 6 ticks (24 over 3 s). | **Black Flash**: 6 s buff; next gun/melee hit within 8.5 m deals ×2.5 + 0.5 s stun + red/black lightning VFX + `BLACK FLASH!` banner. |
| **2 · Megumi Fushiguro** | **Divine Dogs: Totality** (12 s): 9 m line pounce (LOS) → 55 dmg + 0.4 s stagger + forward knockback (~5 m/s impulse); spectral hound VFX. | **Chimera Shadow Pool** (18 s): 4.5 m radius pool at aimed ground point ≤12 m for 6 s; enemies inside: −35% move speed, outline/mark reveal, 3 true dmg per 0.5 s. | **Domain: Chimera Shadow Garden**: over 10 s, schedule 3 eruptions at t≈0.8 s, 3.8 s, 6.8 s at enemy's then-current position with **1.0 s red ground telegraph (r=2.5 m)** → 40 dmg if inside r=2.6 m when it erupts (fully dodgeable). |
| **3 · Nobara Kugisaki** | **Resonance: Nail** (10 s; 1.0 s follow-up window on hit): 25 m hitscan nail (blocked by cover/gloo) → marks enemy 5 s. **Press S1 again while marked → instantly consume mark for 40 true dmg** (even during follow-up window). | **Resonance: Hammer** (15 s): 25 m piercing shockwave that **ignores Gloo Walls & cover** → 70 dmg; golden hammer wave VFX. | **Straw Doll Ritual**: requires active mark. Sum damage this caster dealt in last 2.0 s × **1.5** as true dmg & consume mark. If 0 recent damage: fizzle + refund 100 CE + toast. |
| **4 · Satoru Gojo** | **Lapse: Blue** (12 s): target ≤13 m → blue gravity orb at enemy, 35 dmg + pull enemy up to 4 m toward caster (stop ≥2 m away, respect static walls; ignore gloo on pull check). | **Hollow Purple** (16 s): **0.7 s wind-up** (red+blue orbs converge; caster slowed/vulnerable), then 16 m violet beam: **destroy all Gloo Walls in path**, stop at static terrain, deal **90 dmg** + camera shake. | **Domain: Unlimited Void**: 3.0 s stun on opponent + 60 dmg + white/cosmic void overlay & rings (`INFORMATION OVERLOAD`). |
| **5 · Ryomen Sukuna** | **Dismantle** (8 s): instant hitscan slash ≤14 m (blocked by static walls/gloo) → 50 dmg + 0.3 s white/static flash on victim; white slash arc. | **Cleave** (13 s): 6.2 m, 72° frontal cone (ignores gloo/light cover, not static thick walls) → **65 true dmg**, crimson multi-arc VFX. | **Domain: Malevolent Shrine**: anchor `shrineCenter` at cast position for 6 s; crimson shrine + 10 m warning ring; every 1.0 s if enemy within 10 m → **30 true dmg** (escaping >10 m stops all ticks). |

**Balance invariants to preserve:**
- Every Domain has counterplay: dodge red circles (Megumi), leave 10 m ring (Sukuna), punish 0.7 s charge (Gojo S2),
  break mark timing (Nobara), stay >8.5 m or burst first (Yuji).
- Cooldowns tick on server; UI greys masks & shows 0.1 s precision below 3 s.
- Mirror matches allowed; per-round reset restores identical symmetric state for both teams.

---

### 7. Final validation & handoff (do not skip)
1. Run full FC compile: `<CompilerExecutable> -i Assets -agent unknown-model -session <stable-uuid>` → fix every error/warning that affects build.
2. Run MCP **`game-build`** then **`game-console-get-logs`** → fix all errors until **Build = 0 errors**.
3. Re-verify via `asset-entity-get`: both spawns team-locked (1 and 2), all `UI_CursedDuel` buttons have `clickHandlers`,
   all server/client graphs attached, and all `ERes*` registrations exist.
4. Capture/update `ProjectSettings/SceneScreenshot.png` via Studio capture tool if available (torii + dais framing); set store thumbnail from `Docs/map-keyart.png` if Studio supports selecting a custom thumbnail.
5. **Save the project** through Studio. Give a concise final report listing: assets created, registration keys, build status (`0 errors`),
   any API substitutions, and tell the user: **"Project ready — click Publish to generate your map code. Unofficial fan project disclaimer is already in description."**

## END OF PROMPT ↑
