import { CocaColaStage3D } from './can3d.js';
import { AsmrAudioEngine } from './audio.js';
import { FLAVOR_CONFIGS } from './textures.js';

/**
 * Main Application Controller
 * Coordinates:
 * - Prologue Pull-Tab Crack (Click + Drag-Down Gesture + Silent Entry option)
 * - Scrollytelling progress & acoustic scroll-velocity fizz modulation
 * - Act II 360° Free Drag Sandbox + Classic Trinity Flavor Switcher + Shake Physics
 */

const canvas = document.getElementById('webgl-stage');
const stage3d = new CocaColaStage3D(canvas);
const audio = new AsmrAudioEngine();

// DOM Elements
const body = document.body;
const prologueOverlay = document.getElementById('prologue-overlay');
const pullTabBtn = document.getElementById('pull-tab-trigger');
const pullHintLabel = document.getElementById('pull-hint-label');
const enterMutedBtn = document.getElementById('enter-muted-btn');
const audioToggleBtn = document.getElementById('audio-toggle');
const audioLabel = document.getElementById('audio-label');

const actPills = document.querySelectorAll('.act-pill');
const flavorBtns = document.querySelectorAll('[data-flavor-btn]');
const sandboxDragZone = document.getElementById('sandbox-drag-zone');
const dragCursorHint = document.getElementById('drag-cursor-hint');
const btnShake = document.getElementById('btn-shake');
const btnReset = document.getElementById('btn-reset');
const backToTopBtn = document.getElementById('back-to-top');

// Readout DOM
const flavorIndexEl = document.getElementById('flavor-index');
const flavorTitleEl = document.getElementById('flavor-title');
const flavorTaglineEl = document.getElementById('flavor-tagline');
const statTempEl = document.getElementById('stat-temp');
const statBarEl = document.getElementById('stat-bar');
const statKcalEl = document.getElementById('stat-kcal');
const heroTempEl = document.getElementById('hero-temp');
const heroPressureEl = document.getElementById('hero-pressure');

let isExperienceUnlocked = false;
let lastScrollY = window.scrollY;

/* -------------------------------------------------------------------------- */
/* 1. PROLOGUE: PULL-TAB CRACK (CLICK OR DRAG-DOWN GESTURE)                   */
/* -------------------------------------------------------------------------- */
function unlockExperience({ silent = false } = {}) {
  if (isExperienceUnlocked) return;
  isExperienceUnlocked = true;

  if (silent) {
    audio.isMuted = true;
    syncAudioButtonUI();
  } else {
    audio.isMuted = false;
    audio.playPullTabCrack();
    syncAudioButtonUI();
  }

  stage3d.triggerOpenCan();

  // Smoothly fade out Prologue overlay after user witnesses the pull-tab crack
  window.setTimeout(() => {
    prologueOverlay.classList.add('is-unlocked');
    body.classList.remove('locked-prologue');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, 340);
}

// Support both tactile downward pull gesture AND simple click on the Pull-Tab button
let pullStartY = null;
let pulledTriggered = false;

pullTabBtn.addEventListener('pointerdown', (e) => {
  pullStartY = e.clientY;
  pulledTriggered = false;
  pullTabBtn.setPointerCapture(e.pointerId);
});

pullTabBtn.addEventListener('pointermove', (e) => {
  if (pullStartY === null || isExperienceUnlocked) return;
  const dy = Math.max(0, e.clientY - pullStartY);
  const progress = Math.min(1, dy / 42);
  pullTabBtn.style.transform = `translateY(${dy * 0.42}px)`;
  stage3d.targetPullTabAngle = progress * 0.48;

  if (dy >= 38 && !pulledTriggered) {
    pulledTriggered = true;
    pullHintLabel.textContent = 'CRACKING SEAL...';
    unlockExperience({ silent: false });
  }
});

pullTabBtn.addEventListener('pointerup', () => {
  pullTabBtn.style.transform = '';
  if (!pulledTriggered && !isExperienceUnlocked) {
    unlockExperience({ silent: false });
  }
  pullStartY = null;
});

// Keyboard accessibility (Enter / Space) on Pull-Tab button
pullTabBtn.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    unlockExperience({ silent: false });
  }
});

enterMutedBtn.addEventListener('click', () => {
  unlockExperience({ silent: true });
});

/* -------------------------------------------------------------------------- */
/* 2. AUDIO HUD TOGGLE                                                        */
/* -------------------------------------------------------------------------- */
function syncAudioButtonUI() {
  if (audio.isMuted) {
    audioToggleBtn.classList.add('is-muted');
    audioLabel.textContent = 'MUTED';
  } else {
    audioToggleBtn.classList.remove('is-muted');
    audioLabel.textContent = 'ASMR ON';
  }
}

audioToggleBtn.addEventListener('click', () => {
  audio.toggleMute();
  syncAudioButtonUI();
});

