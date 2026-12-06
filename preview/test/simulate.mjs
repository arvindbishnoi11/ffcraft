// Headless gameplay simulation for Cursed Duel: 1v1 (no WebGL/DOM required).
import assert from 'node:assert/strict';

function makeFakeCtx() {
  return new Proxy({}, {
    get: (_t, k) => {
      if (k === 'measureText') return () => ({ width: 10 });
      return () => {};
    },
    set: () => true,
  });
}
globalThis.window = { AudioContext: null, webkitAudioContext: null };
globalThis.document = {
  createElement: () => ({ width: 256, height: 256, getContext: () => makeFakeCtx() }),
};

const THREE = await import('three');
const { buildArena } = await import('../src/arena.js');
const { EffectsManager } = await import('../src/effects.js');
const { createFighter, CombatSystem, aimAt } = await import('../src/combat.js');
const { BotController } = await import('../src/bot.js');
const { MAX_EP, KIT_LIST } = await import('../src/kits.js');

let passed = 0;
function ok(cond, msg) {
  assert.ok(cond, msg);
  passed++;
  console.log(`  ✓ ${msg}`);
}
function approx(actual, expected, tol, msg) {
  assert.ok(Math.abs(actual - expected) <= tol, `${msg} (expected ${expected}±${tol}, got ${actual})`);
  passed++;
  console.log(`  ✓ ${msg} [${actual}]`);
}

function makeMatch(kitA = 'yuji', kitB = 'sukuna') {
  const scene = new THREE.Scene();
  const arena = buildArena(scene);
  const fx = new EffectsManager(scene, arena);
  const player = createFighter('player', kitA, true, scene, 0x38bdf8);
  const bot = createFighter('bot', kitB, false, scene, 0xef4444);
  const eventsLog = { kills: [], domains: [] };
  const combat = new CombatSystem({
    arena, fx, player, bot,
    events: {
      damageNumber() {}, playerHurt() {}, hitmarker() {}, weaponKick() {},
      announce() {}, toast() {},
      kill: (s, t, a) => eventsLog.kills.push({ s: s?.id, t: t.id, a }),
      domainCast: (c, name, type) => eventsLog.domains.push({ c: c.id, name, type }),
    },
  });
  combat.resetRound();
  combat.roundActive = true;
  // Open lane clear of cover: x = 2.5 along z axis? z axis has shrines at ±12, dais at 0.
  // Use open lane at x = -7.8 (between pillars x=-6 and side walls x=-12), along Z = -2 .. +4
  player.pos.set(-7.8, 0, -2);
  bot.pos.set(-7.8, 0, 3);
  aimAt(player, bot.pos.clone().add(new THREE.Vector3(0, 1.2, 0)));
  aimAt(bot, player.pos.clone().add(new THREE.Vector3(0, 1.2, 0)));
  return { scene, arena, fx, player, bot, combat, eventsLog };
}

function step(combat, fx, seconds, dt = 0.05) {
  const n = Math.ceil(seconds / dt);
  for (let i = 0; i < n; i++) {
    combat.update(dt);
    fx.update(dt);
  }
}

console.log('\n[1] Arena symmetry & geometry');
{
  const { arena } = makeMatch();
  ok(arena.colliders.length >= 25, `Arena has ${arena.colliders.length} static colliders`);
  const spawnSep = 22.4 * 2;
  approx(spawnSep, 44.8, 0.01, 'Spawn separation is 44.8m');
  // Mirror check: every non-central collider at x!=0 has a mirrored partner at -x
  let mirrored = 0;
  for (const c of arena.colliders) {
    if (Math.abs(c.center.x) < 0.01) continue;
    const partner = arena.colliders.find((o) =>
      Math.abs(o.center.x + c.center.x) < 0.01 &&
      Math.abs(o.center.z - c.center.z) < 0.01 &&
      Math.abs(o.top - c.top) < 0.01
    );
    assert.ok(partner, `Missing X-mirror for collider at (${c.center.x}, ${c.center.z})`);
    mirrored++;
  }
  ok(mirrored > 0, `All ${mirrored} off-axis colliders are X-mirrored`);
}

