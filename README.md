# Cursed Duel: 1v1 — FF Craftland JJK Arena

**Fan-made 1v1 Cursed-Energy duel arena** for **Free Fire / Free Fire MAX Craftland**, inspired by the official
**Free Fire × Jujutsu Kaisen — “Jujutsu Awakening” (OB52)** collaboration: five fighter kits (Yuji, Megumi, Nobara,
Gojo, Sukuna), Best-of-5 rounds, unlimited Gloo Walls, headshot duel meta and dodgeable Domain Expansions.

> Unofficial fan project. Jujutsu Kaisen © Gege Akutami / Shueisha · Free Fire © Garena.
> Not affiliated with, or endorsed by, Garena or Shueisha. No official assets are bundled in this repo.

![Key art](Docs/map-keyart.png)
![Arena blueprint](Docs/arena-blueprint.png)

---

## 1. Play it right now — 3D Playable Preview (`preview/`)

A complete, playable **Three.js 3D prototype** of the exact map and all 5 kits (you vs an AI sorcerer that uses cover,
strafes, jumps, deploys Gloo Walls, casts its kit and dodges your Domain telegraphs).

```bash
cd preview
npm install
npm run dev        # http://localhost:5173 (binds 0.0.0.0 for live preview)
npm test           # headless gameplay simulation — 57 assertions across all 15 moves + AI duels
npm run build      # production bundle in preview/dist/
```

**Controls:** `WASD` move · Mouse aim · `LMB` AK fire (55 headshot / 26 body) · `Q` Skill 1 · `E` Skill 2 ·
`R` Domain / Ult at 200 CE · `G` or `RMB` Gloo Wall · `Space` jump · `F` reload · `Esc` pause.
Touch joystick + fire/jump buttons are included on coarse-pointer devices.

### What is implemented & tested in the prototype
- **Mirrored 36 m × 56 m shrine arena:** 44.8 m spawn separation, octagonal cursed dais with rotating rune circle,
  red torii duel gate, 4 talisman pillars, segmented long walls, sandbags, angled rubble, water shrines, violet night fog,
  moon + ember particles (6 dynamic lights, pooled particles).
- **Best-of-5 1v1 flow:** 3 s countdown, 120 s timer, HP% tiebreak → 30 HP sudden-death overtime on exact tie,
  round dots, kill banners, “Strongest Sorcerer” MVP stats + Play Again.
- **Playtested Cursed Energy economy:** start at **60 CE**, **+7 CE/s** Cursed Flow, **+20 CE** hit dealt / **+10 CE** hit taken
  (DoT +2–3). Domains reliably charge in ~10–14 s of active fighting instead of never charging before a 200 HP kill.
- **All 15 powers (server/shared rules for both player & bot):**

| Fighter | Q · Skill 1 | E · Skill 2 | R · Ultimate / Domain (200 CE) |
|---|---|---|---|
| **Yuji Itadori** | **Divergent Fist** (9s): 4m dash (stops in front of enemy), 45 + 25 delayed aftershock | **Ember Insects** (14s): 5.5m cone, 30 + 24 burn over 3s | **Black Flash**: 6s buff, next hit ≤8.5m ×2.5 + 0.5s stun + red/black lightning |
| **Megumi Fushiguro** | **Divine Dogs** (12s): 9m spectral pounce, 55 + knockback/stagger | **Shadow Pool** (18s): 4.5m pool, 6s, −35% slow + reveal + DoT | **Chimera Shadow Garden**: 3 eruptions with 1s red telegraph, 40 each (dodgeable) |
| **Nobara Kugisaki** | **Resonance: Nail** (10s): 25m mark 5s; re-press Q → instant 40 true dmg | **Resonance: Hammer** (15s): 25m wave **pierces Gloo & cover**, 70 | **Straw Doll Ritual**: replays last 2s damage ×1.5 true dmg on mark (100 CE refund on fizzle) |
| **Satoru Gojo** | **Lapse: Blue** (12s): gravity orb pulls enemy 4m + 35 dmg | **Hollow Purple** (16s): 0.7s wind-up → 16m beam, 90 dmg, **erases Gloo Walls** | **Unlimited Void**: 3s stun + 60 dmg + cosmic white void |
| **Ryomen Sukuna** | **Dismantle** (8s): instant 14m slash, 50 + 0.3s static blind | **Cleave** (13s): 6.2m cone, 65 true dmg through gloo | **Malevolent Shrine**: 6s crimson shrine, 30 true dmg/s within 10m (escape ring to survive) |

