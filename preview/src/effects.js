import * as THREE from 'three';
import { BoxCollider } from './arena.js';
import { sfx } from './audio.js';

const UP = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();

export class EffectsManager {
  constructor(scene, arena) {
    this.scene = scene;
    this.arena = arena;
    this.transients = [];
    this.glooWalls = [];
    this.shake = 0;

    // Pooled particle system
    this.maxParticles = 900;
    this.pGeo = new THREE.BufferGeometry();
    this.pPos = new Float32Array(this.maxParticles * 3);
    this.pCol = new Float32Array(this.maxParticles * 3);
    this.pVel = new Float32Array(this.maxParticles * 3);
    this.pLife = new Float32Array(this.maxParticles);
    this.pMaxLife = new Float32Array(this.maxParticles);
    this.pCursor = 0;
    this.pGeo.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3));
    this.pGeo.setAttribute('color', new THREE.BufferAttribute(this.pCol, 3));
    this.pMat = new THREE.PointsMaterial({
      size: 0.16, vertexColors: true, transparent: true, opacity: 0.95,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    this.points = new THREE.Points(this.pGeo, this.pMat);
    this.points.frustumCulled = false;
    scene.add(this.points);

    this.tracerMat = new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    this.unitCyl = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true);
  }

  addShake(amount) {
    this.shake = Math.min(0.8, this.shake + amount);
  }

  spawnParticle(x, y, z, vx, vy, vz, color, life) {
    const i = this.pCursor;
    this.pCursor = (this.pCursor + 1) % this.maxParticles;
    this.pPos[i * 3] = x;
    this.pPos[i * 3 + 1] = y;
    this.pPos[i * 3 + 2] = z;
    this.pVel[i * 3] = vx;
    this.pVel[i * 3 + 1] = vy;
    this.pVel[i * 3 + 2] = vz;
    const c = new THREE.Color(color);
    this.pCol[i * 3] = c.r;
    this.pCol[i * 3 + 1] = c.g;
    this.pCol[i * 3 + 2] = c.b;
    this.pLife[i] = life;
    this.pMaxLife[i] = life;
  }

  burst(pos, color = 0xa855f7, count = 24, speed = 5, life = 0.55, upward = 1.5) {
    for (let n = 0; n < count; n++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.3 + Math.random() * 0.7);
      const vy = (Math.random() - 0.2) * speed * 0.6 + upward;
      this.spawnParticle(pos.x, pos.y, pos.z, Math.cos(a) * s, vy, Math.sin(a) * s, color, life * (0.6 + Math.random() * 0.6));
    }
  }

  transient(mesh, life, onUpdate = null, onDone = null) {
    this.scene.add(mesh);
    const item = { mesh, life, maxLife: life, onUpdate, onDone, dead: false };
    this.transients.push(item);
    return item;
  }

  tracer(from, to, color = 0xfde68a, width = 0.025, life = 0.09) {
    const len = from.distanceTo(to);
    if (len < 0.05) return;
    const mat = this.tracerMat.clone();
    mat.color.setHex(color);
    const mesh = new THREE.Mesh(this.unitCyl, mat);
    mesh.scale.set(width, len, width);
    mesh.position.copy(from).add(to).multiplyScalar(0.5);
    _dir.copy(to).sub(from).normalize();
    mesh.quaternion.setFromUnitVectors(UP, _dir);
    this.transient(mesh, life, (it) => {
      it.mesh.material.opacity = 0.9 * (it.life / it.maxLife);
    });
  }

  beam(from, to, color = 0xc084fc, radius = 0.55, life = 0.45) {
    const len = from.distanceTo(to);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
    const glowMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
    const grp = new THREE.Group();
    const glow = new THREE.Mesh(this.unitCyl, glowMat);
    glow.scale.set(radius, len, radius);
    const core = new THREE.Mesh(this.unitCyl, coreMat);
    core.scale.set(radius * 0.42, len, radius * 0.42);
    grp.add(glow, core);
    grp.position.copy(from).add(to).multiplyScalar(0.5);
    _dir.copy(to).sub(from).normalize();
    grp.quaternion.setFromUnitVectors(UP, _dir);
    this.transient(grp, life, (it) => {
      const k = it.life / it.maxLife;
      glowMat.opacity = 0.75 * k;
      coreMat.opacity = 0.95 * k;
      glow.scale.x = glow.scale.z = radius * (0.7 + 0.5 * k);
    });
    for (let i = 0; i < 40; i++) {
      const t = Math.random();
      const p = from.clone().lerp(to, t);
      this.burst(p, color, 2, 3, 0.4, 0.5);
    }
  }

  ring(pos, color = 0xa855f7, maxRadius = 4, life = 0.5, y = 0.06, vertical = false, yaw = 0) {
    const geo = new THREE.RingGeometry(0.85, 1.0, 40);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos.x, vertical ? pos.y : (pos.y || 0) + y, pos.z);
    if (vertical) mesh.rotation.y = yaw;
    else mesh.rotation.x = -Math.PI / 2;
    this.transient(mesh, life, (it) => {
      const t = 1 - it.life / it.maxLife;
      const s = Math.max(0.05, maxRadius * t);
      mesh.scale.set(s, s, s);
      mat.opacity = 0.9 * (1 - t);
    });
  }

  slashArc(pos, yaw, color = 0xffffff, radius = 1.6, life = 0.25, tilt = 0) {
    const geo = new THREE.TorusGeometry(radius, 0.07, 6, 32, Math.PI * 1.15);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    mesh.rotation.set(0, yaw, -Math.PI * 0.08 + tilt);
    this.transient(mesh, life, (it) => {
      const t = 1 - it.life / it.maxLife;
      mesh.scale.setScalar(1 + t * 0.5);
      mat.opacity = 1 - t;
    });
  }

  blackFlash(pos) {
    this.ring(pos, 0xef4444, 5.5, 0.45, 0, true, Math.random() * Math.PI);
    this.ring(pos, 0x111111, 4.0, 0.4, 0.1);
    // jagged red-black lightning bolts
    for (let b = 0; b < 7; b++) {
      const pts = [pos.clone()];
      const a = Math.random() * Math.PI * 2;
      let cur = pos.clone();
      for (let s = 0; s < 5; s++) {
        cur = cur.clone().add(new THREE.Vector3(
          Math.cos(a) * 0.7 + (Math.random() - 0.5) * 0.8,
          (Math.random() - 0.3) * 0.9,
          Math.sin(a) * 0.7 + (Math.random() - 0.5) * 0.8
        ));
        pts.push(cur);
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color: b % 2 ? 0xff1744 : 0xffffff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending });
      const line = new THREE.Line(geo, mat);
      this.transient(line, 0.32, (it) => { mat.opacity = it.life / it.maxLife; });
    }
    this.burst(pos, 0xff1744, 45, 8, 0.5, 2);
    this.addShake(0.45);
    sfx.blackFlash();
  }

  chargeOrbs(getCasterEye, duration = 0.7) {
    const red = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    const blue = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 14), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    const grp = new THREE.Group();
    grp.add(red, blue);
    this.transient(grp, duration, (it) => {
      const eye = getCasterEye();
      grp.position.copy(eye.pos).add(eye.forward.clone().multiplyScalar(1.1));
      const t = 1 - it.life / it.maxLife;
      const r = 0.75 * (1 - t) + 0.06;
      const a = t * 18;
      red.position.set(Math.cos(a) * r, Math.sin(a * 1.3) * 0.1, Math.sin(a) * r);
      blue.position.set(-Math.cos(a) * r, -Math.sin(a * 1.3) * 0.1, -Math.sin(a) * r);
      red.scale.setScalar(1 + t * 0.8);
      blue.scale.setScalar(1 + t * 0.8);
    });
  }

  wolfPounce(from, dir, color = 0x38bdf8) {
    const grp = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending });
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.6, 6), mat);
    body.rotation.x = Math.PI / 2;
    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.4, 4), mat);
    earL.position.set(-0.2, 0.3, 0.45);
    const earR = earL.clone();
    earR.position.x = 0.2;
    grp.add(body, earL, earR);
    grp.position.copy(from);
    grp.lookAt(from.clone().add(dir));
    const start = from.clone();
    this.transient(grp, 0.35, (it) => {
      const t = 1 - it.life / it.maxLife;
      grp.position.copy(start).addScaledVector(dir, t * 9);
      mat.opacity = 0.85 * (1 - t * 0.6);
      if (Math.random() < 0.7) this.burst(grp.position, color, 2, 1.5, 0.3, 0.5);
    });
  }

  gravityOrb(pos, color = 0x60a5fa) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.9, 18, 18), mat);
    mesh.position.copy(pos);
    this.transient(mesh, 0.45, (it) => {
      const t = 1 - it.life / it.maxLife;
      mesh.scale.setScalar(1 - t * 0.85);
      mat.opacity = 0.85 * (1 - t);
    });
    this.burst(pos, color, 30, 4, 0.4, 0.5);
  }

  shadowPool(pos, radius = 4.5, duration = 6) {
    const grp = new THREE.Group();
    const discMat = new THREE.MeshBasicMaterial({ color: 0x020617, transparent: true, opacity: 0.85, depthWrite: false });
    const rimMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 36), discMat);
    disc.rotation.x = -Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.RingGeometry(radius - 0.12, radius, 36), rimMat);
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.015;
    grp.add(disc, rim);
    grp.position.set(pos.x, Math.max(0.04, pos.y + 0.04), pos.z);
    this.transient(grp, duration, (it) => {
      rimMat.opacity = 0.4 + Math.sin(performance.now() * 0.008) * 0.25;
      if (Math.random() < 0.5) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * radius;
        this.spawnParticle(pos.x + Math.cos(a) * r, grp.position.y + 0.1, pos.z + Math.sin(a) * r, 0, 1.4, 0, 0x38bdf8, 0.7);
      }
      if (it.life < 0.5) discMat.opacity = it.life * 1.7;
    });
  }

  warningCircle(pos, radius = 2.5, duration = 1.0, onTrigger = null) {
    const fillMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const grp = new THREE.Group();
    const fill = new THREE.Mesh(new THREE.CircleGeometry(radius, 32), fillMat);
    fill.rotation.x = -Math.PI / 2;
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 0.1, radius, 32), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.01;
    grp.add(fill, ring);
    grp.position.set(pos.x, Math.max(0.05, pos.y + 0.05), pos.z);
    this.transient(grp, duration, (it) => {
      const t = 1 - it.life / it.maxLife;
      fill.scale.setScalar(Math.max(0.05, t));
      fillMat.opacity = 0.25 + t * 0.45;
    }, () => {
      if (onTrigger) onTrigger();
      this.eruption(grp.position, radius);
    });
  }

  eruption(pos, radius = 2.5) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 2.8, 5),
        new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
      );
      spike.position.set(pos.x + Math.cos(a) * radius * 0.5, pos.y, pos.z + Math.sin(a) * radius * 0.5);
      this.transient(spike, 0.45, (it) => {
        const t = 1 - it.life / it.maxLife;
        spike.position.y = pos.y + Math.sin(t * Math.PI) * 1.4;
        spike.material.opacity = 0.85 * (1 - t);
      });
    }
    this.ring(pos, 0x38bdf8, radius + 0.5, 0.35);
    this.burst(pos.clone().add(new THREE.Vector3(0, 0.6, 0)), 0x38bdf8, 30, 5, 0.5, 3);
    sfx.slash();
  }

  shrineDomain(casterPos, radius = 10, duration = 6) {
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.85, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius - 0.18, radius, 64), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(casterPos.x, 0.08, casterPos.z);
    this.transient(ring, duration, (it) => {
      ringMat.opacity = Math.min(0.85, it.life * 0.8) * (0.7 + Math.sin(performance.now() * 0.012) * 0.3);
    });
    // Demonic shrine silhouette behind caster
    const shrine = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: 0x450a0a, transparent: true, opacity: 0.85 });
    const glow = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending });
    for (let t = 0; t < 3; t++) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(5 - t * 1.2, 1.8, 4 - t), mat);
      box.position.y = 0.9 + t * 1.8;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(4 - t * 0.9, 1.1, 4), glow);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 2.1 + t * 1.8;
      shrine.add(box, roof);
    }
    shrine.position.set(casterPos.x, 0, casterPos.z);
    shrine.scale.setScalar(0.01);
    this.transient(shrine, duration, (it) => {
      const t = 1 - it.life / it.maxLife;
      const s = Math.min(1, t * 5) * Math.min(1, it.life * 2);
      shrine.scale.setScalar(Math.max(0.01, s));
    });
  }

  voidDomain(pos, duration = 3) {
    const grp = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: i % 2 ? 0xffffff : 0xc084fc, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending });
      const torus = new THREE.Mesh(new THREE.TorusGeometry(2.2 + i * 0.6, 0.05, 8, 48), mat);
      torus.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      grp.add(torus);
    }
    grp.position.copy(pos);
    this.transient(grp, duration, (it, dt) => {
      grp.children.forEach((c, idx) => {
        c.rotation.x += dt * (0.5 + idx * 0.3);
        c.rotation.y += dt * (0.7 + idx * 0.2);
        c.material.opacity = Math.min(0.8, it.life);
      });
      if (Math.random() < 0.8) this.burst(pos, 0xffffff, 3, 4, 0.5, 1);
    });
  }

  deployGloo(pos, yaw, owner, colliders) {
    // Limit 4 active gloo walls per owner; remove oldest
    const owned = this.glooWalls.filter((g) => g.owner === owner);
    if (owned.length >= 4) this.destroyGloo(owned[0], false);

    const w = 3.2, h = 2.5, d = 0.32;
    const col = new BoxCollider(pos.x, pos.y + h / 2, pos.z, w, h, d, yaw, { isGloo: true, owner, walkable: true });
    const geo = new THREE.BoxGeometry(w, h, d);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.35,
      transparent: true, opacity: 0.72, roughness: 0.15, metalness: 0.3,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(col.center);
    mesh.rotation.y = yaw;
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.9 })
    );
    mesh.add(edges);
    // inner gloo pattern bars
    for (let i = -1; i <= 1; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, h * 0.85, d + 0.02), new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.35 }));
      bar.position.x = i * 0.95;
      mesh.add(bar);
    }
    this.scene.add(mesh);
    col.mesh = mesh;
    colliders.push(col);
    const gloo = { col, mesh, mat, life: 12, owner };
    this.glooWalls.push(gloo);
    this.burst(col.center, 0xbae6fd, 20, 3, 0.4, 1);
    sfx.gloo();
    return gloo;
  }

  destroyGloo(gloo, withFx = true) {
    if (!gloo || !gloo.col.active) return;
    gloo.col.active = false;
    const idx = this.arena.colliders.indexOf(gloo.col);
    if (idx >= 0) this.arena.colliders.splice(idx, 1);
    this.scene.remove(gloo.mesh);
    gloo.mesh.geometry.dispose();
    const gi = this.glooWalls.indexOf(gloo);
    if (gi >= 0) this.glooWalls.splice(gi, 1);
    if (withFx) {
      this.burst(gloo.col.center, 0xbae6fd, 34, 5, 0.55, 2);
      sfx.shatter();
    }
  }

  clearGlooInBeam(from, dir, length, halfWidth = 1.4) {
    for (const g of [...this.glooWalls]) {
      const rel = g.col.center.clone().sub(from);
      const along = rel.dot(dir);
      if (along < -1 || along > length + 1) continue;
      const perp = rel.clone().addScaledVector(dir, -along).length();
      if (perp <= halfWidth + 1.5) this.destroyGloo(g, true);
    }
  }

  clearRound() {
    for (const g of [...this.glooWalls]) this.destroyGloo(g, false);
    for (const it of this.transients) {
      it.dead = true;
      this.scene.remove(it.mesh);
    }
    this.transients = [];
    this.pLife.fill(0);
    this.shake = 0;
  }

  update(dt) {
    // Particles
    for (let i = 0; i < this.maxParticles; i++) {
      if (this.pLife[i] <= 0) {
        this.pPos[i * 3 + 1] = -999;
        continue;
      }
      this.pLife[i] -= dt;
      this.pVel[i * 3 + 1] -= 4.5 * dt;
      this.pPos[i * 3] += this.pVel[i * 3] * dt;
      this.pPos[i * 3 + 1] += this.pVel[i * 3 + 1] * dt;
      this.pPos[i * 3 + 2] += this.pVel[i * 3 + 2] * dt;
      const k = Math.max(0, this.pLife[i] / this.pMaxLife[i]);
      this.pCol[i * 3] *= 0.985;
      this.pCol[i * 3 + 1] *= 0.985;
      this.pCol[i * 3 + 2] *= 0.985;
      if (k <= 0) this.pPos[i * 3 + 1] = -999;
    }
    this.pGeo.attributes.position.needsUpdate = true;
    this.pGeo.attributes.color.needsUpdate = true;

    // Transients
    for (let i = this.transients.length - 1; i >= 0; i--) {
      const it = this.transients[i];
      it.life -= dt;
      if (it.onUpdate) it.onUpdate(it, dt);
      if (it.life <= 0) {
        this.scene.remove(it.mesh);
        if (it.onDone) it.onDone();
        it.mesh.traverse?.((o) => {
          if (o.geometry && o.geometry !== this.unitCyl) o.geometry.dispose?.();
          if (o.material && o.material !== this.tracerMat) {
            if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose?.());
            else o.material.dispose?.();
          }
        });
        this.transients.splice(i, 1);
      }
    }

    // Gloo walls
    for (const g of [...this.glooWalls]) {
      g.life -= dt;
      if (g.life < 1.2) g.mat.opacity = 0.72 * Math.max(0.1, g.life / 1.2);
      if (g.life <= 0) this.destroyGloo(g, true);
    }

    this.shake = Math.max(0, this.shake - dt * 1.8);
  }
}