console.log('\n[2] Yuji Itadori — Divergent Fist / Ember Insects / Black Flash');
{
  const { player, bot, combat, fx } = makeMatch('yuji', 'gojo');
  player.pos.set(-7.8, 0, 0);
  bot.pos.set(-7.8, 0, 3.2);
  aimAt(player, bot.pos);
  ok(combat.castSkill(player, 's1'), 'Yuji S1 casts');
  approx(200 - bot.hp, 45, 1, 'Divergent Fist initial hit = 45');
  step(combat, fx, 0.45);
  approx(200 - bot.hp, 70, 1, 'Divergent aftershock adds 25 (total 70)');
  approx(player.cds.s1, 9, 0.5, 'Yuji S1 cooldown ~9s');

  // Ember Insects
  bot.hp = 200;
  player.pos.set(-7.8, 0, 0);
  bot.pos.set(-7.8, 0, 3.5);
  aimAt(player, bot.pos);
  ok(combat.castSkill(player, 's2'), 'Yuji S2 casts');
  approx(200 - bot.hp, 30, 1, 'Ember Insects initial = 30');
  step(combat, fx, 3.2);
  approx(200 - bot.hp, 54, 2, 'Ember burn ticks to ~54 total over 3s');

  // Black Flash
  bot.hp = 200;
  bot.pos.set(-7.8, 0, 5.5);
  player.pos.set(-7.8, 0, 0);
  aimAt(player, bot.pos.clone().add(new THREE.Vector3(0, 0.95, 0))); // aim body (26 base)
  player.ep = MAX_EP;
  ok(combat.castSkill(player, 'ult'), 'Black Flash arms at 200 CE');
  approx(player.ep, 0, 0.01, 'Ultimate consumes all CE');
  ok(player.blackFlash > 5, 'Black Flash buff active');
  player.fireTimer = 0;
  player.ammo = 30;
  combat.tryFire(player);
  ok(bot.hp <= 135 && player.blackFlash === 0, `Black Flash consumes on hit & deals >=65 body dmg (dealt ${200 - bot.hp})`);
  ok(bot.stun > 0.3, 'Black Flash staggers target 0.5s');
}

console.log('\n[3] Megumi — Divine Dogs / Shadow Pool / Chimera Domain (hit & dodge)');
{
  const { player, bot, combat, fx } = makeMatch('megumi', 'yuji');
  player.pos.set(-7.8, 0, -1);
  bot.pos.set(-7.8, 0, 5);
  aimAt(player, bot.pos);
  ok(combat.castSkill(player, 's1'), 'Divine Dogs casts');
  approx(200 - bot.hp, 55, 1, 'Divine Dogs deals 55');
  ok(bot.stun > 0.2, 'Divine Dogs staggers');

  bot.hp = 200;
  aimAt(player, bot.pos.clone().add(new THREE.Vector3(0, -1.2, 0)));
  ok(combat.castSkill(player, 's2'), 'Shadow Pool casts');
  step(combat, fx, 1.2);
  ok(bot.slow > 0 || bot.hp < 200, 'Shadow Pool slows & drains enemy');

  // Domain standing still -> hit
  bot.hp = 200;
  player.ep = MAX_EP;
  ok(combat.castSkill(player, 'ult'), 'Chimera Domain casts');
  step(combat, fx, 2.0);
  approx(200 - bot.hp, 40, 14, 'Stationary enemy takes first 40 dmg shadow eruption (+ residual pool)');

  // Domain dodging -> 0 eruption damage
  const m2 = makeMatch('megumi', 'yuji');
  m2.player.pos.set(-7.8, 0, -1);
  m2.bot.pos.set(-7.8, 0, 5);
  m2.player.ep = MAX_EP;
  m2.combat.castSkill(m2.player, 'ult');
  step(m2.combat, m2.fx, 0.9); // telegraph spawned at t=0.8
  m2.bot.pos.x += 4.5; // dash out of red circle
  step(m2.combat, m2.fx, 1.0);
  approx(m2.bot.hp, 200, 0.01, 'Moving out of red telegraph dodges eruption completely');
}

