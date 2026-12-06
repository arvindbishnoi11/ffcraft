import { CursedDuelGame } from './game.js';
import { KIT_LIST, KITS } from './kits.js';
import { setMuted, isMuted, unlockAudio } from './audio.js';

const SIGILS = { yuji: '拳', megumi: '影', nobara: '釘', gojo: '∞', sukuna: '斬' };

const canvas = document.getElementById('game-canvas');
const game = new CursedDuelGame(canvas);
window.__cursedDuel = game; // exposed for automated smoke tests / tuning

let selectedKit = 'gojo';

function renderKitCards() {
  const wrap = document.getElementById('kit-cards');
  wrap.innerHTML = '';
  for (const kit of KIT_LIST) {
    const card = document.createElement('div');
    card.className = `kit-card${kit.id === selectedKit ? ' selected' : ''}`;
    card.style.setProperty('--kit', kit.css);
    card.innerHTML = `
      <div class="kit-sigil">${SIGILS[kit.id] || '呪'}</div>
      <h3>${kit.name}</h3>
      <div class="kit-title">${kit.title}</div>
    `;
    card.addEventListener('click', () => {
      selectedKit = kit.id;
      unlockAudio();
      renderKitCards();
      renderDetail();
    });
    wrap.appendChild(card);
  }
}

function renderDetail() {
  const k = KITS[selectedKit];
  const el = document.getElementById('kit-detail');
  el.style.borderColor = k.css;
  el.innerHTML = `
    <div class="desc"><b style="color:${k.css}">${k.name}</b><br>${k.desc}</div>
    <div class="ab"><b>[Q] ${k.s1.name} <span class="cd">· ${k.s1.cd}s</span></b>${k.s1.desc}</div>
    <div class="ab"><b>[E] ${k.s2.name} <span class="cd">· ${k.s2.cd}s</span></b>${k.s2.desc}</div>
    <div class="ab"><b>[R] ${k.ult.name} <span class="cd">· 200 CE</span></b>${k.ult.desc}</div>
  `;
}

renderKitCards();
renderDetail();

document.getElementById('start-btn').addEventListener('click', () => {
  const enemyChoice = document.getElementById('enemy-kit-select').value;
  const difficulty = document.getElementById('difficulty-select').value;
  game.setLoadout(selectedKit, enemyChoice, difficulty);
  game.startMatch();
});

document.getElementById('resume-btn').addEventListener('click', () => game.resume());
document.getElementById('quit-btn').addEventListener('click', () => game.quitToMenu());
document.getElementById('menu-btn').addEventListener('click', () => game.quitToMenu());
document.getElementById('rematch-btn').addEventListener('click', () => {
  const enemyChoice = document.getElementById('enemy-kit-select').value;
  const difficulty = document.getElementById('difficulty-select').value;
  game.setLoadout(selectedKit, enemyChoice, difficulty);
  game.startMatch();
});

const muteBtn = document.getElementById('mute-btn');
muteBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  setMuted(!isMuted());
  muteBtn.textContent = isMuted() ? '🔇' : '🔊';
});

game.run();
