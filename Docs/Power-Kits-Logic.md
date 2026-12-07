# Power Kits — Implementation Logic (Studio ECA + FC)

Companion to `JJK-Cursed-Duel-1v1-Design.md` §5. This is the **implementation spec** for the five
kits. It is written so you can wire it in **one Studio session**. ⚠️

> **Rule:** FC API names below are *illustrative pseudo-signatures*, not compile-ready code.
> The real library (`Temp/UGCLanguage/…`, core `.fcc` files) is not part of this repo, so exact
> signatures for damage / EP / UI must be copied from **Studio's Script editor autocomplete** —
> never from memory. The verified idioms in this repo (`Assets/Template/XBT/BtNodeMoveAction.fcg`)
> show what valid FC looks like: `[platform_server]` graphs, `thisEntity<Transform>`,
> `Math.Distance(a, b)`, `List<Vector3>`, `async func` + `wait`/`start`.

---

## 1. Architecture (one truth: server, one resource: Cursed Energy)

```
[Server] Match init ──> every player gets CursedKitState (custom component)
          kitId: 1..5 (from selection UI)   s1Cd/s2Cd/ultCd: 0   ep: 0 (mirrors max_ep=200)
[Server] Fixed-update graph ──> ticks s1Cd/s2Cd/ultCd down by Δt; clamps ≥ 0
[Server] OnDamageDealt ──> ep += 12   [Server] OnDamageTaken ──> ep += 4   clamp 200
[Client] HUD ──> reads kitId, ep, cooldowns; greys icons; EP bar = Cursed Energy
```

Design invariants (from bible §5): every kit = **S1 strike (8–10 s) · S2 technique (12–16 s) · Ultimate at full EP**;
passives shared; nothing outranges a headshot AK; every ultimate has an animation + sound tell.

Common EP costs (final, per round): S1 = free · S2 = free · **Ultimate requires ep = 200**, cast resets ep → 0.

## 2. Shared primitives to build FIRST

1. **CursedKitState** (custom component): `kitId int, s1Cd float, s2Cd float, ep float, marked bool, markUntil float`.
2. **Damage helper** (FC graph, server): inputs `target entity<Player>`, `amount float`, `trueDmg bool`, `source`;
   applies damage, fires `OnKitDamageDealt` for EP credit. Reuse for every kit below.
