import * as THREE from 'three';
import { KITS, MAX_HP, MAX_EP, START_EP } from './kits.js';
import { raycastFighter, raycastWorld, hasLineOfSight } from './arena.js';
import { sfx } from './audio.js';

const _dir = new THREE.Vector3();
const _from = new THREE.Vector3();
const _to = new THREE.Vector3();
const _flat = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

const HAIR_COLORS = {
  yuji: 0xf472b6,
  megumi: 0x0f172a,
  nobara: 0xea580c,
  gojo: 0xf8fafc,
  sukuna: 0xfda4af,
};

function makeHealthBarSprite(color) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 48;
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.0, 0.375, 1);
  sprite.renderOrder = 999;
  return { canvas, tex, sprite, lastKey: '' };
}

export function createSorcererMesh(kit, teamColor) {
  const root = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xf1c9a5, roughness: 0.7 });
  const cloth = new THREE.MeshStandardMaterial({ color: kit.id === 'gojo' ? 0x111827 : 0x1e1b2e, roughness: 0.8 });
  const accent = new THREE.MeshStandardMaterial({ color: kit.color, emissive: kit.color, emissiveIntensity: 0.45, roughness: 0.5 });
  const hairMat = new THREE.MeshStandardMaterial({ color: HAIR_COLORS[kit.id] || 0x222222, roughness: 0.6 });

  // Legs
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.78, 0.22), cloth);
  legL.position.set(-0.14, 0.39, 0);
  const legR = legL.clone();
  legR.position.x = 0.14;
  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.62, 0.3), cloth);
  torso.position.set(0, 1.08, 0);
  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.12, 0.32), accent);
  chest.position.set(0, 1.3, 0);
  // Arms + rifle
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.16), cloth);
  armL.position.set(-0.34, 1.1, -0.12);
  armL.rotation.x = -0.9;
  const armR = armL.clone();
  armR.position.x = 0.34;
  const gun = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.78), new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.7, roughness: 0.3 }));
  gun.position.set(0.18, 1.18, -0.42);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0.18, 1.2, -0.85);
  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), skin);
  head.position.set(0, 1.55, 0);
  const hair = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.3, 7), hairMat);
  hair.position.set(0, 1.74, 0.02);
  if (kit.id === 'gojo') {
    const blindfold = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.42), new THREE.MeshStandardMaterial({ color: 0x020617 }));
    blindfold.position.set(0, 1.58, 0);
    root.add(blindfold);
  }
  // Aura ring
  const aura = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.56, 28),
    new THREE.MeshBasicMaterial({ color: teamColor, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = 0.04;

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.45, 20),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;

  const hb = makeHealthBarSprite(teamColor);
  hb.sprite.position.set(0, 2.15, 0);

  root.add(legL, legR, torso, chest, armL, armR, gun, muzzle, head, hair, aura, shadow, hb.sprite);
  return { root, legL, legR, aura, muzzle, hb, accent };
}

export function forwardFromAngles(yaw, pitch = 0, out = new THREE.Vector3()) {
  const cp = Math.cos(pitch);
  return out.set(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp);
}

export function aimAt(f, targetPoint) {
  const eye = eyePos(f, _from);
  _dir.copy(targetPoint).sub(eye);
  const horiz = Math.hypot(_dir.x, _dir.z);
  f.yaw = Math.atan2(-_dir.x, -_dir.z);
  f.pitch = Math.atan2(_dir.y, horiz);
}

export function eyePos(f, out = new THREE.Vector3()) {
  return out.set(f.pos.x, f.pos.y + 1.58, f.pos.z);
}

export function createFighter(id, kitId, isPlayer, scene, teamColor) {
  const kit = KITS[kitId];
  const visual = createSorcererMesh(kit, teamColor);
  scene.add(visual.root);
  return {
    id,
    isPlayer,
    kit,
    pos: new THREE.Vector3(),
    knock: new THREE.Vector3(),
    yaw: 0,
    pitch: 0,
    radius: 0.42,
    height: 1.72,
    velY: 0,
    grounded: true,
    hp: MAX_HP,
    ep: 0,
    alive: true,
    cds: { s1: 0, s2: 0, gloo: 0 },
    ammo: 30,
    reloading: 0,
    fireTimer: 0,
    stun: 0,
    slow: 0,
    blind: 0,
    burnTime: 0,
    burnTick: 0,
    burnSource: null,
    blackFlash: 0,
    markedBy: null,
    markTime: 0,
    revealed: 0,
    recentDamage: [],
    shrine: { active: 0, tick: 0, center: new THREE.Vector3(), announced: false },
    chimera: { active: 0, nextBurst: 0, bursts: 0 },
    windup: null,
    walkPhase: 0,
    stats: { damage: 0, headshots: 0, domains: 0, kills: 0, abilities: 0 },
    visual,
  };
}