---

## 2. Build the real Craftland Studio map (Windows PC, near-zero manual work)

Craftland Studio `.scene`, `.eca`, `ProjectSettings/*.asset`, Custom HUD wiring and Asset Registration are
**editor-owned**: per `AGENTS.md` they must be created through **Craftland Studio MCP** and validated with your local
`fccompile.exe` + `game-build` (never hand-edited as text). This repo's saved MCP URL (`10.222.16.111:3018`) is a
private LAN address on your PC, which a cloud session cannot reach — so the Studio-side build must run where Studio is open.

To make that as close to “open and done” as possible, this repo includes a **one-command Auto-Build Kit**:

```powershell
powershell -ExecutionPolicy Bypass -File tools\Setup-CursedDuel.ps1
```

It checks `fccompile.exe`, **opens `main.gproj` in Craftland Studio**, and **copies the complete Auto-Build prompt to your clipboard**
(add `-Cursor` to open the repo in Cursor Agent instead, where `craftland_studio` MCP is configured).

Inside Studio / Cursor (with `craftland_studio` MCP **on**):
1. Press **Ctrl+V → Enter** in **AI Smith / Cursor Agent**.
2. Let it create `Jujutsu Cursed Duel.scene`, apply 1v1 settings, build & register `UI_CursedDuel`, author/compile
   `Assets/Scripts/CursedDuel/*.fcg`, attach scripts, and iterate until **`game-build` = 0 errors** and the project is saved.
3. Click **Publish** (only step requiring your Garena UID) to get your `#FREEFIRE…` map code.

Reference files:
- `Docs/Studio-AutoBuild-Prompt.md` — self-contained MCP build specification (exact coordinates, settings, UI, kits, validation gates)
- `Docs/JJK-Cursed-Duel-1v1-Design.md` — design bible & legal/store checklist
- `Docs/Power-Kits-Logic.md` — server-authoritative architecture + v1.1 playtested tuning knobs
- `Docs/Studio-Build-Guide.md` — manual fallback guide (not needed if using the Auto-Build prompt)
- `Docs/Research-Sources.md` — verified official Garena / FF × JJK research links

---

## Repository layout

| Path | What it is |
|---|---|
| `preview/` | Playable Three.js 1v1 arena + bot AI + all 5 kits + `test/simulate.mjs` |
| `tools/Setup-CursedDuel.ps1` | Windows launcher: opens Studio + copies Auto-Build prompt to clipboard |
| `Docs/Studio-AutoBuild-Prompt.md` | Autonomous Studio MCP build prompt (0-error build gate) |
| `Docs/JJK-Cursed-Duel-1v1-Design.md`, `Docs/Power-Kits-Logic.md` | Design, balance, CE economy & implementation spec |
| `Docs/arena-blueprint.png`, `tools/make_arena_blueprint.py` | Top-down mirrored arena plan + regenerator |
| `Docs/map-keyart.png` | Original store key art (no official assets) |
| `Assets/Localization/key.csv` | `GAME_NAME` / `GAME_DESCRIPTION` in 14 languages |
| `Assets/Scene/Isle Land.scene`, `Assets/Template/XBT/` | Original Studio template files (untouched) |

## Project status (honest)

| Layer | State |
|---|---|
| Design, blueprint, key art, 14-language localization, research | ✅ Done |
| Playable 3D arena + all 15 powers + Gloo + AI + Best-of-5 + HUD (`preview/`) | ✅ Built · Vite production build passes · **57/57 simulation assertions pass** |
| Studio Auto-Build prompt + Windows 1-command launcher | ✅ Done |
| Studio `.scene` / `.asset` / `.eca` / `.fcg` generation & `fccompile` / `game-build` | ⏳ Runs via Studio MCP on your PC (`Setup-CursedDuel.ps1` → paste prompt) — not faked by hand-editing editor files |
| Publish / `#FREEFIRE…` map code | ⏳ One click in Studio under your Garena account after 0-error build |

## License / credits

Fan project, provided as-is for educational Craftland development. Free Fire game content and trademarks remain the
property of their respective owners.