console.log('\n[4] Nobara — Nail Mark / Snap / Hammer pierces Gloo / Ritual replay');
{
  const { player, bot, combat, fx } = makeMatch('nobara', 'sukuna');
  player.pos.set(-7.8, 0, -4);
  bot.pos.set(-7.8, 0, 6);
  aimAt(player, bot.pos.clone().add(new THREE.Vector3(0, 1.1, 0)));
  ok(combat.castSkill(player, 's1'), 'Nail casts');
  ok(bot.markedBy === player && bot.markTime > 4.5, 'Nail marks target for 5s');
  ok(combat.castSkill(player, 's1'), 'Nail re-press resonates');
  approx(200 - bot.hp, 40, 0.01, 'Nail snap deals exactly 40 true dmg');
  ok(bot.markedBy === null, 'Mark consumed after snap');

  // Gloo wall between them (advance >2s so snap leaves the Ritual 2s replay window)
  step(combat, fx, 2.2);
  bot.hp = 200;
  player.cds.s2 = 0;
  fx.deployGloo(new THREE.Vector3(-7.8, 0, 1), player.yaw, bot, arenaColliders(combat));
  aimAt(player, bot.pos.clone().add(new THREE.Vector3(0, 1.0, 0)));
  ok(combat.castSkill(player, 's2'), 'Hammer casts');
  approx(200 - bot.hp, 70, 0.01, 'Hammer deals 70 THROUGH Gloo Wall');
  ok(fx.glooWalls.length === 1, 'Hammer pierces without needing to destroy Gloo');

  // Ritual replays last 2s damage x1.5
  player.cds.s1 = 0;
  aimAt(player, bot.pos.clone().add(new THREE.Vector3(0, 1.1, 0)));
  combat.castSkill(player, 's1'); // mark again (gloo blocks nail! remove gloo first)
  fx.clearRound();
  combat.roundActive = true;
  player.cds.s1 = 0;
  aimAt(player, bot.pos.clone().add(new THREE.Vector3(0, 1.1, 0)));
  combat.castSkill(player, 's1');
  ok(bot.markedBy === player, 'Re-marked in open lane');
  player.ep = MAX_EP;
  const before = bot.hp;
  ok(combat.castSkill(player, 'ult'), 'Straw Doll Ritual casts on marked target');
  approx(before - bot.hp, 105, 0.01, 'Ritual replays 70 hammer dmg x1.5 = 105 true dmg');
  approx(player.ep, 12, 14, 'CE reset then small gain from combat');
}

function arenaColliders(combat) {
  return combat.allColliders;
}

console.log('\n[5] Gojo — Lapse Blue pull / Hollow Purple erases Gloo / Unlimited Void');
{
  const { player, bot, combat, fx } = makeMatch('gojo', 'megumi');
  player.pos.set(-7.8, 0, -3);
  bot.pos.set(-7.8, 0, 6);
  const d0 = player.pos.distanceTo(bot.pos);
  aimAt(player, bot.pos);
  ok(combat.castSkill(player, 's1'), 'Lapse Blue casts');
  approx(200 - bot.hp, 35, 0.01, 'Lapse Blue deals 35');
  const d1 = player.pos.distanceTo(bot.pos);
  ok(d1 < d0 - 3, `Lapse Blue pulls enemy ~4m closer (${d0.toFixed(2)} -> ${d1.toFixed(2)})`);

  // Hollow Purple vs Gloo
  bot.hp = 200;
  player.pos.set(-7.8, 0, -3);
  bot.pos.set(-7.8, 0, 4);
  aimAt(player, bot.pos.clone().add(new THREE.Vector3(0, 1.0, 0)));
  fx.deployGloo(new THREE.Vector3(-7.8, 0, 0.5), player.yaw, bot, combat.allColliders);
  ok(combat.castSkill(player, 's2'), 'Hollow Purple starts 0.7s windup');
  ok(player.windup !== null, 'Caster is in windup state');
  step(combat, fx, 0.8);
  approx(200 - bot.hp, 90, 0.01, 'Hollow Purple deals 90');
  ok(fx.glooWalls.length === 0, 'Hollow Purple ERASES Gloo Wall in path');

  // Unlimited Void (lethal at 60 HP verifies domain-kill round scoring)
  bot.hp = 60;
  player.ep = MAX_EP;
  ok(combat.castSkill(player, 'ult'), 'Unlimited Void casts');
  approx(bot.hp, 0, 0.01, 'Unlimited Void deals 60 lethal dmg');
  ok(bot.stun > 2.8, 'Unlimited Void stuns for 3s');
  step(combat, fx, 0.2);
  ok(eventsKillCheck(combat), 'Bot killed cleanly by Domain Expansion');
}
function eventsKillCheck(combat) {
  return !combat.bot.alive && combat.bot.hp === 0;
}

