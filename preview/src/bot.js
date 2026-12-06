import * as THREE from 'three';
import { moveWithCollisions, hasLineOfSight, raycastWorld } from './arena.js';
import { eyePos, aimAt, forwardFromAngles } from './combat.js';
import { MAX_EP } from './kits.js';

const PRESETS = {
  casual: { reaction: 0.45, aimError: 0.085, turnSpeed: 5.5, burstMin: 3, burstMax: 5, pause: 0.5, dodge: 0.25, jumpChance: 0.15, headBias: -0.12 },
  pro: { reaction: 0.26, aimError: 0.045, turnSpeed: 8.5, burstMin: 4, burstMax: 6, pause: 0.32, dodge: 0.65, jumpChance: 0.35, headBias: 0.04 },
  special: { reaction: 0.15, aimError: 0.024, turnSpeed: 12.0, burstMin: 5, burstMax: 8, pause: 0.22, dodge: 0.9, jumpChance: 0.5, headBias: 0.14 },
};

const _eye = new THREE.Vector3();
const _pEye = new THREE.Vector3();
const _move = new THREE.Vector3();
const _tmp = new THREE.Vector3();

function angleLerp(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * Math.min(1, t);
}

export class BotController {
  constructor(bot, player, combat, arena) {
    this.bot = bot;
    this.player = player;
    this.combat = combat;
    this.arena = arena;
    this.difficulty = 'pro';
    this.cfg = PRESETS.pro;
    this.reset();
  }

  setDifficulty(name) {
    this.difficulty = name;
    this.cfg = PRESETS[name] || PRESETS.pro;
  }

  reset() {
    this.strafeDir = Math.random() < 0.5 ? -1 : 1;
    this.strafeTimer = 1.2;
    this.waypoint = null;
    this.wpTimer = 0;
    this.stuckTimer = 0;
    this.lastPos = new THREE.Vector3();
    this.seenTimer = 0;
    this.burstLeft = 0;
    this.burstPause = 0.4;
    this.aimOffset = new THREE.Vector3();
    this.aimJitterTimer = 0;
    this.skillThink = 0.8;
    this.lastHp = this.bot.hp;
    this.hurtReact = 0;
  }

  pickWaypoint() {
    const b = this.bot;
    const p = this.player;
    const wps = this.arena.waypoints;
    let best = null;
    let bestScore = -Infinity;
    const preferredRange = b.kit.id === 'yuji' || b.kit.id === 'sukuna' ? 7 : 12;
    for (let i = 0; i < 6; i++) {
      const cand = wps[Math.floor(Math.random() * wps.length)];
      const dPlayer = cand.distanceTo(p.pos);
      const dBot = cand.distanceTo(b.pos);
      if (dBot < 2) continue;
      const score = -Math.abs(dPlayer - preferredRange) * 1.2 - dBot * 0.4 + Math.random() * 3;
      if (score > bestScore) {
        bestScore = score;
        best = cand;
      }
    }
    this.waypoint = best ? best.clone() : null;
    this.wpTimer = 3.5 + Math.random() * 2.5;
  }

