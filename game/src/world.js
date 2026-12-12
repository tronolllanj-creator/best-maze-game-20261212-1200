import { CONFIG, LEVELS } from './config.js';
import { generateMaze, bfsPath, bfsDistances, cellIndex } from './maze.js';

export const EVENT_SHARD = 'EVENT_SHARD';
export const EVENT_GATE_OPEN = 'EVENT_GATE_OPEN';
export const EVENT_WARDEN = 'EVENT_WARDEN';
export const EVENT_WIN_LEVEL = 'EVENT_WIN_LEVEL';
export const EVENT_WIN_GAME = 'EVENT_WIN_GAME';
export const EVENT_STEP = 'EVENT_STEP';

export function createWorld(rng, level = 1) {
  const state = {
    level: 1,
    cols: 39,
    rows: 27,
    grid: new Uint8Array(0),
    explored: new Uint8Array(0),
    start: { x: 1, y: 1 },
    exit: { x: 1, y: 1 },
    gateOpen: false,
    shards: [],
    shardsGot: 0,
    player: { x: 1, y: 1, px: 1, py: 1, dir: 's', walking: false, path: [] },
    wardens: [],
    time: 0,
    moves: 0,
    phase: 'title',
    message: 'Press Enter or click to begin',
    messageTime: 0,
    particles: [],
    fireflies: [],
    score: 0,
    totalTime: 0,
    totalMoves: 0,
    par: { time: 90, moves: 150 },
    lastResult: null
  };
  startLevel(state, level, rng);
  return state;
}

export function startLevel(state, levelNum, rng) {
  state.level = levelNum;
  const lvlData = LEVELS[levelNum - 1] || LEVELS[0];
  state.cols = lvlData.cols;
  state.rows = lvlData.rows;
  state.par = { time: lvlData.parTime, moves: lvlData.parMoves };

  state.grid = generateMaze(state.cols, state.rows, rng); // the maze grid, 1 = hedge wall, 0 = floor
  state.explored = new Uint8Array(state.cols * state.rows);

  state.start = { x: 1, y: 1 };
  state.exit = { x: state.cols - 2, y: state.rows - 2 };

  state.gateOpen = false;
  state.shardsGot = 0;
  state.shards = [];

  // Place 3 shards far from start and each other
  const distsStart = bfsDistances(state.grid, state.cols, state.rows, state.start);
  const floorCells = [];
  for (let y = 1; y < state.rows - 1; y++) {
    for (let x = 1; x < state.cols - 1; x++) {
      if (state.grid[cellIndex(state.cols, x, y)] === 0) {
        const d = distsStart[cellIndex(state.cols, x, y)];
        if (d > 10) floorCells.push({ x, y, d });
      }
    }
  }
  floorCells.sort((a, b) => b.d - a.d);

  const chosenShards = [];
  for (const fc of floorCells) {
    if (chosenShards.length >= 3) break;
    let farFromOthers = true;
    for (const cs of chosenShards) {
      const dx = cs.x - fc.x;
      const dy = cs.y - fc.y;
      if (dx * dx + dy * dy < 64) {
        farFromOthers = false;
        break;
      }
    }
    if (farFromOthers || chosenShards.length === 0) {
      chosenShards.push({ x: fc.x, y: fc.y, taken: false });
    }
  }
  while (chosenShards.length < 3 && floorCells.length > chosenShards.length) {
    const fc = floorCells[chosenShards.length];
    chosenShards.push({ x: fc.x, y: fc.y, taken: false });
  }
  state.shards = chosenShards;

  // Player setup
  state.player.x = state.start.x;
  state.player.y = state.start.y;
  state.player.px = state.start.x;
  state.player.py = state.start.y;
  state.player.dir = 's';
  state.player.walking = false;
  state.player.path = [];

  // Wardens setup (count = lvlData.wardens)
  state.wardens = [];
  const reachable = floorCells.filter(c => distsStart[cellIndex(state.cols, c.x, c.y)] > 5);
  for (let i = 0; i < lvlData.wardens; i++) {
    const cell = rng.pick(reachable) || { x: state.cols >> 1, y: state.rows >> 1 };
    state.wardens.push({
      x: cell.x,
      y: cell.y,
      px: cell.x,
      py: cell.y,
      path: [],
      speed: 2.2
    });
  }

  // Fireflies
  state.fireflies = [];
  for (let i = 0; i < 20; i++) {
    state.fireflies.push({
      x: rng.range(0, state.cols),
      y: rng.range(0, state.rows),
      vx: rng.range(-0.5, 0.5),
      vy: rng.range(-0.5, 0.5),
      life: rng.range(2, 5)
    });
  }

  revealExplored(state);
}