export class CombatSystem {
  constructor({ arena, fx, player, bot, events }) {
    this.arena = arena;
    this.fx = fx;
    this.player = player;
    this.bot = bot;
    this.events = events;
    this.time = 0;
    this.pools = [];
    this.dangerZones = [];
    this.roundActive = false;
  }

  get allColliders() {
    return this.arena.colliders;
  }

  opponentOf(f) {
    return f === this.player ? this.bot : this.player;
  }

  resetFighter(f, spawnPos, yaw) {
    f.pos.copy(spawnPos);
    f.knock.set(0, 0, 0);
    f.yaw = yaw;
    f.pitch = 0;
    f.velY = 0;
    f.hp = MAX_HP;
    f.ep = START_EP;
    f.alive = true;
    f.cds = { s1: 0, s2: 0, gloo: 0 };
    f.ammo = 30;
    f.reloading = 0;
    f.fireTimer = 0;
    f.stun = 0;
    f.slow = 0;
    f.blind = 0;
    f.burnTime = 0;
    f.burnSource = null;
    f.blackFlash = 0;
    f.markedBy = null;
    f.markTime = 0;
    f.revealed = 0;
    f.recentDamage = [];
    f.shrine = { active: 0, tick: 0, center: new THREE.Vector3(), announced: false };
    f.chimera = { active: 0, nextBurst: 0, bursts: 0 };
    f.windup = null;
    f.visual.root.visible = true;
    f.visual.root.rotation.set(0, yaw, 0);
    this.syncVisual(f, 0);
  }

  resetRound() {
    this.pools = [];
    this.dangerZones = [];
    this.fx.clearRound();
    this.resetFighter(this.player, new THREE.Vector3(0, 0.24, -22.4), Math.PI);
    this.resetFighter(this.bot, new THREE.Vector3(0, 0.24, 22.4), 0);
  }

  gainEp(f, amount) {
    if (!this.roundActive) return;
    f.ep = Math.min(MAX_EP, f.ep + amount);
  }

