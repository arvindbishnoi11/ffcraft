# Cursed Duel: 1v1 — FF Craftland JJK Arena

**Fan-made 1v1 Cursed-Energy duel arena** for **Free Fire / Free Fire MAX Craftland**, inspired by the
official **Free Fire × Jujutsu Kaisen — “Jujutsu Awakening” (OB52, Jan 14–Feb 13 2026)**: five fighter
kits (Yuji, Megumi, Nobara, Gojo, Sukuna), Kill-mode best-of-5 rounds, unlimited Gloo Walls, headshot
duel meta — plus the polish expected of a top-rated 1v1 (symmetric arena, clean HUD, announcer lines).

> Unofficial fan project. Jujutsu Kaisen © Gege Akutami / Shueisha · Free Fire © Garena.
> Not affiliated with, or endorsed by, Garena or Shueisha. No official assets are bundled in this repo.

![Key art](Docs/map-keyart.png)
![Arena blueprint](Docs/arena-blueprint.png)

## Repository layout

| Path | What it is |
|---|---|
| `Docs/JJK-Cursed-Duel-1v1-Design.md` | Design bible — mode rules, settings values, 5 fighter kits, balance matrix, UI spec, legal notes |
| `Docs/Studio-Build-Guide.md` | Step-by-step Craftland Studio (PC) build → publish → shareable map code |
| `Docs/Power-Kits-Logic.md` | Server-authoritative implementation spec for all 5 kits (build order, EP economy, tuning knobs) |
| `Docs/Research-Sources.md` | Official Garena/FF research with links — Craftland publish flow, JJK collab techniques, 1v1 meta |
| `Docs/arena-blueprint.png` | Top-down arena construction plan (36 m × 56 m, mirrored) |
| `Docs/map-keyart.png` | Original store key art (generated, no official assets) |
| `Assets/Localization/key.csv` | `GAME_NAME` / `GAME_DESCRIPTION` filled (EN + PT/ES/ID/TH/HI) |
| `tools/make_arena_blueprint.py` | Regenerates the blueprint |
| `Assets/Template/XBT/`, `Assets/Scene/Isle Land.scene` | Original Studio template files (kept untouched) |

## Quick start (in Craftland Studio on PC)

1. Open `main.gproj` in **Craftland Studio**.
2. Follow **`Docs/Studio-Build-Guide.md`** — create the new scene, walls/dais/torii from the blueprint,
   spawn-point team fix, settings (Kill mode · 5 rounds · 120 s · 2×1 players · no revive/zone · unlimited ammo).
3. Build the 5 kits (ECA + FC graphs) per `Design.md §5`; polish UI; register UI asset in **Resource Registration**.
4. **Build → 0 errors → Publish → copy map code**, then paste the code into this README’s badge row below.

## Map code

> ⏳ `#FREEFIRE…` — pending publish from Studio (see Build Guide §10).

## License / credits

Fan project, provided as-is for educational Craftland development. Free Fire game content and trademarks
remain the property of their respective owners.

## Project status (honest)

| Layer | State |
|---|---|
| Design, settings values, arena blueprint, key art, localization | ✅ Done |
| FC/ECA power-kit sources | 📐 Specified (`Power-Kits-Logic.md`) — to be implemented & compile-validated in Studio |
| Scene / walls / dais / torii, spawn team-lock, UI & asset registration | ⏳ Studio-side only (see Build Guide §3–§10) |
| FC compile / Build = 0 errors / Publish / map code | ⏳ Requires Craftland Studio on your PC |

Opening this repo in Craftland Studio works (valid project), but the playable map is finished **inside Studio**, following the build guide — then share the map code here.
