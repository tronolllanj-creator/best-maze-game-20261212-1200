import { CONFIG } from './config.js';
import { createRng } from './random.js';
import { createWorld, startLevel, step, EVENT_SHARD, EVENT_GATE_OPEN, EVENT_WARDEN, EVENT_WIN_LEVEL, EVENT_WIN_GAME, EVENT_STEP } from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_LEVEL_COMPLETE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';
import { createAudio } from './audio.js';

window.addEventListener('error', (e) => {
  window.__shotError = e.message || String(e);
});

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
if (!canvas) throw new Error('Canvas #game not found');
if (!statusEl) throw new Error('Status #status not found');

const urlParams = new URLSearchParams(window.location.search);
const seedParam = urlParams.get('seed');
const seed = seedParam !== null ? parseInt(seedParam, 10) : 1337;
const shotParam = urlParams.get('shot');

const rng = createRng(seed);
let state = createWorld(rng, 1);

const input = createInput(canvas);
const renderer = createRenderer(canvas);
const audio = createAudio();

let muted = false;
function updateAudioMute() {
  audio.setMuted(muted);
  if (statusEl) {
    statusEl.textContent = muted ? 'Audio Muted' : 'Audio Active';
  }
}

// Best score in localStorage
function getBestScore() {
  try {
    const val = localStorage.getItem('lanternward_best');
    return val ? parseInt(val, 10) : 0;
  } catch (e) {
    return 0;
  }
}

function saveBestScore(score) {
  try {
    const best = getBestScore();
    if (score > best) {
      localStorage.setItem('lanternward_best', String(score));
    }
  } catch (e) {}
}

if (shotParam) {
  try {
    const shotResult = stageShot(state, shotParam, rng);
    if (shotResult && shotResult.screen) {
      state.phase = shotResult.screen;
    }
    renderer.draw(state, state.phase);
    renderer.draw(state, state.phase);
    window.__shotReady = true; // once the staged scene is painted
  } catch (err) {
    window.__shotError = err.message || String(err);
  }
} else {
  state.phase = 'title';
  if (statusEl) statusEl.textContent = 'Title Screen — Press Enter or click to begin';
  
  let lastTime = 0;
  let accumulator = 0;
  const dtFixed = 1 / 60;
  
  function gameLoop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    let frameTime = (timestamp - lastTime) / 1000;
    if (frameTime > 0.25) frameTime = 0.25;
    lastTime = timestamp;
    
    accumulator += frameTime;
    
    input.poll(); // edge-trigger the action keys once per frame
    input.move = { x: (input.keys.right ? 1 : 0) - (input.keys.left ? 1 : 0), y: (input.keys.down ? 1 : 0) - (input.keys.up ? 1 : 0) };
    // Input handling per frame
    if (input.actions.mute) {
      muted = !muted;
      updateAudioMute();
      input.actions.mute = false;
    }
    
    audio.unlock();
    
    while (accumulator >= dtFixed) {
      // Determine screen before step for mouse click handling
      if (state.phase === 'title') {
        if (input.actions.confirm || input.clickQueue.length > 0) {
          startLevel(state, 1, rng);
          state.phase = 'play';
          if (statusEl) statusEl.textContent = 'Level 1 — The Outer Hedge';
          audio.blip();
          input.clickQueue.length = 0;
        }
      } else if (state.phase === 'levelComplete') {
        if (input.actions.confirm || input.clickQueue.length > 0) {
          if (state.level < 3) {
            startLevel(state, state.level + 1, rng);
            state.phase = 'play';
            if (statusEl) statusEl.textContent = `Level ${state.level} — Started`;
          } else {
            state.phase = 'win';
            saveBestScore(state.score);
            if (statusEl) statusEl.textContent = 'Game Complete — Press R to restart';
          }
          audio.blip();
          input.clickQueue.length = 0;
        }
      } else if (state.phase === 'win') {
        if (input.actions.restart) {
          startLevel(state, 1, rng);
          state.phase = 'play';
          if (statusEl) statusEl.textContent = 'Level 1 — Restarted';
          audio.blip();
        }
      } else if (state.phase === 'play' || state.phase === 'paused') {
        if (input.actions.pause) {
          state.phase = state.phase === 'paused' ? 'play' : 'paused';
          if (statusEl) statusEl.textContent = state.phase === 'paused' ? 'Paused' : 'Resumed';
          audio.blip();
          input.actions.pause = false;
        }
        
        if (input.actions.restart) {
          startLevel(state, state.level, rng);
          state.phase = 'play';
          if (statusEl) statusEl.textContent = `Level ${state.level} — Restarted`;
          audio.blip();
        }
      }
      
      // Step simulation if playing
      if (state.phase === 'play') {
        const events = step(state, input, dtFixed);
        for (const ev of events) {
          if (ev === EVENT_STEP) {
            audio.step();
          } else if (ev === EVENT_SHARD) {
            audio.shard();
          } else if (ev === EVENT_GATE_OPEN) {
            audio.gate();
          } else if (ev === EVENT_WARDEN) {
            audio.buzz();
          } else if (ev === EVENT_WIN_LEVEL) {
            audio.win();
            state.phase = 'levelComplete';
            if (statusEl) statusEl.textContent = 'Level Complete! Press Enter to continue.';
          } else if (ev === EVENT_WIN_GAME) {
            audio.win();
            state.phase = 'win';
            saveBestScore(state.score);
            if (statusEl) statusEl.textContent = 'Victory! Total win. Press R to restart.';
          }
        }
      }
      
      accumulator -= dtFixed;
    }
    
    // Render current screen
    renderer.draw(state, state.phase);
    
    requestAnimationFrame(gameLoop);
  }
  
  requestAnimationFrame(gameLoop);
}
