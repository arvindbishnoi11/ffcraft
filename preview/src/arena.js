import * as THREE from 'three';

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();

export class BoxCollider {
  constructor(cx, cy, cz, w, h, d, yaw = 0, opts = {}) {
    this.type = 'box';
    this.center = new THREE.Vector3(cx, cy, cz);
    this.half = new THREE.Vector3(w / 2, h / 2, d / 2);
    this.yaw = yaw;
    this.cos = Math.cos(yaw);
    this.sin = Math.sin(yaw);
    this.top = cy + h / 2;
    this.bottom = cy - h / 2;
    this.walkable = opts.walkable !== false;
    this.isGloo = !!opts.isGloo;
    this.owner = opts.owner || null;
    this.hp = opts.hp ?? Infinity;
    this.id = opts.id || null;
    this.mesh = null;
    this.active = true;
  }

  toLocalXZ(x, z, out) {
    const dx = x - this.center.x;
    const dz = z - this.center.z;
    out.x = dx * this.cos - dz * this.sin;
    out.z = dx * this.sin + dz * this.cos;
    return out;
  }

  raycast(origin, dir, maxDist) {
    if (!this.active) return null;
    const ox = origin.x - this.center.x;
    const oz = origin.z - this.center.z;
    const lx = ox * this.cos - oz * this.sin;
    const lz = ox * this.sin + oz * this.cos;
    const ldx = dir.x * this.cos - dir.z * this.sin;
    const ldz = dir.x * this.sin + dir.z * this.cos;
    const lo = [lx, origin.y - this.center.y, lz];
    const ld = [ldx, dir.y, ldz];
    const h = [this.half.x, this.half.y, this.half.z];
    let tmin = 0;
    let tmax = maxDist;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(ld[i]) < 1e-8) {
        if (lo[i] < -h[i] || lo[i] > h[i]) return null;
      } else {
        let t1 = (-h[i] - lo[i]) / ld[i];
        let t2 = (h[i] - lo[i]) / ld[i];
        if (t1 > t2) [t1, t2] = [t2, t1];
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) return null;
      }
    }
    return tmin;
  }

  // Push a vertical capsule (feet at pos.y) out in XZ; returns ground height if standing on top.
  resolve(pos, radius, height, velY) {
    if (!this.active) return -Infinity;
    if (pos.y >= this.top - 0.001) {
      // Horizontally inside? then can stand on top
      this.toLocalXZ(pos.x, pos.z, _v1);
      if (Math.abs(_v1.x) <= this.half.x + radius * 0.6 && Math.abs(_v1.z) <= this.half.z + radius * 0.6) {
        return this.top;
      }
      return -Infinity;
    }
    if (pos.y + height <= this.bottom + 0.01) return -Infinity;
    // Step-up small ledges (<= 0.32m)
    if (this.walkable && this.top - pos.y <= 0.32 && velY <= 0.1) {
      this.toLocalXZ(pos.x, pos.z, _v1);
      if (Math.abs(_v1.x) <= this.half.x + radius * 0.5 && Math.abs(_v1.z) <= this.half.z + radius * 0.5) {
        return this.top;
      }
    }
    this.toLocalXZ(pos.x, pos.z, _v1);
    const cx = Math.max(-this.half.x, Math.min(this.half.x, _v1.x));
    const cz = Math.max(-this.half.z, Math.min(this.half.z, _v1.z));
    let dx = _v1.x - cx;
    let dz = _v1.z - cz;
    const distSq = dx * dx + dz * dz;
    if (distSq >= radius * radius) return -Infinity;
    if (distSq > 1e-8) {
      const dist = Math.sqrt(distSq);
      const push = radius - dist;
      dx = (dx / dist) * push;
      dz = (dz / dist) * push;
    } else {
      const px = this.half.x - Math.abs(_v1.x);
      const pz = this.half.z - Math.abs(_v1.z);
      if (px < pz) {
        dx = (_v1.x >= 0 ? 1 : -1) * (px + radius);
        dz = 0;
      } else {
        dx = 0;
        dz = (_v1.z >= 0 ? 1 : -1) * (pz + radius);
      }
    }
    // rotate push back to world (inverse of toLocal)
    pos.x += dx * this.cos + dz * this.sin;
    pos.z += -dx * this.sin + dz * this.cos;
    return -Infinity;
  }
}