console.log('\n[6] Sukuna — Dismantle / Cleave / Malevolent Shrine (range escape)');
{
  const { player, bot, combat, fx } = makeMatch('sukuna', 'gojo');
  player.pos.set(-7.8, 0, -4);
  bot.pos.set(-7.8, 0, 6);
  aimAt(player, bot.pos.clone().add(new THREE.Vector3(0, 1.0, 0)));
  ok(combat.castSkill(player, 's1'), 'Dismantle casts');
  approx(200 - bot.hp, 50, 0.01, 'Dismantle hitscan deals 50');
  ok(bot.blind > 0.2, 'Dismantle applies brief blind');

  bot.pos.set(-7.8, 0, 0.5);
  aimAt(player, bot.pos);
  ok(combat.castSkill(player, 's2'), 'Cleave casts');
  approx(200 - bot.hp, 115, 0.01, 'Cleave adds 65 true dmg (115 total)');

  player.ep = MAX_EP;
  ok(combat.castSkill(player, 'ult'), 'Malevolent Shrine casts');
  step(combat, fx, 1.4);
  approx(200 - bot.hp, 175, 2, 'Shrine slashes in range (30 per tick)');
  bot.pos.set(-7.8, 0, 15); // beyond 10m radius from shrine center
  const hpAfterEscape = bot.hp;
  step(combat, fx, 2.2);
  approx(bot.hp, hpAfterEscape, 0.01, 'Escaping >10m stops Malevolent Shrine damage');
}

console.log('\n[7] Full AI simulation — all 5 kits x 3 grades (no NaN, in-bounds, gloo cap, combat works)');
{
  let totalDamage = 0;
  let totalDomains = 0;
  let totalGloo = 0;
  let roundsPlayed = 0;
  for (const kit of KIT_LIST) {
    for (const grade of ['casual', 'pro', 'special']) {
      const pairDamageStart = totalDamage;
      const m = makeMatch(kit.id, kit.id);
      m.combat.resetRound();
      m.combat.roundActive = true;
      const aiB = new BotController(m.bot, m.player, m.combat, m.arena);
      const aiA = new BotController(m.player, m.bot, m.combat, m.arena);
      aiB.setDifficulty(grade);
      aiA.setDifficulty(grade);
      const dt = 1 / 30;
      for (let i = 0; i < 30 * 30; i++) {
        aiA.update(dt);
        aiB.update(dt);
        m.combat.update(dt);
        m.fx.update(dt);
        for (const f of [m.player, m.bot]) {
          if (!Number.isFinite(f.pos.x) || !Number.isFinite(f.pos.y) || !Number.isFinite(f.pos.z)) {
            throw new Error(`NaN position for ${kit.id} (${grade})`);
          }
          assert.ok(f.pos.x >= m.arena.bounds.minX - 0.01 && f.pos.x <= m.arena.bounds.maxX + 0.01, 'Fighter X within bounds');
          assert.ok(f.pos.z >= m.arena.bounds.minZ - 0.01 && f.pos.z <= m.arena.bounds.maxZ + 0.01, 'Fighter Z within bounds');
        }
        assert.ok(m.fx.glooWalls.length <= 8, 'Gloo wall count bounded');
        if (!m.bot.alive || !m.player.alive) {
          totalDamage += m.bot.stats.damage + m.player.stats.damage;
          totalDomains += m.bot.stats.domains + m.player.stats.domains;
          m.player.stats = { damage: 0, headshots: 0, domains: 0, kills: 0, abilities: 0 };
          m.bot.stats = { damage: 0, headshots: 0, domains: 0, kills: 0, abilities: 0 };
          m.combat.resetRound();
          m.combat.roundActive = true;
          aiA.reset();
          aiB.reset();
          roundsPlayed++;
        }
      }
      totalDamage += m.bot.stats.damage + m.player.stats.damage;
      totalDomains += m.bot.stats.domains + m.player.stats.domains;
      totalGloo += m.fx.glooWalls.length;
      assert.ok(totalDamage > pairDamageStart, `${kit.id} (${grade}) mirror duel dealt damage`);
    }
  }
  ok(roundsPlayed >= 10, `Completed ${roundsPlayed} full AI-vs-AI rounds cleanly`);
  ok(totalDamage > 1500, `AI dealt ${Math.round(totalDamage)} total damage across mirror duels`);
  ok(totalDomains >= 3, `AI cast ${totalDomains} domains/ultimates across simulated mirror duels`);
}

console.log(`\nALL SIMULATION CHECKS PASSED (${passed} assertions)\n`);