function revealExplored(state) {
  const px = state.player.px;
  const py = state.player.py;
  const r = 5.5;
  const r2 = r * r;
  const minX = Math.max(0, Math.floor(px - r));
  const maxX = Math.min(state.cols - 1, Math.ceil(px + r));
  const minY = Math.max(0, Math.floor(py - r));
  const maxY = Math.min(state.rows - 1, Math.ceil(py + r));

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dx = x - px;
      const dy = y - py;
      if (dx * dx + dy * dy <= r2) {
        state.explored[cellIndex(state.cols, x, y)] = 1;
      }
    }
  }
}

export function step(state, input, dt, events = []) {
  if (state.messageTime > 0) {
    state.messageTime -= dt;
    if (state.messageTime <= 0) state.message = '';
  }

  // Fireflies & particles update
  for (let i = state.fireflies.length - 1; i >= 0; i--) {
    const f = state.fireflies[i];
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.life -= dt;
    if (f.life <= 0) {
      f.x = state.player.x + (Math.random() - 0.5) * 10;
      f.y = state.player.y + (Math.random() - 0.5) * 10;
      f.life = 4;
    }
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }

  if (state.phase === 'title') {
    if (input.actions.confirm || input.clickQueue.length > 0) {
      input.clickQueue.length = 0;
      state.phase = 'play';
      state.message = 'Find 3 ember shards';
      state.messageTime = 3;
    }
    return events;
  }

  if (state.phase === 'paused') {
    if (input.actions.pause || input.actions.confirm) {
      state.phase = 'play';
    }
    return events;
  }

  if (state.phase === 'levelComplete' || state.phase === 'win') {
    if (input.actions.confirm || input.clickQueue.length > 0) {
      input.clickQueue.length = 0;
      if (state.phase === 'levelComplete') {
        if (state.level < 3) {
          startLevel(state, state.level + 1, { next: () => Math.random(), range: (a, b) => a + Math.random()*(b-a), pick: arr => arr[Math.floor(Math.random()*arr.length)], int: (a,b) => Math.floor(a + Math.random()*(b-a)) });
          state.phase = 'play';
          state.message = `Level ${state.level} — The Drowned Court`;
          state.messageTime = 3;
        } else {
          state.phase = 'win';
        }
      } else {
        state.phase = 'title';
      }
    }
    return events;
  }

  if (state.phase === 'play') {
    if (input.actions.pause) {
      state.phase = 'paused';
      return events;
    }

    state.time += dt;

    // Player movement
    const p = state.player;
    const speed = 5.5;

    // Handle click destination
    if (input.clickQueue.length > 0) {
      const click = input.clickQueue.shift();
      const camX = Math.max(0, Math.min(state.cols * CONFIG.tileSize - 880, p.px * CONFIG.tileSize + CONFIG.tileSize / 2 - 440));
      const camY = Math.max(0, Math.min(state.rows * CONFIG.tileSize - 720, p.py * CONFIG.tileSize + CONFIG.tileSize / 2 - 360));
      const cx = Math.floor((click.x + camX) / CONFIG.tileSize);
      const cy = Math.floor((click.y + camY) / CONFIG.tileSize);
      if (cx >= 0 && cx < state.cols && cy >= 0 && cy < state.rows) {
        if (state.grid[cellIndex(state.cols, cx, cy)] === 0) {
          p.path = bfsPath(state.grid, state.cols, state.rows, { x: p.x, y: p.y }, { x: cx, y: cy });
        }
      }
    }

    let moveDir = null;
    if (input.move.x !== 0 || input.move.y !== 0) {
      p.path = []; // keyboard cancels auto-path
      if (input.move.x > 0) moveDir = { x: 1, y: 0, d: 'e' };
      else if (input.move.x < 0) moveDir = { x: -1, y: 0, d: 'w' };
      else if (input.move.y > 0) moveDir = { x: 0, y: 1, d: 's' };
      else if (input.move.y < 0) moveDir = { x: 0, y: -1, d: 'n' };
    }

    if (!p.walking) {
      let nextCell = null;
      if (moveDir) {
        const tx = p.x + moveDir.x;
        const ty = p.y + moveDir.y;
        if (state.grid[cellIndex(state.cols, tx, ty)] === 0) {
          nextCell = { x: tx, y: ty };
          p.dir = moveDir.d;
        }
      } else if (p.path.length > 0) {
        const nextStep = p.path.shift();
        if (state.grid[cellIndex(state.cols, nextStep.x, nextStep.y)] === 0) {
          nextCell = nextStep;
          if (nextCell.x > p.x) p.dir = 'e';
          else if (nextCell.x < p.x) p.dir = 'w';
          else if (nextCell.y > p.y) p.dir = 's';
          else if (nextCell.y < p.y) p.dir = 'n';
        } else {
          p.path = [];
        }
      }

      if (nextCell) {
        p.walking = true;
        p.targetX = nextCell.x;
        p.targetY = nextCell.y;
      }
    }

    if (p.walking) {
      const dx = p.targetX - p.px;
      const dy = p.targetY - p.py;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const stepDist = speed * dt;

      if (dist <= stepDist) {
        p.px = p.targetX;
        p.py = p.targetY;
        p.x = p.targetX;
        p.y = p.targetY;
        p.walking = false;
        state.moves += 1;
        events.push(EVENT_STEP);

        revealExplored(state);

        // Check shard pickup
        for (const s of state.shards) {
          if (!s.taken && s.x === p.x && s.y === p.y) {
            s.taken = true;
            state.shardsGot += 1;
            events.push(EVENT_SHARD);
            state.message = `Ember shard collected (${state.shardsGot}/3)`;
            state.messageTime = 2;
            if (state.shardsGot >= 3 && !state.gateOpen) {
              state.gateOpen = true // the third shard lifts the golden bars;
              events.push(EVENT_GATE_OPEN);
              state.message = 'EXIT OPEN — follow the gold star';
              state.messageTime = 4;
            }
          }
        }

        // Check exit win
        if (state.gateOpen && p.x === state.exit.x && p.y === state.exit.y) {
          state.phase = 'levelComplete';
          events.push(EVENT_WIN_LEVEL);
          const timeBonus = Math.max(0, 10000 - Math.floor(state.time) * 25 - state.moves * 8);
          state.score = timeBonus + state.shardsGot * 500;
          state.totalTime += state.time;
          state.totalMoves += state.moves;
          if (state.level >= 3) {
            state.phase = 'win';
            events.push(EVENT_WIN_GAME);
          }
        }
      } else {
        p.px += (dx / dist) * stepDist;
        p.py += (dy / dist) * stepDist;
      }
    }

    // Wardens update
    for (const w of state.wardens) {
      if (w.path.length === 0) {
        const floorC = [];
        for (let y = 1; y < state.rows - 1; y++) {
          for (let x = 1; x < state.cols - 1; x++) {
            if (state.grid[cellIndex(state.cols, x, y)] === 0) floorC.push({ x, y });
          }
        }
        const target = floorC[Math.floor(Math.random() * floorC.length)];
        if (target) {
          w.path = bfsPath(state.grid, state.cols, state.rows, { x: w.x, y: w.y }, target);
        }
      }

      if (w.path.length > 0 && w.px === w.x && w.py === w.y) {
        const nextStep = w.path.shift();
        w.targetX = nextStep.x;
        w.targetY = nextStep.y;
        w.walking = true;
      }

      if (w.walking) {
        const dx = w.targetX - w.px;
        const dy = w.targetY - w.py;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const stepDist = w.speed * dt;

        if (dist <= stepDist) {
          w.px = w.targetX;
          w.py = w.targetY;
          w.x = w.targetX;
          w.y = w.targetY;
          w.walking = false;
        } else {
          w.px += (dx / dist) * stepDist;
          w.py += (dy / dist) * stepDist;
        }
      }

      // Warden collision with player
      const pdx = w.px - p.px;
      const pdy = w.py - p.py;
      if (pdx * pdx + pdy * pdy < 0.4) {
        // Caught!
        state.time += 10;
        p.x = state.start.x;
        p.y = state.start.y;
        p.px = state.start.x;
        p.py = state.start.y;
        p.walking = false;
        p.path = [];
        events.push(EVENT_WARDEN);
        state.message = 'Caught by a moth warden! +10s penalty';
        state.messageTime = 3;
      }
    }
  }

  return events;
}