/* -------------------------------------------------------------------------- */
/* 3. SCROLLYTELLING PROGRESS, ACT NAVIGATION & REVEAL CARDS                  */
/* -------------------------------------------------------------------------- */
function handleScroll() {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const currentY = window.scrollY;
  const progress = currentY / maxScroll;
  stage3d.setScrollProgress(progress);

  // Modulate subtle effervescent fizz gain by scroll speed
  const velocity = Math.min(1, Math.abs(currentY - lastScrollY) / 90);
  lastScrollY = currentY;
  audio.setScrollFizzBoost(velocity);

  // Update active Act navigation pill
  let activeActIndex = 0;
  if (progress >= 0.63) activeActIndex = 2;
  else if (progress >= 0.18) activeActIndex = 1;

  actPills.forEach((pill, idx) => {
    pill.classList.toggle('is-active', idx === activeActIndex);
  });
}

window.addEventListener('scroll', handleScroll, { passive: true });

actPills.forEach((pill) => {
  pill.addEventListener('click', () => {
    if (!isExperienceUnlocked) {
      unlockExperience({ silent: audio.isMuted });
    }
    const targetId = pill.getAttribute('data-jump');
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  });
});

// IntersectionObserver for editorial glass cards
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
      }
    });
  },
  { threshold: 0.16 }
);

document.querySelectorAll('.reveal-card').forEach((card) => {
  revealObserver.observe(card);
});

/* -------------------------------------------------------------------------- */
/* 4. POINTER PARALLAX & ACT II 360° FREE DRAG SANDBOX                        */
/* -------------------------------------------------------------------------- */
window.addEventListener('pointermove', (e) => {
  const nx = (e.clientX / window.innerWidth) * 2 - 1;
  const ny = -((e.clientY / window.innerHeight) * 2 - 1);
  stage3d.setPointerNormalized(nx, ny);
});

let isDraggingCan = false;
let prevDragX = 0;
let prevDragY = 0;

sandboxDragZone.addEventListener('pointerdown', (e) => {
  isDraggingCan = true;
  prevDragX = e.clientX;
  prevDragY = e.clientY;
  sandboxDragZone.setPointerCapture(e.pointerId);
  if (dragCursorHint) dragCursorHint.style.opacity = '0.25';
});

sandboxDragZone.addEventListener('pointermove', (e) => {
  if (!isDraggingCan) return;
  const dx = e.clientX - prevDragX;
  const dy = e.clientY - prevDragY;
  prevDragX = e.clientX;
  prevDragY = e.clientY;
  stage3d.addSandboxDrag(dx, dy);
});

const stopCanDrag = () => {
  isDraggingCan = false;
  if (dragCursorHint) dragCursorHint.style.opacity = '1';
};

sandboxDragZone.addEventListener('pointerup', stopCanDrag);
sandboxDragZone.addEventListener('pointercancel', stopCanDrag);

/* -------------------------------------------------------------------------- */
/* 5. CLASSIC TRINITY FLAVOR SWITCHER & PHYSICS ACTIONS                       */
/* -------------------------------------------------------------------------- */
function applyFlavorTheme(flavorKey) {
  const cfg = FLAVOR_CONFIGS[flavorKey];
  if (!cfg) return;

  body.setAttribute('data-flavor', flavorKey);
  document.documentElement.style.setProperty('--accent', cfg.accentHex);
  document.documentElement.style.setProperty('--accent-fg', cfg.accentFg || '#FFFFFF');
  document.documentElement.style.setProperty('--accent-glow', cfg.glowHex);
  document.documentElement.style.setProperty('--bg-tint', cfg.bgTint);

  // Update Sandbox & Hero Telemetry Readout
  flavorIndexEl.textContent = cfg.index;
  flavorTitleEl.textContent = cfg.name;
  flavorTaglineEl.textContent = cfg.tagline;
  statTempEl.textContent = cfg.temp;
  statBarEl.textContent = cfg.pressure;
  statKcalEl.textContent = cfg.calories;
  heroTempEl.textContent = cfg.temp;
  heroPressureEl.textContent = cfg.pressure;

  flavorBtns.forEach((btn) => {
    const active = btn.getAttribute('data-flavor-btn') === flavorKey;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  stage3d.setFlavor(flavorKey);
  audio.playFlavorSwitch(flavorKey);
}

flavorBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const key = btn.getAttribute('data-flavor-btn');
    applyFlavorTheme(key);
  });
});

btnShake.addEventListener('click', () => {
  stage3d.triggerShake();
  audio.playShakeBurst();
});

btnReset.addEventListener('click', () => {
  stage3d.resetSandboxView();
  audio.playFlavorSwitch(stage3d.currentFlavor);
});

backToTopBtn.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

/* -------------------------------------------------------------------------- */
/* 6. RENDER LOOP                                                             */
/* -------------------------------------------------------------------------- */
function animate() {
  requestAnimationFrame(animate);
  stage3d.update();
}

animate();