  update(dt) {
    const b = this.bot;
    const p = this.player;
    const cfg = this.cfg;
    if (!this.combat.roundActive || !b.alive) {
      b.isMoving = false;
      return;
    }
    if (b.hp < this.lastHp - 1) this.hurtReact = 1.2;
    this.lastHp = b.hp;
    this.hurtReact = Math.max(0, this.hurtReact - dt);

    eyePos(b, _eye);
    eyePos(p, _pEye);
    const dist = b.pos.distanceTo(p.pos);
    const los = hasLineOfSight(_eye, _pEye, this.arena.colliders);

    // --- Aiming ---
    if (los && p.alive && b.stun <= 0) {
      this.seenTimer += dt;
      this.aimJitterTimer -= dt;
      if (this.aimJitterTimer <= 0) {
        this.aimJitterTimer = 0.32 + Math.random() * 0.2;
        const err = cfg.aimError * dist;
        // Mix body & head aim (headshot meta)
        this.aimOffset.set((Math.random() - 0.5) * err, (Math.random() - 0.5) * err * 0.6 + cfg.headBias, (Math.random() - 0.5) * err);
      }
      _tmp.copy(p.pos).add(new THREE.Vector3(0, 1.25, 0)).add(this.aimOffset);
      const prevYaw = b.yaw;
      const prevPitch = b.pitch;
      aimAt(b, _tmp);
      const t = dt * cfg.turnSpeed;
      b.yaw = angleLerp(prevYaw, b.yaw, t);
      b.pitch = prevPitch + (b.pitch - prevPitch) * t;
    } else {
      this.seenTimer = Math.max(0, this.seenTimer - dt * 2);
    }
    b.aimSpread = cfg.aimError * 0.55;

    // --- Movement ---
    _move.set(0, 0, 0);
    if (b.stun <= 0 && p.alive) {
      let escaping = false;
      // Escape Sukuna's Malevolent Shrine
      if (p.shrine.active > 0 && Math.random() < cfg.dodge + 0.1) {
        const dShrine = b.pos.distanceTo(p.shrine.center);
        if (dShrine < 11.2) {
          _move.copy(b.pos).sub(p.shrine.center);
          _move.y = 0;
          if (_move.lengthSq() < 0.01) _move.set(1, 0, 0);
          _move.normalize();
          escaping = true;
        }
      }
      // Dodge telegraphed eruptions
      if (!escaping && this.combat.dangerZones) {
        for (const z of this.combat.dangerZones) {
          if (z.time > 0 && b.pos.distanceTo(z.pos) < z.radius + 0.8 && Math.random() < cfg.dodge + 0.15) {
            _move.copy(b.pos).sub(z.pos);
            _move.y = 0;
            if (_move.lengthSq() < 0.01) _move.set(this.strafeDir, 0, 0);
            _move.normalize();
            escaping = true;
            break;
          }
        }
      }

      if (!escaping) {
        this.wpTimer -= dt;
        if (!this.waypoint || this.wpTimer <= 0) this.pickWaypoint();
        if (!los && this.waypoint) {
          _move.copy(this.waypoint).sub(b.pos);
          _move.y = 0;
          if (_move.length() < 0.8) this.pickWaypoint();
          else _move.normalize();
        } else if (los) {
          // Strafe perpendicular + keep preferred range
          _tmp.copy(p.pos).sub(b.pos);
          _tmp.y = 0;
          _tmp.normalize();
          const side = new THREE.Vector3(-_tmp.z, 0, _tmp.x).multiplyScalar(this.strafeDir);
          this.strafeTimer -= dt;
          if (this.strafeTimer <= 0) {
            this.strafeDir *= -1;
            this.strafeTimer = 0.9 + Math.random() * 1.4;
          }
          const ideal = b.kit.id === 'yuji' ? 5 : (b.kit.id === 'sukuna' ? 8 : 11);
          const rangePush = dist > ideal + 3 ? 0.8 : (dist < ideal - 2.5 ? -0.9 : 0);
          _move.copy(side).addScaledVector(_tmp, rangePush).normalize();
          if (b.kit.id === 'gojo' && b.windup) _move.multiplyScalar(0.25);
        }
      }

      // Avoid walking into Gloo Walls / walls directly ahead
      if (_move.lengthSq() > 0.01) {
        const probeOrigin = b.pos.clone().add(new THREE.Vector3(0, 0.9, 0));
        const ahead = raycastWorld(probeOrigin, _move, 1.3, this.arena.colliders);
        if (ahead.blocked) {
          const isGloo = ahead.collider.isGloo;
          const wallTop = ahead.collider.top ?? 6;
          if (isGloo || wallTop - b.pos.y > 1.15) {
            // slide sideways instead of running into gloo
            const side = new THREE.Vector3(-_move.z, 0, _move.x).multiplyScalar(this.strafeDir);
            _move.copy(side);
          } else if (b.grounded) {
            b.velY = 7.2; // hop onto low cover / dais
          }
        }
        if (b.grounded && los && this.hurtReact > 0.3 && Math.random() < cfg.jumpChance * dt * 3) {
          b.velY = 7.2;
        }
      }
    }

    const speedBase = 6.1;
    const speed = speedBase * (b.slow > 0 ? 0.65 : 1) * (b.stun > 0 ? 0 : 1);
    const delta = _move.clone().multiplyScalar(speed * dt);
    const prevX = b.pos.x;
    const prevZ = b.pos.z;
    moveWithCollisions(b, delta, this.arena.colliders, this.arena.bounds, dt);
    b.isMoving = Math.hypot(b.pos.x - prevX, b.pos.z - prevZ) > 0.005;

    // Stuck detection -> new waypoint
    if (_move.lengthSq() > 0.1 && !b.isMoving && b.stun <= 0) {
      this.stuckTimer += dt;
      if (this.stuckTimer > 0.35) {
        this.strafeDir *= -1;
        this.pickWaypoint();
        if (b.grounded) b.velY = 7.2;
        this.stuckTimer = 0;
      }
    } else {
      this.stuckTimer = Math.max(0, this.stuckTimer - dt);
    }

    if (b.stun > 0 || !p.alive) return;

    // --- Gloo Wall defence ---
    if (b.cds.gloo <= 0 && los && dist < 24) {
      const lowHp = b.hp <= 150 && this.hurtReact > 0;
      const reloadCover = b.reloading > 0.2 && b.hp < 180;
      if ((lowHp || reloadCover) && Math.random() < (this.difficulty === 'casual' ? 0.04 : 0.14)) {
        aimAt(b, _pEye);
        this.combat.tryGloo(b);
      }
    }

    // --- Shooting (burst discipline) ---
    if (b.reloading <= 0 && b.ammo <= 0) this.combat.startReload(b);
    if (los && this.seenTimer >= cfg.reaction && !b.windup) {
      if (this.burstPause > 0) {
        this.burstPause -= dt;
      } else {
        if (this.burstLeft <= 0) {
          this.burstLeft = Math.floor(cfg.burstMin + Math.random() * (cfg.burstMax - cfg.burstMin + 1));
        }
        // only shoot when roughly on target
        const fwd = forwardFromAngles(b.yaw, b.pitch, _tmp);
        const toP = _pEye.clone().sub(_eye).normalize();
        if (fwd.dot(toP) > 0.965) {
          if (this.combat.tryFire(b)) {
            this.burstLeft--;
            if (this.burstLeft <= 0) this.burstPause = cfg.pause * (0.7 + Math.random() * 0.6);
          }
        }
      }
    }

    // --- Abilities ---
    this.skillThink -= dt;
    if (this.skillThink <= 0 && !b.windup) {
      this.skillThink = 0.35 + Math.random() * 0.35;
      const kit = b.kit.id;
      // Aim cleanly at opponent before casting (fair skill-shot with slight error)
      const targetChest = p.pos.clone().add(new THREE.Vector3(0, 1.15, 0));
      if (los) aimAt(b, targetChest);

      if (b.ep >= MAX_EP) {
        let wantUlt = true;
        if (kit === 'nobara') {
          const recent = b.recentDamage.some((d) => this.combat.time - d.time <= 1.8);
          wantUlt = p.markedBy === b && p.markTime > 0 && recent;
        } else if (kit === 'sukuna') {
          wantUlt = dist <= 9.5;
        } else if (kit === 'gojo') {
          wantUlt = dist <= 20;
        }
        if (wantUlt && this.combat.castSkill(b, 'ult')) return;
      }

      if (b.cds.s1 <= 0 && los) {
        let castS1 = false;
        if (kit === 'nobara') {
          castS1 = (p.markedBy === b && p.markTime > 0) || dist <= 24;
        } else if (kit === 'yuji') {
          castS1 = dist <= 6.2;
        } else if (kit === 'gojo') {
          castS1 = dist <= 12.5;
        } else if (kit === 'megumi') {
          castS1 = dist <= 9;
        } else if (kit === 'sukuna') {
          castS1 = dist <= 13.5;
        }
        if (castS1 && Math.random() < 0.75) {
          if (this.combat.castSkill(b, 's1')) return;
        }
      }

      if (b.cds.s2 <= 0) {
        let castS2 = false;
        if (kit === 'nobara') {
          // Nobara hammer pierces cover! Can cast without pure LOS if roughly facing player
          aimAt(b, targetChest);
          castS2 = dist <= 24;
        } else if (los) {
          if (kit === 'yuji') castS2 = dist <= 5.2;
          else if (kit === 'megumi') { aimAt(b, p.pos.clone().add(new THREE.Vector3(0, -1.2, 0))); castS2 = dist <= 14; }
          else if (kit === 'gojo') castS2 = dist <= 14 && b.hp > 60;
          else if (kit === 'sukuna') castS2 = dist <= 6.0;
        }
        if (castS2 && Math.random() < 0.65) {
          this.combat.castSkill(b, 's2');
        }
      }
    }
  }
}