  applyDamage(target, rawAmount, source, opts = {}) {
    if (!target.alive || !this.roundActive) return 0;
    let amount = rawAmount;
    let blackFlash = false;
    if (source && source.blackFlash > 0 && !opts.noBlackFlash) {
      const dist = source.pos.distanceTo(target.pos);
      if (dist <= 8.5) {
        amount *= 2.5;
        blackFlash = true;
        source.blackFlash = 0;
        target.stun = Math.max(target.stun, 0.5);
        const hitPos = target.pos.clone().add(new THREE.Vector3(0, 1.2, 0));
        this.fx.blackFlash(hitPos);
        if (source.isPlayer || target.isPlayer) {
          this.events.announce('BLACK FLASH!', source.kit.name, 1.1);
        }
      }
    }
    amount = Math.round(amount);
    target.hp = Math.max(0, target.hp - amount);
    if (source && source !== target) {
      this.gainEp(source, opts.epGain ?? 20);
      source.stats.damage += amount;
      if (opts.head) source.stats.headshots++;
      const now = this.time;
      source.recentDamage.push({ amount, time: now });
      while (source.recentDamage.length && now - source.recentDamage[0].time > 2.2) {
        source.recentDamage.shift();
      }
    }
    this.gainEp(target, opts.epTaken ?? 10);

    const worldPos = target.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 1.9, 0));
    this.events.damageNumber(worldPos, amount, {
      head: !!opts.head || blackFlash,
      trueDmg: !!opts.trueDmg,
      self: target.isPlayer,
      label: blackFlash ? `${amount} BF!` : null,
    });
    this.fx.burst(target.pos.clone().add(new THREE.Vector3(0, 1.15, 0)), opts.trueDmg ? 0xf472b6 : (opts.head ? 0xfacc15 : 0xef4444), 8, 2.5, 0.3, 0.8);

    if (target.isPlayer) {
      this.events.playerHurt(amount);
      sfx.hurt();
    }
    if (source === this.player && !opts.dot) {
      this.events.hitmarker(!!opts.head || blackFlash);
      sfx.hit(!!opts.head);
    }

    if (target.hp <= 0) {
      target.alive = false;
      if (source && source !== target) source.stats.kills++;
      this.fx.burst(target.pos.clone().add(new THREE.Vector3(0, 1, 0)), target.kit.color, 60, 6, 0.9, 3);
      this.fx.ring(target.pos, target.kit.color, 3.5, 0.6);
      target.visual.root.visible = target.isPlayer; // dissolve enemy
      this.events.kill(source, target, opts.ability || (opts.head ? 'Headshot · AK' : 'AK47'));
    }
    return amount;
  }

  startReload(f) {
    if (f.reloading > 0 || f.ammo >= 30 || !f.alive || f.stun > 0) return;
    f.reloading = 1.7;
    if (f.isPlayer) sfx.reload();
  }

  tryFire(f) {
    if (!this.roundActive || !f.alive || f.stun > 0 || f.fireTimer > 0 || f.reloading > 0 || f.windup) return false;
    if (f.ammo <= 0) {
      this.startReload(f);
      return false;
    }
    f.ammo--;
    f.fireTimer = 0.1;
    const origin = eyePos(f, new THREE.Vector3());
    const dir = forwardFromAngles(f.yaw, f.pitch, new THREE.Vector3());
    // slight weapon bloom
    const spread = f.isPlayer ? 0.008 : f.aimSpread ?? 0.02;
    dir.x += (Math.random() - 0.5) * spread;
    dir.y += (Math.random() - 0.5) * spread;
    dir.z += (Math.random() - 0.5) * spread;
    dir.normalize();

    const maxDist = 60;
    const wall = raycastWorld(origin, dir, maxDist, this.allColliders);
    const opp = this.opponentOf(f);
    const hitF = raycastFighter(origin, dir, wall.dist, opp);
    const end = origin.clone().addScaledVector(dir, hitF ? hitF.dist : wall.dist);

    // Muzzle visual
    let muzzlePos = origin.clone().addScaledVector(dir, 0.7);
    if (!f.isPlayer) {
      f.visual.root.updateMatrixWorld(true);
      f.visual.muzzle.getWorldPosition(muzzlePos);
      sfx.enemyShoot();
    } else {
      sfx.shoot();
      this.events.weaponKick();
    }
    this.fx.tracer(muzzlePos, end, f.isPlayer ? 0xfde68a : 0xfca5a5, 0.02, 0.07);
    this.fx.burst(muzzlePos, 0xfbbf24, 2, 1.2, 0.08, 0);

    if (hitF) {
      const dmg = hitF.head ? 55 : 26;
      this.applyDamage(opp, dmg, f, { head: hitF.head });
    } else if (wall.blocked) {
      this.fx.burst(end, wall.collider.isGloo ? 0xbae6fd : 0xcbd5e1, 4, 2, 0.2, 0.5);
    }
    if (f.ammo <= 0) this.startReload(f);
    return true;
  }

  tryGloo(f) {
    if (!this.roundActive || !f.alive || f.stun > 0 || f.cds.gloo > 0) return false;
    f.cds.gloo = 1.4;
    const fwd = forwardFromAngles(f.yaw, 0, _flat);
    fwd.y = 0;
    fwd.normalize();
    const pos = f.pos.clone().addScaledVector(fwd, 2.4);
    // find ground at target by probing colliders roughly: keep floor/spawn level
    pos.y = Math.max(0, Math.min(1.0, f.pos.y));
    // prevent deploying inside solid arena cover: if blocked at 2.4m, place at 1.2m
    const wallCheck = raycastWorld(eyePos(f, _from), fwd, 2.4, this.allColliders);
    if (wallCheck.blocked && wallCheck.dist < 2.0) {
      pos.copy(f.pos).addScaledVector(fwd, Math.max(0.9, wallCheck.dist - 0.5));
      pos.y = Math.max(0, Math.min(1.0, f.pos.y));
    }
    pos.x = Math.max(this.arena.bounds.minX + 1.5, Math.min(this.arena.bounds.maxX - 1.5, pos.x));
    pos.z = Math.max(this.arena.bounds.minZ + 1.5, Math.min(this.arena.bounds.maxZ - 1.5, pos.z));
    this.fx.deployGloo(pos, f.yaw, f, this.allColliders);
    return true;
  }

  // Cone check in front of caster
  inCone(caster, target, range, cosHalfAngle) {
    _flat.copy(target.pos).sub(caster.pos);
    _flat.y = 0;
    const dist = _flat.length();
    if (dist > range) return false;
    if (dist < 0.3) return true;
    _flat.divideScalar(dist);
    const fwd = forwardFromAngles(caster.yaw, 0, _dir);
    fwd.y = 0;
    fwd.normalize();
    return fwd.dot(_flat) >= cosHalfAngle;
  }

  dashFighter(f, distance) {
    const fwd = forwardFromAngles(f.yaw, 0, new THREE.Vector3());
    fwd.y = 0;
    fwd.normalize();
    const origin = eyePos(f, new THREE.Vector3());
    origin.y = f.pos.y + 0.9;
    const hit = raycastWorld(origin, fwd, distance + f.radius, this.allColliders);
    let allowed = Math.max(0, (hit.blocked && hit.dist > 0.05 ? hit.dist : distance + f.radius) - f.radius - 0.08);
    // Stop in front of the opponent instead of dashing past their back
    const opp = this.opponentOf(f);
    if (opp.alive) {
      const rel = _to.copy(opp.pos).sub(f.pos);
      rel.y = 0;
      const along = rel.dot(fwd);
      if (along > 0 && along <= allowed + 1.3) {
        const perpSq = Math.max(0, rel.lengthSq() - along * along);
        if (perpSq < 1.44) allowed = Math.min(allowed, Math.max(0, along - 1.15));
      }
    }
    f.pos.addScaledVector(fwd, Math.min(distance, allowed));
    f.pos.x = Math.max(this.arena.bounds.minX, Math.min(this.arena.bounds.maxX, f.pos.x));
    f.pos.z = Math.max(this.arena.bounds.minZ, Math.min(this.arena.bounds.maxZ, f.pos.z));
    this.fx.ring(f.pos, f.kit.color, 2.2, 0.3);
    sfx.dash();
  }

  castSkill(f, slot) {
    if (!this.roundActive || !f.alive || f.stun > 0 || f.windup) return false;
    const kit = f.kit;
    const opp = this.opponentOf(f);

    if (slot === 'ult') {
      if (f.ep < MAX_EP) {
        if (f.isPlayer) { sfx.noEnergy(); this.events.toast(`Need ${MAX_EP} Cursed Energy (${Math.floor(f.ep)}/${MAX_EP})`); }
        return false;
      }
      return this.castUltimate(f, opp);
    }

    const cd = kit[slot].cd;

    // Nobara S1 re-press detonates an active mark immediately (even inside follow-up window)
    if (kit.id === 'nobara' && slot === 's1' && opp.markedBy === f && opp.markTime > 0 && opp.alive) {
      opp.markedBy = null;
      opp.markTime = 0;
      f.cds.s1 = cd;
      f.stats.abilities++;
      this.applyDamage(opp, 40, f, { trueDmg: true, ability: 'Resonance: Nail Snap' });
      this.fx.ring(opp.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xfb923c, 2.5, 0.35, 0, true, f.yaw);
      this.fx.burst(opp.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), 0xfacc15, 24, 4, 0.4, 1.5);
      sfx.slash();
      return true;
    }

    if (f.cds[slot] > 0) return false;

    const eye = eyePos(f, new THREE.Vector3());
    const dir = forwardFromAngles(f.yaw, f.pitch, new THREE.Vector3());
    const flatFwd = forwardFromAngles(f.yaw, 0, new THREE.Vector3());
    flatFwd.y = 0;
    flatFwd.normalize();
    let used = true;

    if (kit.id === 'yuji') {
      if (slot === 's1') {
        this.dashFighter(f, 4.0);
        const dist = f.pos.distanceTo(opp.pos);
        this.fx.ring(f.pos.clone().add(new THREE.Vector3(0, 0.9, 0)), 0xff4d6d, 2.2, 0.3, 0, true, f.yaw);
        if (dist <= 2.8 && opp.alive) {
          this.applyDamage(opp, 45, f, { ability: 'Divergent Fist' });
          const snapPos = opp.pos.clone();
          const snapSource = f;
          this.dangerZones.push({ pos: snapPos.clone(), radius: 2.2, time: 0.35 });
          this.fx.warningCircle(snapPos, 1.8, 0.35, () => {
            if (opp.alive && opp.pos.distanceTo(snapPos) <= 2.2 && this.roundActive) {
              this.applyDamage(opp, 25, snapSource, { ability: 'Divergent Aftershock', epGain: 6 });
            }
          });
        }
      } else {
        this.fx.ring(eye.clone().addScaledVector(flatFwd, 2.2), 0xfb923c, 3.8, 0.45, 0.2);
        for (let i = 0; i < 40; i++) {
          const p = f.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, 0.6 + Math.random(), 0)).addScaledVector(flatFwd, 1 + Math.random() * 4);
          this.fx.burst(p, 0xf97316, 1, 2, 0.5, 1.2);
        }
        sfx.burn();
        if (this.inCone(f, opp, 5.5, Math.cos(Math.PI / 6)) && hasLineOfSight(eye, eyePos(opp, _to), this.allColliders)) {
          this.applyDamage(opp, 30, f, { ability: 'Ember Insects' });
          opp.burnTime = 3.02;
          opp.burnTick = 0.5;
          opp.burnSource = f;
        }
      }
    } else if (kit.id === 'megumi') {
      if (slot === 's1') {
        this.fx.wolfPounce(f.pos.clone().add(new THREE.Vector3(0, 0.8, 0)).addScaledVector(flatFwd, 0.8), flatFwd);
        sfx.dash();
        const wall = raycastWorld(eye, flatFwd, 9, this.allColliders);
        const hit = raycastFighter(eye, flatFwd, wall.dist, opp);
        if (hit || this.inCone(f, opp, 9, 0.93)) {
          const los = hasLineOfSight(eye, eyePos(opp, _to), this.allColliders);
          if (los) {
            this.applyDamage(opp, 55, f, { ability: 'Divine Dogs: Totality' });
            opp.stun = Math.max(opp.stun, 0.4);
            opp.knock.addScaledVector(flatFwd, 5.5);
          }
        }
      } else {
        const target = this.groundPointFromAim(f, 12);
        this.pools.push({ pos: target, radius: 4.5, time: 6, tick: 0.5, owner: f });
        this.fx.shadowPool(target, 4.5, 6);
        sfx.domain();
      }
    } else if (kit.id === 'nobara') {
      if (slot === 's1') {
        const wall = raycastWorld(eye, dir, 25, this.allColliders);
        const hit = raycastFighter(eye, dir, wall.dist, opp);
        const end = eye.clone().addScaledVector(dir, hit ? hit.dist : wall.dist);
        this.fx.tracer(eye, end, 0xfb923c, 0.06, 0.25);
        sfx.slash();
        if (hit) {
          opp.markedBy = f;
          opp.markTime = 5.0;
          f.cds.s1 = 1.0; // quick follow-up window to resonate
          this.fx.ring(opp.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), 0xfacc15, 1.0, 0.4, 0, true, f.yaw);
          if (f.isPlayer) this.events.toast('Nail marked! Press Q again within 5s for 40 true dmg');
          return true;
        } else if (f.isPlayer) {
          this.events.toast('Nail missed — hit your opponent to mark them');
        }
      } else {
        // Piercing hammer shockwave through cover & gloo
        const end = eye.clone().addScaledVector(dir, 25);
        this.fx.beam(eye.clone().addScaledVector(dir, 0.8), end, 0xfb923c, 0.45, 0.35);
        this.fx.ring(f.pos, 0xfacc15, 3, 0.35);
        sfx.purple();
        const hit = raycastFighter(eye, dir, 25, opp);
        if (hit) {
          this.applyDamage(opp, 70, f, { ability: 'Resonance: Hammer' });
        } else if (this.inCone(f, opp, 10, 0.9)) {
          this.applyDamage(opp, 70, f, { ability: 'Resonance: Hammer' });
        }
      }
    } else if (kit.id === 'gojo') {
      if (slot === 's1') {
        const targetPoint = this.groundPointFromAim(f, 13).add(new THREE.Vector3(0, 1.0, 0));
        const oppEye = eyePos(opp, _to);
        const dist = f.pos.distanceTo(opp.pos);
        const orbPos = dist <= 13 ? opp.pos.clone().add(new THREE.Vector3(0, 1.1, 0)) : targetPoint;
        this.fx.gravityOrb(orbPos, 0x60a5fa);
        sfx.charge(0.35);
        if (dist <= 13 && hasLineOfSight(eye, oppEye, this.allColliders, true)) {
          this.applyDamage(opp, 35, f, { ability: 'Lapse: Blue' });
          const pull = f.pos.clone().sub(opp.pos);
          pull.y = 0;
          const len = pull.length();
          if (len > 2.2) {
            pull.normalize();
            const step = Math.min(4.0, len - 2.0);
            const pullOrigin = opp.pos.clone().add(new THREE.Vector3(0, 0.9, 0));
            const w = raycastWorld(pullOrigin, pull, step, this.allColliders, { ignoreGloo: true });
            opp.pos.addScaledVector(pull, w.blocked ? Math.max(0, w.dist - 0.6) : step);
            opp.velY = Math.max(opp.velY, 2.5);
          }
        }
      } else {
        // 0.7s wind-up, vulnerable!
        f.windup = { time: 0.7, kit: 'gojo' };
        f.cds.s2 = cd;
        f.stats.abilities++;
        this.fx.chargeOrbs(() => ({ pos: eyePos(f, new THREE.Vector3()), forward: forwardFromAngles(f.yaw, f.pitch, new THREE.Vector3()) }), 0.7);
        sfx.charge(0.7);
        if (f.isPlayer) this.events.toast('Charging Hollow Purple…');
        return true;
      }
    } else if (kit.id === 'sukuna') {
      if (slot === 's1') {
        const wall = raycastWorld(eye, dir, 14, this.allColliders);
        const hit = raycastFighter(eye, dir, wall.dist, opp);
        const end = eye.clone().addScaledVector(dir, hit ? hit.dist : wall.dist);
        this.fx.slashArc(end.clone().add(new THREE.Vector3(0, 0.2, 0)), f.yaw, 0xffffff, 1.2, 0.22, Math.random() * 1.5);
        this.fx.tracer(eye, end, 0xfecdd3, 0.04, 0.15);
        sfx.slash();
        if (hit) {
          this.applyDamage(opp, 50, f, { ability: 'Dismantle' });
          opp.blind = Math.max(opp.blind, 0.3);
        }
      } else {
        for (let i = 0; i < 4; i++) {
          const p = f.pos.clone().add(new THREE.Vector3(0, 1.1, 0)).addScaledVector(flatFwd, 1.5 + i * 1.1);
          this.fx.slashArc(p, f.yaw, 0xef4444, 1.4 + i * 0.3, 0.28, (i - 1.5) * 0.5);
        }
        sfx.slash();
        if (this.inCone(f, opp, 6.2, Math.cos(Math.PI / 5)) && hasLineOfSight(eye, eyePos(opp, _to), this.allColliders, true)) {
          this.applyDamage(opp, 65, f, { trueDmg: true, ability: 'Cleave' });
        }
      }
    }

    if (used) {
      f.cds[slot] = cd;
      f.stats.abilities++;
    }
    return used;
  }

  groundPointFromAim(f, maxRange) {
    const eye = eyePos(f, new THREE.Vector3());
    const dir = forwardFromAngles(f.yaw, f.pitch, new THREE.Vector3());
    const wall = raycastWorld(eye, dir, maxRange, this.allColliders, { ignoreGloo: true });
    let dist = wall.dist;
    if (dir.y < -0.02) {
      const tFloor = (f.pos.y - eye.y) / dir.y;
      if (tFloor > 0) dist = Math.min(dist, tFloor);
    }
    dist = Math.min(dist, maxRange);
    const p = eye.clone().addScaledVector(dir, dist);
    p.y = Math.max(0.02, Math.min(1.02, p.y - 1.5));
    if (Math.hypot(p.x, p.z) < 4.4) p.y = 1.02;
    else if (Math.hypot(p.x, p.z) > 5.2) p.y = 0.02;
    p.x = Math.max(this.arena.bounds.minX, Math.min(this.arena.bounds.maxX, p.x));
    p.z = Math.max(this.arena.bounds.minZ, Math.min(this.arena.bounds.maxZ, p.z));
    return p;
  }

  fireHollowPurple(f) {
    const eye = eyePos(f, new THREE.Vector3());
    const dir = forwardFromAngles(f.yaw, f.pitch, new THREE.Vector3());
    const opp = this.opponentOf(f);
    const length = 16;
    const end = eye.clone().addScaledVector(dir, length);
    this.fx.clearGlooInBeam(eye, dir, length, 1.4);
    // stops only on thick arena walls; check wall hit
    const wall = raycastWorld(eye, dir, length, this.allColliders, { ignoreGloo: true });
    const beamEnd = eye.clone().addScaledVector(dir, wall.dist);
    this.fx.beam(eye.clone().addScaledVector(dir, 0.9), beamEnd, 0xc084fc, 0.85, 0.55);
    this.fx.ring(f.pos, 0xa855f7, 4.5, 0.5);
    this.fx.addShake(f.isPlayer || opp.isPlayer ? 0.4 : 0.2);
    sfx.purple();
    if (f.isPlayer) this.events.toast('HOLLOW PURPLE!');
    const hit = raycastFighter(eye, dir, wall.dist, opp);
    if (hit || (opp.pos.distanceTo(f.pos) <= wall.dist + 1 && this.inCone(f, opp, length, 0.94))) {
      // verify not behind thick wall
      const oppDist = eyePos(opp, _to).distanceTo(eye);
      if (oppDist <= wall.dist + 0.6) {
        this.applyDamage(opp, 90, f, { ability: 'Hollow Purple', epGain: 18 });
      }
    }
  }

  castUltimate(f, opp) {
    const kit = f.kit;
    if (kit.id === 'nobara') {
      if (opp.markedBy !== f || opp.markTime <= 0) {
        if (f.isPlayer) this.events.toast('Straw Doll Ritual needs an active Nail mark (Q)!');
        if (!f.isPlayer) return false;
        sfx.noEnergy();
        return false;
      }
      const recent = f.recentDamage
        .filter((d) => this.time - d.time <= 2.0)
        .reduce((sum, d) => sum + d.amount, 0);
      if (recent <= 0 && !f.isPlayer) return false;
      f.ep = 0;
      f.stats.domains++;
      opp.markedBy = null;
      opp.markTime = 0;
      const dmg = recent > 0 ? Math.round(recent * 1.5) : 0;
      this.events.domainCast(f, 'Straw Doll Ritual', 'ritual', 1.2);
      this.fx.ring(opp.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xfb923c, 3.5, 0.6, 0, true, f.yaw);
      this.fx.burst(opp.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), 0xfacc15, 45, 6, 0.7, 2);
      if (dmg > 0) {
        this.applyDamage(opp, dmg, f, { trueDmg: true, ability: 'Straw Doll Ritual', noBlackFlash: true, epGain: 0 });
      } else {
        f.ep = 100; // partial refund on fizzle per spec
        if (f.isPlayer) this.events.toast('No recent damage in last 2s — refunded 100 CE');
      }
      sfx.blackFlash();
      return true;
    }

    f.ep = 0;
    f.stats.domains++;
    sfx.domain();

    if (kit.id === 'yuji') {
      f.blackFlash = 6.0;
      this.events.domainCast(f, 'Black Flash Awakening', 'blackflash', 1.0);
      this.fx.ring(f.pos, 0xef4444, 4.5, 0.6);
      this.fx.burst(f.pos.clone().add(new THREE.Vector3(0, 1, 0)), 0xff1744, 36, 4, 0.7, 2.5);
      if (f.isPlayer) this.events.toast('BLACK FLASH ARMED — land any hit within 8m for 2.5x damage!');
    } else if (kit.id === 'megumi') {
      f.chimera = { active: 10.0, nextBurst: 0.8, bursts: 0 };
      this.events.domainCast(f, 'Domain Expansion: Chimera Shadow Garden', 'chimera', 10.0);
      this.fx.ring(f.pos, 0x38bdf8, 12, 1.0);
    } else if (kit.id === 'gojo') {
      this.events.domainCast(f, 'Domain Expansion: Unlimited Void', 'void', 3.0);
      const center = opp.pos.clone().add(new THREE.Vector3(0, 1.3, 0));
      this.fx.voidDomain(center, 3.0);
      opp.stun = Math.max(opp.stun, 3.0);
      this.applyDamage(opp, 60, f, { ability: 'Unlimited Void', noBlackFlash: true, epGain: 0 });
      this.fx.addShake(0.35);
    } else if (kit.id === 'sukuna') {
      f.shrine = { active: 6.0, tick: 0.2, center: f.pos.clone(), announced: false };
      this.events.domainCast(f, 'Domain Expansion: Malevolent Shrine', 'shrine', 6.0);
      const behind = forwardFromAngles(f.yaw, 0, new THREE.Vector3()).multiplyScalar(-7);
      const shrinePos = f.pos.clone().add(behind);
      shrinePos.x = Math.max(-14, Math.min(14, shrinePos.x));
      shrinePos.z = Math.max(-24, Math.min(24, shrinePos.z));
      this.fx.shrineDomain(shrinePos, 10, 6.0);
      this.fx.ring(f.pos, 0xef4444, 10, 0.8);
      this.fx.addShake(0.3);
    }
    return true;
  }

  update(dt) {
    this.time += dt;
    for (let i = this.dangerZones.length - 1; i >= 0; i--) {
      this.dangerZones[i].time -= dt;
      if (this.dangerZones[i].time <= 0) this.dangerZones.splice(i, 1);
    }
    for (const f of [this.player, this.bot]) {
      f.fireTimer = Math.max(0, f.fireTimer - dt);
      f.cds.s1 = Math.max(0, f.cds.s1 - dt);
      f.cds.s2 = Math.max(0, f.cds.s2 - dt);
      f.cds.gloo = Math.max(0, f.cds.gloo - dt);
      f.stun = Math.max(0, f.stun - dt);
      f.slow = Math.max(0, f.slow - dt);
      f.blind = Math.max(0, f.blind - dt);
      f.blackFlash = Math.max(0, f.blackFlash - dt);
      f.revealed = Math.max(0, f.revealed - dt);
      if (f.markTime > 0) {
        f.markTime -= dt;
        if (f.markTime <= 0) f.markedBy = null;
      }
      if (f.reloading > 0) {
        f.reloading -= dt;
        if (f.reloading <= 0) {
          f.reloading = 0;
          f.ammo = 30;
        }
      }
      if (f.windup && this.roundActive && f.alive) {
        f.windup.time -= dt;
        if (f.windup.time <= 0) {
          f.windup = null;
          this.fireHollowPurple(f);
        }
      }
      if (this.roundActive && f.alive) {
        // Cursed Flow passive: +7 CE/s (plus 60 starting CE) so Domains charge in ~10-14s active duels
        this.gainEp(f, 7 * dt);
        if (f.burnTime > 0) {
          f.burnTime -= dt;
          f.burnTick -= dt;
          if (f.burnTick <= 0) {
            f.burnTick += 0.5;
            this.applyDamage(f, 4, f.burnSource, { dot: true, ability: 'Ember Burn', noBlackFlash: true, epGain: 3, epTaken: 1 });
          }
        }
        // Knockback decay
        if (f.knock.lengthSq() > 0.001) {
          f.pos.addScaledVector(f.knock, dt);
          f.knock.multiplyScalar(Math.max(0, 1 - dt * 6));
        }
        // Sukuna Malevolent Shrine ticks
        if (f.shrine.active > 0) {
          f.shrine.active -= dt;
          f.shrine.tick -= dt;
          if (f.shrine.tick <= 0) {
            f.shrine.tick += 1.0;
            const opp = this.opponentOf(f);
            const dist = opp.pos.distanceTo(f.shrine.center);
            if (opp.alive && dist <= 10.0) {
              const p = opp.pos.clone().add(new THREE.Vector3(0, 1.1, 0));
              this.fx.slashArc(p, Math.random() * 6.28, 0xef4444, 1.3, 0.25, Math.random() * 2);
              this.fx.slashArc(p, Math.random() * 6.28, 0xffffff, 1.0, 0.2, Math.random() * 2);
              sfx.slash();
              this.applyDamage(opp, 30, f, { trueDmg: true, ability: 'Malevolent Shrine', noBlackFlash: true, epGain: 6 });
            } else if (opp.isPlayer && !f.shrine.announced) {
              f.shrine.announced = true;
              this.events.toast('You escaped Malevolent Shrine range!');
            }
          }
        }
        // Megumi Domain scheduled eruptions (dodgeable 1s telegraph)
        if (f.chimera.active > 0) {
          f.chimera.active -= dt;
          f.chimera.nextBurst -= dt;
          if (f.chimera.nextBurst <= 0 && f.chimera.bursts < 3) {
            f.chimera.bursts++;
            f.chimera.nextBurst = 3.0;
            const opp = this.opponentOf(f);
            const targetPos = opp.pos.clone();
            const src = f;
            this.dangerZones.push({ pos: targetPos.clone(), radius: 2.6, time: 1.0 });
            this.fx.warningCircle(targetPos, 2.5, 1.0, () => {
              if (this.roundActive && opp.alive && opp.pos.distanceTo(targetPos) <= 2.6) {
                this.applyDamage(opp, 40, src, { ability: 'Chimera Shadow Garden', noBlackFlash: true, epGain: 8 });
              } else if (opp.isPlayer) {
                this.events.toast('Dodged shadow eruption!');
              }
            });
          }
        }
      }
      this.syncVisual(f, dt);
    }

    // Shadow pools
    if (this.roundActive) {
      for (let i = this.pools.length - 1; i >= 0; i--) {
        const pool = this.pools[i];
        pool.time -= dt;
        pool.tick -= dt;
        const opp = this.opponentOf(pool.owner);
        const dx = opp.pos.x - pool.pos.x;
        const dz = opp.pos.z - pool.pos.z;
        const inside = dx * dx + dz * dz <= pool.radius * pool.radius && Math.abs(opp.pos.y - pool.pos.y) < 1.6;
        if (inside && opp.alive) {
          opp.slow = Math.max(opp.slow, 0.25);
          opp.revealed = Math.max(opp.revealed, 0.3);
          if (pool.tick <= 0) {
            pool.tick += 0.5;
            this.applyDamage(opp, 3, pool.owner, { dot: true, trueDmg: true, ability: 'Chimera Shadow Pool', noBlackFlash: true, epGain: 2, epTaken: 0 });
          }
        }
        if (pool.time <= 0) this.pools.splice(i, 1);
      }
    }
  }

  syncVisual(f, dt) {
    const v = f.visual;
    v.root.position.copy(f.pos);
    v.root.rotation.y = f.yaw;
    if (f.isPlayer) {
      // Hide own body in first-person but keep ground aura subtle
      v.root.visible = false;
      return;
    }
    const moving = f.knock.lengthSq() > 0.1 || f.isMoving;
    if (moving && f.grounded && f.alive) f.walkPhase += dt * 11;
    const swing = moving && f.grounded ? Math.sin(f.walkPhase) * 0.5 : 0;
    v.legL.rotation.x = swing;
    v.legR.rotation.x = -swing;
    v.root.rotation.z = f.stun > 0 ? Math.sin(this.time * 20) * 0.05 : 0;
    v.accent.emissiveIntensity = f.blackFlash > 0 ? 2.2 : (f.revealed > 0 || f.markTime > 0 ? 1.5 : 0.45);
    v.aura.material.color.setHex(f.markTime > 0 ? 0xfacc15 : (f.revealed > 0 ? 0x38bdf8 : 0xef4444));

    // Health bar canvas (only redraw when state changes)
    const key = `${Math.ceil(f.hp)}|${Math.floor(f.ep)}|${f.stun > 0}|${f.markTime > 0}|${f.alive}`;
    if (v.hb.lastKey !== key) {
      v.hb.lastKey = key;
      const g = v.hb.canvas.getContext('2d');
      g.clearRect(0, 0, 256, 48);
      g.fillStyle = 'rgba(0,0,0,0.72)';
      g.fillRect(0, 10, 256, 24);
      g.fillStyle = f.hp > 70 ? '#ef4444' : '#f97316';
      g.fillRect(3, 13, 250 * (f.hp / MAX_HP), 18);
      g.fillStyle = '#a855f7';
      g.fillRect(3, 35, 250 * (f.ep / MAX_EP), 4);
      g.font = 'bold 18px sans-serif';
      g.textAlign = 'center';
      g.fillStyle = '#fff';
      const status = f.stun > 0 ? 'STUNNED' : (f.markTime > 0 ? 'NAIL MARKED' : `${Math.ceil(f.hp)}`);
      g.fillText(status, 128, 28);
      v.hb.tex.needsUpdate = true;
    }
    v.hb.sprite.visible = f.alive;
  }
}
