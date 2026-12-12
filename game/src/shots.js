import { bfsPath } from './maze.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_WIN } from './render.js';

function markExplored(state, cx, cy, r) {
  const { cols, rows, explored } = state;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
        if (dx * dx + dy * dy <= r * r) {
          explored[ny * cols + nx] = 1;
        }
      }
    }
  }
}

function walkAlong(state, pathCells) {
  if (!pathCells || pathCells.length === 0) return;
  for (let i = 0; i < pathCells.length; i++) {
    markExplored(state, pathCells[i].x, pathCells[i].y, 5);
  }
  const last = pathCells[pathCells.length - 1];
  state.player.x = last.x;
  state.player.y = last.y;
  state.player.px = last.x;
  state.player.py = last.y;
  state.player.path = [];
  state.player.walking = false;
}

export function stageShot(state, shot, rng) {
  if (shot === 'start') {
    state.time = 0;
    state.moves = 0;
    state.shardsGot = 0;
    state.gateOpen = false;
    if (state.shards && state.shards.length > 0) {
      state.shards[0].taken = false;
      if (state.shards[1]) state.shards[1].taken = false;
      if (state.shards[2]) state.shards[2].taken = false;
    }
    walkAlong(state, [{ x: state.start.x, y: state.start.y }]);
    state.message = '';
    state.messageTime = 0;
    return { screen: SCREEN_TITLE };
  }

  if (shot === 'play') {
    state.time = 83;
    state.moves = 148;
    state.shardsGot = 2;
    state.gateOpen = false;
    if (state.shards && state.shards.length >= 2) {
      state.shards[0].taken = true;
      state.shards[1].taken = true;
      if (state.shards[2]) state.shards[2].taken = false;
    }
    
    const target1 = state.shards && state.shards[0] ? state.shards[0] : { x: 10, y: 10 };
    const target2 = state.shards && state.shards[1] ? state.shards[1] : { x: 20, y: 15 };
    
    const p1 = bfsPath(state.grid, state.cols, state.rows, state.start, target1);
    const p2 = bfsPath(state.grid, state.cols, state.rows, target1, target2);
    let full = (p1 || []).concat((p2 || []).slice(1));
    if (full.length === 0) full = [{ x: state.start.x, y: state.start.y }];
    
    const cutCount = Math.max(1, Math.floor(full.length * 0.55));
    const subPath = full.slice(0, cutCount);
    
    walkAlong(state, subPath);
    
    if (state.wardens && state.wardens.length > 0) {
      state.wardens[0].x = state.player.x + 2;
      state.wardens[0].y = state.player.y + 2;
      state.wardens[0].px = state.wardens[0].x;
      state.wardens[0].py = state.wardens[0].y;
    }
    
    state.message = 'Two ember shards lit — one remains';
    state.messageTime = 999;
    return { screen: SCREEN_PLAY };
  }

  if (shot === 'rush') {
    state.time = 127;
    state.moves = 231 // at the open gate;
    state.shardsGot = 3;
    state.gateOpen = true;
    if (state.shards) {
      state.shards.forEach(s => s.taken = true);
    }
    
    const exitTarget = { x: state.exit.x - 2, y: state.exit.y };
    const full = bfsPath(state.grid, state.cols, state.rows, state.start, exitTarget) || [{ x: state.exit.x - 2, y: state.exit.y }];
    walkAlong(state, full);
    
    state.message = 'The golden gate is open!';
    state.messageTime = 999;
    return { screen: SCREEN_PLAY };
  }

  if (shot === 'end') {
    state.time = 138;
    state.moves = 244;
    state.shardsGot = 3;
    state.gateOpen = true;
    if (state.shards) {
      state.shards.forEach(s => s.taken = true);
    }
    
    const full = bfsPath(state.grid, state.cols, state.rows, state.start, state.exit) || [state.exit];
    // Mark explored everywhere with radius 6 along a winding path
    for (let y = 1; y < state.rows - 1; y += 3) {
      for (let x = 1; x < state.cols - 1; x += 3) {
        markExplored(state, x, y, 6);
      }
    }
    walkAlong(state, full);
    
    state.score = 7250;
    state.lastResult = {
      score: 7250,
      stars: 3,
      time: 138,
      moves: 244
    };
    state.phase = 'win';
    state.message = '';
    state.messageTime = 0;
    return { screen: SCREEN_WIN };
  }

  return { screen: SCREEN_TITLE };
}
