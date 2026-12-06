import * as THREE from 'three';
import { buildArena, moveWithCollisions } from './arena.js';
import { EffectsManager } from './effects.js';
import { createFighter, CombatSystem, eyePos, forwardFromAngles } from './combat.js';
import { BotController } from './bot.js';
import { KITS, MAX_HP, MAX_EP, ROUND_TIME, PREP_TIME, ROUNDS_TO_WIN, TOTAL_ROUNDS, getRandomKit } from './kits.js';
import { sfx, unlockAudio } from './audio.js';

const _v = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();

function buildSky(scene) {
  scene.background = new THREE.Color(0x070510);
  scene.fog = new THREE.FogExp2(0x140d24, 0.022);

  const hemi = new THREE.HemisphereLight(0x8b7ec8, 0x120a1c, 1.15);
  scene.add(hemi);
  const moonLight = new THREE.DirectionalLight(0xc7d2fe, 1.35);
  moonLight.position.set(-18, 32, -14);
  scene.add(moonLight);

  // Stars
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(500 * 3);
  for (let i = 0; i < 500; i++) {
    const a = Math.random() * Math.PI * 2;
    const el = Math.random() * Math.PI * 0.45 + 0.08;
    const r = 180;
    starPos[i * 3] = Math.cos(a) * Math.cos(el) * r;
    starPos[i * 3 + 1] = Math.sin(el) * r;
    starPos[i * 3 + 2] = Math.sin(a) * Math.cos(el) * r;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe0e7ff, size: 0.7, sizeAttenuation: true, fog: false }));
  scene.add(stars);

  // Blood-violet moon
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(9, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xf5d0fe, fog: false })
  );
  moon.position.set(-55, 70, -120);
  scene.add(moon);
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(12, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, fog: false })
  );
  halo.position.copy(moon.position);
  scene.add(halo);
}

function buildViewModel(camera) {
  const vm = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.75, roughness: 0.32 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.65 });
  const accent = new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0xa855f7, emissiveIntensity: 0.9, roughness: 0.4 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.8 });

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.42), metal);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8), metal);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.02, -0.4);
  const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.08, 0.22), wood);
  handguard.position.set(0, -0.005, -0.26);
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.09), metal);
  mag.position.set(0, -0.12, -0.08);
  mag.rotation.x = 0.25;
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, 0.24), wood);
  stock.position.set(0, -0.02, 0.3);
  const sight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.06), accent);
  sight.position.set(0, 0.075, -0.1);
  const runeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.02, 0.3), accent);
  runeStrip.position.set(0, 0.025, 0.0);
  const gloveR = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.12), new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.9 }));
  gloveR.position.set(0.02, -0.09, 0.12);
  const gloveL = gloveR.clone();
  gloveL.position.set(-0.01, -0.06, -0.26);

  const flashMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), flashMat);
  flash.position.set(0, 0.02, -0.63);
  flash.visible = false;

  vm.add(receiver, barrel, handguard, mag, stock, sight, runeStrip, gloveR, gloveL, flash);
  vm.position.set(0.26, -0.24, -0.42);
  camera.add(vm);
  return { vm, accent, flash, recoil: 0, flashTime: 0, bob: 0 };
}