3. **Mark/Recall helper** (FC): `ApplyMark(target)`, `ConsumeMark(target) -> float` — used by Nobara (and could gate Megumi's pounce).
4. **Cooldown gate** (FC): `CanCast(state, slot) -> bool` — checks cd + ep; on cast sets cd.

## 3. Kit specs

### 1 · Yuji Itadori — Divergent Fist
- **S1 Divergent Fist** (9 s): dash 4 m forward (root-motion or teleport-if-clear); on arrival → hit test radius 1.5 m:
  45 dmg now; after `wait 0.35` → 25 dmg "aftershock" if victim still in radius. FX: white impact burst + delayed ring.
- **S2 Ember Insects** (14 s): 60° cone, 4 m; 30 dmg + burn 8/s × 3 s (refresh on recast-block). FX: ember swarm.
- **Ult — Black Flash** (needs 200 EP): 0.8 s self-buff flag `blackFlash`; next hit within 6 m → ×2.5 dmg + 0.5 s stagger. FX gold slash + voice-line sting.
- Counters: rush & punish. Loses to range (Nobara/Sukuna).

### 2 · Megumi Fushiguro — Ten Shadows
- **S1 Divine Dogs: Totality** (12 s): projectile-ish shikigami pounce in a 7 m line, 1.2 m wide; 55 dmg + 0.4 s knockdown. FX: blue hound streak + floor crack.
- **S2 Chimera Shadow Garden** (18 s): stamp a 6 m pool at target point (max 12 m); 6 s; enemies inside: move_speed −35 % + visible outline. FX: shadow tendrils sloshing.
- **Ult — Domain: Chimera Shadow Garden** (needs 200 EP): 10 s; every 2.5 s, 3 hands erupt under the enemy's current position (40 dmg each, dodgeable on the 1 s tell). FX: arena desaturates; hand eruptions.
- Counters: zoners. Loses to burst-before-pool-lands (Gojo purple, Sukuna Dismantle).

### 3 · Nobara Kugisaki — Straw Doll
- **S1 Resonance: Nail** (10 s): mark victim 5 s (flag on victim). Press S1 again while marked & in range → consume: **40 true dmg**. FX: nail + doll snap.
- **S2 Resonance: Hammer** (15 s): fast hammer projectile, 25 m range, **pierces gloo walls & cover**, 70 dmg (52 to a marked target? no — flat 70). FX: hammer swing + crack.
- **Ult — Straw Doll Ritual** (needs 200 EP): replay of damage **you dealt in the last 2 s**, ×1.5, as true dmg to the marked victim. FX: doll explosion; requires victim marked (else fizzle + partial EP refund 100).
- Counters: anti-camper / anti-gloo. Loses to pure mobility gaps.

### 4 · Satoru Gojo — Infinity / Hollow Purple
- **S1 Lapse: Blue** (12 s): attract-wave on a target ≤ 8 m; pulls 4 m toward caster + 35 dmg. FX: inverted gravity orb (blue→white shimmer).
- **S2 Hollow Purple** (16 s): 0.7 s wind-up (vulnerable!), then a 12 m piercing orb; 90 dmg; **erases gloo walls** (destroy their entities). FX: red+blue converge → violet blast; big camera shake.
- **Ult — Domain: Unlimited Void** (needs 200 EP): 3 s hard stun on the enemy + 60 dmg ("information overload"). FX: everything halts; white void ring; bindi/eye flash.
- Counters: burst caster. Loses while charging (wind-up punish) and to hard range (Sukuna 8 s cd Dismantle).

### 5 · Ryomen Sukuna — Dismantle / Cleave
- **S1 Dismantle** (8 s): instant slash, hitscan 12 m, **50 dmg** + 0.3 s blind. No travel time — hardest skill shot in the kit. FX: single white arc + slash sfx.
- **S2 Cleave** (13 s): 5 m frontal cone, **65 dmg, true** (ignores gloo? no — hits through light cover walls but not terrain). FX: crimson fan swipe.
- **Ult — Domain: Malevolent Shrine** (needs 200 EP): 6 s; every 1 s an automatic slash re-hits the enemy if within 8 m (30 dmg × ≤6 = 180 max — intentionally huge, hence EP cost). FX: arena tinted crimson; shrine-eye ambience; slashes from off-screen.
- Counters: duel king. Loses to Never-ending zone denial (Megumi) if he can't reach him.

## 4. Round flow wiring (Kill mode)

- Round start → reset: `ep=0`, cooldowns 0, kit flags cleared, loadout re-granted (AK3 + UMP2 + unlimited gloo).
- Round end (kill or timer) → winner banner "CURSED VICTORY" (winner kit name shown), score dots +1, next round after 5 s.
- Best-of-5 → match end → "Strongest Sorcerer" MVP screen → Play Again.

## 5. Tuning knobs (edit variables, not code)

| Knob | File/place | v1.1 value (playtested in `preview/`) |
|---|---|---|
| All damage numbers | one FC graph `KitBalance` | see table above (Sukuna Shrine 10 m radius in prototype) |
| Cooldowns | same | 8–18 s / ult gated by EP |
| Starting EP per round | `PlayerSetting.start_ep` / round reset | **60** (was 0 — 0 rarely reached 200 before a 200 HP kill) |
| Cursed Flow passive EP/s | fixed-update graph | **+7 / s** while round live & alive |
| EP per hit dealt / taken | event graphs | **+20 / +10** (DoT ticks +2–3) — charges Domain in ~10–14 s active fight |
| Ultimate EP requirement | `KitBalance` | 200 |
| Burn tick (Yuji S2) | kit graph | 4 × 6 ticks over 3 s (= 8/s × 3 s = 24) |

> **Playtest note:** these numbers are verified by `preview/test/simulate.mjs` (57 assertions; 60+ AI-vs-AI rounds and
> 50+ Domains cast per run). Earlier v1.0 numbers (`start_ep=0`, 12/4 EP) produced ~5 s gunfights where Domains almost never charged (0–1 per run).

## 6. Studio build order (fastest correct path)

1. Shared: CursedKitState + damage/mark/cooldown helpers → **test 1 dummy target**.
2. Yuji kit fully → playtest kill flow.
3. Clone the pattern to Nobara & Sukuna (mark/hitscan families) → playtest.
4. Megumi (zone logic) → playtest.
5. Gojo wind-up + pull (timing-sensitive) → playtest.
6. HUD icons + cooldown grey-out + EP bar bind.
7. Pass `Build` → fix errors → 3 full matches → tune knobs → Publish.

## 7. Verification checklist per kit

- [ ] S1 fires, damage numbers match table, cooldown greys icon, SFX/VFX play once
- [ ] S2 same; Yuji burn ticks 3 times; Megumi pool expires; Nobara mark expires at 5 s
- [ ] Ult: can't cast below 200 EP; cast sets ep=0; tell is visible; effect ends on time
- [ ] Death by DoT/domain during opponent ult = round scored correctly
- [ ] 3 consecutive matches: no soft-locks, no EP leakage across rounds, no orphan VFX entities
