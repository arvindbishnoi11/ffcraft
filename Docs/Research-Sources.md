# Research Sources — Official Garena / FF (verified)

Fetched and verified during this build (Dec 2026). Terms of use: fan project, unofficial — see Design bible §8.

## Official Craftland tutorial (in-game editor) — ffcraftland.garena.com
[Create and publish](https://ffcraftland.garena.com/en/tutorial/cl/4-58/) — key facts that shape this map:

1. **STUDIO** (top-right) → CREATE A MAP → pick a **template** (preset gameplay rules;
   official lists *Clash Squad, HideAndSeek, GunKing* as mainstream presets) → adjust parameters.
2. Maps start from a template when built in-game; the **PC Studio project** in this repo is the
   professional path (visual logic + FC scripting + resource registration) — same publish pipeline.
3. **Publish** → unique **map code** is generated; players find the map via that code.
4. After publishing: edit **introduction** freely; **Details** shows turns/mode/intro/tag;
   **Withdrawal** unpublishes and **invalidates the code** (permanent) — so don't withdraw casually.
5. Going live: **CREATE** consumes a *Free Play Coupon*; room needs the minimum starters; invited
   friends/union/recent players can join — good for 1v1 duels with a friend.
6. **Recommended** slot is editorial — popular + official-recommended; clean description/tags help.

## Official FF × JJK collab — "Jujutsu Awakening" (OB52, Jan 14 – Feb 13, 2026)
[Garena official article](https://ff.garena.com/en/article/1601/) · [IGN](https://in.ign.com/garena-free-fire/250831/jujutsu-kaisen-is-coming-to-free-fire-with-new-modes-characters-and-map-makeover) · [PCQuest](https://www.pcquest.com/gaming/free-fire-max-x-jujutsu-kaisen-free-rewards-calendar-and-gojo-ascension-event-10-free-sukuna-spins-10997203) · [FreeFireMania](https://www.freefiremania.com.br/free-fire-jujutsu-kaisen-collaboration.html)

Verified collab mechanics (these drive our kit designs — not invented):

- **Cursed Energy** is the shared resource; in BR it was collected from the ground, vending machines,
  or by defeating enemies; CDs/costs built around it — mirrors our EP=200 → Ultimate design.
- **Five techniques**: Yuji Itadori — **Divergent Fist** · Gojo Satoru — **Unlimited Void** and
  **Hollow Purple** · Sukuna Ryomen — **Malevolent Shrine** · plus **Ember Insects**.
- **Two Domain Expansions** (Unlimited Void, Malevolent Shrine) — consistent with our 5th-slot
  "Domain Expansion" ultimate per kit (fan design; official shipped these two plus kit-specific kit threats).
- **Cursed Energy Weapons** in Clash Squad (buyable per round), **Cyber Airdrop** exclusives
  (Domains, **Level 3 Hammer** = Nobara's tool) — our Nobara S2/S3 Hammer mechanics are therefore
  faithful to the collab, not invented.
- **Jujutsu High School** peak-reskin; two original tracks by Yoshimasa Terui; bundles with original
  voice-overs — flavor references only (do not ship audio/art assets; see legal notes §8).

## Community 1v1 meta (what makes a 1v1 map "top-tier")
[Retbit 2026 top practice maps](https://www.retbit.com/2026/04/06/5-best-craftland-maps-in-free-fire-for-headshot-accuracy-and-improved-gameplay/) · [FreeFire site map codes](https://www.retbit.com/2026/04/06/5-best-craftland-maps-in-free-fire-for-headshot-accuracy-and-improved-gameplay/) · [freefireindiafc map codes](https://freefireindiafc.in/free-fire-craftland-map-code-copy-paste/)

- 1v1 maps win on: **symmetry, instant ready-to-fight (no looting), headshot-friendly lanes, short rounds, anti-cheat**.
- Spam-codes market (#0D57V3-style "aimbot 1v1") = banned-account bait; we ship legit-only with `EnableHackCheck=true`.
- Popular codes (#FREEFIRECRAFT99A1 etc.) are **Classic-template** 1v1s with unlimited ammo/medkits — validates our stock loadout choice.

## What this means for OUR build (actionable)

| Official finding | Our decision |
|---|---|
| Templates preset rules (CS / HideAndSeek / GunKing) | This project = fullcustom/Kill-capable PC Studio base; settings pre-tuned for 1v1 Kill in docs |
| Uneven spawns = broken 1v1 | Spawns re-teamed & mirrored INSIDE the new Studio scene (not hand-edited txt) |
| Publish → code → share | Build Guide §10 publish checklist follows this exact flow |
| Withdraw invalidates code | Don't withdraw; fix via "Save as new map slot → republish" (versioning strategy in guide §10) |
| JJK = Cursed Energy + 5 main cast | Kit designs above reuse exactly these techniques; fans recognize them instantly |