export class CylinderCollider {
  constructor(cx, cy, cz, radius, height, opts = {}) {
    this.type = 'cylinder';
    this.center = new THREE.Vector3(cx, cy, cz);
    this.radius = radius;
    this.height = height;
    this.top = cy + height / 2;
    this.bottom = cy - height / 2;
    this.walkable = opts.walkable !== false;
    this.isGloo = false;
    this.active = true;
    this.id = opts.id || null;
    this.mesh = null;
  }

  raycast(origin, dir, maxDist) {
    if (!this.active) return null;
    const ox = origin.x - this.center.x;
    const oz = origin.z - this.center.z;
    const a = dir.x * dir.x + dir.z * dir.z;
    const b = 2 * (ox * dir.x + oz * dir.z);
    const c = ox * ox + oz * oz - this.radius * this.radius;
    let t = null;
    if (a > 1e-8) {
      const disc = b * b - 4 * a * c;
      if (disc < 0) return null;
      const sq = Math.sqrt(disc);
      const t0 = (-b - sq) / (2 * a);
      const t1 = (-b + sq) / (2 * a);
      if (t0 >= 0 && t0 <= maxDist) t = t0;
      else if (t1 >= 0 && t1 <= maxDist) t = t1;
    }
    if (t === null) {
      if (Math.abs(dir.y) < 1e-8) return null;
      const ty = ((dir.y > 0 ? this.bottom : this.top) - origin.y) / dir.y;
      if (ty < 0 || ty > maxDist) return null;
      t = ty;
    }
    const y = origin.y + dir.y * t;
    if (y < this.bottom - 1e-4 || y > this.top + 1e-4) return null;
    return t;
  }

  resolve(pos, radius, height, velY) {
    if (!this.active) return -Infinity;
    const dx = pos.x - this.center.x;
    const dz = pos.z - this.center.z;
    const distSq = dx * dx + dz * dz;
    if (pos.y >= this.top - 0.001) {
      if (distSq <= (this.radius + radius * 0.5) ** 2) return this.top;
      return -Infinity;
    }
    if (pos.y + height <= this.bottom + 0.01) return -Infinity;
    if (this.walkable && this.top - pos.y <= 0.32 && velY <= 0.1) {
      if (distSq <= (this.radius + radius * 0.4) ** 2) return this.top;
    }
    const rr = this.radius + radius;
    if (distSq >= rr * rr) return -Infinity;
    const dist = Math.sqrt(Math.max(distSq, 1e-8));
    pos.x = this.center.x + (dx / dist) * rr;
    pos.z = this.center.z + (dz / dist) * rr;
    return -Infinity;
  }
}

function makeFloorTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#171320';
  g.fillRect(0, 0, 512, 512);
  const tile = 128;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      const shade = 22 + ((x + y) % 2) * 6 + Math.floor(Math.random() * 5);
      g.fillStyle = `rgb(${shade},${shade - 3},${shade + 8})`;
      g.fillRect(x * tile + 3, y * tile + 3, tile - 6, tile - 6);
      g.strokeStyle = 'rgba(120,90,170,0.10)';
      g.lineWidth = 2;
      g.strokeRect(x * tile + 8, y * tile + 8, tile - 16, tile - 16);
    }
  }
  for (let i = 0; i < 1800; i++) {
    g.fillStyle = `rgba(255,255,255,${Math.random() * 0.03})`;
    g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBrickTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#0d0b12';
  g.fillRect(0, 0, 512, 256);
  const bw = 64;
  const bh = 32;
  for (let row = 0; row < 8; row++) {
    const off = (row % 2) * (bw / 2);
    for (let col = -1; col < 9; col++) {
      const r = 38 + Math.floor(Math.random() * 14);
      g.fillStyle = `rgb(${r},${r - 8},${r + 4})`;
      g.fillRect(col * bw + off + 2, row * bh + 2, bw - 4, bh - 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRuneTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 512, 512);
  g.translate(256, 256);
  g.strokeStyle = '#c084fc';
  g.shadowColor = '#a855f7';
  g.shadowBlur = 14;
  for (const r of [230, 206, 150, 90]) {
    g.lineWidth = r === 206 ? 4 : 2;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.stroke();
  }
  g.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    g.save();
    g.rotate((i * Math.PI) / 4);
    g.beginPath();
    g.moveTo(90, 0);
    g.lineTo(228, 0);
    g.stroke();
    // talisman glyph marks
    g.strokeRect(168, -10, 24, 20);
    g.beginPath();
    g.moveTo(172, -5);
    g.lineTo(188, 5);
    g.moveTo(188, -5);
    g.lineTo(172, 5);
    g.stroke();
    g.restore();
  }
  // inner cursed star
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const r = i % 2 === 0 ? 148 : 92;
    if (i === 0) g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTalismanTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#f5efe0';
  g.fillRect(8, 4, 48, 248);
  g.strokeStyle = '#b91c1c';
  g.lineWidth = 3;
  g.strokeRect(12, 10, 40, 236);
  g.fillStyle = '#111';
  g.font = 'bold 22px serif';
  g.textAlign = 'center';
  ['呪', '術', '封', '印'].forEach((ch, i) => g.fillText(ch, 32, 56 + i * 52));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildArena(scene) {
  const colliders = [];
  const group = new THREE.Group();
  group.name = 'CursedShrineArena';
  scene.add(group);

  const addBox = (cx, cy, cz, w, h, d, mat, yaw = 0, opts = {}) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(cx, cy, cz);
    mesh.rotation.y = yaw;
    group.add(mesh);
    if (opts.noCollide) return mesh;
    const col = new BoxCollider(cx, cy, cz, w, h, d, yaw, opts);
    col.mesh = mesh;
    colliders.push(col);
    return mesh;
  };

  // Materials
  const floorMat = new THREE.MeshStandardMaterial({ map: makeFloorTexture(), roughness: 0.85, metalness: 0.15 });
  const brickMat = new THREE.MeshStandardMaterial({ map: makeBrickTexture(), roughness: 0.9 });
  const darkStone = new THREE.MeshStandardMaterial({ color: 0x272233, roughness: 0.8, metalness: 0.2 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x4c1d95, emissive: 0x6d28d9, emissiveIntensity: 0.8, roughness: 0.4 });
  const toriiMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.55, metalness: 0.1 });
  const toriiTopMat = new THREE.MeshStandardMaterial({ color: 0x1f1719, roughness: 0.6 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.5, metalness: 0.7, roughness: 0.3 });
  const sandMat = new THREE.MeshStandardMaterial({ color: 0x57503f, roughness: 1.0 });
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.6, roughness: 0.15, metalness: 0.4 });

  // Floor (36 x 56) + outer apron
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(36.8, 56.8), floorMat);
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);

  // Lane markings (subtle glowing lines)
  const laneMat = new THREE.MeshBasicMaterial({ color: 0x6d28d9, transparent: true, opacity: 0.35 });
  for (const x of [-11.3, 11.3]) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 52), laneMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(x, 0.012, 0);
    group.add(line);
  }

  // Outer walls (indestructible)
  addBox(-18.4, 3, 0, 0.8, 6, 57.6, brickMat);
  addBox(18.4, 3, 0, 0.8, 6, 57.6, brickMat);
  addBox(0, 3, -28.4, 37.6, 6, 0.8, brickMat);
  addBox(0, 3, 28.4, 37.6, 6, 0.8, brickMat);
  // Wall caps (violet emissive trim)
  addBox(-18.4, 6.05, 0, 0.95, 0.15, 57.8, trimMat, 0, { noCollide: true });
  addBox(18.4, 6.05, 0, 0.95, 0.15, 57.8, trimMat, 0, { noCollide: true });
  addBox(0, 6.05, -28.4, 37.8, 0.15, 0.95, trimMat, 0, { noCollide: true });
  addBox(0, 6.05, 28.4, 37.8, 0.15, 0.95, trimMat, 0, { noCollide: true });

  // Spawn pads (walkable 0.24m step)
  const padBlue = new THREE.MeshStandardMaterial({ color: 0x0c4a6e, emissive: 0x0284c7, emissiveIntensity: 0.7, roughness: 0.4 });
  const padRed = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xdc2626, emissiveIntensity: 0.7, roughness: 0.4 });
  addBox(0, 0.12, -22.4, 5, 0.24, 4.2, darkStone);
  addBox(0, 0.12, 22.4, 5, 0.24, 4.2, darkStone);
  addBox(0, 0.25, -22.4, 4.7, 0.03, 3.9, padBlue, 0, { noCollide: true });
  addBox(0, 0.25, 22.4, 4.7, 0.03, 3.9, padRed, 0, { noCollide: true });

  // Center octagonal cursed dais (r=4.6, h=1.0 head-glitch cover, jumpable)
  const daisMesh = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.85, 1.0, 8), darkStone);
  daisMesh.position.set(0, 0.5, 0);
  group.add(daisMesh);
  const daisCol = new CylinderCollider(0, 0.5, 0, 4.45, 1.0, { id: 'dais' });
  daisCol.mesh = daisMesh;
  colliders.push(daisCol);

  const runeTex = makeRuneTexture();
  const runeMat = new THREE.MeshBasicMaterial({ map: runeTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const runeDisc = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 8.6), runeMat);
  runeDisc.rotation.x = -Math.PI / 2;
  runeDisc.position.set(0, 1.015, 0);
  group.add(runeDisc);

  const daisRing = new THREE.Mesh(new THREE.TorusGeometry(4.55, 0.06, 8, 8), trimMat);
  daisRing.rotation.x = Math.PI / 2;
  daisRing.position.set(0, 1.02, 0);
  group.add(daisRing);

  // Torii gate straddling center (pillars at x=±5.4, open duel lane through center)
  for (const sx of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 5.2, 12), toriiMat);
    pillar.position.set(sx * 5.4, 2.6, 0);
    group.add(pillar);
    const pcol = new CylinderCollider(sx * 5.4, 2.6, 0, 0.42, 5.2, { walkable: false });
    pcol.mesh = pillar;
    colliders.push(pcol);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.22, 12), goldMat);
    band.position.set(sx * 5.4, 4.15, 0);
    group.add(band);
  }
  addBox(0, 4.45, 0, 12.0, 0.42, 0.5, toriiMat, 0, { noCollide: true });
  addBox(0, 5.25, 0, 13.2, 0.5, 0.72, toriiTopMat, 0, { noCollide: true });
  addBox(0, 5.55, 0, 13.6, 0.14, 0.8, toriiMat, 0, { noCollide: true });

  // Long side walls at x=±12 (two segments each, mid gap)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(sx * 12, 2.0, sz * 8.5, 1.0, 4.0, 10.5, brickMat);
      addBox(sx * 12, 4.05, sz * 8.5, 1.15, 0.12, 10.6, trimMat, 0, { noCollide: true });
    }
  }

  // Cursed pillars at (±6, ±8) with talismans
  const talTex = makeTalismanTexture();
  const talMat = new THREE.MeshStandardMaterial({ map: talTex, emissive: 0xffffff, emissiveMap: talTex, emissiveIntensity: 0.35, side: THREE.DoubleSide });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(sx * 6, 1.75, sz * 8, 1.6, 3.5, 1.6, darkStone);
      addBox(sx * 6, 3.55, sz * 8, 1.9, 0.18, 1.9, trimMat, 0, { noCollide: true });
      addBox(sx * 6, 0.15, sz * 8, 2.0, 0.3, 2.0, darkStone);
      for (let f = 0; f < 4; f++) {
        const tal = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 1.35), talMat);
        const a = (f * Math.PI) / 2;
        tal.position.set(sx * 6 + Math.sin(a) * 0.815, 2.15, sz * 8 + Math.cos(a) * 0.815);
        tal.rotation.y = a;
        group.add(tal);
      }
    }
  }

  // Sandbag low cover at (±10, 0)
  for (const sx of [-1, 1]) {
    addBox(sx * 10, 0.5, 0, 2.4, 1.0, 1.2, sandMat);
    addBox(sx * 10, 1.02, 0, 2.2, 0.06, 1.0, darkStone, 0, { noCollide: true });
  }

  // Rubble walls at (±15, ±17), angled 30 deg toward center (mirrored)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(sx * 15, 1.25, sz * 17, 1.2, 2.5, 3.2, brickMat, sx * sz * (Math.PI / 6));
    }
  }

  // Water shrines at (0, ±12) — low cover on rush lane
  for (const sz of [-1, 1]) {
    addBox(0, 0.45, sz * 12, 3.2, 0.9, 0.9, darkStone);
    addBox(0, 0.92, sz * 12, 2.9, 0.05, 0.65, waterMat, 0, { noCollide: true });
  }

  // Corner stone lanterns + limited dynamic lights
  const lanternPositions = [
    [-15.5, -24], [15.5, -24], [-15.5, 24], [15.5, 24],
  ];
  for (const [lx, lz] of lanternPositions) {
    addBox(lx, 0.6, lz, 0.7, 1.2, 0.7, darkStone);
    addBox(lx, 1.35, lz, 1.0, 0.3, 1.0, toriiTopMat, 0, { noCollide: true });
    const flame = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xd8b4fe })
    );
    flame.position.set(lx, 1.05, lz);
    group.add(flame);
    const pl = new THREE.PointLight(0xa855f7, 6, 12, 2);
    pl.position.set(lx, 1.6, lz);
    group.add(pl);
  }
  const centerLight = new THREE.PointLight(0xa855f7, 8, 18, 2);
  centerLight.position.set(0, 3.4, 0);
  group.add(centerLight);

  // Ambient ember particles (2 emitters worth, single Points draw call)
  const emberCount = 160;
  const emberGeo = new THREE.BufferGeometry();
  const ePos = new Float32Array(emberCount * 3);
  const eSpeed = new Float32Array(emberCount);
  for (let i = 0; i < emberCount; i++) {
    ePos[i * 3] = (Math.random() - 0.5) * 32;
    ePos[i * 3 + 1] = Math.random() * 6;
    ePos[i * 3 + 2] = (Math.random() - 0.5) * 52;
    eSpeed[i] = 0.25 + Math.random() * 0.6;
  }
  emberGeo.setAttribute('position', new THREE.BufferAttribute(ePos, 3));
  const emberMat = new THREE.PointsMaterial({
    color: 0xf0abfc, size: 0.09, transparent: true, opacity: 0.8,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const embers = new THREE.Points(emberGeo, emberMat);
  group.add(embers);

  // Waypoints for bot cover movement (mirrored lanes)
  const waypoints = [
    new THREE.Vector3(-8.6, 0, 4.5), new THREE.Vector3(8.6, 0, 4.5),
    new THREE.Vector3(-8.6, 0, -4.5), new THREE.Vector3(8.6, 0, -4.5),
    new THREE.Vector3(-14.5, 0, 6), new THREE.Vector3(14.5, 0, 6),
    new THREE.Vector3(-14.5, 0, -6), new THREE.Vector3(14.5, 0, -6),
    new THREE.Vector3(-4.2, 0, 10.5), new THREE.Vector3(4.2, 0, 10.5),
    new THREE.Vector3(-4.2, 0, -10.5), new THREE.Vector3(4.2, 0, -10.5),
    new THREE.Vector3(-9, 0, 16), new THREE.Vector3(9, 0, 16),
    new THREE.Vector3(-9, 0, -16), new THREE.Vector3(9, 0, -16),
    new THREE.Vector3(0, 1.0, 0),
  ];

  return {
    group,
    colliders,
    runeDisc,
    daisRing,
    embers,
    eSpeed,
    waypoints,
    bounds: { minX: -17.55, maxX: 17.55, minZ: -27.55, maxZ: 27.55 },
    update(dt, time) {
      runeDisc.rotation.z = time * 0.12;
      trimMat.emissiveIntensity = 0.65 + Math.sin(time * 2.2) * 0.2;
      const arr = embers.geometry.attributes.position.array;
      for (let i = 0; i < emberCount; i++) {
        arr[i * 3 + 1] += eSpeed[i] * dt;
        arr[i * 3] += Math.sin(time + i) * 0.08 * dt;
        if (arr[i * 3 + 1] > 6) arr[i * 3 + 1] = 0;
      }
      embers.geometry.attributes.position.needsUpdate = true;
    },
  };
}

// Ray vs fighter capsule (body cylinder + head sphere). Returns { dist, head } or null.
export function raycastFighter(origin, dir, maxDist, fighter) {
  if (!fighter.alive) return null;
  const p = fighter.pos; // feet position
  // Head sphere at feet + 1.55, radius 0.26
  const headCenter = _v2.set(p.x, p.y + 1.55, p.z);
  const oc = _v3.copy(origin).sub(headCenter);
  const b = oc.dot(dir);
  const c = oc.lengthSq() - 0.27 * 0.27;
  const disc = b * b - c;
  if (disc >= 0) {
    const t = -b - Math.sqrt(disc);
    if (t >= 0 && t <= maxDist) return { dist: t, head: true };
  }
  // Body cylinder from y+0.05 to y+1.38, radius 0.42
  const r = 0.42;
  const ox = origin.x - p.x;
  const oz = origin.z - p.z;
  const a = dir.x * dir.x + dir.z * dir.z;
  if (a < 1e-8) return null;
  const hb = 2 * (ox * dir.x + oz * dir.z);
  const hc = ox * ox + oz * oz - r * r;
  const hd = hb * hb - 4 * a * hc;
  if (hd < 0) return null;
  const sq = Math.sqrt(hd);
  let t = (-hb - sq) / (2 * a);
  if (t < 0) t = (-hb + sq) / (2 * a);
  if (t < 0 || t > maxDist) return null;
  const y = origin.y + dir.y * t;
  if (y < p.y + 0.02 || y > p.y + 1.42) return null;
  return { dist: t, head: false };
}

export function raycastWorld(origin, dir, maxDist, colliders, opts = {}) {
  let best = maxDist;
  let hitCol = null;
  for (const col of colliders) {
    if (!col.active) continue;
    if (opts.ignoreGloo && col.isGloo) continue;
    if (opts.glooOnly && !col.isGloo) continue;
    const t = col.raycast(origin, dir, best);
    if (t !== null && t < best) {
      best = t;
      hitCol = col;
    }
  }
  return { dist: best, collider: hitCol, blocked: !!hitCol };
}

export function hasLineOfSight(a, b, colliders, ignoreGloo = false) {
  const dir = _v1.copy(b).sub(a);
  const dist = dir.length();
  if (dist < 0.01) return true;
  dir.divideScalar(dist);
  const hit = raycastWorld(a, dir, dist - 0.15, colliders, { ignoreGloo });
  return !hit.blocked;
}

// Move fighter with gravity + collision push-out against arena & gloo colliders.
export function moveWithCollisions(fighter, deltaMove, colliders, bounds, dt) {
  const p = fighter.pos;
  p.x += deltaMove.x;
  p.z += deltaMove.z;
  fighter.velY -= 22 * dt;
  p.y += fighter.velY * dt;

  let ground = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (const col of colliders) {
      const top = col.resolve(p, fighter.radius, fighter.height, fighter.velY);
      if (top > ground) ground = top;
    }
  }
  if (p.y <= ground) {
    p.y = ground;
    fighter.velY = 0;
    fighter.grounded = true;
  } else {
    fighter.grounded = false;
  }
  p.x = Math.max(bounds.minX, Math.min(bounds.maxX, p.x));
  p.z = Math.max(bounds.minZ, Math.min(bounds.maxZ, p.z));
}
