# JUJUTSU CURSED DUEL — 1v1  ·  Map Design Bible

> Fan-made 1v1 duel arena for **Free Fire / Free Fire MAX Craftland**, inspired by the official
> **Free Fire × Jujutsu Kaisen — "Jujutsu Awakening"** collaboration (OB52, global event
> **January 14 – February 13, 2026**), where players wielded Yuji's **Divergent Fist**,
> Gojo's **Hollow Purple** / **Unlimited Void**, Sukuna's **Malevolent Shrine**, **Ember Insects**,
> plus Megumi's and Nobara's techniques under a shared **Cursed Energy** system.
> Sources: [ff.garena.com](https://ff.garena.com/en/article/1601/) · [IGN](https://in.ign.com/garena-free-fire/250831/jujutsu-kaisen-is-coming-to-free-fire-with-new-modes-characters-and-map-makeover) · [PCQuest](https://www.pcquest.com/gaming/free-fire-max-x-jujutsu-kaisen-free-rewards-calendar-and-gojo-ascension-event-10-free-sukuna-spins-10997203) · [Free Fire Mania](https://www.freefiremania.com.br/free-fire-jujutsu-kaisen-collaboration.html)
>
> This is an **unofficial fan project**. Jujutsu Kaisen © Gege Akutami / Shueisha. Free Fire © Garena.
> Keep the store page free of official logos, event assets and bundle images (see §8 Legal).

---

## 1. Why this map (research summary)

What top Craftland 1v1s do right (Retbit 2026 list, community data):

- **Small, flat, symmetric arena** — 1v1 duels punish chaos; symmetry removes first-spawn advantage.
- **One objective, no looting** — spawn with a fixed loadout; pure dueling skill.
- **Headshot-focused meta** — precise fights, best build variety (AK / Vector / AWM).
- **Fast rounds** — 90–180 s rounds, Best-of-N, no long downtime.
- **Anti-cheat / legit only** — maps advertised as "with aimbot" get mass-reported; avoid that meta.

Design answer: **36 m × 56 m walled sorcery courtyard**, mirror-symmetric on the center line,
fixed loadout, Kill mode, 5 rounds, Cursed-Energy-themed kits.

---

## 2. Map identity

| Field | Value |
|---|---|
| **Map name (store)** | `Cursed Duel: 1v1` |
| **Internal scene name** | `Jujutsu Cursed Duel` |
| **Type tag** | 22 (same tag family as this project's default — keep) |
| **Mode** | **Classic Kill 1v1** (`fullcustom` off; kill rules on) |
| **Players** | 2 (Team 1 × 1 vs Team 2 × 1) |
| **Recommended size** | 100 × 100 scene, playable arena 36 × 56 m inside bounds |
| **Base scene** | New scene built in Studio (do **not** rename/overwrite `Isle Land.scene`) |

---

## 3. Gameplay settings (authoritative values)

These mirror this project's `ProjectSettings/` — set them **in Craftland Studio** (they are
editor-owned files; do not hand-edit):

### Teams (`TeamSetting.asset`)
| Field | Current | Set to |
|---|---|---|
| `TeamCount` | 2 | **2** |
| `MemberCount` | 2 | **1** |

### Player & rounds (`PlayerSetting.asset → sceneData → kill_*`)
| Field | Set to | Note |
|---|---|---|
| `kill_multirounds_enabled` | **true** | Best-of-5 format |
| `kill_round_num` | **5** | First to 3 round wins (or kills, per build) |
| `kill_round_preparing_time` | **5** s | Prep + switch fighter |
| `kill_round_time` | **120** s | 2-minute rounds keep it punchy |
| `kill_team_num` | **2** | |
| `kill_team_member` | **1** | 1v1 |
| `kill_safezone_enabled` | **false** | Arena is walled; zone unnecessary |
| `kill_revive_enabled` | **false** | No revives — duels end clean |
| `kill_reset_equipment` | **true** | Symmetry every round |
| `limited_ammo` | **false** | Unlimited ammo (top-1v1 standard) |
| `max_hp` | **200** | FF fullcustom default |
| `max_ep` | **200** | = **Cursed Energy** pool |
| `start_ep` | **60** | Playtested head start (+7/s Cursed Flow + hits → Domain in ~10–14 s) |
| `auto_healing` | **false** | Duels stay decisive |
| `damage` / `damaged` | **100 / 100** | Neutral |
| `move_speed` | **110** | Slightly above baseline for arena pace |
| `jump_height` | **100** | Standard |
| `enable_active_skill` | **true** | Required for the JJK techniques |
| `enable_passive_skill` | **true** | Cursed flow passive |
| `global_active_skill_cd_percent` | **100** | Neutral cooldowns |

### Round flow (Kill mode, shown in-game by the built-in rules)
1. **Lobby → Fighter Select** (choose one of 5 kits — §5) → loadout locked
2. **5 s prep** — players spawn on their pads, camera briefs the arena
3. **Fight** — 120 s; first kill (or higher HP% at timeout) wins the round
4. **Best of 5** — first to 3 round wins takes the match
5. **Result screen → auto "Play Again"** (leave Second-Half-Join OFF)

### Global (`GlobalMod.asset` / `main.gproj`)
| Field | Set to | Note |
|---|---|---|
| `EnableHackCheck` (GlobalMod) | **true** | Ranked-style legit play — build trust |
| `EnableHalfwayJoin` | **false** | 1v1 can't spectate-join mid-round |
| `EnableFreeQuit` | **false** | |
| `PriorityFullStartMatch` | **true** | Start only when 2 players ready |
| `RecommendStartGameNumber` | **2** | |
| `CustomMatchResult` | **true** | Custom MVP/winner screen (Cursed Victory) |
| `basicSetting.cproj → name/description` | see `Assets/Localization/key.csv` (filled in this repo) | |

### Fixed loadout (both teams, reset each round)
**AK Lv.3 + UMP Lv.2 + infinite Gloo Walls** (official 1v1 meta) — grant on round start
with the equipment-grant logic described in the Studio Build Guide §7.

---

## 4. Arena layout (top view — see `arena-blueprint.png`)

Fully mirrored across Z=0. Scale in **meters**; origin (0,0) = arena center.

```
        z=+28 ┌───────────────────────────────┐
              │   TEAM 2 SPAWN (0, +22.4)      │   red pad 5×4.2 m
   rubble     │                               │   rubble
  (±15,+17)   │   ┌─────────┐   water          │
              │   │S-WALL N │  shrine (0,+12)  │
   pillar     │   │ x=±12   │   pillar (±6,+8) │
              ├─ sandbags (±10, 0) ────────────┤
              │      TORII GATE  z = 0         │
              │   OCTAGONAL CURSED DAIS  r≈4.6 │  headglitch-height cover
              ├─ sandbags (±10, 0) ────────────┤
   pillar     │   pillar (±6,−8)  water shrine │
              │   │S-WALL S│  (0,−12)          │
   rubble     │   └─────────┘                  │
  (±15,−17)   │   TEAM 1 SPAWN (0, −22.4)      │   blue pad 5×4.2 m
        z=−28 └───────────────────────────────┘
```

Construction contract (from blueprint — all symmetric, nothing random):

| Element | Position (x, z) | Size (w×h×d m) | Material note |
|---|---|---|---|
| Outer walls | x=±18, z=±28 | 0.8 thick, 6 high | Stone/brick blocks, indestructible |
| North spawn pad | (0, 22.4) | 5 × 0.4 × 4.2 | Team 2 spawn point entity on pad |
| South spawn pad | (0, −22.4) | 5 × 0.4 × 4.2 | Team 1 spawn point entity on pad |
| Cursed dais | (0, 0) octagon r≈4.6 | 1.2 high | Head-glitch cover centerpiece |
| Torii gate | (0, 0.7…1.3) | 10.8 × 3 × 0.6 | Decor, above dais, **no collision** |
| Long walls N/S | (±12, +10.25 / −10.25) | 1.2 × 4 × 10.5 | Segmented with gap at mid |
| Sandbag lines | (±10, 0) | 2.4 × 1 × 1.2 | Low cover flanking mid |
| Cursed pillars | (±6, ±8) | 1.6 × 3.5 × 1.6 | Full cover, mirrored pairs |
| Rubble walls | (±15, ±17) | 1.2 × 2.5 × 3 | Lane denial, mirrored |
| Water shrines | (0, ±12) | 3.2 × 0.9 × 0.9 | Low cover on the rush lane |
| **Spawn separation** | 44.8 m | — | No one-shot round openers |

Gameplay rationale:
- **Center dais** = high-risk/high-reward for domain expansions; no perma-camp.
- **Mirrored pillars** create 2 symmetric 90° angles per side — fair piece control.
- **No roofs** → no vertical camping; glider/jet gimmicks (seen in popular 1v1 codes) are excluded on purpose.
- **Headshot lanes** down the center axis: torii frame is the "duel gate" — screenshot moment for the store thumbnail.

---

## 5. The five Cursed Fighters (select-one kits)

All five kits obey one template so none is overpowered:
**S1 mobility/strike (8–10 s) · S2 technique burst (12–16 s) · Ultimate "Domain Expansion" (gauge-based)**
Passive (all) — **"Cursed Flow"**: landing a hit grants +EP; being hit grants +EP. EP 200 = full gauge.

Powers are **fan kits** modeled on the official collab techniques (Divergent Fist, Ember Insects,
Ten Shadows, Resonance, Infinity, Malevolent Shrine, Unlimited Void). Implement them with the
Studio **ECA (visual script)** layer + **FC `.fcg` graphs** for shared logic (see Studio Build Guide §8).
Suggested numbers are tuned for 200 HP and headshot-meta weapons; treat as v1.0 targets, tune after playtests.

| Kit | S1 (CD) | S2 (CD) | Ultimate — Domain Expansion (CD ≈ 45–50 s) |
|---|---|---|---|
| **Yuji Itadori** *(Divergent Fist)* | **Divergent Fist** — 4 m dash-punch, 45 + 10-tick delayed aftershock 25 (70 total). CD 9 s | **Ember Insects** — 30 + burn 8/s × 3 s (24). CD 14 s | **Black Flash** — 0.8 s window; next hit within 6 m deals ×2.5 and staggers 0.5 s |
| **Megumi Fushiguro** *(Ten Shadows)* | **Divine Dogs: Totality** — line pounce, 55 dmg, 0.4 s knockdown. CD 12 s | **Chimera Shadow Garden** — 6 s shadow pool, 6 m r.: −35 % speed + outline reveal. CD 18 s | **Domain: Chimera Shadow Garden** — 10 s; shadows erupt under the enemy 3×, 40 dmg each |
| **Nobara Kugisaki** *(Straw Doll)* | **Resonance: Nail** — nail mark (5 s); re-press for 40 true dmg. CD 10 s | **Resonance: Hammer** — hammer projectile, 70 dmg, pierces gloo/cover to 25 m. CD 15 s | **Straw Doll Ritual** — instantly replays the last 2 s of damage you dealt, ×1.5 (true dmg) |
| **Satoru Gojo** *(Infinity / Hollow Purple)* | **Lapse: Blue** — pulls enemy 4 m to you + 35 dmg. CD 12 s | **Hollow Purple** — 0.7 s charge; piercing orb 90 dmg (erases gloo walls). CD 16 s | **Domain: Unlimited Void** — 3 s stun (info overload) + 60 dmg |
| **Ryomen Sukuna** *(Dismantle / Cleave)* | **Dismantle** — instant slash to 12 m, 50 dmg, 0.3 s blind. CD 8 s | **Cleave** — 5 m frontal cone, 65 true dmg. CD 13 s | **Domain: Malevolent Shrine** — 6 s; a slash lands every 1 s in 8 m r. (30 dmg each) |

**Balance matrix (rock–paper–scissors soft counters, not hard walls)**

| Attacker ↓ vs Defender → | Yuji | Megumi | Nobara | Gojo | Sukuna |
|---|---|---|---|---|---|
| Yuji | — | Divine Dogs outranges S1 | Nail punishes rush | Blue punishes dash | Dismantle outranges |
| Megumi | zone negates S1 | — | pool reveals nails | Infinity tanks pounce | Shrine counters pool |
| Nobara | mark breaks his rush | mark out-ranges pool | — | Blue to dodge nails | Cleave > hammer |
| Gojo | pull breaks S1 | pool reveals charge | hammer kills charge? no—charge pierces | — | Dismantle breaks charge |
| Sukuna | Cleave > aftershock | Shrine > Chimera if caught | Dismantle interrupts | Infinity soaks 2 hits | — |

**Design invariants (do not break when tuning)**
1. No kit out-damages a headshot AK combo in under 2 inputs.
2. Every ultimate is dodgeable or interruptible (tells: animation + sound cue + brief wind-up).
3. Domains never outlast 10 s; all CDs ≥ 8 s.
4. Symmetry: both teams may pick identical kits — mirror matches are legal.

---

## 6. Kill-feed, announcer & UI (polish = "top map" feel)

- **Announcer lines** (Localization rows): "Round 1 — Fight!", "Cursed victory!", "Black Flash!", "Domain Expansion!"
- **HUD**: minimal — HP bar, EP bar (Cursed Energy, violet), kit icons ×3, round score dots (5), timer.
- **Circle-collapse ring visual** on dais during last 10 s of a round (storm-of-time feel).
- **Kill cam 1.5 s**, victim of a domain gets special "Cursed" dissolve (VFX prefab).
- **MVP screen**: "Strongest Sorcerer" with the winner's kit name.
- All custom UI goes through **Studio UI editor + registered as asset** (see Studio Build Guide §6) — never hard-code UI ids.

---

## 7. Performance & scope budget (older phones survive)

- ≤ 250 static meshes total; merge static geometry in Studio where possible (`enable_dynamic_combine` is already on in `basicSetting.cproj`).
- ≤ 8 dynamic lights; use emissive materials for glow (torii, dais runes) instead of lights.
- Particle VFX only on actions (dash, domain, hit) — no ambient emitters except 2 (ember field, drifting talismans at dais).
- Target: **30 FPS on 2 GB Android**. If in doubt, delete the prop, not the gameplay.

---

## 8. Legal & store checklist (read before Publish)

1. **Fan project disclaimer** in description: "Unofficial fan map inspired by Jujutsu Kaisen (Gege Akutami / Shueisha) and Free Fire × Jujutsu Kaisen collaboration (© Garena). Not affiliated."
2. Do **not** use official event bundles, logos, screenshots, or music as-is — use original or AI-assisted original art only (`map-keyart.png` in this folder was generated for exactly that).
3. Keep character names textual, not stylized to mimic official logos.
4. Expect moderation to reject "Jujutsu" in the *title* on strict platforms — safe title: **`Cursed Duel: 1v1`**; description carries the homage.
5. No monetization claims, no "official" wording, no links outside Garena/FF ecosystem.

---

## 9. What exists in this repo vs what you finish in Studio

| Done in this repo | You do in Craftland Studio (PC) |
|---|---|
| Design bible (this file) | Scene build from blueprint (Hands-on: ~2–4 h) |
| Arena blueprint `arena-blueprint.png` + generator `tools/make_arena_blueprint.py` | Spawn Fix, settings, UI, ECA/FCG wiring (Build Guide §3–§9) |
| Original key art `map-keyart.png` (store thumbnail) | Set `basicSetting.cproj` name/desc, `SceneScreenshot.png` via Studio |
| Localization strings filled | `TeamSetting`/`PlayerSetting`/`GlobalMod` values (Build Guide §4) |
| Repo/README setup | **FC compile + Build validation + Publish + Map code** (Build Guide §10) |

FC/`.eca` sources are **not** committed here on purpose — they cannot be compile-validated from this
Linux sandbox (the project's compiler is the Windows path in `fcconfig.json`; `Temp/UGCLanguage/` is
git-ignored and absent). Ship them only after Studio's Build reports **zero errors**.