export class CursedDuelGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(78, window.innerWidth / window.innerHeight, 0.05, 260);
    this.scene.add(this.camera);
    buildSky(this.scene);
    this.arena = buildArena(this.scene);
    this.fx = new EffectsManager(this.scene, this.arena);
    this.view = buildViewModel(this.camera);

    this.state = 'menu';
    this.resumeState = 'fight';
    this.playerKitId = 'yuji';
    this.enemyChoice = 'random';
    this.difficulty = 'pro';
    this.round = 1;
    this.scores = { player: 0, bot: 0 };
    this.roundWins = { player: [], bot: [] };
    this.timer = ROUND_TIME;
    this.prepTimer = PREP_TIME;
    this.endTimer = 0;
    this.suddenDeath = false;
    this.lastCountdownSec = -1;
    this.roundResult = null;
    this.elapsed = 0;
    this.menuOrbit = 0;

    this.keys = new Set();
    this.mouseDown = false;
    this.touchMove = { x: 0, y: 0 };
    this.touchFire = false;
    this.isTouch = window.matchMedia('(pointer: coarse)').matches;
    this.paused = false;
    this.announceTimer = 0;
    this.subTimer = 0;
    this.hurtFlash = 0;
    this.hitmarkTimer = 0;
    this.domainOverlay = { type: null, time: 0 };
    this.pendingRoundReset = false;
    this.lockUnavailable = false;
    this.lookDragging = false;
    this.lockCheckTimer = null;

    this.player = createFighter('player', 'yuji', true, this.scene, 0x38bdf8);
    this.bot = createFighter('bot', 'sukuna', false, this.scene, 0xef4444);

    this.ui = this.collectUi();
    this.combat = new CombatSystem({
      arena: this.arena,
      fx: this.fx,
      player: this.player,
      bot: this.bot,
      events: {
        damageNumber: (pos, amt, opts) => this.showDamageNumber(pos, amt, opts),
        playerHurt: () => { this.hurtFlash = Math.min(1, this.hurtFlash + 0.45); },
        hitmarker: (head) => this.showHitmarker(head),
        weaponKick: () => { this.view.recoil = Math.min(0.12, this.view.recoil + 0.045); this.view.flashTime = 0.045; },
        kill: (src, tgt, ability) => this.onKill(src, tgt, ability),
        announce: (title, sub, dur) => this.announce(title, sub, dur),
        toast: (msg) => this.toast(msg),
        domainCast: (caster, name, type, dur) => this.onDomainCast(caster, name, type, dur),
      },
    });
    this.botAI = new BotController(this.bot, this.player, this.combat, this.arena);
    this.combat.resetRound();

    this.bindInput();
    window.addEventListener('resize', () => this.onResize());
    this.clock = new THREE.Clock();
  }

  collectUi() {
    const id = (s) => document.getElementById(s);
    return {
      menu: id('menu'), hud: id('hud'), pause: id('pause'), result: id('result'),
      timer: id('hud-timer'), round: id('hud-round'), pDots: id('p-dots'), eDots: id('e-dots'),
      pName: id('hud-player-name'), pKit: id('hud-player-kit'), eName: id('hud-enemy-name'), eKit: id('hud-enemy-kit'),
      hpFill: id('hp-fill'), hpText: id('hp-text'), epFill: id('ep-fill'), epText: id('ep-text'),
      ammo: id('ammo-mag'), reloadHint: id('reload-hint'), statusTags: id('status-tags'),
      announcer: id('announcer'), subAnnouncer: id('sub-announcer'), markInd: id('mark-indicator'),
      hitmarker: id('hitmarker'), vignette: id('damage-vignette'), domainOv: id('domain-overlay'), blindOv: id('blind-overlay'),
      floating: id('floating-layer'),
      skills: { s1: id('skill-q'), s2: id('skill-e'), ult: id('skill-r'), gloo: id('skill-g') },
      resultTitle: id('result-title'), resultScore: id('result-score'), resultSummary: id('result-summary'), resultEyebrow: id('result-eyebrow'),
      touch: id('touch-controls'),
      fallbackFire: id('fallback-fire'), lockHint: id('lock-hint'),
    };
  }

  enableFallbackLook() {
    if (this.isTouch || document.pointerLockElement === this.canvas) return;
    this.lockUnavailable = true;
    this.canvas.classList.add('drag-aim');
    const inMatch = this.state !== 'menu' && this.state !== 'matchEnd';
    this.ui.fallbackFire.classList.toggle('hidden', !inMatch);
    this.ui.lockHint.classList.toggle('hidden', !inMatch);
  }

  setLoadout(playerKitId, enemyChoice, difficulty) {
    this.playerKitId = playerKitId;
    this.enemyChoice = enemyChoice;
    this.difficulty = difficulty;
    const enemyKitId = enemyChoice === 'mirror' ? playerKitId : (enemyChoice === 'random' ? getRandomKit() : enemyChoice);

    // Rebuild fighter meshes with chosen kits
    this.scene.remove(this.player.visual.root);
    this.scene.remove(this.bot.visual.root);
    this.player = createFighter('player', playerKitId, true, this.scene, 0x38bdf8);
    this.bot = createFighter('bot', enemyKitId, false, this.scene, 0xef4444);
    this.combat.player = this.player;
    this.combat.bot = this.bot;
    this.botAI.bot = this.bot;
    this.botAI.player = this.player;
    this.botAI.setDifficulty(difficulty);
    this.view.accent.color.setHex(KITS[playerKitId].color);
    this.view.accent.emissive.setHex(KITS[playerKitId].color);

    const pk = KITS[playerKitId];
    const ek = KITS[enemyKitId];
    this.ui.pName.textContent = 'YOU · TEAM 1';
    this.ui.pKit.textContent = pk.name;
    this.ui.eName.textContent = `${difficulty.toUpperCase()} BOT · TEAM 2`;
    this.ui.eKit.textContent = ek.name;
    this.ui.skills.s1.querySelector('.skill-name').textContent = pk.s1.name;
    this.ui.skills.s2.querySelector('.skill-name').textContent = pk.s2.name;
    this.ui.skills.ult.querySelector('.skill-name').textContent = pk.ult.name;
    for (const k of ['s1', 's2', 'ult']) {
      this.ui.skills[k].style.borderColor = k === 'ult' ? 'rgba(250,204,21,0.55)' : pk.css;
    }
  }

  startMatch() {
    unlockAudio();
    this.scores = { player: 0, bot: 0 };
    this.roundWins = { player: [], bot: [] };
    this.round = 1;
    this.player.stats = { damage: 0, headshots: 0, domains: 0, kills: 0, abilities: 0 };
    this.bot.stats = { damage: 0, headshots: 0, domains: 0, kills: 0, abilities: 0 };
    this.ui.menu.classList.add('hidden');
    this.ui.result.classList.add('hidden');
    this.ui.pause.classList.add('hidden');
    this.ui.hud.classList.remove('hidden');
    if (this.isTouch) this.ui.touch.classList.remove('hidden');
    this.renderDots();
    this.startRound();
    this.requestLock();
  }

  startRound() {
    this.combat.resetRound();
    this.botAI.reset();
    this.timer = ROUND_TIME;
    this.prepTimer = PREP_TIME;
    this.suddenDeath = false;
    this.lastCountdownSec = -1;
    this.roundResult = null;
    this.domainOverlay = { type: null, time: 0 };
    this.ui.domainOv.className = '';
    this.ui.domainOv.style.opacity = 0;
    this.state = 'prep';
    this.combat.roundActive = false;
    this.announce(`ROUND ${this.round}`, `${this.player.kit.name}  VS  ${this.bot.kit.name}`, 1.6);
    this.updateHud();
  }

  requestLock() {
    if (this.isTouch) return;
    if (document.pointerLockElement === this.canvas) return;
    clearTimeout(this.lockCheckTimer);
    try {
      const p = this.canvas.requestPointerLock?.();
      if (p && typeof p.catch === 'function') {
        p.catch(() => this.enableFallbackLook());
      } else if (!this.canvas.requestPointerLock) {
        this.enableFallbackLook();
        return;
      }
    } catch (_) {
      this.enableFallbackLook();
      return;
    }
    // If an iframe/browser silently ignores pointer lock, enable drag-aim fallback shortly after
    this.lockCheckTimer = setTimeout(() => {
      if (document.pointerLockElement !== this.canvas && (this.state === 'fight' || this.state === 'prep')) {
        this.enableFallbackLook();
      }
    }, 650);
  }

  pause() {
    if (this.state === 'menu' || this.state === 'matchEnd') return;
    this.paused = true;
    this.mouseDown = false;
    this.ui.pause.classList.remove('hidden');
    if (document.pointerLockElement) document.exitPointerLock?.();
  }

  resume() {
    this.paused = false;
    this.ui.pause.classList.add('hidden');
    this.requestLock();
  }

  quitToMenu() {
    this.paused = false;
    this.state = 'menu';
    this.combat.roundActive = false;
    this.mouseDown = false;
    this.keys.clear();
    if (document.pointerLockElement) document.exitPointerLock?.();
    this.ui.pause.classList.add('hidden');
    this.ui.result.classList.add('hidden');
    this.ui.hud.classList.add('hidden');
    this.ui.touch.classList.add('hidden');
    this.ui.menu.classList.remove('hidden');
    this.ui.fallbackFire.classList.add('hidden');
    this.ui.lockHint.classList.add('hidden');
    this.ui.domainOv.style.opacity = 0;
    this.ui.blindOv.style.opacity = 0;
    this.ui.vignette.style.opacity = 0;
  }

  bindInput() {
    window.addEventListener('keydown', (e) => {
      if (this.state === 'menu') return;
      if (e.code === 'Escape') {
        if (!this.paused) this.pause();
        return;
      }
      if (this.paused || this.state === 'matchEnd') return;
      this.keys.add(e.code);
      if (e.repeat) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (this.player.grounded && this.player.stun <= 0 && (this.state === 'fight' || this.state === 'prep')) {
          this.player.velY = 7.4;
        }
      } else if (e.code === 'KeyQ') {
        this.combat.castSkill(this.player, 's1');
      } else if (e.code === 'KeyE') {
        this.combat.castSkill(this.player, 's2');
      } else if (e.code === 'KeyR') {
        this.combat.castSkill(this.player, 'ult');
      } else if (e.code === 'KeyG') {
        this.combat.tryGloo(this.player);
      } else if (e.code === 'KeyF') {
        this.combat.startReload(this.player);
      }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
      if (this.state === 'fight' || this.state === 'prep') this.pause();
    });

    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement === this.canvas) {
        clearTimeout(this.lockCheckTimer);
        this.lockUnavailable = false;
        this.lookDragging = false;
        this.canvas.classList.remove('drag-aim');
        this.ui.fallbackFire.classList.add('hidden');
        this.ui.lockHint.classList.add('hidden');
      } else if (!this.isTouch && !this.lockUnavailable && (this.state === 'fight' || this.state === 'prep') && !this.paused) {
        this.pause();
      }
    });

    document.addEventListener('mousemove', (e) => {
      if (this.paused || this.state === 'menu' || this.state === 'matchEnd') return;
      const locked = document.pointerLockElement === this.canvas;
      if (!locked && !(this.lockUnavailable && this.lookDragging)) return;
      if (this.player.stun > 0 && this.domainOverlay.type === 'void') return;
      const sens = locked ? 0.0021 : 0.0038;
      const dx = e.movementX || 0;
      const dy = e.movementY || 0;
      this.player.yaw -= dx * sens;
      this.player.pitch = Math.max(-1.35, Math.min(1.35, this.player.pitch - dy * sens));
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (this.state === 'menu' || this.state === 'matchEnd' || this.paused) return;
      if (!this.isTouch && document.pointerLockElement !== this.canvas) {
        if (this.lockUnavailable) {
          if (e.button === 0) this.lookDragging = true;
          if (e.button === 2) this.combat.tryGloo(this.player);
        } else {
          this.requestLock();
        }
        return;
      }
      if (e.button === 0) this.mouseDown = true;
      if (e.button === 2) this.combat.tryGloo(this.player);
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) { this.mouseDown = false; this.lookDragging = false; }
    });

    const ff = this.ui.fallbackFire;
    ff.addEventListener('mousedown', (e) => { e.preventDefault(); e.stopPropagation(); this.mouseDown = true; });
    ff.addEventListener('mouseup', (e) => { e.stopPropagation(); this.mouseDown = false; });
    ff.addEventListener('mouseleave', () => { this.mouseDown = false; });
    ff.addEventListener('touchstart', (e) => { e.preventDefault(); this.mouseDown = true; }, { passive: false });
    ff.addEventListener('touchend', () => { this.mouseDown = false; });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // HUD skill buttons
    for (const [slot, btn] of Object.entries(this.ui.skills)) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.paused) return;
        if (slot === 'gloo') this.combat.tryGloo(this.player);
        else this.combat.castSkill(this.player, slot);
        this.requestLock();
      });
    }

    if (this.isTouch) this.bindTouch();
  }

  bindTouch() {
    const joy = document.getElementById('joystick');
    const knob = document.getElementById('joystick-knob');
    let joyId = null;
    const setJoy = (t) => {
      const r = joy.getBoundingClientRect();
      let dx = t.clientX - (r.left + r.width / 2);
      let dy = t.clientY - (r.top + r.height / 2);
      const max = r.width * 0.36;
      const len = Math.hypot(dx, dy);
      if (len > max) { dx = (dx / len) * max; dy = (dy / len) * max; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.touchMove.x = dx / max;
      this.touchMove.y = -dy / max;
    };
    joy.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      joyId = t.identifier;
      setJoy(t);
      e.preventDefault();
    }, { passive: false });
    joy.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) if (t.identifier === joyId) setJoy(t);
      e.preventDefault();
    }, { passive: false });
    const endJoy = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === joyId) {
          joyId = null;
          this.touchMove.x = this.touchMove.y = 0;
          knob.style.transform = 'translate(0,0)';
        }
      }
    };
    joy.addEventListener('touchend', endJoy);
    joy.addEventListener('touchcancel', endJoy);

    let lookId = null;
    let lastX = 0, lastY = 0;
    this.canvas.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      lookId = t.identifier;
      lastX = t.clientX;
      lastY = t.clientY;
    });
    this.canvas.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === lookId) {
          this.player.yaw -= (t.clientX - lastX) * 0.005;
          this.player.pitch = Math.max(-1.3, Math.min(1.3, this.player.pitch - (t.clientY - lastY) * 0.005));
          lastX = t.clientX;
          lastY = t.clientY;
        }
      }
    });
    this.canvas.addEventListener('touchend', (e) => {
      for (const t of e.changedTouches) if (t.identifier === lookId) lookId = null;
    });

    document.querySelectorAll('[data-touch]').forEach((btn) => {
      const act = btn.dataset.touch;
      btn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (act === 'fire') this.touchFire = true;
        if (act === 'jump' && this.player.grounded && this.player.stun <= 0) this.player.velY = 7.4;
      }, { passive: false });
      btn.addEventListener('touchend', () => { if (act === 'fire') this.touchFire = false; });
    });
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  announce(title, sub = '', dur = 1.8) {
    this.ui.announcer.textContent = title;
    this.ui.announcer.classList.add('show');
    this.announceTimer = dur;
    if (sub) this.toast(sub, dur);
  }

  toast(msg, dur = 2.2) {
    this.ui.subAnnouncer.textContent = msg;
    this.ui.subAnnouncer.classList.add('show');
    this.subTimer = dur;
  }

  showHitmarker(head) {
    this.hitmarkTimer = 0.14;
    this.ui.hitmarker.classList.toggle('head', head);
    this.ui.hitmarker.style.opacity = 1;
  }

  showDamageNumber(worldPos, amount, opts) {
    _v.copy(worldPos).project(this.camera);
    if (_v.z > 1) return;
    if (opts.self) return; // vignette + HP bar already communicates self damage
    const x = (_v.x * 0.5 + 0.5) * window.innerWidth + (Math.random() - 0.5) * 24;
    const y = (-_v.y * 0.5 + 0.5) * window.innerHeight;
    const el = document.createElement('div');
    el.className = `dmg-num${opts.head ? ' head' : ''}${opts.trueDmg ? ' true' : ''}`;
    el.textContent = opts.label || (opts.head ? `${amount} HS` : `${amount}`);
    el.style.left = `${x}px`;
    el.style.top = `${y}px`;
    this.ui.floating.appendChild(el);
    setTimeout(() => el.remove(), 880);
  }

  onDomainCast(caster, name, type, dur) {
    const who = caster.isPlayer ? 'YOUR' : 'ENEMY';
    this.announce(name.toUpperCase(), `${who} ${caster.kit.name} · ${type === 'shrine' ? 'Stay beyond 10m or break line!' : type === 'chimera' ? 'Keep moving — dodge the red circles!' : type === 'void' ? 'Information Overload!' : 'Next close hit deals 2.5x!'}`, 2.2);
    if (type === 'void' || type === 'shrine' || type === 'chimera') {
      this.domainOverlay = { type, time: type === 'void' ? 1.2 : dur };
    }
  }

  onKill(source, target, ability) {
    if (this.state !== 'fight') return;
    const playerWon = target === this.bot;
    this.endRound(playerWon ? 'player' : 'bot', `${source ? source.kit.name : 'Cursed Energy'} · ${ability}`);
  }

  endRound(winner, reason) {
    if (this.state !== 'fight') return;
    this.state = 'roundEnd';
    this.combat.roundActive = false;
    this.endTimer = 3.0;
    this.roundResult = winner;
    if (winner === 'player') {
      this.scores.player++;
      this.roundWins.player.push(true);
      sfx.victory();
      this.announce('CURSED VICTORY!', `Round ${this.round} won — ${reason}`, 2.6);
    } else if (winner === 'bot') {
      this.scores.bot++;
      this.roundWins.bot.push(true);
      sfx.defeat();
      this.announce('ROUND LOST', `${this.bot.kit.name} takes Round ${this.round} — ${reason}`, 2.6);
    } else {
      this.announce('ROUND DRAW', reason, 2.6);
    }
    this.renderDots();
  }

  endMatch() {
    this.state = 'matchEnd';
    this.combat.roundActive = false;
    this.mouseDown = false;
    if (document.pointerLockElement) document.exitPointerLock?.();
    const won = this.scores.player > this.scores.bot;
    const champ = won ? this.player : this.bot;
    this.ui.resultEyebrow.textContent = won ? 'VICTORY · BEST OF 5' : 'DEFEAT · BEST OF 5';
    this.ui.resultTitle.textContent = won ? 'STRONGEST SORCERER' : 'CURSED DEFEAT';
    this.ui.resultTitle.style.color = won ? '#facc15' : '#f87171';
    this.ui.resultScore.textContent = `${this.scores.player} — ${this.scores.bot}`;
    const s = this.player.stats;
    this.ui.resultSummary.innerHTML =
      `MVP: <b>${champ.kit.name}</b> (${champ.kit.title})<br>` +
      `Your damage: <b>${Math.round(s.damage)}</b> · Headshots: <b>${s.headshots}</b> · Kills: <b>${s.kills}</b> · Domains/Ult: <b>${s.domains}</b>`;
    this.ui.hud.classList.add('hidden');
    this.ui.touch.classList.add('hidden');
    this.ui.fallbackFire.classList.add('hidden');
    this.ui.lockHint.classList.add('hidden');
    this.ui.result.classList.remove('hidden');
    this.ui.domainOv.style.opacity = 0;
    this.ui.blindOv.style.opacity = 0;
    if (won) sfx.victory(); else sfx.defeat();
  }

  renderDots() {
    const make = (container, count, enemy) => {
      container.innerHTML = '';
      for (let i = 0; i < ROUNDS_TO_WIN; i++) {
        const dot = document.createElement('i');
        if (i < count) dot.className = 'won';
        container.appendChild(dot);
      }
    };
    make(this.ui.pDots, this.scores.player, false);
    make(this.ui.eDots, this.scores.bot, true);
  }

  updatePlayer(dt) {
    const p = this.player;
    if (!p.alive) return;
    const canMove = this.state === 'fight' || this.state === 'prep';
    let mx = 0, mz = 0;
    if (canMove && p.stun <= 0) {
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) mz += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) mz -= 1;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
      mz += this.touchMove.y;
      mx += this.touchMove.x;
    }
    forwardFromAngles(p.yaw, 0, _fwd);
    _fwd.y = 0;
    _fwd.normalize();
    _right.set(Math.cos(p.yaw), 0, -Math.sin(p.yaw));
    _v.set(0, 0, 0).addScaledVector(_fwd, mz).addScaledVector(_right, mx);
    if (_v.lengthSq() > 1) _v.normalize();
    const speed = 6.6 * (p.slow > 0 ? 0.65 : 1);
    _v.multiplyScalar(speed * dt);
    const oldX = p.pos.x, oldZ = p.pos.z;
    moveWithCollisions(p, _v, this.arena.colliders, this.arena.bounds, dt);
    // During prep, keep players near their half (no rushing before Fight)
    if (this.state === 'prep') {
      if (p.pos.z > -16) p.pos.z = -16;
      if (this.bot.pos.z < 16) this.bot.pos.z = 16;
    }
    p.isMoving = Math.hypot(p.pos.x - oldX, p.pos.z - oldZ) > 0.002;

    if (this.state === 'fight' && (this.mouseDown || this.touchFire || this.keys.has('Enter') || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'))) {
      this.combat.tryFire(p);
    }
  }

  updateCamera(dt) {
    const p = this.player;
    if (this.state === 'menu') {
      this.menuOrbit += dt * 0.12;
      const r = 24;
      this.camera.position.set(Math.sin(this.menuOrbit) * r, 11, Math.cos(this.menuOrbit) * r);
      this.camera.lookAt(0, 1.8, 0);
      this.view.vm.visible = false;
      return;
    }
    this.view.vm.visible = this.state !== 'matchEnd';
    eyePos(p, this.camera.position);
    if (!p.alive) this.camera.position.y = p.pos.y + 0.6;
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(p.pitch, p.yaw, 0);
    if (this.fx.shake > 0) {
      const s = this.fx.shake * 0.12;
      this.camera.position.x += (Math.random() - 0.5) * s;
      this.camera.position.y += (Math.random() - 0.5) * s;
      this.camera.rotation.z = (Math.random() - 0.5) * s * 0.4;
    }
    // Viewmodel recoil + walk bob
    const v = this.view;
    v.recoil = Math.max(0, v.recoil - dt * 0.55);
    if (p.isMoving && p.grounded) v.bob += dt * 10;
    const bobX = Math.sin(v.bob) * 0.012 * (p.isMoving && p.grounded ? 1 : 0);
    const bobY = Math.abs(Math.cos(v.bob)) * 0.012 * (p.isMoving && p.grounded ? 1 : 0);
    if (p.reloading > 0) {
      v.vm.position.set(0.24, -0.33, -0.38);
      v.vm.rotation.set(-0.45, 0.2, 0.25);
    } else if (p.windup) {
      v.vm.position.set(0.2, -0.28, -0.36);
      v.vm.rotation.set(0.15, -0.2, 0);
    } else {
      v.vm.position.set(0.26 + bobX, -0.24 - bobY, -0.42 + v.recoil);
      v.vm.rotation.set(v.recoil * 1.4, 0, 0);
    }
    v.flashTime -= dt;
    v.flash.visible = v.flashTime > 0;
    if (v.flash.visible) v.flash.scale.setScalar(0.8 + Math.random() * 0.6);
  }

  updateHud() {
    const p = this.player;
    const hpPct = Math.max(0, (p.hp / MAX_HP) * 100);
    const epPct = Math.min(100, (p.ep / MAX_EP) * 100);
    this.ui.hpFill.style.width = `${hpPct}%`;
    this.ui.hpFill.classList.toggle('low', hpPct <= 35);
    this.ui.hpText.textContent = Math.ceil(p.hp);
    this.ui.epFill.style.width = `${epPct}%`;
    this.ui.epFill.classList.toggle('ready', p.ep >= MAX_EP);
    this.ui.epText.textContent = `${Math.floor(p.ep)} / ${MAX_EP}`;
    this.ui.ammo.textContent = p.reloading > 0 ? '--' : p.ammo;
    this.ui.reloadHint.textContent = p.reloading > 0 ? 'RELOADING…' : (p.ammo <= 6 ? 'F · RELOAD' : '');

    const secs = Math.max(0, Math.ceil(this.timer));
    const mm = Math.floor(secs / 60);
    const ss = String(secs % 60).padStart(2, '0');
    this.ui.timer.textContent = this.suddenDeath ? 'SD' : `${mm}:${ss}`;
    this.ui.timer.classList.toggle('urgent', this.suddenDeath || secs <= 15);
    this.ui.round.textContent = `ROUND ${Math.min(this.round, TOTAL_ROUNDS)} · FIRST TO 3`;

    for (const slot of ['s1', 's2', 'gloo']) {
      const btn = this.ui.skills[slot];
      const maxCd = slot === 'gloo' ? 1.4 : p.kit[slot].cd;
      const cd = p.cds[slot];
      btn.querySelector('.skill-mask').style.height = `${maxCd > 0 ? (cd / maxCd) * 100 : 0}%`;
      btn.querySelector('.skill-cd').textContent = cd > 0.05 ? cd.toFixed(cd < 3 ? 1 : 0) : '';
    }
    const ultBtn = this.ui.skills.ult;
    ultBtn.classList.toggle('ready', p.ep >= MAX_EP);
    ultBtn.querySelector('.skill-mask').style.height = `${100 - epPct}%`;
    ultBtn.querySelector('.skill-cd').textContent = p.ep >= MAX_EP ? 'READY' : `${Math.floor(epPct)}%`;

    this.ui.markInd.classList.toggle('hidden', !(p.kit.id === 'nobara' && this.bot.markedBy === p && this.bot.markTime > 0));

    const tags = [];
    if (p.blackFlash > 0) tags.push(`BLACK FLASH ${p.blackFlash.toFixed(1)}s`);
    if (p.burnTime > 0) tags.push('BURNING');
    if (p.slow > 0) tags.push('SLOWED');
    if (p.stun > 0) tags.push('STUNNED');
    if (p.markTime > 0) tags.push(`NAILED ${p.markTime.toFixed(1)}s`);
    if (p.windup) tags.push('CHARGING PURPLE');
    this.ui.statusTags.innerHTML = tags.map((t) => `<span>${t}</span>`).join('');
  }

  updateOverlays(dt) {
    if (this.announceTimer > 0) {
      this.announceTimer -= dt;
      if (this.announceTimer <= 0) this.ui.announcer.classList.remove('show');
    }
    if (this.subTimer > 0) {
      this.subTimer -= dt;
      if (this.subTimer <= 0) this.ui.subAnnouncer.classList.remove('show');
    }
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 1.8);
    const lowHpGlow = this.player.hp < 60 && this.player.alive && this.state === 'fight' ? 0.25 + Math.sin(this.elapsed * 6) * 0.1 : 0;
    this.ui.vignette.style.opacity = Math.min(1, this.hurtFlash + lowHpGlow);

    if (this.hitmarkTimer > 0) {
      this.hitmarkTimer -= dt;
      if (this.hitmarkTimer <= 0) this.ui.hitmarker.style.opacity = 0;
    }

    // Dynamic domain overlays (enemy shrine/chimera persist only while active on player)
    let ovType = null;
    let ovOpacity = 0;
    if (this.domainOverlay.time > 0) {
      this.domainOverlay.time -= dt;
      if (this.domainOverlay.type === 'void') {
        ovType = 'void';
        ovOpacity = Math.min(0.92, this.domainOverlay.time * 1.5);
      }
    }
    if (this.bot.shrine.active > 0 && this.player.alive) {
      ovType = 'shrine';
      ovOpacity = this.player.pos.distanceTo(this.bot.shrine.center) <= 10.5 ? 0.9 : 0.35;
    } else if (this.bot.chimera.active > 0 && this.player.alive && ovType !== 'void') {
      ovType = 'chimera';
      ovOpacity = Math.min(0.85, this.bot.chimera.active);
    }
    if (ovType) {
      if (this.ui.domainOv.dataset.cur !== ovType) {
        this.ui.domainOv.className = ovType;
        this.ui.domainOv.dataset.cur = ovType;
      }
      this.ui.domainOv.style.opacity = ovOpacity;
    } else {
      this.ui.domainOv.style.opacity = 0;
      this.ui.domainOv.dataset.cur = '';
    }
    this.ui.blindOv.style.opacity = this.player.blind > 0 ? Math.min(0.85, this.player.blind * 2.8) : 0;
  }

  tick() {
    const rawDt = this.clock.getDelta();
    const dt = Math.min(rawDt, 0.05);
    if (!this.paused) {
      this.elapsed += dt;
      this.arena.update(dt, this.elapsed);

      if (this.state === 'prep') {
        this.prepTimer -= dt;
        const sec = Math.ceil(this.prepTimer);
        if (sec !== this.lastCountdownSec && sec > 0) {
          this.lastCountdownSec = sec;
          this.announce(String(sec), 'Get ready — headshots deal 55!', 0.8);
          sfx.countdown();
        }
        if (this.prepTimer <= 0) {
          this.state = 'fight';
          this.combat.roundActive = true;
          this.announce('FIGHT!', 'Best of 5 · Unlimited Gloo Walls', 1.0);
          sfx.bell();
        }
      } else if (this.state === 'fight') {
        if (!this.suddenDeath) {
          this.timer -= dt;
          if (this.timer <= 0) {
            const pPct = this.player.hp / MAX_HP;
            const bPct = this.bot.hp / MAX_HP;
            if (Math.abs(pPct - bPct) < 0.005) {
              this.suddenDeath = true;
              this.announce('SUDDEN DEATH', 'Equal HP — next damage wins!', 2.0);
              // Overtime: both fighters drop to <=30 HP so the next clean hit decides it
              this.player.hp = Math.min(this.player.hp, 30);
              this.bot.hp = Math.min(this.bot.hp, 30);
            } else {
              this.endRound(pPct > bPct ? 'player' : 'bot', `Time out · HP ${Math.ceil(this.player.hp)} vs ${Math.ceil(this.bot.hp)}`);
            }
          }
        }
      } else if (this.state === 'roundEnd') {
        this.endTimer -= dt;
        if (this.endTimer <= 0) {
          if (this.scores.player >= ROUNDS_TO_WIN || this.scores.bot >= ROUNDS_TO_WIN) {
            this.endMatch();
          } else {
            this.round++;
            if (this.enemyChoice === 'random' && this.round > 1) {
              // Keep same kits through a match for fairness; only reroll on Play Again
            }
            this.startRound();
          }
        }
      }

      if (this.state !== 'menu' && this.state !== 'matchEnd') {
        this.updatePlayer(dt);
        this.botAI.update(dt);
        this.combat.update(dt);
        this.updateHud();
      }
      this.fx.update(dt);
      this.updateOverlays(dt);
    }
    this.updateCamera(this.paused ? 0 : dt);
    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(() => this.tick());
  }

  run() {
    this.tick();
  }
}
